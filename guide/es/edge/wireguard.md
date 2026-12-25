# Relay WireGuard de Edge

> Activa el relay WireGuard en MarMesh Edge Server. Para los pasos de configuración de red en el cliente, consulta [Redes WireGuard](../wireguard-networking.md).

## Configuración

Los instaladores de Standalone y Cloud usan la misma configuración predeterminada del relay WireGuard. Para ajustarla manualmente, edita el `config.yaml` que realmente se carga:

```yaml
proxy:
  wireguard:
    enabled: true
    interface_prefix: "wg-edge0"
    subnet: "10.99.0.1/24"
    listen_port_base: 59021
    public_endpoint: "203.0.113.10"
    relay_enabled: true
    key_dir: "/var/lib/edge/wireguard/keys"
```

- `public_endpoint` usa una IP pública o un nombre DNS sin puerto.
- `interface_prefix` genera el nombre de la interfaz WireGuard en el lado de Edge.
- `listen_port_base` es el puerto UDP inicial del relay; la reserva predeterminada es `59021-59040/udp`.

Reinicia el servicio después de modificar la configuración:

```bash
sudo systemctl restart edge
sudo /usr/local/bin/edge server status --config /etc/edge/config.yaml
```

## Firewall

Permite los puertos UDP del relay WireGuard. Rango predeterminado:

```bash
sudo ufw allow 59021:59040/udp
```

Si cambias `listen_port_base` o el intervalo de puertos, permite el rango real. Actualiza también el grupo de seguridad de la nube.

## Verificación

```bash
systemctl is-active edge
sudo /usr/local/bin/edge networks list
sudo /usr/local/bin/edge networks members <network-id>
ss -H -lnu
```

Estado del servidor y registros:

```bash
tail -n 100 /var/log/edge.log
journalctl -u edge -n 100 --no-pager
```

## Documentación relacionada

- [Despliegue y parámetros](./deploy.md)
- [Referencia de configuración](./config-reference.md)
- [Operación y emparejamiento](./management.md)
- [Redes WireGuard](../wireguard-networking.md)
