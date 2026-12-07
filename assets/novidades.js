// Atualizações: lê as versões publicadas no repositório público de releases (API do GitHub, sem login).
// Todo texto que vem de fora entra na página com textContent (nunca como HTML).
(function () {
  "use strict";
  var API = "https://api.github.com/repos/dhiogosb/project-strike-releases/releases?per_page=12";
  var alvo = document.getElementById("novas"), aviso = document.getElementById("novas-aviso");
  function el(tag, cls, texto) { var e = document.createElement(tag); if (cls) e.className = cls; if (texto != null) e.textContent = texto; return e; }
  // Tira a marcação mais comum das notas (títulos, negrito, links) para sobrar texto limpo.
  function limpa(md) {
    return String(md || "").replace(/\r/g, "").replace(/^#{1,6}\s*/gm, "").replace(/\*\*([^*]+)\*\*/g, "$1").replace(/`([^`]+)`/g, "$1")
      .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").replace(/^\s*[-*]\s+/gm, "• ").replace(/\n{3,}/g, "\n\n").trim().slice(0, 1800);
  }
  fetch(API, { headers: { Accept: "application/vnd.github+json" } })
    .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
    .then(function (lista) {
      var versoes = (Array.isArray(lista) ? lista : []).filter(function (r) {
        return r && !r.draft && !r.prerelease && typeof r.tag_name === "string" && /^v\d+\.\d+\.\d+$/.test(r.tag_name);
      }).slice(0, 8);
      if (!versoes.length) { aviso.textContent = "Nenhuma versão publicada ainda."; return; }
      versoes.forEach(function (r, i) {
        var art = el("article", "nova" + (i === 0 ? " atual" : ""));
        var h = el("h2", null, "Versão " + r.tag_name.slice(1));
        if (i === 0) h.appendChild(el("span", "selo", "ATUAL"));
        art.appendChild(h);
        var d = r.published_at ? new Date(r.published_at) : null;
        if (d && !isNaN(d)) { var t = el("time", null, d.toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })); t.dateTime = r.published_at; art.appendChild(t); }
        var corpo = limpa(r.body);
        art.appendChild(el("p", "corpo", corpo || "Correções e ajustes."));
        alvo.appendChild(art);
      });
      aviso.textContent = "";
    })
    .catch(function () { aviso.textContent = "Não deu para carregar as versões agora. Use o botão abaixo para ver a lista completa."; });
})();
