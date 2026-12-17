/**
 * Zero-dependency proxy string parser shared by Chrome & Firefox extension builds.
 * Supports:
 *  - scheme://user:pass@host:port (including '@' in passwords & IPv6)
 *  - scheme://host:port:user:pass
 *  - user:pass@host:port
 *  - host:port:user:pass
 *  - host:port
 */

const ALLOWED_SCHEMES = new Set(["http", "https", "socks4", "socks5"]);

export function parseProxyString(raw, defaultScheme = "http") {
  if (typeof raw !== "string") throw new Error("Proxy string required");
  const text = raw.trim();
  if (!text) throw new Error("Empty proxy string");

  let scheme = String(defaultScheme).toLowerCase().trim();
  if (scheme === "socks5h") scheme = "socks5";

  let rest = text;
  const hasScheme = text.includes("://");
  if (hasScheme) {
    const [s, after] = text.split("://", 2);
    scheme = s.toLowerCase().trim() === "socks5h" ? "socks5" : s.toLowerCase().trim();
    rest = (after || "").split("/", 1)[0].trim();
  } else {
    rest = text.split("/", 1)[0].trim();
  }

  if (!ALLOWED_SCHEMES.has(scheme)) {
    throw new Error(`Unsupported scheme: ${scheme}`);
  }

  // Case 1: user:pass@host:port
  const atIdx = rest.lastIndexOf("@");
  if (atIdx !== -1) {
    const creds = rest.slice(0, atIdx);
    const hostPort = rest.slice(atIdx + 1);
    const parsedHp = tryParseHostPort(hostPort);
    if (parsedHp) {
      const cIdx = creds.indexOf(":");
      const username = cIdx === -1 ? creds : creds.slice(0, cIdx);
      const password = cIdx === -1 ? "" : creds.slice(cIdx + 1);
      return buildEndpoint({
        scheme,
        host: parsedHp.host,
        port: parsedHp.port,
        username: hasScheme ? safeDecode(username) : username,
        password: hasScheme ? safeDecode(password) : password,
      });
    }
  }

  // Case 2: [ipv6]:port[:user:pass]
  if (rest.startsWith("[")) {
    const end = rest.indexOf("]");
    if (end === -1 || rest[end + 1] !== ":") throw new Error("Invalid IPv6 proxy format");
    const host = rest.slice(1, end);
    const tail = rest.slice(end + 2);
    const c1 = tail.indexOf(":");
    if (c1 === -1) return buildEndpoint({ scheme, host, port: tail, username: "", password: "" });
    const port = tail.slice(0, c1);
    const credPart = tail.slice(c1 + 1);
    const c2 = credPart.indexOf(":");
    if (c2 === -1) throw new Error("Invalid IPv6 credentials format");
    return buildEndpoint({
      scheme,
      host,
      port,
      username: credPart.slice(0, c2),
      password: credPart.slice(c2 + 1),
    });
  }

  // Case 3: host:port OR host:port:user:pass
  const c1 = rest.indexOf(":");
  if (c1 === -1) throw new Error("Missing port in proxy string");
  const host = rest.slice(0, c1);
  const afterHost = rest.slice(c1 + 1);
  const c2 = afterHost.indexOf(":");
  if (c2 === -1) {
    return buildEndpoint({ scheme, host, port: afterHost, username: "", password: "" });
  }
  const port = afterHost.slice(0, c2);
  const afterPort = afterHost.slice(c2 + 1);
  const c3 = afterPort.indexOf(":");
  if (c3 === -1) throw new Error("Invalid host:port:user:pass format");
  return buildEndpoint({
    scheme,
    host,
    port,
    username: afterPort.slice(0, c3),
    password: afterPort.slice(c3 + 1),
  });
}

function tryParseHostPort(hp) {
  if (!hp || !hp.includes(":")) return null;
  if (hp.startsWith("[")) {
    const end = hp.indexOf("]");
    if (end === -1 || hp[end + 1] !== ":") return null;
    const portStr = hp.slice(end + 2);
    if (!/^\d+$/.test(portStr)) return null;
    return { host: hp.slice(1, end), port: Number(portStr) };
  }
  const idx = hp.lastIndexOf(":");
  const host = hp.slice(0, idx);
  const portStr = hp.slice(idx + 1);
  if (!host || !/^\d+$/.test(portStr)) return null;
  return { host, port: Number(portStr) };
}

function safeDecode(str) {
  try {
    return decodeURIComponent(str);
  } catch {
    return str;
  }
}

function buildEndpoint({ scheme, host, port, username, password }) {
  const cleanHost = String(host || "").trim();
  const numPort = Number(port);
  if (!cleanHost || /\s/.test(cleanHost)) throw new Error("Invalid proxy host");
  if (!Number.isInteger(numPort) || numPort < 1 || numPort > 65535) {
    throw new Error(`Invalid port: ${port}`);
  }
  return {
    scheme,
    host: cleanHost,
    port: numPort,
    username: String(username || ""),
    password: String(password || ""),
  };
}

export function formatMaskedSummary(profile) {
  if (!profile) return "Direct connection";
  const hostPort = profile.host.includes(":") ? `[${profile.host}]:${profile.port}` : `${profile.host}:${profile.port}`;
  return `${profile.scheme.toUpperCase()} · ${hostPort}`;
}

export function parseBypassList(raw) {
  const defaults = ["localhost", "127.0.0.1", "<local>"];
  if (!raw || typeof raw !== "string") return defaults;
  const items = raw
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return items.length ? Array.from(new Set(items)) : defaults;
}
