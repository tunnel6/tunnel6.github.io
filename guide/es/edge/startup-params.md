# Parámetros de arranque de Edge

> Tabla de verificación de `edge server start`, con tipos, valores predeterminados y valores permitidos/de referencia.

---

## 📋 Resumen

El servidor Edge se inicia y configura mediante parámetros de línea de comandos. Para los campos de configuración de arranque, el orden en tiempo de ejecución es:

```
Parámetros CLI > Variables de entorno > JSON de arranque > Archivo YAML > Valores predeterminados
```

Si no se indica `--startup.config_b64` ni `--startup.config_json`, los parámetros CLI siguen sobrescribiendo la configuración YAML. La configuración de arranque se guarda en `.edge_startup.json` y se reutiliza en los siguientes arranques hasta que otra configuración la reemplace.

### Uso básico

```bash
# Iniciar en primer plano
./edge server start --config config.yaml

# Iniciar como daemon
./edge server start --config config.yaml --daemon

# Especificar dirección pública
./edge server start --config config.yaml --public 203.0.113.1
```

---

## Lista de parámetros

### Parámetros globales

| Parámetro | Tipo | Predeterminado | Valores / Referencia | Descripción |
|-----------|------|----------------|----------------------|-------------|
| `--data` | string | predeterminado por plataforma | `/var/lib/edge`, `~/.edge` | Directorio de datos |
| `--log-level` | string | `info` | `debug` \| `info` \| `warn` \| `error` | Nivel de registro raíz |

### Proceso y rutas

| Parámetro | Forma corta | Tipo | Predeterminado | Valores / Referencia | Descripción |
|-----------|-------------|------|----------------|----------------------|-------------|
| `--config` | `-c` | string | `~/.yat/config.yml` | `~/.yat/config.yml`, `~/.yat/config.yaml` | Ruta del archivo de configuración; `.yaml` se usa como respaldo si falta `.yml` |
| `--daemon` | `-d` | bool | `false` | `true` \| `false` | Ejecutar como daemon |
| `--help` | `-h` | bool | `false` | `true` \| `false` | Mostrar ayuda |
| `--pid-file` | | string | predeterminado por plataforma | `/var/lib/edge/RUNNING`, `~/.edge/RUNNING` | Archivo PID |
| `--sock-file` | | string | predeterminado por plataforma | `/var/lib/edge/.edge.sock`, `~/.edge/.edge.sock` | Socket IPC |

### Red principal

| Parámetro | Tipo | Predeterminado | Valores / Referencia | Descripción |
|-----------|------|----------------|----------------------|-------------|
| `--public` | string | vacío | `203.0.113.1`, `edge.example.com` | IP o dominio público sin puerto |
| `--domain` | string | vacío | `apps.example.com` | Dominio personalizado para canales HTTP |
| `--controller.address` | string | vacío | `captain.yat.io:8808`, `captain.example.com:8808` | Dirección del servidor Controller |
| `--channel.alias_domain_policy` | string | vacío | `disabled` \| `optional` \| `required` | Política de dominios alias |
| `--tunnel.listen` | string | vacío | `0.0.0.0:9000` | Dirección de escucha del túnel |
| `--tunnel.max_sessions` | int | `0` | `1000` | Máximo de sesiones; `0` conserva el valor de configuración |

### Certificados TLS

| Parámetro | Tipo | Predeterminado | Valores / Referencia | Descripción |
|-----------|------|----------------|----------------------|-------------|
| `--tunnel.tls.ca` | string | vacío | `/etc/yat/edge/ca.crt` | Ruta del certificado CA TLS |
| `--tunnel.tls.cert` | string | vacío | `/etc/yat/edge/server.crt` | Ruta del certificado del servidor TLS |
| `--tunnel.tls.key` | string | vacío | `/etc/yat/edge/server.key` | Ruta de la clave privada del servidor TLS |

### Canales HTTP

| Parámetro | Tipo | Predeterminado | Valores / Referencia | Descripción |
|-----------|------|----------------|----------------------|-------------|
| `--channel.http.enable` | bool | `true` | `true` \| `false` | Habilitar canales/proxy HTTP |
| `--channel.http.port` | uint16 | `0` | `80` | Puerto del proxy HTTP |
| `--channel.https.port` | uint16 | `0` | `443` | Puerto del proxy HTTPS |
| `--channel.http.addr` | string | vacío | `:80`, `127.0.0.1:8080` | Dirección de escucha del proxy HTTP |
| `--channel.http.timeout` | duration | `0` | `30s` | Tiempo de espera de solicitudes del proxy HTTP |
| `--channel.http.buffer` | string | vacío | `16K`, `1M` | Tamaño del búfer de lectura del canal HTTP (sufijos K/M) |
| `--channel.http.buffer.lock` | bool | `false` | `true` \| `false` | Fijar el búfer a tamaño fijo y deshabilitar la ventana dinámica |
| `--channel.http.eager_start` | bool | `false` | `true` \| `false` | Iniciar el proxy HTTP durante el arranque |

### Canales TCP / UDP

| Parámetro | Tipo | Predeterminado | Valores / Referencia | Descripción |
|-----------|------|----------------|----------------------|-------------|
| `--channel.tcp.enable` | bool | `true` | `true` \| `false` | Habilitar canales TCP |
| `--channel.tcp.port_min` | uint16 | `0` | `30000` | Inicio del rango de puertos TCP |
| `--channel.tcp.port_max` | uint16 | `0` | `40000` | Fin del rango de puertos TCP |
| `--channel.udp.enable` | bool | `true` | `true` \| `false` | Habilitar canales UDP |
| `--channel.udp.port_min` | uint16 | `0` | `30000` | Inicio del rango de puertos UDP |
| `--channel.udp.port_max` | uint16 | `0` | `40000` | Fin del rango de puertos UDP |

### WireGuard

| Parámetro | Tipo | Predeterminado | Valores / Referencia | Descripción |
|-----------|------|----------------|----------------------|-------------|
| `--channel.wireguard.enable` | bool | `true` | `true` \| `false` | Habilitar los controladores WireGuard |
| `--channel.wireguard.relay_enabled` | bool | `false` | `true` \| `false` | Habilitar el runtime relay WireGuard alojado en Edge para redes compatibles |
| `--channel.wireguard.public_endpoint` | string | vacío | `203.0.113.1`, `edge.example.com` | Dirección pública del relay WireGuard sin puerto; por defecto `--public` / `node.public_address` |

### P2P

| Parámetro | Tipo | Predeterminado | Valores / Referencia | Descripción |
|-----------|------|----------------|----------------------|-------------|
| `--channel.p2p.udp_addr` | string | vacío | `0.0.0.0:9000` | Dirección UDP de P2P; un valor no vacío habilita P2P |
| `--server.capabilities.auto_enable` | bool | `true` | `true` \| `false` | Habilitar servicios automáticamente según las capacidades del cliente |
| `--server.capabilities.p2p` | bool | `true` | `true` \| `false` | Habilitar la capacidad P2P |

### Límites de túneles

| Parámetro | Tipo | Predeterminado | Valores / Referencia | Descripción |
|-----------|------|----------------|----------------------|-------------|
| `--tunnel.limits.max_per_session` | int | `0` | `0`, `5`, `10` | Máximo de definiciones de túnel por sesión de usuario; `0=ilimitado`, los valores negativos se normalizan a `0` |
| `--tunnel.limits.max_total` | int | `0` | `0`, `1000` | Máximo total de definiciones de túnel en este Edge; `0=ilimitado`, los valores negativos se normalizan a `0` |

<a id="edge-start-cert-algorithm"></a>

### Certificados y CSR

> ⭐ Parámetro clave: **`--cert.algorithm`**

| Parámetro | Tipo | Predeterminado | Valores / Referencia | Descripción |
|-----------|------|----------------|----------------------|-------------|
| **`--cert.algorithm`** | string | vacío | `rsa4096` \| `mldsa87` \| `dual` | Modo de algoritmo de certificados; un valor vacío explícito produce un error |
| `--csr.forwarder.enable` | bool | `true` | `true` \| `false` | Habilitar el reenviador CSR |
| `--csr.forwarder.subca_serial` | string | vacío | número de serie del sub-CA | Número de serie del sub-CA del reenviador CSR |

### Registros

| Parámetro | Tipo | Predeterminado | Valores / Referencia | Descripción |
|-----------|------|----------------|----------------------|-------------|
| `--log.output` | log_output | vacío | `console` \| `file` | Modo de salida; `edge server start` usa `file` por defecto si no se define |
| `--log.file` | string | vacío | `/var/log/edge.log` | Ruta del archivo cuando `--log.output=file` |
| `--log.level` | string | vacío | `debug` \| `info` \| `warn` \| `error` \| `fatal` \| `panic` | Nivel de registro del despliegue; el global por defecto es `info` |

### Diagnóstico

| Parámetro | Tipo | Predeterminado | Valores / Referencia | Descripción |
|-----------|------|----------------|----------------------|-------------|
| `--pprof-addr` | string | vacío | `127.0.0.1:6060` | Dirección de escucha HTTP para pprof; vacío deshabilita pprof |

### Inyección de configuración de arranque

| Parámetro | Tipo | Predeterminado | Valores / Referencia | Descripción |
|-----------|------|----------------|----------------------|-------------|
| `--startup.config_b64` | string | vacío | JSON codificado en Base64 | Configuración de arranque; normalmente la entrega Captain |
| `--startup.config_json` | string | vacío | JSON sin procesar | Configuración de arranque |

Ambos parámetros de configuración de arranque son mutuamente excluyentes.

---

## JSON de configuración de arranque

El JSON inyectado sigue el esquema `config.StartupParams`. Las variables de entorno `CONTROLLER_ADDRESS`, `TUNNEL_LISTEN` y `PUBLIC_ADDRESS` sobrescriben los valores JSON correspondientes; los parámetros CLI explícitos tienen mayor prioridad. El resolvedor de dirección pública prefiere `PUBLIC_IP`, después `--public` y después `node.public_address`.

```json
{
  "controller": { "address": "captain.yat.io:8808" },
  "node": {
    "public_address": "203.0.113.1",
    "scope": "private",
    "cert_algorithm": "rsa4096"
  },
  "tunnel": {
    "listen": "0.0.0.0:9000",
    "max_sessions": 1000,
    "limits": { "max_per_session": 5, "max_total": 1000 },
    "tls": { "ca": "", "cert": "", "key": "" }
  },
  "channel": {
    "custom_domain": "",
    "alias_domain_policy": "optional",
    "http": {
      "enable": true,
      "port": 80,
      "addr": "",
      "timeout": "30s",
      "buffer": "16K",
      "buffer_lock": false,
      "eager_start": false
    },
    "https": { "port": 443 },
    "tcp": { "enable": true, "port_min": 30000, "port_max": 40000 },
    "udp": { "enable": true, "port_min": 30000, "port_max": 40000 },
    "wireguard": {
      "enable": true,
      "relay_enabled": true,
      "public_endpoint": "203.0.113.1"
    },
    "p2p": { "udp_addr": "" }
  },
  "server": {
    "capabilities": { "auto_enable": true, "p2p": true }
  }
}
```

`node.scope` y `node.type` son alias entre sí y no pueden entrar en conflicto. Los valores admitidos son `private`, `public` y `shared`.

---

## 🔗 Documentación relacionada

- [Gestión del servidor Edge](./management.md) - Desplegar y gestionar Edge
- [Referencia de configuración](./config-reference.md) - Referencia completa de YAML
- [Redes WireGuard](../wireguard-networking.md) - Configuración detallada de WireGuard

---
*MarMesh Team*
