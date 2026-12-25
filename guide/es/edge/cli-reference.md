# Referencia de CLI

> Operaciones comunes de línea de comandos para MarMesh Edge Server. Todos los comandos usan el mismo binario `edge`.

## Uso básico

```bash
edge <command> [subcommand] [flags]
```

Parámetros globales comunes:

| Parámetro | Descripción |
| --- | --- |
| `--config`, `-c` | Especifica `config.yaml`. |
| `--data` | Sustituye el directorio de datos. |
| `--log-level` | `debug`, `info`, `warn` o `error`. |
| `--help` | Muestra la ayuda del comando. |

Las rutas de producción normalmente requieren `sudo`.

## Versión

```bash
edge version
```

La salida de Standalone incluye:

```text
Product: MarMesh Edge Server
Edition: standalone
Version: 1.5.0
Build:   -
Commit:  -
Runtime:  go1.27.0
```

No compares solo `Version:`. Para determinar la edición, usa `Edition:` o:

```bash
systemctl show edge.service --property=Description --value
```

## Gestión del servicio

```bash
edge server start --config /etc/edge/config.yaml
edge server stop
edge server restart --config /etc/edge/config.yaml
edge server status --config /etc/edge/config.yaml
edge server online --config /etc/edge/config.yaml
edge server offline --config /etc/edge/config.yaml
```

- `start` se ejecuta en primer plano; en producción normalmente se administra mediante `edge.service`.
- `stop` y `restart` actúan sobre el proceso local.
- `online` / `offline` reanudan o pausan los servicios de canal locales; no inician ni detienen `edge.service`.
- Puedes usar `edge server start --daemon` para ejecutar en modo demonio en segundo plano, pero se recomienda systemd.

Para ver los parámetros de sustitución de arranque completos, consulta [Despliegue y parámetros: parámetros de arranque](./deploy.md#parametros-de-arranque).

Operaciones de servicio comunes:

```bash
sudo systemctl status edge --no-pager
sudo systemctl restart edge
journalctl -u edge -f
```

## Emparejamiento

```bash
edge pair generate --owner --config /etc/edge/config.yaml
edge pair generate --config /etc/edge/config.yaml
edge pair generate --qr --config /etc/edge/config.yaml
edge pair status --config /etc/edge/config.yaml
```

- `--owner`: otorga permisos administrativos.
- Sin `--owner`: genera un comando de emparejamiento para un dispositivo normal.
- `--qr`: muestra también un código QR.
- El Pairing Token es válido durante una hora y se puede usar una sola vez.
- `edge.service` debe estar en ejecución.
- La edición Cloud no admite comandos de emparejamiento en el servidor; usa el cliente MarMesh o [dash.tunnel6.com](https://dash.tunnel6.com).

## Tunnels y canales

```bash
edge tunnel list --all
edge tunnel info <tunnel-id>
edge tunnel remove <tunnel-id>
edge tunnel clean --days 7

edge channel list --all
edge channel info <channel-id>
```

`tunnel remove` es una eliminación lógica; `tunnel clean` elimina permanentemente los Tunnels eliminados con una antigüedad superior al número de días especificado. Confirma el alcance antes de ejecutar la limpieza.

## Redes WireGuard

```bash
edge networks list
edge networks info <network-id>
edge networks members <network-id>
edge networks remove <network-id>
edge networks rate-limit <network-id> query
edge networks rate-limit <network-id> query <peer-ip>
edge networks rate-limit <network-id> set <peer-ip> 125000
edge networks rate-limit <network-id> set <peer-ip> 125000 500000
edge networks rate-limit <network-id> remove <peer-ip>
```

Los valores de límite de velocidad están en bytes por segundo. Los ejemplos anteriores representan una velocidad garantizada aproximada de 1 Mbps y una velocidad garantizada de 1 Mbps con un pico de 4 Mbps.

## Migración de certificados

`edge cert migrate` rota el CA local y todos los clientes deben emparejarse de nuevo. Ejecútalo solo después de comprender completamente el impacto y hacer una copia de seguridad:

```bash
edge cert migrate --acknowledge-repairing
```

Detén Edge antes de ejecutarlo:

```bash
sudo systemctl stop edge
sudo edge cert migrate --acknowledge-repairing
sudo systemctl start edge
```

## Solución de problemas

```bash
edge --help
edge server --help
edge server start --help
edge pair --help
edge networks --help
edge networks rate-limit --help
```

Para ver los parámetros de arranque, consulta [Despliegue y parámetros](./deploy.md#parametros-de-arranque). Para ver los ajustes de configuración, consulta [Referencia de configuración](./config-reference.md). Para ver el estado del servicio y el emparejamiento, consulta [Operación y emparejamiento](./management.md).
