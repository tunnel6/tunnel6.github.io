# MarMesh v1.5.0 Release Notes: ML-DSA-87 Post-Quantum Encryption Is Now Available (Since v1.4.1)

## 🛡️ Post-Quantum Cryptography (PQC): ML-DSA-87

MarMesh 1.5.0 officially supports **ML-DSA-87**, a post-quantum signature algorithm defined by NIST FIPS 204, designated by NSA CNSA 2.0, and classified at security level 5. It provides quantum-resistant protection for mTLS authentication, defending RSA/ECC against attacks enabled by quantum computing.

- **Quantum-resistant authentication:** Edge can enable an ML-DSA-87 certificate chain so authentication uses post-quantum certificates end to end, with a minimum of TLS 1.3 across the chain.
- **Smooth transition:** The classic RSA-4096 certificate chain remains available. Existing Edge deployments are unaffected after upgrading; new deployments should prefer ML-DSA-87.
- See the configuration reference to enable the encryption scheme that suits you: https://tunnel.com/guide/edge/startup-params.html#certificates-csr

## ✨ New Features and Highlights

- **Network supports ingress subnets:** Declare a LAN CIDR behind a member device (for example, `192.168.50.0/24`) so other members can access it directly without configuring routes. NAT translation or route forwarding is supported, and changes take effect immediately after saving.
- **Link latency visualization:** View latency status for network links, member lists, and peer links.

## 🔐 Edge and Security

- **More secure relay:** Edge relays no longer decrypt data. Cross-node communication remains end-to-end encrypted.

## 🚀 Experience Improvements

- Improved Edge compatibility prompts and the Linux installation experience for smoother operations.

## 🐞 Bug Fixes

- Fixed several known bugs to further improve stability.
