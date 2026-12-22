/* Generates the whole site into the repo root. Run locally or from CI.
   Only items whose date has arrived are emitted, so the scheduled queue
   publishes itself when CI re-runs. */
import { readFile, writeFile, mkdir, rm } from "node:fs/promises";
import path from "node:path";
import { SITE, esc, fmtDate, readingTime, seriesSlug, primaryTopic, PRIMARY_TOPICS, icon, parseFront } from "./lib.mjs";
import { page, crumbs } from "./shell.mjs";
import { copyLinkControl, readerControls } from "./reader.mjs";
import { conceptFor, conceptDetails, conceptCsv } from "./concept-figures.mjs";
import { artwork, colorFor } from "./visuals.mjs";
import { makeRenderer, tableOfContents, headingAnchors } from "./render.mjs";
import { staticPages } from "./pages.mjs";
import { caseLibrary } from "./case-library.mjs";
import { loadServiceLibrary, publishServiceLibrary } from "./service-library.mjs";
import { sectionCover } from "./section-art.mjs";
import { loadDeepDives, depthLinks, depthAudit, publishDeepDives } from "./deep-dives.mjs";
import { examplesCsv, readWorkedExamples, workedExample } from "./worked-examples.mjs";
import { localInferenceNote } from "./local-inference-note.mjs";
import { readResearchLinks, referencesFor, referencesBlock } from "./references.mjs";
import { publicationDate } from "./publication.mjs";
import { buildArticleImages } from "./article-images.mjs";
import { authoredPageImagePath, buildPageImage } from "./site-images.mjs";
import { coverDescription, coverFor, hasLocalCover, photoFor } from "./covers.mjs";
import { fieldGuides, worksheet, worksheetCsv } from "./field-guides.mjs";
import { relatedArticles, robotsPolicy, topicPath, featuredCollections } from "./discovery.mjs";
import { lanes, lanePath, buildLaneDirectory } from "./lanes.mjs";
import { laneHub, topicDirectory, compactArticleIndex, sortControl } from "./lane-pages.mjs";
import { laneBreadcrumb, laneContinuation, laneChapterLinks } from "./lane-reader.mjs";
import { scrollerItems } from "./topic-scroller.mjs";
import "./icons.mjs";
import "./diagrams.mjs";

const TODAY = publicationDate();
const manifest = JSON.parse(await readFile("content/manifest.json", "utf8"));
await buildArticleImages(manifest, TODAY);
const articlePreviewHashes=JSON.parse(await readFile('assets/og/articles/sources.json','utf8'));

const live = manifest
  .filter(m => m.date <= TODAY)
  .sort((a, b) => b.date.localeCompare(a.date));
const insights = live.filter(m => m.section === "insights");
const notes = live.filter(m => m.section === "notes");
const laneDirectory = buildLaneDirectory(manifest, live);
const tickerItems = scrollerItems(lanes, insights);
const depthCatalog = await loadDeepDives();
const services = (await loadServiceLibrary()).map(service => ({
  ...service,
  cover: sectionCover(service.figure.slug),
  useCases: service.useCases.map(item => ({ ...item, cover: sectionCover(item.figure.slug) })),
}));
const examples = await readWorkedExamples();
const researchLinks = await readResearchLinks();
const localInference = await localInferenceNote();
const guideBySlug = new Map(fieldGuides.map(guide => [guide.slug, guide]));

const topicCounts = {};
for (const m of insights) for (const t of m.tags) if (PRIMARY_TOPICS.includes(t)) topicCounts[t] = (topicCounts[t] || 0) + 1;
const topicList = Object.entries(topicCounts).sort((a, b) => b[1] - a[1]);

const tagsInUse = new Set(insights.flatMap(m => m.tags));
const filters = [...topicList, ...[...tagsInUse].filter(t => !PRIMARY_TOPICS.includes(t)).sort().map(t => [t, insights.filter(m => m.tags.includes(t)).length])];
const hubTopics = new Set(live.flatMap(article => article.tags));
const articleTopicPath = topic => topicPath(topic, hubTopics);
const topicChip = topic => `<a class="chip" href="${articleTopicPath(topic)}">${esc(topic)}</a>`;

function directoryCover(route, fallbackArticle) {
  const src = authoredPageImagePath(route);
  if (!src) return coverFor(fallbackArticle);
  const id = route.slice(1, -1).replaceAll("/", "-");
  return `<img data-article-art="${esc(id)}" src="${esc(src)}" alt="" width="1200" height="630" loading="lazy" decoding="async">`;
}


const out = async (rel, html) => {
  // Anything with a file extension is written as a file. The old whitelist
  // was .xml/.txt/.html, so every OG card landed at foo.svg/index.html and
  // the URL in the meta tag answered 301 text/html — no social preview on
  // the site resolved to an image. No slug contains a dot, so extension
  // detection is safe here.
  const p = /\.[a-z0-9]{2,5}$/i.test(path.basename(rel)) ? rel : path.join(rel, "index.html");
  if(p.endsWith('.html') && html.includes('/assets/og/pages/')) {
    const decode=s=>s.replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>');
    const meta=name=>decode(html.match(new RegExp(`(?:property|name)="${name}" content="([^"]*)"`))?.[1]||'');
    const urlPath=new URL(meta('og:url')).pathname;
    const topic=decode(html.match(/<body[^>]* data-topic="([^"]+)"/)?.[1]||'')||null;
    await buildPageImage(urlPath,meta('og:title'),meta('og:description'),topic);
  }
  await mkdir(path.dirname(p), { recursive: true });
  await writeFile(p, html, "utf8");
};

/* ---------- shared bits ---------- */
/* One static house-promotion group per page. Slots stay in the document
   flow so swapping the contents cannot move the article or the archive. */
const housePromotions = (placement) => `<aside class="writing-promos" aria-label="Promotions" data-ad-slot="${placement}">
  <p class="promo-label">From our projects</p>
  <div class="promo-cards">
    <section class="promo-card promo-techknowen" aria-label="TechKnowen">
      <p class="promo-name">TechKnowen</p>
      <p>Practical reading on software, architecture, and engineering.</p>
      <a class="card-destination" href="https://www.techknowen.com/" rel="noopener">Explore TechKnowen</a>
    </section>
    <section class="promo-card promo-ziggle" aria-label="Ziggle">
      <p class="promo-name">Ziggle</p>
      <p>A new place to play brain teasers.</p>
      <a class="card-destination" href="/projects/ziggle/">Ziggle preview</a> <span class="promo-status">Coming soon</span>
    </section>
  </div>
</aside>`;

const cardFor = (m, base) => {
  const topic = primaryTopic(m.tags);
  return `<article class="card" data-card data-topics="|${esc(m.tags.join("|"))}|" data-search="${esc((m.title + " " + m.description + " " + m.tags.join(" ")).toLowerCase())}" data-topic="${esc(topic)}">
  <div class="card-art">${coverFor(m)}</div>
  <div class="card-body">
    ${topicChip(topic)}
    <h3 class="card-title"><a class="card-destination" href="${base}/${m.slug}/">${esc(m.title)}</a></h3>
    <p class="card-desc">${esc(m.description)}</p>
    <div class="card-meta"><time datetime="${m.date}">${fmtDate(m.date)}</time><span class="dot"></span><span>${readingTime(m.words)} min read</span>${m.series ? `<span class="dot"></span><span>Series</span>` : ""}</div>
  </div>
</article>`;
};

/* ---------- article pages ---------- */
let built = 0;
for (const m of live) {
  const raw = await readFile(`content/${m.section}/${m.slug}.md`, "utf8");
  const { body } = parseFront(raw);
  const fieldGuide = guideBySlug.get(m.slug);
  const example = examples.get(m.slug);
  const concept = conceptFor(m.slug);
  if (!fieldGuide && !example && m.editorialRevision) throw new Error(`Missing worked example: ${m.slug}`);
  const studyPaths = depthCatalog.sources.get(m.slug) || concept?.studyPaths?.map(id => {
    const track = depthCatalog.tracks.find(track => track.id === id);
    if (!track) throw new Error(`Unknown study path ${id} for ${m.slug}`);
    return track;
  });
  const depth = depthLinks(studyPaths, body);
  const { marked, headings } = makeRenderer(depth.afterParagraph);
  let html = await marked.parse(body);

  const topic = primaryTopic(m.tags);
  html = headingAnchors(html);

  const tocHtml = tableOfContents(headings);
  const curated = researchLinks.get(m.slug) || [];
  if (m.section === "insights" && m.editorialRevision && !curated.length) throw new Error(`Missing curated reference: ${m.slug}`);
  const refsHtml = m.section === "insights" ? referencesBlock(referencesFor(body, { curated })) : "";

  /* Every article's subject-specific preview is prepared before publication. */
  const photo = photoFor(m.slug);
  const ogPath = photo?.path || `/assets/og/articles/${m.slug}.png?v=${articlePreviewHashes[m.slug].slice(0,12)}`;
  const imageAlt = photo?.alt || coverDescription(m.slug);

  const idx = live.filter(x => x.section === m.section);
  const pos = idx.findIndex(x => x.slug === m.slug);
  const newer = idx[pos - 1], older = idx[pos + 1];

  const seriesItems = m.series ? live.filter(x => x.series === m.series)
    .sort((a, b) => (a.seriesOrder || 0) - (b.seriesOrder || 0)) : [];

  const longForm = Boolean(m.series) || m.words > 1200;
  const base = m.section === "notes" ? "/notes" : "/insights";
  const lane = laneDirectory.laneBySlug.get(m.slug);
  const continuation = lane ? laneDirectory.continuationFor(m) : null;
  const related = lane ? [] : relatedArticles(m, idx);
  const authorHref = "/about/#chandra-lanka";

  /* A series is this site's version of a book: the chapter list belongs
     beside the text, not buried at the foot of the article. */
  const chaptersHtml = longForm && seriesItems.length > 1 ? `<nav class="chapters" aria-label="Articles in this series">
      <p class="chapters-title">${esc(m.series)}</p>
      <ol>${seriesItems.map(x => `<li${x.slug === m.slug ? ' aria-current="true"' : ""}><a href="/insights/${x.slug}/">${esc(x.title)}</a></li>`).join("")}</ol>
    </nav>` : "";

  const asideHtml = tocHtml || chaptersHtml
    ? `<div class="reader-aside">${tocHtml}${chaptersHtml}</div>`
    : "";

  /* Reading preferences are offered on every article; the chapter bar only
     where there is enough article to navigate. */
  const readerChrome = readerControls() + `
${longForm ? `<div class="chapter-bar" id="chapterBar">
  <div class="chapter-where">
    <b>${esc(m.title)}</b>
    <span>${esc(m.series || lane?.title || topic)}</span>
  </div>
  <span class="chapter-left" id="chapterLeft"></span>
  <nav class="chapter-step" aria-label="Article navigation">
    ${lane ? laneChapterLinks(continuation) : `
    ${older ? `<a href="${base}/${older.slug}/" aria-label="Previous: ${esc(older.title)}">${icon.prev}</a>`
            : `<a aria-disabled="true" aria-label="No previous article">${icon.prev}</a>`}
    ${newer ? `<a href="${base}/${newer.slug}/" aria-label="Next: ${esc(newer.title)}">${icon.next}</a>`
            : `<a aria-disabled="true" aria-label="No next article">${icon.next}</a>`}`}
  </nav>
</div>` : ""}`;

  const body_ = `
<article class="article">
  <div class="reading-layout">
    <header class="article-head">
      ${lane ? laneBreadcrumb(lane) : crumbs(["/notes/", "Personal notes"], [articleTopicPath(topic), topic])}
      <h1 class="h1">${esc(m.title)}</h1>
      ${m.derived ? "" : `<p class="lede" style="margin-top:1rem">${esc(m.description)}</p>`}
      <div class="article-meta">
        <a class="article-byline" href="${authorHref}">Chandra Lanka</a>
        <span class="dot" aria-hidden="true"></span><time datetime="${m.date}">${fmtDate(m.date)}</time>
        ${m.modified ? `<span class="dot" aria-hidden="true"></span><span>Updated <time datetime="${m.modified}">${fmtDate(m.modified)}</time></span>` : ''}
        <span class="dot"></span><span>${readingTime(m.words)} min read</span>
        ${copyLinkControl()}
      </div>
    </header>

    <div class="article-hero" data-topic="${esc(topic)}">${coverFor(m, { hero: true, sizes: '(min-width: 90rem) 1180px, (min-width: 74rem) 65vw, 100vw' })}</div>
${asideHtml}
    <div class="article-copy">
      <div class="prose">
${example && m.section === "insights" ? `<p class="article-opening">${esc(example.lead)}</p>` : ""}
${html}
      </div>
${fieldGuide ? worksheet(fieldGuide) : example ? workedExample(example, m.section === "notes") : ""}
${concept ? conceptDetails(concept, { showFigure: hasLocalCover(m.slug) }) : ""}

${m.slug === "running-local-llm-lessons" ? localInference.html : ""}
${refsHtml}
${depth.footer || ""}

${seriesItems.length > 1 && !chaptersHtml ? `<aside class="series-box" style="margin-top:3rem">
        <p class="eyebrow">Series</p>
        <h2 class="h3" style="margin:.5rem 0 1rem">${esc(m.series)}</h2>
        <ol class="series-list">
          ${seriesItems.map(s => `<li${s.slug === m.slug ? ' aria-current="true"' : ""}><a href="/insights/${s.slug}/">${esc(s.title)}</a></li>`).join("\n          ")}
        </ol>
      </aside>` : ""}

      ${lane ? laneContinuation(m, lane, continuation) : ""}
      <footer class="article-foot">
        <div class="row" style="gap:.4rem">
          ${m.tags.map(topicChip).join("")}
        </div>
        ${lane ? "" : `<nav class="prevnext" aria-label="More articles">
          ${older ? `<a href="${base}/${older.slug}/"><span>Previous</span><strong>${esc(older.title)}</strong></a>` : "<span></span>"}
          ${newer ? `<a href="${base}/${newer.slug}/" class="next"><span>Next</span><strong>${esc(newer.title)}</strong></a>` : "<span></span>"}
        </nav>`}
      </footer>
    </div>
    ${housePromotions("article-rail")}
  </div>

  ${related.length ? `<section class="section surface hair" style="margin-top:4rem">
    <div class="wrap">
      <p class="eyebrow">Related</p>
      <div class="grid g-3" style="margin-top:1.4rem">${related.map(r => cardFor(r, base)).join("\n")}</div>
    </div>
  </section>` : ""}

  <section class="section">
    <div class="art-wrap"><div class="cta-panel">
      ${m.section === "notes" ? `<h2 class="h2">More to think about</h2>
      <p class="lede" style="margin-top:.7rem">Personal notes cover learning, craft, career and everyday judgment.</p>
      <div class="row" style="margin-top:1.4rem">
        <a class="btn" href="/notes/">Browse personal notes ${icon.arrow}</a>
        <a class="btn btn-ghost" href="/follow/">Follow new writing</a>
      </div>` : `<h2 class="h2">Working on this in production?</h2>
      <p class="lede" style="margin-top:.7rem">We do this work directly alongside engineering teams — architecture review, migration, and hands-on enablement.</p>
      <div class="row" style="margin-top:1.4rem">
        <a class="btn" href="/contact/">Engage engineering ${icon.arrow}</a>
        <a class="btn btn-ghost" href="/services/">See what we do</a>
      </div>`}
    </div></div>
  </section>
</article>
${readerChrome}`;

  if (concept && concept.kind !== "flow") await out(`field-guides/examples/${m.slug}.csv`, conceptCsv(concept));
  await out(`${m.section === "notes" ? "notes" : "insights"}/${m.slug}`, page({
    title: m.title,
    description: m.description,
    path: `${base}/${m.slug}/`,
    ogImage: ogPath,
    imageAlt,
    imageWidth: photo?.width,
    imageHeight: photo?.height,
    published: m.date,
    modified: m.modified,
    type: "article",
    topic,
    body: body_,
    jsonld: [{
      "@context": "https://schema.org", "@type": "BlogPosting",
      headline: m.title, description: m.description,
      datePublished: m.date, dateModified: m.modified || m.date,
      author: { "@type": "Person", name: "Chandra Lanka", url: SITE.url + authorHref },
      publisher: { "@type": "Organization", name: SITE.name, url: SITE.url },
      mainEntityOfPage: SITE.url + base + "/" + m.slug + "/",
      image: SITE.url + ogPath,
      keywords: m.tags.join(", "),
      articleSection: lane?.title || topic,
      wordCount: m.words,
    }, {
      "@context": "https://schema.org", "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE.url + "/" },
        { "@type": "ListItem", position: 2, name: lane ? "Topics" : "Personal notes", item: SITE.url + (lane ? "/topics/" : "/notes/") },
        ...(lane ? [{ "@type": "ListItem", position: 3, name: lane.title, item: SITE.url + lanePath(lane) }] : []),
        { "@type": "ListItem", position: lane ? 4 : 3, name: m.title },
      ],
    }],
  }));
  built++;
}

/* ---------- insights index ---------- */
await out("insights", page({
  title: "Insights",
  description: "Field notes on enterprise architecture, cloud, AI and MLOps, security and cost — written from production work, not theory.",
  path: "/insights/",
  body: `
<section class="section mesh menu-intro">
  <div class="publication-wrap">
    ${crumbs([null, "Insights"])}
    <h1 class="h-display">Engineering, written down.</h1>
    <p class="lede field-intro">Architecture decisions, production failures and the trade-offs behind them. Written for the people who build and run production systems.</p>
    <div class="row insights-actions"><a class="btn" href="/field-guides/">Field guides and worksheets</a><a class="btn btn-ghost" href="/topics/">Browse topics</a><a class="btn btn-ghost" href="/deep-dives/">Deep dives</a><a class="btn btn-ghost" href="/follow/">Follow Ajna Insights</a></div>
  </div>
</section>

<section class="publication-wrap archive-layout">
  <div class="archive-main">
    <div class="continue" data-continue="/" hidden></div>
    ${compactArticleIndex(insights, { directory: laneDirectory, filters, title: "All articles", inputLabel: "Search articles", placeholder: "Try SRE toil, cloud cost, or Kubernetes" })}
  </div>
  ${housePromotions("insights-rail")}
</section>`,
  jsonld: [{
    "@context": "https://schema.org", "@type": "Blog",
    name: `${SITE.name} — Insights`, url: SITE.url + "/insights/",
    description: "Enterprise architecture, cloud, AI and MLOps writing.",
    blogPost: insights.slice(0, 20).map(m => ({
      "@type": "BlogPosting", headline: m.title, url: `${SITE.url}/insights/${m.slug}/`, datePublished: m.date,
    })),
  }],
}));

/* ---------- notes index ---------- */
await out("notes", page({
  title: "Personal notes",
  description: "Personal writing — career, craft, and the parts of a long technical life that do not fit on a CV.",
  path: "/notes/",
  body: `
<section class="section mesh menu-intro">
  <div class="publication-wrap">
    ${crumbs([null, "Personal notes"])}
    <h1 class="h-display">Personal notes</h1>
    <p class="lede field-intro">Writing by Chandra Lanka on learning, craft, career and the questions that stay with us after the workday.</p>
    <p class="notes-follow"><a href="/notes/feed.xml">Follow personal notes via RSS</a> · <a href="/follow/">All publication feeds</a></p>
    <div class="notes-search row">
      <label class="notes-search-field">Search personal notes<input type="search" id="postSearch" aria-controls="postList" placeholder="Try learning, teaching or attention"></label>
      <div class="archive-tools">
        ${sortControl}
        <button class="btn btn-ghost btn-sm" id="postClear" type="button" hidden>Clear filters</button>
      </div>
      <p id="postCount" aria-live="polite" class="muted"></p>
    </div>
  </div>
</section>
<section class="publication-wrap archive-layout">
  <div>
  <div class="continue" data-continue="/notes/" hidden></div>
  <div class="notes-list" id="postList" data-kind="note">
    ${notes.map(m => `<article data-card data-topics="|${esc(m.tags.join("|"))}|" data-search="${esc([m.title,m.description,...m.tags].join(" ").toLowerCase())}" data-date="${m.date}" data-minutes="${readingTime(m.words)}"><a class="note-row" href="/notes/${m.slug}/">
      <div class="content-thumbnail">${coverFor(m)}</div>
      <div class="note-summary">
      <time datetime="${m.date}">${fmtDate(m.date)} · ${readingTime(m.words)} min read</time>
      <h2>${esc(m.title)}</h2>
      <p>${esc(m.description)}</p>
      </div>
    </a></article>`).join("\n")}
  </div>
  <p id="postEmpty" class="muted" hidden>No notes match that search. Try another phrase or clear the filters.</p>
  <button class="btn btn-ghost" id="postMore" type="button" aria-controls="postList" hidden>Show more</button>
  </div>
  ${housePromotions("notes-rail")}
</section>`,
}));

/* ---------- series ---------- */
const seriesMap = new Map();
for (const m of insights) if (m.series) {
  if (!seriesMap.has(m.series)) seriesMap.set(m.series, []);
  seriesMap.get(m.series).push(m);
}
for (const [name, items] of seriesMap) {
  items.sort((a, b) => (a.seriesOrder || 0) - (b.seriesOrder || 0));
  const sslug = seriesSlug(name);
  await out(`series/${sslug}`, page({
    title: name,
    description: `A ${items.length}-part series: ${items[0].description}`,
    path: `/series/${sslug}/`,
    topic: primaryTopic(items[0].tags),
    body: `
<section class="section mesh">
  <div class="publication-wrap">
    ${crumbs(["/insights/", "Insights"], ["/series/", "Series"], [null, name])}
    <h1 class="h-display series-title">${esc(name)}</h1>
    <p class="lede field-intro">${items.length} parts, about ${items.reduce((sum, item) => sum + readingTime(item.words), 0)} minutes in total. Start with part one.</p>
    <div class="row insights-actions"><a class="btn" href="/insights/${items[0].slug}/">Start part one</a></div>
  </div>
</section>
<section class="publication-wrap archive-layout">
  <ol class="series-index">
    ${items.map((m, i) => `<li><a href="/insights/${m.slug}/"><div class="content-thumbnail">${coverFor(m, { sizes: '(min-width: 600px) 160px, 100vw' })}</div><span class="n">${String(i + 1).padStart(2, "0")}</span><span><strong>${esc(m.title)}</strong><em>${esc(m.description)}</em></span></a></li>`).join("\n    ")}
  </ol>
  ${housePromotions("series-chapters-rail")}
</section>`,
  }));
}
await out("series", page({
  title: "Series",
  description: "Multi-part engineering series — Linux, containers, platform engineering, FinOps, AI, DevSecOps and operating systems.",
  path: "/series/",
  body: `
<section class="section mesh menu-intro">
  <div class="publication-wrap">
    ${crumbs(["/insights/", "Insights"], [null, "Series"])}
    <h1 class="h-display">Read it in order.</h1>
    <p class="lede field-intro">Longer arcs, written to be read start to finish rather than dipped into.</p>
  </div>
</section>
<section class="publication-wrap archive-layout">
  <div class="archive-main">
  <div class="grid series-cards">
    ${[...seriesMap].map(([name, items]) => {
      const t = primaryTopic(items[0].tags);
      const route = `/series/${seriesSlug(name)}/`;
      return `<a class="card" data-topic="${esc(t)}" href="${route}">
      <div class="card-art">${directoryCover(route, items[0])}</div>
      <div class="card-body">
        <span class="muted series-length">${items.length} parts</span>
        <h2 class="card-title">${esc(name)}</h2>
        <p class="card-desc">${esc(items[0].description)}</p>
      </div></a>`;
    }).join("\n")}
  </div>
  ${seriesMap.size === 0 ? '<p class="muted center" style="padding:3rem 0">Series are being published progressively — the first parts are on their way.</p>' : ""}
  </div>
  ${housePromotions("series-rail")}
</section>`,
}));

/* ---------- learning lanes and topic tags ---------- */
await out("topics", page({
  title: "Topics",
  description: "Choose an engineering topic and follow an ordered path through practical articles, exercises, and case studies.",
  path: "/topics/",
  body: topicDirectory(lanes, laneDirectory),
}));

for (const lane of lanes) {
  const route = lanePath(lane);
  await out(route.slice(1, -1), page({
    title: lane.title,
    description: lane.description,
    path: route,
    topic: lane.title,
    body: laneHub(lane, laneDirectory),
  }));
}
await out("updates/topic-scroller.json", JSON.stringify({ items: tickerItems }, null, 2) + "\n");

await out("topics/tags", page({
  title: "Article tags",
  description: "Browse specific technical subjects, tools, and themes across AjnaCS writing.",
  path: "/topics/tags/",
  body: `
<section class="section mesh"><div class="publication-wrap">
  ${crumbs(["/topics/", "Topics"], [null, "Article tags"])}
  <h1 class="h-display" style="margin-top:.8rem;max-width:16ch">Article tags</h1>
</div></section>
<section class="publication-wrap" style="padding-bottom:var(--section-y)">
  <div class="grid g-4">
    ${[...hubTopics].sort((a,b) => a.localeCompare(b)).map(topic => {
      const articles = live.filter(article => article.tags.includes(topic));
      const route = articleTopicPath(topic);
      return `<a class="topic-tile" data-topic="${esc(topic)}" href="${route}">
      <div class="content-thumbnail">${directoryCover(route, articles[0])}</div>
      <strong>${esc(topic)}</strong><span>${articles.length} article${articles.length === 1 ? "" : "s"}</span></a>`;
    }).join("\n    ")}
  </div>
</section>`,
}));

/* ---------- searchable topic hubs ---------- */
for (const topic of hubTopics) {
  const url = articleTopicPath(topic);
  const articles = live.filter(m => m.tags.includes(topic));
  const start = featuredCollections.find(item => articles.some(article => article.slug === item.slug));
  const lead = start ? articles.find(article => article.slug === start.slug) : articles[0];
  const leadBody = examples.get(lead.slug)?.lead || lead.description;
  await out(url.slice(1, -1), page({
    title: `${topic} articles and guides`,
    description: `Browse ${topic} articles from Ajna Consulting Services, with production trade-offs, worked measurements and implementation guides.`,
    path: url, topic,
    body: `<section class="section mesh"><div class="publication-wrap">${crumbs(["/topics/", "Topics"], ["/topics/tags/", "Article tags"], [null, topic])}<h1 class="h-display">${esc(topic)}</h1><p class="lede field-intro">${esc(leadBody)}</p><div class="row insights-actions"><a class="btn" href="/${lead.section}/${lead.slug}/">Start with ${esc(lead.title)}</a></div></div></section>
<section class="publication-wrap archive-layout" aria-label="Articles about ${esc(topic)}">
  <div class="archive-main"><h2 class="h3 topic-archive-title">${articles.length} ${articles.length === 1 ? "article" : "articles"}</h2><div class="grid archive-cards">${articles.map(m => cardFor(m, `/${m.section}`)).join('')}</div></div>
  ${housePromotions("topic-rail")}
</section>`,
  }));
}

/* ---------- evergreen field guides ---------- */
const publishedGuides = fieldGuides.filter(guide => insights.some(article => article.slug === guide.slug));
await out("field-guides", page({
  title: "Engineering field guides",
  description: "Practical guides and measurement worksheets for SRE toil, platform onboarding, and cloud cost per unit.",
  path: "/field-guides/",
  body: `
<section class="section mesh">
  <div class="publication-wrap">
    ${crumbs(["/insights/", "Insights"], [null, "Field guides"])}
    <h1 class="h-display">Engineering field guides</h1>
    <p class="lede field-intro">Measure recurring production work, first deployment, and the cost of delivering an order. Each guide pairs a practical decision with a worked example and its method.</p>
    <div class="row insights-actions"><a class="btn btn-ghost" href="/follow/">Follow new guides and revisions</a><a class="btn btn-ghost" href="/field-guides/methods/">Read the methods</a><a class="btn btn-ghost" href="/deep-dives/">Levels 2–4</a></div>
  </div>
</section>
<section class="publication-wrap archive-layout" aria-label="Field guides and worksheets">
  <div class="grid series-cards">
    ${publishedGuides.map(guide => `<article class="card field-guide-card">
      <div class="card-art">${coverFor(insights.find(article => article.slug === guide.slug))}</div>
      <div class="card-body">
        <h2 class="card-title"><a class="card-destination" href="/insights/${guide.slug}/">${esc(guide.name)}</a></h2>
        <p class="card-desc">${esc(guide.question)}</p>
        <a class="guide-action" href="/insights/${guide.slug}/#measurement-worksheet">Open the worksheet</a>
        <a class="guide-action" href="/insights/${guide.slug}/#methodology">Review the methodology</a>
      </div>
    </article>`).join("\n    ")}
  </div>
  ${housePromotions("field-guides-rail")}
</section>`,
}));
await out("field-guides/worked-examples.csv", examplesCsv(examples));
await out("field-guides/data/local-inference.csv", localInference.data);
await out("field-guides/data/run-local-inference-lab.py", localInference.script);
for (const guide of publishedGuides) {
  await out(`field-guides/${guide.slug}.csv`, worksheetCsv(guide));
}

/* ---------- static pages ---------- */
for (const [rel, html] of Object.entries(staticPages({ notes, laneDirectory, tickerItems, services }))) {
  await out(rel, html);
}

const caseUrls = await caseLibrary(out, housePromotions, depthCatalog.caseSources);
const serviceUrls = await publishServiceLibrary(out, services, { promotions: housePromotions });
const depthUrls = await publishDeepDives(out, depthCatalog, new Map(live.map(article => [`${article.section}/${article.slug}`, article])));
await out("docs/deep-dive-coverage.csv", await depthAudit(depthCatalog, live));

/* ---------- feeds and robots ---------- */
const stamp = date => new Date(date + "T09:00:00Z").toISOString();
const updatedInsights = [...insights].sort((a, b) =>
  (b.modified || b.date).localeCompare(a.modified || a.date) || b.date.localeCompare(a.date));
const updateItems = [...new Map([...publishedGuides.map(guide => insights.find(article => article.slug === guide.slug)), ...updatedInsights]
  .map(article => [article.slug, article])).values()].slice(0, 40);
const updated = updateItems.map(article => article.modified || article.date).sort().at(-1) || TODAY;
await out("updates.xml", `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${esc(SITE.name)} — Engineering updates</title>
  <id>${SITE.url}/updates.xml</id>
  <link rel="self" href="${SITE.url}/updates.xml"/>
  <link href="${SITE.url}/follow/"/>
  <icon>${SITE.url}/favicon.png</icon>
  <updated>${stamp(updated)}</updated>
  <author><name>${esc(SITE.name)}</name></author>
  ${updateItems.map(article => {
    const url = `${SITE.url}/insights/${article.slug}/`;
    return `<entry>
    <title>${esc(article.title)}</title>
    <id>${url}</id>
    <link href="${url}"/>
    <published>${stamp(article.date)}</published>
    <updated>${stamp(article.modified || article.date)}</updated>
    <summary>${esc(article.description)}</summary>
  </entry>`;
  }).join("\n  ")}
</feed>`);
const feedItems = insights.slice(0, 40).map(m => `  <item>
    <title>${esc(m.title)}</title>
    <link>${SITE.url}/insights/${m.slug}/</link>
    <guid isPermaLink="true">${SITE.url}/insights/${m.slug}/</guid>
    <pubDate>${new Date(m.date + "T09:00:00Z").toUTCString()}</pubDate>
    <description>${esc(m.description)}</description>
    ${m.tags.map(t => `<category>${esc(t)}</category>`).join("")}
  </item>`).join("\n");
await out("feed.xml", `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
  <title>${esc(SITE.name)} — Insights</title>
  <link>${SITE.url}/insights/</link>
  <atom:link href="${SITE.url}/feed.xml" rel="self" type="application/rss+xml"/>
  <description>Enterprise architecture, cloud, AI and MLOps writing from Ajna Consulting Services.</description>
  <language>en</language>
  <image>
    <url>${SITE.url}/favicon.png</url>
    <title>${esc(SITE.name)} — Insights</title>
    <link>${SITE.url}/insights/</link>
    <width>32</width>
    <height>32</height>
  </image>
  <lastBuildDate>${new Date((insights[0]?.date || TODAY) + "T09:00:00Z").toUTCString()}</lastBuildDate>
${feedItems}
</channel>
</rss>`);

await out("notes/feed.xml", `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
  <title>${esc(SITE.name)} — Personal notes</title>
  <link>${SITE.url}/notes/</link>
  <atom:link href="${SITE.url}/notes/feed.xml" rel="self" type="application/rss+xml"/>
  <description>Reflections on learning, craft, career and everyday judgment by Chandra Lanka.</description>
  <language>en</language>
  <lastBuildDate>${new Date((notes[0]?.date || TODAY) + "T09:00:00Z").toUTCString()}</lastBuildDate>
  ${notes.slice(0, 50).map(note => `<item><title>${esc(note.title)}</title><link>${SITE.url}/notes/${note.slug}/</link><guid isPermaLink="true">${SITE.url}/notes/${note.slug}/</guid><pubDate>${new Date(note.date + "T09:00:00Z").toUTCString()}</pubDate><description>${esc(note.description)}</description></item>`).join("\n  ")}
</channel></rss>`);

const urls = [
  ...[...caseUrls, ...depthUrls, ...serviceUrls].map(url => [url]),
  ["/follow/"], ["/field-guides/methods/"],
  ...['/', '/services/', '/insights/', '/series/', '/topics/', '/field-guides/', '/case-studies/', '/about/', '/contact/', '/notes/', '/privacy/', '/terms/', '/projects/ziggle/'].map(url => [url]),
  ...live.map(m => [`/${m.section}/${m.slug}/`, m.modified || m.date]),
  ...[...seriesMap.keys()].map(n => [`/series/${seriesSlug(n)}/`]),
  ["/topics/tags/"],
  ...lanes.map(lane => [lanePath(lane)]),
  ...[...hubTopics].map(topic => [articleTopicPath(topic)]),
];
await out("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(([url, lastmod]) => `  <url><loc>${SITE.url}${url}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`).join("\n")}
</urlset>`);

await out("robots.txt", robotsPolicy(SITE.url));



await (async () => {
  const { copyFile } = await import("node:fs/promises");
  await copyFile("images/favicon.ico", "favicon.ico");
})();

console.log(`built ${built} article pages`);
console.log(`  insights live: ${insights.length} | notes live: ${notes.length} | series: ${seriesMap.size}`);
console.log(`  topics: ${topicList.length} | sitemap urls: ${urls.length}`);
console.log(`  services: ${services.length} methodologies | ${serviceUrls.length - services.length} hypothetical industry scenarios`);
console.log(`  queued (not emitted): ${manifest.filter(m => m.date > TODAY).length}`);
