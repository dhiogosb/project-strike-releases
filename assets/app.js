// Página de cadastro do Project Strike (decisão 0060). Sem dependência além do supabase-js vendorizado.
// O login é do Supabase Auth; o aceite é gravado pela função accept_terms (o banco decide a versão em vigor).
(function () {
  "use strict";
  var cfg = window.PS;
  var $ = function (id) { return document.getElementById(id); };
  var telas = ["carregando", "entrar", "senha", "aceite", "pronto"];
  var sb = window.supabase.createClient(cfg.supabaseUrl, cfg.publishableKey, {
    auth: { flowType: "pkce", detectSessionInUrl: true, persistSession: true, autoRefreshToken: true }
  });
  var modoCriar = true, status = null, recuperando = false;

  function mostra(tela) {
    telas.forEach(function (t) { $("t-" + t).hidden = t !== tela; });
    var passo = tela === "aceite" ? 2 : tela === "pronto" ? 3 : 1;
    document.querySelectorAll("#passos li").forEach(function (li) { li.classList.toggle("on", +li.dataset.p <= passo); });
  }
  function aviso(id, texto, tipo) { var el = $(id); el.textContent = texto || ""; el.className = "aviso" + (tipo ? " " + tipo : ""); }

  // Mensagens do Supabase em português simples. O texto original nunca vai para a tela (pode trazer detalhe técnico).
  function traduz(e) {
    var c = (e && (e.code || e.error_code)) || "", m = ((e && e.message) || "").toLowerCase();
    if (c === "invalid_credentials" || m.indexOf("invalid login") >= 0) return "E-mail ou senha incorretos.";
    if (c === "email_not_confirmed") return "Confirme seu e-mail pelo link que enviamos e tente de novo.";
    if (c === "user_already_exists" || c === "email_exists" || m.indexOf("already registered") >= 0) return "Este e-mail já tem conta. Use a aba \"Já tenho conta\".";
    if (c === "weak_password" || m.indexOf("password should") >= 0) return "Senha fraca. Use pelo menos 8 caracteres.";
    if (c === "over_email_send_rate_limit" || c === "over_request_rate_limit" || m.indexOf("rate limit") >= 0) return "Muitas tentativas. Espere alguns minutos e tente de novo.";
    if (c === "email_address_invalid" || c === "validation_failed") return "Confira o e-mail digitado.";
    if (c === "same_password") return "A nova senha precisa ser diferente da anterior.";
    if (c === "provider_disabled" || m.indexOf("provider is not enabled") >= 0) return "Esta forma de login ainda não está ligada.";
    if (m.indexOf("failed to fetch") >= 0 || m.indexOf("network") >= 0) return "Sem conexão. Confira a internet e tente de novo.";
    if (m === "versao") return "Os documentos foram atualizados. Leia a versão nova e aceite de novo.";
    if (m === "responsavel") return "Para menores de 12 anos, um responsável precisa marcar a autorização.";
    if (m === "faixa") return "Escolha sua faixa de idade.";
    if (m === "apelido") return "Apelido inválido. Use de 3 a 16 letras, números ou _ (sem espaços).";
    if (m === "espera") return "Você trocou de apelido há menos de 7 dias.";
    return "Não deu certo agora. Tente de novo em instantes.";
  }

  function ocupado(botao, sim) { botao.disabled = sim; botao.setAttribute("aria-busy", sim ? "true" : "false"); }

  // ---------- Entrar / criar ----------
  function abas() {
    $("aba-criar").setAttribute("aria-selected", modoCriar);
    $("aba-entrar").setAttribute("aria-selected", !modoCriar);
    $("b-email").textContent = modoCriar ? "Criar conta" : "Entrar";
    $("senha-rotulo").textContent = modoCriar ? "Senha (mínimo de 8 caracteres)" : "Senha";
    $("senha").autocomplete = modoCriar ? "new-password" : "current-password";
    $("esqueci-linha").hidden = modoCriar;
    $("entrar-titulo").textContent = modoCriar ? "Crie sua conta" : "Entre na sua conta";
  }
  $("aba-criar").onclick = function () { modoCriar = true; abas(); };
  $("aba-entrar").onclick = function () { modoCriar = false; abas(); };

  $("b-google").onclick = async function () {
    ocupado(this, true);
    var r = await sb.auth.signInWithOAuth({ provider: "google", options: { redirectTo: location.origin + "/" } });
    if (r.error) { ocupado(this, false); aviso("entrar-aviso", traduz(r.error), "erro"); }
  };

  $("f-email").onsubmit = async function (ev) {
    ev.preventDefault();
    var email = $("email").value.trim(), senha = $("senha").value, b = $("b-email");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return aviso("entrar-aviso", "Confira o e-mail digitado.", "erro");
    if (senha.length < 8 && modoCriar) return aviso("entrar-aviso", "Use uma senha com pelo menos 8 caracteres.", "erro");
    ocupado(b, true); aviso("entrar-aviso", "");
    var r = modoCriar
      ? await sb.auth.signUp({ email: email, password: senha, options: { emailRedirectTo: location.origin + "/" } })
      : await sb.auth.signInWithPassword({ email: email, password: senha });
    ocupado(b, false);
    if (r.error) return aviso("entrar-aviso", traduz(r.error), "erro");
    // Com confirmação de e-mail ligada, o cadastro não devolve sessão. (E-mail já cadastrado devolve o mesmo
    // resultado de propósito: a página não revela quem tem conta.)
    if (!r.data.session) { $("senha").value = ""; return aviso("entrar-aviso", "Enviamos um link de confirmação para " + email + ". Abra o e-mail, toque no link e volte aqui.", "ok"); }
  };

  $("b-esqueci").onclick = async function () {
    var email = $("email").value.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return aviso("entrar-aviso", "Digite seu e-mail acima e toque de novo em \"Esqueci a senha\".", "erro");
    var r = await sb.auth.resetPasswordForEmail(email, { redirectTo: location.origin + "/" });
    aviso("entrar-aviso", r.error ? traduz(r.error) : "Se este e-mail tiver conta, enviamos um link para criar uma nova senha.", r.error ? "erro" : "ok");
  };

  $("f-senha").onsubmit = async function (ev) {
    ev.preventDefault();
    var nova = $("senha-nova").value;
    if (nova.length < 8) return aviso("senha-aviso", "Use uma senha com pelo menos 8 caracteres.", "erro");
    var r = await sb.auth.updateUser({ password: nova });
    if (r.error) return aviso("senha-aviso", traduz(r.error), "erro");
    recuperando = false; rota();
  };

  // ---------- Aceite ----------
  function faixa() { var el = document.querySelector("input[name=faixa]:checked"); return el ? el.value : null; }
  function podeAceitar() {
    var precisaFaixa = !status || !status.age_band, f = faixa();
    var okFaixa = !precisaFaixa || (f && (f !== "lt12" || $("responsavel").checked));
    var okNome = (status && status.nickname) || /^[A-Za-z0-9_À-ÖØ-öø-ÿ]{3,16}$/.test($("apelido").value.trim());
    $("resp-campo").hidden = !(precisaFaixa && f === "lt12");
    $("b-aceito").disabled = !($("li").checked && okFaixa && okNome);
  }
  $("f-aceite").addEventListener("input", podeAceitar);
  $("f-aceite").addEventListener("change", podeAceitar);

  $("f-aceite").onsubmit = async function (ev) {
    ev.preventDefault();
    var b = $("b-aceito"); ocupado(b, true); aviso("aceite-aviso", "");
    if (!status.nickname) {
      var n = await sb.rpc("set_nickname", { p_name: $("apelido").value.trim() });
      if (n.error) { ocupado(b, false); return aviso("aceite-aviso", traduz(n.error), "erro"); }
    }
    var r = await sb.rpc("accept_terms", {
      p_terms_version: status.terms_version, p_privacy_version: status.privacy_version,
      p_age_band: status.age_band || faixa(), p_guardian: $("responsavel").checked,
      p_app_version: "web", p_platform: "web"
    });
    ocupado(b, false);
    if (r.error) { aviso("aceite-aviso", traduz(r.error), "erro"); if (r.error.message === "versao") { $("li").checked = false; await carregaStatus(); pintaAceite(); } return; }
    status = r.data; rota();
  };

  function pintaAceite() {
    $("apelido-campo").hidden = !!status.nickname;
    $("faixa-campo").hidden = !!status.age_band;
    $("aceite-versao").textContent = "Termos " + status.terms_version + " · Privacidade " + status.privacy_version;
    podeAceitar();
  }

  document.querySelectorAll("[data-sair]").forEach(function (b) {
    b.onclick = async function () { await sb.auth.signOut({ scope: "local" }); status = null; rota(); };
  });

  // ---------- Roteamento ----------
  async function carregaStatus() {
    var r = await sb.rpc("get_account_status");
    status = r.error ? null : r.data;
    return r.error;
  }

  async function rota() {
    var s = (await sb.auth.getSession()).data.session;
    if (recuperando && s) return mostra("senha");
    if (!s) { abas(); return mostra("entrar"); }
    var erro = await carregaStatus();
    if (erro) { abas(); mostra("entrar"); return aviso("entrar-aviso", "Sua conta entrou, mas o cadastro ainda não está disponível. Tente de novo em instantes.", "erro"); }
    var email = s.user.email || "conta sem e-mail";
    if (!status.accepted || !status.nickname) { $("aceite-email").textContent = email; pintaAceite(); return mostra("aceite"); }
    $("pronto-apelido").textContent = status.nickname;
    $("pronto-email").textContent = email;
    $("pronto-versao").textContent = "Aceite registrado em " + new Date(status.accepted_at).toLocaleString("pt-BR") + " · Termos " + status.terms_version + " · Privacidade " + status.privacy_version;
    ligaAbrir(((s.user.app_metadata || {}).providers || []).indexOf("google") >= 0);
    mostra("pronto");
  }

  // "Abrir o jogo": chama o app pelo link dele. O link NÃO leva senha nem sessão (qualquer app poderia registrar o
  // mesmo link e roubá-las): ele só avisa o jogo, que entra na conta pelo login dele mesmo (Google, um toque).
  // Android/Chrome: link "intent" com volta para a parte de baixar se o jogo não estiver instalado ou for antigo.
  // Outros (computador): link direto e, se a página continuar na frente, mostra o aviso de instalar.
  function ligaAbrir(comGoogle) {
    var b = $("b-abrir"), q = "conta=1" + (comGoogle ? "&entrar=google" : "");
    var android = /Android/i.test(navigator.userAgent) && /Chrome\//.test(navigator.userAgent);
    if (android) {
      b.href = "intent://auth?" + q + "#Intent;scheme=projectstrike;package=" + cfg.androidPackage +
        ";S.browser_fallback_url=" + encodeURIComponent(location.origin + "/?semjogo=1") + ";end";
      b.onclick = null;
    } else {
      b.href = cfg.appScheme + "?" + q;
      b.onclick = function () {
        setTimeout(function () { if (document.visibilityState === "visible" && document.hasFocus()) $("abrir-nota").hidden = false; }, 1800);
      };
    }
  }

  async function inicio() {
    ligaAbrir(false);
    if (new URLSearchParams(location.search).get("semjogo") === "1") {
      history.replaceState(null, "", location.pathname);
      var nota = $("abrir-nota");
      if (nota) { nota.hidden = false; nota.scrollIntoView({ block: "center" }); }
    }
    // Erro devolvido pelo login (ex.: o usuário cancelou no Google). Limpa a URL para não repetir ao recarregar.
    var q = new URLSearchParams(location.search), h = new URLSearchParams(location.hash.replace(/^#/, ""));
    var erroUrl = q.get("error_code") || h.get("error_code") || q.get("error") || h.get("error");
    // Quais formas de login estão ligadas no painel (endpoint público do Supabase Auth).
    try {
      var cfgAuth = await (await fetch(cfg.supabaseUrl + "/auth/v1/settings", { headers: { apikey: cfg.publishableKey } })).json();
      var ext = cfgAuth.external || {};
      $("b-google").hidden = !ext.google;
      $("f-email").hidden = !ext.email || cfgAuth.disable_signup;
      $("ou").hidden = !(ext.google && ext.email);
      if (!ext.google && !ext.email) aviso("entrar-aviso", "O cadastro ainda não está aberto.", "erro");
    } catch (e) { $("f-email").hidden = false; }
    sb.auth.onAuthStateChange(function (ev) {
      if (ev === "PASSWORD_RECOVERY") { recuperando = true; setTimeout(rota, 0); }
      else if (ev === "SIGNED_IN" || ev === "SIGNED_OUT") setTimeout(rota, 0);
    });
    await rota();
    if (erroUrl) {
      history.replaceState(null, "", location.pathname);
      aviso("entrar-aviso", erroUrl === "access_denied" ? "Login cancelado." : erroUrl === "otp_expired" ? "Este link já venceu. Peça outro." : "O login não terminou. Se você acabou de confirmar o e-mail, entre com e-mail e senha na aba \"Já tenho conta\".", "erro");
    }
  }
  inicio();
})();
