// Ponte do login feito pelo app: o Supabase devolve o navegador para cá com ?code=... (PKCE) e esta página entrega
// o código ao app pelo link projectstrike://auth. O código sozinho não abre a conta: só o app que começou o login
// tem o verificador. Esta página não guarda nem envia o código a lugar nenhum.
(function () {
  "use strict";
  var q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.replace(/^#/, "")), out = new URLSearchParams();
  ["code", "error", "error_code"].forEach(function (k) {
    var v = q.get(k) || h.get(k);
    if (v && /^[A-Za-z0-9._~-]{1,200}$/.test(v)) out.set(k, v);
  });
  var alvo = window.PS.appScheme + "?" + out.toString(), b = document.getElementById("voltar");
  b.href = alvo;
  history.replaceState(null, "", location.pathname); // tira o código da barra de endereço e do histórico
  if (out.get("error") || out.get("error_code")) {
    document.getElementById("titulo").textContent = "O login não terminou";
    document.getElementById("texto").textContent = "Volte ao jogo e tente de novo.";
  }
  if (out.toString()) location.href = alvo;
})();
