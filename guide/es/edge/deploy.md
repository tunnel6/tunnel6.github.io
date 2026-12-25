# Despliegue y parámetros

> Despliega de forma privada **MarMesh Standalone Edge Server** o **MarMesh Cloud Edge Server** en un servidor Linux que controlas. Ambas ediciones usan el mismo instalador, los mismos parámetros de despliegue y de arranque, las mismas rutas, puertos, formato de configuración y `edge.service`. Solo cambian el origen predeterminado del binario y el modelo de coordinación centralizada.

## Requisitos previos

- Un servidor Linux; se recomienda disponer de una dirección IPv4 pública o un nombre DNS público.
- `systemd` operativo.
- Arquitectura `amd64` o `arm64`.
- Privilegios de root o `sudo`.
- El instalador siempre requiere `ss`.
- Los orígenes de descarga predeterminados requieren `curl` y `sha256sum`; resolver artefactos de GitHub Actions para Standalone también requiere `jq` y `unzip`.
- Introduce una dirección IP pública o un nombre DNS sin esquema, puerto ni ruta.

## Elegir una edición

- **MarMesh Standalone Edge Server**: despliegue privado en un solo servidor, sin servicio de coordinación central. El emparejamiento se realiza manualmente con `edge pair`. Usa artefactos de compilación de GitHub Actions de forma predeterminada.
- **MarMesh Cloud Edge Server**: edición con coordinación centralizada que usa el sistema de cuentas de tunnel6.com, la sincronización entre dispositivos y la administración mediante el cliente MarMesh o el panel de control. Usa GitHub Releases de forma predeterminada.

Ambas ediciones se ejecutan en servidores que controla el usuario. Para ver la comparación completa, consulta [Descripción de las ediciones](./index.md#dos-ediciones).

## Instalador y rutas de instalación

Ambas ediciones usan `scripts/install-edge.sh` del repositorio Edge:

```bash
curl -fsSL https://raw.githubusercontent.com/tunnel6/edge/github/scripts/install-edge.sh \
  -o install-edge.sh
```

Si la rama de publicación actual es diferente, obtén `install-edge.sh` del repositorio o artefacto de compilación correspondiente de Edge. El instalador administra las siguientes rutas:

| Elemento | Ruta |
| --- | --- |
| Binario | `/usr/local/bin/edge` |
| Configuración | `/etc/edge/config.yaml` |
| Directorio de datos | `/var/lib/edge` |
| Archivo PID | `/var/lib/edge/RUNNING` |
| IPC Socket | `/var/lib/edge/.edge.sock` |
| Registro | `/var/log/edge.log` |
| Servicio systemd | `edge.service` |
| Unidad systemd | `/etc/systemd/system/edge.service` |

::: warning Las dos ediciones no pueden coexistir
Ambas ediciones usan `edge.service`, `/usr/local/bin/edge`, `/etc/edge` y `/var/lib/edge`. Solo se puede instalar una edición en un servidor. Antes de cambiar de edición, detén el servicio, haz una copia de seguridad de la configuración y de los datos y elimina por completo la edición anterior.
:::

## Instalar Standalone

```bash
sudo env \
  MAR_MESH_EDITION=standalone \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

De forma predeterminada, Standalone selecciona el artefacto de compilación más reciente, vigente y compatible con la arquitectura en `tunnel6/edge` GitHub Actions:

| Arquitectura | Actions artifact | Binario tras la extracción |
| --- | --- | --- |
| `amd64` | `dist-linux-amd64` | `edge-linux-amd64` |
| `arm64` | `dist-linux-arm64` | `edge-linux-arm64` |

El instalador verifica el binario con el archivo `.sha256` del mismo directorio. Si se requiere autenticación para descargar artefactos de Actions, proporciona `MAR_MESH_GITHUB_TOKEN` o `GITHUB_TOKEN` en el entorno del servidor de destino:

```bash
sudo env \
  MAR_MESH_EDITION=standalone \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  MAR_MESH_GITHUB_TOKEN=github_pat_xxx \
  bash ./install-edge.sh
```

No envíes un GitHub Token a MCP. Para fijar una compilación concreta, usa `MAR_MESH_EDGE_ARTIFACT_ID` en el servidor de destino.

Una vez instalado, completa el emparejamiento único de Standalone según [Operación y emparejamiento: emparejamiento](./management.md#emparejamiento).

## Instalar Cloud

Cloud usa exactamente el mismo comando de instalación que Standalone; solo cambia la edición a `cloud`:

```bash
sudo env \
  MAR_MESH_EDITION=cloud \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

Cloud descarga y verifica binarios de la [última versión de tunnel6/edge](https://github.com/tunnel6/edge/releases/latest) de forma predeterminada:

```text
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-amd64
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-arm64
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-amd64.sha256
https://github.com/tunnel6/edge/releases/latest/download/edge-linux-arm64.sha256
```

Después de instalar Cloud, administra las cuentas, los dispositivos y la sincronización entre dispositivos mediante el cliente MarMesh o [dash.tunnel6.com](https://dash.tunnel6.com). Cloud no admite `edge pair generate` en el servidor.

::: tip No existe un instalador independiente para Cloud
tunnel6.com no aloja Cloud y no requiere un flujo de instalación diferente. Usa el mismo `install-edge.sh` con `MAR_MESH_EDITION=cloud`.
:::

## Binarios sin conexión y personalizados

Para instalaciones sin conexión o para fijar una versión, usa estas sustituciones:

| Método | Variable de entorno del instalador | Parámetro de MCP |
| --- | --- | --- |
| Binario local en el servidor de destino | `MAR_MESH_EDGE_BIN` | `binary_path` |
| URL explícita de descarga HTTP/HTTPS | `MAR_MESH_EDGE_URL` | `binary_url` |
| Reutilizar el binario instalado | `MAR_MESH_EDGE_KEEP_EXISTING=1` | — |

El instalador selecciona el binario en este orden: primero un binario local si existe; en caso contrario, una URL explícita; si no se proporciona ninguno y `MAR_MESH_EDGE_KEEP_EXISTING=1` está definido, el binario instalado; de lo contrario, el origen predeterminado de la edición.

Si junto a la URL explícita o al binario local existe un archivo `.sha256` con el mismo nombre, el instalador verifica su integridad. Los orígenes de descarga predeterminados exigen un archivo de verificación.

## Parámetros de despliegue y variables de entorno

Los siguientes parámetros se comportan igual en Standalone y Cloud. El asistente de despliegue MCP usa el mismo conjunto de parámetros; los parámetros de MCP que no aparecen aquí usan los valores predeterminados del instalador cuando se omiten.

### Parámetros básicos y de descarga

| Variable de entorno del instalador | Parámetro de MCP | Valor predeterminado | Descripción |
| --- | --- | --- | --- |
| `MAR_MESH_EDITION` | `edition` | `standalone` | `standalone` o `cloud`. |
| `MAR_MESH_EDGE_PUBLIC_IP` | `public_ip` | Detección automática | IP pública o nombre DNS; obligatorio en MCP. |
| `MAR_MESH_EDGE_BASE_DOMAIN` | `base_domain` | Vacío | Activa el proxy de dominio HTTP/HTTPS cuando se establece; desactivado cuando está vacío. |
| `MAR_MESH_EDGE_BIN` | `binary_path` | `/tmp/edge` | Ruta del binario local en el servidor de destino; se usa primero si el archivo existe. |
| `MAR_MESH_EDGE_URL` | `binary_url` | Vacío | URL explícita de descarga del binario que sustituye el origen predeterminado de la edición. |
| `MAR_MESH_EDGE_KEEP_EXISTING` | — | `0` | Si se establece en `1`, reutiliza el `/usr/local/bin/edge` instalado. |
| `MAR_MESH_EDGE_ARTIFACT_ID` | — | Vacío | Fija el artefacto de GitHub Actions usado por Standalone. |
| `MAR_MESH_GITHUB_TOKEN` / `GITHUB_TOKEN` | — | Vacío | Lo usa Standalone para descargar artefactos restringidos de Actions; no lo envíes a MCP. |
| `MAR_MESH_GITHUB_REPO` | — | `tunnel6/edge` | Sustituye el repositorio de GitHub; úsalo solo para un espejo o repositorio de pruebas. |

### Parámetros de puertos y WireGuard

| Variable de entorno del instalador | Parámetro de MCP | Valor predeterminado | Descripción |
| --- | --- | --- | --- |
| `MAR_MESH_EDGE_TUNNEL_PORT` | `tunnel_port` | `9443` | Puerto TCP de Tunnel. |
| `MAR_MESH_EDGE_HTTP_PORT` | `http_port` | `18080` | Puerto del proxy HTTP. |
| `MAR_MESH_EDGE_HTTPS_PORT` | `https_port` | `18443` | Puerto del proxy HTTPS. |
| `MAR_MESH_EDGE_TCP_PORT_MIN` | `tcp_port_min` | `41000` | Límite inferior del rango de puertos del canal TCP. |
| `MAR_MESH_EDGE_TCP_PORT_MAX` | `tcp_port_max` | `42000` | Límite superior del rango de puertos del canal TCP. |
| `MAR_MESH_EDGE_UDP_PORT_MIN` | `udp_port_min` | `41000` | Límite inferior del rango de puertos del canal UDP. |
| `MAR_MESH_EDGE_UDP_PORT_MAX` | `udp_port_max` | `42000` | Límite superior del rango de puertos del canal UDP. |
| `MAR_MESH_EDGE_WG_PORT_BASE` | `wg_port_base` | `59021` | Primer puerto UDP del relay WireGuard. |
| `MAR_MESH_EDGE_WG_PORT_SPAN` | `wg_port_span` | `20` | Cantidad de puertos reservados para el relay WireGuard. |
| `MAR_MESH_EDGE_WG_PREFIX` | `wg_prefix` | `wg-edge0` | Prefijo de la interfaz WireGuard. |
| `MAR_MESH_EDGE_WG_SUBNET` | `wg_subnet` | `10.99.0.1/24` | Subred IPv4 de WireGuard. |

## Parámetros de arranque

La unidad systemd generada por el instalador inicia Edge con:

```bash
/usr/local/bin/edge server start --config /etc/edge/config.yaml --data /var/lib/edge
```

Los parámetros de línea de comandos solo sustituyen valores de forma temporal para este arranque. Los cambios persistentes deben escribirse en `/etc/edge/config.yaml` y aplicarse reiniciando `edge.service`; no acumules muchos parámetros de sustitución en `ExecStart` de systemd. El siguiente comando siempre es la referencia para la lista completa de parámetros:

```bash
edge server start --help
```

### Generales, registros e inyección

| Parámetro | Descripción |
| --- | --- |
| `--config`, `-c` | Especifica el archivo de configuración YAML; el servicio del sistema usa `/etc/edge/config.yaml`. |
| `--data` | Sustituye el directorio de datos; el servicio del sistema usa `/var/lib/edge`. |
| `--daemon`, `-d` | Ejecuta como demonio; en producción se recomienda usar systemd. |
| `--public` | IP pública o nombre DNS sin puerto; sustituye `node.public_address`. |
| `--pprof-addr` | Activa un listener HTTP de pprof, por ejemplo `127.0.0.1:6060`; se desactiva cuando está vacío. |
| `--log-level` | Nivel global de registro. |
| `--log.output` | Salida del registro: `console` o `file`. |
| `--log.file` | Ruta del archivo de registro cuando `log.output=file`. |
| `--log.level` | Sustituye el nivel de registro: `debug`, `info`, `warn`, `error`, `fatal` o `panic`. |
| `--startup.config_json` | Inyección de configuración JSON de arranque usada por MCP o por un despliegue automatizado. |
| `--startup.config_b64` | Inyección de configuración JSON de arranque codificada en Base64; no se puede combinar con `--startup.config_json`. |

Cuando se usa la inyección de configuración de arranque, las variables de entorno `TUNNEL_LISTEN` y `PUBLIC_ADDRESS` pueden sustituir los campos correspondientes.

### Tunnel y dominios

| Parámetro | Descripción |
| --- | --- |
| `--tunnel.listen` | Dirección de escucha de Tunnel, por ejemplo `0.0.0.0:9443`. |
| `--tunnel.max_sessions` | Número máximo de sesiones simultáneas. |
| `--tunnel.limits.max_per_session` | Número de Tunnels permitidos por sesión; `0` significa sin límite. |
| `--tunnel.limits.max_total` | Número total de Tunnels de este Edge; `0` significa sin límite. |
| `--tunnel.tls.ca` | Ruta del certificado CA de Tunnel TLS. |
| `--tunnel.tls.cert` | Ruta del certificado Tunnel TLS. |
| `--tunnel.tls.key` | Ruta de la clave privada Tunnel TLS. |
| `--domain` | Dominio HTTP personalizado. |
| `--channel.base_domain` | Dominio base del canal HTTP; obligatorio cuando se usa el proxy HTTP. |
| `--channel.alias_domain_policy` | Política de dominios de alias: `disabled`, `optional` o `required`. |
| `--channel.https.certificate_source` | Origen del certificado HTTPS: `dns01` o `upload`. |

### HTTP/HTTPS y TCP/UDP

| Parámetro | Descripción |
| --- | --- |
| `--channel.http.enable` | Activa o desactiva el proxy HTTP/HTTPS. |
| `--channel.http.port` | Puerto del proxy HTTP. |
| `--channel.https.port` | Puerto del proxy HTTPS. |
| `--channel.http.addr` | Dirección de escucha del proxy HTTP. |
| `--channel.http.timeout` | Tiempo de espera de las solicitudes HTTP. |
| `--channel.http.buffer` | Tamaño del búfer de lectura HTTP; admite sufijos `K` y `M`. |
| `--channel.http.buffer.lock` | Bloquea el búfer y desactiva las ventanas dinámicas. |
| `--channel.http.eager_start` | Inicia el proxy HTTP inmediatamente al arrancar. |
| `--channel.tcp.enable` | Activa o desactiva el canal TCP. |
| `--channel.tcp.port_min` | Límite inferior del rango de puertos del canal TCP. |
| `--channel.tcp.port_max` | Límite superior del rango de puertos del canal TCP. |
| `--channel.udp.enable` | Activa o desactiva el canal UDP. |
| `--channel.udp.port_min` | Límite inferior del rango de puertos del canal UDP. |
| `--channel.udp.port_max` | Límite superior del rango de puertos del canal UDP. |

### WireGuard, P2P y capacidades

| Parámetro | Descripción |
| --- | --- |
| `--channel.wireguard.enable` | Activa o desactiva el procesamiento del relay WireGuard. |
| `--channel.wireguard.relay_enabled` | Activa el entorno de relay de Edge para redes que admiten relay. |
| `--channel.wireguard.public_endpoint` | Dirección pública del relay WireGuard anunciada a los pares, sin puerto. |
| `--server.capabilities.auto_enable` | Activa servicios automáticamente según las capacidades del cliente. |
| `--server.capabilities.p2p` | Activa o desactiva la capacidad P2P en Edge. |
| `--channel.p2p.udp_addr` | Dirección de escucha UDP de P2P; P2P se activa cuando no está vacía. |

## Puertos predeterminados y firewall

Los siguientes son los **valores de despliegue predeterminados generados por el instalador** y son idénticos para Standalone y Cloud:

| Uso | Valor predeterminado |
| --- | --- |
| Tunnel | `9443/tcp` |
| Proxy HTTP | `18080/tcp`; se activa al definir `MAR_MESH_EDGE_BASE_DOMAIN` |
| Proxy HTTPS | `18443/tcp`; se activa al definir `MAR_MESH_EDGE_BASE_DOMAIN` |
| Canal TCP | `41000-42000/tcp` |
| Canal UDP | `41000-42000/udp` |
| Relay WireGuard | `59021-59040/udp` |
| Subred WireGuard | `10.99.0.1/24` |

Estos son valores predeterminados del instalador, no fallbacks integrados para todos los escenarios de binario sin instalador. Si no se usa el instalador ni una configuración explícita, los valores integrados del binario pueden ser diferentes. Los puertos reales siempre se determinan por `/etc/edge/config.yaml` y las sustituciones de los parámetros de arranque.

El instalador no modifica el firewall automáticamente. Confirma que el firewall del sistema y el grupo de seguridad de la nube permitan los valores configurados, por ejemplo con UFW:

```bash
sudo ufw allow 9443/tcp
sudo ufw allow 41000:42000/tcp
sudo ufw allow 41000:42000/udp
sudo ufw allow 59021:59040/udp
```

Permite `18080/tcp` y `18443/tcp` solo cuando el proxy de dominio HTTP/HTTPS esté activado.

## Verificar la instalación

```bash
sudo /usr/local/bin/edge version
sudo systemctl status edge --no-pager
systemctl is-active edge
systemctl is-enabled edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

`edge version` debe mostrar la edición correspondiente:

```text
Edition: standalone
```

O:

```text
Edition: cloud
```

El servicio debe estar `active` y `enabled`. No compares solo `Version:`; para determinar la edición con más detalle, consulta [Operación y emparejamiento: determinar Standalone o Cloud](./management.md#determinar-standalone-o-cloud).

Puntos de entrada de administración tras la instalación:

- **Standalone**: genera un Pairing Token de un solo uso según [Emparejamiento](./management.md#emparejamiento).
- **Cloud**: administra el servidor mediante el cliente MarMesh o [dash.tunnel6.com](https://dash.tunnel6.com).

## Actualización

Vuelve a ejecutar el `install-edge.sh` más reciente con la misma edición y los parámetros de despliegue que quieras conservar. El instalador detiene el servicio anterior, reemplaza el binario, hace una copia de seguridad del `config.yaml` existente, conserva el directorio de datos y luego inicia el nuevo servicio.

```bash
sudo env \
  MAR_MESH_EDITION=standalone \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

```bash
sudo env \
  MAR_MESH_EDITION=cloud \
  MAR_MESH_EDGE_PUBLIC_IP=203.0.113.10 \
  bash ./install-edge.sh
```

El instalador hace una copia de seguridad de la configuración anterior, pero regenera `config.yaml` con los parámetros de esta instalación; no fusiona los cambios manuales. Antes de actualizar, anota los parámetros personalizados como `MAR_MESH_EDGE_BASE_DOMAIN`, los puertos y la configuración de WireGuard, y compruébalos uno por uno después de actualizar.

## Solución de problemas de despliegue

```bash
systemctl status edge --no-pager
journalctl -u edge -n 100 --no-pager
tail -n 100 /var/log/edge.log
```

Con los orígenes de descarga predeterminados, Standalone debe poder acceder a los artefactos de GitHub Actions y Cloud debe poder acceder a GitHub Releases. Los repositorios privados pueden requerir `MAR_MESH_GITHUB_TOKEN` o `GITHUB_TOKEN` en el entorno del servidor de destino. La falta de `jq`, `unzip`, `curl` o `sha256sum`, así como los proxies de red corporativos o las restricciones de acceso a GitHub, pueden provocar fallos de descarga. En ese caso, cambia a un binario local revisado o a una URL de descarga explícita.

Otras causas comunes incluyen puertos ocupados, una dirección pública que no se puede resolver o un firewall que no permite los puertos. Para problemas en ejecución, consulta [Operación y emparejamiento: solución de problemas en ejecución](./management.md#solucion-de-problemas-en-ejecucion). Para preguntas frecuentes, consulta [Preguntas frecuentes](./faq.md).
