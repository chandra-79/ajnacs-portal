/* Draw every icon file from the brand kit's mark, with the same renderer used
   for previews. Browser tabs get the kit's small mark, phones the raised mark
   on navy, and everything else the flat mark. */
import { createHash } from "node:crypto";
import { writeFile, readFile, copyFile, mkdir, access } from "node:fs/promises";
import { Resvg } from "@resvg/resvg-js";
import { ICON_SOURCES, MARK_GROUND, MARK_LABEL, markFile, smallMarkFile, tileFile } from "./mark.mjs";

const ICO_SIZES = [16, 32, 48];
const stamp = createHash("sha256").update(ICON_SOURCES).digest("hex") + "\n";
const outputs = ["images/ajna-mark.svg", "images/favicon.svg", "images/favicon.ico", "images/apple-touch-icon.png",
  "images/icon-192.png", "images/icon-512.png", "images/icon-maskable-512.png", "site.webmanifest", "favicon.png", "favicon.ico"];
const current = await Promise.all(outputs.map(file => access(file))).then(
  () => readFile("images/.mark-hash", "utf8"), () => ""
).catch(error => {
  if (error.code === "ENOENT") return "";
  throw error;
});

if (current !== stamp) {
  const raster = svg => new Resvg(svg, { font: { loadSystemFonts: false } }).render().asPng();
  const pngs = ICO_SIZES.map(size => [size, raster(smallMarkFile(size))]);
  /* ICO is a directory of images, and every entry here is a PNG - read by
     every browser since IE11, and a tenth of the size of the same icon as
     bitmaps. */
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); header.writeUInt16LE(1, 2); header.writeUInt16LE(pngs.length, 4);
  const dir = Buffer.alloc(16 * pngs.length);
  let offset = header.length + dir.length;
  pngs.forEach(([size, png], i) => {
    const e = i * 16;
    dir.writeUInt8(size, e);
    dir.writeUInt8(size, e + 1);
    dir.writeUInt16LE(1, e + 4);
    dir.writeUInt16LE(32, e + 6);
    dir.writeUInt32LE(png.length, e + 8);
    dir.writeUInt32LE(offset, e + 12);
    offset += png.length;
  });
  const ico = Buffer.concat([header, dir, ...pngs.map(([, p]) => p)]);

  await mkdir("images", { recursive: true });
  await writeFile("images/ajna-mark.svg", markFile(512));
  await writeFile("images/favicon.svg", smallMarkFile(32));
  await writeFile("images/favicon.ico", ico);
  await writeFile("images/apple-touch-icon.png", raster(tileFile(180, .76)));
  await writeFile("images/icon-192.png", raster(markFile(192)));
  await writeFile("images/icon-512.png", raster(markFile(512)));
  await writeFile("images/icon-maskable-512.png", raster(tileFile(512, .6)));
  await writeFile("favicon.png", pngs.find(([s]) => s === 32)[1]);
  await copyFile("images/favicon.ico", "favicon.ico");

  /* Names the icons for phones that save the site to the home screen. It
     opens in the browser as before; this does not make the site an app. */
  const v = stamp.slice(0, 8), icon = (name, size, purpose) => ({ src: `/images/${name}.png?v=${v}`, sizes: `${size}x${size}`, type: "image/png", purpose });
  await writeFile("site.webmanifest", JSON.stringify({
    name: MARK_LABEL, short_name: "AjnaCS", start_url: "/", display: "browser",
    background_color: MARK_GROUND, theme_color: "#0a1020",
    icons: [icon("icon-192", 192, "any"), icon("icon-512", 512, "any"), icon("icon-maskable-512", 512, "maskable")],
  }, null, 2) + "\n");

  /* The stamp verify reads. If the mark moves and this script is not re-run,
     the build fails rather than shipping a stale icon under a fresh version. */
  await writeFile("images/.mark-hash", stamp);

  console.log(`icons: ico ${ICO_SIZES.join("/")} (${ico.length}b), favicon.svg, ajna-mark.svg, apple-touch-icon, icon-192, icon-512, icon-maskable-512, site.webmanifest`);
}
