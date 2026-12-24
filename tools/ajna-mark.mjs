// The one master drawing of the Ajna mark. Every file in this kit comes from here.
// mark({ open: 0..1, raised, id }) returns the inside of an <svg viewBox="0 0 100 100">.
export const COLOURS = { red: '#D95547', amber: '#E8A347', green: '#348C72', blue: '#3B69C4', core: '#0B1226' };
const Q = [COLOURS.red, COLOURS.amber, COLOURS.green, COLOURS.blue];                       // clockwise from the top right
export const SOLID = ['#DC6154', '#CC8F3E', '#31856C', '#7696D6'];                          // the same faces as they look once lit
const FACE = [['#fff', .07], ['#000', .12], ['#000', .05], ['#fff', .3]];                   // light falls from the top left
const CURVE = [[[50, 50], [34, 30.26], [40.08, 9.58], [50, 3]], [[50, 50], [36, 33.62], [41.32, 16.46], [50, 11]]]; // long petal, short petal
const ORDER = [0, 1, 7, 2, 6, 3, 5, 4];                                                    // highest petal first
const DEEP = 5.1;
const f = n => +n.toFixed(2), P = p => p.map(q => f(q[0]) + ' ' + f(q[1])).join('L');
const shade = (c, k) => '#' + [1, 3, 5].map(n => Math.round(parseInt(c.slice(n, n + 2), 16) * (1 + k)).toString(16).padStart(2, '0')).join('');
const at = (a, m) => `${m ? 100 - a[0] : a[0]} ${a[1]}`;
const half = (c, m) => `M${at(c[0], m)}C${at(c[1], m)} ${at(c[2], m)} ${at(c[3], m)}`;
const back = c => `C${at(c[2], 1)} ${at(c[1], 1)} ${at(c[0], 1)}Z`;
export const petal = i => half(CURVE[i % 2]) + back(CURVE[i % 2]);
const points = CURVE.map(c => [0, 1].map(m => Array.from({ length: 33 }, (_, n) => { const t = n / 32, u = 1 - t, x = k => u * u * u * c[0][k] + 3 * u * u * t * c[1][k] + 3 * u * t * t * c[2][k] + t * t * t * c[3][k]; return [m ? 100 - x(0) : x(0), x(1)]; })));
// the solid a rounded shape leaves when it moves straight down: the outline round its first and last place
const sweep = (pts, d, from = .3) => { const all = [...pts.map(([x, y]) => [x, y + from]), ...pts.map(([x, y]) => [x, y + d])].sort((m, n) => m[0] - n[0] || m[1] - n[1]); const side = l => { const o = []; for (const q of l) { while (o.length > 1) { const [e, g] = o.slice(-2); if ((g[0] - e[0]) * (q[1] - e[1]) - (g[1] - e[1]) * (q[0] - e[0]) <= 0) o.pop(); else break; } o.push(q); } o.pop(); return o; }; return 'M' + P([...side(all), ...side(all.reverse())]) + 'Z'; };

export function mark({ open = 0, raised = false, id = 'a' } = {}) {
  const q = Math.max(0, Math.min(1, open)), see = q * q * (3 - 2 * q), k = 1 - .6 * q, sx = .38 + .62 * q, sy = .02 + .98 * q, s = raised ? .9 : 1, top = raised ? 47.7 : 50;
  const defs = `<defs><linearGradient id="${id}b" gradientUnits="userSpaceOnUse" x1="50" y1="50" x2="73" y2="27"><stop offset="0" stop-opacity=".15"/><stop offset=".3" stop-opacity=".05"/><stop offset=".45" stop-opacity="0"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".66" stop-color="#fff" stop-opacity=".1"/><stop offset=".86" stop-color="#fff" stop-opacity="0"/><stop offset=".86" stop-opacity="0"/><stop offset="1" stop-opacity=".08"/></linearGradient><radialGradient id="${id}c" cx=".34" cy=".3" r=".85"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset=".55" stop-opacity="0"/><stop offset="1" stop-opacity=".45"/></radialGradient></defs>`;
  const leaf = i => { const c = CURVE[i % 2]; return `<g transform="translate(50 50) rotate(${i * 45}) scale(${f(sx)} ${f(sy)}) translate(-50 -50)"><path d="${petal(i)}" fill="${Q[i >> 1]}"/><path d="${half(c, 1)}Z" fill-opacity=".13"/><path d="M49.6 50L50 ${c[3][1] + .6}L50.4 50Z" fill="#fff" fill-opacity=".3"/></g>`; };
  const leaves = see ? `<g${see < 1 ? ` opacity="${f(see)}"` : ''}>${[0, 1, 2, 3, 4, 5, 6, 7].map(leaf).join('')}</g>` : '';
  const heart = `<g${q ? ` transform="translate(50 50) scale(${f(k)}) translate(-50 -50)"` : ''}><path d="M50 4.4L95.6 50L50 95.6L4.4 50Z" fill="${COLOURS.core}"/>` + Q.map((c, i) => `<g transform="rotate(${i * 90} 50 50)"><path d="M50 4L96 50H50Z" fill="${c}"/><path d="M50 4L96 50H50Z" fill="url(#${id}b)"/><path d="M50 4L96 50H50Z" fill="${FACE[i][0]}" fill-opacity="${FACE[i][1]}"/></g>`).join('') + `<path d="M50 4.8L50.45 49.55L95.2 50L50.45 50.45L50 95.2L49.55 50.45L4.8 50L49.55 49.55Z" fill-opacity=".3"/><circle cx="50" cy="50" r="6" fill="${COLOURS.core}"/><circle cx="50" cy="50" r="6" fill="url(#${id}c)"/></g>`;
  if (!raised) return defs + leaves + heart;
  let sides = '';
  if (see) sides = `<g${see < 1 ? ` opacity="${f(see)}"` : ''}>` + ORDER.map(i => { const a = i * Math.PI / 4, cs = Math.cos(a), sn = Math.sin(a), go = ([x, y]) => { const X = (x - 50) * sx, Y = (y - 50) * sy; return [50 + s * (X * cs - Y * sn), top + s * (X * sn + Y * cs)]; }, [l, r] = points[i % 2].map(h => h.map(go)); return `<path d="${sweep([...l, ...r], DEEP)}" fill="${shade(Q[i >> 1], -.52)}"/>` + (i === 4 ? `<path d="${sweep(r, DEEP)}" fill="${shade(Q[2], -.6)}"/>` : ''); }).join('') + '</g>';
  const h = s * 46 * k, W = [50 - h, top], O = [50, top + h], E = [50 + h, top];
  sides += `<path d="${sweep([W, O, [50, top]], DEEP, 0)}" fill="${shade(Q[2], -.54)}"/><path d="${sweep([O, E, [50, top]], DEEP, 0)}" fill="${shade(Q[1], -.6)}"/>`;
  return defs + sides + `<g transform="translate(${50 - 50 * s} ${f(top - 50 * s)}) scale(${s})">${leaves}${heart}</g>`;
}
// four flat faces for 32 pixels and below, and for embroidery, vinyl and engraving in four colours
export const solid = () => `<path d="M50 4.4L95.6 50L50 95.6L4.4 50Z" fill="${COLOURS.core}"/>` + SOLID.map((c, i) => `<path transform="rotate(${i * 90} 50 50)" d="M50 4L96 50H50Z" fill="${c}"/>`).join('') + `<circle cx="50" cy="50" r="9" fill="${COLOURS.core}"/>`;
// one colour: the faces are told apart by gaps, never by tints
export const single = c => { const g = 1.5, r = 10.5, y = Math.sqrt(r * r - g * g); return [0, 90, 180, 270].map(a => `<path transform="rotate(${a} 50 50)" d="M${50 + g} ${f(4 + g)}L${f(96 - g)} ${50 - g}H${f(50 + y)}A${r} ${r} 0 0 0 ${50 + g} ${f(50 - y)}Z" fill="${c}"/>`).join(''); };
// the movement: a critically damped spring that opens, rests and folds back once every 3.4 seconds
export const LOOP = 3.4;
export const openAt = t => { const s = x => x <= 0 ? 0 : 1 - (1 + 13 * x) * Math.exp(-13 * x), START = .4, SHUT = 1.75; return t < SHUT ? s(t - START) : 1 - s(t - SHUT); };
