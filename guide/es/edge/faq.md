# Preguntas frecuentes

## ¿Debo elegir Standalone o Cloud?

Elige **MarMesh Standalone Edge Server** para un despliegue privado en un solo servidor, sin servicio de coordinación central y con emparejamiento manual. Elige **MarMesh Cloud Edge Server** para usar el sistema de cuentas de tunnel6.com, la sincronización entre dispositivos y la administración mediante el cliente MarMesh o el panel de control. Ambas ediciones son despliegues privados; consulta [Dos ediciones](./index.md#dos-ediciones) para ver la comparación completa.

## ¿Dónde descargo el binario?

Standalone y Cloud usan el mismo instalador, pero tienen orígenes predeterminados de binario diferentes. Para ver las direcciones de descarga, los comandos de instalación y los parámetros, consulta [Despliegue y parámetros](./deploy.md).

## Los números de `edge version` coinciden. ¿Es la misma edición?

No necesariamente. Ambas ediciones pueden usar el mismo número de versión y la misma versión de protocolo, así que no mires solo `Version:`. Comprueba `Edition: standalone|cloud`; en compilaciones antiguas, lee la descripción de `edge.service`. Consulta [Determinar Standalone o Cloud](./management.md#determinar-standalone-o-cloud).

## ¿Por qué Cloud no puede generar un comando de emparejamiento en el servidor?

Las cuentas, el emparejamiento y la sincronización entre dispositivos de Cloud los gestiona el sistema de cuentas de tunnel6.com. Usa el cliente MarMesh o [dash.tunnel6.com](https://dash.tunnel6.com). Una respuesta de MCP con `supported: false` es el comportamiento esperado.

## ¿Por qué `edge pair generate` no devuelve un Pairing Token?

Solo MarMesh Standalone Edge Server admite emparejamiento en el servidor, y `edge.service` debe estar en ejecución. Comprueba en este orden:

```bash
sudo /usr/local/bin/edge version
systemctl is-active edge
```

Para ver los pasos de emparejamiento y la vigencia del Pairing Token, consulta [Operación y emparejamiento](./management.md#emparejamiento).

## El servicio está active, pero los clientes no pueden conectarse. ¿Qué debo comprobar?

Sigue [Solución de problemas en ejecución](./management.md#solucion-de-problemas-en-ejecucion) para comprobar el estado del servicio, los registros y los puertos de escucha, y asegúrate de que [Puertos predeterminados y firewall](./deploy.md#puertos-predeterminados-y-firewall) estén permitidos para tu configuración real.

## Los puertos ya están en uso. ¿Qué debo hacer?

Usa `ss -H -lntu` para encontrar el proceso que usa el puerto y luego detén el servicio en conflicto o cambia los puertos de Edge. Consulta [Referencia de configuración: conflictos de puertos](./config-reference.md#conflictos-de-puertos).

## ¿Se pueden instalar ambas ediciones en la misma máquina?

No. Ambas ediciones usan `edge.service`, `/usr/local/bin/edge` y `/var/lib/edge`. Antes de cambiar de edición, detén el servicio, haz una copia de seguridad de la configuración y de los datos y elimina por completo la edición anterior.

## ¿Cómo actualizo?

Para ambas ediciones, vuelve a ejecutar el `install-edge.sh` más reciente con la misma edición y los parámetros de despliegue que quieras conservar. Consulta [Despliegue y parámetros: actualización](./deploy.md#actualizacion).

## ¿MCP inicia sesión en el servidor e instala Edge automáticamente?

No. MCP proporciona parámetros de despliegue, genera el script de instalación y valida los resultados. La ejecución la completa un Agent con acceso de terminal tras la confirmación del usuario, o el propio usuario en el servidor de destino. Consulta [Límites de seguridad de MCP](./mcp.md#limites-de-seguridad).
