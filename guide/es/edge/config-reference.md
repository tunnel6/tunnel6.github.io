# Referencia de configuración de Edge

> Opciones principales y valores por defecto de `config.yaml`

## Orden de carga

```
Parámetros CLI > Variables de entorno > JSON de arranque > config.yaml > Valores predeterminados
```

Los parámetros CLI explícitos tienen prioridad sobre la configuración de arranque y el YAML. Consulte [Parámetros de arranque](./startup-params.md) para la lista completa.

## Ejemplo

```yaml
node:
  zone: "ap-northeast-1"
  type: "private"
  public_address: "edge.example.com"
  cert_algorithm: ""

controller:
  address: "captain.yat.io:8808"
  heartbeat_interval: 30s
  reconnect_interval: 5s
  tls:
    enabled: true
    ca: ""
    cert: "./certs/edge-tls.crt"
    key: "./certs/edge-tls.key"
  bootstrap:
    registration_secret: ""
    data: "/var/lib/edge"
    client_cert_validity: 8760h

tunnel:
  listen: "0.0.0.0:9000"
  max_sessions: 1000
  session_timeout: 5m
  limits:
    max_per_session: 5
    max_total: 1000
  tls:
    enabled: true
    ca: ""
    cert: ""
    key: ""

log:
  output: "file"
  file: "./certs/edge.log"
  level: "info"

proxy:
  http:
    enabled: true
    port: 80
    https_port: 443
    addr: ""
    timeout: 30s
    buffer: "16K"
    buffer_lock: false
    eager_start: false
  tcp:
    enabled: true
    port_min: 30000
    port_max: 40000
  udp:
    enabled: true
    port_min: 30000
    port_max: 40000
  wireguard:
    enabled: false
    interface: "wg0"
    subnet: "10.0.0.1/24"
    relay_enabled: false
    public_endpoint: ""
  ice:
    enabled: false
    udp_addr: ""

channel:
  custom_domain: ""
  alias_domain_policy: "optional"
  max_channels_per_user: 10
  max_channels_per_session: 10
  max_total_channels: 1000
  max_bandwidth_mbps: 100
  p2p:
    enabled: false
    udp_addr: ""
```

## Secciones principales

### `node`

| Clave | Predeterminado | Descripción |
|-------|----------------|-------------|
| `zone` | `default` | Zona del nodo |
| `type` | `private` | `private` / `public` / `shared` |
| `public_address` | vacío | IP o dominio público; sin puerto |
| `cert_algorithm` | vacío | `rsa4096` / `mldsa87` / `dual` |

### `controller`

| Clave | Predeterminado | Descripción |
|-------|----------------|-------------|
| `address` | `captain.tunnel6.com:8808` | Endpoint de Captain |
| `tls.enabled` | `true` | Habilita TLS |
| `bootstrap.registration_secret` | vacío | Si está vacío se usa `EDGE_SECRET` |
| `bootstrap.data` | Predeterminado por plataforma | Directorio de datos |
| `bootstrap.client_cert_validity` | `8760h` | Vigencia del certificado de cliente |

### `tunnel`

| Clave | Predeterminado | Descripción |
|-------|----------------|-------------|
| `listen` | `0.0.0.0:9000` | Dirección de escucha del túnel |
| `max_sessions` | `1000` | Sesiones simultáneas |
| `limits.max_per_session` | `0` | Límite por sesión de usuario; `0=ilimitado` |
| `limits.max_total` | `0` | Límite total del Edge; `0=ilimitado` |
| `tls.*` | vacío | Sin valores explícitos usa los certificados del directorio de datos |

### `proxy`

| Clave | Predeterminado | Descripción |
|-------|----------------|-------------|
| `http.enabled` / `http.port` / `http.https_port` | `true` / `80` / `443` | Proxy HTTP/HTTPS |
| `http.buffer` | `16K` | Búfer de lectura |
| `tcp.enabled` / `tcp.port_min` / `tcp.port_max` | `true` / `30000` / `40000` | Rango de puertos TCP |
| `udp.enabled` / `udp.port_min` / `udp.port_max` | `true` / `30000` / `40000` | Rango de puertos UDP |
| `wireguard.enabled` | `false` | Función WireGuard |
| `wireguard.relay_enabled` | `false` | Relay en el Edge |
| `ice.enabled` | `false` | P2P/ICE |

### `channel` y `log`

| Clave | Predeterminado | Descripción |
|-------|----------------|-------------|
| `channel.alias_domain_policy` | `optional` | `disabled` / `optional` / `required` |
| `channel.custom_domain` | vacío | Dominio personalizado |
| `channel.p2p.*` | vacío / `false` | Definir `udp_addr` habilita ICE automáticamente |
| `log.output` | vacío | `server start` usa `file` por defecto |
| `log.file` | vacío | Respaldo `/var/log/edge.log` cuando `output=file` |
| `log.level` | vacío | Sin valor explícito usa el nivel global `info` |

## Recursos relacionados

- [Parámetros de arranque](./startup-params.md)
- [CLI](./cli-reference.md)
- [Configuración de WireGuard](./wireguard.md)

---
*MarMesh Team*
