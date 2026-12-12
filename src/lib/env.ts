/** Configuration lue depuis l'environnement (cf. .env.example). */

export const env = {
  supabaseUrl: process.env.NEXT_PUBLIC_SUPABASE_URL ?? "",
  supabaseAnonKey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "",
  supabaseServiceKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? "",
  siteUrl: (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, ""),
  whatsapp: process.env.NEXT_PUBLIC_WHATSAPP ?? "",
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  emailFrom: process.env.EMAIL_FROM ?? "Résidence Tabara <onboarding@resend.dev>",
  adminEmail: process.env.ADMIN_EMAIL ?? "",
  cronSecret: process.env.CRON_SECRET ?? "",
};

/** Sans Supabase configuré, le site tourne sur les données de démo en mémoire. */
export const isDemoMode = !env.supabaseUrl || !env.supabaseAnonKey || !env.supabaseServiceKey;

const isProduction = process.env.NODE_ENV === "production";

/** Dashboard accessible sans connexion uniquement en démo et hors production. */
export const isDemoAdminOpen = isDemoMode && !isProduction;

/**
 * Production sans Supabase : configuration incomplète. Tout ce qui écrit ou donne accès
 * (dashboard, réservations, crons) est refusé — jamais de repli silencieux sur la mémoire.
 */
export const isMisconfiguredProduction = isDemoMode && isProduction;
