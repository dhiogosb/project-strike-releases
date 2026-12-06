// Mostra um documento legal a partir do arquivo .md publicado (o SHA-256 desse arquivo é o que fica no aceite).
(function () {
  "use strict";
  var cfg = window.PS, doc = document.body.dataset.doc, alvo = document.getElementById("doc"), rodape = document.getElementById("versao");
  function esc(s) { return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function linha(s) { return esc(s).replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>"); }
  // Markdown mínimo: títulos, citação, listas, tabela e parágrafo. O texto é escapado antes de qualquer marcação.
  function render(md) {
    var out = [], lista = null, tabela = null, L = md.replace(/\r/g, "").split("\n");
    function fecha() {
      if (lista) { out.push("</" + lista + ">"); lista = null; }
      if (tabela) { out.push("</tbody></table>"); tabela = null; }
    }
    L.forEach(function (l) {
      var m;
      if (/^\s*$/.test(l)) return fecha();
      if ((m = /^(#{1,3})\s+(.*)$/.exec(l))) { fecha(); return out.push("<h" + m[1].length + ">" + linha(m[2]) + "</h" + m[1].length + ">"); }
      if ((m = /^>\s?(.*)$/.exec(l))) { fecha(); return out.push("<blockquote><p>" + linha(m[1]) + "</p></blockquote>"); }
      if (/^\|/.test(l)) {
        if (/^\|[\s|:-]+\|$/.test(l)) return;
        var cel = l.replace(/^\||\|$/g, "").split("|").map(function (c) { return linha(c.trim()); });
        if (!tabela) { if (lista) fecha(); tabela = true; return out.push("<table><thead><tr><th>" + cel.join("</th><th>") + "</th></tr></thead><tbody>"); }
        return out.push("<tr><td>" + cel.join("</td><td>") + "</td></tr>");
      }
      if ((m = /^\s*(\d+)\.\s+(.*)$/.exec(l))) { if (lista !== "ol") { fecha(); lista = "ol"; out.push('<ol start="' + m[1] + '">'); } return out.push("<li>" + linha(m[2]) + "</li>"); }
      if ((m = /^\s*-\s+(.*)$/.exec(l))) { if (lista !== "ul") { fecha(); lista = "ul"; out.push("<ul>"); } return out.push("<li>" + linha(m[1]) + "</li>"); }
      fecha(); out.push("<p>" + linha(l) + "</p>");
    });
    fecha();
    return out.join("\n");
  }
  async function hex(buf) { var h = await crypto.subtle.digest("SHA-256", buf); return Array.from(new Uint8Array(h)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join(""); }
  (async function () {
    var versao = cfg.fallback[doc], esperado = null;
    try {
      var r = await fetch(cfg.supabaseUrl + "/rest/v1/legal_versions?select=version,sha256&doc=eq." + doc + "&order=published_at.desc,version.desc&limit=1", { headers: { apikey: cfg.publishableKey } });
      var j = r.ok ? await r.json() : [];
      if (j[0] && /^[0-9a-z.-]{4,40}$/.test(j[0].version)) { versao = j[0].version; esperado = j[0].sha256; }
    } catch (e) { /* sem banco: mostra a versão padrão */ }
    try {
      var f = await fetch("/legal/" + doc + "-" + versao + ".md", { cache: "no-cache" });
      if (!f.ok) throw new Error("http " + f.status);
      var buf = await f.arrayBuffer(), soma = await hex(buf);
      alvo.innerHTML = render(new TextDecoder("utf-8").decode(buf));
      rodape.textContent = "Versão " + versao + " · SHA-256 " + soma + (esperado ? (esperado === soma ? " · confere com o registro" : " · NÃO confere com o registro") : "");
    } catch (e) { alvo.innerHTML = "<p>Não foi possível carregar o documento. Recarregue a página.</p>"; }
  })();
})();
