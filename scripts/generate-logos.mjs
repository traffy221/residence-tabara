// Versions web du logo, à partir des originaux de public/logo :
// « horizontal » (barre du haut) et « complet » (original sans les marges).
import { readFileSync, writeFileSync } from "node:fs";

const dir = new URL("../public/logo/", import.meta.url);
for (const name of ["couleur", "inverse"]) {
  const svg = readFileSync(new URL(`tabara-logo-${name}.svg`, dir), "utf8")
    .replace(/-?\d+\.\d{2,}/g, (n) => String(Number(Number(n).toFixed(2))));
  const symbol = svg.match(/<g[\s\S]*?<\/g>/)[0];
  const [residence, tabara, cities] = svg.slice(svg.indexOf("</g>")).match(/<path[^>]*>/g);
  const save = (kind, box, body) =>
    writeFileSync(new URL(`web-${kind}-${name}.svg`, dir), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}">${body}</svg>\n`);
  save("complet", "200 34 614 540", symbol + residence + tabara + cities);
  save(
    "horizontal",
    "0 0 1115 246",
    `<g transform="translate(-470.4 -29.8) scale(1.4)">${symbol}</g>` +
      `<g transform="translate(-135.7 -446.5) scale(1.9)">${residence}</g>` +
      `<g transform="translate(308 -235)">${tabara}</g>`,
  );
}
