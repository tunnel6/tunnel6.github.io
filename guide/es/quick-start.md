# Guía de inicio rápido

> En cinco minutos puedes instalar MarMesh, iniciar sesión, suscribirte a un Edge y publicar tu primer servicio local.

## Requisitos

- macOS 10.15 o posterior, Windows 10 o posterior, o Linux.
- Conexión a internet.
- Cuenta de MarMesh, con inicio de sesión por GitHub o Google.
- Un servicio local que quieras exponer, por ejemplo un servidor HTTP.

## Paso 1: instala el cliente

### macOS
1. Descarga el paquete `.dmg`.
2. Abre el paquete y arrastra MarMesh a **Applications**.
3. Inicia MarMesh desde Launchpad o la carpeta Aplicaciones.

> ⚠️ Si macOS avisa de que no puede verificar el desarrollador, abre **Ajustes del sistema → Privacidad y seguridad → Abrir igualmente**.

> 📖 Para todas las soluciones (corrección de un clic en el DMG, permiso desde Finder, comandos de Terminal, autofirma local), consulta la [Guía de instalación de macOS (build sin firmar)](./macos-unsigned-install.md).

### Windows
1. Descarga el instalador `.exe`.
2. Ejecuta el asistente de instalación.
3. Inicia MarMesh cuando termine.

### Linux Desktop

```bash
# Descarga el AppImage
chmod +x yat-*.AppImage
./yat-*.AppImage
```

### Linux CLI

Para servidores, contenedores y otros entornos Linux sin interfaz gráfica, usa el cliente CLI de Linux. Los siguientes comandos se basan en las notas de la versión de Linux.

#### Requisitos

- Linux x86_64 / aarch64
- Kernel de Linux 5.6 o posterior con soporte de WireGuard
- Privilegios de root o `CAP_NET_ADMIN`
- Docker 20.10 o posterior si usas la imagen de Docker

#### Opción 1: ejecutar con Docker

```bash
# Descarga la imagen (compatible con amd64 / arm64)
docker pull registry.cn-beijing.aliyuncs.com/pei/yat-fe-linux:latest

# Inicia el cliente y el Web Dashboard
docker run --name yat-client \
  --stop-timeout 60 \
  --cap-add NET_ADMIN \
  --device /dev/net/tun \
  -p 127.0.0.1:9909:9909 \
  --mount type=volume,src=yat-client-config,dst=/root/.config/yat \
  registry.cn-beijing.aliyuncs.com/pei/yat-fe-linux:latest
```

Después abre `http://127.0.0.1:9909`, entra en **Settings** e importa el archivo `share.json` exportado desde el cliente de escritorio.

#### Opción 2: ejecutar el binario CLI

```bash
# Descarga el binario correspondiente a tu arquitectura y dale permisos de ejecución
chmod +x yat-client

# Importa el paquete de configuración de red
sudo yat-client import share.json

# Inicia el owner en primer plano y el Web Dashboard
sudo yat-client serve --listen 127.0.0.1:9909
```

Abre `http://127.0.0.1:9909` para gestionar la conexión. Para scripts o uso temporal, ejecuta `sudo yat-client start` para conectarte sin la interfaz web.

Comandos habituales:

| Comando | Descripción |
|---------|-------------|
| `yat-client import <share.json>` | Importa un paquete de configuración de red |
| `yat-client serve [--listen ADDR]` | Ejecuta el owner en primer plano con Web Dashboard |
| `yat-client start` | Conecta en modo primer plano sin interfaz web |
| `yat-client status` | Muestra el estado de red guardado |
| `yat-client leave` | Sale de la red y elimina la interfaz WireGuard |
| `yat-client cert-info` | Muestra la información del certificado |

> 💡 Crear o actualizar una interfaz WireGuard requiere root o `CAP_NET_ADMIN`. Al alternar entre `import`, `serve` y otros comandos, usa la misma identidad y el mismo directorio de configuración.

---

## ⚡ Vista rápida de las capacidades de MarMesh Tunnel

[MarMesh Dashboard](https://dash.tunnel6.com) es la consola web para gestionar tu cuenta y tus recursos de MarMesh desde el navegador. Funciona como punto de entrada central para el acceso a la cuenta y la gestión de túneles.

1. Abre [https://dash.tunnel6.com](https://dash.tunnel6.com)
2. Inicia sesión con tu cuenta de MarMesh
3. Gestiona túneles, Edge y recursos relacionados desde el Dashboard

>  ![MarMesh Dashboard](../images/screenshot-dash.png) MarMesh Dashboard
> 
> Descripción: muestra la navegación del Dashboard y las vistas de gestión de recursos.

---

## Paso 2: inicia sesión

1. Abre MarMesh.
2. Elige **GitHub** o **Google**.
3. Autoriza el acceso en el navegador.
4. Vuelve al cliente; la sesión se guarda para el siguiente inicio.

Si el navegador no se abre automáticamente, copia el enlace que muestra MarMesh y ábrelo manualmente.

## Paso 3: suscríbete a un Edge

Un Edge es el punto público por el que entra el tráfico. La cuenta puede usar nodos oficiales, nodos compartidos por otros dispositivos o tu propio servidor.

1. Abre la página **Edges**.
2. Busca un Edge oficial cercano o un Edge compartido.
3. Pulsa **Subscribe**.
4. Comprueba que el nodo aparece como disponible.

>  ![Tunnel snapshot](../../guide/images/snapshot-edge-market.png) Página de Edge disponibles

## Paso 4: crea el primer túnel

Para la prueba, puedes usar un servidor HTTP local:

```bash
# Python
python3 -m http.server 3000

# Node.js
npx serve -l 3000 .
```

Después crea el túnel:

1. Entra en **Tunnels**.
2. Pulsa **+ Create Tunnel**.
3. Selecciona **HTTP Proxy**.
4. Elige el Edge suscrito.
5. Configura la dirección local como `127.0.0.1:3000`.
6. Guarda el túnel.

>  ![Tunnel snapshot](../../guide/images/snapshot-tunnel-create-01.png) Selección de aplicación
>  ![Tunnel snapshot](../../guide/images/snapshot-tunnel-create-02.png) Configuración del proxy HTTP
>  ![Tunnel snapshot](../../guide/images/snapshot-tunnel-create-03.png) Confirmación de creación

## Paso 5: arranca y prueba el túnel

1. Abre el túnel.
2. Pulsa **Start** y espera a que el estado sea `Running`.
3. Copia la dirección remota, con formato similar a `abc123.edge.myroxy.dev`.
4. Ábrela en un navegador.

Si ves el contenido del servidor local, el túnel funciona.

>  ![Tunnel snapshot](../../guide/images/snapshot-tunnel-status-01.png) Proceso de arranque
>  ![Tunnel snapshot](../../guide/images/snapshot-tunnel-status-02.png) Acceso desde el navegador

## Lista de comprobación

| Paso | Resultado esperado |
|------|--------------------|
| Cliente instalado | La aplicación se abre |
| Sesión iniciada | Aparece tu cuenta |
| Edge suscrito | El nodo está disponible |
| Túnel creado | Estado `Created` o `Stopped` |
| Túnel iniciado | Estado `Running` |
| Acceso remoto | El navegador muestra el servicio local |

## Problemas típicos

### No hay Edge disponible
Suscríbete primero a un Edge oficial o compartido. Si usas un servidor propio, confirma que está registrado y en línea.

### El túnel no arranca
Comprueba que el servicio local está activo, que el puerto no está ocupado y que la dirección local es correcta.

### La dirección remota no se abre
Revisa el estado del túnel, espera unos segundos tras el arranque y vuelve a copiar la dirección remota.

## Siguientes pasos

- [Gestión de túneles](./tunnel-management.md)
- [Aplicaciones y extensiones](./apps-and-extensions.md)
- [Dominios personalizados](./custom-domains.md)
- [Modos de transporte](./transport-modes.md)
- [Linux CLI](https://github.com/tunnel6/yat-fe-linux) - Notas de versión y uso del cliente Linux
- [MarMesh Dashboard](https://dash.tunnel6.com) - Consola web para gestionar recursos de MarMesh

---
*MarMesh Team*
