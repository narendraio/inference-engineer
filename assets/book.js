/* ==========================================================================
   The Inference Engineer — shared book runtime
   Navigation, theme, progress, quizzes, code highlighting, and a tiny
   canvas animation framework used by every chapter.
   ========================================================================== */
(function () {
  "use strict";

  const PARTS = [
    { name: "Part I · Foundations", chapters: [1, 2, 3] },
    { name: "Part II · The Physics of Inference", chapters: [4, 5, 6] },
    { name: "Part III · Engine Techniques", chapters: [7, 8, 9, 10, 11] },
    { name: "Part IV · Scale & Production", chapters: [12, 13, 14, 15, 16] },
  ];

  const CHAPTERS = [
    { n: 1, slug: "01-what-is-inference", title: "What Is Inference?", blurb: "Training vs. serving, the life of a request, and what an inference engineer actually does." },
    { n: 2, slug: "02-transformer-for-inference", title: "The Transformer, From the Serving Seat", blurb: "Embeddings, attention, MLPs and the autoregressive loop — only what matters for speed." },
    { n: 3, slug: "03-tokens-and-sampling", title: "Tokens, Logits & Sampling", blurb: "Tokenizers, softmax, temperature, top-k, top-p and constrained decoding." },
    { n: 4, slug: "04-prefill-and-decode", title: "Prefill vs. Decode", blurb: "The two phases of generation, arithmetic intensity and the roofline model." },
    { n: 5, slug: "05-kv-cache", title: "The KV Cache", blurb: "Why we cache keys and values, how big it gets, and why it rules your batch size." },
    { n: 6, slug: "06-gpus", title: "GPUs for Inference Engineers", blurb: "SMs, tensor cores, HBM vs SRAM, kernels, fusion and choosing hardware." },
    { n: 7, slug: "07-batching", title: "Batching: Static to Continuous", blurb: "How serving engines keep the GPU busy — iteration-level scheduling and chunked prefill." },
    { n: 8, slug: "08-paged-attention", title: "PagedAttention & Memory", blurb: "Virtual memory for the KV cache, block tables, and prefix caching." },
    { n: 9, slug: "09-quantization", title: "Quantization", blurb: "FP8, INT8, INT4 — trading bits for speed without losing your model's mind." },
    { n: 10, slug: "10-fast-attention", title: "Making Attention Fast", blurb: "FlashAttention, online softmax, MQA/GQA/MLA and sliding windows." },
    { n: 11, slug: "11-speculative-decoding", title: "Speculative Decoding", blurb: "Guess several tokens cheaply, verify them in one pass — for free." },
    { n: 12, slug: "12-parallelism", title: "Parallelism & Mixture of Experts", blurb: "Tensor, pipeline, data and expert parallelism; fitting giants across GPUs." },
    { n: 13, soon: true, slug: "13-metrics", title: "Measuring Performance", blurb: "TTFT, TPOT, throughput, goodput, percentiles and honest benchmarking." },
    { n: 14, soon: true, slug: "14-serving-systems", title: "Serving Systems & Architecture", blurb: "Inside vLLM-style engines, routers, prefix-aware load balancing, disaggregation." },
    { n: 15, soon: true, slug: "15-cost-and-capacity", title: "Cost & Capacity Planning", blurb: "$/million tokens, Little's law, and sizing a fleet for real traffic." },
    { n: 16, soon: true, slug: "16-production", title: "Production Playbook & Capstone", blurb: "Observability, autoscaling, reliability — and designing a real system end-to-end." },
  ];

  const body = document.body;
  const ROOT = body.dataset.root || "./";
  const CURRENT = parseInt(body.dataset.chapter || "0", 10);
  const href = (c) => (c.soon ? "#" : ROOT + "chapters/" + c.slug + ".html");

  /* ---------- storage (always guarded) ---------- */
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  };
  const visited = new Set((store.get("ieb-visited") || "").split(",").filter(Boolean).map(Number));
  if (CURRENT) { visited.add(CURRENT); store.set("ieb-visited", [...visited].join(",")); }

  /* ---------- theme ---------- */
  const mq = window.matchMedia("(prefers-color-scheme: dark)");
  const savedTheme = store.get("ieb-theme");
  if (savedTheme === "light" || savedTheme === "dark") document.documentElement.dataset.theme = savedTheme;
  function isDark() {
    const t = document.documentElement.dataset.theme;
    return t ? t === "dark" : mq.matches;
  }
  function themeChanged() { colorCache = null; window.dispatchEvent(new Event("bookthemechange")); }
  mq.addEventListener && mq.addEventListener("change", themeChanged);

  const ICON_SUN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';
  const ICON_MOON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  const ICON_MENU = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>';

  const ICON_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>';
  const ICON_MAG = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/></svg>';
  const ICON_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18l6-6-6-6"/></svg>';

  /* ==========================================================================
     The book reader. The article is laid out with CSS multi-column into
     fixed-size pages; two columns are shown at a time as an open spread, and
     page turns are animated with a 3D leaf built from clones of the pages.
     ========================================================================== */
  const PW = 800, PH = 1080, MT = 96, MB = 92, MI = 64, MO = 56;        // page size & margins (design px)
  const COLW = PW - MI - MO, TEXTH = PH - MT - MB, GAP = 2 * MI, STEP = COLW + GAP;
  const IS_COVER = body.classList.contains("cover");
  const CUR = CHAPTERS.find((c) => c.n === CURRENT);
  const R = { k: 0, cols: 2, scale: 1, busy: false, open: !IS_COVER };
  const E = {};
  const mk = (tag, cls, html) => { const n = document.createElement(tag); if (cls) n.className = cls; if (html) n.innerHTML = html; return n; };
  const roman = (n) => { let s = ""; [[10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]].forEach(([v, r]) => { while (n >= v) { s += r; n -= v; } }); return s; };
  const fitScale = () => Math.min((innerWidth - 48) / (2 * PW + 90), (innerHeight - 84) / (PH + 60));

  function buildChrome() {
    // table-of-contents drawer
    const side = mk("nav", "sidebar");
    side.setAttribute("aria-label", "Chapters");
    let html = '<a class="toc cover-link" href="' + ROOT + 'index.html"><span class="n">❦</span><span>Cover &amp; front matter</span></a>';
    PARTS.forEach((p) => {
      html += '<div class="part">' + p.name + "</div>";
      p.chapters.forEach((n) => {
        const c = CHAPTERS[n - 1];
        html += '<a class="toc' + (n === CURRENT ? " active" : "") + (c.soon ? " soon" : "") + '" href="' + href(c) + '"><span class="n">' + n + "</span><span>" + c.title +
          (c.soon ? ' <em class="soon-tag">forthcoming</em>' : "") + "</span>" + (visited.has(n) && n !== CURRENT ? '<span class="done">✓</span>' : "") + "</a>";
      });
    });
    side.innerHTML = html;
    const scrim = mk("div", "scrim");

    // floating toolbar under the book
    const bar = mk("div", "toolbar",
      '<button class="tb menu" aria-label="Table of contents" title="Contents">' + ICON_MENU + '</button><span class="sep"></span>' +
      '<button class="tb prev" aria-label="Previous page" title="Previous page (←)">' + ICON_L + '</button><span class="where"></span>' +
      '<button class="tb next" aria-label="Next page" title="Next page (→)">' + ICON_R + '</button><span class="sep"></span>' +
      '<button class="tb theme" aria-label="Toggle dark mode" title="Day / night"></button>');
    body.append(side, scrim, bar);
    E.bar = bar; E.where = bar.querySelector(".where");

    const themeBtn = bar.querySelector(".theme");
    const paintIcon = () => (themeBtn.innerHTML = isDark() ? ICON_SUN : ICON_MOON);
    paintIcon();
    themeBtn.addEventListener("click", () => {
      const next = isDark() ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      store.set("ieb-theme", next);
      paintIcon();
      themeChanged();
    });
    mq.addEventListener && mq.addEventListener("change", paintIcon);
    bar.querySelector(".menu").addEventListener("click", () => body.classList.toggle("nav-open"));
    scrim.addEventListener("click", () => body.classList.remove("nav-open"));
    bar.querySelector(".prev").addEventListener("click", () => go(-1));
    bar.querySelector(".next").addEventListener("click", () => go(1));

    if (fitScale() < 0.5) { body.classList.add("scroll-mode"); E.where.textContent = CUR ? "Chapter " + CUR.n : "The Inference Engineer"; watchMode(); return; }
    buildBook();
    watchMode();
  }

  // switching between book mode and the small-screen scroll mode needs a fresh layout
  function watchMode() {
    let t = 0;
    addEventListener("resize", () => {
      clearTimeout(t);
      t = setTimeout(() => { if ((fitScale() < 0.5) !== body.classList.contains("scroll-mode")) location.reload(); }, 250);
    });
  }

  function insertPartPage(article) {
    if (!CUR) return;
    const part = PARTS.find((p) => p.chapters.includes(CUR.n));
    const [label, name] = part.name.split(" · ");
    const sec = mk("section", "part-page",
      '<div class="pp-label">' + label + '</div><div class="pp-name">' + name + '</div><div class="pp-orn">❦</div><ol class="pp-list">' +
      part.chapters.map((n) => '<li' + (n === CUR.n ? ' class="here"' : "") + "><span>" + n + "</span>" + CHAPTERS[n - 1].title + "</li>").join("") + "</ol>");
    article.prepend(sec);
  }

  function buildBook() {
    body.classList.add("book-mode");
    const main = document.querySelector("main.main");
    const article = main.querySelector("article.content");
    insertPartPage(article);
    main.querySelectorAll(":scope > footer").forEach((f) => f.remove());
    main.classList.add("desk");

    const stage = mk("div", "desk-stage"), scaler = mk("div", "scaler"), book = mk("div", "book" + (IS_COVER ? " closed" : "")), inner = mk("div", "book-body");
    inner.innerHTML =
      '<div class="case l"></div><div class="case r"></div><div class="stack l"></div><div class="stack r"></div><div class="ribbon"></div>' +
      '<div class="page verso"><div class="rh"></div><div class="folio"></div></div>' +
      '<div class="page recto"><div class="rh"></div><div class="folio"></div></div>' +
      '<div class="tw"></div><div class="gutter"></div>' +
      '<button class="corner prev" aria-label="Previous page"></button><button class="corner next" aria-label="Next page"></button>';
    const tw = inner.querySelector(".tw");
    tw.append(article);
    if (IS_COVER) {
      inner.insertAdjacentHTML("beforeend",
        '<div class="cover-board" role="button" tabindex="0" aria-label="Open the book"><div class="cv-front">' +
        '<div class="cv-top gold">An Illustrated Guide</div>' +
        '<div><div class="cv-title gold">The<i>Inference</i>Engineer</div><div class="cv-orn gold">❦</div><div class="cv-sub gold">How large language models run in production</div></div>' +
        '<div class="cv-bot gold">Sixteen Chapters · Four Parts</div><div class="cv-hint">Click to open</div></div>' +
        '<div class="cv-back"><div class="endpaper-fill"></div></div></div>');
    }
    book.append(inner); scaler.append(book); stage.append(scaler); main.append(stage);
    Object.assign(E, { main, article, stage, scaler, book, inner, tw,
      verso: inner.querySelector(".page.verso"), recto: inner.querySelector(".page.recto"),
      stackL: inner.querySelector(".stack.l"), stackR: inner.querySelector(".stack.r"), cover: inner.querySelector(".cover-board") });

    // the window must only ever move when we turn a page (e.g. focusing a slider on another page)
    tw.addEventListener("scroll", () => { if (tw.scrollLeft) tw.scrollLeft = 0; });

    inner.querySelector(".corner.prev").addEventListener("click", () => go(-1));
    inner.querySelector(".corner.next").addEventListener("click", () => go(1));
    E.verso.addEventListener("click", () => go(-1));
    E.recto.addEventListener("click", () => go(1));
    if (E.cover) {
      E.cover.addEventListener("click", () => { if (!R.open) openCover(); });
      E.cover.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && !R.open) { e.preventDefault(); openCover(); } });
    }

    document.addEventListener("keydown", (e) => {
      const tag = e.target.tagName;
      if (e.key === "Escape") body.classList.remove("nav-open");
      if (/INPUT|SELECT|TEXTAREA/.test(tag) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && tag !== "BUTTON")) { e.preventDefault(); go(1); }
      else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(-1); }
      else if (e.key === "Home") { e.preventDefault(); jump(0); }
      else if (e.key === "End") { e.preventDefault(); jump(spreads() - 1); }
    });
    let wheelAcc = 0, wheelT = 0;
    stage.addEventListener("wheel", (e) => {
      if (e.target.closest("pre, .table-wrap, input, select")) return;
      e.preventDefault();
      wheelAcc += Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      clearTimeout(wheelT); wheelT = setTimeout(() => (wheelAcc = 0), 220);
      if (Math.abs(wheelAcc) > 90 && !R.busy) { go(wheelAcc > 0 ? 1 : -1); wheelAcc = 0; }
    }, { passive: false });
    let tx = 0, ty = 0;
    stage.addEventListener("touchstart", (e) => { tx = e.touches[0].clientX; ty = e.touches[0].clientY; }, { passive: true });
    stage.addEventListener("touchend", (e) => {
      if (e.target.closest("canvas, input, select, pre")) return;
      const dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    }, { passive: true });

    fit();
    addEventListener("resize", fit);
    paint();
    article.addEventListener("click", () => setTimeout(recount, 80));
    initMagnifier();
    const ready = () => {
      recount();
      const h = location.hash;
      if (h === "#end") { if (IS_COVER) openCover(true); jump(spreads() - 1); }
      else if (IS_COVER && h && h !== "#") {
        const target = document.getElementById(h.slice(1) === "contents" ? "toc-start" : h.slice(1));
        openCover(true);
        if (target) jump(Math.floor(colOf(target) / 2));
      }
      setTimeout(recount, 500);
    };
    (document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve()).then(ready);
  }

  function fit() {
    const s = Math.max(0.3, fitScale());
    R.scale = s;
    E.scaler.style.width = 2 * PW * s + "px";
    E.scaler.style.height = PH * s + "px";
    E.book.style.transform = "scale(" + s + ")";
  }
  const spreads = () => Math.max(1, Math.ceil(R.cols / 2));
  function colOf(node) {
    const r = node.getBoundingClientRect(), w = E.tw.getBoundingClientRect();
    return Math.max(0, Math.floor(((r.left - w.left) / R.scale + R.k * 2 * STEP + 2) / STEP));
  }
  function recount() {
    if (!E.tw) return;
    const last = E.article.lastElementChild;
    R.cols = Math.max(2, last ? colOf(last) + 1 : 2);
    R.k = Math.min(R.k, spreads() - 1);
    paint();
  }
  function folioFor(col) {
    if (col < 0 || col >= R.cols) return "";
    if (IS_COVER) return col <= 1 ? "" : roman(col);
    return col === 0 ? "" : String(col + 1);
  }
  function dress(pg, col, side) {
    const blank = col < 0 || col >= R.cols;
    const quiet = blank || (IS_COVER ? col <= 2 : col <= 1);
    pg.classList.toggle("endpaper", IS_COVER && col === 0);
    pg.classList.toggle("blank", blank);
    pg.querySelector(".rh").textContent = quiet ? "" : side === "verso" ? "The Inference Engineer" : CUR ? CUR.title : "Front Matter";
    pg.querySelector(".folio").textContent = folioFor(col);
  }
  function paint() {
    if (!E.tw) return;
    markLens();
    const lc = 2 * R.k, rc = lc + 1;
    E.tw.scrollLeft = 0;
    E.article.style.transform = "translateX(" + -R.k * 2 * STEP + "px)";
    dress(E.verso, lc, "verso");
    dress(E.recto, rc, "recto");
    const p = spreads() > 1 ? R.k / (spreads() - 1) : 0;
    E.stackL.style.width = 3 + 18 * p + "px";
    E.stackR.style.width = 3 + 18 * (1 - p) + "px";
    if (IS_COVER && !R.open) E.where.textContent = "Open the book →";
    else {
      const a = folioFor(lc), b = folioFor(rc);
      const label = a && b ? a + "–" + b : a || b;
      E.where.textContent = (label ? "Page " + label : CUR ? "Chapter " + CUR.n : "Title page") + "  ·  " + (R.k + 1) + " / " + spreads();
    }
  }

  function face(col, side) {
    const f = mk("div", "page face " + side, '<div class="rh"></div><div class="folio"></div><div class="fw"></div><div class="shade"></div>');
    dress(f, col, side);
    f.dataset.col = col;
    return f;
  }
  // put a static copy of one page into a face (must already be in the document)
  function fill(f) {
    const col = +f.dataset.col;
    if (col < 0 || col >= R.cols) return;
    const fw = f.querySelector(".fw");
    const copy = E.article.cloneNode(true);
    fw.append(copy);
    copy.style.transform = "translateX(" + -col * STEP + "px)";
    const src = E.article.querySelectorAll("canvas"), dst = copy.querySelectorAll("canvas");
    dst.forEach((d, i) => { try { d.getContext("2d").drawImage(src[i], 0, 0); } catch (e) {} });
  }

  function jump(k) {
    k = Math.max(0, Math.min(spreads() - 1, k));
    if (k === R.k) return;
    R.k = k; paint();
  }
  function go(dir) {
    if (!E.tw) { return; }
    if (R.busy) return;
    if (IS_COVER && !R.open) { if (dir > 0) openCover(); return; }
    if (dir > 0 && R.k >= spreads() - 1) return leave(1);
    if (dir < 0 && R.k === 0) return IS_COVER ? closeCover() : leave(-1);
    flip(dir);
  }
  function leave(dir) {
    if (dir > 0) {
      const nx = IS_COVER ? CHAPTERS[0] : CHAPTERS[CURRENT];
      location.href = nx && !nx.soon ? href(nx) : ROOT + "index.html#contents";
    } else {
      const pv = CHAPTERS[CURRENT - 2];
      location.href = pv ? href(pv) + "#end" : ROOT + "index.html#end";
    }
  }

  /* ---------- magnifying glass ----------
     A round lens that follows the mouse. It holds a live copy of the open
     book drawn at a higher scale, so text stays sharp; canvases are copied
     into it every frame so animations keep moving inside the lens.        */
  const LENS = { on: false, z: 2.2, el: null, inner: null, copy: null, btn: null, dirty: true, mx: -1e4, my: -1e4, raf: 0, src: [], dst: [] };
  function initMagnifier() {
    const btn = mk("button", "tb mag", ICON_MAG);
    btn.setAttribute("aria-label", "Magnifying glass");
    btn.title = "Magnifying glass (M) · zoom with + / −";
    E.bar.insertBefore(btn, E.bar.querySelector(".theme"));
    const lens = mk("div", "lens", '<div class="lens-inner"></div><div class="lens-zoom"></div>');
    body.append(lens);
    Object.assign(LENS, { el: lens, inner: lens.querySelector(".lens-inner"), btn });
    btn.addEventListener("click", () => toggleMag());
    document.addEventListener("keydown", (e) => {
      if (/INPUT|SELECT|TEXTAREA/.test(e.target.tagName) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "m" || e.key === "M") toggleMag();
      else if (LENS.on && (e.key === "+" || e.key === "=")) zoomBy(0.4);
      else if (LENS.on && (e.key === "-" || e.key === "_")) zoomBy(-0.4);
      else if (LENS.on && e.key === "Escape") toggleMag(false);
    });
    addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      LENS.mx = e.clientX; LENS.my = e.clientY;
      if (LENS.on && !LENS.raf) LENS.raf = requestAnimationFrame(drawLens);
    }, { passive: true });
    document.addEventListener("pointerleave", () => { LENS.mx = LENS.my = -1e4; if (LENS.el) LENS.el.classList.remove("show"); });
    E.article.addEventListener("input", markLens);
    E.article.addEventListener("change", markLens);
    E.article.addEventListener("click", () => setTimeout(markLens, 60));
    addEventListener("bookthemechange", markLens);
    zoomBy(0);
  }
  function markLens() {
    LENS.dirty = true;
    if (LENS.on && LENS.el && !LENS.raf) LENS.raf = requestAnimationFrame(drawLens);
  }
  function toggleMag(v) {
    LENS.on = v == null ? !LENS.on : v;
    body.classList.toggle("magnify", LENS.on);
    LENS.btn.classList.toggle("on", LENS.on);
    if (LENS.on) markLens(); else LENS.el.classList.remove("show");
  }
  function zoomBy(d) {
    LENS.z = Math.round(clamp(LENS.z + d, 1.4, 4) * 10) / 10;
    LENS.el.querySelector(".lens-zoom").textContent = LENS.z.toFixed(1) + "×";
    if (LENS.on && !LENS.raf) LENS.raf = requestAnimationFrame(drawLens);
  }
  function rebuildLens() {
    const copy = E.book.cloneNode(true);
    copy.querySelectorAll(".leaf, .face").forEach((n) => n.remove());
    copy.removeAttribute("id");
    LENS.inner.replaceChildren(copy);
    LENS.copy = copy;
    LENS.src = [...E.book.querySelectorAll("canvas")].filter((c) => !c.closest(".leaf, .face"));
    LENS.dst = [...copy.querySelectorAll("canvas")];
    LENS.dirty = false;
  }
  function drawLens() {
    LENS.raf = 0;
    if (!LENS.on) return;
    const r = E.book.getBoundingClientRect();
    const inside = LENS.mx > r.left - 10 && LENS.mx < r.right + 10 && LENS.my > r.top - 10 && LENS.my < r.bottom + 10 &&
      !R.busy && !body.classList.contains("nav-open");
    const overBar = LENS.my > innerHeight - 64;
    LENS.el.classList.toggle("show", inside && !overBar);
    if (!inside || overBar) return;
    if (LENS.dirty || !LENS.copy) rebuildLens();
    LENS.dst.forEach((d, i) => {
      const s = LENS.src[i];
      if (!s || !s.width) return;
      if (d.width !== s.width || d.height !== s.height) { d.width = s.width; d.height = s.height; d.style.height = s.style.height; }
      const c = d.getContext("2d");
      c.clearRect(0, 0, d.width, d.height);
      c.drawImage(s, 0, 0);
    });
    const L = LENS.el.offsetWidth, k = R.scale * LENS.z;
    const dx = (LENS.mx - r.left) / R.scale, dy = (LENS.my - r.top) / R.scale;
    LENS.el.style.transform = "translate(" + (LENS.mx - L / 2) + "px," + (LENS.my - L / 2) + "px)";
    LENS.copy.style.transform = "translate(" + (L / 2 - dx * k) + "px," + (L / 2 - dy * k) + "px) scale(" + k + ")";
    // keep running while visible so animated figures stay live in the lens
    LENS.raf = requestAnimationFrame(drawLens);
  }

  const EASE = "cubic-bezier(.45,.05,.3,1)";
  function flip(dir) {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { R.k += dir; paint(); return; }
    R.busy = true;
    const k = R.k, leaf = mk("div", "leaf");
    let front, back, hold;
    if (dir > 0) { front = face(2 * k + 1, "recto"); back = face(2 * k + 2, "verso"); hold = face(2 * k, "verso"); }
    else { front = face(2 * k - 1, "recto"); back = face(2 * k, "verso"); hold = face(2 * k + 1, "recto"); }
    back.classList.add("back");
    hold.classList.add("hold");
    leaf.append(front, back);
    E.inner.append(hold, leaf);
    fill(front); fill(back); fill(hold);
    R.k += dir; paint();
    const opts = { duration: 950, easing: EASE, fill: "forwards" };
    const a = leaf.animate([{ transform: "rotateY(" + (dir > 0 ? 0 : -180) + "deg)" }, { transform: "rotateY(" + (dir > 0 ? -180 : 0) + "deg)" }], opts);
    front.querySelector(".shade").animate([{ opacity: dir > 0 ? 0 : 0.55 }, { opacity: dir > 0 ? 0.55 : 0 }], opts);
    back.querySelector(".shade").animate([{ opacity: dir > 0 ? 0.55 : 0 }, { opacity: dir > 0 ? 0 : 0.55 }], opts);
    a.onfinish = () => { leaf.remove(); hold.remove(); R.busy = false; markLens(); };
  }
  function openCover(instant) {
    if (!E.cover) return;
    R.open = true;
    E.book.classList.remove("closed");
    paint();
    if (instant) { E.book.classList.add("no-anim"); E.cover.style.display = "none"; requestAnimationFrame(() => requestAnimationFrame(() => E.book.classList.remove("no-anim"))); return; }
    R.busy = true;
    const a = E.cover.animate([{ transform: "rotateY(0deg)" }, { transform: "rotateY(-180deg)" }], { duration: 1200, easing: EASE, fill: "forwards" });
    a.onfinish = () => { E.cover.style.display = "none"; a.cancel(); R.busy = false; markLens(); };
  }
  function closeCover() {
    R.busy = true;
    E.cover.style.display = "";
    E.book.classList.add("closed");
    const a = E.cover.animate([{ transform: "rotateY(-180deg)" }, { transform: "rotateY(0deg)" }], { duration: 1200, easing: EASE });
    a.onfinish = () => { R.open = false; R.busy = false; paint(); };
  }

  function buildChapterNav() {
    const nav = document.getElementById("chapter-nav");
    if (!nav || !CURRENT) return;
    const prev = CHAPTERS[CURRENT - 2], next = CHAPTERS[CURRENT];
    nav.className = "chapter-nav";
    nav.innerHTML =
      (prev ? '<a class="prev" href="' + href(prev) + '"><small>← Chapter ' + prev.n + "</small><span>" + prev.title + "</span></a>" : '<a class="prev" href="' + ROOT + 'index.html"><small>← Back to</small><span>Cover & contents</span></a>') +
      (next && !next.soon ? '<a class="next" href="' + href(next) + '"><small>Chapter ' + next.n + " →</small><span>" + next.title + "</span></a>" : '<a class="next" href="' + ROOT + 'index.html"><small>You finished the book →</small><span>Back to the cover</span></a>');
  }

  /* ---------- python highlighter ---------- */
  const KW = "def|return|import|from|for|in|if|else|elif|while|class|with|as|None|True|False|and|or|not|lambda|yield|break|continue|pass|try|except|finally|raise|async|await|is|global|assert";
  const TOKEN_RE = new RegExp(
    "(#[^\\n]*)|(\"\"\"[\\s\\S]*?\"\"\"|'''[\\s\\S]*?'''|[fbr]?\"(?:\\\\.|[^\"\\\\\\n])*\"|[fbr]?'(?:\\\\.|[^'\\\\\\n])*')|(\\b\\d[\\d_]*(?:\\.\\d+)?(?:e-?\\d+)?\\b)|(\\b(?:" + KW + ")\\b)|(\\b[A-Za-z_]\\w*(?=\\())",
    "g"
  );
  const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  function highlight(src) {
    let out = "", last = 0, m;
    TOKEN_RE.lastIndex = 0;
    while ((m = TOKEN_RE.exec(src))) {
      out += esc(src.slice(last, m.index));
      const cls = m[1] ? "c" : m[2] ? "s" : m[3] ? "n" : m[4] ? "k" : "f";
      out += '<span class="tk-' + cls + '">' + esc(m[0]) + "</span>";
      last = m.index + m[0].length;
    }
    return out + esc(src.slice(last));
  }
  function highlightAll() {
    document.querySelectorAll("pre code.py, pre code.language-python").forEach((el) => {
      el.innerHTML = highlight(el.textContent.replace(/^\n/, ""));
    });
  }

  /* ---------- quizzes ---------- */
  function initQuizzes() {
    document.querySelectorAll(".quiz").forEach((q) => {
      const answer = parseInt(q.dataset.answer, 10);
      const btns = q.querySelectorAll(".opts button");
      btns.forEach((b, i) =>
        b.addEventListener("click", () => {
          btns.forEach((x, j) => {
            x.disabled = true;
            if (j === answer) x.classList.add("right");
          });
          if (i !== answer) b.classList.add("wrong");
          q.classList.add("answered");
        })
      );
    });
  }

  /* ---------- reveal on scroll ---------- */
  function initReveal() {
    const els = document.querySelectorAll(".content > h2, .content > .figure, .content > .callout, .content > .two-col, .content > .table-wrap, .content > .takeaways, .reveal");
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight) return; // already on screen: don't hide it
      el.classList.add("reveal");
      io.observe(el);
    });
  }

  /* ---------- colours for canvas ---------- */
  let colorCache = null;
  function colors() {
    if (colorCache) return colorCache;
    const s = getComputedStyle(document.documentElement);
    const g = (n) => s.getPropertyValue(n).trim();
    colorCache = {
      bg: g("--bg"), bg2: g("--bg-2"), surface: g("--surface"), surface2: g("--surface-2"),
      ink: g("--ink"), ink2: g("--ink-2"), muted: g("--muted"), line: g("--line"), line2: g("--line-2"),
      accent: g("--accent"), accentSoft: g("--accent-soft"), teal: g("--teal"), tealSoft: g("--teal-soft"),
      amber: g("--amber"), amberSoft: g("--amber-soft"), indigo: g("--indigo"), indigoSoft: g("--indigo-soft"),
      rose: g("--rose"), green: g("--green"), red: g("--red"), code: g("--code-bg"),
      dark: isDark(),
    };
    colorCache.palette = [colorCache.accent, colorCache.teal, colorCache.indigo, colorCache.amber, colorCache.rose, colorCache.green];
    return colorCache;
  }

  /* ---------- canvas animation framework ----------
     Book.canvas(canvasEl, {
       height: px | (w) => px,
       animate: true|false,
       draw(ctx, w, h, t, dt, api),
       setup(api), onClick(x,y), onMove(x,y), onLeave()
     }) -> api { redraw, play, pause, toggle, reset, playing, t, state }
     Animations only tick while the canvas is visible on screen.          */
  function canvas(el, opts) {
    const ctx = el.getContext("2d");
    const api = { t: 0, playing: opts.animate !== false, state: {}, w: 0, h: 0, mouse: null };
    let visible = false, raf = 0, last = 0, dpr = 1;

    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = el.clientWidth || el.parentElement.clientWidth;
      const h = typeof opts.height === "function" ? opts.height(w) : opts.height || 320;
      el.style.height = h + "px";
      el.width = Math.round(w * dpr);
      el.height = Math.round(h * dpr);
      api.w = w; api.h = h;
      draw(0);
    }
    function draw(dt) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, api.w, api.h);
      opts.draw(ctx, api.w, api.h, api.t, dt, api);
    }
    function frame(now) {
      raf = 0;
      if (!visible || !api.playing) return;
      const dt = last ? Math.min((now - last) / 1000, 0.05) : 0;
      last = now;
      api.t += dt;
      draw(dt);
      raf = requestAnimationFrame(frame);
    }
    function kick() { if (!raf && visible && api.playing) { last = 0; raf = requestAnimationFrame(frame); } }

    api.redraw = () => draw(0);
    api.resize = () => resize();
    api.play = () => { api.playing = true; kick(); };
    api.pause = () => { api.playing = false; };
    api.toggle = () => (api.playing ? api.pause() : api.play());
    api.reset = () => { api.t = 0; if (opts.setup) opts.setup(api); draw(0); };

    if (opts.setup) opts.setup(api);
    const ro = new ResizeObserver(() => resize());
    ro.observe(el.parentElement);
    const io = new IntersectionObserver((es) => { visible = es[0].isIntersecting; if (visible) kick(); }, { rootMargin: "60px" });
    io.observe(el);
    window.addEventListener("bookthemechange", () => draw(0));

    // the book is drawn scaled, so convert screen pixels back to the canvas's own layout pixels
    const pos = (e) => { const r = el.getBoundingClientRect(), k = r.width ? el.clientWidth / r.width : 1; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; };
    if (opts.onClick) el.addEventListener("click", (e) => { opts.onClick(...pos(e), api); if (!api.playing) draw(0); });
    el.addEventListener("pointermove", (e) => { api.mouse = pos(e); if (opts.onMove) opts.onMove(...api.mouse, api); if (!api.playing) draw(0); });
    el.addEventListener("pointerleave", () => { api.mouse = null; if (opts.onLeave) opts.onLeave(api); if (!api.playing) draw(0); });
    resize();
    return api;
  }

  /* ---------- drawing helpers ---------- */
  function rr(ctx, x, y, w, h, r) {
    r = Math.max(0, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function box(ctx, x, y, w, h, r, fill, stroke, lw) {
    rr(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  function text(ctx, s, x, y, o) {
    o = o || {};
    ctx.font = (o.weight || 500) + " " + (o.size || 13) + "px " + (o.mono ? '"IBM Plex Mono", monospace' : o.serif ? '"EB Garamond", Georgia, serif' : "Inter, system-ui, sans-serif");
    ctx.fillStyle = o.color || colors().ink;
    ctx.textAlign = o.align || "left";
    ctx.textBaseline = o.base || "middle";
    ctx.globalAlpha = o.alpha == null ? 1 : o.alpha;
    ctx.fillText(s, x, y);
    ctx.globalAlpha = 1;
  }
  function line(ctx, x1, y1, x2, y2, color, lw, dash) {
    ctx.beginPath();
    ctx.setLineDash(dash || []);
    ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.strokeStyle = color; ctx.lineWidth = lw || 1; ctx.stroke();
    ctx.setLineDash([]);
  }
  function arrow(ctx, x1, y1, x2, y2, color, lw) {
    line(ctx, x1, y1, x2, y2, color, lw || 1.5);
    const a = Math.atan2(y2 - y1, x2 - x1), s = 7;
    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - s * Math.cos(a - 0.45), y2 - s * Math.sin(a - 0.45));
    ctx.lineTo(x2 - s * Math.cos(a + 0.45), y2 - s * Math.sin(a + 0.45));
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
  }
  function alpha(color, a) {
    // works for #rrggbb
    if (color[0] !== "#" || color.length < 7) return color;
    const n = parseInt(color.slice(1, 7), 16);
    return "rgba(" + (n >> 16) + "," + ((n >> 8) & 255) + "," + (n & 255) + "," + a + ")";
  }
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  function rng(seed) { // mulberry32 — deterministic randomness for reproducible demos
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function fmt(n, d) {
    if (!isFinite(n)) return "∞";
    d = d == null ? 1 : d;
    const a = Math.abs(n);
    if (a >= 1e12) return (n / 1e12).toFixed(d) + "T";
    if (a >= 1e9) return (n / 1e9).toFixed(d) + "B";
    if (a >= 1e6) return (n / 1e6).toFixed(d) + "M";
    if (a >= 1e4) return (n / 1e3).toFixed(d) + "k";
    return n.toFixed(a < 10 && d > 0 ? d : 0);
  }
  function bytes(b) {
    const u = ["B", "KB", "MB", "GB", "TB"]; let i = 0;
    while (Math.abs(b) >= 1000 && i < u.length - 1) { b /= 1000; i++; }
    return (b >= 100 ? b.toFixed(0) : b >= 10 ? b.toFixed(1) : b.toFixed(2)) + " " + u[i];
  }

  /* ---------- UI helpers ---------- */
  function seg(el, cb) {
    const btns = el.querySelectorAll("button");
    btns.forEach((b) => b.addEventListener("click", () => {
      btns.forEach((x) => x.classList.remove("on"));
      b.classList.add("on");
      cb(b.dataset.v, b);
    }));
    const on = el.querySelector("button.on") || btns[0];
    if (on) on.classList.add("on");
    return on ? on.dataset.v : null;
  }
  function slider(id, out, fmtFn, cb) {
    const el = document.getElementById(id), o = document.getElementById(out);
    const upd = () => { const v = parseFloat(el.value); if (o) o.textContent = fmtFn ? fmtFn(v) : v; cb && cb(v); };
    el.addEventListener("input", upd);
    upd();
    return el;
  }

  window.Book = {
    CHAPTERS, colors, canvas, rr, box, text, line, arrow, alpha, lerp, clamp, ease, rng, fmt, bytes, seg, slider, highlight, store,
  };

  function init() {
    // finish the text first, then lay it out as pages
    buildChapterNav();
    highlightAll();
    initQuizzes();
    buildPage();
    if (IS_COVER) buildCoverToc();
    buildChrome();
  }

  /* ---------- chapter opener & drop cap ---------- */
  function buildPage() {
    const content = document.querySelector("article.content");
    const cur = CUR;
    if (!content || !cur) return;
    const big = content.querySelector(".chapter-hero .bignum");
    if (big) big.innerHTML = "<small>Chapter</small>" + cur.n;
    const kick = content.querySelector(".chapter-hero .kicker");
    if (kick) kick.textContent = kick.textContent.replace(/^\s*Chapter\s+\d+\s*·\s*/, "");
    const first = content.querySelector(":scope > h2 ~ p") || content.querySelector(":scope > p");
    if (first) first.classList.add("dropcap");
  }

  function buildCoverToc() {
    const wrap = document.getElementById("toc");
    if (!wrap) return;
    let html = "";
    PARTS.forEach((p) => {
      html += '<div class="toc-part-title">' + p.name + '</div><div class="toc-grid">';
      p.chapters.forEach((n) => {
        const c = CHAPTERS[n - 1];
        const status = c.soon ? '<span class="pg">forthcoming</span>' : visited.has(n) ? '<span class="pg read">✓ read</span>' : '<span class="pg">read →</span>';
        html += '<a class="toc-row' + (c.soon ? " soon" : "") + '" href="' + href(c) + '"><span class="line"><span class="n">' + n + '.</span><span class="tt">' + c.title + '</span><span class="dots"></span>' + status + '</span><span class="b">' + c.blurb + "</span></a>";
      });
      html += "</div>";
    });
    wrap.innerHTML = html;
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
