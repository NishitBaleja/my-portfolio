/* =========================================================
   NISHIT BALEJA — interactions
   GSAP + ScrollTrigger + Lenis
   ========================================================= */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const isTouch = matchMedia("(hover: none), (max-width: 900px)").matches;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Live clocks ---------- */
  function tickClocks() {
    $$("[data-clock]").forEach((el) => {
      const opts = { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: el.dataset.clock };
      if (el.hasAttribute("data-seconds")) opts.second = "2-digit";
      try { el.textContent = new Intl.DateTimeFormat("en-GB", opts).format(new Date()); } catch (e) {}
    });
  }
  tickClocks();
  setInterval(tickClocks, 1000);

  /* ---------- Fit the big name lockups to the screen width ---------- */
  function fitText(el, ratio) {
    if (!el) return;
    el.style.fontSize = "";
    const size = parseFloat(getComputedStyle(el).fontSize);
    const width = el.offsetWidth;
    if (width) el.style.fontSize = ((size * innerWidth * ratio) / width).toFixed(2) + "px";
  }
  function fitNames() {
    fitText($("#heroName"), innerWidth <= 700 ? 0.9 : 0.88);
    fitText($("#giantName"), 0.96);
  }
  fitNames();
  document.fonts?.ready.then(() => { fitNames(); window.ScrollTrigger?.refresh(); });
  window.addEventListener("resize", fitNames);

  /* ---------- Fallback if GSAP failed to load ---------- */
  if (!window.gsap || !window.ScrollTrigger) {
    $("#loader")?.remove();
    document.body.classList.remove("is-loading");
    $$(".service").forEach((s) => s.addEventListener("click", () => s.classList.toggle("is-open")));
    return;
  }

  gsap.registerPlugin(ScrollTrigger);

  /* ---------- Smooth scroll (Lenis) ---------- */
  let lenis = null;
  if (window.Lenis && !reduce) {
    lenis = new Lenis({ duration: 1.2, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }

  const scrollTo = (target) => {
    if (lenis) lenis.scrollTo(target, { duration: 1.6 });
    else document.querySelector(target)?.scrollIntoView({ behavior: "smooth" });
  };

  /* ---------- Text splitting ---------- */
  function splitChars(el) {
    const text = el.textContent;
    el.textContent = "";
    [...text].forEach((ch) => {
      const wrap = document.createElement("span");
      wrap.className = "char-wrap";
      const c = document.createElement("span");
      c.className = "char";
      c.textContent = ch === " " ? " " : ch;
      wrap.appendChild(c);
      el.appendChild(wrap);
    });
    return $$(".char", el);
  }
  function splitWords(el, wrap = true) {
    // walk text nodes so inline elements (pills, em) survive
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    nodes.forEach((node) => {
      const parts = node.textContent.split(/(\s+)/);
      const frag = document.createDocumentFragment();
      parts.forEach((p) => {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(" ")); return; }
        const w = document.createElement("span");
        w.className = "word";
        w.textContent = p;
        if (wrap) {
          const ww = document.createElement("span");
          ww.className = "word-wrap";
          ww.appendChild(w);
          frag.appendChild(ww);
        } else frag.appendChild(w);
      });
      node.parentNode.replaceChild(frag, node);
    });
    return $$(".word", el);
  }

  $$(".split-chars").forEach(splitChars);
  $$(".split-words").forEach((el) => splitWords(el));
  const statementWords = splitWords($("#statement"), false);

  /* ---------- Initial states ---------- */
  const heroNameChars = $$(".hero__name .char");
  const heroRoleChars = $$(".hero__role .char");
  const heroReveals = $$(".hero .reveal-up");
  gsap.set([...heroRoleChars, ...heroNameChars], { yPercent: 115 });
  gsap.set(heroReveals, { y: 30, opacity: 0 });
  gsap.set(".hero__media", { opacity: 0, scale: 1.25 });
  gsap.set(".header", { yPercent: -100, opacity: 0 });

  /* ---------- MUSIC ---------- */
  // The song starts on its own, with no button or prompt. Where the browser blocks sound until the visitor's
  // first click, tap or key press (a browser rule no site can override), that first interaction anywhere starts it.
  // The header switch only appears once the song is actually playing, so visitors can turn it off.
  const bgm = $("#bgm");
  const soundBtns = [$("#soundBtn"), $("#caseSound")].filter(Boolean); // header switch + the same switch in case studies
  let audioOk = !!bgm && !bgm.error;
  let musicOn = false;      // actually playing
  let musicWanted = true;   // false once the visitor switches it off
  let everPlayed = false, siteOpen = false, siteReady = false;
  const showSoundBtn = () => { if (everPlayed && siteOpen && audioOk) soundBtns.forEach((b) => (b.hidden = false)); };
  const vol = { v: 0 };
  const setVolume = () => { if (bgm) bgm.volume = vol.v; };
  const fadeTo = (v, duration, done) => {
    gsap.killTweensOf(vol);
    gsap.to(vol, { v, duration, ease: "power1.inOut", onUpdate: setVolume, onComplete: done });
  };
  function setSoundUI() {
    soundBtns.forEach((b) => {
      b.classList.toggle("is-playing", musicOn);
      b.setAttribute("aria-pressed", String(musicOn));
      b.querySelector("b").textContent = musicOn ? "On" : "Off";
    });
  }
  function onPlaying() {
    if (musicOn || !musicWanted) return;
    musicOn = true; everPlayed = true;
    disarmUnlock();
    setSoundUI();
    showSoundBtn();
    fadeTo(0.6, 3);
  }
  function playMusic() {
    if (!bgm || !audioOk || !musicWanted || musicOn || document.hidden) return;
    if (bgm.paused) { vol.v = 0; setVolume(); }
    const played = bgm.play();
    if (played && played.then) played.then(onPlaying, setSoundUI);
    else onPlaying();
  }
  function stopMusic() {
    musicWanted = false; musicOn = false;
    setSoundUI();
    fadeTo(0, 0.6, () => bgm.pause());
  }
  const unlockEvents = ["pointerdown", "pointerup", "mousedown", "touchend", "keydown", "click"];
  function onFirstGesture(e) {
    if (soundBtns.some((b) => b.contains(e.target))) return; // the sound switches handle their own click
    playMusic();
  }
  function disarmUnlock() { unlockEvents.forEach((t) => window.removeEventListener(t, onFirstGesture, true)); }
  bgm?.addEventListener("error", () => { audioOk = false; disarmUnlock(); soundBtns.forEach((b) => (b.hidden = true)); });
  soundBtns.forEach((b) => b.addEventListener("click", () => (musicOn ? stopMusic() : (musicWanted = true, playMusic()))));
  document.addEventListener("visibilitychange", () => {
    if (!bgm) return;
    if (document.hidden) { if (musicOn) bgm.pause(); }
    else if (musicOn) bgm.play().catch(() => {});
    else playMusic();
  });
  if (audioOk) {
    unlockEvents.forEach((t) => window.addEventListener(t, onFirstGesture, { capture: true, passive: true }));
    setSoundUI();
    playMusic(); // straight away, while the loader is still counting
  }

  /* ---------- LOADER: counts up, then opens on its own ---------- */
  const loader = $("#loader");
  const counter = { v: 0 };
  const renderCount = () => {
    $("#loaderCount").textContent = String(Math.round(counter.v)).padStart(3, "0");
    $("#loaderFill").style.clipPath = `inset(0 ${(100 - counter.v).toFixed(2)}% 0 0)`;
  };

  // real readiness: fonts + page assets + hero video, capped so a slow file never blocks the site
  const pageLoaded = document.readyState === "complete" ? Promise.resolve() : new Promise((r) => addEventListener("load", r, { once: true }));
  const videoReady = new Promise((r) => {
    const v = $(".hero__video");
    if (!v || v.readyState >= 3) return r();
    v.addEventListener("canplay", r, { once: true });
    v.addEventListener("error", r, { once: true });
  });
  const assetsReady = Promise.race([
    Promise.all([document.fonts ? document.fonts.ready : null, pageLoaded, videoReady]),
    new Promise((r) => setTimeout(r, 7000)),
  ]);

  // (the loader text fades in with CSS from the very first paint; JS only drives the count + fill)
  const loaderIntro = gsap.timeline();
  loaderIntro.to(counter, { v: 84, duration: reduce ? 0.3 : 2, ease: "power2.out", onUpdate: renderCount }, 0.3);

  Promise.all([assetsReady, new Promise((r) => loaderIntro.eventCallback("onComplete", r))]).then(() => {
    gsap.to(counter, {
      v: 100, duration: 0.7, ease: "power2.inOut", onUpdate: renderCount,
      onComplete: () => { $("#loaderStatus").textContent = "Welcome"; gsap.delayedCall(reduce ? 0 : 0.35, enterSite); },
    });
  });

  function enterSite() {
    siteOpen = true;
    showSoundBtn();
    const sharedCase = slugFromHash(); // a link like /#work/air-india opens that case as the loader lifts
    if (sharedCase) openCase(sharedCase, { push: false, instant: true });
    gsap.timeline()
      .to("#loaderUi", { autoAlpha: 0, y: -30, duration: 0.5, ease: "power2.in" })
      .to(".loader__cols span", { yPercent: -100, duration: 1.15, ease: "expo.inOut", stagger: 0.06 }, "-=0.05")
      .add(introHero, "-=0.8")
      .add(() => {
        loader.remove();
        document.body.classList.remove("is-loading");
        siteReady = true;
        if (!caseOpen) lenis?.start();
        ScrollTrigger.refresh();
      });
  }

  function introHero() {
    const tl = gsap.timeline();
    tl.to(".hero__media", { opacity: 1, scale: 1, duration: 2.4, ease: "expo.out" }, 0)
      .to(heroRoleChars, { yPercent: 0, duration: 1, ease: "expo.out", stagger: 0.018 }, 0.3)
      .to(heroNameChars, { yPercent: 0, duration: 1.4, ease: "expo.out", stagger: { each: 0.045, from: "center" } }, 0.4)
      .to(heroReveals, { y: 0, opacity: 1, duration: 1, ease: "power3.out", stagger: 0.08 }, 0.8)
      .to(".header", { yPercent: 0, opacity: 1, duration: 1, ease: "power3.out" }, 0.7);
    return tl;
  }

  /* ---------- HERO scroll: card shrink + parallax ---------- */
  gsap.timeline({
    scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true },
  })
    .to(".hero__inner", { scale: 0.88, borderRadius: "28px", yPercent: 8, ease: "none" }, 0)
    .to(".hero__media", { yPercent: 14, ease: "none" }, 0)
    .to(".hero__center", { yPercent: -18, ease: "none" }, 0);

  /* ---------- Marquees (velocity reactive) ---------- */
  function makeMarquee(id, dir = -1, speed = 40) {
    const track = $(id);
    if (!track) return;
    const content = $(".marquee__content", track);
    track.appendChild(content.cloneNode(true));
    track.appendChild(content.cloneNode(true));
    let x = 0, vel = 0, d = dir;
    const w = () => content.offsetWidth;
    gsap.ticker.add((_, dt) => {
      const extra = Math.min(Math.abs(vel) * 0.004, 6);
      x += d * (speed / 1000) * dt * (1 + extra);
      const width = w();
      if (x <= -width) x += width;
      if (x > 0) x -= width;
      track.style.transform = `translate3d(${x}px,0,0)`;
      vel *= 0.92;
    });
    ScrollTrigger.create({
      trigger: track, start: "top bottom", end: "bottom top",
      onUpdate: (self) => {
        vel = self.getVelocity();
        d = self.direction === 1 ? dir : -dir;
      },
    });
  }
  makeMarquee("#marquee1", -1, 60);
  makeMarquee("#marquee2", 1, 70);

  /* ---------- Statement word-by-word reveal ---------- */
  gsap.to(statementWords, {
    opacity: 1, stagger: 0.1, ease: "none",
    scrollTrigger: { trigger: "#statement", start: "top 80%", end: "bottom 45%", scrub: true },
  });
  gsap.from(".pill", {
    scale: 0, duration: 1, ease: "back.out(2)", stagger: 0.2,
    scrollTrigger: { trigger: "#statement", start: "top 70%" },
  });

  /* ---------- Portrait clip reveal ---------- */
  gsap.to("#portrait", {
    clipPath: "inset(0% 0% 0% 0% round 10px)", ease: "none",
    scrollTrigger: { trigger: ".about__portrait", start: "top 90%", end: "top 25%", scrub: true },
  });
  gsap.fromTo(".about__photo", { scale: 1.18, yPercent: -5 }, {
    scale: 1.08, yPercent: 3, ease: "none",
    scrollTrigger: { trigger: ".about__portrait", start: "top bottom", end: "bottom top", scrub: true },
  });

  /* ---------- Generic reveals ---------- */
  $$(".reveal-up").filter((el) => !el.closest(".hero")).forEach((el) => {
    gsap.from(el, {
      y: 50, opacity: 0, duration: 1.1, ease: "power3.out",
      scrollTrigger: { trigger: el, start: "top 88%" },
    });
  });

  $$(".big-title").forEach((t) => {
    gsap.from($$(".word", t), {
      yPercent: 110, duration: 1.2, ease: "expo.out", stagger: 0.08,
      scrollTrigger: { trigger: t, start: "top 85%" },
    });
  });

  $$(".section-label").forEach((l) => {
    gsap.fromTo(l, { clipPath: "inset(0 100% 0 0)" }, {
      clipPath: "inset(0 0% 0 0)", duration: 1.4, ease: "expo.out",
      scrollTrigger: { trigger: l, start: "top 90%" },
    });
  });

  /* ---------- Stats counters ---------- */
  $$("[data-count]").forEach((el) => {
    const end = +el.dataset.count;
    const o = { v: 0 };
    ScrollTrigger.create({
      trigger: el, start: "top 90%", once: true,
      onEnter: () => gsap.to(o, { v: end, duration: 2, ease: "power3.out", onUpdate: () => (el.textContent = Math.round(o.v)) }),
    });
  });

  /* ---------- Work: horizontal pinned scroll ---------- */
  const track = $("#workTrack");
  const getDist = () => Math.max(0, track.scrollWidth - window.innerWidth);
  const workTween = gsap.to(track, {
    x: () => -getDist(), ease: "none",
    scrollTrigger: {
      trigger: "#workPin", start: "top top", end: () => "+=" + getDist(),
      pin: true, scrub: 1, invalidateOnRefresh: true, anticipatePin: 1,
      onUpdate: (self) => { $("#workProgress").style.width = self.progress * 100 + "%"; },
    },
  });
  // per-card parallax on the big words inside cards
  $$(".card__big").forEach((b) => {
    gsap.fromTo(b, { xPercent: 30 }, {
      xPercent: -10, ease: "none",
      scrollTrigger: { trigger: b.closest(".card"), containerAnimation: workTween, start: "left right", end: "right left", scrub: true },
    });
  });
  // skew cards a bit with scroll velocity
  const skewSetter = gsap.quickTo(".card", "skewX", { duration: 0.5, ease: "power3" });
  ScrollTrigger.create({
    trigger: "#workPin", start: "top top", end: () => "+=" + getDist(),
    onUpdate: (self) => skewSetter(gsap.utils.clamp(-8, 8, self.getVelocity() / -300)),
    onLeave: () => skewSetter(0), onLeaveBack: () => skewSetter(0),
  });

  /* ---------- Services accordion ---------- */
  $$(".service").forEach((s, i) => {
    s.addEventListener("click", () => {
      const open = s.classList.contains("is-open");
      $$(".service").forEach((o) => o.classList.remove("is-open"));
      if (!open) s.classList.add("is-open");
      setTimeout(() => ScrollTrigger.refresh(), 650);
    });
    gsap.from(s, {
      y: 60, opacity: 0, duration: 1, ease: "power3.out", delay: (i % 5) * 0.05,
      scrollTrigger: { trigger: s, start: "top 92%" },
    });
  });

  /* ---------- Process: pinned stacking cards ---------- */
  // Each card stays fully readable for a moment, then the next one slides up over it.
  const pcards = $$(".pcard");
  const shades = pcards.map((card) => {
    const shade = document.createElement("span");
    shade.className = "pcard__shade";
    card.appendChild(shade);
    return shade;
  });
  // every tween states its start AND end values, so a refresh/resize can never leave a card or title stuck hidden
  const STEP = 1, HOLD = 0.7;
  const titles = pcards.map((card) => card.querySelector("h3"));
  const shadeAt = (depth) => Math.min(0.65, depth * 0.35);
  gsap.set(pcards.slice(1), { yPercent: 115 });
  gsap.set(titles.slice(1), { yPercent: 45, opacity: 0 });
  const processTl = gsap.timeline({
    defaults: { ease: "none", immediateRender: false },
    scrollTrigger: {
      trigger: ".process__pin", start: "top top",
      end: () => "+=" + innerHeight * 0.5 * ((pcards.length - 1) * (STEP + HOLD) + HOLD),
      pin: true, scrub: 1, anticipatePin: 1,
    },
  });
  processTl.to({}, { duration: HOLD });
  pcards.forEach((card, i) => {
    if (!i) return;
    const at = HOLD + (i - 1) * (STEP + HOLD);
    processTl.fromTo(card, { yPercent: 115 }, { yPercent: 0, duration: STEP, ease: "power2.out" }, at);
    processTl.fromTo(titles[i], { yPercent: 45, opacity: 0 }, { yPercent: 0, opacity: 1, duration: STEP * 0.7, ease: "power2.out" }, at + STEP * 0.3);
    for (let j = 0; j < i; j++) {
      const depth = i - j;
      processTl.fromTo(pcards[j], { scale: 1 - (depth - 1) * 0.05, y: -(depth - 1) * 16 }, { scale: 1 - depth * 0.05, y: -depth * 16, duration: STEP }, at);
      processTl.fromTo(shades[j], { opacity: shadeAt(depth - 1) }, { opacity: shadeAt(depth), duration: STEP }, at);
    }
  });
  processTl.to({}, { duration: HOLD });

  /* ---------- Contact title ---------- */
  gsap.from(".contact .char", {
    yPercent: 115, duration: 1.2, ease: "expo.out", stagger: 0.03,
    scrollTrigger: { trigger: ".contact__title", start: "top 80%" },
  });
  gsap.from(".contact__title .serif", {
    opacity: 0, x: -40, duration: 1.2, ease: "expo.out",
    scrollTrigger: { trigger: ".contact__title", start: "top 75%" },
  });
  gsap.from(".contact__cta .circle-btn", {
    scale: 0, rotate: -90, duration: 1.2, ease: "back.out(1.7)",
    scrollTrigger: { trigger: ".contact__title", start: "top 60%" },
  });

  /* ---------- Giant footer name ---------- */
  const giant = $("#giantName");
  const giantChars = splitChars(giant);
  gsap.from(giantChars, {
    yPercent: 100, ease: "none", stagger: 0.05,
    scrollTrigger: { trigger: ".footer__giant", start: "top bottom", end: "bottom bottom", scrub: true },
  });

  /* ---------- Header colour per section ---------- */
  const header = $("#header");
  $$("[data-theme]").forEach((sec) => {
    ScrollTrigger.create({
      trigger: sec, start: "top 40px", end: "bottom 40px",
      onToggle: (self) => self.isActive && header.classList.toggle("on-light", sec.dataset.theme === "light"),
    });
  });
  header.classList.add("on-light");

  /* ---------- Header hide/show ---------- */
  let lastY = 0;
  ScrollTrigger.create({
    start: 0, end: "max",
    onUpdate: (self) => {
      const y = self.scroll();
      if (document.body.classList.contains("menu-open")) return;
      $("#header").classList.toggle("is-hidden", y > lastY && y > 200);
      lastY = y;
    },
  });

  /* ---------- Menu ---------- */
  const menuBtn = $("#menuBtn");
  let menuOpen = false;
  const menuTl = gsap.timeline({ paused: true })
    .to("#menu", { clipPath: "inset(0 0 0% 0)", duration: 0.9, ease: "expo.inOut" })
    .from(".menu__word", { yPercent: 110, duration: 0.9, ease: "expo.out", stagger: 0.06 }, "-=0.35")
    .from(".menu__num", { opacity: 0, duration: 0.5, stagger: 0.06 }, "<")
    .from(".menu__side > *", { y: 30, opacity: 0, duration: 0.7, ease: "power3.out", stagger: 0.1 }, "<0.2");

  function toggleMenu(force) {
    menuOpen = typeof force === "boolean" ? force : !menuOpen;
    document.body.classList.toggle("menu-open", menuOpen);
    $("#header").classList.remove("is-hidden");
    if (menuOpen) { menuTl.timeScale(1).play(); lenis?.stop(); }
    else { menuTl.timeScale(1.6).reverse(); lenis?.start(); }
  }
  menuBtn.addEventListener("click", () => toggleMenu());
  document.addEventListener("keydown", (e) => e.key === "Escape" && menuOpen && toggleMenu(false));

  /* ---------- Anchor links ---------- */
  $$('a[href^="#"]:not([data-case])').forEach((a) => {
    a.addEventListener("click", (e) => {
      const href = a.getAttribute("href");
      e.preventDefault();
      if (href === "#") return;
      if (menuOpen) { toggleMenu(false); setTimeout(() => scrollTo(href), 500); }
      else scrollTo(href);
    });
  });

  /* ---------- CASE STUDIES: a full-screen layer over the page (content: cases.js) ---------- */
  // A card opens its case in place, so the music keeps playing. Every case has its own address (#work/slug):
  // the browser's back button closes it, and a shared link opens that case straight after the loader.
  const CASES = window.CASES || [];
  const caseEl = $("#case"), caseScroller = $("#caseScroller"), caseContent = $("#caseContent");
  const curtain = $("#caseCurtain"), curtainTitle = $("#caseCurtainTitle");
  const DOC = Math.random().toString(36).slice(2); // marks the history entries this page load created
  const CLIP_FULL = "inset(0px 0px 0px 0px round 0px)";
  const NUM_WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six"];
  let caseOpen = false, caseSlug = null, switching = false, closing = false, pendingSync = false;
  let caseCtx = null, caseOpener = null, afterClose = null, inertEls = [];

  const caseBySlug = (slug) => CASES.find((c) => c.slug === slug);
  const slugFromHash = () => { const m = location.hash.match(/^#work\/([\w-]+)$/); return m && caseBySlug(m[1]) ? m[1] : null; };
  const pad2 = (n) => String(n).padStart(2, "0");
  const esc = (s) => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const csLabel = (n, text) => `<p class="cs-label"><span>${pad2(n)}</span><span>${esc(text)}</span></p>`;

  // bar heights for the announcement waveform (fixed, so every render looks the same)
  const WAVE = Array.from({ length: 56 }, (_, i) => (0.18 + 0.82 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.37))).toFixed(2));

  // the mock-ups inside "The work"
  const MODULES = {
    billboard: (m) => {
      const parts = m.headline.match(/[^.!?]+[.!?]*\s*/g) || [m.headline];
      const last = m.accent && parts.length > 1 ? parts.pop() : null;
      const head = esc(parts.join("")) + (last ? `<em style="color:${m.accent}">${esc(last.trim())}</em>` : "");
      return `<div class="m-bill" style="background:${m.bg};color:${m.fg}">
        <span class="m-bill__kicker"><i style="background:${m.accent || m.fg}"></i>${esc(m.kicker)}</span>
        <h3>${head}</h3>
        <div class="m-bill__foot">${m.foot.split(" · ").map((s) => `<span>${esc(s)}</span>`).join("")}</div>
      </div>`;
    },
    posters: (m, c) => `<div class="m-posters">${m.posters.map((p, i) => `
      <div class="m-poster" style="background:${p.bg};color:${p.fg}">
        <div class="m-poster__top"><span>${esc(c.title.join(" "))}</span><span>${pad2(i + 1)}/${pad2(m.posters.length)}</span></div>
        <div><h3>${esc(p.big)}</h3><small>${esc(p.small)}</small></div>
      </div>`).join("")}</div>`,
    tiles: (m) => `<div class="m-tiles${m.tiles.length === 3 ? " m-tiles--3" : ""}" style="--cols:${m.cols || 3}">${m.tiles.map((t) => t.img
      ? `<div class="m-tile"><img src="${t.img}" alt="" loading="lazy" decoding="async" style="object-position:${t.pos || "50% 50%"}"></div>`
      : `<div class="m-tile${t.big.length > 16 ? " m-tile--long" : ""}" style="background:${t.bg};color:${t.fg}"><small>${esc(t.small)}</small><b>${esc(t.big)}</b></div>`).join("")}</div>`,
    ticket: (m) => `<div class="m-ticket">
      <div class="m-ticket__main">
        <div class="m-ticket__head"><span class="m-ticket__brand">${esc(m.brand)}</span><span class="mono">Boarding pass</span></div>
        <div class="m-ticket__route">
          <div><small>From</small><b>${esc(m.from)}</b></div>
          <span class="m-ticket__plane" aria-hidden="true"></span>
          <div><small>To</small><b>${esc(m.to)}</b></div>
        </div>
        <div class="m-ticket__grid">${m.fields.map(([k, v]) => `<div><small>${esc(k)}</small><span>${esc(v)}</span></div>`).join("")}</div>
      </div>
      <div class="m-ticket__stub">
        <div><small>${esc(m.stub[0])}</small><b>${esc(m.stub[1])}</b></div>
        <span class="m-ticket__code" aria-hidden="true"></span>
      </div>
    </div>`,
    // frames: [heading, action, timecode?, sound?]
    storyboard: (m) => `<ol class="m-story">${m.frames.map(([h, p, tc, sound], i) => `
      <li><span class="f">Frame ${pad2(i + 1)}${tc ? ` · ${esc(tc)}` : ""}</span><div><h4>${esc(h)}</h4><p>${esc(p)}</p>${sound ? `<p class="m-story__sfx">${esc(sound)}</p>` : ""}</div></li>`).join("")}</ol>`,
    // printed menu cards: one per destination city
    menu: (m) => `<div class="m-menu">${m.cards.map((k, i) => `
      <article class="m-menu__card">
        <div class="m-menu__top"><span class="m-mark" aria-hidden="true"></span><span>Before landing</span><span>${pad2(i + 1)}/${pad2(m.cards.length)}</span></div>
        <h4 class="m-menu__city"><small>Into</small>${esc(k.city)}</h4>
        <div class="m-menu__dish"><b>${esc(k.dish)}</b><p>${esc(k.desc)}</p></div>
        <div class="m-menu__chai"><small>Always with</small><b>${esc(k.chai)}</b><p>${esc(k.chaiDesc)}</p></div>
        <div class="m-menu__foot"><span>${esc(k.route)}</span>${m.when ? `<span>${esc(m.when)}</span>` : ""}</div>
      </article>`).join("")}</div>`,
    // a cabin announcement: live dot, waveform, transcript (last line in the accent)
    announce: (m) => `<div class="m-pa">
      <div class="m-pa__head"><span class="m-pa__live"><i></i>${esc(m.who)}</span><span>${esc(m.when)}</span></div>
      <div class="m-pa__wave" aria-hidden="true">${WAVE.map((h, i) => `<i style="--h:${h};--d:-${((i * 7) % 11) / 10}s"></i>`).join("")}</div>
      <blockquote class="m-pa__text">${m.lines.map((l, i, a) => `<p${i === a.length - 1 ? ' class="is-last"' : ""}>${esc(l)}</p>`).join("")}</blockquote>
    </div>`,
    image: (m, c) => `<div class="m-image"><img src="${m.src}" alt="${esc(m.alt || c.alt?.detail)}" loading="lazy" decoding="async"></div>`,
    // the key visual, live: a real-time 3D take-off driven by scroll (plane3d.js). The poster shows until the scene is ready.
    plane3d: (m) => `<div class="p3d" data-p3d>
      <div class="p3d__stage" data-cursor="Drag" data-phase="0" tabindex="0" role="img" aria-roledescription="interactive 3D model" aria-label="${esc(m.aria)}">
        <img class="p3d__poster" src="${m.poster}" alt="" decoding="async">
        <canvas class="p3d__canvas"></canvas>
        <div class="p3d__ui" aria-hidden="true">
          <div class="p3d__top mono"><span>${esc(m.label)}</span><span class="p3d__live"><i></i>${esc(m.note)}</span></div>
          <p class="p3d__hint mono"><span class="p3d__hint-desk">Drag to look around</span><span class="p3d__hint-touch">Swipe sideways to look around</span><span>Scroll to take off</span></p>
          <div class="p3d__bottom">
            <ol class="p3d__phases">${m.phases.map(([h, sub], i) => `<li><span class="n mono">${pad2(i + 1)}/${pad2(m.phases.length)}</span><b>${esc(h)}</b><small>${esc(sub)}</small></li>`).join("")}</ol>
            <dl class="p3d__hud mono">
              <div><dt>Ground speed</dt><dd><b data-p3d-gs>000</b>kt</dd></div>
              <div><dt>Altitude</dt><dd><b data-p3d-alt>0</b>ft</dd></div>
              <div><dt>Runway</dt><dd><b>23</b></dd></div>
            </dl>
            <div class="p3d__bar"><i></i></div>
          </div>
          <p class="p3d__load mono">Loading 3D · <span data-p3d-load>0</span>%</p>
        </div>
      </div>
    </div>`,
    phone: (m) => `<div class="m-phone">
      <div class="ph"><div class="ph-screen">${m.html}</div></div>
      <div class="m-phone__side"><h4>${esc(m.sideTitle)}</h4><p>${esc(m.sideText)}</p></div>
    </div>`,
    table: (m) => `<div class="m-table" role="table">
      <div class="m-table__row m-table__head" role="row">${m.head.map((h) => `<span role="columnheader">${esc(h)}</span>`).join("")}</div>
      ${m.rows.map((r) => `<div class="m-table__row" role="row">${r.map((v, i) => (i ? `<span role="cell">${esc(v)}</span>` : `<b role="rowheader">${esc(v)}</b>`)).join("")}</div>`).join("")}
    </div>`,
    palette: (m) => `<div class="m-palette">
      <div class="m-palette__mark"><span role="img" aria-label="${esc(m.name)} wordmark">${esc(m.name.toUpperCase()).replace("O", '<i class="volt-o"></i>')}</span><small class="mono">Wordmark direction</small></div>
      <div class="m-palette__sw">${m.swatches.map(([n, hex, fg]) => `<div class="m-swatch" style="background:${hex};color:${fg}"><b>${esc(n)}</b><span>${hex}</span></div>`).join("")}</div>
      <div class="m-palette__type"><span class="m-palette__aa">Aa</span><span class="m-palette__aa m-palette__aa--body">Aa</span><small class="mono">Anton · Inter Tight</small></div>
    </div>`,
    band: (m) => `<div class="m-band"><span class="m-band__name">${esc(m.name)}</span>${m.fields.map((f) => `<span class="mono">${esc(f)}</span>`).join("")}<span class="m-band__chip" aria-hidden="true"></span></div>`,
  };
  // the live 3D needs WebGL 2 and import maps; reduced motion and data saver get the still render instead
  const use3d = !reduce && !!window.WebGL2RenderingContext && !!HTMLScriptElement.supports?.("importmap") && !navigator.connection?.saveData;
  const stillOf = (m) => ({ ...m, type: "image", src: m.poster, note: m.stillNote || m.note });
  const renderModule = (m, c) => {
    if (m.type === "plane3d" && !use3d) m = stillOf(m);
    return `<div class="cs-mod cs-mod--${m.type}">
      ${m.type === "plane3d" ? "" : `<p class="cs-mod__label"><span>${esc(m.label)}</span>${m.note ? `<span>${esc(m.note)}</span>` : ""}</p>`}
      ${MODULES[m.type] ? MODULES[m.type](m, c) : ""}
      ${m.caption ? `<p class="cs-mod__cap">${esc(m.caption)}</p>` : ""}
    </div>`;
  };

  function renderCase(c) {
    const next = CASES.length > 1 ? CASES[(CASES.indexOf(c) + 1) % CASES.length] : null;
    return `
    <header class="cs-hero">
      <div class="cs-hero__media"><img src="${c.images.hero}" alt="${esc(c.alt?.hero)}" decoding="async" fetchpriority="high" style="object-position:${c.heroPos || "50% 50%"}"></div>
      <div class="cs-hero__top mono"><span class="cs-badge">${esc(c.kind)}</span><span>${esc(c.discipline)} · ${esc(c.year)}</span></div>
      <div class="cs-hero__inner">
        <h1 class="cs-hero__title" id="caseTitle">${c.title.map((t) => `<span class="cs-line"><span>${esc(t)}</span></span>`).join(" ")}</h1>
        <div class="cs-hero__sub"><p class="cs-hero__line">${esc(c.line)}</p><span class="cs-hero__scroll mono">Scroll to read ↓</span></div>
      </div>
    </header>
    <section class="cs-sec cs-light cs-intro">
      <dl class="cs-meta">${[["Client", c.client], ["Type", c.type], ["My role", c.role], ["Scope", c.scope], ["Year", c.year]]
        .map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      <p class="cs-intro__text">${esc(c.intro)}</p>
    </section>
    <section class="cs-sec cs-light cs-challenge">${csLabel(1, "The challenge")}<p>${esc(c.challenge)}</p></section>
    <section class="cs-sec cs-insight">${csLabel(2, "The insight")}<p class="cs-insight__text">${esc(c.insight)}</p></section>
    <section class="cs-sec cs-dark cs-strategy">${csLabel(3, "The strategy")}
      <div class="cs-cols">${c.strategy.map(([h, p, key]) => `<div class="cs-col${key ? " is-key" : ""}"><h4>${esc(h)}</h4><p>${esc(p)}</p></div>`).join("")}</div>
      <p class="cs-sublabel">${NUM_WORDS[c.pillars.length] || c.pillars.length} pillars</p>
      <ol class="cs-pillars">${c.pillars.map(([h, p], i) => `<li><span class="n">${pad2(i + 1)}</span><h3>${esc(h)}</h3><p>${esc(p)}</p></li>`).join("")}</ol>
    </section>
    <section class="cs-sec cs-dark cs-idea">${csLabel(4, "The idea")}
      <h2 class="cs-idea__line">${esc(c.line)}</h2>
      <p class="cs-idea__text">${esc(c.idea)}</p>
    </section>
    <section class="cs-sec cs-light cs-work">${csLabel(5, "The work")}
      <div class="cs-mods">${c.work.map((m) => renderModule(m, c)).join("")}</div>
    </section>
    <section class="cs-sec cs-rollout">${csLabel(6, "The rollout")}
      <div class="cs-phases">${c.rollout.map(([h, when, p], i) => `<div class="cs-phase"><span class="n">Phase ${pad2(i + 1)}</span><h4>${esc(h)}</h4><span class="when">${esc(when)}</span><p>${esc(p)}</p></div>`).join("")}</div>
    </section>
    <section class="cs-sec cs-dark cs-measures">${csLabel(7, "What success looks like")}
      <div class="cs-kpis">${c.measures.map(([v, l]) => `<div class="cs-kpi"><b data-kpi>${esc(v)}</b><span>${esc(l)}</span><small>Target</small></div>`).join("")}</div>
      <div class="cs-end">
        <p class="cs-disclaimer">${esc(c.disclaimer)}</p>
        <a class="cs-cta" href="#contact" data-case-contact>Have a brief? Let’s talk <span aria-hidden="true">→</span></a>
      </div>
    </section>
    ${next ? `<a class="cs-next" href="#work/${next.slug}" data-case-next="${next.slug}" data-cursor="Next">
      <img src="${next.images.hero}" alt="" loading="lazy" decoding="async" style="object-position:${next.heroPos || "50% 50%"}">
      <span class="cs-next__inner">
        <span class="mono">Next case · ${pad2(CASES.indexOf(next) + 1)}/${pad2(CASES.length)}</span>
        <span class="cs-next__title">${esc(next.title.join(" "))}</span>
        <span class="mono">${esc(next.kind)} · ${esc(next.discipline)}</span>
      </span>
    </a>` : `<a class="cs-next cs-next--back" href="#work" data-case-close data-case-back data-cursor="Back" data-cursor-tone="ink">
      <span class="cs-next__inner">
        <span class="mono">Thanks for reading</span>
        <span class="cs-next__title">Back to work</span>
        <span class="mono">More work on request</span>
      </span>
    </a>`}`;
  }

  // smooth scrolling inside the layer (the page's own Lenis ignores it: data-lenis-prevent)
  let caseLenis = null;
  if (window.Lenis && !reduce && caseScroller) {
    caseLenis = new Lenis({ wrapper: caseScroller, content: caseContent, duration: 1.1, easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)) });
    caseLenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => caseLenis.raf(time * 1000));
    caseLenis.stop();
  }
  caseScroller?.setAttribute("tabindex", "-1"); // focus lands here, so arrow keys and space scroll the case
  if (curtain) gsap.set(curtain, { y: 0, yPercent: 100 });

  const preloaded = new Set();
  function preloadCase(slug) {
    const c = caseBySlug(slug);
    if (!c || preloaded.has(slug)) return;
    preloaded.add(slug);
    new Image().src = c.images.hero;
  }

  function fillCase(c) {
    const i = CASES.indexOf(c);
    caseSlug = c.slug;
    [["--cs-a", c.color.a], ["--cs-on-a", c.color.onA], ["--cs-panel", c.color.panel], ["--cs-on-panel", c.color.onPanel]]
      .forEach(([k, v]) => caseEl.style.setProperty(k, v));
    $("#caseLabel").textContent = CASES.length > 1 ? `Case ${pad2(i + 1)}/${pad2(CASES.length)} · ${c.kind}` : `Case study · ${c.kind}`;
    caseContent.innerHTML = renderCase(c);
    if (CASES.length > 1) preloadCase(CASES[(i + 1) % CASES.length].slug);
  }

  function setInert(on) {
    if (on) {
      inertEls = [...document.body.children].filter((el) => el !== caseEl && !el.inert && !/^(SCRIPT|AUDIO)$/.test(el.tagName));
      inertEls.forEach((el) => (el.inert = true));
    } else {
      inertEls.forEach((el) => (el.inert = false));
      inertEls = [];
    }
  }

  // where a card sits on screen, as a clip-path, so the case can grow out of it and shrink back into it
  function cardClip(slug) {
    const media = $(`.card[data-case="${slug}"] .card__media`);
    if (!media) return null;
    const r = media.getBoundingClientRect();
    if (r.right < 40 || r.left > innerWidth - 40 || r.bottom < 40 || r.top > innerHeight - 40) return null;
    const px = (v) => Math.max(0, Math.round(v)) + "px";
    return `inset(${px(r.top)} ${px(innerWidth - r.right)} ${px(innerHeight - r.bottom)} ${px(r.left)} round 14px)`;
  }

  // a count-up that keeps the number's own format: +10 pts, 1,000, 2.5, 2×
  function countUp(el) {
    const raw = el.textContent;
    const m = raw.match(/\d[\d,]*(?:\.(\d+))?/);
    if (!m || /[a-z]/i.test(raw.slice(0, m.index))) return;
    const end = parseFloat(m[0].replace(/,/g, "")), dec = m[1] ? m[1].length : 0, comma = m[0].includes(",");
    const pre = raw.slice(0, m.index), post = raw.slice(m.index + m[0].length);
    const fmt = (v) => pre + (comma ? Math.round(v).toLocaleString("en-US") : v.toFixed(dec)) + post;
    const o = { v: 0 };
    el.textContent = fmt(0);
    gsap.to(o, {
      v: end, duration: 1.8, ease: "power3.out", onUpdate: () => (el.textContent = fmt(o.v)),
      scrollTrigger: { trigger: el, scroller: caseScroller, start: "top 92%" },
    });
  }

  // the live 3D key visual: scroll progress drives the take-off; the scene loads as the module comes near
  function mountPlane(el) {
    const state = { p: 0 };
    ScrollTrigger.create({ trigger: el, scroller: caseScroller, start: "top top", end: "bottom bottom", onUpdate: (s) => (state.p = s.progress) });
    let stop = null, dead = false;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      import("./plane3d.js")
        .then((mod) => { if (!dead) stop = mod.mount(el, state, { scroller: caseScroller, onFail: () => !dead && planeToStill(el) }); })
        .catch(() => { if (!dead) planeToStill(el); });
    }, { root: caseScroller, rootMargin: "300% 0px" });
    io.observe(el);
    return () => { dead = true; io.disconnect(); stop?.(); };
  }
  // WebGL failed after all: swap in the still render
  function planeToStill(el) {
    const mod = el.closest(".cs-mod"), c = caseBySlug(caseSlug), m = c?.work.find((w) => w.type === "plane3d");
    if (!mod || !m) return;
    mod.outerHTML = renderModule(stillOf(m), c);
    ScrollTrigger.getAll().forEach((t) => t.scroller === caseScroller && t.refresh());
  }

  function buildCaseAnimations(introDelay = 0) {
    caseCtx?.revert();
    caseCtx = null;
    if (reduce) return;
    const q = (s) => caseContent.querySelector(s);
    const qa = (s) => [...caseContent.querySelectorAll(s)];
    const st = (trigger, vars) => ({ trigger, scroller: caseScroller, ...vars });
    const rise = { y: 50, opacity: 0, duration: 1.1, ease: "power3.out" };
    caseCtx = gsap.context(() => {
      // hero: entrance, then parallax as it scrolls away
      gsap.timeline({ delay: introDelay })
        .from(".cs-hero__media img", { scale: 1.3, duration: 2, ease: "expo.out" }, 0)
        .from(".cs-line > span", { yPercent: 140, duration: 1.3, ease: "expo.out", stagger: 0.09 }, 0.1)
        .from([".cs-hero__top", ".cs-hero__sub"], { y: 24, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.08 }, 0.4);
      gsap.to(".cs-hero__media", { yPercent: 22, ease: "none", scrollTrigger: st(".cs-hero", { start: "top top", end: "bottom top", scrub: true }) });
      gsap.to(".cs-hero__inner", { yPercent: -25, opacity: 0.3, ease: "none", scrollTrigger: st(".cs-hero", { start: "top top", end: "bottom top", scrub: true }) });

      qa(".cs-label").forEach((l) => gsap.fromTo(l, { clipPath: "inset(0% 100% 0% 0%)" }, {
        clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "expo.out", scrollTrigger: st(l, { start: "top 92%" }),
      }));
      gsap.from(".cs-meta > div", { ...rise, y: 30, stagger: 0.06, scrollTrigger: st(".cs-intro", { start: "top 85%" }) });
      gsap.from(splitWords(q(".cs-intro__text"), false), { y: 16, opacity: 0, duration: 0.9, ease: "power3.out", stagger: 0.012, scrollTrigger: st(".cs-intro__text", { start: "top 88%" }) });
      gsap.from(".cs-challenge > p:last-child", { ...rise, scrollTrigger: st(".cs-challenge", { start: "top 82%" }) });
      gsap.to(splitWords(q(".cs-insight__text"), false), {
        opacity: 1, stagger: 0.1, ease: "none", scrollTrigger: st(".cs-insight__text", { start: "top 80%", end: "bottom 50%", scrub: true }),
      });
      gsap.from(".cs-col", { ...rise, stagger: 0.1, scrollTrigger: st(".cs-cols", { start: "top 85%" }) });
      qa(".cs-pillars li").forEach((li) => gsap.from(li.children, { ...rise, y: 40, stagger: 0.07, scrollTrigger: st(li, { start: "top 90%" }) }));
      gsap.from(splitWords(q(".cs-idea__line")), { yPercent: 135, duration: 1.2, ease: "expo.out", stagger: 0.06, scrollTrigger: st(".cs-idea__line", { start: "top 85%" }) });
      gsap.from(".cs-idea__text", { ...rise, y: 30, scrollTrigger: st(".cs-idea__text", { start: "top 92%" }) });

      // the work
      qa(".cs-mod:not(.cs-mod--plane3d)").forEach((m) => gsap.from(m, { ...rise, y: 70, duration: 1.2, scrollTrigger: st(m, { start: "top 90%" }) }));
      const planes = qa("[data-p3d]").map(mountPlane);
      qa(".m-posters, .m-tiles, .m-story, .m-palette__sw, .m-menu").forEach((g) => gsap.from(g.children, { ...rise, y: 60, stagger: 0.07, scrollTrigger: st(g, { start: "top 88%" }) }));
      qa(".m-pa").forEach((pa) => {
        gsap.from(pa.querySelectorAll(".m-pa__text p"), { ...rise, y: 30, stagger: 0.16, scrollTrigger: st(pa, { start: "top 75%" }) });
        ScrollTrigger.create(st(pa, { start: "top bottom", end: "bottom top", toggleClass: "is-playing" })); // waveform moves only on screen
      });
      qa(".m-bill h3").forEach((h) => gsap.from(splitWords(h), { yPercent: 135, duration: 1.1, ease: "expo.out", stagger: 0.04, scrollTrigger: st(h, { start: "top 90%" }) }));
      qa(".m-image img").forEach((img) => gsap.fromTo(img, { scale: 1.18 }, { scale: 1, ease: "none", scrollTrigger: st(img.parentNode, { start: "top bottom", end: "bottom top", scrub: true }) }));
      qa(".ph").forEach((p) => gsap.from(p, { y: 140, rotate: -7, duration: 1.5, ease: "expo.out", scrollTrigger: st(p, { start: "top 95%" }) }));
      qa(".m-ticket").forEach((t) => gsap.from(t, { y: 60, rotate: -3, duration: 1.4, ease: "expo.out", scrollTrigger: st(t, { start: "top 92%" }) }));
      qa(".m-band").forEach((b) => gsap.from(b, { xPercent: -12, rotate: -2, duration: 1.4, ease: "expo.out", scrollTrigger: st(b, { start: "top 92%" }) }));

      // rollout, targets, next case
      gsap.from(".cs-phase", { ...rise, y: 60, stagger: 0.1, scrollTrigger: st(".cs-phases", { start: "top 85%" }) });
      gsap.from(".cs-kpi", { ...rise, y: 40, stagger: 0.08, scrollTrigger: st(".cs-kpis", { start: "top 90%" }) });
      qa("[data-kpi]").forEach(countUp);
      gsap.from(".cs-end > *", { ...rise, y: 30, stagger: 0.1, scrollTrigger: st(".cs-end", { start: "top 95%" }) });
      if (q(".cs-next img")) gsap.fromTo(".cs-next img", { scale: 1.25 }, { scale: 1, ease: "none", scrollTrigger: st(".cs-next", { start: "top bottom", end: "bottom bottom", scrub: true }) });
      gsap.from(splitWords(q(".cs-next__title")), { yPercent: 135, duration: 1.2, ease: "expo.out", stagger: 0.08, scrollTrigger: st(".cs-next", { start: "top 65%" }) });
      return () => planes.forEach((stop) => stop()); // runs when the case closes or switches
    }, caseContent);
    // measure now that the layer is on screen
    ScrollTrigger.getAll().forEach((t) => t.scroller === caseScroller && t.refresh());
  }

  function openCase(slug, { from = null, push = true, instant = false } = {}) {
    const c = caseBySlug(slug);
    if (!c) return;
    if (caseOpen) { if (slug !== caseSlug) switchCase(slug, { replace: push }); return; }
    caseOpen = true;
    if (menuOpen) toggleMenu(false);
    caseOpener = from;
    const startClip = instant || reduce ? CLIP_FULL : (from && cardClip(slug)) || `inset(${innerHeight}px 0px 0px 0px round 0px)`;
    lenis?.stop();
    document.documentElement.classList.add("case-open");
    fillCase(c);
    caseEl.hidden = false;
    caseScroller.scrollTop = 0;
    caseLenis?.scrollTo(0, { immediate: true, force: true });
    caseLenis?.start();
    setInert(true);
    if (push) history.pushState({ case: slug, doc: DOC }, "", "#work/" + slug);
    gsap.killTweensOf(caseEl);
    gsap.fromTo(caseEl, { clipPath: startClip }, { clipPath: CLIP_FULL, duration: startClip === CLIP_FULL ? 0 : 1.15, ease: "expo.inOut" });
    if (!reduce) gsap.fromTo(".case__bar", { yPercent: -100, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.9, ease: "power3.out", delay: instant ? 0.9 : 0.75 });
    buildCaseAnimations(instant ? 0.75 : 0.45);
    caseScroller.focus({ preventScroll: true });
  }

  function switchCase(slug, { replace = true } = {}) {
    const c = caseBySlug(slug);
    if (!c || !caseOpen || switching || closing) return;
    switching = true;
    caseLenis?.stop();
    curtain.style.background = c.color.a;
    curtain.style.color = c.color.onA;
    curtainTitle.textContent = c.title.join(" ");
    const d = reduce ? 0 : 1;
    gsap.timeline({
      onComplete: () => {
        switching = false;
        caseLenis?.start();
        if (pendingSync) { pendingSync = false; syncFromHash(); }
      },
    })
      .fromTo(curtain, { yPercent: 100 }, { yPercent: 0, duration: 0.85 * d, ease: "expo.inOut" })
      .fromTo(curtainTitle, { yPercent: 60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: 0.6 * d, ease: "power3.out" }, "-=" + 0.4 * d)
      .add(() => {
        caseCtx?.revert();
        caseCtx = null;
        fillCase(c);
        caseScroller.scrollTop = 0;
        caseLenis?.scrollTo(0, { immediate: true, force: true });
        if (replace) history.replaceState({ ...(history.state || {}), case: slug }, "", "#work/" + slug);
        buildCaseAnimations(0.55 * d);
        caseScroller.focus({ preventScroll: true });
      }, "+=" + 0.15 * d)
      .to(curtain, { yPercent: -100, duration: 0.9 * d, ease: "expo.inOut" })
      .set(curtain, { yPercent: 100 });
  }

  function closeCase() {
    if (!caseOpen || closing) return;
    closing = true;
    caseLenis?.stop();
    document.documentElement.classList.remove("case-open");
    const nearTop = caseScroller.scrollTop < innerHeight * 0.5;
    const endClip = (!reduce && nearTop && cardClip(caseSlug)) || `inset(0px 0px ${innerHeight}px 0px round 0px)`;
    gsap.killTweensOf(caseEl);
    gsap.fromTo(caseEl, { clipPath: CLIP_FULL }, {
      clipPath: endClip, duration: reduce ? 0 : 1, ease: "expo.inOut",
      onComplete: () => {
        caseEl.hidden = true;
        caseCtx?.revert();
        caseCtx = null;
        caseContent.innerHTML = "";
        caseOpen = false; closing = false; caseSlug = null;
        setInert(false);
        if (siteReady) lenis?.start();
        caseOpener?.focus({ preventScroll: true });
        caseOpener = null;
        const then = afterClose;
        afterClose = null;
        then?.();
        if (pendingSync) { pendingSync = false; syncFromHash(); }
      },
    });
  }

  // close through history when this page load added the entry, so Back and Close always agree
  function requestClose(then) {
    if (!caseOpen || switching || closing) return;
    afterClose = then || null;
    if (history.state?.case && history.state.doc === DOC) history.back();
    else { history.replaceState(null, "", location.pathname + location.search); closeCase(); }
  }

  function syncFromHash() {
    if (switching || closing) { pendingSync = true; return; }
    const slug = slugFromHash();
    if (slug) openCase(slug, { push: false });
    else if (caseOpen) closeCase();
  }
  window.addEventListener("popstate", () => siteReady && syncFromHash());

  $$(".card[data-case]").forEach((card) => {
    card.addEventListener("click", (e) => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // new tab or window: the link works on its own
      e.preventDefault();
      if (siteReady) openCase(card.dataset.case, { from: card });
    });
    ["pointerenter", "focus"].forEach((t) => card.addEventListener(t, () => preloadCase(card.dataset.case), { once: true }));
  });
  caseEl?.addEventListener("click", (e) => {
    const t = e.target.closest("[data-case-close], [data-case-next], [data-case-contact]");
    if (!t) return;
    if (t.hasAttribute("data-case-next") && (e.metaKey || e.ctrlKey || e.shiftKey)) return; // new tab: the link works on its own
    e.preventDefault();
    if (t.hasAttribute("data-case-next")) switchCase(t.dataset.caseNext);
    else if (t.hasAttribute("data-case-contact")) requestClose(() => scrollTo("#contact"));
    else if (t.hasAttribute("data-case-back") && !caseOpener) requestClose(() => scrollTo("#work")); // opened from a link, not a card
    else requestClose();
  });
  document.addEventListener("keydown", (e) => e.key === "Escape" && caseOpen && requestClose());

  /* ---------- Custom cursor ---------- */
  if (!isTouch) {
    const cursor = $("#cursor"), dot = $("#cursorDot"), label = $("#cursorLabel");
    const cx = gsap.quickTo(cursor, "x", { duration: 0.5, ease: "power3" });
    const cy = gsap.quickTo(cursor, "y", { duration: 0.5, ease: "power3" });
    const dx = gsap.quickTo(dot, "x", { duration: 0.1 });
    const dy = gsap.quickTo(dot, "y", { duration: 0.1 });
    window.addEventListener("mousemove", (e) => { cx(e.clientX); cy(e.clientY); dx(e.clientX); dy(e.clientY); });

    document.addEventListener("mouseover", (e) => {
      const withLabel = e.target.closest("[data-cursor]");
      const link = e.target.closest("a, button");
      cursor.classList.remove("is-hover", "is-label", "is-ink");
      if (withLabel) {
        label.textContent = withLabel.dataset.cursor;
        cursor.classList.add("is-label");
        cursor.classList.toggle("is-ink", withLabel.dataset.cursorTone === "ink"); // dark cursor over red blocks
      }
      else if (link) cursor.classList.add("is-hover");
    });
    document.addEventListener("mouseleave", () => gsap.to([cursor, dot], { opacity: 0, duration: 0.3 }));
    document.addEventListener("mouseenter", () => gsap.to([cursor, dot], { opacity: 1, duration: 0.3 }));

    /* ---------- Magnetic elements ---------- */
    $$("[data-magnetic]").forEach((el) => {
      const mx = gsap.quickTo(el, "x", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
      const my = gsap.quickTo(el, "y", { duration: 0.6, ease: "elastic.out(1, 0.4)" });
      el.addEventListener("mousemove", (e) => {
        const r = el.getBoundingClientRect();
        mx((e.clientX - (r.left + r.width / 2)) * 0.35);
        my((e.clientY - (r.top + r.height / 2)) * 0.35);
      });
      el.addEventListener("mouseleave", () => { mx(0); my(0); });
    });

    /* ---------- Hero: name and background drift with the mouse ---------- */
    const hero = $(".hero");
    const nx = gsap.quickTo("#heroName", "x", { duration: 1.2, ease: "power3" });
    const ny = gsap.quickTo("#heroName", "y", { duration: 1.2, ease: "power3" });
    const bx = gsap.quickTo(".hero__drift", "x", { duration: 1.8, ease: "power3" });
    const by = gsap.quickTo(".hero__drift", "y", { duration: 1.8, ease: "power3" });
    let heroInView = true;
    ScrollTrigger.create({ trigger: hero, start: "top bottom", end: "bottom top", onToggle: (self) => (heroInView = self.isActive) });
    window.addEventListener("mousemove", (e) => {
      if (!heroInView) return;
      const px = e.clientX / innerWidth - 0.5, py = e.clientY / innerHeight - 0.5;
      nx(px * 24); ny(py * 14); bx(px * -44); by(py * -28);
    });

    /* ---------- Hover char wave on the name ---------- */
    heroNameChars.forEach((c) => {
      c.addEventListener("mouseenter", () => {
        gsap.fromTo(c, { yPercent: 0 }, { yPercent: -18, duration: 0.25, yoyo: true, repeat: 1, ease: "power2.out" });
      });
    });
  }

  // triggers were created in code order, not page order: sort them so pinned sections offset everything below
  ScrollTrigger.sort();
  ScrollTrigger.refresh();

  window.addEventListener("resize", () => ScrollTrigger.refresh());
})();
