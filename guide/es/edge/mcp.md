# MarMesh MCP

> MarMesh MCP es un asistente de despliegue que ayuda a un Agent a desplegar **MarMesh Edge Server**. Para ver los parámetros de instalación, los orígenes de descarga y los parámetros de arranque, consulta [Despliegue y parámetros](./deploy.md).

## Límites de seguridad

::: warning Aviso de seguridad
- MCP no inicia sesión en el servidor de destino por sí solo ni mantiene una sesión SSH; el despliegue real lo realiza el Agent mediante sus capacidades de terminal o el propio usuario.
- No envíes contraseñas SSH, claves privadas SSH, GitHub Tokens, claves privadas de Edge, claves privadas de certificados ni Pairing Token a MCP.
- Antes de instalar, revisa el script de instalación, los puertos y los dominios generados por el Agent.
- MCP no modifica el firewall automáticamente. El firewall del sistema y el grupo de seguridad de la nube deben permitir los puertos reales por separado.
- Si pides a un Agent que analice registros, proporciona solo resúmenes de errores desinfectados; no subas registros completos de producción.
:::

## Conectarse a un Agent

| Elemento | Valor |
| --- | --- |
| MCP URL | `https://api.tunnel6.com/mcp` |
| Nombre del servidor | `marmesh-edge-mcp` |
| Protocolo | `2026-07-28` |
| Transporte | Streamable HTTP sin estado, solo `POST /mcp` |
| Autenticación | Actualmente no requiere API Key |

Añade lo siguiente a la configuración MCP del Agent:

```json
{
  "mcpServers": {
    "marmesh-edge": {
      "type": "http",
      "url": "https://api.tunnel6.com/mcp",
      "protocolVersion": "2026-07-28"
    }
  }
}
```
> *O simplemente envía la URL de esta página a tu Agent.*

Los campos de configuración pueden variar ligeramente entre Agents. Lo esencial es:

- Seleccionar HTTP o Streamable HTTP como tipo de transporte.
- Usar `https://api.tunnel6.com/mcp` como URL.
- El cliente debe admitir MCP sin estado `2026-07-28`; no uses sesiones `initialize` antiguas.

Guarda la configuración, reinicia o recarga el Agent y confirma que la lista de herramientas incluye las herramientas de MarMesh Edge con el prefijo `edge_`.

## Prompt para enviar directamente al Agent

Copia el siguiente prompt y completa los datos según tu entorno:

```text
Usa el MarMesh Edge MCP configurado para ayudarme a desplegar MarMesh Edge Server.

Servidor de destino: <IP o nombre de host>
Edición: Standalone o Cloud
Dirección pública: <IP pública o DNS>
Dominio del proxy HTTP: <opcional; si se deja vacío, no se activa el proxy de dominio>
Otros parámetros de despliegue: <opcional; si se omite, se usan los valores predeterminados>

Standalone y Cloud tienen el mismo comportamiento y parámetros de despliegue. Primero verifica los parámetros de despliegue, el uso de puertos y los requisitos del firewall, y muéstrame el resultado para confirmarlo.
Después de la confirmación, genera el script de instalación para que lo revise. Si tienes acceso de terminal al servidor de destino, puedes ejecutarlo tras la confirmación; de lo contrario, entrégame el script y los comandos.
No envíes contraseñas SSH, claves privadas, GitHub Tokens, claves privadas de Edge, claves privadas de certificados ni Pairing Token a MCP.

Después del despliegue, verifica:
1. Product, Edition y Version de edge version
2. Si edge.service está active y enabled
3. Tunnel Address y los puertos de escucha reales
4. Si las entradas correspondientes están disponibles cuando se activa el proxy HTTP o WireGuard

Si la edición desplegada es Standalone, explica el procedimiento de emparejamiento en el servidor.
Si la edición desplegada es Cloud, no generes ningún comando de emparejamiento en el servidor; indícame que la administre mediante el cliente MarMesh o https://dash.tunnel6.com.
```

Versión más corta:

```text
Usa MarMesh Edge MCP para desplegar un Edge Server <Standalone/Cloud>.
Host de destino: <IP>
Dirección pública: <IP/DNS>
Primero comprueba los parámetros y los puertos; tras la confirmación, genera el script de instalación para que lo revise.
Después del despliegue, verifica edge.service, Edition, Tunnel Address y los puertos de escucha; no aceptes claves ni Pairing Token.
Para Standalone, termina explicando el emparejamiento con edge pair; para Cloud, indícame que use el cliente MarMesh o https://dash.tunnel6.com.
```

## Diferencias entre Standalone y Cloud

| Elemento | MarMesh Standalone Edge Server | MarMesh Cloud Edge Server |
| --- | --- | --- |
| Posicionamiento | Despliegue privado en un solo servidor sin servicio de coordinación central | Edición con coordinación centralizada; tunnel6.com proporciona el sistema de cuentas y la sincronización entre dispositivos |
| Compatibilidad de despliegue con MCP | Compatible | Compatible |
| Comportamiento y parámetros de despliegue | Idénticos | Idénticos |
| Origen predeterminado del binario | Diferente de Cloud; consulta [Despliegue y parámetros](./deploy.md) | Diferente de Standalone; consulta [Despliegue y parámetros](./deploy.md) |
| Emparejamiento en el servidor | Puede generar comandos `edge pair` | No compatible; usa el cliente MarMesh o [dash.tunnel6.com](https://dash.tunnel6.com) |
| Administración diaria | Edge CLI en el servidor del usuario | Cliente MarMesh o [dash.tunnel6.com](https://dash.tunnel6.com) |

Ambas ediciones son despliegues privados. tunnel6.com no aloja Edge ni tiene autoridad para acceder a los servidores o datos de aplicaciones desplegados por el usuario; en la edición Cloud, solo Edge informa datos de coordinación y estado de ejecución a tunnel6, y tunnel6.com proporciona la sincronización de cuentas y el relay de tráfico necesario.

La herramienta de emparejamiento en el servidor de MCP, `edge_pair_server`, solo admite Standalone. Antes de llamarla, proporciona la salida de `edge version`, la descripción del servicio systemd o la edición confirmada explícitamente por el usuario. La herramienta lee primero `Edition:` y, si no está disponible, usa la descripción del servicio. Para Standalone devuelve comandos `edge pair generate`; consulta [Operación y emparejamiento](./management.md#emparejamiento) para ver el procedimiento. Para Cloud devuelve `supported: false` e indica el cliente MarMesh y `https://dash.tunnel6.com`. Este es el comportamiento esperado y no significa que MCP no pueda desplegar Cloud.

## Preguntas frecuentes

### El Agent no muestra las herramientas de Edge

Confirma que el transporte sea HTTP/Streamable HTTP, que la URL sea `https://api.tunnel6.com/mcp` y que el cliente admita el protocolo `2026-07-28`. Reinicia el Agent después de cambiar la configuración.

### Error de `initialize` al conectar

Este MCP es un servicio sin estado y no admite sesiones `initialize` antiguas. Actualiza el cliente o usa un Agent que admita MCP Streamable HTTP sin estado.

### Por qué Cloud devuelve `supported: false`

Cloud no utiliza el flujo de emparejamiento en el servidor de Standalone. Administra las cuentas, los dispositivos y la sincronización entre dispositivos mediante el cliente MarMesh o [dash.tunnel6.com](https://dash.tunnel6.com).
