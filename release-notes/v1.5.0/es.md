# Notas de versión de MarMesh v1.5.0: el cifrado poscuántico ML-DSA-87 ya está disponible (desde v1.4.1)

## 🛡️ Criptografía poscuántica (PQC): ML-DSA-87

MarMesh 1.5.0 es compatible oficialmente con **ML-DSA-87**, un algoritmo de firma poscuántico definido por NIST FIPS 204, designado por NSA CNSA 2.0 y clasificado en el nivel de seguridad 5. Ofrece protección resistente a la computación cuántica para la autenticación mTLS y defiende RSA/ECC frente a los ataques posibles gracias a la computación cuántica.

- **Autenticación resistente a la computación cuántica:** Edge puede activar una cadena de certificados ML-DSA-87 para que la autenticación use certificados poscuánticos de extremo a extremo, con un mínimo de TLS 1.3 en toda la cadena.
- **Transición fluida:** La cadena clásica de certificados RSA-4096 sigue disponible. Las implementaciones existentes de Edge no se ven afectadas tras actualizar; las nuevas implementaciones deberían preferir ML-DSA-87.
- Consulta la referencia de configuración para activar el esquema de cifrado adecuado: https://tunnel.com/guide/edge/startup-params.html#certificates-csr

## ✨ Novedades y aspectos destacados

- **Network es compatible con subredes de entrada:** Declara el CIDR de una LAN detrás del dispositivo de un miembro (por ejemplo, `192.168.50.0/24`) para que los demás miembros puedan acceder a ella directamente sin configurar rutas. Es compatible con traducción NAT o reenvío por ruta, y los cambios se aplican inmediatamente después de guardar.
- **Visualización de la latencia de los enlaces:** Consulta el estado de latencia de los enlaces de red, las listas de miembros y los enlaces entre pares.

## 🔐 Edge y seguridad

- **Relé más seguro:** Los relés de Edge ya no descifran los datos. La comunicación entre nodos permanece cifrada de extremo a extremo.

## 🚀 Mejoras de experiencia

- Se mejoraron los avisos de compatibilidad de Edge y la experiencia de instalación en Linux para un uso más fluido.

## 🐞 Correcciones de errores

- Se corrigieron varios errores conocidos para mejorar aún más la estabilidad.
