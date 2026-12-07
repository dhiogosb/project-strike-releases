// Botões de baixar: lê a última versão publicada no repositório público de releases (API do GitHub, sem login).
// Se a consulta falhar (sem rede, limite da API), os botões continuam levando à página da última versão.
(function () {
  "use strict";
  var cfg = window.PS || {};
  var API = "https://api.github.com/repos/dhiogosb/project-strike-releases/releases/latest";
  var PREFIXO = "https://github.com/dhiogosb/project-strike-releases/releases/download/";
  function $(id) { return document.getElementById(id); }
  function mb(n) { return Math.round(n / 1048576) + " MB"; }
  // Só aceita link de download do nosso repositório de releases, com nome de arquivo simples.
  function seguro(a) {
    return a && typeof a.browser_download_url === "string" && a.browser_download_url.indexOf(PREFIXO) === 0 &&
      /^[A-Za-z0-9._-]{1,80}$/.test(a.name || "");
  }
  function escolhe(assets, ext, preferidos) {
    var bons = assets.filter(function (a) { return seguro(a) && a.name.toLowerCase().slice(-ext.length) === ext; });
    for (var i = 0; i < bons.length; i++) if (preferidos && preferidos.test(bons[i].name)) return bons[i];
    return bons[0] || null;
  }
  // SHA-256 que o próprio GitHub calcula para cada arquivo da release (campo "digest"); é o mesmo do SHA256SUMS.txt.
  function soma(asset) {
    var m = /^sha256:([0-9a-f]{64})$/.exec(asset && typeof asset.digest === "string" ? asset.digest : "");
    return m ? m[1] : "";
  }
  function liga(id, infoId, asset, rotulo, somaId) {
    var el = $(id);
    if (!el || !asset) return;
    el.href = asset.browser_download_url;
    el.removeAttribute("aria-disabled");
    if ($(infoId)) $(infoId).textContent = rotulo + " · " + mb(asset.size);
    var s = soma(asset);
    if (s && $(somaId)) { $(somaId).textContent = asset.name + "  SHA-256 " + s; $(somaId).hidden = false; }
  }
  // Computador: um único .exe (launcher) com link fixo, numa release própria de tag "launcher". Ele baixa e
  // atualiza o jogo sozinho. O jogador não recebe mais zip.
  var LAUNCHER = PREFIXO + "launcher/ProjectStrikeLauncher.exe";
  var API_LAUNCHER = "https://api.github.com/repos/dhiogosb/project-strike-releases/releases/tags/launcher";
  if (cfg.releases) ["dl-android", "b-baixar"].forEach(function (id) { if ($(id)) $(id).href = cfg.releases; });
  var pc = $("dl-pc");
  if (pc) { pc.href = LAUNCHER; pc.removeAttribute("aria-disabled"); }
  if ($("dl-pc-info")) $("dl-pc-info").textContent = "Windows · Instalador";
  fetch(API_LAUNCHER, { headers: { Accept: "application/vnd.github+json" } })
    .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
    .then(function (rel) {
      var l = (Array.isArray(rel.assets) ? rel.assets : []).filter(function (x) { return seguro(x) && x.browser_download_url === LAUNCHER; })[0];
      var s = soma(l);
      if (s && $("dl-soma-zip")) { $("dl-soma-zip").textContent = l.name + "  SHA-256 " + s; $("dl-soma-zip").hidden = false; }
    })
    .catch(function () { /* o botão já aponta para o link fixo */ });
  fetch(API, { headers: { Accept: "application/vnd.github+json" } })
    .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.json(); })
    .then(function (rel) {
      var assets = Array.isArray(rel.assets) ? rel.assets : [];
      var apk = escolhe(assets, ".apk");
      liga("dl-android", "dl-android-info", apk, "Android · APK", "dl-soma-apk");
      if (apk && $("b-baixar")) $("b-baixar").href = apk.browser_download_url;
      var tag = typeof rel.tag_name === "string" && /^[A-Za-z0-9._-]{1,24}$/.test(rel.tag_name) ? rel.tag_name : "";
      var quando = rel.published_at ? new Date(rel.published_at) : null;
      if ($("dl-versao") && tag) $("dl-versao").textContent = "Versão " + tag.replace(/^v/, "") + (quando && !isNaN(quando) ? " · publicada em " + quando.toLocaleDateString("pt-BR") : "");
    })
    .catch(function () { /* fica o link para a página da última versão */ });
})();
