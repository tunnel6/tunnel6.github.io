# Referencia de configuración

> Esta página enumera los ajustes de `config.yaml` más utilizados para el despliegue y la operación de MarMesh Edge Server. La plantilla autoritativa es `config.example.yaml` del repositorio Edge: [tunnel6/edge](https://github.com/tunnel6/edge).

Standalone y Cloud usan el mismo instalador y escriben `/etc/edge/config.yaml` de forma predeterminada. Su formato de configuración y sus valores de despliegue predeterminados son idénticos; solo difieren el origen de descarga del binario y el modelo de coordinación centralizada.

## Orden de carga de la configuración

Prioridad de mayor a menor:

1. Parámetros de línea de comandos
2. Inyección de configuración de arranque (MCP `--startup.config_json` / `--startup.config_b64`)
3. Archivo de configuración YAML
4. Valores predeterminados integrados del binario

Cuando se usa la inyección de configuración de arranque, las variables de entorno `TUNNEL_LISTEN` y `PUBLIC_ADDRESS` pueden sustituir los campos correspondientes. Usa las sustituciones de línea de comandos para solucionar problemas de forma temporal; para cambios persistentes, edita el archivo `config.yaml` que realmente se carga y reinicia `edge.service`.

## Ejemplo de configuración mínima

```yaml
node:
  name: "edge"
  public_address: "203.0.113.10"

data_dir: "/var/lib/edge"

tunnel:
  listen: "0.0.0.0:9443"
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
  level: "info"
  file: "/var/log/edge.log"

proxy:
  http:
    enabled: true
    port: 18080
    https_port: 18443
    certificate_source: "upload"
    addr: "0.0.0.0:18080"
    timeout: 30s
    buffer: "16K"
    buffer_lock: false
    eager_start: false
  tcp:
    enabled: true
    port_min: 41000
    port_max: 42000
  udp:
    enabled: true
    port_min: 41000
    port_max: 42000
  wireguard:
    enabled: true
    interface_prefix: "wg-edge0"
    subnet: "10.99.0.1/24"
    listen_port_base: 59021
    key_dir: "/var/lib/edge/wireguard/keys"
    public_endpoint: "203.0.113.10"
    relay_enabled: true

channel:
  base_domain: "apps.example.com"
  custom_domain: ""
  alias_domain_policy: "disabled"
  p2p:
    enabled: false
    udp_addr: ""
```

Cuando `channel.base_domain` está vacío, el instalador desactiva el proxy HTTP/HTTPS de forma predeterminada.

## Ajustes comunes

| Ajuste | Descripción |
| --- | --- |
| `node.name` | Nombre visible de Edge. |
| `node.id` | Normalmente se deja vacío; Edge lo genera automáticamente y lo lee del directorio de datos. |
| `node.zone` | Identificador de región del nodo. |
| `node.type` | Tipo de nodo: `private`, `public` o `shared`. |
| `node.public_address` | IP pública o nombre DNS, sin protocolo ni puerto. |
| `data_dir` | Directorio de datos; valor predeterminado `/var/lib/edge`. |
| `tunnel.listen` | Dirección de escucha de Tunnel que usan los clientes para conectarse a Edge. |
| `tunnel.max_sessions` | Número máximo de sesiones concurrentes. |
| `tunnel.session_timeout` | Tiempo de espera de la sesión. |
| `tunnel.limits.max_per_session` | Cantidad de Tunnels permitidos por sesión; `0` significa sin límite. |
| `tunnel.limits.max_total` | Cantidad total de Tunnels de este Edge; `0` significa sin límite. |
| `tunnel.tls.ca/cert/key` | Si están vacíos, se usa el CA de Edge y el material TLS del directorio de datos. |
| `proxy.http.enabled` | Activa o desactiva el proxy HTTP/HTTPS. |
| `proxy.http.port` | Puerto de escucha HTTP. |
| `proxy.http.https_port` | Puerto de escucha HTTPS. |
| `proxy.http.addr` | Dirección de escucha del proxy HTTP. |
| `proxy.http.timeout` | Tiempo de espera de las solicitudes HTTP. |
| `proxy.http.buffer` | Tamaño del búfer de lectura HTTP; admite sufijos `K` y `M`. |
| `proxy.http.buffer_lock` | Bloquea el búfer y desactiva las ventanas dinámicas. |
| `proxy.http.eager_start` | Inicia el proxy HTTP inmediatamente al arrancar. |
| `proxy.http.certificate_source` | Origen del certificado HTTPS: `dns01` o `upload`. |
| `proxy.tcp.enabled` | Activa o desactiva el canal TCP. |
| `proxy.tcp.port_min/max` | Rango de puertos del canal TCP. |
| `proxy.udp.enabled` | Activa o desactiva el canal UDP. |
| `proxy.udp.port_min/max` | Rango de puertos del canal UDP. |
| `proxy.wireguard.enabled` | Activa o desactiva el relay WireGuard. |
| `proxy.wireguard.interface_prefix` | Prefijo de la interfaz WireGuard; valor predeterminado del despliegue `wg-edge0`. |
| `proxy.wireguard.subnet` | Subred WireGuard; valor predeterminado del despliegue `10.99.0.1/24`. |
| `proxy.wireguard.listen_port_base` | Puerto de escucha inicial del relay WireGuard; valor predeterminado del despliegue `59021`. |
| `proxy.wireguard.key_dir` | Directorio de claves WireGuard. |
| `proxy.wireguard.public_endpoint` | Dirección pública del relay anunciada a los pares. |
| `proxy.wireguard.relay_enabled` | Activa el relay de Edge para redes que admiten relay. |
| `channel.base_domain` | Dominio base del proxy HTTP; cuando está vacío, el instalador desactiva el proxy HTTP de forma predeterminada. |
| `channel.custom_domain` | Dominio personalizado; configúralo según el diseño real de certificados y DNS. |
| `channel.alias_domain_policy` | `disabled`, `optional` o `required`. |
| `channel.p2p.enabled` | Activa o desactiva P2P. |
| `channel.p2p.udp_addr` | Dirección de escucha UDP de P2P; un valor no vacío activa P2P. |
| `log.output` | `console` o `file`. |
| `log.file` | Ruta del archivo de registro. |
| `log.level` | `debug`, `info`, `warn`, `error`, `fatal` o `panic`. |

## Valores predeterminados y puertos

Para ver los puertos predeterminados generados por el instalador, las subredes WireGuard y los requisitos de firewall, consulta [Despliegue y parámetros: puertos predeterminados y firewall](./deploy.md#puertos-predeterminados-y-firewall).

Cuando no se usa el instalador ni se proporciona una configuración explícita, los valores integrados del binario pueden diferir de los valores de despliegue predeterminados del instalador. En producción, considera siempre `/etc/edge/config.yaml` y las sustituciones de parámetros de arranque como la fuente de verdad.

## Modificar la configuración

```bash
sudo cp /etc/edge/config.yaml /etc/edge/config.yaml.bak
sudoedit /etc/edge/config.yaml
sudo systemctl restart edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

Volver a ejecutar el instalador hace una copia de seguridad de la configuración anterior, pero regenera `config.yaml` con los parámetros de la instalación actual. Anota los ajustes personalizados antes de actualizar y verifícalos después; consulta [Despliegue y parámetros: actualización](./deploy.md#actualizacion).

## Conflictos de puertos

Primero usa `ss` para confirmar el uso de los puertos:

```bash
ss -H -lntu
```

El puerto de Tunnel, los rangos TCP/UDP, los rangos de WireGuard y los puertos HTTP/HTTPS habilitados no deben solaparse con otros procesos. También puedes dejar que `edge_evaluate_preflight` de MCP devuelva `resolved_options` sin conflictos según los resultados de la sonda.

## Documentación relacionada

- [Despliegue y parámetros](./deploy.md)
- [Operación y emparejamiento](./management.md)
- [WireGuard](./wireguard.md)
- [Referencia de CLI](./cli-reference.md)
