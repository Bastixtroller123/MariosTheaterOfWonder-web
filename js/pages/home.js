let cachedHomeDevlogs = null;

function isHomeJoke(log) {
  return String(log && log.category || "").toLowerCase() === "joke";
}

function getLatestHomeDevlog(logs) {
  if (!Array.isArray(logs) || logs.length === 0) return null;

  const validLogs = logs.filter(log => log && !isHomeJoke(log));
  const pool = validLogs.length > 0 ? validLogs : logs.filter(Boolean);
  if (pool.length === 0) return null;

  const sorted = [...pool].sort((a, b) => {
    const da = typeof parseDate === "function" ? parseDate(a.date) : Date.parse(a.date || 0);
    const db = typeof parseDate === "function" ? parseDate(b.date) : Date.parse(b.date || 0);
    return db - da;
  });

  return sorted[0] || null;
}

function getLatestDevlogMediaHtml(log, titleText) {
  const blocks = Array.isArray(log.blocks) ? log.blocks : [];

  const ytBlock = blocks.find(b => b && b.type === "youtube" && typeof getYouTubeEmbedUrl === "function" && getYouTubeEmbedUrl(b.url));
  if (ytBlock) {
    const embed = getYouTubeEmbedUrl(ytBlock.url);
    return `
      <div class="video-container home-latest-media">
        <iframe
          src="${esc(embed)}"
          title="${titleText}"
          frameborder="0"
          referrerpolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen>
        </iframe>
      </div>
    `;
  }

  const imgBlock = blocks.find(b => b && b.type === "image" && typeof b.src === "string" && b.src.startsWith("data:image/"));
  if (imgBlock) {
    return `
      <div class="post-media-container home-latest-media">
        <img class="post-img" src="${imgBlock.src}" alt="${titleText}">
      </div>
    `;
  }

  return "";
}

function getLatestDevlogExcerpt(log) {
  const blocks = Array.isArray(log.blocks) ? log.blocks : [];
  const textBlock = blocks.find(b => b && b.type === "text" && typeof b.value === "string" && b.value.trim().length > 0);
  if (!textBlock) return "";

  const clean = textBlock.value.trim();
  return clean.length > 130 ? `${clean.slice(0, 130).trim()}...` : clean;
}

function buildLatestDevlogCard(log, statusMessage) {
  if (!log) {
    return `
      <aside class="home-latest-card info-box">
        <h3>Latest Devlog</h3>
        <p>${esc(statusMessage || "No devlogs posted yet.")}</p>
        <a class="home-devlog-cta" href="#devlogs" data-go-devlogs="true">Go to Devlogs</a>
      </aside>
    `;
  }

  const rawTitle = typeof cleanTitle === "function" ? cleanTitle(log.title) : (log.title || "Untitled Devlog");
  const title = esc(rawTitle);
  const dateText = log.date ? esc(typeof formatDate === "function" ? formatDate(log.date) : String(log.date)) : "";
  const authorKey = String(log.author || "").trim().toLowerCase();
  const authorColor = (typeof AUTHOR_COLORS !== "undefined" && AUTHOR_COLORS[authorKey])
    ? AUTHOR_COLORS[authorKey]
    : (typeof DEFAULT_AUTHOR_COLOR !== "undefined" ? DEFAULT_AUTHOR_COLOR : "#ffcc00");
  const mediaHtml = getLatestDevlogMediaHtml(log, title);
  const excerpt = getLatestDevlogExcerpt(log);

  return `
    <aside class="home-latest-card info-box" style="border-color: ${esc(authorColor)};" data-go-devlogs="true">
      <div class="home-latest-meta">
        <span>Latest Devlog</span>
        ${dateText ? `<time>${dateText}</time>` : ""}
      </div>
      <h4>${title}</h4>
      ${log.author ? `<div class="home-latest-author" style="color: ${esc(authorColor)};">By ${esc(log.author)}</div>` : ""}
      ${mediaHtml}
      ${excerpt ? `<p>${esc(excerpt)}</p>` : ""}
      <a class="home-devlog-cta" href="#devlogs" data-go-devlogs="true">Open Devlogs</a>
    </aside>
  `;
}

function goToDevlogsSection() {
  if (typeof navigateTo === "function") {
    navigateTo("devlogs");
    return;
  }
  const navBtn = document.querySelector('.tab[data-page="devlogs"], a[href="#devlogs"]');
  if (navBtn) {
    navBtn.click();
  } else {
    window.location.hash = "#devlogs";
  }
}

function bindHomeEvents(container) {
  container.querySelectorAll('[data-go-devlogs="true"]').forEach(el => {
    el.style.cursor = "pointer";
    el.addEventListener("click", event => {
      event.preventDefault();
      goToDevlogsSection();
    });
  });

  const downloadsLink = container.querySelector('[data-go-downloads="true"]');
  if (downloadsLink) {
    downloadsLink.addEventListener("click", event => {
      if (typeof navigateTo === "function") {
        event.preventDefault();
        navigateTo("downloads");
      }
    });
  }
}

async function loadHomeDevlogs() {
  if (Array.isArray(cachedHomeDevlogs) && cachedHomeDevlogs.length > 0) {
    if (typeof syncNewIndicators === "function") syncNewIndicators(cachedHomeDevlogs);
    return cachedHomeDevlogs;
  }
  if (typeof allDevlogs !== "undefined" && Array.isArray(allDevlogs) && allDevlogs.length > 0) {
    cachedHomeDevlogs = allDevlogs;
    if (typeof syncNewIndicators === "function") syncNewIndicators(cachedHomeDevlogs);
    return cachedHomeDevlogs;
  }
  if (typeof API_URL !== "undefined" && API_URL) {
    const res = await fetch(API_URL);
    if (!res.ok) throw new Error("HTTP " + res.status);
    const data = await res.json();
    if (Array.isArray(data)) {
      cachedHomeDevlogs = data;
      if (typeof syncNewIndicators === "function") syncNewIndicators(cachedHomeDevlogs);
      return cachedHomeDevlogs;
    }
  }
  return [];
}

function renderHome() {
  const el = document.getElementById("sec-home");
  if (!el) return;

  const title = (typeof MOD_INFO !== "undefined" && MOD_INFO.title) ? esc(MOD_INFO.title) : "MToW";
  const subtitle = (typeof MOD_INFO !== "undefined" && MOD_INFO.subtitle) ? esc(MOD_INFO.subtitle) : "";
  const description = (typeof MOD_INFO !== "undefined" && MOD_INFO.description)
    ? esc(MOD_INFO.description)
    : "Welcome to Mario's Theater of Wonder.";

  const initialLatest = getLatestHomeDevlog(cachedHomeDevlogs);

  el.innerHTML = `
    <div class="home-layout">
      <section class="home-main info-box">
        <h2>${title}</h2>
        ${subtitle ? `<p class="home-subtitle">${subtitle}</p>` : ""}
        <p>${description}</p>
        <div class="home-actions">
          <a class="home-devlog-cta" href="#devlogs" data-go-devlogs="true">Devlogs</a>
          <a class="home-secondary-cta" href="#downloads" data-go-downloads="true">Downloads</a>
        </div>
      </section>
      <div id="home-latest-slot">
        ${buildLatestDevlogCard(initialLatest, "Loading latest devlog...")}
      </div>
    </div>
  `;

  bindHomeEvents(el);
  if (typeof applyNewBadges === "function") applyNewBadges();

  loadHomeDevlogs()
    .then(logs => {
      const slot = document.getElementById("home-latest-slot");
      if (!slot) return;
      const latest = getLatestHomeDevlog(logs);
      slot.innerHTML = buildLatestDevlogCard(latest, "No devlogs yet.");
      bindHomeEvents(slot);
      if (typeof applyNewBadges === "function") applyNewBadges();
    })
    .catch(err => {
      console.error("Error loading latest devlog on home:", err);
      const slot = document.getElementById("home-latest-slot");
      if (!slot || slot.querySelector("h4")) return;
      slot.innerHTML = buildLatestDevlogCard(null, "Could not load devlogs.");
      bindHomeEvents(slot);
      if (typeof applyNewBadges === "function") applyNewBadges();
    });
}