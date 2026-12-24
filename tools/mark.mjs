/* Puts the Ajna mark on the site. The drawing itself is tools/ajna-mark.mjs,
   an unedited copy of the master from brand kit edition 2 (December 2026).
   Change the mark in the kit and copy it here; never redraw it in this file.

   The kit draws a mark at a fixed stage of opening. The header needs one it
   can move, so this file takes the kit's petals and its closed diamond and
   labels them for assets/js/brand-motion.mjs, which owns every transform. */
import { mark as draw, solid, COLOURS } from "./ajna-mark.mjs";

export const MARK_COLOURS = [COLOURS.red, COLOURS.amber, COLOURS.green, COLOURS.blue];
export const MARK_INK = COLOURS.core;
export const MARK_LABEL = "Ajna Consulting Services";
export const MARK_GROUND = "#060A14"; // the kit's navy, behind the raised mark on phone icons

const split = drawing => {
  const end = drawing.indexOf("</defs>") + "</defs>".length;
  return [drawing.slice(0, end), drawing.slice(end)];
};

/* The eight petals, folded away behind the diamond until the spring opens them. */
function foldedPetals(uid) {
  const [, open] = split(draw({ open: 1, id: uid }));
  const petals = open.match(/<g transform="translate\(50 50\) rotate\(\d+\) scale\(1 1\) translate\(-50 -50\)">.*?<\/g>/g) || [];
  if (petals.length !== 8) throw new Error(`the kit drawing has ${petals.length} petals, expected 8`);
  return petals.map(p => p.replace('<g transform="', '<g class="am-leaf" opacity="0" transform="').replace("scale(1 1)", "scale(.38 .02)")).join("");
}

export function mark({ size = 40, uid = "m", title = "", still = false } = {}) {
  const id = `${uid}-`, [defs, diamond] = split(draw({ id }));
  return `<svg class="ajna-mark${still ? " is-still" : ""}" viewBox="0 0 100 100" width="${size}" height="${size}" ${
    title ? `role="img" aria-label="${title}"` : 'aria-hidden="true" focusable="false"'}>`
    + defs + (still ? "" : foldedPetals(id)) + `<g class="am-bud">${diamond}</g></svg>`;
}

const file = (size, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="${MARK_LABEL}">${body}</svg>`;

/* Standalone files: the flat mark, the small one for 40 pixels and under, and
   the raised one on navy, which fills `share` of a phone icon. */
export const markFile = (size = 512) => file(size, draw({ id: "f-" }));
export const smallMarkFile = (size = 32) => file(size, solid());
export function tileFile(size, share) {
  const inset = +(50 - 50 * share).toFixed(2);
  return file(size, `<rect width="100" height="100" fill="${MARK_GROUND}"/><g transform="translate(${inset} ${inset}) scale(${share})">${draw({ raised: true, id: "r-" })}</g>`);
}

/* Every drawing the icon files are made from. A change to any of them moves
   the icons' stamp and the ?v= version in the page head together. */
export const ICON_SOURCES = [markFile(512), smallMarkFile(32), tileFile(180, .76), tileFile(512, .6)].join("\n");
