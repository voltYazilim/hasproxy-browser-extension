const STORAGE_KEY = "hasproxy_switcher_state_v1";

const DEFAULT_STATE = {
  profiles: [],
  activeId: null,
  webrtcGuard: true,
  bypassList: ["localhost", "127.0.0.1", "<local>"],
};

let cachedState = { ...DEFAULT_STATE };

async function loadState() {
  const res = await browser.storage.local.get(STORAGE_KEY);
  cachedState = { ...DEFAULT_STATE, ...(res[STORAGE_KEY] || {}) };
  return cachedState;
}

async function saveState(next) {
  cachedState = { ...DEFAULT_STATE, ...next };
  await browser.storage.local.set({ [STORAGE_KEY]: cachedState });
  await applyRuntimeSettings();
  return cachedState;
}

function getActiveProfile() {
  if (!cachedState.activeId) return null;
  return cachedState.profiles.find((p) => p.id === cachedState.activeId) || null;
}

function shouldBypass(urlStr) {
  try {
    const hostname = new URL(urlStr).hostname.toLowerCase();
    for (const entry of cachedState.bypassList || DEFAULT_STATE.bypassList) {
      const rule = String(entry).toLowerCase().trim();
      if (!rule) continue;
      if (rule === "<local>" && !hostname.includes(".")) return true;
      if (rule.startsWith("*.")) {
        const suffix = rule.slice(1);
        if (hostname === rule.slice(2) || hostname.endsWith(suffix)) return true;
      } else if (hostname === rule) {
        return true;
      }
    }
  } catch {
    return true;
  }
  return false;
}

async function applyRuntimeSettings() {
  const active = getActiveProfile();
  if (active) {
    await browser.action.setBadgeText({ text: "ON" });
    await browser.action.setBadgeBackgroundColor({ color: "#10b981" });
  } else {
    await browser.action.setBadgeText({ text: "" });
  }

  if (browser.privacy && browser.privacy.network && browser.privacy.network.webRTCIPHandlingPolicy) {
    const policy = active && cachedState.webrtcGuard ? "disable_non_proxied_udp" : "default";
    try {
      await browser.privacy.network.webRTCIPHandlingPolicy.set({ value: policy });
    } catch {
      // Ignore if restricted
    }
  }
}

browser.proxy.onRequest.addListener(
  (details) => {
    const active = getActiveProfile();
    if (!active || shouldBypass(details.url)) {
      return { type: "direct" };
    }
    const scheme = active.scheme === "socks5h" ? "socks" : active.scheme === "socks5" ? "socks" : active.scheme;
    const proxyInfo = {
      type: scheme,
      host: active.host,
      port: Number(active.port),
    };
    if (scheme === "socks" || scheme === "socks4") {
      proxyInfo.proxyDNS = true;
      if (active.username) {
        proxyInfo.username = active.username;
        proxyInfo.password = active.password || "";
      }
    }
    return proxyInfo;
  },
  { urls: ["<all_urls>"] },
);

browser.webRequest.onAuthRequired.addListener(
  (details) => {
    if (!details.isProxy) return {};
    const active = getActiveProfile();
    if (!active || !active.username) return {};
    return {
      authCredentials: {
        username: active.username,
        password: active.password || "",
      },
    };
  },
  { urls: ["<all_urls>"] },
  ["blocking"],
);

browser.runtime.onInstalled.addListener(async () => {
  await loadState();
  await applyRuntimeSettings();
});

browser.runtime.onStartup.addListener(async () => {
  await loadState();
  await applyRuntimeSettings();
});

browser.runtime.onMessage.addListener(async (msg) => {
  await loadState();
  switch (msg?.type) {
    case "GET_STATE":
      return cachedState;
    case "ADD_PROFILE": {
      const profiles = [msg.profile, ...cachedState.profiles];
      const activeId = msg.activate ? msg.profile.id : cachedState.activeId;
      return await saveState({ ...cachedState, profiles, activeId });
    }
    case "DELETE_PROFILE": {
      const profiles = cachedState.profiles.filter((p) => p.id !== msg.id);
      const activeId = cachedState.activeId === msg.id ? null : cachedState.activeId;
      return await saveState({ ...cachedState, profiles, activeId });
    }
    case "SET_ACTIVE":
      return await saveState({ ...cachedState, activeId: msg.id ?? null });
    case "SET_WEBRTC_GUARD":
      return await saveState({ ...cachedState, webrtcGuard: Boolean(msg.enabled) });
    case "SET_BYPASS_LIST":
      return await saveState({ ...cachedState, bypassList: msg.bypassList || DEFAULT_STATE.bypassList });
    default:
      return cachedState;
  }
});

loadState().then(applyRuntimeSettings);
