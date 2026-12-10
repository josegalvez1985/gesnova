// Deja el sitio de GitHub Pages en dist-pages/: copia dist/client, agrega 404.html (fallback SPA) y .nojekyll.
import { cpSync, rmSync, writeFileSync } from "node:fs";

rmSync("dist-pages", { recursive: true, force: true });
cpSync("dist/client", "dist-pages", { recursive: true });
cpSync("dist-pages/index.html", "dist-pages/404.html");
writeFileSync("dist-pages/.nojekyll", "");
console.log("dist-pages listo (index.html, 404.html, .nojekyll)");
