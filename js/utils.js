// Utilidades: escape HTML, URLs seguras, fechas, colores, titulos

function hexToRgba(hex, alpha = 0.15) {
  let cleanHex = hex.replace('#', '');
  if (cleanHex.length === 3) {
    cleanHex = cleanHex.split('').map(c => c + c).join('');
  }
  const num = parseInt(cleanHex, 16);
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

function safeUrl(u) {
  u = String(u ?? "").trim();
  return /^(javascript|data|vbscript):/i.test(u) ? "#" : u;
}

function getYouTubeEmbedUrl(url) {
  if (!url) return "";
  let videoId = "";
  if (url.includes("youtu.be/")) {
    videoId = url.split("youtu.be/")[1]?.split("?")[0];
  } else if (url.includes("watch?v=")) {
    videoId = url.split("watch?v=")[1]?.split("&")[0];
  }
  return videoId ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}` : "";
}

function cleanTitle(t) {
  return String(t ?? "").replace(/^\s*devlog\s*#?\d+\s*[:.\-–—]?\s*/i, "").trim();
}

function parseDate(dateStr) {
  if (!dateStr) return 0;
  let time = new Date(dateStr).getTime();
  if (!isNaN(time)) return time;

  const parts = String(dateStr).trim().split(/[\/\-]/);
  if (parts.length === 3) {
    time = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`).getTime();
    if (!isNaN(time)) return time;
  }
  return 0;
}

function formatDate(s) {
  const d = new Date(s);
  if (isNaN(d)) return String(s ?? "");
  const hasTime = d.getHours() !== 0 || d.getMinutes() !== 0;
  return d.toLocaleString("en", hasTime
    ? { dateStyle: "medium", timeStyle: "short" }
    : { dateStyle: "medium" });
}

function lowerFontDots(root = document.body) {
  if (!root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !/[.…]/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
      const parent = node.parentElement;
      if (!parent) return NodeFilter.FILTER_REJECT;
      if (parent.closest("script, style, .glyph-dot")) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    }
  });

  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);

  nodes.forEach(node => {
    const frag = document.createDocumentFragment();
    const parts = node.nodeValue.split(/([.…]+)/g);
    parts.forEach(part => {
      if (!part) return;
      if (/^[.…]+$/.test(part)) {
        const span = document.createElement("span");
        span.className = "glyph-dot";
        span.textContent = part;
        frag.appendChild(span);
      } else {
        frag.appendChild(document.createTextNode(part));
      }
    });
    if (node.parentNode) {
      node.parentNode.replaceChild(frag, node);
    }
  });
}

function startAutoLowerDots() {
  if (!document.body) return;
  lowerFontDots(document.body);

  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          lowerFontDots(node);
        } else if (node.nodeType === Node.TEXT_NODE && /[.…]/.test(node.nodeValue || "")) {
          lowerFontDots(node.parentElement || document.body);
        }
      }
    }
  });

  observer.observe(document.body, { childList: true, subtree: true });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", startAutoLowerDots, { once: true });
} else {
  startAutoLowerDots();
}

function getTweetId(text) {
  const m = String(text || "").trim().match(
    /^https?:\/\/(?:www\.|mobile\.)?(?:twitter|x)\.com\/\w+\/status\/(\d+)(?:[\/?#]\S*)?$/i
  );
  return m ? m[1] : "";
}

function loadTweets(root) {
  const slots = root.querySelectorAll(".tweet-slot");
  if (!slots.length) return;

  if (!window.twttr) {
    const s = document.createElement("script");
    s.src = "https://platform.twitter.com/widgets.js";
    s.async = true;
    window.twttr = { _e: [], ready(f) { this._e.push(f); } };
    document.head.appendChild(s);
  }

  window.twttr.ready(tw => slots.forEach(slot => {
    tw.widgets.createTweet(slot.dataset.id, slot, { theme: "dark", align: "center" })
      .then(el => { if (el) slot.querySelector("a")?.remove(); });
  }));
}
