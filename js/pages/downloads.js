function renderDownloads() {
  const el = document.getElementById("sec-downloads");
  if (!el) return;

  el.innerHTML = `
    <h2>Downloads</h2>
    <div class="info-box">
      <p>Nope! You'll have to wait till we release the demo... Don't spam refresh, there's no secret build hiding here!!</p>
    </div>
  `;

  if (typeof markSectionSeen === "function") {
    markSectionSeen("downloads");
  }
}