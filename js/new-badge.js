const NEW_BADGE_STORAGE_KEY = "mtow_new_badges_v1";

function loadNewBadgeState() {
  try {
    const raw = localStorage.getItem(NEW_BADGE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (_) {
    return {};
  }
}

function saveNewBadgeState(state) {
  try {
    localStorage.setItem(NEW_BADGE_STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
}

function computeLatestDevlogSignature(logs) {
  if (!Array.isArray(logs) || logs.length === 0) return "";
  const latest = typeof getLatestHomeDevlog === "function"
    ? getLatestHomeDevlog(logs)
    : logs[logs.length - 1];
  if (!latest) return "";
  const firstBlock = Array.isArray(latest.blocks) && latest.blocks[0]
    ? JSON.stringify(latest.blocks[0])
    : "";
  return [
    latest.id || "",
    latest.title || "",
    latest.date || "",
    latest.author || "",
    firstBlock
  ].join("|");
}

function computeDownloadsSignature() {
  const sec = document.getElementById("sec-downloads");
  const text = sec && sec.textContent.trim()
    ? sec.textContent.trim()
    : "Downloads\nNope! You'll have to wait till we release the demo... Don't spam refresh, there's no secret build hiding here!!";
  const modItems = (typeof MOD_INFO !== "undefined" && Array.isArray(MOD_INFO.downloads))
    ? JSON.stringify(MOD_INFO.downloads)
    : "";
  return `${text}::${modItems}`;
}

function syncNewIndicators(logs) {
  const stored = loadNewBadgeState();
  const flags = {
    devlogs: false,
    latestDevlog: false,
    downloads: false,
    custom: stored.custom || {}
  };

  if (Array.isArray(logs) && logs.length > 0) {
    const latestSig = computeLatestDevlogSignature(logs);
    if (latestSig && stored.lastSeenDevlogSig !== latestSig) {
      flags.devlogs = true;
      flags.latestDevlog = true;
    }
  }

  const dlSig = computeDownloadsSignature();
  if (stored.lastSeenDownloadsSig && stored.lastSeenDownloadsSig !== dlSig) {
    flags.downloads = true;
  }

  window.MTOW_NEW_FLAGS = flags;
  applyNewBadges();
  return flags;
}

function markSectionSeen(sectionName, logs) {
  const stored = loadNewBadgeState();

  if (sectionName === "devlogs") {
    const sourceLogs = Array.isArray(logs) && logs.length > 0
      ? logs
      : (typeof cachedHomeDevlogs !== "undefined" && Array.isArray(cachedHomeDevlogs) && cachedHomeDevlogs.length > 0
          ? cachedHomeDevlogs
          : (typeof allDevlogs !== "undefined" ? allDevlogs : []));
    const sig = computeLatestDevlogSignature(sourceLogs);
    if (sig) {
      stored.lastSeenDevlogSig = sig;
    }
  }

  if (sectionName === "downloads") {
    stored.lastSeenDownloadsSig = computeDownloadsSignature();
  }

  if (stored.custom && stored.custom[sectionName]) {
    delete stored.custom[sectionName];
  }

  saveNewBadgeState(stored);
  syncNewIndicators(Array.isArray(logs) && logs.length > 0 ? logs : cachedHomeDevlogs || allDevlogs);
}

function setCustomNewBadge(key, enabled) {
  const stored = loadNewBadgeState();
  stored.custom = stored.custom || {};
  if (enabled) {
    stored.custom[key] = true;
  } else {
    delete stored.custom[key];
  }
  saveNewBadgeState(stored);
  applyNewBadges();
}

function toggleElementNewBadge(el, show) {
  if (!el) return;
  const existing = el.querySelector(":scope > .pixel-new-badge");
  if (!show) {
    el.classList.remove("has-new-badge");
    if (existing) existing.remove();
    return;
  }
  el.classList.add("has-new-badge");
  if (!existing) {
    const badge = document.createElement("span");
    badge.className = "pixel-new-badge";
    badge.setAttribute("aria-label", "New");
    el.appendChild(badge);
  }
}

function shouldSkipMainBoxBadge(el) {
  return Boolean(el.closest(".home-main, #home-latest-slot") || el.classList.contains("home-latest-card"));
}

function applyNewBadges() {
  const stored = loadNewBadgeState();
  const flags = window.MTOW_NEW_FLAGS || {
    devlogs: false,
    latestDevlog: false,
    downloads: false,
    custom: stored.custom || {}
  };
  const custom = flags.custom || {};

  const showDevlogs = Boolean(flags.devlogs || custom.devlogs);
  const showLatestDevlog = Boolean(flags.latestDevlog || custom.latestDevlog);
  const showDownloads = Boolean(flags.downloads || custom.downloads);
  const showCredits = Boolean(custom.credits);
  const showHome = Boolean(custom.home);

  document.querySelectorAll('.tab[data-page="devlogs"], a[href="#devlogs"]').forEach(el => {
    if (shouldSkipMainBoxBadge(el)) return;
    toggleElementNewBadge(el, showDevlogs);
  });

  document.querySelectorAll('.tab[data-page="downloads"], a[href="#downloads"]').forEach(el => {
    if (shouldSkipMainBoxBadge(el)) return;
    toggleElementNewBadge(el, showDownloads);
  });

  document.querySelectorAll('.tab[data-page="credits"], a[href="#credits"]').forEach(el => {
    if (shouldSkipMainBoxBadge(el)) return;
    toggleElementNewBadge(el, showCredits);
  });

  document.querySelectorAll('.tab[data-page="home"], a[href="#home"]').forEach(el => {
    if (shouldSkipMainBoxBadge(el)) return;
    toggleElementNewBadge(el, showHome);
  });

  const latestCard = document.querySelector("#home-latest-slot .home-latest-card, .home-latest-card");
  if (latestCard) {
    toggleElementNewBadge(latestCard, showLatestDevlog);
  }

  document.querySelectorAll("[data-new-badge]").forEach(el => {
    if (shouldSkipMainBoxBadge(el)) return;
    const key = el.getAttribute("data-new-badge");
    toggleElementNewBadge(el, Boolean(custom[key]));
  });
}

function handleNewBadgeNavigation(sectionName) {
  if (!sectionName) return;
  if (sectionName === "devlogs" || sectionName === "downloads") {
    markSectionSeen(sectionName);
  }
  applyNewBadges();
}

document.addEventListener("click", event => {
  const target = event.target.closest(
    '.tab[data-page="devlogs"], a[href="#devlogs"], [data-go-devlogs="true"], .tab[data-page="downloads"], a[href="#downloads"], [data-go-downloads="true"]'
  );
  if (!target) return;

  if (target.matches('[data-page="downloads"], a[href="#downloads"], [data-go-downloads="true"]')) {
    handleNewBadgeNavigation("downloads");
    return;
  }

  if (target.matches('[data-page="devlogs"], a[href="#devlogs"], [data-go-devlogs="true"]')) {
    handleNewBadgeNavigation("devlogs");
  }
});

window.addEventListener("hashchange", () => {
  const hash = window.location.hash.replace(/^#/, "").toLowerCase();
  if (hash === "devlogs" || hash === "downloads") {
    handleNewBadgeNavigation(hash);
  }
});