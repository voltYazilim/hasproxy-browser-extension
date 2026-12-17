# Store Submission Pack (Firefox AMO · Chrome Web Store · Edge Add-ons)

## Listing Details
- **Extension Name:** HasProxy Switcher & WebRTC Guard
- **Short Summary (132 chars max):** Fast HTTP(S) & SOCKS5 proxy switcher with one-click paste parsing, silent auth, WebRTC leak guard, and live exit IP check.
- **Category:** Developer Tools / Privacy & Security
- **Homepage URL:** https://hasproxy.com/en/tools/proxy-checker
- **Support URL:** https://hasproxy.com/en/contact
- **Privacy Policy URL:** https://hasproxy.com/en/privacy
- **Source Code URL:** https://github.com/voltYazilim/hasproxy-browser-extension

## Detailed Description
Switch between HTTP, HTTPS, SOCKS4, and SOCKS5 proxies in one click — works with ANY proxy provider.

Key features:
• One-click paste parsing: paste host:port:user:pass, user:pass@host:port, socks5://user:pass@host:port, or IPv6 strings without filling separate fields.
• Unlimited local profiles with instant Direct / Proxy switching and toolbar status badge.
• Silent proxy authentication without repeated browser login dialogs.
• WebRTC Leak Guard: automatically applies disable_non_proxied_udp while a proxy is active.
• Custom domain bypass list (localhost, 127.0.0.1, internal hosts).
• Live Exit IP, Country, City, and ISP/ASN verification directly inside the popup.
• 100% open-source, zero ads, zero telemetry, zero remote code.

## Permission Justifications (for Chrome Web Store & Firefox AMO Reviewers)
- `proxy`: Required to apply the user's selected HTTP(S)/SOCKS proxy profile or restore direct browser connectivity.
- `storage`: Required to save proxy profiles, bypass domains, and the WebRTC guard toggle locally in `storage.local`. No data is synced or uploaded.
- `privacy`: Required strictly for the optional WebRTC Leak Guard (`privacy.network.webRTCIPHandlingPolicy`), which sets `disable_non_proxied_udp` when a proxy is active and restores `default` when disconnected.
- `webRequest` + `webRequestAuthProvider` (Chrome) / `webRequestBlocking` (Firefox): Required exclusively to answer `onAuthRequired` proxy authentication challenges (`details.isProxy === true`) using the credentials saved by the user.
- `<all_urls>`: Required so proxy routing and `onAuthRequired` work across websites visited by the user, and so the popup can verify the active public IP against `https://hasproxy.com/api/tools/my-ip` and `/api/tools/ip-lookup`.
- **Data Collection:** None. Credentials never leave the user's browser except during standard HTTP/SOCKS proxy authentication to the proxy server configured by the user.
