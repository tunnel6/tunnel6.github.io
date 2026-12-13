# Configuración de Edge WireGuard

> Edge puede crear interfaces WireGuard, asignar direcciones a los miembros y reenviar tráfico entre ellos.

## Requisitos

- Puerto UDP accesible
- `config.yaml` con la sección `proxy.wireguard`

## Configuración

```yaml
proxy:
  wireguard:
    enabled: true
    relay_enabled: true
    public_endpoint: "edge.example.com"
    listen_port_base: 58021
```

Puedes sobrescribir el comportamiento con `--channel.wireguard.enable`, `--channel.wireguard.relay_enabled` y `--channel.wireguard.public_endpoint`.

## Firewall

```bash
sudo ufw allow 58021/udp

# Si usas iptables
sudo iptables -A INPUT -p udp --dport 58021 -j ACCEPT
```

## Recursos relacionados

- [Redes WireGuard](../wireguard-networking.md)
- [Referencia de configuración](./config-reference.md)
- [FAQ](./faq.md)

---
*MarMesh Team*
