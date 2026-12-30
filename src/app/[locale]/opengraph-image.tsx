import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "Résidence Tabara — Thiès · Saly, Sénégal";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Image de partage par défaut (remplacée par la 1re photo sur les pages d'établissement). */
export default async function OgImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  const logo = await readFile(join(process.cwd(), "public/logo/web-complet-couleur.svg"), "base64");
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(180deg, #ffeac2 0%, #ffd183 40%, #ffa94d 75%, #ff8a4a 100%)",
          color: "#0a2368",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text -- image dessinée, `alt` est exporté plus haut */}
        <img src={`data:image/svg+xml;base64,${logo}`} width={455} height={400} />
        <div style={{ fontSize: 36, marginTop: 40 }}>
          {locale === "en" ? "Guesthouse & villa — book direct" : "Maison d'hôtes & villa — réservation directe"}
        </div>
      </div>
    ),
    size,
  );
}
