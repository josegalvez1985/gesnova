// Deja el sitio de GitHub Pages en dist-pages/: copia dist/client, agrega 404.html (fallback SPA) y .nojekyll.
// Cada ruta fija (login, clientes, ...) recibe su propio <ruta>.html: Pages sirve /login desde login.html con 200
// en vez de 404. Las rutas con parámetros (ordenes/123) siguen cargando por 404.html.
import { cpSync, readdirSync, rmSync, writeFileSync } from "node:fs";

rmSync("dist-pages", { recursive: true, force: true });
cpSync("dist/client", "dist-pages", { recursive: true });
cpSync("dist-pages/index.html", "dist-pages/404.html");
writeFileSync("dist-pages/.nojekyll", "");

const rutas = readdirSync("src/routes")
  .filter((f) => f.endsWith(".tsx") && !f.startsWith("__") && !f.includes("$"))
  .map((f) => f.replace(/\.tsx$/, "").replace(/(^|\.)index$/, ""))
  .filter(Boolean);
for (const r of rutas) cpSync("dist-pages/index.html", `dist-pages/${r}.html`);
console.log(`dist-pages listo (index.html, 404.html, .nojekyll, ${rutas.length} rutas: ${rutas.join(", ")})`);
