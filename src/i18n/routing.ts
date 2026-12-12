import { defineRouting } from "next-intl/routing";

export const routing = defineRouting({
  locales: ["fr", "en"],
  defaultLocale: "fr",
  // FR sans préfixe (/thies), EN préfixé (/en/thies)
  localePrefix: "as-needed",
  // Pas de redirection automatique selon le navigateur : URL stables pour le SEO.
  localeDetection: false,
  pathnames: {
    "/": "/",
    "/[property]": "/[property]",
    "/reserver": { fr: "/reserver", en: "/book" },
    "/reservation/[reference]": { fr: "/reservation/[reference]", en: "/booking/[reference]" },
    "/contact": "/contact",
    "/mentions-legales": { fr: "/mentions-legales", en: "/legal-notice" },
    "/conditions": { fr: "/conditions", en: "/terms" },
    "/confidentialite": { fr: "/confidentialite", en: "/privacy" },
  },
});

export type AppLocale = (typeof routing.locales)[number];
export type AppPathname = keyof typeof routing.pathnames;
