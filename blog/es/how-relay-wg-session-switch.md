---
title: "Reenvío de relay WireGuard, parte 3: switch de sesiones que reenvía sin desencapsular"
date: 2026-12-15
author: MarMesh Team
description: "Un relay WireGuard que no desencapsula: la búsqueda inversa por mac1 elige el destino del handshake, receiver_index elige el camino de vuelta, y el relay reenvía el texto cifrado tal cual."
excerpt: "Un relay puede reenviar sin desencapsular: mac1 decide a quién va el handshake, receiver_index decide a quién vuelve el paquete, y el switch solo lee la cabecera. El tráfico entre miembros sigue cifrado de extremo a extremo."
tags:
  - WireGuard
  - Relay
  - Switch de sesiones
  - Redes entre sitios
publish: true
layout: doc
sidebar: true
aside: false
pageClass: blog-post
---

La [parte 1](./how-relay-wg-kernel-forward.md) y la [parte 2](./how-relay-wg-ebpf-forward.md) comparten una misma premisa: el relay **desencapsula**. Termina el túnel WireGuard, descifra, reenvía en L3 según la dirección de destino interior y vuelve a cifrar antes de enviar. Eso significa que el relay puede ver el texto en claro interior y debe estar en una posición de confianza. En un relay autoalojado, el nodo está en manos de quien lo despliega, así que esa premisa de confianza es controlable.

Este artículo describe otro diseño del plano de datos del relay: el relay no desencapsula. No termina ningún túnel WireGuard, no descifra, no crea interfaces WG, no escribe tablas de rutas ni nftables; solo lee dos campos de la cabecera —`mac1` y `receiver_index`— y entrega el texto cifrado de un miembro a otro **tal cual**:

```
Miembro A                              Nodo relay (autoalojado)                     Miembro B
texto cifrado: A deriva mac1 con la clave pública estática de B
  │ UDP 58021
  ├─────────────→  switch: búsqueda inversa por mac1 = B  ───────────────────────→  B
  │                tras la búsqueda se escribe tal cual: sin descifrar, sin reescribir
  └←────────────  switch: búsqueda de sesión por receiver_index = A  ←───────────  respuesta
```

`mac1` solo aparece en los mensajes de handshake. Es un BLAKE2s-128 con clave sobre el prefijo del mensaje, usando una clave derivada de la clave pública estática del receptor; `receiver_index` es el índice de sesión que **el receptor** elige localmente, y aparece en respuestas, cookie replies y mensajes de datos. mac1 responde "a quién debe llegar este handshake"; receiver_index responde "a quién debe volver este paquete". El NAT solo exige que la respuesta salga desde el mismo puerto al que se envió la petición, y estos dos campos aportan exactamente la información que necesita el direccionamiento.

Alcance primero: este artículo cubre solo el plano de datos del relay. No está ligado a un plano de control, cliente o modelo de despliegue concretos: cómo se distribuyen los miembros y cómo se decide entre ruta directa y relay no cambian esta lógica de reenvío. Solo exige que el cliente cumpla los contratos de configuración de la sección 3.

Para seguirlo basta conocer el peer, AllowedIPs y el flujo general del handshake de WireGuard; no hacen falta los detalles de implementación de los dos artículos anteriores.

## 1. Los cuatro tipos de mensaje que el switch debe reconocer

El tipo de mensaje WireGuard está en los primeros 4 bytes (little-endian). El switch solo procesa handshake y datos; todo lo demás se descarta (`unknown_type`):

| Tipo | Nombre | Longitud | Desplazamiento de campos clave (bytes) |
|---|---|---|---|
| 1 | Handshake Initiation | 148 | `sender_index`[4:8], `mac1`[116:132] |
| 2 | Handshake Response | 92 | `sender_index`[4:8], `receiver_index`[8:12], `mac1`[60:76] |
| 3 | Cookie Reply | 80 | `receiver_index`[4:8], `mac1`[64:80] |
| 4 | Transport Data | ≥32 | `receiver_index`[4:8] |

El tratamiento de cada tipo, en pseudocódigo equivalente (la implementación real es un switch por tipo, protegido por un único lock):

```text
onPacket(src, b):
  case 1 Handshake Initiation:
    el índice del mensaje pertenece al dispositivo de observación local, o mac1 apunta a la clave pública del propio relay → entregar al dispositivo de observación
    dst := búsqueda inversa por mac1 (primero la pista por dirección de origen; si falla, probar todos los miembros)
    dst == nil                    → drop("unknown_destination")
    dst aún no tiene endpoint     → drop("destination_without_endpoint")
    pending[sender_index] = {from: src, to: dst}
    sessions[sender_index] = {owner: iniciador, peer: dst}
    send(dst.endpoint, b)

  case 2 Handshake Response:
    init := pending[receiver_index]
    init == nil                   → drop("unknown_index")
    escribir dos entradas de sesión: sender_index pertenece al respondedor, receiver_index al iniciador (el propietario de la clave es el propietario de la sesión)
    borrar pending; send(init.fromAddr, b)

  case 3 Cookie Reply / case 4 Transport Data:
    receiver_index pertenece al dispositivo de observación local → entregar al dispositivo de observación
    sess := sessions[receiver_index]
    sess == nil                   → drop("unknown_index")
    send(sess.owner.endpoint, b)
```

Tres tablas más una caché componen todo el estado del switch:

| Tabla | Clave | Valor | Vida |
|---|---|---|---|
| `pending` | `sender_index` del iniciador | endpoint de origen, miembro destino | 30s (el handshake reintenta cada 5s) |
| `sessions` | `sender_index` de cualquiera de las partes | propietario, peer, última actividad | 180s (`REJECT_AFTER_TIME`) |
| `localIndexes` | índices del dispositivo de observación | — | durante la vida de la sesión del dispositivo de observación |
| `hints` | dirección de origen | resultado de la última búsqueda inversa por mac1 | se refresca con cada acierto; se limpia y reconstruye cuando supera 4 veces el número de miembros |

### 1.1 Destino del handshake: búsqueda inversa por mac1

El mac1 de WireGuard es función de la clave pública del receptor: clave = `BLAKE2s-256("mac1----" ‖ clave pública del receptor)`, mac1 = BLAKE2s-128 con esa clave sobre los primeros 116 bytes, y la salida son 16 bytes. Como el mac1 queda determinado por la clave pública del miembro destino, el switch puede invertir el proceso: precalcular la clave de cada miembro, calcular el mac1 sobre los primeros 116 bytes y comparar. La coincidencia es el destino del handshake.

Coste (medido en un Apple M1):

- del orden de unos cientos de nanosegundos por miembro e intento; un escaneo completo de 1024 miembros cuesta 232 µs por paquete en el peor caso;
- el switch cachea el último acierto por dirección de origen, así que los reintentos y renegociaciones desde la misma dirección cuestan un solo intento: 457 ns por paquete;
- solo el primer handshake desde una dirección de origen nueva paga un escaneo completo, y los handshakes son raros (aproximadamente uno por par cada 120s).

mac1 solo sirve para **enrutar**, no para autenticar. Un atacante que falsifique mac1 solo puede entregar basura a algún miembro; el WireGuard del destino la descarta al fallar la autenticación, y el switch limita la tasa de ese miembro para contener ese tráfico.

### 1.2 Camino de vuelta: búsqueda de sesión por receiver_index

Los mensajes de cookie y de datos no llevan mac1, solo un `receiver_index`: el índice de sesión que **el receptor** eligió localmente. El switch aprende dos registros cuando llega una respuesta de handshake:

- el `sender_index` de la respuesta pertenece al respondedor: `sessions[sender_index] = {owner: respondedor, peer: iniciador}`
- el `receiver_index` de la respuesta pertenece al iniciador: `sessions[receiver_index] = {owner: iniciador, peer: respondedor}`

Después, cada paquete se busca por `receiver_index` para encontrar al receptor y se escribe. El iniciador también escribe una entrada `sessions` al enviar el initiation, para que mensajes que no esperan respuesta, como los cookie replies, sean direccionables de inmediato.

Una consecuencia natural: **el número de sesiones crece por pares no ordenados.** Un par de peers necesita un solo handshake y un solo keypair, con un índice por dirección; N miembros son como máximo N(N−1)/2 pares y N(N−1) índices, la mitad de lo que daría una estimación por "pares ordenados". Cuando una entrada envejece, los transport siguientes se descartan como `unknown_index` y el cliente se recupera rehaciendo el handshake.

### 1.3 Handshakes cruzados: arbitrar, no parchear

Cuando dos peers se envían handshakes mutuamente dentro de la misma ventana temporal, WireGuard crea un keypair en cada extremo. Gana el que rota al final; el perdedor sigue cifrando con una clave que el otro ya descartó, y esa dirección pierde paquetes hasta el siguiente rekey (`REKEY_AFTER_TIME` = 120s). En pruebas, la recuperación más rápida fue 5.2s (chocando con el reintento de handshake de 5s), y algunos casos siguieron caídos más de 14s. El mismo script reproduce esto sin el switch en conexión directa: es comportamiento del protocolo, no un defecto del switch.

Pero un relay amplifica la probabilidad: hace que todos los miembros sean directamente alcanzables, así que ambas partes se cruzan mucho más a menudo que en conexiones directas detrás de NAT. El switch **arbitra**: cuando la dirección opuesta ya tiene un initiation sin responder, el que llegó después no se reenvía y se cuenta aparte como `Arbitrated`, sin mezclarlo en `Dropped`.

Tres restricciones evitan que el arbitraje se convierta en un problema nuevo:

- la ventana es de solo 3s: bloquea los "initiation simultáneos" reales sin entrelazarse con los reintentos normales;
- cada entrada pending ejerce su veto una sola vez (la marca `vetoed` se hereda en los reintentos con el mismo índice), así que un extremo que reintenta sin parar no puede bloquear al otro para siempre;
- el primero que llega gana, en lugar de elegir un iniciador determinista por orden de bytes de la clave pública: el perdedor puede enviar datos primero, y la regla por clave pública también se cruzaría; como todos los paquetes pasan por el mismo lock del switch, "el primero que llega" es determinista por naturaleza.

El coste: cuando el tráfico de un sentido choca con un handshake recién iniciado por el otro lado, espera como máximo un RTT extra, con el reintento de 5s del cliente como red de seguridad. Los casos concurrentes pasaron de "bloqueos ocasionales de varios segundos" a entrega completa en milisegundos.

### 1.4 Los endpoints provienen solo del canal de observación

Una dirección de origen UDP solo demuestra "puede enviar paquetes": cualquiera puede falsificarla. Si el switch actualizara los endpoints de los miembros con las direcciones de origen de los transport, un solo paquete falsificado podría dirigir una sesión hacia un atacante. Por eso la regla es: **la única autoridad para los endpoints es el canal de observación (más los endpoints persistidos externamente)**; las direcciones de origen de los paquetes de datos nunca se aceptan.

Eso explica también por qué un miembro puede existir sin endpoint: al registrarlo se permite un endpoint vacío (estos miembros todavía se pueden resolver por mac1, para que el otro inicie), y reenviar hacia ellos se descarta como `destination_without_endpoint` hasta que el canal de observación informe su dirección real por primera vez. El primer handshake dispara una relectura diferida de 200ms, reduciendo el retardo entre "un miembro nuevo se conecta" y "otros miembros pueden direccionarlo" de un sondeo de 5s a cientos de milisegundos.

## 2. Canal de observación: sin desencapsular, pero sabiendo quién está en línea

Con el plano de datos sin descifrado, queda una pregunta: quién está en línea, dónde y cuánto hace del último handshake. De eso se encarga el **canal de observación**: un dispositivo `wireguard-go` en espacio de usuario por red, que solo termina los handshakes y keepalives dirigidos al relay mismo.

```
miembro ── handshake / keepalive al relay ──→ dispositivo de observación
                                               │ conn.Bind personalizado: el switch alimenta los paquetes (endpoint de origen real preservado)
                                               │ tun.Device no-op personalizado: Read se bloquea para siempre, Write descarta y cuenta
                                               └─ export UAPI: endpoint del miembro, hora del último handshake
```

Cuatro detalles:

- **El dispositivo no crea objetos del kernel.** `conn.Bind` no escucha (el switch controla el puerto) y `tun.Device` no necesita IP, no lee ni escribe; es solo una máquina de estados WireGuard en memoria.
- **No guarda claves privadas de miembros.** Las sesiones entre miembros van cifradas de extremo a extremo; el relay no tiene ni necesita la clave privada de ninguna parte. El dispositivo de observación solo maneja sesiones entre los miembros y el relay.
- **El estado en línea y los endpoints salen de aquí.** Más de 300s sin handshake marca al miembro como fuera de línea; los endpoints se exportan por UAPI (formato de texto, igual que el kernel), y el estado en línea, los endpoints observados y la detección de NAT compartido se derivan de esta única fuente.
- **Aquí se mantienen los mapeos NAT.** El cliente configura `PersistentKeepalive = 25` solo en el peer de observación; los peers de datos usan `0`. Todos los peers de datos apuntan a la misma dirección del relay, así que el mapeo es único; en reposo el tráfico es de unas 0.04 pps por miembro, unas 4 pps para una red de 100 miembros: coste O(N), sin heartbeats O(N²) entre miembros.

Hay un comportamiento que conviene conocer de antemano: **la dirección del relay no es una dirección de miembro a la que hacer ping.** El cliente pone `dirección del relay/32` en los AllowedIPs del peer de observación solo para que los keepalives tengan a dónde ir; cualquier paquete enviado a la dirección del relay se descarta en el TUN no-op y no obtiene respuesta, así que usa las direcciones entre miembros para los chequeos de salud. Del mismo modo, `ip link` y `wg show` en el nodo relay no muestran ninguna interfaz: es por diseño, no una avería.

## 3. Cooperación del cliente: AllowedIPs fijo, solo cambia el endpoint

El switch mete "identificación del destino" e "identificación de vuelta" dentro de los propios paquetes, así que la configuración del cliente puede seguir siendo WireGuard común: un peer normal por cada miembro remoto y un peer de observación que apunta solo al relay.

```
peers = lista de miembros (sin incluirse a sí mismo)
  cada miembro: AllowedIPs = [IP del miembro/32] + los prefijos internos declarados por el miembro
                endpoint   = dirección directa o dirección del relay
                PersistentKeepalive = 0

observationPeer = cuando el relay está disponible:
  PublicKey   = clave pública del relay
  AllowedIPs  = [dirección del relay/32]
  Endpoint    = dirección del relay
  PersistentKeepalive = 25
```

Dos invariantes deberían mantenerse en el cliente y en la gestión de rutas:

- un mismo prefijo pertenece siempre a un único peer;
- los AllowedIPs de un peer no cambian durante la sesión; cambiar de ruta solo cambia el `endpoint`: los prefijos siguen siempre al miembro que los declara y nunca se mueven entre ruta directa y relay.

Para forzar el paso por el relay, la gestión de rutas puede entregar solo el endpoint del relay y no revelar la dirección real del peer, haciendo físicamente imposible la conexión directa; cuando se prefiere la directa, la dirección del relay sirve de endpoint de fallback y entra en juego si la directa falla.

Un recordatorio general: mantén el MTU del túnel uniforme (la implementación de referencia usa 1400 y clampea MSS a 1360). Si no, con MTU distintos en la ruta es fácil acabar con "el ping funciona y las transferencias grandes se cuelgan".

## 4. Propiedades y costes

El procesamiento por paquete de las tres rutas, lado a lado:

```
reenvío por kernel (desencapsula): descifra → ip_rcv → enrutamiento y rp_filter → ip_forward → FORWARD(nftables) → ip_output → qdisc → wg_xmit (reencapsula)
reenvío eBPF       (desencapsula): descifra → el texto en claro llega a TC ingress → bpf_redirect → qdisc de salida de la interfaz → wg_xmit (reencapsula)
switch de sesiones (no desencapsula): llega el texto cifrado → lee tipo → busca mac1 / receiver_index → escribe en el mismo socket (tal cual)
```

Propiedades:

- **Los miembros siguen cifrados de extremo a extremo.** El relay solo reenvía texto cifrado y nunca ve el texto en claro interior; "relay de confianza" ya no es una premisa para reenviar.
- **El relay no guarda estado L3 de las redes de miembros.** Sin interfaz WG, sin rutas de miembros, sin `ip rule`, sin nftables, sin escrituras sysctl; las redes de miembros pueden solaparse entre sí y no entran en conflicto con el host del relay.
- **El software de red del host no puede afectarlo.** Sin cadena FORWARD, sin entradas conntrack, sin dependencias sysctl; los cambios de reglas de Docker / ufw / firewalld / EDR no afectan el tráfico del relay.
- **Desinstalar y revertir es barato.** Parar el proceso libera todo el estado; no hay objetos del kernel que limpiar.

Costes:

- **Cada paquete pasa una vez más por espacio de usuario, y en el borde del socket todavía hay copias.** La decisión de reenvío en sí es zero-copy y sin asignaciones: la ruta caliente reutiliza un único buffer desde `ReadFromUDP` hasta `WriteToUDP`, sin copiar nada por el camino (0 asignaciones en los benchmarks); solo la ruta de handshake clona objetos pequeños como direcciones de origen, y la entrega al canal de observación ocurre solo para handshakes y keepalives. Lo que no se puede evitar es la copia en el borde del socket (una entre los buffers del kernel y los de espacio de usuario, en la recepción y en el envío) más las dos llamadas al sistema; lograr zero-copy a nivel de kernel exige otro backend de plano de datos como AF_XDP, a cambio de gestionar otra vez la capa UDP/IP y reintroducir dependencia del kernel. La lógica del switch tarda solo 26 ns por paquete: el cuello de botella no está en la búsqueda.
- **La observabilidad vive en otro sitio.** No hay interfaz de kernel en el relay; `tcpdump` y `wg show` no ven el tráfico del relay. En su lugar hay pcap por red (sintetiza cabeceras Ethernet/IPv4/UDP, analizables como WireGuard en Wireshark), contadores de motivos de descarte y estadísticas de sesión. La captura está desactivada por defecto y se activa por red cuando hace falta.
- **La capacidad tiene límites claros.** Un socket UDP por red, puertos 58021–65535, así que cada proceso relay soporta unos 7515 redes; hasta 1024 miembros por red, con un número de sesiones que crece como N(N−1) índices.
- **El relay no hace operaciones a nivel de tráfico.** Auditoría, DPI y pasarelas de salida pública quedan fuera de alcance: no puede ver la IP interior, por diseño, no por omisión.

Algunas cifras medidas (Apple M1, de los benchmarks y pruebas de aceptación de la implementación de referencia):

| Escenario | Resultado |
|---|---|
| Reenvío en régimen estable (128 miembros) | 26.15 ns/paquete, 0 asignaciones |
| Acierto de mac1 en la pista por dirección de origen (1024 miembros) | 457.5 ns/paquete |
| Escaneo completo de mac1 (1024 miembros, primer paquete de un origen nuevo) | 232.4 µs/paquete, coste único |
| Memoria (1024 miembros + 1023 sesiones + 1023 pending) | aproximadamente 974 KiB, unos 974 B por miembro |
| Tasa de paquetes en reposo | unas 0.04 pps por miembro; unas 4 pps para una red de 100 miembros |
| 100 miembros con handshake simultáneo (`-race`) | 38.79 ms / 100 paquetes, cero entregas erróneas |

Reiniciar el switch borra todas las sesiones; los miembros se recuperan rehaciendo el handshake. Una tormenta de reconexiones en la que todos se reconectan a la vez es el momento más pesado para este diseño de tablas: evita las ventanas de despliegue en ese momento.

## 5. Requisitos y límites

- **Solo espacio de usuario, sin dependencia del kernel.** El diseño usa solo sockets UDP y una máquina de estados WireGuard en espacio de usuario (el canal de observación); no crea objetos del kernel y la implementación compila en varias plataformas.
- **Cobertura de protocolo.** Solo maneja mensajes de handshake y transport de WireGuard; no analiza la IP interior, no genera ICMP ni transporta tráfico con semántica de otras pilas de protocolos.
- **La captura solo cubre endpoints IPv4.** El tráfico de endpoints IPv6 se cuenta como skipped en vez de fabricar una cabecera IPv6 incorrecta.
- **La búsqueda inversa por mac1 enruta, no autentica.** La seguridad recae al final en la autenticación WireGuard de cada miembro y en la limitación de tasa del switch.

## 6. Verificación y operación

```bash
# La superficie de escucha del relay: un socket UDP por red, puerto base configurable (58021 en la implementación de referencia)
ss -lunp | grep 58021

# Este diseño no crea objetos del kernel: ninguno de estos comandos debería mostrar entradas del relay
ip link show          # ninguna interfaz WireGuard creada por él
ip rule show          # ninguna regla de enrutamiento creada por él
nft list ruleset      # ninguna tabla nftables creada por él

# La evidencia real está en los miembros: handshakes, endpoints y contadores de transfer
wg show               # ejecutar en un miembro
```

Estos comandos verifican la frontera de diseño "el relay no crea objetos del kernel"; si aparecen entradas relacionadas, comprueba antes su origen (restos de configuraciones anteriores u otro software del host).

Los motivos de descarte se resumen en una línea de log debug cada 15s (en silencio si no hay cambios; "silencio significa que no hay descartes"):

```
switch network <networkID>: dropped unknown_destination=3 ratelimit=120 ...
```

| Motivo | Significado |
|---|---|
| `unknown_destination` | el mac1 del handshake no coincide con ningún miembro: clave incorrecta, o la lista de miembros no está sincronizada |
| `destination_without_endpoint` | el miembro destino todavía no ha sido reportado por el canal de observación (por ejemplo, está en línea pero aún no ha hecho handshake) |
| `unknown_index` | `receiver_index` no está en la tabla de sesiones: reinicio del switch, envejecimiento de sesión; el cliente se recupera renegociando |
| `ratelimit` | el miembro está limitado por su token bucket |
| `unknown_type` / `malformed_*` | no es un mensaje WireGuard válido |

Los handshakes vetados por el arbitraje se cuentan aparte (ver 1.3) y no entran en dropped.

Cuando necesites evidencia a nivel de envelope, activa la captura por red (desactivada por defecto): apunta el directorio de captura (`pcap_dir`) a una ruta escribible. Cada red escribe `<networkID>.pcap`, rotando a `<networkID>.1.pcap` al llegar a 64 MiB, y solo se conservan dos archivos. Los archivos contienen los bytes WG crudos que entran y salen del switch; con las claves privadas de los miembros, Wireshark puede descifrarlos.

## Lecturas relacionadas

- [Reenvío de relay WireGuard, parte 1: ip_forward del kernel y la cadena forward de nftables](./how-relay-wg-kernel-forward.md)
- [Reenvío de relay WireGuard, parte 2: redirección en TC ingress con eBPF](./how-relay-wg-ebpf-forward.md)

## Referencias

- [WireGuard protocol](https://www.wireguard.com/protocol/) — tipos de mensaje, mac1/mac2 y definiciones de los campos index
- [WireGuard paper](https://www.wireguard.com/papers/wireguard.pdf) — handshakes, rotación de keypairs y `REKEY_AFTER_TIME`
- [wireguard-go](https://github.com/WireGuard/wireguard-go) — base del dispositivo de observación (`conn.Bind`, `device.Device`, `tun.Device`)
- [RFC 7693](https://www.rfc-editor.org/rfc/rfc7693) — BLAKE2 (la función hash detrás de mac1)
