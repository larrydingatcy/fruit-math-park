// Copies the data-driven content pack into the site root and checks that all files exist.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(new URL(".", import.meta.url).pathname, "..");
const src = path.join(root, "public", "content-pack.json");
const dest = path.join(root, "content-pack.json");

if (fs.existsSync(src)) {
  const pack = JSON.parse(fs.readFileSync(src, "utf8")); // fail build on invalid JSON
  fs.writeFileSync(dest, JSON.stringify(pack, null, 2) + "\n");
  console.log(`content-pack.json <- public/content-pack.json (packVersion ${pack.packVersion})`);
} else {
  console.warn("public/content-pack.json missing; game will use built-in content");
}

const required = ["index.html", "css/style.css", "js/app.js", "js/content.js", "manifest.webmanifest", "sw.js", "icons/icon.svg"];
for (const f of required) {
  if (!fs.existsSync(path.join(root, f))) {
    console.error("missing " + f);
    process.exit(1);
  }
}
// sanity: every js module imported by app exists
const app = fs.readFileSync(path.join(root, "js/app.js"), "utf8");
for (const m of app.matchAll(/from "\.\/([^"]+)"/g)) {
  if (!fs.existsSync(path.join(root, "js", m[1]))) {
    console.error("missing module " + m[1]);
    process.exit(1);
  }
}
console.log("build ok");
