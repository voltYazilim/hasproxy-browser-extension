# HasProxy Switcher & WebRTC Guard (Chrome · Edge · Firefox)

[![CI](https://github.com/voltYazilim/hasproxy-browser-extension/actions/workflows/ci.yml/badge.svg)](https://github.com/voltYazilim/hasproxy-browser-extension/actions/workflows/ci.yml)
[![Manifest V3](https://img.shields.io/badge/manifest-v3-blue.svg)](https://developer.chrome.com/docs/extensions/mv3/intro/)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](https://github.com/voltYazilim/hasproxy-browser-extension/blob/main/LICENSE)

**Lightweight, zero-tracker, open-source Manifest V3 proxy switcher for Chrome, Edge, Brave, and Firefox — works with any HTTP(S) or SOCKS5 proxy provider.**

## Features

- **One-Click Paste Parser:** Paste `host:port:user:pass`, `user:pass@host:port`, `socks5://...`, or IPv6 strings directly — no manual multi-field typing.
- **Silent Proxy Authentication:** Automatically responds to proxy auth challenges (`webRequest.onAuthRequired` / Firefox native SOCKS5 auth) with zero popups.
- **WebRTC Leak Guard:** Automatically switches browser WebRTC policy to `disable_non_proxied_udp` while a proxy profile is active.
- **Remote SOCKS5 DNS on Firefox:** Forces `proxyDNS: true` so DNS requests exit through the proxy node rather than your local ISP.
- **Live Exit IP & Geo Verification:** Confirms your active Exit IP, Country, City, ASN, and ISP directly inside the popup via [HasProxy IP Lookup](https://hasproxy.com/en/tools/ip-lookup).
- **100% Local Storage, Zero Analytics:** Profiles and credentials stay strictly in `storage.local` on your device.

## Build from Source

```bash
npm test
npm run build
```

- **Chrome / Edge / Brave:** Open `chrome://extensions`, enable **Developer mode**, click **Load unpacked**, and select `dist/chrome`.
- **Firefox:** Open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and select `dist/firefox/manifest.json`.

## Useful Proxy Tools & Resources

- [Online Bulk Proxy Checker](https://hasproxy.com/en/tools/proxy-checker) · [WebRTC & IP Test](https://hasproxy.com/en/tools/my-ip) · [Protocols & SOCKS5 UDP Ports](https://hasproxy.com/en/protocols)
- Need residential proxies (`$1/GB` flat, never expires, full SOCKS5 UDP, no KYC)? [HasProxy Residential](https://hasproxy.com/en/products/residential) · [Pricing](https://hasproxy.com/en/pricing)
- Open-source CLI companions: [`proxy-string-kit`](https://www.npmjs.com/package/proxy-string-kit) · [`antidetect-proxy-manager`](https://www.npmjs.com/package/antidetect-proxy-manager) · [`socks5-udp-checker`](https://pypi.org/project/socks5-udp-checker/)

Maintained by [Volt Yazilim](https://github.com/voltYazilim) / [HasProxy](https://hasproxy.com).
