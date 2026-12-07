// Minhas estatísticas: o jogador logado lê SÓ os próprios números pela função get_my_stats do banco
// (ela usa a conta da sessão; a página não manda id de ninguém). Todo valor entra com textContent.
(function () {
  "use strict";
  var cfg = window.PS;
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, texto) { var e = document.createElement(tag); if (cls) e.className = cls; if (texto != null) e.textContent = texto; return e; }
  var AG = {
    sabia: { nome: "Sabiá", q: "Pulso Sonar", e: "Muralha", x: "Frequência Aberta" },
    brasa: { nome: "Brasa", q: "Cortina", e: "Espuma", x: "Rajada de Pressão" },
    lapso: { nome: "Lapso", q: "Eco", e: "Adiantar", x: "Vinte Anos" },
    teth: { nome: "Teth", q: "Estilhaço", e: "Coluna", x: "Raiz Negra" },
    ruun: { nome: "Ruun", q: "Marca de Caça", e: "Boleadeira", x: "A Recompensa" },
    ilo: { nome: "Ilo", q: "Memória", e: "Carapaça", x: "Lembrança do Mundo" }
  };
  var TIERS = ["Silício", "Ferro", "Cobre", "Prata", "Ouro", "Irídio", "Astato"], DIV = ["III", "II", "I"];
  function n(v) { v = Number(v); return isFinite(v) && v > 0 ? Math.floor(v) : 0; }
  function kd(k, d) { return (d > 0 ? k / d : k).toFixed(2).replace(".", ","); }
  function pct(a, b) { return b > 0 ? Math.round(100 * a / b) + "%" : "0%"; }
  function patente(r) { if (r === null || r === undefined) return "Sem patente"; r = Number(r); if (!isFinite(r) || r < 0) return "Sem patente"; return r >= 18 ? TIERS[6] : TIERS[Math.floor(r / 3)] + " " + DIV[r % 3]; }
  function aviso(t, tipo) { var a = $("est-aviso"); a.textContent = t || ""; a.className = "aviso" + (tipo ? " " + tipo : ""); }

  function numero(valor, rotulo) { var d = el("div", "numero"); d.appendChild(el("b", null, valor)); d.appendChild(el("span", null, rotulo)); return d; }

  function mostra(s, conta) {
    var t = s.totals || {}, m = n(t.matches), k = n(t.kills), d = n(t.deaths), p = s.progress;
    $("est-quem").textContent = (conta && conta.nickname ? conta.nickname : "Sua conta") + (p ? " · Nível " + n(p.level) + " · " + patente(p.rank) : "");
    var tot = $("est-totais"); tot.textContent = "";
    [[m, "Partidas"], [pct(n(t.wins), m), "Vitórias"], [kd(k, d), "Abates por morte"], [k, "Abates"], [d, "Mortes"], [pct(n(t.headshots), k), "Abates na cabeça"]]
      .forEach(function (x) { tot.appendChild(numero(String(x[0]), x[1])); });

    var pers = $("est-pers"); pers.textContent = "";
    var lista = Array.isArray(s.characters) ? s.characters : [];
    if (!lista.length) { $("est-pers-nota").hidden = false; $("est-pers-nota").textContent = "Você ainda não jogou nenhuma partida online com esta conta."; }
    lista.forEach(function (c) {
      var id = typeof c.character === "string" && AG.hasOwnProperty(c.character) ? c.character : null, a = id ? AG[id] : null;
      var card = el("article", "per" + (id ? " c-" + id : ""));
      if (id) { var img = el("img"); img.src = "/assets/site/" + id + ".webp"; img.alt = ""; img.width = 84; img.height = 112; img.loading = "lazy"; card.appendChild(img); }
      else card.appendChild(el("div", "vazio", "?"));
      var corpo = el("div"), cm = n(c.matches), ck = n(c.kills), cd = n(c.deaths);
      corpo.appendChild(el("h3", null, a ? a.nome : "Sem registro"));
      corpo.appendChild(el("p", "linha", a ? cm + (cm === 1 ? " partida" : " partidas") : cm + (cm === 1 ? " partida antiga" : " partidas antigas") + ", de antes de o jogo gravar o personagem"));
      var dl = el("dl");
      [["Vitórias", pct(n(c.wins), cm)], ["A/M", kd(ck, cd)], ["Abates", ck], ["Mortes", cd]].forEach(function (x) { var w = el("div"); w.appendChild(el("dt", null, x[0])); w.appendChild(el("dd", null, String(x[1]))); dl.appendChild(w); });
      corpo.appendChild(dl);
      if (a) {
        var usos = [[a.q, n(c.uses_q)], [a.e, n(c.uses_e)], [a.x, n(c.uses_x)]], max = Math.max(1, usos[0][1], usos[1][1], usos[2][1]);
        var ul = el("ul", "usos");
        usos.forEach(function (u) {
          var li = el("li"); li.appendChild(el("span", null, u[0])); li.appendChild(el("b", null, String(u[1])));
          var barra = el("span", "barra"), i = el("i"); i.style.width = Math.round(100 * u[1] / max) + "%"; barra.appendChild(i); li.appendChild(barra);
          ul.appendChild(li);
        });
        corpo.appendChild(ul);
      }
      card.appendChild(corpo); pers.appendChild(card);
    });

    var rec = $("est-recentes"); rec.textContent = "";
    (Array.isArray(s.recent) ? s.recent : []).forEach(function (r) {
      var tr = el("tr"), quando = r.ended_at ? new Date(r.ended_at) : null;
      var res = r.left_early ? "Saiu antes do fim" : r.won ? "Vitória" : "Derrota";
      var id = typeof r.character === "string" && AG.hasOwnProperty(r.character) ? r.character : null;
      tr.appendChild(el("td", null, quando && !isNaN(quando) ? quando.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" }) + " " + quando.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "-"));
      tr.appendChild(el("td", r.won && !r.left_early ? "v" : "d", res + (r.mode === "ranqueada" ? " (ranqueada)" : "")));
      tr.appendChild(el("td", null, n(r.score_for) + " x " + n(r.score_against)));
      tr.appendChild(el("td", null, id ? AG[id].nome : "sem registro"));
      tr.appendChild(el("td", null, String(n(r.kills)))); tr.appendChild(el("td", null, String(n(r.deaths)))); tr.appendChild(el("td", null, String(n(r.headshots))));
      rec.appendChild(tr);
    });
    $("est").hidden = false;
  }

  if (!window.supabase || !cfg) { $("est-quem").textContent = ""; aviso("Não deu para carregar a página. Recarregue e tente de novo.", "erro"); return; }
  var sb = window.supabase.createClient(cfg.supabaseUrl, cfg.publishableKey, { auth: { flowType: "pkce", detectSessionInUrl: false, persistSession: true, autoRefreshToken: true } });
  $("est-sair").onclick = async function () { await sb.auth.signOut(); location.href = "/"; };

  (async function () {
    var sess = await sb.auth.getSession();
    if (sess.error || !sess.data || !sess.data.session || sess.data.session.user.is_anonymous) {
      $("est-quem").textContent = "Suas partidas, seu resultado por personagem e as habilidades que você mais usa."; $("est-entrar").hidden = false; return;
    }
    var conta = await sb.rpc("get_account_status"), r = await sb.rpc("get_my_stats");
    if (r.error) {
      $("est-quem").textContent = conta.data && conta.data.nickname ? conta.data.nickname : "Sua conta";
      // PGRST202 / 404 = a função ainda não existe no banco (site publicado antes da migração).
      aviso(r.error.code === "PGRST202" || r.status === 404 ? "As estatísticas ainda não estão ligadas. Elas chegam com a próxima versão do jogo." : "Não deu para carregar suas estatísticas agora. Tente de novo em instantes.", r.error.code === "PGRST202" || r.status === 404 ? "" : "erro");
      return;
    }
    mostra(r.data || {}, conta.data || null);
  })();
})();
