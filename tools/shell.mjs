/* The page shell: head, header, footer. Everything renders through this. */
import { SITE, esc, icon } from "./lib.mjs";
import { mark, ICON_SOURCES } from "./mark.mjs";
import { pageImageAlt, siteImagePath } from "./site-images.mjs";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";

/* Short content hash of every drawing behind the icons. */
const MARK_V = createHash("sha256").update(ICON_SOURCES).digest("hex").slice(0, 8);
const PORTAL_STYLES = ["portal.css", "lanes-art.css", "lanes-pages.css", "lanes-reader.css", "topic-scroller.css", "interact.css"];
const SITE_FILES = ["../assets/css/site.css", ...PORTAL_STYLES.map(name => `../assets/css/${name}`),
  "../assets/js/site.js", "../assets/js/interact.js", "../assets/js/brand-motion.mjs", "../assets/js/motion-spring.mjs", "../assets/js/topic-scroller.js"];
const SITE_V = createHash("sha256").update(SITE_FILES.map(path => readFileSync(new URL(path, import.meta.url), "utf8")).join("\n")).digest("hex").slice(0, 8);

/* Every page except the homepage states where it sits, in one format. The last
   entry has no address: it is the page being read. */
export function crumbs(...trail) {
  const steps = [["/", "Home"], ...trail].map(([href, label]) => href
    ? `<a href="${esc(href)}">${esc(label)}</a>` : `<span aria-current="page">${esc(label)}</span>`);
  return `<nav class="crumbs" aria-label="Breadcrumb">${steps.join('<span aria-hidden="true">/</span>')}</nav>`;
}

const NAV = [
  ["/topics/", "Topics"],
  ["/case-studies/", "Case studies"],
  ["/services/", "Services"],
  ["/notes/", "Personal notes"],
  ["/insights/#article-search", "Search"],
];

export function page({
  title, description, path: urlPath, body,
  ogImage = null, type = "website",
  jsonld = [], bodyClass = "", topic = null, canonical = null,
  imageAlt, imageWidth = 1200, imageHeight = 630,
  published, modified, robots = "index, follow, max-image-preview:large",
}) {
  const url = SITE.url + urlPath;
  const fullTitle = urlPath === "/" ? title : `${title} | ${SITE.short}`;
  const meta = String(description || "").replace(/\s+/g, " ").trim().slice(0, 300);
  const metaShort = meta.length > 158 ? meta.slice(0, 155).replace(/[\s,;:—-]+$/, "") + "…" : meta;
  imageAlt ??= ogImage ? title : pageImageAlt(urlPath, title);
  ogImage ||= siteImagePath(urlPath,title,metaShort,topic);
  const imagePath=ogImage.split(/[?#]/)[0];
  const frame = type === "article" ? "article-frame" :
    /^(?:\/insights|\/notes|\/series|\/topics|\/learn|\/field-guides|\/case-studies|\/deep-dives)\//.test(urlPath) ? "publication-frame" : "";
  const primaryCurrent = href => urlPath === href ? ' aria-current="page"' :
    (urlPath.startsWith(href) || (href === "/topics/" && /^\/(?:learn|insights)\//.test(urlPath))) ? ' aria-current="location"' : "";
  const imageType = /\.png$/i.test(imagePath) ? "image/png" : /\.svg$/i.test(imagePath) ? "image/svg+xml" : /\.webp$/i.test(imagePath) ? "image/webp" : "image/jpeg";

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(fullTitle)}</title>
<meta name="description" content="${esc(metaShort)}">
<meta name="author" content="Chandra Lanka">
<link rel="canonical" href="${esc(canonical || url)}">
<meta name="robots" content="${esc(robots)}">

<meta property="og:type" content="${type}">
<meta property="og:site_name" content="${esc(SITE.name)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(metaShort)}">
<meta property="og:url" content="${esc(canonical || url)}">
<meta property="og:image" content="${esc(SITE.url + ogImage)}">
<meta property="og:image:width" content="${imageWidth}">
<meta property="og:image:height" content="${imageHeight}">
<meta property="og:image:alt" content="${esc(imageAlt)}">
${published ? `<meta property="article:published_time" content="${published}">` : ''}
${modified ? `<meta property="article:modified_time" content="${modified}">` : ''}
<meta property="og:image:type" content="${imageType}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(metaShort)}">
<meta name="twitter:image" content="${esc(SITE.url + ogImage)}">
<meta name="twitter:image:alt" content="${esc(imageAlt)}">

<link rel="icon" href="/favicon.ico?v=${MARK_V}" sizes="any">
<link rel="icon" href="/images/favicon.svg?v=${MARK_V}" type="image/svg+xml">
<link rel="apple-touch-icon" href="/images/apple-touch-icon.png?v=${MARK_V}">
<link rel="manifest" href="/site.webmanifest?v=${MARK_V}">
<meta name="theme-color" content="#0a1020">

<link rel="stylesheet" href="/assets/fonts/fonts.css">
<link rel="stylesheet" href="/assets/css/site.css?v=${SITE_V}">
${PORTAL_STYLES.map(name => `<link rel="stylesheet" href="/assets/css/${name}?v=${SITE_V}">`).join("\n")}
<link rel="alternate" type="application/rss+xml" title="${esc(SITE.name)} — New Insights" href="/feed.xml">
<link rel="alternate" type="application/atom+xml" title="${esc(SITE.name)} — Engineering updates" href="/updates.xml">
<link rel="alternate" type="application/rss+xml" title="${esc(SITE.name)} — Personal notes" href="/notes/feed.xml">
<script>
/* Theme and reading preferences are applied before first paint, so the page
   never flashes the wrong ground or resets someone's text size mid-read. */
(function(){try{
var d=document.documentElement,t=localStorage.getItem('acs-theme');
if(t!=='dark'&&t!=='light'&&t!=='sepia')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
d.setAttribute('data-theme',t);
['rsize','rwidth','rface'].forEach(function(k){
  var v=localStorage.getItem('acs-'+k);
  if(v&&/^[a-z]{1,5}$/.test(v))d.setAttribute('data-'+k,v);
});

}catch(e){}})();
</script>
${jsonld.map(j => `<script type="application/ld+json">${JSON.stringify(j).replace(/</g, "\\u003c")}</script>`).join("\n")}
</head>
<body class="${[bodyClass, frame].filter(Boolean).join(" ")}"${topic ? ` data-topic="${esc(topic)}"` : ""}>
<a class="skip-link" href="#main">Skip to content</a>

<header class="site-header" id="siteHeader">
  <div class="shell-inner header-inner">
    <div class="brand">
      <button class="brand-motion" type="button" data-ajna-motion data-arrival aria-label="Open Ajna logo" aria-pressed="false">${mark({ size: 56, uid: "hdr" })}</button>
      <a class="brand-home" href="/" aria-label="${esc(SITE.name)} — home"><span class="brand-name"><em>Ajna</em><b>Consulting Services</b></span></a>
    </div>
    <nav class="nav" id="nav" aria-label="Primary">
      ${NAV.map(([href, label]) =>
        `<a href="${href}"${primaryCurrent(href)}>${label}</a>`).join("\n      ")}
      <a class="btn btn-sm" href="/contact/"${primaryCurrent("/contact/")}>Engage engineering</a>
    </nav>
    <div class="nav-actions">
      <button class="icon-btn" id="themeBtn" type="button" aria-label="Switch to dark mode" aria-pressed="false">${icon.moon}</button>
      <button class="icon-btn nav-toggle" id="navToggle" type="button" aria-label="Open menu" aria-expanded="false" aria-controls="nav">${icon.menu}</button>
    </div>
  </div>
</header>

<main id="main" tabindex="-1">
${body}
</main>

<footer class="site-footer">
  <div class="shell-inner">
    <div class="grid g-4" style="gap:2rem">
      <div>
        <a class="brand" href="/" style="color:#fff;margin-bottom:.9rem" aria-label="${esc(SITE.name)} — home">
          ${mark({ size: 52, uid: "ftr", still: true })}
          <span class="brand-name"><em>Ajna</em><b>Consulting Services</b></span>
        </a>
        <p style="font-size:.88rem;line-height:1.65;color:#9fb0d0;max-width:30ch">
          Specialized engineering partner for enterprise architecture, AI &amp; MLOps, and technical enablement.
        </p>
        <div class="social" style="margin-top:1.1rem">
          <a href="${SITE.youtube}" rel="noopener" aria-label="YouTube"><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M23 12s0-3.8-.5-5.6a2.9 2.9 0 0 0-2-2C18.7 4 12 4 12 4s-6.7 0-8.5.4a2.9 2.9 0 0 0-2 2C1 8.2 1 12 1 12s0 3.8.5 5.6a2.9 2.9 0 0 0 2 2C5.3 20 12 20 12 20s6.7 0 8.5-.4a2.9 2.9 0 0 0 2-2C23 15.8 23 12 23 12zM9.8 15.4V8.6l5.9 3.4z"/></svg></a>
          <a href="${SITE.blog}" rel="noopener" aria-label="TechKnowen blog"><svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M4 3h16v3H4zm0 5h16v13l-8-4-8 4z"/></svg></a>
          <a href="/feed.xml" aria-label="RSS feed"><svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="6.2" cy="17.8" r="2.2"/><path d="M4 10.2v3a6.6 6.6 0 0 1 6.6 6.6h3A9.6 9.6 0 0 0 4 10.2zM4 4v3c7.2 0 13 5.8 13 13h3C20 11.2 12.8 4 4 4z"/></svg></a>
        </div>
      </div>
      <div>
        <h2 class="foot-title">Services</h2>
        <ul>
          <li><a href="/services/#architecture">Enterprise architecture</a></li>
          <li><a href="/services/#ai">AI &amp; MLOps</a></li>
          <li><a href="/services/#training">Technical enablement</a></li>
          <li><a href="/case-studies/">Case studies</a></li>
        </ul>
      </div>
      <div>
        <h2 class="foot-title">Insights</h2>
        <ul>
          <li><a href="/insights/">All articles</a></li>
          <li><a href="/field-guides/">Field guides</a></li>
          <li><a href="/deep-dives/">Deep dives</a></li>
          <li><a href="/follow/">Follow new writing</a></li>
          <li><a href="/series/">Series</a></li>
          <li><a href="/topics/">Topics</a></li>
          <li><a href="/notes/">Personal notes</a></li>
        </ul>
      </div>
      <div>
        <h2 class="foot-title">Contact</h2>
        <ul>
          <li><a href="mailto:${SITE.email}">${SITE.email}</a></li>
          <li><a href="/contact/">Start an engagement</a></li>
          <li><a href="/about/">About</a></li>
        </ul>
      </div>
    </div>
    <div class="footer-bottom">
      <span>&copy; <span id="yr">2026</span> ${esc(SITE.name)}. All rights reserved.</span>
      <span style="display:flex;gap:1.2rem"><a href="/privacy/">Privacy</a><a href="/terms/">Terms</a></span>
    </div>
  </div>
</footer>
<script src="/assets/js/site.js?v=${SITE_V}" defer></script>
<script src="/assets/js/interact.js?v=${SITE_V}" defer></script>
${urlPath === "/" ? `<script src="/assets/js/topic-scroller.js?v=${SITE_V}" defer></script>` : ""}
<script type="module" src="/assets/js/brand-motion.mjs?v=${SITE_V}"></script>
</body>
</html>`;
}
