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
  const soundBtn = $("#soundBtn");
  let audioOk = !!bgm && !bgm.error;
  let musicOn = false;      // actually playing
  let musicWanted = true;   // false once the visitor switches it off
  let everPlayed = false, siteOpen = false;
  const showSoundBtn = () => { if (soundBtn && everPlayed && siteOpen && audioOk) soundBtn.hidden = false; };
  const vol = { v: 0 };
  const setVolume = () => { if (bgm) bgm.volume = vol.v; };
  const fadeTo = (v, duration, done) => {
    gsap.killTweensOf(vol);
    gsap.to(vol, { v, duration, ease: "power1.inOut", onUpdate: setVolume, onComplete: done });
  };
  function setSoundUI() {
    if (!soundBtn) return;
    soundBtn.classList.toggle("is-playing", musicOn);
    soundBtn.setAttribute("aria-pressed", String(musicOn));
    $("#soundState").textContent = musicOn ? "On" : "Off";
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
    if (soundBtn && soundBtn.contains(e.target)) return; // the sound button handles its own click
    playMusic();
  }
  function disarmUnlock() { unlockEvents.forEach((t) => window.removeEventListener(t, onFirstGesture, true)); }
  bgm?.addEventListener("error", () => { audioOk = false; disarmUnlock(); if (soundBtn) soundBtn.hidden = true; });
  soundBtn?.addEventListener("click", () => (musicOn ? stopMusic() : (musicWanted = true, playMusic())));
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
    gsap.timeline()
      .to("#loaderUi", { autoAlpha: 0, y: -30, duration: 0.5, ease: "power2.in" })
      .to(".loader__cols span", { yPercent: -100, duration: 1.15, ease: "expo.inOut", stagger: 0.06 }, "-=0.05")
      .add(introHero, "-=0.8")
      .add(() => {
        loader.remove();
        document.body.classList.remove("is-loading");
        lenis?.start();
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
  gsap.from(".about__initials", {
    yPercent: 40, scale: 1.4, ease: "none",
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
  $$('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const href = a.getAttribute("href");
      e.preventDefault();
      if (href === "#") return;
      if (menuOpen) { toggleMenu(false); setTimeout(() => scrollTo(href), 500); }
      else scrollTo(href);
    });
  });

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
      cursor.classList.remove("is-hover", "is-label");
      if (withLabel) { label.textContent = withLabel.dataset.cursor; cursor.classList.add("is-label"); }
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
