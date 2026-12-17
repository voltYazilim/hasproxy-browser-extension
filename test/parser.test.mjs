import assert from "node:assert/strict";
import test from "node:test";
import { formatMaskedSummary, parseBypassList, parseProxyString } from "../shared/parser.js";

test("parses host:port:user:pass, user:pass@host:port, socks5h, and IPv6", () => {
  const p1 = parseProxyString("p1.hasproxy.com:12000:u-country-us:secret", "socks5");
  assert.deepEqual(p1, {
    scheme: "socks5",
    host: "p1.hasproxy.com",
    port: 12000,
    username: "u-country-us",
    password: "secret",
  });

  const p2 = parseProxyString("socks5h://alice:p@ss@rs.hasproxy.com:1082");
  assert.equal(p2.scheme, "socks5");
  assert.equal(p2.username, "alice");
  assert.equal(p2.password, "p@ss");
  assert.equal(p2.host, "rs.hasproxy.com");
  assert.equal(p2.port, 1082);

  const p3 = parseProxyString("http://[2001:db8::1]:8080");
  assert.equal(p3.host, "2001:db8::1");
  assert.equal(formatMaskedSummary(p3), "HTTP · [2001:db8::1]:8080");
});

test("parses bypass list and rejects bad proxies", () => {
  assert.deepEqual(parseBypassList("localhost, 127.0.0.1\n*.internal"), ["localhost", "127.0.0.1", "*.internal"]);
  assert.throws(() => parseProxyString("ftp://bad:21"));
  assert.throws(() => parseProxyString("host:99999"));
});
