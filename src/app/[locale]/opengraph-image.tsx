import { ImageResponse } from "next/og";

export const alt = "Résidence Tabara — Thiès · Saly, Sénégal";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Image de partage par défaut (remplacée par la 1re photo sur les pages d'établissement). */
export default async function OgImage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "flex-end",
          padding: 72,
          background: "linear-gradient(180deg, #f6ead6 0%, #f8e0c0 40%, #f5c797 75%, #f1ac78 100%)",
          color: "#10244a",
        }}
      >
        <div style={{ fontSize: 28 }}>Thiès · Saly · Sénégal</div>
        <div style={{ fontSize: 96, fontWeight: 700, marginTop: 12 }}>Résidence Tabara</div>
        <div style={{ fontSize: 36, marginTop: 16 }}>
          {locale === "en" ? "Guesthouse & villa — book direct" : "Maison d'hôtes & villa — réservation directe"}
        </div>
      </div>
    ),
    size,
  );
}
