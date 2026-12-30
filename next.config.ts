import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

// Netlify donne l'adresse du site dans `URL` : elle sert tant qu'aucun domaine n'est renseigné.
const declaredUrl = process.env.NEXT_PUBLIC_SITE_URL;
const siteUrl = process.env.NETLIFY && (!declaredUrl || declaredUrl.includes("localhost")) ? process.env.URL : declaredUrl;
// Site de test (adresse en netlify.app) : à ne pas montrer dans Google.
const isTestSite = Boolean(siteUrl && new URL(siteUrl).hostname.endsWith(".netlify.app"));

const nextConfig: NextConfig = {
  ...(siteUrl ? { env: { NEXT_PUBLIC_SITE_URL: siteUrl } } : {}),
  ...(isTestSite ? { headers: async () => [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }] } : {}),
  // Rendu classique + revalidate (cf. docs/ARCHITECTURE.md §3)
  cacheComponents: false,
  // Envoi de photos depuis le dashboard (Vercel limite le corps des requêtes à 4,5 Mo)
  experimental: { serverActions: { bodySizeLimit: "4mb" } },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: supabaseHost
      ? [{ protocol: "https", hostname: supabaseHost, pathname: "/storage/v1/object/public/**" }]
      : [],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");
export default withNextIntl(nextConfig);
