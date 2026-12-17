import { formatMaskedSummary, parseBypassList, parseProxyString } from "./parser.js";

const api = typeof browser !== "undefined" ? browser : typeof chrome !== "undefined" ? chrome : null;

const elStatusPill = document.getElementById("status-pill");
const elExitIp = document.getElementById("exit-ip");
const elExitMeta = document.getElementById("exit-meta");
const elProfileList = document.getElementById("profile-list");
const elProfileName = document.getElementById("profile-name");
const elQuickPaste = document.getElementById("quick-paste");
const elDefaultScheme = document.getElementById("default-scheme");
const elFormError = document.getElementById("form-error");
const elWebrtcGuard = document.getElementById("webrtc-guard");
const elBypassList = document.getElementById("bypass-list");

let state = {
  profiles: [],
  activeId: null,
  webrtcGuard: true,
  bypassList: ["localhost", "127.0.0.1", "<local>"],
};

async function sendBg(msg) {
  if (!api || !api.runtime || !api.runtime.sendMessage) return state;
  return await api.runtime.sendMessage(msg);
}

function showError(msg) {
  if (!msg) {
    elFormError.hidden = true;
    elFormError.textContent = "";
    return;
  }
  elFormError.hidden = false;
  elFormError.textContent = msg;
}

function render() {
  const active = state.profiles.find((p) => p.id === state.activeId) || null;
  if (active) {
    elStatusPill.textContent = "PROXY ON";
    elStatusPill.className = "pill pill-on";
  } else {
    elStatusPill.textContent = "DIRECT";
    elStatusPill.className = "pill pill-off";
  }

  elWebrtcGuard.checked = Boolean(state.webrtcGuard);
  elBypassList.value = (state.bypassList || []).join(", ");

  elProfileList.textContent = "";
  if (!state.profiles.length) {
    const empty = document.createElement("div");
    empty.className = "empty-profiles";
    empty.textContent = "No saved proxies yet. Paste any HTTP or SOCKS5 line below.";
    elProfileList.appendChild(empty);
    return;
  }

  for (const profile of state.profiles) {
    const row = document.createElement("div");
    row.className = `profile-item${profile.id === state.activeId ? " active" : ""}`;
    row.addEventListener("click", () => activateProfile(profile.id));

    const info = document.createElement("div");
    info.className = "profile-info";

    const title = document.createElement("div");
    title.className = "profile-title";
    title.textContent = profile.name;

    const sub = document.createElement("div");
    sub.className = "profile-sub";
    sub.textContent = formatMaskedSummary(profile);

    info.appendChild(title);
    info.appendChild(sub);

    const del = document.createElement("button");
    del.type = "button";
    del.className = "btn-delete";
    del.title = "Remove profile";
    del.textContent = "×";
    del.addEventListener("click", (ev) => {
      ev.stopPropagation();
      deleteProfile(profile.id);
    });

    row.appendChild(info);
    row.appendChild(del);
    elProfileList.appendChild(row);
  }
}

async function refreshExitIp() {
  elExitIp.textContent = "Checking...";
  elExitMeta.textContent = "Contacting HasProxy IP echo...";
  try {
    const res = await fetch("https://hasproxy.com/api/tools/my-ip", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const ip = data.ip || "Unknown";
    elExitIp.textContent = ip;

    try {
      const geoRes = await fetch(`https://hasproxy.com/api/tools/ip-lookup?ip=${encodeURIComponent(ip)}`, {
        cache: "no-store",
      });
      if (geoRes.ok) {
        const geo = await geoRes.json();
        const parts = [geo.country, geo.city, geo.asn, geo.org].filter(Boolean);
        elExitMeta.textContent = parts.length ? parts.join(" · ") : "Public IP verified";
      } else {
        elExitMeta.textContent = "Public IP verified";
      }
    } catch {
      elExitMeta.textContent = "Public IP verified";
    }
  } catch (err) {
    elExitIp.textContent = "Connection error";
    elExitMeta.textContent = err instanceof Error ? err.message : "Could not reach IP check endpoint";
  }
}

async function activateProfile(id) {
  state = (await sendBg({ type: "SET_ACTIVE", id })) || state;
  render();
  setTimeout(refreshExitIp, 350);
}

async function deleteProfile(id) {
  state = (await sendBg({ type: "DELETE_PROFILE", id })) || state;
  render();
}

async function saveProfile(connectNow) {
  showError("");
  const raw = elQuickPaste.value.trim();
  if (!raw) {
    showError("Paste a proxy string first.");
    return;
  }
  let parsed;
  try {
    parsed = parseProxyString(raw, elDefaultScheme.value);
  } catch (err) {
    showError(err instanceof Error ? err.message : "Invalid proxy string");
    return;
  }

  const name = elProfileName.value.trim() || `${parsed.scheme.toUpperCase()} ${parsed.host}`;
  const profile = {
    id: `p_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    name,
    ...parsed,
  };

  state = (await sendBg({ type: "ADD_PROFILE", profile, activate: connectNow })) || state;
  elProfileName.value = "";
  elQuickPaste.value = "";
  render();
  if (connectNow) setTimeout(refreshExitIp, 350);
}

document.getElementById("btn-save-connect").addEventListener("click", () => saveProfile(true));
document.getElementById("btn-save-only").addEventListener("click", () => saveProfile(false));
document.getElementById("btn-direct").addEventListener("click", () => activateProfile(null));
document.getElementById("btn-refresh-ip").addEventListener("click", refreshExitIp);

elWebrtcGuard.addEventListener("change", async () => {
  state = (await sendBg({ type: "SET_WEBRTC_GUARD", enabled: elWebrtcGuard.checked })) || state;
  render();
});

document.getElementById("btn-save-bypass").addEventListener("click", async () => {
  const bypassList = parseBypassList(elBypassList.value);
  state = (await sendBg({ type: "SET_BYPASS_LIST", bypassList })) || state;
  render();
});

async function init() {
  state = (await sendBg({ type: "GET_STATE" })) || state;
  render();
  refreshExitIp();
}

init();
