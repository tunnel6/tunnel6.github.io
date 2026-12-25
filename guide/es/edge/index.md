---
title: MarMesh Edge Server
description: Capacidades de MarMesh Edge Server, diferencias entre las ediciones Standalone y Cloud, y límites de privacidad del despliegue privado
---

# MarMesh Edge Server

> **MarMesh Edge Server** (o **Edge**) es un servicio de entrada y retransmisión desplegado de forma privada en infraestructura que controlas. Expone tráfico HTTP, HTTPS, TCP, UDP y WireGuard a internet.

Edge se ejecuta en un servidor Linux bajo tu control. tunnel6.com no aloja Edge ni tiene autoridad para acceder o administrar el servidor que despliegas.

## Qué hace Edge

```text
Visitante → MarMesh Edge Server (entrada pública) → Conexión autenticada → Servicio interno
```

Edge se encarga de:

- Proporcionar entradas públicas HTTP/HTTPS, TCP, UDP y WireGuard.
- Reenviar tráfico según las reglas de Tunnel o de red.
- Usar mTLS para establecer confianza entre clientes, pares y Edge.
- Proporcionar estado de ejecución, estado de Tunnel e información de emparejamiento a los clientes y puntos de entrada de administración.
- En la edición Cloud, informar a tunnel6 sobre datos de coordinación y estado de ejecución, y retransmitir el tráfico necesario a través de tunnel6.com.

## Dos ediciones

MarMesh Edge Server tiene dos ediciones. Ambas son **despliegues privados** y comparten el mismo instalador, parámetros de despliegue, parámetros de arranque, rutas, puertos predeterminados, formato de configuración y `edge.service`. Se diferencian en el modelo de coordinación, el punto de entrada de administración y el origen predeterminado del binario.

| Elemento | MarMesh Standalone Edge Server | MarMesh Cloud Edge Server |
| --- | --- | --- |
| Posicionamiento | Edición de servidor único | Edición con coordinación centralizada |
| Coordinación | Despliegue en un solo servidor sin servicio de coordinación central | tunnel6.com proporciona coordinación centralizada |
| Cuentas y sincronización | Independiente de las cuentas de la plataforma; emparejamiento manual con otros extremos | tunnel6.com proporciona el sistema completo de cuentas y la sincronización de datos entre dispositivos |
| Emparejamiento y administración | Emparejamiento manual con `edge pair` en el servidor | Se administra mediante el cliente MarMesh o [dash.tunnel6.com](https://dash.tunnel6.com); no admite `edge pair generate` en el servidor |
| Origen predeterminado del binario | Último artefacto de compilación vigente y compatible con la arquitectura en `tunnel6/edge` GitHub Actions | Última [versión de tunnel6/edge en GitHub Releases](https://github.com/tunnel6/edge/releases) |
| Recomendado para | Gestión totalmente autónoma, sin dependencia de coordinación central y con emparejamiento manual | Cuentas unificadas, sincronización entre dispositivos y un punto de entrada centralizado de administración |

::: tip Cloud no es una edición alojada
"Cloud" en **MarMesh Cloud Edge Server** se refiere a la coordinación centralizada y a las capacidades de cuenta. No significa que tunnel6.com aloje Edge. El servidor sigue siendo comprado, desplegado y mantenido por el usuario.
:::

### Lo que comparten ambas ediciones

- Ambas usan el mismo `install-edge.sh` y seleccionan la edición con `MAR_MESH_EDITION=standalone|cloud`.
- Ambas usan los mismos parámetros de despliegue, parámetros de arranque, comandos de verificación y proceso de actualización.
- Ambas se instalan en `/usr/local/bin/edge`, leen la configuración de `/etc/edge/config.yaml` y almacenan los datos en `/var/lib/edge`.
- Ambas usan `edge.service`, por lo que las dos ediciones no pueden instalarse al mismo tiempo en el mismo servidor.
- Ambas usan los mismos puertos de despliegue predeterminados. Consulta [Despliegue y parámetros: puertos predeterminados y firewall](./deploy.md#puertos-predeterminados-y-firewall).

## Identificar la edición instalada

No compares solo `Version:`. Standalone y Cloud pueden usar la misma versión y la misma versión de protocolo. Comprueba primero `Edition:`:

```bash
sudo /usr/local/bin/edge version
```

Las compilaciones nuevas muestran `Edition: standalone` o `Edition: cloud`. Si el binario no está disponible o una compilación antigua no incluye `Edition:`, inspecciona la descripción del servicio:

```bash
systemctl show edge.service --property=Description --value
```

Para ver el método completo, consulta [Operación y emparejamiento](./management.md#determinar-standalone-o-cloud).

## Despliegue privado y límites de seguridad

- Standalone y Cloud se ejecutan en servidores controlados por el usuario.
- tunnel6.com no aloja ni asume el control de la instalación de Edge del usuario. La plataforma de control no tiene autoridad para iniciar sesión en el servidor ni leer los datos de las aplicaciones.
- En la edición Cloud, solo Edge informa proactivamente datos de coordinación y estado de ejecución a tunnel6, y tunnel6.com proporciona la sincronización de cuentas y el relay de tráfico necesario.
- La sincronización de cuentas, la administración entre dispositivos y el relay de tráfico no otorgan privilegios de administrador del servidor.
- Las credenciales SSH, las claves privadas de Edge, las claves privadas de certificados y los Pairing Token no deben enviarse a MCP, al panel de control ni a registros públicos.

## Cómo elegir

- Elige **MarMesh Standalone Edge Server** si no necesitas un servicio de coordinación central y quieres realizar cada emparejamiento tú mismo en el servidor.
- Elige **MarMesh Cloud Edge Server** si quieres usar el sistema de cuentas de tunnel6.com, la sincronización entre dispositivos y la administración mediante el cliente MarMesh o un panel de control unificado.

## Documentación

| Documento | Contenido |
| --- | --- |
| [Despliegue y parámetros](./deploy.md) | Instalación, variables de entorno, parámetros de arranque, puertos predeterminados, verificación, actualización y solución de problemas de despliegue para ambas ediciones |
| [Asistente de despliegue MCP](./mcp.md) | Configurar Edge MCP en un Agent e iniciar directamente un despliegue |
| [Operación y emparejamiento](./management.md) | Estado del servicio, detección de edición, emparejamiento de Standalone, puntos de entrada de administración de Cloud y solución de problemas en ejecución |
| [Referencia de configuración](./config-reference.md) | Ajustes comunes de `config.yaml`, orden de carga y conflictos de puertos |
| [WireGuard](./wireguard.md) | Configuración del relay WireGuard en el lado de Edge |
| [Referencia de CLI](./cli-reference.md) | Comandos comunes de Edge CLI |
| [Preguntas frecuentes](./faq.md) | Preguntas frecuentes sobre despliegue, detección de edición y operación |
