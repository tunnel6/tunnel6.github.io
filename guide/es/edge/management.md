# Operación y emparejamiento

> Administra el estado del servicio, la detección de edición, el emparejamiento y la operación diaria de MarMesh Edge Server. Para ver la instalación, los parámetros y la actualización, consulta [Despliegue y parámetros](./deploy.md).

## Servicios y rutas comunes

| Elemento | Ruta o nombre |
| --- | --- |
| Binario | `/usr/local/bin/edge` |
| Configuración | `/etc/edge/config.yaml` |
| Directorio de datos | `/var/lib/edge` |
| Archivo PID | `/var/lib/edge/RUNNING` |
| IPC Socket | `/var/lib/edge/.edge.sock` |
| Registro | `/var/log/edge.log` |
| Servicio systemd | `edge.service` |
| Unidad systemd | `/etc/systemd/system/edge.service` |

Standalone y Cloud usan `edge.service`, por lo que no pueden coexistir en el mismo host.

## Consultar el estado

```bash
systemctl status edge --no-pager
systemctl is-active edge
systemctl is-enabled edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

Ver registros:

```bash
journalctl -u edge -f
tail -f /var/log/edge.log
```

Reiniciar o recargar el servicio:

```bash
sudo systemctl restart edge
sudo systemctl daemon-reload
```

Ejecuta `daemon-reload` solo después de modificar el archivo de unidad systemd.

## Determinar Standalone o Cloud

No compares solo `Version:`. Standalone y Cloud pueden usar el mismo número de versión. Ejecuta primero:

```bash
sudo /usr/local/bin/edge version
```

Standalone muestra `Edition: standalone` y Cloud muestra `Edition: cloud`:

```text
Product: MarMesh Edge Server
Edition: standalone
Version: 1.5.0
Build:   -
Commit:  -
Runtime:  go1.27.0
```

Si una compilación antigua no incluye `Edition:` o el binario no está disponible, lee la descripción del servicio:

```bash
systemctl show edge.service --property=Description --value
```

- `MarMesh Standalone Edge Server` identifica la edición Standalone.
- `MarMesh Cloud Edge Server` identifica la edición Cloud.

La herramienta `edge_pair_server` de MCP usa el mismo orden de detección: lee primero `Edition:` y usa la descripción del servicio como alternativa.

## Emparejamiento

### MarMesh Standalone Edge Server

Standalone requiere emparejamiento manual. Después de iniciar el servicio, genera un Pairing Token de un solo uso en el servidor:

```bash
sudo /usr/local/bin/edge pair generate \
  --owner \
  --config /etc/edge/config.yaml
```

Para emparejar un dispositivo normal, omite `--owner`:

```bash
sudo /usr/local/bin/edge pair generate \
  --config /etc/edge/config.yaml
```

Añade `--qr` para mostrar también un código QR. La salida incluye:

- Edge ID
- Tunnel Address
- Pairing Token de un solo uso
- Rol del certificado

El Pairing Token es válido durante una hora y se puede usar una sola vez. Muéstralo solo al usuario que realiza el emparejamiento; no lo envíes a MCP, no lo escribas en tickets ni lo expongas en registros públicos.

Consultar el estado local de emparejamiento:

```bash
sudo /usr/local/bin/edge pair status --config /etc/edge/config.yaml
```

### MarMesh Cloud Edge Server

Cloud es la edición con coordinación centralizada y no admite `edge pair generate` en el servidor. Usa el cliente MarMesh o [dash.tunnel6.com](https://dash.tunnel6.com) para administrar el servidor. Las cuentas, el emparejamiento y la sincronización entre dispositivos los gestiona el sistema de cuentas de tunnel6.com.

Si MCP devuelve `supported: false` y apunta a `https://dash.tunnel6.com`, es el comportamiento esperado para la edición Cloud.

## Poner en línea y fuera de línea

```bash
sudo /usr/local/bin/edge server online --config /etc/edge/config.yaml
sudo /usr/local/bin/edge server offline --config /etc/edge/config.yaml
```

Estos comandos reanudan o pausan los servicios de canal locales; no inician ni detienen `edge.service`.

## Actualización

Para ver los pasos de actualización, la conservación de parámetros y la copia de seguridad de la configuración, consulta [Despliegue y parámetros: actualización](./deploy.md#actualizacion).

## Solución de problemas en ejecución

| Síntoma | Qué comprobar primero |
| --- | --- |
| El servicio no inicia | `systemctl status edge --no-pager`, `journalctl -u edge -n 100 --no-pager`, `/var/log/edge.log` |
| El servicio está active, pero los clientes no pueden conectarse | `ss -H -lntu`, `edge server status` y si el firewall y el grupo de seguridad de la nube permiten los puertos de Tunnel y del proxy |
| El estado indica que el servicio no está en ejecución | Confirma que `edge.service` está active y revisa `/var/log/edge.log` |
| No se puede generar un Pairing Token | Confirma que la edición es Standalone y que `edge.service` está en ejecución |
| Cloud rechaza un comando de emparejamiento | Cloud no admite emparejamiento en el servidor; usa el cliente MarMesh o dash.tunnel6.com |
| Los cambios de configuración no surten efecto | Reinicia `edge.service` y confirma que editaste el archivo `--config` que realmente se carga |
| Se instaló anteriormente otra edición en el host | Ambas ediciones usan `edge.service`; haz una copia de seguridad completa y elimina primero la edición anterior |

Para problemas durante el despliegue, consulta [Despliegue y parámetros: solución de problemas de despliegue](./deploy.md#solucion-de-problemas-de-despliegue). Para más preguntas, consulta [Preguntas frecuentes](./faq.md).
