// Dados públicos por desenho (o mesmo que vai dentro do app): quem protege os dados é a RLS do banco.
window.PS = {
  supabaseUrl: "https://evlemgeconvbojvpvjwx.supabase.co",
  publishableKey: "sb_publishable_C9HtTEBZyXdv__hoR_3vJA_pTVB8Kp-",
  // Usadas só se o banco não responder; a versão em vigor vem da tabela legal_versions.
  fallback: { termos: "2026-12-06-teste", privacidade: "2026-12-06-teste" },
  appScheme: "projectstrike://auth",
  androidPackage: "com.projectstrike.mvp",
  releases: "https://github.com/dhiogosb/project-strike-releases/releases/latest"
};
