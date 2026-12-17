const STORAGE_KEY = "hasproxy_switcher_state_v1";

const DEFAULT_STATE = {
  profiles: [],
  activeId: null,
  webrtcGuard: true,
  bypassList: ["localhost", "127.0.0.1", "<local>"],
};

let cachedState = { ...DEFAULT_STATE };

async function loadState() {
  const res = await chrome.storage.local.get(STORAGE_KEY);
  cachedState = { ...DEFAULT_STATE, ...(res[STORAGE_KEY] || {}) };
  return cachedState;
}

async function saveState(next) {
  cachedState = { ...DEFAULT_STATE, ...next };
  await chrome.storage.local.set({ [STORAGE_KEY]: cachedState });
  await applyRuntimeSettings();
  return cachedState;
}

function getActiveProfile() {
  if (!cachedState.activeId) return null;
  return cachedState.profiles.find((p) => p.id === cachedState.activeId) || null;
}

async function applyRuntimeSettings() {
  const active = getActiveProfile();

  if (active) {
    const config = {
      mode: "fixed_servers",
      rules: {
        singleProxy: {
          scheme: active.scheme === "socks5h" ? "socks5" : active.scheme,
          host: active.host,
          port: Number(active.port),
        },
        bypassList: cachedState.bypassList || DEFAULT_STATE.bypassList,
      },
    };
    await chrome.proxy.settings.set({ value: config, scope: "regular" });
    await chrome.action.setBadgeText({ text: "ON" });
    await chrome.action.setBadgeBackgroundColor({ color: "#10b981" });
  } else {
    await chrome.proxy.settings.set({ value: { mode: "direct" }, scope: "regular" });
    await chrome.action.setBadgeText({ text: "" });
  }

  if (chrome.privacy && chrome.privacy.network && chrome.privacy.network.webRTCIPHandlingPolicy) {
    const policy = active && cachedState.webrtcGuard ? "disable_non_proxied_udp" : "default";
    try {
      await chrome.privacy.network.webRTCIPHandlingPolicy.set({ value: policy });
    } catch {
      // Ignore if managed by enterprise policy
    }
  }
}

chrome.webRequest.onAuthRequired.addListener(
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

chrome.runtime.onInstalled.addListener(async () => {
  await loadState();
  await applyRuntimeSettings();
});

chrome.runtime.onStartup.addListener(async () => {
  await loadState();
  await applyRuntimeSettings();
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    await loadState();
    switch (msg?.type) {
      case "GET_STATE":
        sendResponse(cachedState);
        return;
      case "ADD_PROFILE": {
        const profiles = [msg.profile, ...cachedState.profiles];
        const activeId = msg.activate ? msg.profile.id : cachedState.activeId;
        sendResponse(await saveState({ ...cachedState, profiles, activeId }));
        return;
      }
      case "DELETE_PROFILE": {
        const profiles = cachedState.profiles.filter((p) => p.id !== msg.id);
        const activeId = cachedState.activeId === msg.id ? null : cachedState.activeId;
        sendResponse(await saveState({ ...cachedState, profiles, activeId }));
        return;
      }
      case "SET_ACTIVE":
        sendResponse(await saveState({ ...cachedState, activeId: msg.id ?? null }));
        return;
      case "SET_WEBRTC_GUARD":
        sendResponse(await saveState({ ...cachedState, webrtcGuard: Boolean(msg.enabled) }));
        return;
      case "SET_BYPASS_LIST":
        sendResponse(await saveState({ ...cachedState, bypassList: msg.bypassList || DEFAULT_STATE.bypassList }));
        return;
      default:
        sendResponse(cachedState);
    }
  })();
  return true;
});

loadState().then(applyRuntimeSettings);
