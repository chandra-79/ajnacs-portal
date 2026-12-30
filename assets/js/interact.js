/* ajnacs.com — optional interactive layer. Every page is complete without it:
   this file adds practice exercises, reading aids and local reading history.
   Nothing here sends data anywhere. */
(function () {
  "use strict";
  var root = document.documentElement;
  var all = function (query, scope) { return [].slice.call((scope || document).querySelectorAll(query)); };
  var uid = 0;

  function el(tag, props, children) {
    var node = document.createElement(tag);
    Object.keys(props || {}).forEach(function (key) {
      if (key === "text") node.textContent = props[key];
      else if (key === "on") Object.keys(props.on).forEach(function (name) { node.addEventListener(name, props.on[name]); });
      else node.setAttribute(key, props[key]);
    });
    (children || []).forEach(function (child) { if (child) node.appendChild(child); });
    return node;
  }
  function button(text, onClick, cls) {
    return el("button", { type: "button", "class": cls || "btn btn-ghost btn-sm", text: text, on: { click: onClick } });
  }

  /* ---------- numbers ---------- */
  function show(value) {
    return Number(value.toPrecision(4)).toLocaleString("en-US", { maximumFractionDigits: 6 });
  }
  function withUnit(value, unit) {
    return unit === "%" ? show(value) + "%" : show(value) + " " + unit;
  }

  /* ---------- exercise: recall the chart, then change it ---------- */
  function recall(data) {
    var sorted = data.points.slice().sort(function (a, b) { return b.value - a.value; });
    var last = sorted.length - 1, highest = true;
    if (sorted[0].value === sorted[1].value) {
      if (sorted[last].value === sorted[last - 1].value) return null;
      highest = false;
    }
    var answer = highest ? sorted[0] : sorted[last], word = highest ? "highest" : "lowest";
    var status = el("p", { "class": "explore-status", role: "status" });
    var options = data.points.map(function (point) {
      var option = button(point.label, function () {
        var right = point === answer;
        options.forEach(function (node, index) {
          node.setAttribute("aria-pressed", String(node === option));
          node.classList.toggle("is-right", data.points[index] === answer);
          node.classList.toggle("is-wrong", node === option && !right);
        });
        status.textContent = right
          ? "Correct. " + answer.label + " is " + word + " at " + withUnit(answer.value, data.unit) + "."
          : "Not this one. " + point.label + " is " + withUnit(point.value, data.unit) + ". " + answer.label + " is " + word + " at " + withUnit(answer.value, data.unit) + ".";
      }, "explore-option");
      option.setAttribute("aria-pressed", "false");
      return option;
    });
    var id = "explore-" + ++uid;
    return el("div", { "class": "explore-block", role: "group", "aria-labelledby": id }, [
      el("p", { "class": "explore-title", id: id, text: "Quick check" }),
      el("p", { text: "From memory: which value in the example is " + word + "?" }),
      el("div", { "class": "explore-options" }, options), status,
    ]);
  }

  function summary(points, unit) {
    if (points.length === 2) {
      var a = points[0], b = points[1], gap = Math.abs(b.value - a.value);
      if (!gap) return a.label + " and " + b.label + " are equal.";
      return b.label + " is " + (unit === "%" ? show(gap) + " percentage points" : withUnit(gap, unit)) +
        (b.value > a.value ? " higher" : " lower") + " than " + a.label +
        (a.value && unit !== "%" ? " (" + (b.value > a.value ? "+" : "−") + show(gap / a.value * 100) + "%)" : "") + ".";
    }
    var sorted = points.slice().sort(function (x, y) { return y.value - x.value; });
    var top = sorted[0], low = sorted[sorted.length - 1];
    if (top.value === low.value) return "All values are equal.";
    return "Highest: " + top.label + ", " + withUnit(top.value, unit) + ". Lowest: " + low.label + ", " + withUnit(low.value, unit) + "." +
      (low.value ? " That is " + show(top.value / low.value) + " times as much." : "");
  }

  function whatIf(data) {
    var metrics = data.metrics || [{ unit: data.unit, points: data.points }];
    var body = el("div"), id = "explore-" + ++uid;
    function draw(metric) {
      var percent = metric.unit === "%" || metric.unit === "percent";
      var top = Math.max.apply(null, metric.points.map(function (point) { return point.value; })) || 1;
      var max = percent ? 100 : top * 2;
      var points = metric.points.map(function (point) { return { label: point.label, value: point.value }; });
      var status = el("p", { "class": "explore-status" });
      var announce = el("p", { "class": "sr-only", role: "status" });
      var rows = points.map(function (point, index) {
        var slider = el("input", { type: "range", min: "0", max: String(max), step: "any" });
        var value = el("output");
        slider.value = String(point.value);
        slider.addEventListener("input", function () { point.value = Number(Number(slider.value).toPrecision(3)); update(); });
        slider.addEventListener("change", function () { announce.textContent = status.textContent; });
        return { index: index, slider: slider, value: value, node: el("label", { "class": "explore-slider" }, [el("span", { text: point.label }), slider, value]) };
      });
      function update() {
        rows.forEach(function (row) {
          var text = withUnit(points[row.index].value, metric.unit);
          row.value.textContent = text;
          row.slider.setAttribute("aria-valuetext", text);
          row.slider.style.setProperty("--fill", points[row.index].value / max * 100 + "%");
        });
        status.textContent = summary(points, metric.unit);
      }
      var reset = button("Reset to the example", function () {
        rows.forEach(function (row) {
          points[row.index].value = metric.points[row.index].value;
          row.slider.value = String(points[row.index].value);
        });
        update();
        announce.textContent = "Example values restored.";
      });
      body.replaceChildren.apply(body, rows.map(function (row) { return row.node; }).concat([status, announce, reset]));
      update();
    }
    var picker = null;
    if (metrics.length > 1) {
      var select = el("select", { "class": "topic-select" }, metrics.map(function (metric, index) {
        return el("option", { value: String(index), text: metric.label + " (" + metric.unit + ")" });
      }));
      select.addEventListener("change", function () { draw(metrics[Number(select.value)]); });
      picker = el("label", { "class": "explore-picker" }, [el("span", { text: "Measure" }), select]);
    }
    draw(metrics[0]);
    return el("div", { "class": "explore-block", role: "group", "aria-labelledby": id }, [
      el("p", { "class": "explore-title", id: id, text: "Try your own values" }),
      el("p", { text: "Move a slider to see how the comparison changes. Your values stay on this page." }),
      picker, body,
    ]);
  }

  /* ---------- exercise: walk through the steps, then rebuild the order ---------- */
  function walkthrough(steps) {
    var current = 0, id = "explore-" + ++uid;
    var title = el("strong"), detail = el("p"), count = el("span", { "class": "explore-count" });
    var panel = el("div", { "class": "explore-step", role: "status" }, [count, title, detail]);
    var dots = el("div", { "class": "explore-dots", "aria-hidden": "true" }, steps.map(function () { return el("i"); }));
    var back = button("Back", function () { go(current - 1); });
    var next = button("Next step", function () { go(current === steps.length - 1 ? 0 : current + 1); }, "btn btn-sm");
    function go(index) {
      if (index < 0) return;
      current = index;
      count.textContent = "Step " + (current + 1) + " of " + steps.length;
      title.textContent = steps[current].label;
      detail.textContent = steps[current].detail;
      back.setAttribute("aria-disabled", String(current === 0));
      next.textContent = current === steps.length - 1 ? "Start again" : "Next step";
      [].slice.call(dots.children).forEach(function (dot, i) { dot.classList.toggle("is-on", i <= current); });
    }
    go(0);
    return el("div", { "class": "explore-block explore-walk", role: "group", "aria-labelledby": id }, [
      el("p", { "class": "explore-title", id: id, text: "Walk through it" }), panel, dots, el("div", { "class": "row" }, [back, next]),
    ]);
  }

  // A fixed shuffle: the same page always asks the same question.
  function shuffled(steps) {
    var order = steps.map(function (step, index) {
      var hash = 7;
      for (var i = 0; i < step.label.length; i++) hash = (hash * 31 + step.label.charCodeAt(i)) >>> 0;
      return { index: index, hash: hash };
    }).sort(function (a, b) { return a.hash - b.hash || b.index - a.index; }).map(function (item) { return item.index; });
    if (order.every(function (value, index) { return value === index; })) order.push(order.shift());
    return order;
  }

  // The answer sits right above the question, so it is covered while you work.
  function ordering(steps, host) {
    var answer = [host.previousElementSibling].concat(all(".explore-walk", host)).filter(function (node) { return node && node.matches("figure, .explore-walk"); });
    function cover(on) {
      answer.forEach(function (node) { node.classList.toggle("is-covered", on); node.inert = on; });
    }
    var placed = 0, id = "explore-" + ++uid;
    var status = el("p", { "class": "explore-status", role: "status" });
    var options = shuffled(steps).map(function (index) {
      var number = el("span", { "class": "explore-number", "aria-hidden": "true", text: "?" });
      var node = el("button", { type: "button", "class": "explore-option", on: { click: function () {
        if (node.getAttribute("aria-disabled") === "true") return;
        options.forEach(function (option) { option.classList.remove("is-wrong"); });
        if (index !== placed) {
          node.classList.add("is-wrong");
          status.textContent = placed === 0 ? "Not the first step. Try another." : "Not yet. What comes straight after “" + steps[placed - 1].label + "”?";
          return;
        }
        placed++;
        number.textContent = String(placed);
        node.classList.add("is-right");
        node.setAttribute("aria-disabled", "true");
        node.setAttribute("aria-label", "Step " + placed + ": " + steps[index].label);
        if (placed === steps.length) cover(false);
        status.textContent = placed === steps.length ? "That is the full sequence. Well done." : "Step " + placed + " is right. What comes next?";
      } } }, [number, el("span", { text: steps[index].label })]);
      return node;
    });
    var reset = button("Start over", function () {
      placed = 0;
      cover(true);
      options.forEach(function (node) {
        node.classList.remove("is-right", "is-wrong");
        node.removeAttribute("aria-disabled");
        node.removeAttribute("aria-label");
        node.firstChild.textContent = "?";
      });
      status.textContent = "Pick the first step.";
    });
    var board = el("div", {}, [el("div", { "class": "explore-options" }, options), status, reset]);
    board.hidden = true;
    var intro = el("p", { text: "Can you rebuild the sequence from memory? The answer is covered while you try." });
    var start = button("Test yourself", function () {
      cover(true);
      intro.hidden = start.hidden = true;
      board.hidden = false;
      status.textContent = "Pick the first step.";
      options[0].focus();
    }, "btn btn-sm");
    return el("div", { "class": "explore-block", role: "group", "aria-labelledby": id }, [
      el("p", { "class": "explore-title", id: id, text: "Put the steps in order" }), intro, start, board,
    ]);
  }

  all("[data-explore]").forEach(function (host) {
    var data = JSON.parse(host.dataset.explore);
    var add = function (block) { if (block) host.appendChild(block); };
    if (data.kind === "steps") {
      if (data.steps[0].detail) add(walkthrough(data.steps));
      add(ordering(data.steps, host));
    } else {
      if (data.recall) add(recall(data));
      add(whatIf(data));
    }
    host.hidden = false;
  });

  /* ---------- code samples ---------- */
  var names = { js: "JavaScript", javascript: "JavaScript", ts: "TypeScript", typescript: "TypeScript", py: "Python", python: "Python", sh: "Shell", bash: "Shell", shell: "Shell", yaml: "YAML", yml: "YAML", json: "JSON", sql: "SQL", java: "Java", go: "Go", hcl: "HCL", nginx: "NGINX", dockerfile: "Dockerfile", rego: "Rego", powershell: "PowerShell", http: "HTTP", promql: "PromQL", graphql: "GraphQL", toml: "TOML", ini: "INI", xml: "XML", html: "HTML", css: "CSS", lua: "Lua", vcl: "VCL", markdown: "Markdown", mdx: "MDX", rust: "Rust", c: "C", cpp: "C++", csharp: "C#", kotlin: "Kotlin", text: "Text", txt: "Text" };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    all(".prose pre").forEach(function (pre) {
      var code = pre.querySelector("code");
      if (!code) return;
      var match = /language-([\w+#-]+)/.exec(code.className);
      var language = match ? names[match[1].toLowerCase()] || match[1] : "Example";
      var timer, status = el("span", { "class": "sr-only", role: "status" });
      var copy = button("Copy", async function () {
        clearTimeout(timer);
        try {
          await navigator.clipboard.writeText(code.textContent.replace(/\n$/, ""));
          copy.textContent = "Copied";
          status.textContent = "Code copied to the clipboard.";
        } catch (error) {
          copy.textContent = "Select and copy";
          status.textContent = "Automatic copying is unavailable. The code is selected.";
          getSelection().selectAllChildren(code);
        }
        timer = setTimeout(function () { copy.textContent = "Copy"; }, 2000);
      }, "code-copy");
      copy.setAttribute("aria-label", "Copy " + language + " code");
      var box = el("div", { "class": "code-block" });
      pre.parentNode.insertBefore(box, pre);
      box.appendChild(el("div", { "class": "code-head" }, [el("span", { text: language }), status, copy]));
      box.appendChild(pre);
      pre.tabIndex = 0;
    });
  }

  /* ---------- sortable tables ---------- */
  function cellNumber(text) {
    var clean = text.trim().replace(/[,$£€%~≈]/g, "");
    return /^[-−]?\d+(\.\d+)?$/.test(clean) ? Number(clean.replace("−", "-")) : null;
  }
  all(".prose .table-wrap table").forEach(function (table) {
    var tbody = table.tBodies[0], original = [].slice.call(tbody.rows);
    if (original.length < 4 || original.some(function (row) { return /^(total|sum)\b/i.test(row.cells[0].textContent.trim()); })) return;
    var heads = [].slice.call(table.tHead.rows[0].cells);
    heads.forEach(function (head, column) {
      var label = head.textContent.trim();
      if (!label) return;
      var control = el("button", { type: "button", "class": "sort-button", text: label });
      head.textContent = "";
      head.setAttribute("scope", "col");
      head.appendChild(control);
      control.addEventListener("click", function () {
        var state = head.getAttribute("aria-sort"), next = state === "ascending" ? "descending" : state === "descending" ? "" : "ascending";
        heads.forEach(function (other) { other.removeAttribute("aria-sort"); });
        var rows = original.slice();
        if (next) {
          head.setAttribute("aria-sort", next);
          var texts = rows.map(function (row) { return row.cells[column] ? row.cells[column].textContent.trim() : ""; });
          var numbers = texts.map(cellNumber), numeric = numbers.every(function (n) { return n !== null; });
          rows = rows.map(function (row, i) { return { row: row, key: numeric ? numbers[i] : texts[i] }; }).sort(function (a, b) {
            var order = numeric ? a.key - b.key : a.key.localeCompare(b.key, "en", { numeric: true });
            return next === "ascending" ? order : -order;
          }).map(function (item) { return item.row; });
        }
        rows.forEach(function (row) { tbody.appendChild(row); });
      });
    });
  });

  /* ---------- larger view for diagrams ---------- */
  if (window.HTMLDialogElement) {
    var viewer, stage;
    var openViewer = function (source) {
      if (!viewer) {
        stage = el("div", { "class": "viewer-stage", tabindex: "0", role: "group", "aria-label": "Diagram, scrollable" });
        viewer = el("dialog", { "class": "viewer", "aria-label": "Larger view" }, [
          button("Close", function () { viewer.close(); }, "btn btn-sm viewer-close"), stage,
        ]);
        viewer.addEventListener("click", function (event) { if (event.target === viewer) viewer.close(); });
        document.body.appendChild(viewer);
      }
      var copy = el("img", { src: source.currentSrc || source.src, alt: source.alt });
      stage.replaceChildren(copy);
      viewer.showModal();
    };
    all(".article-hero > img, .article-copy figure > img").forEach(function (image) {
      var frame = image.parentNode;
      frame.classList.add("has-viewer");
      frame.appendChild(button("View larger", function () { openViewer(image); }, "viewer-open"));
    });
  }

  /* ---------- contents list follows the reader ---------- */
  var links = all(".toc a[href^='#']"), sections = links.map(function (link) { return document.getElementById(decodeURIComponent(link.hash.slice(1))); });
  var copyBox = document.querySelector(".article .article-copy"), aside = document.querySelector(".reader-aside"), active = -1;
  function follow() {
    if (!links.length) return;
    var index = -1;
    sections.forEach(function (section, i) { if (section && section.getBoundingClientRect().top < window.innerHeight * 0.3) index = i; });
    if (index === active) return;
    if (links[active]) links[active].removeAttribute("aria-current");
    active = index;
    if (!links[active]) return;
    links[active].setAttribute("aria-current", "location");
    if (aside && aside.scrollHeight > aside.clientHeight + 4 && getComputedStyle(aside).position === "sticky") {
      var link = links[active].getBoundingClientRect(), box = aside.getBoundingClientRect();
      if (link.top < box.top || link.bottom > box.bottom) aside.scrollTop += link.top - box.top - box.height / 3;
    }
  }

  /* ---------- reading history, kept in this browser only ---------- */
  var KEY = "acs-reading", LIMIT = 200, FINISHED = 0.92;
  function history_() {
    try {
      var value = JSON.parse(localStorage.getItem(KEY) || "{}");
      return value && typeof value === "object" && !Array.isArray(value) ? value : {};
    } catch (error) { return {}; }
  }
  function save(entries) {
    var keep = Object.keys(entries).sort(function (a, b) { return entries[b].at - entries[a].at; }).slice(0, LIMIT);
    var next = {};
    keep.forEach(function (path) { next[path] = entries[path]; });
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch (error) {}
  }
  var isArticle = /^\/(insights|notes|deep-dives|case-studies|services)\/.+/.test(location.pathname) && copyBox;
  var heading = document.querySelector(".article h1"), paused = false, saveTimer, furthest = 0, latest = 0;
  function progress() {
    var box = copyBox.getBoundingClientRect();
    return box.height <= window.innerHeight ? 1 : Math.min(1, Math.max(0, -box.top / (box.height - window.innerHeight)));
  }
  function record() {
    saveTimer = null;
    if (paused || latest < 0.04) return;
    var entries = history_(), before = entries[location.pathname] || {};
    entries[location.pathname] = { title: heading.textContent.trim(), at: Date.now(), spot: latest, done: Boolean(before.done || furthest >= FINISHED) };
    save(entries);
  }
  if (isArticle && heading) {
    var earlier = history_()[location.pathname];
    if (earlier && !earlier.done && earlier.spot > 0.08 && !location.hash && window.scrollY < 80) {
      var prompt = el("div", { "class": "resume", role: "region", "aria-label": "Resume reading" }, [
        el("span", { text: "You were " + Math.round(earlier.spot * 100) + "% through." }),
        button("Pick up there", function () {
          var box = copyBox.getBoundingClientRect();
          prompt.remove();
          window.scrollTo(0, window.scrollY + box.top + earlier.spot * (box.height - window.innerHeight));
          heading.closest("main").focus({ preventScroll: true });
        }, "btn btn-sm"),
        button("Dismiss", function () { prompt.remove(); }),
      ]);
      document.querySelector(".article-head").appendChild(prompt);
    }
  }

  function markRead() {
    var entries = history_();
    all(".read-tag").forEach(function (tag) { tag.remove(); });
    all("[data-card] .card-destination, .note-row, .field-path-step, .series-index a").forEach(function (link) {
      var entry = entries[link.pathname];
      if (!entry || !entry.done) return;
      var target = link.querySelector("h2, strong") || link;
      target.appendChild(el("span", { "class": "read-tag", text: "Read" }));
    });
    all("[data-continue]").forEach(function (box) {
      var prefix = box.dataset.continue;
      var open = Object.keys(entries).filter(function (path) {
        return !entries[path].done && /^\/[a-z0-9/-]+\/$/.test(path) && path.indexOf(prefix) === 0;
      }).sort(function (a, b) { return entries[b].at - entries[a].at; })[0];
      box.hidden = !open;
      if (!open) return;
      box.replaceChildren(
        el("span", { "class": "continue-label", text: "Continue reading" }),
        el("a", { href: open, text: entries[open].title }),
        el("span", { "class": "continue-meter", role: "img", "aria-label": Math.round(entries[open].spot * 100) + "% read" }, [el("i", { style: "width:" + entries[open].spot * 100 + "%" })])
      );
    });
  }
  markRead();
  window.addEventListener("pageshow", function (event) { if (event.persisted) markRead(); });

  var clear = document.getElementById("clearHistory");
  if (clear) clear.addEventListener("click", function () {
    try { localStorage.removeItem(KEY); } catch (error) {}
    paused = true;
    clearTimeout(saveTimer);
    var resume = document.querySelector(".resume");
    if (resume) resume.remove();
    clear.textContent = "Reading history cleared";
  });

  var queued = false;
  function onScroll() {
    queued = false;
    follow();
    if (!isArticle || !heading) return;
    latest = progress();
    furthest = Math.max(furthest, latest);
    if (!saveTimer && !paused) saveTimer = setTimeout(record, 800);
  }
  if (links.length || isArticle) {
    window.addEventListener("scroll", function () {
      if (queued) return;
      queued = true;
      requestAnimationFrame(onScroll);
    }, { passive: true });
    window.addEventListener("pagehide", function () { if (saveTimer) { clearTimeout(saveTimer); record(); } });
    follow();
  }

  /* ---------- arrive at the enquiry form with the subject chosen ---------- */
  var area = new URLSearchParams(location.search).get("area"), interest = document.querySelector("#contact select[name='interest']");
  if (area && interest) {
    var choice = [].slice.call(interest.options).find(function (option) { return option.dataset.area === area; });
    if (choice) interest.value = choice.value;
  }
})();
