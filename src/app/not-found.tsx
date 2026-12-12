import Link from "next/link";

// Pages hors locale (ex. /fichier-inexistant) : rendu minimal autonome.
export default function GlobalNotFound() {
  return (
    <html lang="fr">
      <body style={{ fontFamily: "system-ui", textAlign: "center", padding: "6rem 1rem" }}>
        <h1>Page introuvable</h1>
        <p><Link href="/">Retour à l&apos;accueil</Link></p>
      </body>
    </html>
  );
}
