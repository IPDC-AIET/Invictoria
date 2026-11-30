(function(){
if(window.__ODYN_LR__)return;
window.__ODYN_LR__=true;
var wsUrl="wss://cdn.odyn.dev/p/nh8r/live";
var retryDelay=1000;
var failures=0;
var MAX_FAILURES=50;
var HEALTHY_MS=60000;
function connect(){
var ws=new WebSocket(wsUrl);
var openedAt=0;
ws.onmessage=function(e){
var data;
try{data=JSON.parse(e.data)}catch(err){return}
if(data.type!=="change")return;
if(data.cssOnly){
var links=document.querySelectorAll('link[href*="https://cdn.odyn.dev/staging/"],link[href*="https://cdn.odyn.dev/auto/"]');
if(links.length===0){location.reload();return}
var bust="?t="+Date.now();
for(var i=0;i<links.length;i++){
(function(link){
try{
var next=link.cloneNode(true);
next.href=link.href.split("?")[0]+bust;
next.onload=function(){link.remove()};
link.parentNode.insertBefore(next,link.nextSibling);
}catch(e){}
})(links[i]);
}
return;
}
location.reload();
};
ws.onclose=function(e){
if(e&&e.code===4001)return;
if(openedAt&&Date.now()-openedAt>=HEALTHY_MS){failures=0;retryDelay=1000}
failures++;
if(failures>=MAX_FAILURES)return;
setTimeout(connect,retryDelay*(0.5+Math.random()));
retryDelay=Math.min(retryDelay*2,30000);
};
ws.onopen=function(){
openedAt=Date.now();
};
}
connect();
})();
var OdynCode = (() => {
  // odyn:/utils/config.js
  if (typeof barba === "undefined" && typeof window !== "undefined") {
    window.barba = {
      init: function(options) {
        var container = document.querySelector('[data-barba="container"]') || document.body;
        var transition = options && options.transitions && options.transitions[0];
        if (!transition || typeof transition.once !== "function") return;
        try {
          Promise.resolve(transition.once({
            next: {
              container: container,
              namespace: container.dataset.barbaNamespace || ""
            }
          })).catch(function(error) {
            console.warn("Page init failed:", error);
          });
        } catch (error) {
          console.warn("Page init failed:", error);
        }
      }
    };
  }
  if (typeof CustomEase === "undefined" && typeof window !== "undefined") {
    window.CustomEase = {
      create: function(name, ease) {
        return function(progress) { return progress; };
      }
    };
  }
  if (typeof gsap !== "undefined" && typeof CustomEase !== "undefined") {
    try { gsap.registerPlugin(CustomEase); } catch (e) {}
  }
  if (typeof CustomEase !== "undefined" && typeof CustomEase.create === "function") {
    try {
      CustomEase.create("ease-fade", "0.25, 0.1, 0.25, 1");
      CustomEase.create("ease-transition", "0.22, 1, 0.298, 0.955");
      CustomEase.create("ease-parallax", "0.73, 0.05, 0.112, 1");
      CustomEase.create("ease-in-out", "0.6738, 0, 0, 1");
      CustomEase.create("ease-menu", "0.76, 0, 0.24, 1");
    } catch (e) {}
  }
  var TIMING = {
    offset: 375,
    fast: 0.3,
    medium: 0.5,
    normal: 0.75,
    slow: 1.075,
    slower: 1.25,
    stagger: 0.05
  };
  function checkIsMobile() {
    return window.matchMedia("(max-width: 767px)").matches;
  }
  function checkIsTablet() {
    return window.matchMedia("(max-width: 991px)").matches;
  }
  var isTablet = checkIsTablet();
  var isMobile = checkIsMobile();
  function updateBreakpoints() {
    isTablet = checkIsTablet();
    isMobile = checkIsMobile();
  }
  var mm = gsap.matchMedia();
  window.pageCleanupFunctions = window.pageCleanupFunctions || /* @__PURE__ */ new Set();
  window.pageSuspendFunctions = window.pageSuspendFunctions || /* @__PURE__ */ new Set();
  function delay(n = 2e3) {
    return new Promise((done) => setTimeout(done, n));
  }

  // odyn:/utils/lenis.js
  var lenis;
  var modalLenis;
  function setModalLenis(instance) {
    modalLenis = instance;
  }
  function initLenis() {
    if (window.Webflow?.env?.("editor")) return;
    if (typeof Lenis === "undefined") return;
    if (lenis) return;
    lenis = new Lenis({
      lerp: 0.165,
      wheelMultiplier: 1.25
    });
    if (typeof ScrollTrigger !== "undefined") lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => {
      lenis?.raf(time * 1e3);
      modalLenis?.raf(time * 1e3);
    });
    gsap.ticker.lagSmoothing(0);
    document.addEventListener("click", (e) => {
      if (e.target.closest("#to-top")) {
        lenis.scrollTo(0, { duration: 1 });
        return;
      }
      const anchor = e.target.closest('a[href^="#"]');
      if (!anchor) return;
      const href = anchor.getAttribute("href");
      if (href === "#") return;
      let target;
      try {
        target = document.getElementById(decodeURIComponent(href.slice(1)));
      } catch {
        return;
      }
      if (!target) return;
      e.preventDefault();
      e.stopPropagation();
      lenis.scrollTo(target, { duration: 1.2, offset: 20 });
    }, true);
  }

  // odyn:/utils/splittext.js
  var splitConfig = {
    lines: { duration: TIMING.slow, stagger: 0.03 },
    words: { duration: 0.6, stagger: 0.06 },
    chars: { duration: 0.4, stagger: 0.01 }
  };
  var prefersReducedMotion = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  var addCleanup = (fn) => {
    window.pageCleanupFunctions || (window.pageCleanupFunctions = /* @__PURE__ */ new Set());
    window.pageCleanupFunctions.add(fn);
  };
  function createSplitText(element, options = {}) {
    if (!element) return null;
    if (element._splitInstance) {
      return { instance: element._splitInstance, type: element._splitType };
    }
    if (element.textSplit) {
      console.warn("[splittext] Remove data-split-text before using another split on this element.", element);
      return null;
    }
    if (typeof SplitText === "undefined") {
      gsap.set(element, { autoAlpha: 1 });
      return null;
    }
    gsap.registerPlugin(SplitText);
    const type = (options.type || element.dataset.splitReveal || "lines").replace(/\s/g, "");
    const wordChars = type === "words,chars";
    const splitTypes = wordChars ? "words,chars" : type === "lines" ? "lines" : type === "words" ? "lines,words" : "lines,words,chars";
    const splitInstance = SplitText.create(element, {
      autoSplit: !wordChars,
      mask: wordChars ? void 0 : "lines",
      linesClass: "line",
      wordsClass: "word",
      charsClass: "letter",
      ...wordChars ? {
        tag: "span",
        ignore: "[data-split-ignore]",
        reduceWhiteSpace: false,
        aria: element.getAttribute("aria-hidden") === "true" ? "none" : "auto"
      } : {},
      ...options,
      type: splitTypes
    });
    element._splitInstance = splitInstance;
    element._splitType = type;
    addCleanup(() => {
      splitInstance.revert();
      delete element._splitInstance;
      delete element._splitType;
    });
    gsap.set(element, { autoAlpha: 1 });
    return { instance: splitInstance, type };
  }
  function hideSplitText(splitInstance, type) {
    if (splitInstance?.[type]) {
      gsap.set(splitInstance[type], { yPercent: 150, opacity: 0 });
    }
  }
  function animateSplitText(splitInstance, type, animationConfig = {}) {
    return gsap.fromTo(splitInstance[type], { yPercent: 150, opacity: 0 }, {
      yPercent: 0,
      opacity: 1,
      ...splitConfig[type],
      ease: "ease-transition",
      immediateRender: false,
      ...animationConfig
    });
  }
  function hideWordChars(splitInstance, { wordX = 64, charX = 12 } = {}) {
    if (!splitInstance || prefersReducedMotion()) return;
    gsap.set(splitInstance.words, { x: wordX, opacity: 0 });
    gsap.set(splitInstance.chars, { x: charX });
  }
  function readEnterNumber(element, name, allowNegative = false) {
    const raw = element.getAttribute(`data-enter-${name}`);
    if (raw === null || raw.trim() === "") return void 0;
    const value = Number(raw);
    return Number.isFinite(value) && (allowNegative || value >= 0) ? value : void 0;
  }
  function prepareEnterText(container, { reducedMotion: reducedMotion2 = false } = {}) {
    if (reducedMotion2 || prefersReducedMotion()) return [];
    const entries = [];
    container.querySelectorAll('[data-enter="text"]').forEach((element) => {
      if (element.parentElement?.closest('[data-enter="text"]') || element.closest("[data-split-ignore]")) return;
      const result = createSplitText(element, { type: "words,chars" });
      if (!result) return;
      hideWordChars(result.instance, {
        wordX: readEnterNumber(element, "word-x", true),
        charX: readEnterNumber(element, "char-x", true)
      });
      const delay2 = Number(element.getAttribute("data-enter-delay") || 0);
      entries.push({
        element,
        split: result.instance,
        delay: Number.isFinite(delay2) ? Math.max(0, delay2) : 0,
        animationOptions: {
          duration: readEnterNumber(element, "word-duration"),
          charDuration: readEnterNumber(element, "char-duration"),
          wordStagger: readEnterNumber(element, "word-stagger"),
          charStagger: readEnterNumber(element, "char-stagger")
        },
        animation: null
      });
    });
    return entries;
  }
  function animateWordChars(splitInstance, {
    duration = 0.875,
    charDuration = 0.55,
    wordStagger = 0.04,
    charStagger = 0.02,
    ease = "ease-transition",
    ...timelineOptions
  } = {}) {
    if (!splitInstance) return gsap.timeline();
    if (prefersReducedMotion()) {
      gsap.set(splitInstance.words, { x: 0, opacity: 1 });
      gsap.set(splitInstance.chars, { x: 0 });
      return gsap.timeline();
    }
    const tl = gsap.timeline(timelineOptions);
    splitInstance.words.forEach((word, index) => {
      const at = index * wordStagger;
      const chars = splitInstance.chars.filter((char) => word.contains(char));
      tl.set(word, { opacity: 1, immediateRender: false }, at);
      tl.to(word, { x: 0, duration, ease }, at);
      if (chars.length) {
        tl.to(chars, { x: 0, duration: charDuration, stagger: charStagger, ease }, at);
      }
    });
    return tl;
  }
  function initSplitTextScrollReveal(container = document) {
    container.querySelectorAll('[data-split="heading"]').forEach((heading) => {
      if (heading.closest('[data-enter="text"]')) return;
      if (heading._splitScrollReveal) return;
      if (prefersReducedMotion() || typeof ScrollTrigger === "undefined") {
        gsap.set(heading, { autoAlpha: 1 });
        return;
      }
      let trigger = heading;
      const selector = heading.getAttribute("data-split-trigger");
      if (selector) {
        try {
          trigger = heading.closest(selector);
        } catch {
          trigger = null;
        }
        if (!trigger) {
          gsap.set(heading, { autoAlpha: 1 });
          console.warn("[splittext] data-split-trigger must match this element or an ancestor.", heading);
          return;
        }
      }
      const split = createSplitText(heading);
      if (!split) return;
      gsap.registerPlugin(ScrollTrigger);
      const scrollTrigger = {
        trigger,
        start: heading.getAttribute("data-split-start") || "clamp(top 80%)",
        once: true
      };
      let animation;
      if (split.type === "words,chars") {
        hideWordChars(split.instance);
        animation = animateWordChars(split.instance, { scrollTrigger });
      } else {
        hideSplitText(split.instance, split.type);
        animation = animateSplitText(split.instance, split.type, { scrollTrigger });
      }
      heading._splitScrollReveal = animation;
      addCleanup(() => {
        animation.scrollTrigger?.kill();
        animation.kill();
        delete heading._splitScrollReveal;
      });
    });
  }
  function initSplitText(container = document) {
    if (typeof SplitText === "undefined") return;
    gsap.registerPlugin(SplitText);
    container.querySelectorAll("[data-split-text]").forEach((element) => {
      if (element.closest('[data-enter="text"]')) return;
      if (element.textSplit || element._splitInstance) return;
      const split = SplitText.create(element, {
        type: "lines",
        linesClass: "lines-split",
        mask: "lines",
        autoSplit: true,
        deepSlice: true,
        ignore: ".no-split",
        onSplit: (self) => {
          element.textSplit = self;
          if (element.hasAttribute("data-animate-scroll")) {
            return gsap.fromTo(self.lines, { yPercent: 150, opacity: 0 }, {
              yPercent: 0,
              opacity: 1,
              duration: TIMING.slow,
              stagger: 0.03,
              ease: "ease-transition",
              scrollTrigger: { trigger: element, start: "clamp(top 80%)", once: true }
            });
          }
          return null;
        }
      });
      addCleanup(() => {
        split.revert();
        delete element.textSplit;
      });
    });
  }

  // odyn:/utils/lifecycle.js
  function createPageEvents() {
    const controller = new AbortController();
    window.pageCleanupFunctions.add(() => controller.abort());
    onPageSuspend(() => controller.abort());
    return {
      get disposed() {
        return controller.signal.aborted;
      },
      on(target, type, listener, options = {}) {
        target.addEventListener(type, listener, {
          ...typeof options === "boolean" ? { capture: options } : options,
          signal: controller.signal
        });
      }
    };
  }
  function onPageSuspend(callback) {
    window.pageSuspendFunctions = window.pageSuspendFunctions || /* @__PURE__ */ new Set();
    window.pageSuspendFunctions.add(callback);
  }

  // odyn:/components/iconSystem.js
  var DOT_ICON_CONFIG = {
    noiseDuration: 0.8,
    noiseTick: 0.07,
    noiseDensity: 0.5,
    settleWindow: 0.4,
    reflickerChance: 0.6,
    lockDelay: [0.12, 0.26],
    flickerFade: 0.09,
    // crossfade on transient flicker steps (0 = hard cuts)
    settleFade: 0.14,
    // fade for the final settle into accent/base
    colors: {
      base: "#EAE9E5",
      lock: "#161716",
      accent: "#FF4500"
    },
    accentRamp: ["#FFE3D6", "#FFC3A8", "#FF9466", "#FF6A33", "#FF4500", "#D63A00"]
  };
  var dotIcons = {
    arrow: "0000000,0000100,0000110,1111111,0000110,0000100,0000000",
    heart: "0110110,1111111,1111111,1111111,0111110,0011100,0001000",
    play: "0000000,0011000,0011100,0011110,0011100,0011000,0000000",
    saved: "0111110,0111110,0111110,0111110,0111110,0110110,0100010",
    person: "0011100,0011100,0011100,0111110,1011101,0010100,0010100",
    grow: "0000001,0000011,0000111,0001111,0011111,0111111,1111111",
    diamond: "0001000,0011100,0111110,1111111,0111110,0011100,0001000",
    sparkle: "1001001,0101010,0011100,1110111,0011100,0101010,1001001",
    send: "0000010,0000110,0001110,0011110,0111110,1100110,0000010",
    wave: "1000001,1100101,1100111,1101111,1111111,1111111,1111111",
    cross: "0011100,0100010,1010101,1001001,1010101,0100010,0011100",
    circle: "0111110,1000001,1011101,1010101,1011101,1000001,0111110",
    search: "0111000,1000100,1000100,1000100,0111100,0000010,0000001"
    // add patterns from the designer widget here, keyed by data-icon-generate value
  };
  var managedIcons = /* @__PURE__ */ new WeakSet();
  var initializedIcons = /* @__PURE__ */ new WeakSet();
  var entryStates = /* @__PURE__ */ new WeakMap();
  var prefersReducedMotion2 = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function trackIconWork(iconEl) {
    if (managedIcons.has(iconEl)) return;
    managedIcons.add(iconEl);
    const stop = () => {
      clearInterval(iconEl._noise);
      iconEl._noise = null;
      iconEl._tl?.kill();
      iconEl._tl = null;
      gsap.killTweensOf(iconEl._dots || []);
      iconEl._playing = false;
    };
    onPageSuspend(stop);
    window.pageCleanupFunctions.add(() => {
      stop();
      window.pageSuspendFunctions?.delete(stop);
      managedIcons.delete(iconEl);
      initializedIcons.delete(iconEl);
      if (entryStates.has(iconEl)) iconEl.removeAttribute("data-icon-entered");
      entryStates.delete(iconEl);
    });
  }
  function playIconAnimation(iconEl) {
    if (!iconEl || !wireIconEl(iconEl, iconEl.dataset.iconGenerate)) return;
    trackIconWork(iconEl);
    if (entryStates.has(iconEl)) {
      entryStates.set(iconEl, "started");
      iconEl.setAttribute("data-icon-entered", "");
    }
    playDotIconGenerate(iconEl, prefersReducedMotion2());
  }
  function prepareIconAnimation(iconEl, { reducedMotion: reducedMotion2 = false } = {}) {
    if (!iconEl || !wireIconEl(iconEl, iconEl.dataset.iconGenerate)) return false;
    if (entryStates.has(iconEl)) return true;
    trackIconWork(iconEl);
    if (reducedMotion2 || prefersReducedMotion2()) {
      entryStates.set(iconEl, "started");
      iconEl.setAttribute("data-icon-entered", "");
      setFinalState(iconEl);
    } else {
      entryStates.set(iconEl, "pending");
      iconEl.removeAttribute("data-icon-entered");
      gsap.set(iconEl._dots, { backgroundColor: DOT_ICON_CONFIG.colors.base });
    }
    return true;
  }
  function prepareEnterIcons(container, options = {}) {
    const entries = [];
    container.querySelectorAll('[data-enter="icon"][data-icon-generate]').forEach((element) => {
      if (!prepareIconAnimation(element, options)) return;
      const delay2 = Number(element.getAttribute("data-enter-delay") || 0);
      entries.push({
        element,
        at: element.getAttribute("data-enter-at")?.trim() || "icons",
        delay: Number.isFinite(delay2) ? Math.max(0, delay2) : 0
      });
    });
    return entries;
  }
  function addEnterIconAnimations(timeline, entries, { reducedMotion: reducedMotion2 = false } = {}) {
    if (!entries.length) return timeline;
    if (!("icons" in timeline.labels)) {
      timeline.addLabel("icons", timeline.labels.text ?? 0);
    }
    entries.forEach(({ element, at, delay: delay2 }) => {
      if (reducedMotion2 || prefersReducedMotion2()) {
        entryStates.set(element, "started");
        element.setAttribute("data-icon-entered", "");
        setFinalState(element);
        return;
      }
      const cue = gsap.timeline().call(playIconAnimation, [element], delay2);
      timeline.add(cue, at);
    });
    return timeline;
  }
  function prepareIconPatterns(container = document) {
    container.querySelectorAll("[data-icon-generate]").forEach((iconEl) => {
      if (wireIconEl(iconEl, iconEl.dataset.iconGenerate) && !iconEl._playing && entryStates.get(iconEl) !== "pending") setFinalState(iconEl);
    });
  }
  function initIconSystem(container = document) {
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let events;
    container.querySelectorAll("[data-icon-generate]").forEach((iconEl) => {
      if (initializedIcons.has(iconEl)) return;
      if (!wireIconEl(iconEl, iconEl.dataset.iconGenerate)) return;
      initializedIcons.add(iconEl);
      trackIconWork(iconEl);
      const isEntry = iconEl.matches('[data-enter="icon"]');
      if (isEntry) prepareIconAnimation(iconEl);
      if (!isEntry && iconEl.hasAttribute("data-scroll-icon")) {
        ScrollTrigger.create({
          trigger: iconEl,
          start: "top 100%",
          once: true,
          onEnter: () => playIconAnimation(iconEl)
        });
      } else if (!iconEl._playing && entryStates.get(iconEl) !== "pending") {
        setFinalState(iconEl);
      }
      if (canHover) {
        events || (events = createPageEvents());
        events.on(iconEl, "mouseenter", () => {
          if (entryStates.get(iconEl) !== "pending") playIconAnimation(iconEl);
        });
      }
    });
  }
  function wireIconEl(iconEl, key) {
    const pattern = dotIcons[key];
    if (!pattern) {
      console.warn(`[dot-icons] no pattern found for "${key}"`);
      return false;
    }
    const bits = pattern.replace(/,/g, "");
    const dots = iconEl._dots || Array.from(iconEl.querySelectorAll(".g_brand_dot"));
    if (bits.length !== dots.length) {
      console.warn(`[dot-icons] pattern length ${bits.length} doesn't match ${dots.length} dots in`, iconEl);
    }
    iconEl._bits = bits;
    iconEl._dots = dots;
    return true;
  }
  function setFinalState(iconEl) {
    const { colors } = DOT_ICON_CONFIG;
    iconEl._dots.forEach((dot, i) => {
      gsap.set(dot, { backgroundColor: iconEl._bits[i] === "1" ? colors.accent : colors.base });
    });
  }
  function setIconPattern(iconEl, key) {
    if (!iconEl || !key) return;
    if (iconEl.dataset.iconGenerate === key) return;
    if (!wireIconEl(iconEl, key)) return;
    iconEl.dataset.iconGenerate = key;
    if (entryStates.get(iconEl) === "pending") return;
    if (iconEl._noise) clearInterval(iconEl._noise);
    if (iconEl._tl) iconEl._tl.kill();
    iconEl._playing = false;
    playIconAnimation(iconEl);
  }
  function playDotIconGenerate(iconEl, reduceMotion) {
    if (iconEl._playing) return;
    iconEl._playing = true;
    const dots = iconEl._dots;
    const bits = iconEl._bits;
    const C = DOT_ICON_CONFIG;
    const { colors } = C;
    gsap.killTweensOf(dots);
    if (reduceMotion) {
      dots.forEach((dot, i) => {
        gsap.to(dot, {
          backgroundColor: bits[i] === "1" ? colors.accent : colors.base,
          duration: 0.25,
          ease: "none"
        });
      });
      iconEl._playing = false;
      return;
    }
    const totalFrames = Math.round(C.noiseDuration / C.noiseTick);
    let frame = 0;
    const noise = setInterval(() => {
      frame++;
      const ramp = 0.5 + frame / totalFrames * 0.5;
      dots.forEach((dot) => {
        const target = Math.random() < C.noiseDensity * ramp ? gsap.utils.random(C.accentRamp) : colors.base;
        gsap.to(dot, {
          backgroundColor: target,
          duration: C.flickerFade,
          ease: "none",
          overwrite: true
        });
      });
      if (frame >= totalFrames) {
        clearInterval(noise);
        iconEl._noise = null;
        resolve();
      }
    }, C.noiseTick * 1e3);
    iconEl._noise = noise;
    function resolve() {
      const tl = gsap.timeline({
        onComplete: () => {
          iconEl._playing = false;
          iconEl._tl = null;
        }
      });
      iconEl._tl = tl;
      dots.forEach((dot, i) => {
        const active = bits[i] === "1";
        const d = gsap.utils.random(0, C.settleWindow);
        if (active) {
          tl.to(dot, { backgroundColor: colors.lock, duration: C.flickerFade, ease: "none" }, d);
          if (Math.random() < C.reflickerChance) {
            tl.to(dot, { backgroundColor: colors.base, duration: C.flickerFade, ease: "none" }, d + 0.05);
            tl.to(dot, { backgroundColor: colors.lock, duration: C.flickerFade, ease: "none" }, d + 0.1);
          }
          tl.to(dot, {
            backgroundColor: colors.accent,
            duration: C.settleFade,
            ease: "none"
          }, d + gsap.utils.random(C.lockDelay[0], C.lockDelay[1]));
        } else {
          tl.to(dot, {
            backgroundColor: colors.base,
            duration: C.settleFade,
            ease: "none"
          }, gsap.utils.random(0, C.settleWindow * 0.5));
        }
      });
    }
  }

  // odyn:/utils/cursor.js
  function initCursor(container = document) {
    const cursor = container.querySelector("[data-cursor]");
    const cursorTextTarget = container.querySelector("[data-cursor-text-target]");
    const cursorIconTarget = cursor?.querySelector("[data-icon-generate]");
    if (!cursor || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const events = createPageEvents();
    let frameId;
    const queueUpdate = () => {
      cancelAnimationFrame(frameId);
      frameId = requestAnimationFrame(updateCursor);
    };
    const stop = () => {
      cancelAnimationFrame(frameId);
      xTo.tween.kill();
      yTo.tween.kill();
    };
    window.pageCleanupFunctions.add(stop);
    onPageSuspend(stop);
    let mouseX = 0;
    let mouseY = 0;
    let hasMouseMoved = false;
    const xTo = gsap.quickTo(cursor, "x", { duration: 0.3, ease: "ease-transition" });
    const yTo = gsap.quickTo(cursor, "y", { duration: 0.3, ease: "ease-transition" });
    function updateCursor() {
      const hoverItem = document.elementFromPoint(mouseX, mouseY)?.closest("[data-cursor-hover]");
      const rect = cursor.getBoundingClientRect();
      const isHovering = !!hoverItem;
      const isEdge = rect.right >= window.innerWidth;
      cursor.setAttribute("data-cursor", isHovering ? isEdge ? "active-edge" : "active" : "");
      if (hoverItem && cursorTextTarget) {
        const text = hoverItem.getAttribute("data-cursor-text");
        if (text) cursorTextTarget.textContent = text;
      }
      if (hoverItem && cursorIconTarget) {
        const iconKey = hoverItem.getAttribute("data-cursor-icon");
        if (iconKey) setIconPattern(cursorIconTarget, iconKey);
      }
    }
    events.on(window, "mousemove", (event) => {
      mouseX = event.clientX;
      mouseY = event.clientY;
      hasMouseMoved = true;
      xTo(mouseX);
      yTo(mouseY);
      queueUpdate();
    });
    events.on(window, "scroll", () => {
      if (!hasMouseMoved) return;
      queueUpdate();
    }, { passive: true });
    events.on(window, "mousedown", (e) => {
      if (e.button === 0) gsap.to(cursor, { scale: 0.9, duration: 0.4, ease: "ease-transition" });
    });
    events.on(window, "mouseup", (e) => {
      if (e.button === 0) gsap.to(cursor, { scale: 1, duration: 0.3, ease: "ease-transition" });
    });
  }
  function initPreviewFollower(container = document) {
    const wrappers = container.querySelectorAll("[data-follower-wrap]");
    if (!wrappers.length) return;
    const SCALE_FROM = 1.3;
    wrappers.forEach((wrap) => {
      const collection = wrap.querySelector("[data-follower-collection]");
      const items = wrap.querySelectorAll("[data-follower-item]");
      const follower = wrap.querySelector("[data-follower-cursor]");
      const followerInner = wrap.querySelector("[data-follower-cursor-inner]");
      if (!collection || !items.length || !follower || !followerInner) return;
      const mm2 = gsap.matchMedia();
      mm2.add(
        {
          motion: "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
          reduced: "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: reduce)"
        },
        (ctx) => {
          const { motion } = ctx.conditions;
          gsap.set(follower, { xPercent: -50, yPercent: -50 });
          const xTo = gsap.quickTo(follower, "x", { duration: 0.45, ease: "ease-transition" });
          const yTo = gsap.quickTo(follower, "y", { duration: 0.45, ease: "ease-transition" });
          const onMouseMove = (e) => {
            xTo(e.clientX);
            yTo(e.clientY);
          };
          const clearVisuals = () => {
            followerInner.querySelectorAll("[data-follower-visual]").forEach((el) => {
              if (el.dataset.leaving === "true") return;
              el.dataset.leaving = "true";
              if (!motion) {
                el.remove();
                return;
              }
              gsap.to(el, {
                autoAlpha: 0,
                duration: TIMING.fast,
                ease: "none",
                overwrite: "auto",
                onComplete: () => el.remove()
              });
            });
          };
          const showVisual = (item) => {
            clearVisuals();
            const source = item.querySelector("[data-follower-visual]");
            if (!source) return;
            const clone = source.cloneNode(true);
            clone.setAttribute("aria-hidden", "true");
            followerInner.appendChild(clone);
            if (!motion) {
              gsap.set(clone, { autoAlpha: 1, scale: 1 });
              return;
            }
            gsap.set(clone, {
              autoAlpha: 0,
              scale: SCALE_FROM,
              transformOrigin: "center center"
            });
            gsap.to(clone, {
              scale: 1,
              duration: TIMING.normal,
              ease: "ease-transition"
            });
            gsap.to(clone, {
              autoAlpha: 1,
              duration: TIMING.fast,
              ease: "none"
            });
          };
          const bound = [...items].map((item) => {
            const onEnter = () => showVisual(item);
            item.addEventListener("mouseenter", onEnter);
            return { item, onEnter };
          });
          const onCollectionLeave = () => clearVisuals();
          window.addEventListener("mousemove", onMouseMove);
          collection.addEventListener("mouseleave", onCollectionLeave);
          return () => {
            window.removeEventListener("mousemove", onMouseMove);
            collection.removeEventListener("mouseleave", onCollectionLeave);
            bound.forEach(({ item, onEnter }) => item.removeEventListener("mouseenter", onEnter));
            gsap.killTweensOf(followerInner.querySelectorAll("[data-follower-visual]"));
            followerInner.replaceChildren();
          };
        }
      );
      window.pageCleanupFunctions.add(() => mm2.kill());
    });
  }

  // odyn:/components/textureOverlay.js
  function initTextureOverlay(container = document) {
    var settings = {
      dotSize: 2.8,
      spacing: 4,
      opacity: 0.4,
      color: "#FEFCF6",
      pattern: "grid",
      noise: 0,
      vignette: 0.1
    };
    function seededRandom(seed) {
      var x = Math.sin(seed) * 1e4;
      return x - Math.floor(x);
    }
    function draw(ctx, width, height) {
      ctx.clearRect(0, 0, width, height);
      var cols = Math.ceil(width / settings.spacing) + 2;
      var rows = Math.ceil(height / settings.spacing) + 2;
      var cx = width / 2, cy = height / 2;
      var maxDist = Math.sqrt(cx * cx + cy * cy) || 1;
      for (var row = -1; row < rows; row++) {
        for (var col = -1; col < cols; col++) {
          var x = col * settings.spacing;
          var y = row * settings.spacing;
          if (settings.pattern === "brick" && row % 2 !== 0) x += settings.spacing / 2;
          var seed = row * 9973 + col * 7919;
          var alpha = settings.opacity;
          var r = settings.dotSize / 2;
          if (settings.noise > 0) {
            alpha *= 1 - settings.noise + settings.noise * seededRandom(seed);
            r *= 1 - settings.noise * 0.5 + settings.noise * 0.5 * seededRandom(seed + 1);
          }
          if (settings.vignette > 0) {
            var dist = Math.sqrt(Math.pow(x - cx, 2) + Math.pow(y - cy, 2)) / maxDist;
            alpha *= Math.max(0, 1 - dist * settings.vignette);
          }
          alpha = Math.max(0, Math.min(1, alpha));
          if (alpha <= 2e-3) continue;
          ctx.globalAlpha = alpha;
          ctx.fillStyle = settings.color;
          ctx.beginPath();
          ctx.arc(x, y, Math.max(0.15, r), 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    }
    function setup(canvas) {
      var ctx = canvas.getContext("2d");
      let lastWidth, lastHeight, lastDpr;
      function resize() {
        var rect = canvas.getBoundingClientRect();
        var dpr = window.devicePixelRatio || 1;
        if (rect.width === lastWidth && rect.height === lastHeight && dpr === lastDpr) return;
        lastWidth = rect.width;
        lastHeight = rect.height;
        lastDpr = dpr;
        canvas.width = Math.max(1, rect.width * dpr);
        canvas.height = Math.max(1, rect.height * dpr);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        draw(ctx, rect.width, rect.height);
      }
      window.addEventListener("resize", resize);
      const observer = window.ResizeObserver ? new ResizeObserver(resize) : null;
      observer?.observe(canvas);
      const stop = () => {
        window.removeEventListener("resize", resize);
        observer?.disconnect();
      };
      onPageSuspend(stop);
      window.pageCleanupFunctions.add(stop);
      resize();
    }
    container.querySelectorAll("canvas[data-canvas-overlay]").forEach(setup);
  }

  // odyn:/components/initVideoSetup.js
  function initLightboxPlayer(scope = document) {
    var player = scope.querySelector("[data-bunny-lightbox-init]") || document.querySelector("[data-bunny-lightbox-init]");
    if (!player) return;
    var wrapper = player.closest("[data-bunny-lightbox-status]");
    if (!wrapper) return;
    var video = player.querySelector("video");
    if (!video) return;
    const events = createPageEvents();
    let suspended = false;
    const stop = () => {
      suspended = true;
      autoStartOnReady = false;
      cancelAnimationFrame(rafId);
      clearTimeout(hoverTimer);
      video.pause();
    };
    onPageSuspend(stop);
    window.pageCleanupFunctions.add(() => {
      stop();
      delete player._applyClamp;
    });
    try {
      video.pause();
    } catch (_) {
    }
    try {
      video.removeAttribute("src");
      video.load();
    } catch (_) {
    }
    function setAttr(el, name, val) {
      var str = typeof val === "boolean" ? val ? "true" : "false" : String(val);
      if (el.getAttribute(name) !== str) el.setAttribute(name, str);
    }
    function setStatus(s) {
      setAttr(player, "data-player-status", s);
    }
    function setMutedState(v) {
      video.muted = !!v;
      setAttr(player, "data-player-muted", video.muted);
    }
    function setFsAttr(v) {
      setAttr(player, "data-player-fullscreen", !!v);
    }
    function setActivated(v) {
      setAttr(player, "data-player-activated", !!v);
    }
    if (!player.hasAttribute("data-player-activated")) setActivated(false);
    var timeline = player.querySelector("[data-player-timeline]");
    var progressBar = player.querySelector("[data-player-progress]");
    var bufferedBar = player.querySelector("[data-player-buffered]");
    var handle = player.querySelector("[data-player-timeline-handle]");
    var timeDurationEls = player.querySelectorAll("[data-player-time-duration]");
    var timeProgressEls = player.querySelectorAll("[data-player-time-progress]");
    var playerPlaceholderImg = player.querySelector(
      "[data-bunny-lightbox-placeholder]"
    );
    var updateSize = player.getAttribute("data-player-update-size");
    var autoplay = player.getAttribute("data-player-autoplay") === "true";
    var initialMuted = player.getAttribute("data-player-muted") === "true";
    var pendingPlay = false;
    video.loop = false;
    setMutedState(initialMuted);
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.playsInline = true;
    if (typeof video.disableRemotePlayback !== "undefined")
      video.disableRemotePlayback = true;
    if (autoplay) video.autoplay = false;
    var isAttached = false;
    var currentSrc = "";
    var lastPauseBy = "";
    var rafId;
    var autoStartOnReady = false;
    function setupLightboxClamp(player2, wrapper2, video2, updateSize2) {
      var calcBox = wrapper2.querySelector("[data-bunny-lightbox-calc-height]");
      if (!calcBox) return;
      function getRatio() {
        if (updateSize2 === "cover") return null;
        if (updateSize2 === "true") {
          if (video2.videoWidth && video2.videoHeight)
            return video2.videoWidth / video2.videoHeight;
          var before = player2.querySelector("[data-player-before]");
          if (before && before.style && before.style.paddingTop) {
            var pct = parseFloat(before.style.paddingTop);
            if (pct > 0) return 100 / pct;
          }
          var r = player2.getBoundingClientRect();
          if (r.height > 0) return r.width / r.height;
          return 16 / 9;
        }
        var beforeFalse = player2.querySelector("[data-player-before]");
        if (beforeFalse && beforeFalse.style && beforeFalse.style.paddingTop) {
          var pad = parseFloat(beforeFalse.style.paddingTop);
          if (pad > 0) return 100 / pad;
        }
        var rb = player2.getBoundingClientRect();
        if (rb.height > 0) return rb.width / rb.height;
        return 16 / 9;
      }
      function applyClamp() {
        if (updateSize2 === "cover") {
          calcBox.style.maxWidth = "";
          calcBox.style.maxHeight = "";
          return;
        }
        var parent = wrapper2;
        var cs = getComputedStyle(parent);
        var pt = parseFloat(cs.paddingTop) || 0;
        var pb = parseFloat(cs.paddingBottom) || 0;
        var pl = parseFloat(cs.paddingLeft) || 0;
        var pr = parseFloat(cs.paddingRight) || 0;
        var cw = parent.clientWidth - pl - pr;
        var ch = parent.clientHeight - pt - pb;
        if (cw <= 0 || ch <= 0) return;
        var ratio = getRatio();
        if (!ratio) {
          calcBox.style.maxWidth = "";
          calcBox.style.maxHeight = "";
          return;
        }
        var hIfFullWidth = cw / ratio;
        if (hIfFullWidth <= ch) {
          calcBox.style.maxWidth = "100%";
          calcBox.style.maxHeight = hIfFullWidth / ch * 100 + "%";
        } else {
          calcBox.style.maxHeight = "100%";
          calcBox.style.maxWidth = ch * ratio / cw * 100 + "%";
        }
      }
      var rafPending = false;
      function debouncedApply() {
        if (suspended || rafPending) return;
        if (wrapper2.getAttribute("data-bunny-lightbox-status") !== "active")
          return;
        rafPending = true;
        requestAnimationFrame(function() {
          rafPending = false;
          if (!suspended) applyClamp();
        });
      }
      var ro = new ResizeObserver(debouncedApply);
      ro.observe(wrapper2);
      onPageSuspend(() => ro.disconnect());
      window.pageCleanupFunctions.add(() => ro.disconnect());
      events.on(window, "resize", debouncedApply);
      events.on(window, "orientationchange", debouncedApply);
      if (updateSize2 === "true") {
        events.on(video2, "loadedmetadata", debouncedApply);
        events.on(video2, "loadeddata", debouncedApply);
        events.on(video2, "playing", debouncedApply);
      }
      player2._applyClamp = debouncedApply;
      debouncedApply();
    }
    setupLightboxClamp(player, wrapper, video, updateSize);
    function attachMediaFor(src) {
      if (currentSrc === src && isAttached) return;
      if (timeDurationEls.length) setText(timeDurationEls, "00:00");
      currentSrc = src;
      isAttached = true;
      video.preload = "metadata";
      video.src = src;
      function onReady() {
        readyIfIdle(player, pendingPlay);
        updateBeforeRatio();
        if (typeof player._applyClamp === "function") player._applyClamp();
        if (timeDurationEls.length && video.duration)
          setText(timeDurationEls, formatTime(video.duration));
        if (autoStartOnReady && wrapper.getAttribute("data-bunny-lightbox-status") === "active") {
          setStatus("loading");
          safePlay(video);
          autoStartOnReady = false;
        }
      }
      events.on(video, "loadedmetadata", onReady, { once: true });
    }
    function ensureOpenUI(isActive) {
      var state = isActive ? "active" : "not-active";
      if (wrapper.getAttribute("data-bunny-lightbox-status") !== state) {
        wrapper.setAttribute("data-bunny-lightbox-status", state);
      }
      if (isActive && typeof player._applyClamp === "function")
        player._applyClamp();
    }
    function isSameSrc(next) {
      return currentSrc && currentSrc === next;
    }
    function planOnOpen(next) {
      var same = isSameSrc(next);
      if (!same) {
        try {
          if (!video.paused && !video.ended) video.pause();
        } catch (_) {
        }
        isAttached = false;
        currentSrc = "";
        if (timeDurationEls.length) setText(timeDurationEls, "00:00");
        setActivated(false);
        setStatus("idle");
        attachMediaFor(next);
        autoStartOnReady = !!autoplay;
        pendingPlay = !!autoplay;
        return;
      }
      autoStartOnReady = !!autoplay;
      if (autoplay) {
        setStatus("loading");
        safePlay(video);
      } else {
        try {
          if (!video.paused && !video.ended) video.pause();
        } catch (_) {
        }
        setActivated(false);
        setStatus("paused");
      }
    }
    function openLightbox(src, placeholderUrl) {
      if (!src) return;
      function activate() {
        ensureOpenUI(true);
        planOnOpen(src);
      }
      if (playerPlaceholderImg && placeholderUrl) {
        var needsSwap = playerPlaceholderImg.getAttribute("src") !== placeholderUrl;
        if (needsSwap || !playerPlaceholderImg.complete || !playerPlaceholderImg.naturalWidth) {
          playerPlaceholderImg.onload = function() {
            playerPlaceholderImg.onload = null;
            activate();
          };
          playerPlaceholderImg.onerror = function() {
            playerPlaceholderImg.onerror = null;
            activate();
          };
          if (needsSwap) playerPlaceholderImg.setAttribute("src", placeholderUrl);
          else playerPlaceholderImg.dispatchEvent(new Event("load"));
        } else {
          activate();
        }
      } else {
        activate();
      }
    }
    function togglePlay() {
      if (video.paused || video.ended) {
        pendingPlay = true;
        lastPauseBy = "";
        setStatus("loading");
        safePlay(video);
      } else {
        lastPauseBy = "manual";
        video.pause();
      }
    }
    function toggleMute() {
      setMutedState(!video.muted);
    }
    events.on(player, "click", function(e) {
      var btn = e.target.closest("[data-player-control]");
      if (!btn || !player.contains(btn)) return;
      var type = btn.getAttribute("data-player-control");
      if (type === "play" || type === "pause" || type === "playpause")
        togglePlay();
      else if (type === "mute") toggleMute();
      else if (type === "fullscreen") toggleFullscreen();
    });
    function isFsActive() {
      return !!(document.fullscreenElement || document.webkitFullscreenElement);
    }
    function enterFullscreen() {
      if (player.requestFullscreen) return player.requestFullscreen();
      if (video.requestFullscreen) return video.requestFullscreen();
      if (video.webkitSupportsFullscreen && typeof video.webkitEnterFullscreen === "function")
        return video.webkitEnterFullscreen();
    }
    function exitFullscreen() {
      if (document.exitFullscreen) return document.exitFullscreen();
      if (document.webkitExitFullscreen) return document.webkitExitFullscreen();
      if (video.webkitDisplayingFullscreen && typeof video.webkitExitFullscreen === "function")
        return video.webkitExitFullscreen();
    }
    function toggleFullscreen() {
      if (isFsActive() || video.webkitDisplayingFullscreen) exitFullscreen();
      else enterFullscreen();
    }
    events.on(document, "fullscreenchange", function() {
      setFsAttr(isFsActive());
    });
    events.on(document, "webkitfullscreenchange", function() {
      setFsAttr(isFsActive());
    });
    events.on(video, "webkitbeginfullscreen", function() {
      setFsAttr(true);
    });
    events.on(video, "webkitendfullscreen", function() {
      setFsAttr(false);
    });
    function updateTimeTexts() {
      if (timeDurationEls.length)
        setText(timeDurationEls, formatTime(video.duration));
      if (timeProgressEls.length)
        setText(timeProgressEls, formatTime(video.currentTime));
    }
    events.on(video, "timeupdate", updateTimeTexts);
    events.on(video, "loadedmetadata", function() {
      updateTimeTexts();
      updateBeforeRatio();
    });
    events.on(video, "loadeddata", function() {
      updateBeforeRatio();
    });
    events.on(video, "playing", function() {
      updateBeforeRatio();
    });
    events.on(video, "durationchange", updateTimeTexts);
    function setPlayheadUI(pct) {
      if (progressBar)
        progressBar.style.transform = "translateX(" + (-100 + pct) + "%)";
      if (handle) handle.style.left = pct + "%";
      timeProgressEls.forEach(function(el) {
        el.style.left = pct + "%";
      });
    }
    function updateProgressVisuals() {
      if (!video.duration) return;
      var playedPct = video.currentTime / video.duration * 100;
      setPlayheadUI(playedPct);
    }
    function loop() {
      updateProgressVisuals();
      if (!video.paused && !video.ended) rafId = requestAnimationFrame(loop);
    }
    function updateBufferedBar() {
      if (!bufferedBar || !video.duration || !video.buffered.length) return;
      var end = video.buffered.end(video.buffered.length - 1);
      var buffPct = end / video.duration * 100;
      bufferedBar.style.transform = "translateX(" + (-100 + buffPct) + "%)";
    }
    events.on(video, "progress", updateBufferedBar);
    events.on(video, "loadedmetadata", updateBufferedBar);
    events.on(video, "durationchange", updateBufferedBar);
    events.on(video, "play", function() {
      setActivated(true);
      cancelAnimationFrame(rafId);
      loop();
      setStatus("playing");
    });
    events.on(video, "playing", function() {
      pendingPlay = false;
      setStatus("playing");
    });
    events.on(video, "pause", function() {
      pendingPlay = false;
      cancelAnimationFrame(rafId);
      updateProgressVisuals();
      setStatus("paused");
    });
    events.on(video, "waiting", function() {
      setStatus("loading");
    });
    events.on(video, "canplay", function() {
      readyIfIdle(player, pendingPlay);
    });
    events.on(video, "ended", function() {
      pendingPlay = false;
      cancelAnimationFrame(rafId);
      updateProgressVisuals();
      setActivated(false);
      video.currentTime = 0;
      if (document.fullscreenElement || document.webkitFullscreenElement || video.webkitDisplayingFullscreen) {
        if (document.exitFullscreen) document.exitFullscreen();
        else if (document.webkitExitFullscreen) document.webkitExitFullscreen();
        else if (video.webkitExitFullscreen) video.webkitExitFullscreen();
      }
      closeLightbox();
    });
    if (timeline) {
      let getFractionFromX = function(x) {
        if (!rect) rect = timeline.getBoundingClientRect();
        var f = (x - rect.left) / rect.width;
        if (f < 0) f = 0;
        if (f > 1) f = 1;
        return f;
      }, previewAtFraction = function(f) {
        if (!video.duration) return;
        var pct = f * 100;
        setPlayheadUI(pct);
        if (timeProgressEls.length)
          setText(timeProgressEls, formatTime(f * video.duration));
      }, maybeSeek = function(now) {
        if (!video.duration) return;
        if (now - lastSeekTs < seekThrottle) return;
        lastSeekTs = now;
        video.currentTime = targetTime;
      }, onPointerDown = function(e) {
        if (!video.duration) return;
        dragging = true;
        wasPlaying = !video.paused && !video.ended;
        if (wasPlaying) video.pause();
        player.setAttribute("data-timeline-drag", "true");
        rect = timeline.getBoundingClientRect();
        var f = getFractionFromX(e.clientX);
        targetTime = f * video.duration;
        previewAtFraction(f);
        maybeSeek(performance.now());
        timeline.setPointerCapture && timeline.setPointerCapture(e.pointerId);
        events.on(window, "pointermove", onPointerMove, { passive: false });
        events.on(window, "pointerup", onPointerUp, { passive: true });
        e.preventDefault();
      }, onPointerMove = function(e) {
        if (!dragging) return;
        var f = getFractionFromX(e.clientX);
        targetTime = f * video.duration;
        previewAtFraction(f);
        maybeSeek(performance.now());
        e.preventDefault();
      }, onPointerUp = function() {
        if (!dragging) return;
        dragging = false;
        player.setAttribute("data-timeline-drag", "false");
        rect = null;
        video.currentTime = targetTime;
        if (wasPlaying) safePlay(video);
        else {
          updateProgressVisuals();
          updateTimeTexts();
        }
        window.removeEventListener("pointermove", onPointerMove);
        window.removeEventListener("pointerup", onPointerUp);
      };
      var dragging = false, wasPlaying = false, targetTime = 0, lastSeekTs = 0, seekThrottle = 180, rect = null;
      events.on(window, "resize", function() {
        if (!dragging) rect = null;
      });
      events.on(timeline, "pointerdown", onPointerDown, { passive: false });
      if (handle)
        events.on(handle, "pointerdown", onPointerDown, { passive: false });
    }
    var hoverTimer;
    var hoverHideDelay = 3e3;
    function setHover(state) {
      if (player.getAttribute("data-player-hover") !== state) {
        player.setAttribute("data-player-hover", state);
      }
    }
    function scheduleHide() {
      clearTimeout(hoverTimer);
      hoverTimer = setTimeout(function() {
        setHover("idle");
      }, hoverHideDelay);
    }
    function wakeControls() {
      setHover("active");
      scheduleHide();
    }
    var isTouchDevice = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    if (!isTouchDevice) {
      events.on(player, "pointerdown", wakeControls);
    }
    events.on(document, "fullscreenchange", wakeControls);
    events.on(document, "webkitfullscreenchange", wakeControls);
    var trackingMove = false;
    function onPointerMoveGlobal(e) {
      if (isTouchDevice) return;
      var r = player.getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom)
        wakeControls();
    }
    events.on(player, "pointerenter", function() {
      if (isTouchDevice) {
        setHover("active");
        return;
      }
      wakeControls();
      if (!trackingMove) {
        trackingMove = true;
        events.on(window, "pointermove", onPointerMoveGlobal, {
          passive: true
        });
      }
    });
    events.on(player, "pointerleave", function() {
      if (isTouchDevice) return;
      setHover("idle");
      clearTimeout(hoverTimer);
      if (trackingMove) {
        trackingMove = false;
        window.removeEventListener("pointermove", onPointerMoveGlobal);
      }
    });
    function closeLightbox() {
      ensureOpenUI(false);
      var hasPlayed = false;
      try {
        if (video.played && video.played.length) {
          for (var i = 0; i < video.played.length; i++) {
            if (video.played.end(i) > 0) {
              hasPlayed = true;
              break;
            }
          }
        } else {
          hasPlayed = video.currentTime > 0;
        }
      } catch (_) {
      }
      try {
        if (!video.paused && !video.ended) video.pause();
      } catch (_) {
      }
      setActivated(false);
      setStatus(hasPlayed ? "paused" : "idle");
    }
    events.on(document, "click", function(e) {
      var openBtn = e.target.closest('[data-bunny-lightbox-control="open"]');
      if (openBtn) {
        var src = openBtn.getAttribute("data-bunny-lightbox-src") || "";
        if (!src) return;
        var imgEl = openBtn.querySelector("[data-bunny-lightbox-placeholder]");
        var placeholderUrl = imgEl ? imgEl.getAttribute("src") : "";
        openLightbox(src, placeholderUrl);
        return;
      }
      var closeBtn = e.target.closest('[data-bunny-lightbox-control="close"]');
      if (closeBtn) {
        var closeInWrapper = closeBtn.closest("[data-bunny-lightbox-status]");
        if (closeInWrapper === wrapper) closeLightbox();
        return;
      }
    });
    events.on(document, "keydown", function(e) {
      if (e.key === "Escape") closeLightbox();
    });
    function pad2(n) {
      return (n < 10 ? "0" : "") + n;
    }
    function formatTime(sec) {
      if (!isFinite(sec) || sec < 0) return "00:00";
      var s = Math.floor(sec), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
      return h > 0 ? h + ":" + pad2(m) + ":" + pad2(r) : pad2(m) + ":" + pad2(r);
    }
    function setText(nodes, text) {
      nodes.forEach(function(n) {
        n.textContent = text;
      });
    }
    function safePlay(video2) {
      if (suspended || events.disposed) return;
      var p = video2.play();
      if (p && typeof p.then === "function") p.catch(function() {
      });
    }
    function readyIfIdle(player2, pendingPlay2) {
      if (!pendingPlay2 && player2.getAttribute("data-player-activated") !== "true" && player2.getAttribute("data-player-status") === "idle") {
        player2.setAttribute("data-player-status", "ready");
      }
    }
    function updateBeforeRatio() {
      if (updateSize !== "true") return;
      var before = player.querySelector("[data-player-before]");
      if (!before) return;
      if (video.videoWidth && video.videoHeight) {
        before.style.paddingTop = video.videoHeight / video.videoWidth * 100 + "%";
        if (typeof player._applyClamp === "function") player._applyClamp();
      }
    }
  }
  function initBunnyPlayer(scope = document, { soundIntent = false } = {}) {
    const events = createPageEvents();
    let suspended = false;
    onPageSuspend(() => {
      suspended = true;
    });
    scope.querySelectorAll("[data-bunny-player-init]").forEach(function(player) {
      if (player.dataset.playerBound === "true") return;
      player.dataset.playerBound = "true";
      var video = player.querySelector(".bunny-player__video");
      if (!video) {
        delete player.dataset.playerBound;
        return;
      }
      var src = video.getAttribute("src");
      if (!src) {
        delete player.dataset.playerBound;
        return;
      }
      const stop = () => {
        io?.disconnect();
        cancelAnimationFrame(rafId);
        clearTimeout(hoverTimer);
        video.pause();
      };
      onPageSuspend(stop);
      window.pageCleanupFunctions.add(() => {
        stop();
        delete player.dataset.playerBound;
        video.setAttribute("src", src);
      });
      try {
        video.pause();
      } catch (_) {
      }
      try {
        video.removeAttribute("src");
        video.load();
      } catch (_) {
      }
      generateThumbnail(src).then(function(posterUrl) {
        if (!events.disposed && !suspended && posterUrl) video.poster = posterUrl;
      });
      function setStatus(s) {
        if (player.getAttribute("data-player-status") !== s) {
          player.setAttribute("data-player-status", s);
        }
      }
      function setMutedState(v) {
        video.muted = !!v;
        player.setAttribute("data-player-muted", video.muted ? "true" : "false");
      }
      function setFsAttr(v) {
        player.setAttribute("data-player-fullscreen", v ? "true" : "false");
      }
      function setActivated(v) {
        player.setAttribute("data-player-activated", v ? "true" : "false");
      }
      if (!player.hasAttribute("data-player-activated")) setActivated(false);
      var timeline = player.querySelector("[data-player-timeline]");
      var progressBar = player.querySelector("[data-player-progress]");
      var bufferedBar = player.querySelector("[data-player-buffered]");
      var handle = player.querySelector("[data-player-timeline-handle]");
      var timeDurationEls = player.querySelectorAll("[data-player-time-duration]");
      var timeProgressEls = player.querySelectorAll("[data-player-time-progress]");
      var updateSize = player.getAttribute("data-player-update-size");
      var lazyMode = player.getAttribute("data-player-lazy");
      var isLazyTrue = lazyMode === "true";
      var isLazyMeta = lazyMode === "meta";
      var autoplay = player.getAttribute("data-player-autoplay") === "true";
      var initialMuted = player.getAttribute("data-player-muted") === "true";
      var pendingPlay = false;
      var wantsSound = soundIntent || player.getAttribute("data-player-autoplay-sound") === "true";
      if (autoplay) {
        setMutedState(true);
        video.loop = true;
      } else {
        setMutedState(initialMuted);
      }
      if (autoplay && wantsSound) {
        events.on(video, "playing", function tryUnmute() {
          video.removeEventListener("playing", tryUnmute);
          setMutedState(false);
        }, { once: true });
      }
      video.setAttribute("muted", "");
      video.setAttribute("playsinline", "");
      video.setAttribute("webkit-playsinline", "");
      video.playsInline = true;
      if (typeof video.disableRemotePlayback !== "undefined") video.disableRemotePlayback = true;
      if (autoplay) video.autoplay = false;
      if (updateSize === "true" && !isLazyMeta) {
        if (isLazyTrue) {
        } else {
          var prev = video.preload;
          video.preload = "metadata";
          var onMeta2 = function() {
            setBeforeRatio(player, updateSize, video.videoWidth, video.videoHeight);
            video.removeEventListener("loadedmetadata", onMeta2);
            video.preload = prev || "";
          };
          events.on(video, "loadedmetadata", onMeta2, { once: true });
          video.src = src;
        }
      }
      function fetchMetaOnce() {
        getSourceMeta(src).then(function(meta) {
          if (meta.width && meta.height) setBeforeRatio(player, updateSize, meta.width, meta.height);
          if (timeDurationEls.length && isFinite(meta.duration) && meta.duration > 0) {
            setText(timeDurationEls, formatTime(meta.duration));
          }
          readyIfIdle(player, pendingPlay);
        });
      }
      var isAttached = false;
      var userInteracted = false;
      var lastPauseBy = "";
      function attachMediaOnce() {
        if (isAttached) return;
        isAttached = true;
        video.src = src;
        events.on(video, "loadedmetadata", function() {
          readyIfIdle(player, pendingPlay);
          if (updateSize === "true") setBeforeRatio(player, updateSize, video.videoWidth, video.videoHeight);
          if (timeDurationEls.length) setText(timeDurationEls, formatTime(video.duration));
        }, { once: true });
      }
      if (isLazyMeta) {
        fetchMetaOnce();
        video.preload = "none";
      } else if (isLazyTrue) {
        video.preload = "none";
      } else {
        attachMediaOnce();
      }
      function togglePlay() {
        userInteracted = true;
        if (video.paused || video.ended) {
          if ((isLazyTrue || isLazyMeta) && !isAttached) attachMediaOnce();
          pendingPlay = true;
          lastPauseBy = "";
          setStatus("loading");
          safePlay(video);
        } else {
          lastPauseBy = "manual";
          video.pause();
        }
      }
      function toggleMute() {
        video.muted = !video.muted;
        player.setAttribute("data-player-muted", video.muted ? "true" : "false");
      }
      function isFsActive() {
        return !!(document.fullscreenElement || document.webkitFullscreenElement);
      }
      function enterFullscreen() {
        if (player.requestFullscreen) return player.requestFullscreen();
        if (video.requestFullscreen) return video.requestFullscreen();
        if (video.webkitSupportsFullscreen && typeof video.webkitEnterFullscreen === "function") return video.webkitEnterFullscreen();
      }
      function exitFullscreen() {
        if (document.exitFullscreen) return document.exitFullscreen();
        if (document.webkitExitFullscreen) return document.webkitExitFullscreen();
        if (video.webkitDisplayingFullscreen && typeof video.webkitExitFullscreen === "function") return video.webkitExitFullscreen();
      }
      function toggleFullscreen() {
        if (isFsActive() || video.webkitDisplayingFullscreen) exitFullscreen();
        else enterFullscreen();
      }
      events.on(document, "fullscreenchange", function() {
        setFsAttr(isFsActive());
      });
      events.on(document, "webkitfullscreenchange", function() {
        setFsAttr(isFsActive());
      });
      events.on(video, "webkitbeginfullscreen", function() {
        setFsAttr(true);
      });
      events.on(video, "webkitendfullscreen", function() {
        setFsAttr(false);
      });
      events.on(player, "click", function(e) {
        var btn = e.target.closest("[data-player-control]");
        if (!btn || !player.contains(btn)) return;
        var type = btn.getAttribute("data-player-control");
        if (type === "play" || type === "pause" || type === "playpause") togglePlay();
        else if (type === "mute") toggleMute();
        else if (type === "fullscreen") toggleFullscreen();
      });
      function updateTimeTexts() {
        if (timeDurationEls.length) setText(timeDurationEls, formatTime(video.duration));
        if (timeProgressEls.length) setText(timeProgressEls, formatTime(video.currentTime));
      }
      events.on(video, "timeupdate", updateTimeTexts);
      events.on(video, "loadedmetadata", function() {
        updateTimeTexts();
        maybeSetRatioFromVideo(player, updateSize, video);
      });
      events.on(video, "loadeddata", function() {
        maybeSetRatioFromVideo(player, updateSize, video);
      });
      events.on(video, "playing", function() {
        maybeSetRatioFromVideo(player, updateSize, video);
      });
      events.on(video, "durationchange", updateTimeTexts);
      var rafId;
      function setPlayheadUI(pct) {
        if (progressBar) progressBar.style.transform = "translateX(" + (-100 + pct) + "%)";
        if (handle) handle.style.left = pct + "%";
        timeProgressEls.forEach(function(el) {
          el.style.left = pct + "%";
        });
      }
      function updateProgressVisuals() {
        if (!video.duration) return;
        var playedPct = video.currentTime / video.duration * 100;
        setPlayheadUI(playedPct);
      }
      function loop() {
        updateProgressVisuals();
        if (!video.paused && !video.ended) rafId = requestAnimationFrame(loop);
      }
      function updateBufferedBar() {
        if (!bufferedBar || !video.duration || !video.buffered.length) return;
        var end = video.buffered.end(video.buffered.length - 1);
        var buffPct = end / video.duration * 100;
        bufferedBar.style.transform = "translateX(" + (-100 + buffPct) + "%)";
      }
      events.on(video, "progress", updateBufferedBar);
      events.on(video, "loadedmetadata", updateBufferedBar);
      events.on(video, "durationchange", updateBufferedBar);
      events.on(video, "play", function() {
        setActivated(true);
        cancelAnimationFrame(rafId);
        loop();
        setStatus("playing");
      });
      events.on(video, "playing", function() {
        pendingPlay = false;
        setStatus("playing");
      });
      events.on(video, "pause", function() {
        pendingPlay = false;
        cancelAnimationFrame(rafId);
        updateProgressVisuals();
        setStatus("paused");
      });
      events.on(video, "waiting", function() {
        setStatus("loading");
      });
      events.on(video, "canplay", function() {
        readyIfIdle(player, pendingPlay);
      });
      events.on(video, "ended", function() {
        pendingPlay = false;
        cancelAnimationFrame(rafId);
        updateProgressVisuals();
        setStatus("paused");
        setActivated(false);
      });
      if (timeline) {
        let getFractionFromX = function(x) {
          if (!rect) rect = timeline.getBoundingClientRect();
          var f = (x - rect.left) / rect.width;
          if (f < 0) f = 0;
          if (f > 1) f = 1;
          return f;
        }, previewAtFraction = function(f) {
          if (!video.duration) return;
          var pct = f * 100;
          setPlayheadUI(pct);
          if (timeProgressEls.length) setText(timeProgressEls, formatTime(f * video.duration));
        }, maybeSeek = function(now) {
          if (!video.duration) return;
          if (now - lastSeekTs < seekThrottle) return;
          lastSeekTs = now;
          video.currentTime = targetTime;
        }, onPointerDown = function(e) {
          if (!video.duration) return;
          dragging = true;
          wasPlaying = !video.paused && !video.ended;
          if (wasPlaying) video.pause();
          player.setAttribute("data-timeline-drag", "true");
          rect = timeline.getBoundingClientRect();
          var f = getFractionFromX(e.clientX);
          targetTime = f * video.duration;
          previewAtFraction(f);
          maybeSeek(performance.now());
          timeline.setPointerCapture && timeline.setPointerCapture(e.pointerId);
          events.on(window, "pointermove", onPointerMove, { passive: false });
          events.on(window, "pointerup", onPointerUp, { passive: true });
          e.preventDefault();
        }, onPointerMove = function(e) {
          if (!dragging) return;
          var f = getFractionFromX(e.clientX);
          targetTime = f * video.duration;
          previewAtFraction(f);
          maybeSeek(performance.now());
          e.preventDefault();
        }, onPointerUp = function() {
          if (!dragging) return;
          dragging = false;
          player.setAttribute("data-timeline-drag", "false");
          rect = null;
          video.currentTime = targetTime;
          if (wasPlaying) safePlay(video);
          else {
            updateProgressVisuals();
            updateTimeTexts();
          }
          window.removeEventListener("pointermove", onPointerMove);
          window.removeEventListener("pointerup", onPointerUp);
        };
        var dragging = false, wasPlaying = false, targetTime = 0, lastSeekTs = 0, seekThrottle = 180, rect = null;
        events.on(window, "resize", function() {
          if (!dragging) rect = null;
        });
        events.on(timeline, "pointerdown", onPointerDown, { passive: false });
        if (handle) events.on(handle, "pointerdown", onPointerDown, { passive: false });
      }
      var hoverTimer;
      var hoverHideDelay = 3e3;
      function setHover(state) {
        if (player.getAttribute("data-player-hover") !== state) {
          player.setAttribute("data-player-hover", state);
        }
      }
      function scheduleHide() {
        clearTimeout(hoverTimer);
        hoverTimer = setTimeout(function() {
          setHover("idle");
        }, hoverHideDelay);
      }
      function wakeControls() {
        setHover("active");
        scheduleHide();
      }
      events.on(player, "pointerdown", wakeControls);
      events.on(document, "fullscreenchange", wakeControls);
      events.on(document, "webkitfullscreenchange", wakeControls);
      var trackingMove = false;
      function onPointerMoveGlobal(e) {
        var r = player.getBoundingClientRect();
        if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) wakeControls();
      }
      events.on(player, "pointerenter", function() {
        wakeControls();
        if (!trackingMove) {
          trackingMove = true;
          events.on(window, "pointermove", onPointerMoveGlobal, { passive: true });
        }
      });
      events.on(player, "pointerleave", function() {
        setHover("idle");
        clearTimeout(hoverTimer);
        if (trackingMove) {
          trackingMove = false;
          window.removeEventListener("pointermove", onPointerMoveGlobal);
        }
      });
      if (autoplay) {
        var io = new IntersectionObserver(function(entries) {
          entries.forEach(function(entry) {
            var inView = entry.isIntersecting && entry.intersectionRatio > 0;
            if (inView) {
              if ((isLazyTrue || isLazyMeta) && !isAttached) attachMediaOnce();
              if (video.paused) {
                lastPauseBy = "";
                pendingPlay = true;
                setStatus("loading");
                safePlay(video);
              } else {
                setStatus("playing");
              }
            } else {
              if (!video.paused && !video.ended) {
                lastPauseBy = "io";
                video.pause();
                setStatus("paused");
              }
            }
          });
        }, { threshold: 0.1 });
        io.observe(player);
      }
    });
    function pad2(n) {
      return (n < 10 ? "0" : "") + n;
    }
    function formatTime(sec) {
      if (!isFinite(sec) || sec < 0) return "00:00";
      var s = Math.floor(sec), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), r = s % 60;
      return h > 0 ? h + ":" + pad2(m) + ":" + pad2(r) : pad2(m) + ":" + pad2(r);
    }
    function setText(nodes, text) {
      nodes.forEach(function(n) {
        n.textContent = text;
      });
    }
    function safePlay(video) {
      if (suspended || events.disposed) return;
      var p = video.play();
      if (p && typeof p.then === "function") p.catch(function() {
      });
    }
    function readyIfIdle(player, pendingPlay) {
      if (!pendingPlay && player.getAttribute("data-player-activated") !== "true" && player.getAttribute("data-player-status") === "idle") {
        player.setAttribute("data-player-status", "ready");
      }
    }
    function setBeforeRatio(player, updateSize, w, h) {
      if (updateSize !== "true" || !w || !h) return;
      var before = player.querySelector("[data-player-before]");
      if (!before) return;
      before.style.paddingTop = h / w * 100 + "%";
    }
    function maybeSetRatioFromVideo(player, updateSize, video) {
      if (updateSize !== "true") return;
      var before = player.querySelector("[data-player-before]");
      if (!before) return;
      var hasPad = before.style.paddingTop && before.style.paddingTop !== "0%";
      if (!hasPad && video.videoWidth && video.videoHeight) {
        setBeforeRatio(player, updateSize, video.videoWidth, video.videoHeight);
      }
    }
    function generateThumbnail(src) {
      return new Promise(function(resolve) {
        var probe = document.createElement("video");
        probe.crossOrigin = "anonymous";
        probe.preload = "metadata";
        probe.muted = true;
        probe.playsInline = true;
        var settled = false;
        function finish(url) {
          if (settled) return;
          settled = true;
          probe.removeEventListener("loadedmetadata", onLoadedMeta);
          probe.removeEventListener("seeked", onSeeked);
          probe.removeEventListener("error", onError);
          probe.removeAttribute("src");
          probe.load();
          resolve(url);
        }
        function onLoadedMeta() {
          var target = Math.min(0.1, (probe.duration || 0) / 2);
          probe.currentTime = target;
        }
        function onSeeked() {
          try {
            var canvas = document.createElement("canvas");
            canvas.width = probe.videoWidth;
            canvas.height = probe.videoHeight;
            var ctx = canvas.getContext("2d");
            ctx.drawImage(probe, 0, 0, canvas.width, canvas.height);
            finish(canvas.toDataURL("image/jpeg", 0.7));
          } catch (err) {
            finish(null);
          }
        }
        function onError() {
          finish(null);
        }
        probe.addEventListener("loadedmetadata", onLoadedMeta, { once: true });
        probe.addEventListener("seeked", onSeeked, { once: true });
        probe.addEventListener("error", onError, { once: true });
        window.pageCleanupFunctions.add(() => finish(null));
        onPageSuspend(() => finish(null));
        probe.src = src;
      });
    }
    function getSourceMeta(src) {
      return new Promise(function(resolve) {
        var probe = document.createElement("video");
        probe.preload = "metadata";
        probe.muted = true;
        probe.src = src;
        var done = false;
        function finish(meta) {
          if (done) return;
          done = true;
          probe.removeEventListener("loadedmetadata", onMeta);
          probe.removeEventListener("error", onErr);
          probe.removeAttribute("src");
          probe.load();
          resolve(meta);
        }
        function onMeta() {
          finish({ width: probe.videoWidth || 0, height: probe.videoHeight || 0, duration: probe.duration });
        }
        function onErr() {
          finish({ width: 0, height: 0, duration: NaN });
        }
        probe.addEventListener("loadedmetadata", onMeta, { once: true });
        probe.addEventListener("error", onErr, { once: true });
        const cancel = () => finish({ width: 0, height: 0, duration: NaN });
        onPageSuspend(cancel);
        window.pageCleanupFunctions.add(cancel);
      });
    }
  }
  function initMediaSetup(scope = document) {
    initMediaSetup._cleanup?.forEach((fn) => fn());
    const cleanupFns = [];
    initMediaSetup._cleanup = cleanupFns;
    const cleanup = () => {
      cleanupFns.splice(0).forEach((fn) => fn());
      if (initMediaSetup._cleanup === cleanupFns) initMediaSetup._cleanup = null;
    };
    window.pageCleanupFunctions.add(cleanup);
    onPageSuspend(cleanup);
    const mediaElements = scope.querySelectorAll("[data-media-init]");
    if (!mediaElements.length) return;
    gsap.registerPlugin(ScrollTrigger);
    const pauseDelay = 200;
    const isHoverDevice = window.matchMedia(
      "(hover: hover) and (pointer: fine)"
    ).matches;
    mediaElements.forEach((mediaEl) => {
      const video = mediaEl.querySelector("[data-media-video-src]");
      if (!video) return;
      const mode = mediaEl.dataset.mediaMode || "autoplay";
      const touchMode = mediaEl.dataset.mediaTouchMode;
      const resetAttr = mediaEl.dataset.mediaReset;
      const pausedStatusAttr = mediaEl.dataset.mediaOnPause;
      const toggleElements = [
        ...mediaEl.querySelectorAll("[data-media-toggle]")
      ];
      const activeMode = !isHoverDevice ? touchMode || (mode === "hover" ? "autoplay" : mode) : mode;
      const shouldResetOnPause = resetAttr === "true" ? true : resetAttr === "false" ? false : activeMode === "hover";
      const pausedStatus = pausedStatusAttr === "paused" ? "paused" : "not-active";
      const clickTargets = toggleElements.length ? toggleElements : [mediaEl];
      const shouldUseClickToggle = activeMode === "click" || activeMode === "autoplay" && toggleElements.length > 0;
      let isInView = false;
      let isHovering = false;
      let hasLoaded = false;
      let hasShownFrame = false;
      let userPaused = false;
      let userActivated = false;
      let isActivated = false;
      let shouldBePlaying = false;
      let pauseTimer = null;
      const setStatus = (status) => {
        mediaEl.dataset.mediaStatus = status;
      };
      const clearPauseTimer = () => {
        clearTimeout(pauseTimer);
      };
      const addCleanup2 = (fn) => {
        cleanupFns.push(fn);
      };
      const on = (target, event, handler) => {
        target.addEventListener(event, handler);
        addCleanup2(() => target.removeEventListener(event, handler));
      };
      const playAttempt = () => {
        video.play().then(() => {
          if (shouldBePlaying) setStatus("playing");
        }).catch(() => {
        });
      };
      const loadVideo = () => {
        if (hasLoaded) return;
        const src = video.dataset.mediaVideoSrc;
        if (!src) return;
        video.muted = true;
        video.playsInline = true;
        video.loop = true;
        video.setAttribute("muted", "");
        video.setAttribute("playsinline", "");
        video.setAttribute("webkit-playsinline", "");
        video.src = src;
        video.load();
        hasLoaded = true;
      };
      const shouldResume = () => {
        if (!isInView || document.hidden) return false;
        if (activeMode === "autoplay") return !userPaused;
        if (activeMode === "click") {
          return userActivated && !userPaused;
        }
        return isHovering;
      };
      const playVideo = () => {
        if (!isInView || document.hidden) return;
        shouldBePlaying = true;
        clearPauseTimer();
        loadVideo();
        setStatus(
          hasShownFrame || video.readyState >= 3 ? "playing" : "loading"
        );
        playAttempt();
      };
      const pauseVideo = (delay2 = 0, reset = false) => {
        shouldBePlaying = false;
        clearPauseTimer();
        pauseTimer = setTimeout(() => {
          video.pause();
          if (reset) {
            video.currentTime = 0;
            hasShownFrame = false;
          }
        }, delay2);
      };
      const handleHoverIn = () => {
        if (!isInView || document.hidden) return;
        isHovering = true;
        clearPauseTimer();
        if (!video.paused) {
          shouldBePlaying = true;
          setStatus("playing");
          return;
        }
        playVideo();
      };
      const handleHoverOut = () => {
        if (!isInView) return;
        isHovering = false;
        setStatus(pausedStatus);
        pauseVideo(pauseDelay, shouldResetOnPause);
      };
      const handleClick = () => {
        if (!isInView || document.hidden) return;
        clearPauseTimer();
        if (video.paused) {
          userActivated = true;
          userPaused = false;
          playVideo();
        } else {
          userActivated = true;
          userPaused = true;
          setStatus(pausedStatus);
          pauseVideo(pauseDelay, shouldResetOnPause);
        }
      };
      const handleViewport = (inView) => {
        const wasInView = isInView;
        isInView = inView;
        if (!isActivated && isInView) {
          isActivated = true;
          if (shouldUseClickToggle) {
            clickTargets.forEach((toggleEl) => {
              on(toggleEl, "click", handleClick);
            });
          }
          if (activeMode === "hover") {
            on(mediaEl, "mouseenter", handleHoverIn);
            on(mediaEl, "mouseleave", handleHoverOut);
          }
        }
        if (isInView) {
          if (!wasInView && shouldResume()) playVideo();
        } else {
          isHovering = false;
          if (!video.paused || shouldBePlaying) pauseVideo(0, false);
        }
      };
      const handlePageVisibilityChange = () => {
        if (document.hidden) {
          if (!video.paused || shouldBePlaying) pauseVideo(0, false);
          return;
        }
        if (shouldResume()) playVideo();
      };
      setStatus("not-active");
      on(video, "playing", () => {
        hasShownFrame = true;
        if (shouldBePlaying) setStatus("playing");
      });
      on(video, "waiting", () => {
        if (shouldBePlaying && !hasShownFrame) setStatus("loading");
      });
      on(video, "canplay", () => {
        if (shouldBePlaying && isInView && !document.hidden) {
          playAttempt();
        }
      });
      on(video, "loadeddata", () => {
        if (shouldBePlaying && isInView && !document.hidden) {
          playAttempt();
        }
      });
      on(document, "visibilitychange", handlePageVisibilityChange);
      const scrollTrigger = ScrollTrigger.create({
        trigger: mediaEl,
        start: "top bottom",
        end: "bottom top",
        onToggle: (self) => handleViewport(self.isActive),
        onRefresh: (self) => handleViewport(self.isActive)
      });
      handleViewport(scrollTrigger.isActive);
      addCleanup2(() => scrollTrigger.kill());
      addCleanup2(() => {
        clearPauseTimer();
        shouldBePlaying = false;
        video.pause();
      });
    });
  }

  // odyn:/utils/utilities.js
  var responsiveScrollingInitialized = false;
  function initResponsiveScrolling() {
    if (responsiveScrollingInitialized) return;
    responsiveScrollingInitialized = true;
    let resizeTimer;
    let wasMobile = checkIsMobile();
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        updateBreakpoints();
        const nowMobile = checkIsMobile();
        if (wasMobile !== nowMobile) {
          wasMobile = nowMobile;
          initLenis();
          ScrollTrigger.refresh();
        }
      }, 150);
    });
  }
  function initDisplayCount(container = document) {
    const countGroups = container.querySelectorAll("[data-count-group]");
    if (!countGroups.length) return;
    countGroups.forEach((group) => {
      const name = group.dataset.countGroup;
      const count = group.querySelectorAll("[data-count-item]").length;
      const displays = container.querySelectorAll(
        `[data-count-display="${name}"]`
      );
      displays.forEach((display) => {
        display.textContent = `0${count}`;
      });
    });
  }
  function initDynamicFooter(container = document) {
    const currentYear = (/* @__PURE__ */ new Date()).getFullYear();
    container.querySelectorAll("[data-footer-year]").forEach((el) => {
      el.textContent = currentYear;
    });
    const TZ = "Asia/Kolkata";
    function getVNDate() {
      return new Date((/* @__PURE__ */ new Date()).toLocaleString("en-US", { timeZone: TZ }));
    }
    function updateDate() {
      const footerDateElements = container.querySelectorAll("[data-footer-date]");
      if (!footerDateElements.length) return;
      const now = /* @__PURE__ */ new Date();
      const dayName = now.toLocaleDateString("en-US", {
        weekday: "long",
        timeZone: TZ
      });
      const monthAbbr = now.toLocaleDateString("en-US", {
        month: "short",
        timeZone: TZ
      });
      const day = new Intl.DateTimeFormat("en-US", { day: "numeric", timeZone: TZ }).format(now);
      const dateString = `${dayName}, ${monthAbbr} ${day} (UTC+05:30)`;
      footerDateElements.forEach((el) => {
        el.textContent = dateString;
      });
    }
    function updateLocationTime() {
      const footerTimeElements = container.querySelectorAll("[data-footer-time]");
      if (!footerTimeElements.length) return;
      const now = /* @__PURE__ */ new Date();
      const timeString = now.toLocaleTimeString("en-US", {
        hour12: true,
        hour: "2-digit",
        minute: "2-digit",
        timeZone: TZ
      });
      const period = timeString.match(/AM|PM/)?.[0] ?? "";
      const timePart = timeString.replace(/[\s\u202f]*(AM|PM)/, "").trim();
      const [hours, minutes] = timePart.split(":");
      footerTimeElements.forEach((element) => {
        element.innerHTML = `${hours}<span class="blinking-colon">:</span>${minutes}<span class="footer_time_period">${period}</span>`;
      });
    }
    updateDate();
    updateLocationTime();
    const intervalId = setInterval(() => {
      updateDate();
      updateLocationTime();
    }, 1e3);
    window.pageCleanupFunctions.add(() => clearInterval(intervalId));
    onPageSuspend(() => clearInterval(intervalId));
  }
  function initTextLink(container = document) {
    const buttons = container.querySelectorAll("[data-button-032]");
    if (buttons.length === 0) return;
    buttons.forEach((element) => {
      const text = element.querySelector("[data-button-032-text]");
      const icon = element.querySelector("[data-button-032-icon]");
      if (!text) return;
      if (typeof SplitText !== "undefined") {
        const splitText = new SplitText(text, {
          type: "chars",
          tag: "span",
          charsClass: "button-032__split-char",
          propIndex: true
        });
        window.pageCleanupFunctions.add(() => splitText.revert());
        gsap.set(splitText.chars, { display: "inline-block" });
      } else {
        // Fallback: manually split characters if SplitText CDN is unavailable
        const originalText = text.textContent;
        text.innerHTML = "";
        const chars = [];
        for (let i = 0; i < originalText.length; i++) {
          const span = document.createElement("span");
          span.className = "button-032__split-char";
          span.style.setProperty("--char", i);
          span.style.display = "inline-block";
          span.textContent = originalText[i] === " " ? "\u00A0" : originalText[i];
          text.appendChild(span);
          chars.push(span);
        }
        window.pageCleanupFunctions.add(() => {
          text.textContent = originalText;
        });
      }
      if (!icon) return;
      const charCount = text.querySelectorAll(".button-032__split-char").length;
      const iconIsBeforeText = !!(icon.compareDocumentPosition(text) & Node.DOCUMENT_POSITION_FOLLOWING);
      const index = iconIsBeforeText ? 0 : charCount + 1;
      icon.style.setProperty("--index", index);
      element.style.setProperty("--button-032-index-offset", "0");
    });
  }
  function initNumberOdometer(container = document) {
    const prefersReducedMotion4 = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const initFlag = "data-odometer-initialized";
    const activeTweens = /* @__PURE__ */ new WeakMap();
    const defaults = {
      duration: 1.8,
      ease: "ease-in-out",
      elementStagger: 0.4,
      digitStagger: 0.08,
      revealDuration: 1.25,
      revealEase: "ease-transition",
      triggerStart: "top 80%",
      staggerOrder: "left",
      digitCycles: 3
    };
    container.querySelectorAll("[data-odometer-group]").forEach((group) => {
      if (group.hasAttribute(initFlag)) return;
      group.setAttribute(initFlag, "");
      const elements = Array.from(group.querySelectorAll("[data-odometer-element]"));
      if (!elements.length || prefersReducedMotion4) return;
      const staggerOrder = group.getAttribute("data-odometer-stagger-order") || defaults.staggerOrder;
      const triggerStart = group.getAttribute("data-odometer-trigger-start") || defaults.triggerStart;
      const elementStagger = parseFloat(group.getAttribute("data-odometer-stagger")) || defaults.elementStagger;
      const elementData = elements.map((el) => {
        const originalText = el.textContent.trim();
        const hasExplicitStart = el.hasAttribute("data-odometer-start");
        const startValue = parseFloat(el.getAttribute("data-odometer-start")) || 0;
        const duration = parseFloat(el.getAttribute("data-odometer-duration")) || defaults.duration;
        const step = getLineHeightRatio(el);
        let segments = parseSegments(originalText);
        segments = mapStartDigits(segments, startValue);
        segments = markHiddenSegments(segments, startValue);
        const grow = shouldGrow(el, hasExplicitStart, startValue, segments);
        const { rollers, revealEls } = buildRollerDOM(el, segments, step, grow);
        const fontSize = parseFloat(getComputedStyle(el).fontSize);
        const revealData = revealEls.map((revealEl) => {
          const widthEm = revealEl.offsetWidth / fontSize;
          gsap.set(revealEl, { width: 0, overflow: "hidden" });
          return { el: revealEl, widthEm };
        });
        return { el, rollers, duration, step, revealData, originalText };
      });
      const ordered = applyStaggerOrder(elementData, staggerOrder);
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: group,
          start: triggerStart,
          once: true
        },
        onComplete() {
          elementData.forEach(({ el, originalText, step }) => {
            cleanupElement(el, originalText);
          });
        }
      });
      ordered.forEach((data, orderIdx) => {
        const { rollers, duration, step, revealData } = data;
        const offset = orderIdx * elementStagger;
        revealData.forEach(({ el, widthEm }) => {
          tl.to(el, {
            width: widthEm + "em",
            opacity: 1,
            duration: defaults.revealDuration,
            ease: defaults.revealEase
          }, offset);
        });
        rollers.forEach(({ roller, targetPos }, digitIdx) => {
          const reversedIdx = rollers.length - 1 - digitIdx;
          tl.to(roller, {
            y: -targetPos * step + "em",
            duration,
            ease: defaults.ease,
            force3D: true
          }, offset + reversedIdx * defaults.digitStagger);
        });
      });
    });
    return function updateOdometer(el, newText, options = {}) {
      const currentText = el.textContent.trim();
      if (currentText === newText) return;
      const duration = options.duration || defaults.duration;
      const ease = options.ease || defaults.ease;
      const step = getLineHeightRatio(el);
      const existing = activeTweens.get(el);
      if (existing) {
        existing.kill();
        gsap.set(el, { clearProps: "width,overflow" });
      }
      const fontSize = parseFloat(getComputedStyle(el).fontSize);
      const oldWidthEm = el.getBoundingClientRect().width / fontSize;
      const startSegments = parseSegments(currentText);
      const startDigitsStr = startSegments.filter((s) => s.type === "digit").map((s) => s.char).join("");
      const startValue = parseInt(startDigitsStr, 10) || 0;
      let segments = parseSegments(newText);
      segments = mapStartDigits(segments, startValue);
      segments = markHiddenSegments(segments, startValue);
      const { rollers, revealEls } = buildRollerDOM(el, segments, step, true);
      const newWidthEm = el.getBoundingClientRect().width / fontSize;
      const widthChanged = Math.abs(oldWidthEm - newWidthEm) > 0.01;
      if (widthChanged) {
        gsap.set(el, { width: oldWidthEm + "em", overflow: "hidden" });
      }
      const tl = gsap.timeline({
        onComplete() {
          cleanupElement(el, newText);
          activeTweens.delete(el);
        }
      });
      activeTweens.set(el, tl);
      if (widthChanged) {
        tl.to(el, {
          width: newWidthEm + "em",
          duration: defaults.revealDuration,
          ease: defaults.revealEase
        }, 0);
      }
      revealEls.forEach((revealEl) => {
        if (revealEl.getAttribute("data-odometer-part") === "static") {
          tl.to(revealEl, { opacity: 1, duration: 0.2 }, 0);
        }
      });
      rollers.forEach(({ roller, targetPos }, digitIdx) => {
        const reversedIdx = rollers.length - 1 - digitIdx;
        tl.to(roller, {
          y: -targetPos * step + "em",
          duration,
          ease,
          force3D: true
        }, reversedIdx * defaults.digitStagger);
      });
    };
    function getLineHeightRatio(el) {
      const cs = getComputedStyle(el);
      const lh = cs.lineHeight;
      if (lh === "normal") return 1.2;
      return parseFloat(lh) / parseFloat(cs.fontSize);
    }
    function parseSegments(text) {
      return [...text].map((char) => ({
        type: /\d/.test(char) ? "digit" : "static",
        char
      }));
    }
    function mapStartDigits(segments, startValue) {
      const digitSlots = segments.filter((s) => s.type === "digit");
      const padded = String(Math.floor(Math.abs(startValue))).padStart(digitSlots.length, "0").slice(-digitSlots.length);
      let di = 0;
      return segments.map(
        (s) => s.type === "digit" ? { ...s, startDigit: parseInt(padded[di++], 10) } : s
      );
    }
    function markHiddenSegments(segments, startValue) {
      const totalDigits = segments.filter((s) => s.type === "digit").length;
      const absStart = Math.floor(Math.abs(startValue));
      const startDigitCount = absStart === 0 ? 1 : String(absStart).length;
      const leadingZeros = Math.max(0, totalDigits - startDigitCount);
      if (leadingZeros === 0) return segments;
      let digitsSeen = 0;
      let firstDigitSeen = false;
      let prevDigitHidden = false;
      return segments.map((seg) => {
        if (seg.type === "digit") {
          firstDigitSeen = true;
          const hidden2 = digitsSeen < leadingZeros;
          prevDigitHidden = hidden2;
          digitsSeen++;
          return { ...seg, hidden: hidden2 };
        }
        const hidden = firstDigitSeen && prevDigitHidden;
        return { ...seg, hidden };
      });
    }
    function shouldGrow(el, hasExplicitStart, startValue, segments) {
      if (el.hasAttribute("data-odometer-grow")) {
        return el.getAttribute("data-odometer-grow") !== "false";
      }
      if (!hasExplicitStart) return false;
      const absStart = Math.floor(Math.abs(startValue));
      const startDigitCount = absStart === 0 ? 1 : String(absStart).length;
      const endDigitCount = segments.filter((s) => s.type === "digit").length;
      return startDigitCount < endDigitCount;
    }
    function buildRollerDOM(el, segments, step, grow) {
      el.innerHTML = "";
      el.style.height = "";
      const rollers = [];
      const revealEls = [];
      const totalCells = 10 * defaults.digitCycles;
      segments.forEach((seg) => {
        if (seg.type === "static") {
          const span = document.createElement("span");
          span.setAttribute("data-odometer-part", "static");
          span.style.height = step + "em";
          span.style.lineHeight = step;
          span.textContent = seg.char;
          el.appendChild(span);
          if (grow && seg.hidden) {
            gsap.set(span, { opacity: 0 });
            revealEls.push(span);
          }
          return;
        }
        const mask = document.createElement("span");
        mask.setAttribute("data-odometer-part", "mask");
        mask.style.height = step + "em";
        mask.style.lineHeight = step;
        const roller = document.createElement("span");
        roller.setAttribute("data-odometer-part", "roller");
        roller.style.lineHeight = step;
        const digits = [];
        for (let d = 0; d < totalCells; d++) {
          digits.push(d % 10);
        }
        roller.textContent = digits.join("\n");
        mask.appendChild(roller);
        el.appendChild(mask);
        const startDigit = seg.startDigit || 0;
        const isReveal = grow && seg.hidden;
        gsap.set(roller, { y: isReveal ? step + "em" : -startDigit * step + "em" });
        const endDigit = parseInt(seg.char, 10);
        const targetPos = endDigit > startDigit ? endDigit : 10 + endDigit;
        rollers.push({ roller, targetPos });
        if (isReveal) revealEls.push(mask);
      });
      return { rollers, revealEls };
    }
    function cleanupElement(el, originalText) {
      el.style.overflow = "";
      el.style.height = "";
      const digits = [...originalText].filter((c) => /\d/.test(c));
      let di = 0;
      el.querySelectorAll('[data-odometer-part="mask"]').forEach((mask) => {
        const roller = mask.querySelector('[data-odometer-part="roller"]');
        if (roller) roller.remove();
        mask.textContent = digits[di++] || "";
        mask.style.opacity = "";
        mask.style.overflow = "";
      });
      el.querySelectorAll('[data-odometer-part="static"]').forEach((stat) => {
        stat.style.opacity = "";
      });
    }
    function recalcOnResize() {
      container.querySelectorAll("[data-odometer-element]").forEach((el) => {
        const running = activeTweens.get(el);
        if (running) {
          running.progress(1);
          activeTweens.delete(el);
        }
        const hasRollers = el.querySelector('[data-odometer-part="roller"]');
        if (hasRollers) {
          const step = getLineHeightRatio(el);
          el.querySelectorAll('[data-odometer-part="mask"]').forEach((mask) => {
            mask.style.height = step + "em";
            mask.style.lineHeight = step;
          });
          el.querySelectorAll('[data-odometer-part="roller"]').forEach((roller) => {
            roller.style.lineHeight = step;
          });
          el.querySelectorAll('[data-odometer-part="static"]').forEach((stat) => {
            stat.style.lineHeight = step;
          });
        }
      });
      ScrollTrigger.refresh();
    }
    let resizeTimer;
    let lastWidth = window.innerWidth;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (window.innerWidth === lastWidth) return;
        lastWidth = window.innerWidth;
        recalcOnResize();
      }, 250);
    });
    function applyStaggerOrder(items, order) {
      const arr = [...items];
      if (order === "right") return arr.reverse();
      if (order === "random") return shuffleArray(arr);
      return arr;
    }
    function shuffleArray(arr) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr;
    }
  }
  function initAnalogClock(container = document) {
    const clocks = container.querySelectorAll("[data-analog-clock-init]");
    if (!clocks.length) return;
    const defaultTimezone = "Asia/Kolkata";
    clocks.forEach((clock) => {
      const timezone = clock.getAttribute("data-analog-clock-init") || defaultTimezone;
      const hourHand = clock.querySelector("[data-analog-clock-hour]");
      const minuteHand = clock.querySelector("[data-analog-clock-minute]");
      const secondHand = clock.querySelector("[data-analog-clock-second]");
      const formatter = new Intl.DateTimeFormat("en-US", {
        timeZone: timezone,
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
      });
      let frameId;
      let stopped = false;
      let previousSecond;
      let secondRotation;
      function updateClock() {
        if (stopped) return;
        const now = /* @__PURE__ */ new Date();
        const parts = Object.fromEntries(
          formatter.formatToParts(now).map((part) => [part.type, part.value])
        );
        const hours = Number(parts.hour);
        const minutes = Number(parts.minute);
        const seconds = Number(parts.second);
        const milliseconds = now.getMilliseconds();
        const smoothSeconds = seconds + milliseconds / 1e3;
        const smoothMinutes = minutes + smoothSeconds / 60;
        const smoothHours = hours % 12 + smoothMinutes / 60;
        if (hourHand) hourHand.style.transform = `rotate(${smoothHours * 30}deg)`;
        if (minuteHand) minuteHand.style.transform = `rotate(${smoothMinutes * 6}deg)`;
        if (secondHand && seconds !== previousSecond) {
          if (previousSecond === void 0) {
            secondRotation = seconds * 6;
            secondHand.style.transition = "none";
            secondHand.style.transform = `rotate(${secondRotation}deg)`;
            secondHand.offsetHeight;
            secondHand.style.transition = "";
          } else {
            secondRotation += 6;
            secondHand.style.transform = `rotate(${secondRotation}deg)`;
          }
          previousSecond = seconds;
        }
        frameId = requestAnimationFrame(updateClock);
      }
      updateClock();
      const stop = () => {
        stopped = true;
        cancelAnimationFrame(frameId);
      };
      onPageSuspend(stop);
      window.pageCleanupFunctions.add(stop);
    });
  }
  function initImageCycler(container, {
    itemSelector = null,
    // omit for a flat list ΓÇö container itself becomes the "item"
    imageSelector,
    mode = "scroll",
    // "scroll" | "hover"
    interval = 500,
    // scroll mode
    hoverInterval = 350,
    // hover mode
    startImmediately = false,
    smooth = false
  } = {}) {
    if (!container) return;
    const items = itemSelector ? container.querySelectorAll(itemSelector) : [container];
    if (!items.length) return;
    const loops = [];
    items.forEach((item) => {
      const images = item.querySelectorAll(imageSelector);
      if (!images.length) return;
      let currentIndex = 0;
      let cycleInterval;
      images.forEach((image, index) => {
        gsap.set(image, {
          opacity: index === 0 ? 1 : 0,
          scale: smooth ? 1 : 1,
          zIndex: index === 0 ? 2 : 1
        });
      });
      function step() {
        if (images.length <= 1) return;
        const prevIndex = currentIndex;
        currentIndex = (currentIndex + 1) % images.length;
        if (smooth) {
          const prevImg = images[prevIndex];
          const nextImg = images[currentIndex];
          gsap.set(prevImg, { zIndex: 1 });
          gsap.set(nextImg, { zIndex: 2, opacity: 0, scale: 1.08 });
          gsap.to(nextImg, {
            opacity: 1,
            scale: 1,
            duration: 0.95,
            ease: "power2.out",
            overwrite: "auto"
          });
          gsap.to(prevImg, {
            opacity: 0,
            duration: 0.95,
            ease: "power2.inOut",
            overwrite: "auto"
          });
        } else {
          gsap.set(images[prevIndex], { opacity: 0 });
          gsap.set(images[currentIndex], { opacity: 1 });
        }
      }
      function start({ immediate = false } = {}) {
        if (cycleInterval || images.length <= 1) return;
        if (immediate) step();
        cycleInterval = setInterval(
          step,
          mode === "hover" ? hoverInterval : interval
        );
      }
      function stop() {
        clearInterval(cycleInterval);
        cycleInterval = null;
      }
      loops.push({ item, start, stop });
    });
    if (!loops.length) return;
    const mm2 = gsap.matchMedia();
    const stopAll = () => loops.forEach((l) => l.stop());
    onPageSuspend(stopAll);
    if (mode === "hover") {
      mm2.add("(hover: hover) and (pointer: fine)", () => {
        const bound = loops.map((l) => {
          const onEnter = () => l.start({ immediate: true });
          const onLeave = () => l.stop();
          l.item.addEventListener("mouseenter", onEnter);
          l.item.addEventListener("mouseleave", onLeave);
          return { l, onEnter, onLeave };
        });
        return () => {
          bound.forEach(({ l, onEnter, onLeave }) => {
            l.item.removeEventListener("mouseenter", onEnter);
            l.item.removeEventListener("mouseleave", onLeave);
            l.stop();
          });
        };
      });
    } else {
      mm2.add("(prefers-reduced-motion: no-preference)", () => {
        const startAll = () => loops.forEach((loop) => loop.start());
        const trigger = ScrollTrigger.create({
          trigger: container,
          start: "top bottom",
          end: "bottom top",
          onEnter: startAll,
          onLeave: stopAll,
          onEnterBack: startAll,
          onLeaveBack: stopAll
        });
        if (startImmediately) startAll();
        return () => {
          stopAll();
          trigger.kill();
        };
      });
    }
    window.pageCleanupFunctions.add(() => {
      stopAll();
      mm2.kill();
    });
  }
  function initBasicFunctions(container = document) {
    initImageCycler(container.querySelector(".g_footer_inner"), {
      itemSelector: ".button-032",
      imageSelector: ".button-032__image",
      mode: "hover"
    });
    initCursor(container);
    initResponsiveScrolling();
    initDynamicFooter(container);
    initTextureOverlay(container);
    initIconSystem(container);
    initNumberOdometer(container);
    initAnalogClock(container);
    const events = createPageEvents();
    document.fonts.ready.then(function() {
      if (!events.disposed) initTextLink(container);
    });
    initMediaSetup(container);
  }

  // odyn:/utils/soundIntent.js
  var pending = false;
  function requestSoundOnNextLoad() {
    pending = true;
  }
  function consumeSoundIntent() {
    const was = pending;
    pending = false;
    return was;
  }

  // odyn:/components/scrollAnimations.js
  function initScrollTriggerAnimations(container = document) {
    function initNavbarBg() {
      const NAV_BG_THRESHOLD = 200;
      const bg = container.querySelector(".navbar_bg");
      if (!bg) return;
      const mm2 = gsap.matchMedia();
      mm2.add(
        {
          motion: "(prefers-reduced-motion: no-preference)",
          reduced: "(prefers-reduced-motion: reduce)"
        },
        (ctx) => {
          const { motion } = ctx.conditions;
          gsap.set(bg, {
            transformOrigin: "top center",
            scaleY: motion ? 1.07 : 1,
            autoAlpha: 0
          });
          const tl = gsap.timeline({ paused: true });
          if (motion) {
            tl.to(bg, {
              scaleY: 1,
              duration: TIMING.normal,
              ease: "ease-transition"
            }).to(
              bg,
              {
                autoAlpha: 1,
                duration: TIMING.fast,
                ease: "none"
              },
              0
            );
          } else {
            tl.to(bg, {
              autoAlpha: 1,
              duration: TIMING.fast,
              ease: "none"
            });
          }
          const trigger = ScrollTrigger.create({
            start: NAV_BG_THRESHOLD,
            end: () => ScrollTrigger.maxScroll(window),
            onEnter: () => tl.timeScale(1).play(),
            onLeaveBack: () => tl.timeScale(1.4).reverse()
          });
          return () => {
            tl.kill();
            trigger.kill();
          };
        }
      );
      window.pageCleanupFunctions.add(() => mm2.kill());
    }
    function initFooterParallax() {
      container.querySelectorAll("[data-footer-parallax]").forEach((el) => {
        const tl = gsap.timeline({
          scrollTrigger: {
            trigger: el,
            start: "clamp(top bottom)",
            end: "clamp(top 20%)",
            scrub: true
          }
        });
        const inner = el.querySelector("[data-footer-parallax-inner]");
        const dark = el.querySelector("[data-footer-parallax-dark]");
        if (inner) {
          tl.from(inner, {
            yPercent: -25,
            ease: "linear"
          });
        }
        if (dark) {
          tl.from(dark, {
            opacity: 0.5,
            ease: "linear"
          }, "<");
        }
      });
    }
    function initFooterNavAnimation() {
      const navbar = container.querySelector(".navbar_wrap");
      const footer = container.querySelector(".g_footer_wrap");
      if (!navbar || !footer) return;
      let navHidden = null;
      const setNavHidden = (hide) => {
        if (hide === navHidden) return;
        navHidden = hide;
        gsap.to(navbar, {
          opacity: hide ? 0 : 1,
          pointerEvents: hide ? "none" : "auto",
          duration: 0.4,
          ease: "power2.out",
          overwrite: true
        });
      };
      const sync = (self) => setNavHidden(self.isActive && self.start > 0);
      const trigger = ScrollTrigger.create({
        trigger: footer,
        start: "top bottom",
        onToggle: sync,
        onRefresh: sync
      });
      sync(trigger);
    }
    initFooterNavAnimation();
    initFooterParallax();
  }
  function initHomeScroll(scope = document) {
    const mm2 = gsap.matchMedia();
    window.pageCleanupFunctions.add(() => mm2.kill());
    function initServicesParallax() {
      const container = scope.querySelector(".services_home_proof");
      if (!container) return;
      const items = gsap.utils.toArray(".services_bottom_carousel", container);
      if (!items.length) return;
      gsap.to(items, {
        xPercent: -40,
        ease: "none",
        // scrub already maps progress 1:1 to scroll ΓÇö an eased curve here would double-ease and lag behind the scrollbar
        scrollTrigger: {
          trigger: container,
          start: "top bottom",
          // parallax begins as soon as container enters viewport
          end: "bottom top",
          // ends once it fully exits
          scrub: true
        }
      });
    }
    initServicesParallax();
    function initProjectsIndexSync() {
      const wrap = scope.querySelector(".projects_home_contain");
      if (!wrap) return;
      const contentContainer = wrap.querySelector(".projects_home_list");
      const items = gsap.utils.toArray(".projects_home_item", wrap);
      const videos = gsap.utils.toArray(".projects_home_video", wrap);
      const videoEls = videos.map((v) => v.querySelector("video"));
      const overlays = videos.map((v) => v.querySelector(".projects_home_overlay"));
      if (!items.length || !videos.length) return;
      if (items.length !== videos.length) {
        console.warn(`[projects-sync] ${items.length} items vs ${videos.length} videos \u2014 index matching will drift if these aren't bound to the same collection order.`);
      }
      const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const INACTIVE_OPACITY = 0.225;
      const INACTIVE_SCALE = 0.97;
      const EXIT_Y = -64;
      const LEAD_Y = 48;
      const DESC_Y = 32;
      const RESULT_Y = 20;
      let activeIndex = 0;
      const triggers = [];
      function itemTargets(item) {
        return {
          lead: [item.querySelector(".projects_home_logo-visual"), item.querySelector(".projects_home_title")].filter(Boolean),
          description: item.querySelector(".projects_home_description"),
          results: item.querySelectorAll(".projects_home_results-contain")
        };
      }
      function allTargets(item) {
        const { lead, description, results } = itemTargets(item);
        return [...lead, description, ...results].filter(Boolean);
      }
      function killItemTween(item) {
        if (item._tl) item._tl.kill();
      }
      function animateItemOut(item) {
        killItemTween(item);
        const targets = allTargets(item);
        const tl = gsap.timeline();
        item._tl = tl;
        tl.to(targets, {
          y: EXIT_Y,
          duration: TIMING.fast,
          ease: "ease-transition"
        }, 0).to(targets, {
          autoAlpha: 0,
          duration: 0.2,
          ease: "ease-transition"
        }, 0).set(targets, { y: 0 });
        return tl;
      }
      function animateItemIn(item, direction) {
        const { lead, description, results } = itemTargets(item);
        const tl = gsap.timeline();
        item._tl = tl;
        tl.fromTo(lead, {
          y: LEAD_Y
        }, {
          y: 0,
          duration: TIMING.normal,
          ease: "ease-transition",
          stagger: 0.04
        }, 0).to(lead, {
          autoAlpha: 1,
          duration: 0,
          stagger: 0.04
        }, 0);
        if (description) {
          tl.fromTo(description, {
            y: DESC_Y
          }, {
            y: 0,
            duration: TIMING.normal,
            ease: "ease-transition"
          }, 0.06).to(description, {
            autoAlpha: 1,
            duration: 0
          }, 0.06);
        }
        if (results.length) {
          tl.fromTo(results, {
            y: RESULT_Y
          }, {
            y: 0,
            duration: TIMING.normal,
            ease: "ease-transition",
            stagger: 0.05
          }, 0.12).to(results, {
            autoAlpha: 1,
            duration: 0,
            stagger: 0.05
          }, 0.12);
        }
        return tl;
      }
      gsap.set(items, { autoAlpha: 1 });
      items.forEach((item, i) => {
        gsap.set(allTargets(item), { autoAlpha: i === 0 ? 1 : 0, y: 0 });
      });
      gsap.set(videos, {
        opacity: INACTIVE_OPACITY,
        scale: reduceMotion ? 1 : INACTIVE_SCALE,
        transformOrigin: "right center"
      });
      gsap.set(videos[0], { opacity: 1, scale: 1 });
      gsap.set(overlays.filter(Boolean), { opacity: 1 });
      if (overlays[0]) gsap.set(overlays[0], { opacity: 0 });
      items.forEach((el, i) => el.setAttribute("aria-hidden", i === 0 ? "false" : "true"));
      videos[0].classList.add("is-active");
      videoEls.forEach((videoEl, i) => {
        if (!videoEl) return;
        if (i === 0) {
          videoEl.play().catch(() => {
          });
        } else {
          videoEl.pause();
        }
      });
      gsap.set(contentContainer, { autoAlpha: 0 });
      const revealTween = gsap.fromTo(
        contentContainer,
        { autoAlpha: 0 },
        {
          autoAlpha: 1,
          ease: "none",
          scrollTrigger: {
            trigger: wrap,
            start: "top 60%",
            end: "top 40%",
            scrub: true
          }
        }
      );
      function setActive(index, direction = 1) {
        if (index === activeIndex || !items[index]) return;
        const prevIndex = activeIndex;
        activeIndex = index;
        const outgoingItem = items[prevIndex];
        const incomingItem = items[index];
        const outgoingVideo = videos[prevIndex];
        const incomingVideo = videos[index];
        const outgoingVideoEl = videoEls[prevIndex];
        const incomingVideoEl = videoEls[index];
        const outgoingOverlay = overlays[prevIndex];
        const incomingOverlay = overlays[index];
        outgoingVideo.classList.remove("is-active");
        incomingVideo.classList.add("is-active");
        outgoingItem.setAttribute("aria-hidden", "true");
        incomingItem.setAttribute("aria-hidden", "false");
        outgoingVideoEl?.pause();
        incomingVideoEl?.play().catch(() => {
        });
        if (reduceMotion) {
          gsap.set(allTargets(outgoingItem), { autoAlpha: 0, y: 0 });
          gsap.set(allTargets(incomingItem), { autoAlpha: 1, y: 0 });
          gsap.set(outgoingVideo, { opacity: INACTIVE_OPACITY, scale: 1 });
          gsap.set(incomingVideo, { opacity: 1, scale: 1 });
          if (outgoingOverlay) gsap.set(outgoingOverlay, { opacity: 1 });
          if (incomingOverlay) gsap.set(incomingOverlay, { opacity: 0 });
          return;
        }
        animateItemOut(outgoingItem);
        animateItemIn(incomingItem, direction);
        gsap.to(outgoingVideo, { opacity: INACTIVE_OPACITY, duration: 0.2, ease: "ease-fade", overwrite: "auto" });
        gsap.to(incomingVideo, { opacity: 1, duration: 0.2, ease: "ease-fade", overwrite: "auto" });
        gsap.to(outgoingVideo, {
          scale: INACTIVE_SCALE,
          duration: TIMING.normal,
          ease: "ease-transition",
          overwrite: "auto"
        });
        gsap.to(incomingVideo, {
          scale: 1,
          duration: TIMING.normal,
          ease: "ease-transition",
          overwrite: "auto"
        });
        if (outgoingOverlay) gsap.to(outgoingOverlay, { opacity: 1, duration: 0.2, ease: "ease-fade", overwrite: "auto" });
        if (incomingOverlay) gsap.to(incomingOverlay, { opacity: 0, duration: 0.2, ease: "ease-fade", overwrite: "auto" });
      }
      videos.forEach((video, i) => {
        triggers.push(ScrollTrigger.create({
          trigger: video,
          start: "top center",
          end: "bottom center",
          onEnter: (self) => setActive(i, self.direction),
          onEnterBack: (self) => setActive(i, self.direction)
        }));
      });
      window.pageCleanupFunctions.add(() => {
        triggers.forEach((t) => t.kill());
        revealTween.scrollTrigger?.kill();
        revealTween.kill();
        items.forEach((item) => killItemTween(item));
        gsap.killTweensOf([...videos, ...overlays.filter(Boolean)]);
        videoEls.forEach((el) => el?.pause());
      });
    }
    /* disabled duplicate */ // initProjectsIndexSync();
    function initParallaxImages() {
      const scrollContainers = scope.querySelectorAll("[data-scroll-container]");
      if (!scrollContainers.length) return;
      const prefersReducedMotion4 = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      mm2.add("(min-width: 992px)", () => {
        if (prefersReducedMotion4) return;
        const overlayContainer = scope.querySelector("[data-overlay-container]");
        if (overlayContainer) {
          const targetOpacity = parseFloat(overlayContainer.dataset.targetOpacity) || 0.6;
          gsap.to("[data-overlay-scroll]", {
            opacity: targetOpacity,
            scrollTrigger: {
              trigger: overlayContainer,
              start: "top top",
              // Start at the top of the hero section
              end: "bottom top",
              // End when the bottom of the hero section reaches the top of the viewport
              scrub: true
              // Smooth scrubbing effect tied to scroll position
            }
          });
        }
        scrollContainers.forEach((scrollContainer) => {
          const translateElements = scrollContainer.querySelectorAll(
            '[data-translate-hero="true"]'
          );
          if (!translateElements.length) return;
          const targetTranslate = parseFloat(scrollContainer.dataset.targetTranslate) || 800;
          const inverseTranslate = scrollContainer.dataset.inverseTranslate ? parseFloat(scrollContainer.dataset.inverseTranslate) : -targetTranslate;
          const direction = scrollContainer.dataset.direction || "vertical";
          const isHorizontalDirection = direction === "horizontal";
          const startPosition = scrollContainer.dataset.start || (isHorizontalDirection ? "left right" : "top top");
          const endPosition = scrollContainer.dataset.end || (isHorizontalDirection ? "right left" : "bottom top");
          const prop = isHorizontalDirection ? "x" : "y";
          translateElements.forEach((element) => {
            const scrollTriggerConfig = {
              trigger: scrollContainer,
              start: startPosition,
              end: endPosition,
              scrub: true,
              invalidateOnRefresh: true,
              immediateRender: false
            };
            if (isHorizontalDirection) {
              scrollTriggerConfig.horizontal = true;
            }
            gsap.fromTo(
              element,
              { [prop]: inverseTranslate },
              {
                [prop]: targetTranslate,
                ease: "none",
                scrollTrigger: scrollTriggerConfig
              }
            );
          });
        });
      });
    }
  }
  function initBTSScroll(container) {
    const sections = container.querySelectorAll("[data-bts-section]");
    if (!sections.length) return;
    const tweens = [];
    sections.forEach((section) => {
      const heading = section.querySelector(".yt_bts_heading");
      if (!heading) return;
      const tween = gsap.fromTo(
        heading,
        { yPercent: 200 },
        {
          yPercent: -50,
          ease: "none",
          // scrub already drives the motion ΓÇö an eased tween double-curves against the scrollbar
          scrollTrigger: {
            trigger: section,
            start: "top bottom",
            end: "30% top",
            scrub: true
            // markers: true,
          }
        }
      );
      tweens.push(tween);
    });
    window.pageCleanupFunctions?.add(() => {
      tweens.forEach((t) => {
        t.scrollTrigger?.kill();
        t.kill();
      });
    });
  }

  // odyn:/components/menu.js
  var SEL = {
    wrap: ".menu_wrap",
    btn: "[data-menu-btn]",
    link: ".menu_links_li",
    bottom: ".menu_contain_bottom_wrap"
  };
  var LINK_STAGGER = 0.05;
  var menuTimeline = null;
  var prefersReducedMotion3 = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function getMenuEls(scope = document) {
    const wrap = scope.querySelector(SEL.wrap);
    if (!wrap) return null;
    return {
      wrap,
      links: wrap.querySelectorAll(SEL.link),
      menuBottom: wrap.querySelectorAll(SEL.bottom)
    };
  }
  function initMenu(container = document) {
    const els = getMenuEls(container);
    const menuBtns = container.querySelectorAll(SEL.btn);
    if (!els || !menuBtns.length) return;
    const body = document.body;
    const anchors = [...els.links].map((li) => li.querySelector("a")).filter(Boolean);
    setMenuInitialStates(els);
    const toggleMenu = () => {
      const isOpen = body.dataset.navigationStatus === "is-active";
      body.dataset.navigationStatus = isOpen ? "is-closed" : "is-active";
      isOpen ? animateMenuClose() : animateMenuOpen();
    };
    const closeMenu = () => {
      if (body.dataset.navigationStatus !== "is-active") return;
      body.dataset.navigationStatus = "is-closed";
      animateMenuClose();
    };
    const onKeydown = (e) => {
      if (e.key === "Escape") closeMenu();
    };
    menuBtns.forEach((btn) => btn.addEventListener("click", toggleMenu));
    anchors.forEach((a) => a.addEventListener("click", closeMenu));
    document.addEventListener("keydown", onKeydown);
    window.pageCleanupFunctions?.add(() => {
      menuTimeline?.kill();
      menuBtns.forEach((btn) => btn.removeEventListener("click", toggleMenu));
      anchors.forEach((a) => a.removeEventListener("click", closeMenu));
      document.removeEventListener("keydown", onKeydown);
    });
  }
  function setMenuInitialStates(els) {
    gsap.set(els.wrap, { autoAlpha: 0 });
    const mm2 = gsap.matchMedia();
    mm2.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.set(els.links, { yPercent: 80, opacity: 0, scale: 0.97 });
      gsap.set(els.menuBottom, { xPercent: -10, opacity: 0, scale: 0.97 });
    });
    mm2.add("(prefers-reduced-motion: reduce)", () => {
      gsap.set([els.links, els.menuBottom], { yPercent: 0, xPercent: 0, opacity: 0 });
    });
    window.pageCleanupFunctions?.add(() => mm2.kill());
  }
  function animateMenuOpen() {
    const els = getMenuEls();
    if (!els) return;
    menuTimeline?.kill();
    document.body.setAttribute("data-lenis-prevent", "true");
    document.body.classList.add("overflow-hidden");
    menuTimeline = gsap.timeline();
    menuTimeline.to(els.wrap, {
      autoAlpha: 1,
      duration: TIMING.fast,
      ease: "ease-menu"
    });
    if (prefersReducedMotion3()) {
      menuTimeline.to(
        [els.links, els.menuBottom],
        { opacity: 1, duration: TIMING.fast, ease: "none", stagger: LINK_STAGGER },
        0
      );
      return;
    }
    menuTimeline.to(
      els.links,
      {
        yPercent: 0,
        scale: 1,
        duration: TIMING.slow,
        ease: "ease-transition",
        stagger: LINK_STAGGER
      },
      0
    ).to(els.links, { opacity: 1, duration: 0, stagger: LINK_STAGGER }, 0).to(
      els.menuBottom,
      { xPercent: 0, scale: 1, duration: TIMING.slow, ease: "ease-transition" },
      0.05
    ).to(els.menuBottom, { opacity: 1, duration: 0 }, 0.05);
  }
  function animateMenuClose() {
    const els = getMenuEls();
    if (!els) return;
    menuTimeline?.kill();
    document.body.removeAttribute("data-lenis-prevent");
    document.body.classList.remove("overflow-hidden");
    menuTimeline = gsap.timeline({ onComplete: () => resetMenu(els) });
    menuTimeline.to(els.wrap, {
      autoAlpha: 0,
      duration: TIMING.fast,
      ease: "ease-menu"
    });
  }
  function resetMenu(els) {
    const reduced = prefersReducedMotion3();
    gsap.set(els.links, { yPercent: reduced ? 0 : 80, opacity: 0 });
    gsap.set(els.menuBottom, { xPercent: reduced ? 0 : -10, opacity: 0 });
  }
  function resetMenuForNavigation() {
    menuTimeline?.kill();
    const els = getMenuEls();
    if (els) {
      gsap.set(els.wrap, { autoAlpha: 0 });
      resetMenu(els);
    }
    document.body.dataset.navigationStatus = "is-closed";
    document.body.removeAttribute("data-lenis-prevent");
    document.body.classList.remove("overflow-hidden");
  }

  // odyn:/components/videoTimeline.js
  function initVideoTimeline(container = document) {
    const SLOT_WIDTH_VW = 26;
    const GAP_VW = 1;
    const OUTLINE_PAD_VW = 0.4;
    function vw(px) {
      return px / (window.innerWidth / 100);
    }
    function syncWidthFromDOM(state, id) {
      state.widths[id] = vw(state.els[id].getBoundingClientRect().width);
    }
    function init7() {
      container.querySelectorAll(".services_bottom_carousel").forEach(setupCarousel);
    }
    function setupCarousel(carousel) {
      const items = Array.from(carousel.querySelectorAll(":scope > .services_bottom_timeline"));
      if (!items.length) return;
      const track = document.createElement("div");
      track.className = "services_bottom_track";
      carousel.classList.add("is-timeline-enhanced");
      carousel.insertBefore(track, items[0]);
      items.forEach((el) => track.appendChild(el));
      const state = { order: [], widths: {}, lefts: {}, els: {} };
      let maxHeightVw = 0;
      items.forEach((el) => {
        const id = "b" + Math.random().toString(36).slice(2, 9);
        el.dataset.blockId = id;
        el.tabIndex = 0;
        el.classList.add("is-track-block");
        state.order.push(id);
        state.els[id] = el;
        const explicitWidth = parseFloat(el.dataset.widthVw);
        const rect = el.getBoundingClientRect();
        state.widths[id] = Number.isFinite(explicitWidth) ? explicitWidth : vw(rect.width);
        maxHeightVw = Math.max(maxHeightVw, vw(rect.height));
      });
      track.style.height = maxHeightVw + OUTLINE_PAD_VW * 2 + "vw";
      repackAndApply(state, track, null);
      state.order.forEach((id) => syncWidthFromDOM(state, id));
      repackAndApply(state, track, null);
      bindEvents(state, track);
    }
    function repackAndApply(state, track, excludeId) {
      let left = OUTLINE_PAD_VW;
      state.order.forEach((id) => {
        state.lefts[id] = left;
        const footprint = Math.max(SLOT_WIDTH_VW, state.widths[id]);
        left += footprint + GAP_VW;
        const el = state.els[id];
        el.style.width = state.widths[id] + "vw";
        el.style.top = OUTLINE_PAD_VW + "vw";
        if (id !== excludeId) el.style.left = state.lefts[id] + "vw";
      });
      track.style.width = Math.max(0, left - GAP_VW + OUTLINE_PAD_VW) + "vw";
    }
    function bindEvents(state, track) {
      state.order.forEach((id) => {
        const el = state.els[id];
        const handles = el.querySelectorAll(".services_bottom_drag");
        const handleL = handles[0];
        const handleR = handles[1];
        const visual = el.querySelector(".services_bottom_visual") || el;
        el.addEventListener("pointerdown", () => el.focus());
        visual.style.touchAction = "none";
        visual.addEventListener("pointerdown", (e) => startDrag(e, state, track, id));
        if (handleL) {
          handleL.style.touchAction = "none";
          handleL.addEventListener("pointerdown", (e) => startResize(e, state, track, id, "left"));
        }
        if (handleR) {
          handleR.style.touchAction = "none";
          handleR.addEventListener("pointerdown", (e) => startResize(e, state, track, id, "right"));
        }
      });
    }
    function startDrag(e, state, track, id) {
      e.preventDefault();
      const el = state.els[id];
      el.focus();
      const startX = e.clientX;
      const startLeftVw = state.lefts[id];
      let dragging = false;
      const THRESHOLD = 4;
      el.setPointerCapture(e.pointerId);
      function onMove(ev) {
        const dxPx = ev.clientX - startX;
        if (!dragging) {
          if (Math.abs(dxPx) < THRESHOLD) return;
          dragging = true;
          el.classList.add("is-dragging");
          el.style.zIndex = 10;
        }
        const currentLeftVw = Math.max(OUTLINE_PAD_VW, startLeftVw + vw(dxPx));
        el.style.left = currentLeftVw + "vw";
        maybeReorder(state, track, id, currentLeftVw);
      }
      function onUp(ev) {
        el.releasePointerCapture(ev.pointerId);
        el.removeEventListener("pointermove", onMove);
        el.removeEventListener("pointerup", onUp);
        el.classList.remove("is-dragging");
        el.style.zIndex = "";
        if (dragging) repackAndApply(state, track, null);
      }
      el.addEventListener("pointermove", onMove);
      el.addEventListener("pointerup", onUp);
    }
    function maybeReorder(state, track, draggedId, draggedLeftVw) {
      const others = state.order.filter((id) => id !== draggedId);
      let left = OUTLINE_PAD_VW, newIndex = others.length;
      for (let i = 0; i < others.length; i++) {
        const footprint = Math.max(SLOT_WIDTH_VW, state.widths[others[i]]);
        const mid = left + footprint / 2;
        if (draggedLeftVw < mid) {
          newIndex = i;
          break;
        }
        left += footprint + GAP_VW;
      }
      const newOrder = others.slice();
      newOrder.splice(newIndex, 0, draggedId);
      if (newOrder.join(",") !== state.order.join(",")) {
        state.order = newOrder;
        repackAndApply(state, track, draggedId);
      }
    }
    function startResize(e, state, track, id, side) {
      e.preventDefault();
      e.stopPropagation();
      const el = state.els[id];
      el.focus();
      const handle = e.currentTarget;
      handle.setPointerCapture(e.pointerId);
      el.classList.add("is-resizing");
      const startX = e.clientX;
      const startWidthVw = state.widths[id];
      const startLeftVw = state.lefts[id];
      const idx = state.order.indexOf(id);
      const prevId = idx > 0 ? state.order[idx - 1] : null;
      const nextId = idx < state.order.length - 1 ? state.order[idx + 1] : null;
      const minLeftVw = prevId ? state.lefts[prevId] + state.widths[prevId] + GAP_VW : OUTLINE_PAD_VW;
      const maxRightVw = nextId ? state.lefts[nextId] - GAP_VW : Infinity;
      const minWidthVw = vw(parseFloat(getComputedStyle(el).minWidth)) || 0;
      function onMove(ev) {
        const dxVw = vw(ev.clientX - startX);
        if (side === "right") {
          const proposedWidth = clamp(startWidthVw + dxVw, minWidthVw, maxRightVw - startLeftVw);
          el.style.width = proposedWidth + "vw";
        } else {
          const startAbsRight = startLeftVw + startWidthVw;
          const newLeft = clamp(startLeftVw + dxVw, minLeftVw, startAbsRight - minWidthVw);
          state.lefts[id] = newLeft;
          el.style.left = newLeft + "vw";
          el.style.width = startAbsRight - newLeft + "vw";
        }
        syncWidthFromDOM(state, id);
      }
      function onUp(ev) {
        handle.releasePointerCapture(ev.pointerId);
        handle.removeEventListener("pointermove", onMove);
        handle.removeEventListener("pointerup", onUp);
        el.classList.remove("is-resizing");
      }
      handle.addEventListener("pointermove", onMove);
      handle.addEventListener("pointerup", onUp);
    }
    function clamp(v, min, max) {
      return Math.max(min, Math.min(max, v));
    }
    init7();
  }

  // odyn:/pages/home.js
  function normalizeSocialProjectLinks(container) {
    container.querySelectorAll("a[href]").forEach((link) => {
      try {
        const url = new URL(
          link.getAttribute("href"),
          window.location.origin
        );
        const match = url.pathname.match(
          /^\/social-content\/([^/]+)\/?$/
        );
        if (url.origin !== window.location.origin || !match) return;
        url.pathname = "/social-content";
        url.searchParams.set("project", decodeURIComponent(match[1]));
        link.setAttribute("href", `${url.pathname}${url.search}${url.hash}`);
      } catch {
      }
    });
  }
  function initBeforeEnter(container) {
    normalizeSocialProjectLinks(container);
    /* Handled by dedicated continuous loop in shortscut-init.js
    initImageCycler(
      container.querySelector(".hero_home_contain_video"),
      {
        imageSelector: ".u-hero-cycle",
        startImmediately: true,
        smooth: true,
        interval: 2600
      }
    );
    */
    initMarqueeScrollDirection(container);
  }
  function setInitialStates(container, { reducedMotion: reducedMotion2, state }) {
    state.heroVisual = container.querySelector(".hero_home_contain_video");
    state.heroContain = container.querySelector("[data-image-inner]");
    state.serviceLists = [...container.querySelectorAll(".hero_home_service-list")];
    state.services = [...container.querySelectorAll(".hero_home_service-list .g_eyebrow_span")];
    state.carousel = container.querySelector(".hero_bottom_carousel");
    if (reducedMotion2) return;
    if (state.heroVisual) {
      gsap.set(state.heroVisual, { clipPath: "inset(50% 0% 50% 100% round 24px)", scale: 0.77, xPercent: 15, transformOrigin: "center center" });
    }
    if (state.heroContain) {
      gsap.set(state.heroContain, { scale: 1.4 });
    }
    if (state.services.length) {
      gsap.set(state.services, { autoAlpha: 0, x: 55 });
    }
    if (state.carousel) gsap.set(state.carousel, { autoAlpha: 0, xPercent: 8 });
  }
  function enter(container, { isFirstLoad, reducedMotion: reducedMotion2, state }) {
    const tl = gsap.timeline({ defaults: { ease: "ease-transition" } });
    tl.addLabel("text", isFirstLoad ? 0 : 0.4);
    if (reducedMotion2) {
      if (state.heroVisual) gsap.set(state.heroVisual, { clearProps: "clipPath" });
      if (state.heroContain) gsap.set(statea.heroContain, { clearProps: "transform" });
      if (state.services.length) {
        gsap.set(state.services, { clearProps: "opacity,visibility,transform" });
      }
      if (state.carousel) gsap.set(state.carousel, { clearProps: "opacity,visibility,transform" });
      return tl;
    }
    if (state.heroVisual) {
      tl.to(state.heroVisual, {
        clipPath: "inset(0% 0% 0% 0% round 24px)",
        scale: 1,
        duration: 0.875,
        xPercent: 0,
        clearProps: "clipPath"
      }, "text+=0.32").to(state.heroContain, {
        scale: 1,
        duration: 0.875
      }, "<");
    }
    state.serviceLists.forEach((list) => {
      const labels = list.querySelectorAll(".g_eyebrow_span");
      if (!labels.length) return;
      tl.to(labels, {
        autoAlpha: 1,
        duration: 0,
        stagger: 0.03,
        immediateRender: false
      }, "text+=0.4").to(labels, {
        x: 0,
        duration: 0.65,
        stagger: 0.03,
        clearProps: "opacity,visibility,transform"
      }, "<");
    });
    if (state.carousel) {
      tl.to(state.carousel, {
        xPercent: 0,
        duration: 1,
        ease: "ease-transition",
        clearProps: "transform"
      }, "text+=0.6").to(state.carousel, {
        autoAlpha: 1,
        duration: 0,
        ease: "none",
        clearProps: "opacity,visibility"
      }, "<");
    }
    return tl;
  }
  function initMarqueeScrollDirection(container) {
    container.querySelectorAll("[data-marquee-scroll-direction-target]").forEach((marquee) => {
      const marqueeContent = marquee.querySelector("[data-marquee-collection-target]");
      const marqueeScroll = marquee.querySelector("[data-marquee-scroll-target]");
      if (!marqueeContent || !marqueeScroll) return;
      const { marqueeSpeed: speed, marqueeDirection: direction, marqueeDuplicate: duplicate, marqueeScrollSpeed: scrollSpeed } = marquee.dataset;
      const marqueeSpeedAttr = parseFloat(speed);
      const marqueeDirectionAttr = direction === "right" ? 1 : -1;
      const duplicateAmount = parseInt(duplicate || 0);
      const scrollSpeedAttr = parseFloat(scrollSpeed);
      const speedMultiplier = window.innerWidth < 479 ? 0.25 : window.innerWidth < 991 ? 0.5 : 1;
      let marqueeSpeed = marqueeSpeedAttr * (marqueeContent.offsetWidth / window.innerWidth) * speedMultiplier;
      marqueeScroll.style.marginLeft = `${scrollSpeedAttr * -1}%`;
      marqueeScroll.style.width = `${scrollSpeedAttr * 2 + 100}%`;
      if (duplicateAmount > 0) {
        const fragment = document.createDocumentFragment();
        for (let i = 0; i < duplicateAmount; i++) {
          fragment.appendChild(marqueeContent.cloneNode(true));
        }
        marqueeScroll.appendChild(fragment);
      }
      const marqueeItems = marquee.querySelectorAll("[data-marquee-collection-target]");
      const animation = gsap.to(marqueeItems, {
        xPercent: -100,
        // Move completely out of view
        repeat: -1,
        duration: marqueeSpeed,
        ease: "linear"
      }).totalProgress(0.5);
      gsap.set(marqueeItems, { xPercent: marqueeDirectionAttr === 1 ? 100 : -100 });
      animation.timeScale(marqueeDirectionAttr);
      animation.play();
      marquee.setAttribute("data-marquee-status", "normal");
      ScrollTrigger.create({
        trigger: marquee,
        start: "top bottom",
        end: "bottom top",
        onUpdate: (self) => {
          const isInverted = self.direction === 1;
          const currentDirection = isInverted ? -marqueeDirectionAttr : marqueeDirectionAttr;
          animation.timeScale(currentDirection);
          marquee.setAttribute("data-marquee-status", isInverted ? "normal" : "inverted");
        }
      });
      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: marquee,
          start: "0% 100%",
          end: "100% 0%",
          scrub: 0
        }
      });
      const scrollStart = marqueeDirectionAttr === -1 ? scrollSpeedAttr : -scrollSpeedAttr;
      const scrollEnd = -scrollStart;
      tl.fromTo(marqueeScroll, { x: `${scrollStart}vw` }, { x: `${scrollEnd}vw`, ease: "none" });
    });
  }
  function initAccordionCSS(container) {
    const events = createPageEvents();
    container.querySelectorAll("[data-accordion-css-init]").forEach((accordion) => {
      const closeSiblings = accordion.getAttribute("data-accordion-close-siblings") === "true";
      const firstItem = accordion.querySelector("[data-accordion-status]");
      if (firstItem) firstItem.setAttribute("data-accordion-status", "active");
      events.on(accordion, "click", (event) => {
        const toggle = event.target.closest("[data-accordion-toggle]");
        if (!toggle) return;
        const singleAccordion = toggle.closest("[data-accordion-status]");
        if (!singleAccordion) return;
        const isActive = singleAccordion.getAttribute("data-accordion-status") === "active";
        singleAccordion.setAttribute("data-accordion-status", isActive ? "not-active" : "active");
        if (closeSiblings && !isActive) {
          accordion.querySelectorAll('[data-accordion-status="active"]').forEach((sibling) => {
            if (sibling !== singleAccordion) sibling.setAttribute("data-accordion-status", "not-active");
          });
        }
      });
    });
  }
  function initServicesHover(container) {
    const events = createPageEvents();
    document.fonts.ready.then(() => {
      if (events.disposed) return;
      const cards = container.querySelectorAll(".services_home_item");
      const headings = container.querySelectorAll(".services_home_heading");
      function activateHeading(heading) {
        const text = heading.querySelector(".services_home_text");
        if (!text) return;
        if (text.classList.contains("hovered")) {
          if (text.classList.contains("outro")) {
            text.classList.remove("outro");
            if (text.tl) {
              text.tl.timeScale(1);
              text.tl.play();
            }
          }
          return;
        }
        text.classList.add("hovered");
        const words = Array.from(text.querySelectorAll(".word"));
        if (!words.length) return;
        const splitIndex = words.length % 2 === 0 ? words.length / 2 - 1 : 0;
        const leftWords = words.slice(0, splitIndex + 1);
        const rightWords = words.slice(splitIndex + 1);
        const media = text.parentElement.querySelector(".services_home_visual");
        const index = heading.querySelector(".services_home_index");
        const textRect = text.getBoundingClientRect();
        const lastLeftWord = leftWords[leftWords.length - 1];
        const firstRightWord = rightWords[0];
        const boundaryLeft = lastLeftWord ? lastLeftWord.getBoundingClientRect().right : textRect.left;
        const boundaryRight = firstRightWord ? firstRightWord.getBoundingClientRect().left : textRect.right;
        const leftDistance = (boundaryLeft + boundaryRight) / 2 - textRect.left;
        const GAP_PX = 12;
        const mediaWidth = media.getBoundingClientRect().width;
        const pushDistance = mediaWidth / 2 + GAP_PX;
        const tl = gsap.timeline({
          onReverseComplete: () => {
            text.classList.remove("hovered");
            text.classList.remove("outro");
          }
        });
        text.tl = tl;
        tl.fromTo(media, { x: leftDistance, xPercent: -50 }, {
          clipPath: "inset(0% 0% round 0.25rem)",
          duration: TIMING.medium,
          ease: "ease-transition",
          easeReverse: true
        }, 0);
        if (leftWords.length) tl.to(leftWords, { x: -pushDistance, duration: TIMING.medium, ease: "ease-transition", easeReverse: true }, 0);
        if (rightWords.length) tl.to(rightWords, { x: pushDistance, duration: TIMING.medium, ease: "ease-transition", easeReverse: true }, 0);
        if (index) tl.to(index, { x: pushDistance, duration: TIMING.medium, ease: "ease-transition", easeReverse: true }, 0);
      }
      function deactivateHeading(heading) {
        const text = heading.querySelector(".services_home_text");
        if (!text) return;
        clearTimeout(text._leaveTimeout);
        text._leaveTimeout = setTimeout(() => {
          if (!text.classList.contains("outro")) {
            text.classList.add("outro");
            if (text.tl) {
              text.tl.timeScale(text.tl.duration() / TIMING.fast);
              text.tl.reverse();
            }
          }
        }, 60);
      }
      headings.forEach((heading) => {
        const text = heading.querySelector(".services_home_text");
        if (!text) return;
        wrapWordsInSpan(text);
        window.pageCleanupFunctions.add(() => {
          clearTimeout(text._leaveTimeout);
          text.tl?.kill();
        });
        const accordionItem = heading.closest("[data-accordion-status]");
        function isAccordionActive() {
          return accordionItem && accordionItem.getAttribute("data-accordion-status") === "active";
        }
        events.on(heading, "mouseenter", () => activateHeading(heading));
        events.on(heading, "mouseleave", () => {
          if (isAccordionActive()) return;
          deactivateHeading(heading);
        });
        if (accordionItem) {
          if (isAccordionActive()) activateHeading(heading);
          const observer = new MutationObserver(() => {
            if (isAccordionActive()) {
              activateHeading(heading);
            } else if (!heading.matches(":hover")) {
              deactivateHeading(heading);
            }
          });
          observer.observe(accordionItem, { attributes: true, attributeFilter: ["data-accordion-status"] });
          window.pageCleanupFunctions.add(() => observer.disconnect());
        }
      });
    });
    function wrapWordsInSpan(element) {
      const textStr = element.textContent;
      const words = textStr.trim().split(/\s+/);
      element.innerHTML = words.map((word, i) => {
        const span = '<span class="word">' + word + "</span>";
        return i < words.length - 1 ? span + " " : span;
      }).join("");
    }
    initImageCycler(container, {
      itemSelector: ".services_home_item",
      imageSelector: ".services_home_visual-item"
    });
  }
  function initTestimonialSlider(container) {
    const sliderWrapper = container.querySelector('[data-smooothy="1"]');
    const progressBar = container.querySelector("[data-testimonial-progress]");
    const prevBtn = container.querySelector("[data-testimonial-prev]");
    const nextBtn = container.querySelector("[data-testimonial-next]");
    if (!sliderWrapper || typeof Smooothy === "undefined") return;
    const events = createPageEvents();
    const slider = new Smooothy(sliderWrapper, {
      infinite: false,
      snap: true,
      dragSensitivity: 5e-3,
      lerpFactor: 0.23,
      scrollSensitivity: 1,
      onUpdate: (core) => {
        if (progressBar) progressBar.style.transform = `scaleX(${core.progress})`;
      }
    });
    if (prevBtn) events.on(prevBtn, "click", () => slider.goToPrev());
    if (nextBtn) events.on(nextBtn, "click", () => slider.goToNext());
    let frameId;
    let stopped = false;
    function animate() {
      if (stopped) return;
      slider.update();
      frameId = requestAnimationFrame(animate);
    }
    const stop = () => {
      stopped = true;
      cancelAnimationFrame(frameId);
    };
    onPageSuspend(stop);
    window.pageCleanupFunctions.add(() => {
      stop();
      slider.destroy?.();
    });
    animate();
  }
  function initCtaHover(container) {
    const roots = container.querySelectorAll(".projects_home_cta");
    if (!roots.length) return;
    const ATTR = "data-cta-hover";
    const DEFAULT_KEY = "launch";
    const SCALE_FROM = 1.2;
    roots.forEach((root) => {
      const visuals = /* @__PURE__ */ new Map();
      root.querySelectorAll(".projects_home_bg-visual").forEach((el) => {
        const key = el.getAttribute(ATTR);
        if (key) visuals.set(key, el);
      });
      const triggers = [...root.querySelectorAll("[data-button-097]")].filter(
        (el) => el.hasAttribute(ATTR)
      );
      if (visuals.size < 2 || !triggers.length) return;
      const setBase = (motion) => {
        visuals.forEach((el, key) => {
          const isDefault = key === DEFAULT_KEY;
          gsap.set(el, {
            autoAlpha: isDefault ? 1 : 0,
            scale: isDefault || !motion ? 1 : SCALE_FROM,
            zIndex: isDefault ? 1 : 2,
            transformOrigin: "center center"
          });
        });
      };
      const mm2 = gsap.matchMedia();
      mm2.add(
        {
          motion: "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)",
          reduced: "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: reduce)"
        },
        (ctx) => {
          const { motion } = ctx.conditions;
          setBase(motion);
          let activeKey = DEFAULT_KEY;
          const show = (key) => {
            if (key === activeKey || !visuals.has(key)) return;
            const incoming = visuals.get(key);
            const outgoing = visuals.get(activeKey);
            activeKey = key;
            gsap.set(outgoing, { zIndex: 1 });
            gsap.set(incoming, { zIndex: 2 });
            if (!motion) {
              gsap.set(outgoing, { autoAlpha: 0 });
              gsap.set(incoming, { autoAlpha: 1 });
              return;
            }
            if (gsap.getProperty(incoming, "opacity") === 0) {
              gsap.set(incoming, { scale: SCALE_FROM });
            }
            gsap.to(incoming, {
              scale: 1,
              duration: TIMING.normal,
              ease: "ease-transition",
              overwrite: "auto"
            });
            gsap.to(incoming, {
              autoAlpha: 1,
              duration: TIMING.fast,
              ease: "none",
              overwrite: "auto"
            });
            gsap.to(outgoing, {
              autoAlpha: 0,
              duration: TIMING.fast,
              ease: "none",
              overwrite: "auto"
            });
          };
          const bound = triggers.map((el) => {
            const key = el.getAttribute(ATTR);
            const onEnter = () => show(key);
            const onFocus = () => show(key);
            el.addEventListener("mouseenter", onEnter);
            el.addEventListener("focus", onFocus);
            return { el, onEnter, onFocus };
          });
          const onRootLeave = () => show(DEFAULT_KEY);
          root.addEventListener("mouseleave", onRootLeave);
          return () => {
            bound.forEach(({ el, onEnter, onFocus }) => {
              el.removeEventListener("mouseenter", onEnter);
              el.removeEventListener("focus", onFocus);
            });
            root.removeEventListener("mouseleave", onRootLeave);
            gsap.killTweensOf([...visuals.values()]);
          };
        }
      );
      setBase(false);
      window.pageCleanupFunctions.add(() => mm2.kill());
    });
  }
  function init(container) {
    initHomeScroll(container);
    initLightboxPlayer(container);
    initServicesHover(container);
    initVideoTimeline(container);
    initCtaHover(container);
    initTestimonialSlider(container);
    initAccordionCSS(container);
    return () => {
    };
  }
  var home_default = {
    initBeforeEnter,
    setInitialStates,
    enter,
    init
  };

  // odyn:/pages/about.js
  function setInitialStates2(container, { reducedMotion: reducedMotion2, state }) {
    state.titleText = state.enterText.find(({ element }) => element.matches(".hero_about_title"));
    state.video = container.querySelector(".hero_about_video");
    state.titleIcons = [];
    const title = container.querySelector(".hero_about_title");
    if (!title) return;
    if (reducedMotion2 || !state.titleText) return;
    state.titleIcons = [...title.querySelectorAll(".hero_about_inline")];
    if (state.titleIcons.length) {
      const firstWord = state.titleText.split.words[0];
      gsap.set(state.titleIcons, {
        transition: "none",
        x: firstWord ? gsap.getProperty(firstWord, "x") : 0,
        scale: 0.9,
        opacity: 0
      });
    }
    if (state.video && !reducedMotion2) {
      gsap.set(state.video, {
        autoAlpha: 0,
        yPercent: 10,
        scale: 0.96
      });
    }
  }
  function enter2(container, { isFirstLoad, reducedMotion: reducedMotion2, state }) {
    const tl = gsap.timeline();
    const split = state.titleText?.split;
    if (!split) return tl;
    if (reducedMotion2) {
      if (state.titleIcons.length) {
        gsap.set(state.titleIcons, { x: 0, scale: 1, opacity: 1 });
      }
      return tl;
    }
    tl.addLabel("text", isFirstLoad ? 0 : 0.4);
    if (state.video) {
      if (reducedMotion2) {
        gsap.set(state.video, {
          autoAlpha: 1,
          scale: 1,
          yPercent: 0
        });
      } else {
        tl.to(state.video, {
          autoAlpha: 1,
          duration: 0,
          ease: "none"
        }, 0.6).to(state.video, {
          yPercent: 0,
          scale: 1,
          duration: TIMING.slow,
          ease: "ease-transition"
        }, "<");
      }
    }
    const textAnimation = state.titleText.animation;
    state.titleIcons.forEach((icon) => {
      const nextWord = split.words.find(
        (word) => icon.compareDocumentPosition(word) & Node.DOCUMENT_POSITION_FOLLOWING
      );
      const anchor = nextWord || split.words[split.words.length - 1];
      const wordTween = anchor && textAnimation.getTweensOf(anchor).find((tween) => tween.vars.x === 0);
      const at = `text+=${state.titleText.delay + (wordTween?.startTime() ?? 0)}`;
      tl.set(icon, { opacity: 1, immediateRender: false }, at);
      const dotIcon = icon.querySelector("[data-icon-generate]");
      const iconEntry = state.enterIcons.find(({ element }) => element === dotIcon);
      if (iconEntry && !dotIcon.hasAttribute("data-enter-at")) {
        iconEntry.at = at;
      }
      tl.to(icon, {
        x: 0,
        scale: 1,
        duration: wordTween ? wordTween.duration() : TIMING.slow,
        ease: wordTween?.vars.ease || "ease-transition"
      }, at);
    });
    return tl;
  }
  function initCTAMouse(container) {
    const root = container.querySelector(".cta_about_medias");
    if (!root) return;
    const images = [];
    root.querySelectorAll(".cta_about_medias .cta_about_stickers").forEach((image) => {
      images.push(image.getAttribute("src"));
    });
    let incr = 0, oldIncrX = 0, oldIncrY = 0, resetDist = window.innerWidth / 8, indexImg = 0;
    root.addEventListener("mousemove", (e) => {
      oldIncrX = e.clientX;
      oldIncrY = e.clientY;
    }, { once: true });
    root.addEventListener("mousemove", (e) => {
      const valX = e.clientX;
      const valY = e.clientY;
      incr += Math.abs(valX - oldIncrX) + Math.abs(valY - oldIncrY);
      if (incr > resetDist) {
        incr = 0;
        createMedia(valX, valY - root.getBoundingClientRect().top, valX - oldIncrX, valY - oldIncrY);
      }
      oldIncrX = valX;
      oldIncrY = valY;
    });
    function createMedia(x, y, deltaX, deltaY) {
      const image = document.createElement("img");
      image.setAttribute("src", images[indexImg]);
      root.appendChild(image);
      const tl = gsap.timeline({
        onComplete: () => {
          root.removeChild(image);
          tl && tl.kill();
        }
      });
      tl.fromTo(image, {
        // Add some randomness
        xPercent: -50 + (Math.random() - 0.5) * 80,
        yPercent: -50 + (Math.random() - 0.5) * 10,
        scaleX: 1.3,
        scaleY: 1.3
      }, {
        scaleX: 1,
        scaleY: 1,
        ease: "elastic.out(2, 0.6)",
        // Easing property responsible of the rebound effect
        duration: 0.6
      });
      tl.fromTo(image, {
        x,
        y,
        rotation: (Math.random() - 0.5) * 20
      }, {
        // We add deltaX and deltaY (the third and fourth parameters of the function)
        x: "+=" + deltaX * 4,
        y: "+=" + deltaY * 4,
        rotation: (Math.random() - 0.5) * 20,
        ease: "ease-transition",
        duration: 1.5
      }, "<");
      tl.to(image, {
        duration: 0.3,
        scale: 0.5,
        // Reduce the image later
        delay: 0.05,
        ease: "ease-transition"
      }).to(image, {
        duration: 0,
        opacity: 0
      }, "-=0.2");
      indexImg = (indexImg + 1) % images.length;
    }
  }
  function init2(container) {
    initCTAMouse(container);
    initLightboxPlayer(container);
    initPreviewFollower(container);
    return () => {
    };
  }
  var about_default = {
    setInitialStates: setInitialStates2,
    enter: enter2,
    init: init2
  };

  // odyn:/components/initFilterMultiMatch.js
  function initBasicFilterSetupMultiMatch(container) {
    const transitionDelay = 300;
    const groups = [...container.querySelectorAll("[data-filter-group]")];
    groups.forEach((group) => {
      const buttons = [...group.querySelectorAll("[data-filter-target]")];
      const items = [...group.querySelectorAll("[data-filter-name]")];
      items.forEach((item) => {
        const cs = item.querySelectorAll("[data-filter-name-collect]");
        if (!cs.length) return;
        const seen = /* @__PURE__ */ new Set(), out = [];
        cs.forEach((c) => {
          const v = (c.getAttribute("data-filter-name-collect") || "").trim().toLowerCase();
          if (v && !seen.has(v)) {
            seen.add(v);
            out.push(v);
          }
        });
        if (out.length) item.setAttribute("data-filter-name", out.join(" "));
      });
      const itemTokens = /* @__PURE__ */ new Map();
      items.forEach((el) => {
        const tokens = (el.getAttribute("data-filter-name") || "").trim().toLowerCase().split(/\s+/).filter(Boolean);
        itemTokens.set(el, new Set(tokens));
      });
      const setItemState = (el, on) => {
        const next = on ? "active" : "not-active";
        if (el.getAttribute("data-filter-status") !== next) {
          el.setAttribute("data-filter-status", next);
          el.setAttribute("aria-hidden", on ? "false" : "true");
        }
      };
      const setButtonState = (btn, on) => {
        const next = on ? "active" : "not-active";
        if (btn.getAttribute("data-filter-status") !== next) {
          btn.setAttribute("data-filter-status", next);
          btn.setAttribute("aria-pressed", on ? "true" : "false");
        }
      };
      let activeTarget = null;
      const itemMatches = (el) => {
        if (!activeTarget || activeTarget === "all") return true;
        return itemTokens.get(el).has(activeTarget);
      };
      const paint = (rawTarget) => {
        const target = (rawTarget || "").trim().toLowerCase();
        activeTarget = !target || target === "all" ? "all" : target;
        items.forEach((el) => {
          if (el._ft) clearTimeout(el._ft);
          const next = itemMatches(el);
          const cur = el.getAttribute("data-filter-status");
          if (cur === "active" && transitionDelay > 0) {
            el.setAttribute("data-filter-status", "transition-out");
            el._ft = setTimeout(() => {
              setItemState(el, next);
              el._ft = null;
            }, transitionDelay);
          } else if (transitionDelay > 0) {
            el._ft = setTimeout(() => {
              setItemState(el, next);
              el._ft = null;
            }, transitionDelay);
          } else {
            setItemState(el, next);
          }
        });
        buttons.forEach((btn) => {
          const t = (btn.getAttribute("data-filter-target") || "").trim().toLowerCase();
          setButtonState(btn, activeTarget === "all" && t === "all" || t && t === activeTarget);
        });
      };
      group.addEventListener("click", (e) => {
        const btn = e.target.closest("[data-filter-target]");
        if (btn && group.contains(btn)) paint(btn.getAttribute("data-filter-target"));
      });
    });
  }

  // odyn:/components/initSocialModal.js
  var URL_PARAM = "project";
  var socialTimeline;
  var activeId = null;
  var modalMap = /* @__PURE__ */ new Map();
  var shared = {};
  function getIdentifier(el) {
    return el?.dataset?.itemIdentifier || null;
  }
  function getIdFromUrl() {
    return new URLSearchParams(window.location.search).get(URL_PARAM);
  }
  function setUrlForId(id, { replace = false } = {}) {
    const url = new URL(window.location.href);
    if (id) {
      url.searchParams.set(URL_PARAM, id);
    } else {
      url.searchParams.delete(URL_PARAM);
    }
    const method = replace ? "replaceState" : "pushState";
    history[method]({ socialProject: id || null }, "", url);
  }
  function buildModalMap() {
    const wraps = document.querySelectorAll("[data-modal-wrap]");
    wraps.forEach((container) => {
      const id = getIdentifier(container);
      if (!id) {
        console.warn("[social-modal] skipped a [data-modal-wrap] with no data-item-identifier", container);
        return;
      }
      const modalContent = container.querySelector("[data-modal-contain]");
      if (!modalContent) {
        console.warn(`[social-modal] modal "${id}" is missing [data-modal-contain]`, container);
        return;
      }
      const lenis2 = new Lenis({ content: modalContent, wrapper: container });
      const sliderWrapper = container.querySelector("[data-smooothy]");
      if (!sliderWrapper) {
        console.warn(`[social-modal] modal "${id}" has no [data-smooothy] slider element`);
      }
      modalMap.set(id, {
        container,
        modalContent,
        lenis: lenis2,
        split: null,
        sliderWrapper,
        slider: null,
        // lazily constructed on first open ΓÇö see ensureSlider()
        sliderRafId: null,
        playersReady: false
        // whether initBunnyPlayer has run for this modal's videos yet
      });
      gsap.set(container, { xPercent: 140, autoAlpha: 1 });
    });
  }
  function getOrCreateSplit(entry) {
    if (entry.split) return entry.split;
    const heading = entry.container.querySelector('[data-split="heading"]');
    if (!heading) return null;
    const split = createSplitText(heading);
    entry.split = split;
    return split;
  }
  function ensureSlider(entry) {
    if (entry.slider || !entry.sliderWrapper) return;
    const progressBar = entry.container.querySelector("[data-testimonial-progress]");
    const prevBtn = entry.container.querySelector("[data-testimonial-prev]");
    const nextBtn = entry.container.querySelector("[data-testimonial-next]");
    entry.slider = new Smooothy(entry.sliderWrapper, {
      infinite: false,
      snap: true,
      dragSensitivity: 5e-3,
      lerpFactor: 0.23,
      scrollSensitivity: 1,
      onUpdate: (core) => {
        if (progressBar) progressBar.style.transform = `scaleX(${core.progress})`;
      }
    });
    prevBtn?.addEventListener("click", () => entry.slider.goToPrev());
    nextBtn?.addEventListener("click", () => entry.slider.goToNext());
  }
  function startSliderLoop(entry) {
    if (!entry.slider || entry.sliderRafId) return;
    function loop() {
      entry.slider.update();
      entry.sliderRafId = requestAnimationFrame(loop);
    }
    loop();
  }
  function stopSliderLoop(entry) {
    if (entry?.sliderRafId) {
      cancelAnimationFrame(entry.sliderRafId);
      entry.sliderRafId = null;
    }
  }
  function ensurePlayers(entry) {
    if (entry.playersReady) return;
    entry.playersReady = true;
    initBunnyPlayer(entry.container);
  }
  function pausePlayers(entry) {
    if (!entry?.container) return;
    entry.container.querySelectorAll("video").forEach((video) => {
      try {
        if (!video.paused) video.pause();
      } catch (_) {
      }
    });
  }
  function animateSocialClose({ updateUrl = true } = {}) {
    if (!activeId) return;
    const entry = modalMap.get(activeId);
    if (!entry) return;
    if (socialTimeline) socialTimeline.kill();
    stopSliderLoop(entry);
    pausePlayers(entry);
    document.body.removeAttribute("data-lenis-prevent");
    document.body.classList.remove("overflow-hidden");
    document.body.dataset.socialStatus = "is-closed";
    shared.overlay.style.pointerEvents = "none";
    socialTimeline = gsap.timeline({
      onComplete: () => {
        if (modalLenis) {
          modalLenis.scrollTo(0, { immediate: true, lock: true, force: true });
        }
      }
    });
    socialTimeline.to(entry.container, {
      xPercent: 140,
      duration: TIMING.normal,
      ease: "ease-transition"
    }).to(
      shared.overlay,
      { autoAlpha: 0, duration: TIMING.normal, ease: "ease-transition" },
      "<"
    );
    if (updateUrl) setUrlForId(null, { replace: true });
    activeId = null;
  }
  function animateSocialOpen(id, { updateUrl = true } = {}) {
    const entry = modalMap.get(id);
    if (!entry) {
      console.warn(`[social-modal] no modal found for identifier "${id}"`);
      return;
    }
    if (id === activeId) return;
    const wasAlreadyOpen = !!activeId;
    if (socialTimeline) socialTimeline.kill();
    if (activeId && activeId !== id) {
      const prev = modalMap.get(activeId);
      if (prev) {
        gsap.set(prev.container, { xPercent: 140 });
        stopSliderLoop(prev);
        pausePlayers(prev);
      }
    }
    activeId = id;
    setModalLenis(entry.lenis);
    ensureSlider(entry);
    startSliderLoop(entry);
    ensurePlayers(entry);
    document.body.setAttribute("data-lenis-prevent", "true");
    document.body.classList.add("overflow-hidden");
    document.body.dataset.socialStatus = "is-open";
    shared.overlay.style.pointerEvents = "auto";
    const split = getOrCreateSplit(entry);
    if (split) hideSplitText(split.instance, split.type);
    socialTimeline = gsap.timeline();
    socialTimeline.to(entry.container, {
      xPercent: 0,
      duration: TIMING.slower,
      ease: "ease-transition"
    }).to(
      shared.overlay,
      { autoAlpha: 1, duration: TIMING.slower, ease: "ease-transition" },
      "<"
    ).add(
      split ? gsap.to(split.instance[split.type], {
        yPercent: 0,
        opacity: 1,
        duration: TIMING.slower,
        stagger: 0.03,
        ease: "ease-transition",
        immediateRender: false
      }) : null,
      "-=1.2"
    );
    if (updateUrl) setUrlForId(id, { replace: wasAlreadyOpen });
  }
  function initSocialModal() {
    const events = createPageEvents();
    shared.overlay = document.querySelector("[data-overlay-close]");
    shared.pageWrap = document.querySelector(".page_wrap");
    if (!shared.overlay || !shared.pageWrap) {
      console.warn("[social-modal] missing shared overlay or .page_wrap \u2014 aborting init");
      return;
    }
    buildModalMap();
    if (!modalMap.size) {
      console.warn("[social-modal] no valid modals found \u2014 aborting init");
      return;
    }
    events.on(shared.overlay, "click", () => closeSocialModal());
    const closeSocialModal = () => {
      if (document.body.dataset.socialStatus === "is-open") {
        animateSocialClose();
      }
    };
    document.querySelectorAll("[data-open-modal]").forEach((btn) => {
      events.on(btn, "click", (e) => {
        e.preventDefault();
        const id = getIdentifier(btn);
        if (!id) return;
        animateSocialOpen(id);
      });
    });
    document.querySelectorAll("[data-close-modal]").forEach((btn) => events.on(btn, "click", closeSocialModal));
    events.on(document, "keydown", (e) => {
      if (e.key === "Escape") closeSocialModal();
    });
    events.on(window, "popstate", () => {
      const id = getIdFromUrl();
      if (id && modalMap.has(id)) {
        if (id !== activeId) animateSocialOpen(id, { updateUrl: false });
      } else if (activeId) {
        animateSocialClose({ updateUrl: false });
      }
    });
    const initialId = getIdFromUrl();
    if (initialId && modalMap.has(initialId)) {
      animateSocialOpen(initialId, { updateUrl: false });
    }
    onPageSuspend(() => modalMap.forEach(stopSliderLoop));
    window.pageCleanupFunctions.add(() => {
      if (socialTimeline) {
        socialTimeline.kill();
        socialTimeline = null;
      }
      modalMap.forEach((entry) => {
        entry.lenis?.destroy();
        stopSliderLoop(entry);
        entry.slider?.destroy?.();
      });
      modalMap.clear();
      setModalLenis(null);
      activeId = null;
      document.body.dataset.socialStatus = "is-closed";
    });
  }

  // odyn:/pages/social.js
  function setInitialStates3(container, { reducedMotion: reducedMotion2, state }) {
    state.filters = [...container.querySelectorAll(".filter_button_list")];
    state.items = [...container.querySelectorAll(".hero_socials_contain")];
    state.index = [...container.querySelectorAll(".hero_socials_index")];
    if (reducedMotion2) return;
    if (state.index.length) {
      gsap.set(state.index, { autoAlpha: 0, xPercent: 32 });
    }
    if (state.filters.length) {
      gsap.set(state.filters, { autoAlpha: 0, xPercent: 12 });
    }
    if (state.items.length) {
      gsap.set(state.items, { yPercent: 75, autoAlpha: 0 });
    }
  }
  function enter3(container, { isFirstLoad, reducedMotion: reducedMotion2, state }) {
    const tl = gsap.timeline({ defaults: { ease: "ease-transition" } });
    tl.addLabel("text", isFirstLoad ? 0 : 0.4);
    if (state.index.length) {
      tl.to(state.index, {
        xPercent: 0,
        duration: 0.81
      }, "text+=0.6").to(state.index, {
        autoAlpha: 1,
        duration: 0,
        ease: "none"
      }, "<");
    }
    if (state.filters.length) {
      tl.to(state.filters, {
        autoAlpha: 1,
        xPercent: 0,
        duration: 0.5,
        stagger: 0.06,
        clearProps: "opacity,visibility,transform"
      }, "text+=0.3");
    }
    if (state.items.length) {
      tl.to(state.items, {
        yPercent: 0,
        duration: 0.81,
        stagger: 0.08,
        autoAlpha: 1
      }, "text+=0.2");
    }
    return tl;
  }
  function init3(container) {
    initBasicFilterSetupMultiMatch(container);
    initSocialModal();
    return () => {
    };
  }
  var social_default = {
    setInitialStates: setInitialStates3,
    enter: enter3,
    init: init3
  };

  // odyn:/pages/bts.js
  function setInitialStates4(container, { reducedMotion: reducedMotion2, state }) {
    state.enterText = [];
    if (reducedMotion2) return;
    container.querySelectorAll('[data-enter="text"]').forEach((element) => {
      const split = createSplitText(element, { type: "words,chars" });
      if (!split) return;
      hideWordChars(split.instance);
      const delay2 = Number(element.getAttribute("data-enter-delay") || 0);
      state.enterText.push({
        split: split.instance,
        delay: Number.isFinite(delay2) ? Math.max(0, delay2) : 0
      });
    });
  }
  function enter4(container, { isFirstLoad, reducedMotion: reducedMotion2, state }) {
    const tl = gsap.timeline({ defaults: { ease: "ease-transition" } });
    if (reducedMotion2) {
      state.enterText.forEach(({ split }) => {
        gsap.set(split.words, { x: 0, opacity: 1 });
        gsap.set(split.chars, { x: 0 });
      });
      return tl;
    }
    tl.addLabel("text", isFirstLoad ? 0 : 0.4);
    state.enterText.forEach(({ split, delay: delay2 }) => {
      tl.add(
        animateWordChars(split),
        `text+=${delay2}`
      );
    });
    return tl;
  }
  function init4(container) {
    initBTSScroll(container);
  }
  var bts_default = { setInitialStates: setInitialStates4, enter: enter4, init: init4 };

  // odyn:/components/initLaunchesMinimap.js
  function initLaunchesMinimap(container, { navigate }) {
    const list = container.querySelector("[data-launches-minimap]");
    if (!list) return null;
    const viewport = list.parentElement;
    const originals = [...list.children];
    const savedAttributes = /* @__PURE__ */ new Map();
    const originalScrollLeft = viewport.scrollLeft;
    function set(element, name, value) {
      if (!savedAttributes.has(element)) savedAttributes.set(element, /* @__PURE__ */ new Map());
      const saved = savedAttributes.get(element);
      if (!saved.has(name)) saved.set(name, element.getAttribute(name));
      if (value === null) element.removeAttribute(name);
      else element.setAttribute(name, String(value));
    }
    const controller = new AbortController();
    const listen = (target, type, callback, options = {}) => {
      target.addEventListener(type, callback, { ...options, signal: controller.signal });
    };
    const idFor = (element) => element.getAttribute("data-launch-id")?.trim() || "";
    const records = originals.map((item) => ({
      item,
      id: idFor(item),
      control: item.querySelector(".hero_minimap_inner"),
      index: -1
    }));
    const byId = /* @__PURE__ */ new Map();
    const duplicates = /* @__PURE__ */ new Set();
    for (const record of records) {
      if (byId.has(record.id)) duplicates.add(record.id);
      byId.set(record.id, record);
    }
    byId.delete("");
    duplicates.forEach((id) => byId.delete(id));
    const byItem = new Map(records.map((record) => [record.item, record]));
    let current = [];
    let selected = null;
    let stopped = false;
    let destroyed = false;
    let pointer = null;
    let dragged = false;
    let warned = false;
    set(list, "data-minimap-ready", "");
    set(list, "aria-label", "Launch project navigation");
    set(viewport, "data-minimap-viewport", "");
    records.forEach(({ item, control }) => {
      set(item, "data-minimap-active", "false");
      if (!control) return;
      set(control, "data-minimap-select", "");
      set(control, "role", "button");
      set(control, "tabindex", "-1");
      if (control.tagName === "BUTTON") set(control, "type", "button");
    });
    function keepVisible(record) {
      if (stopped || pointer || !record || viewport.scrollWidth <= viewport.clientWidth) return;
      const bounds = viewport.getBoundingClientRect();
      const target = record.control.getBoundingClientRect();
      let left = viewport.scrollLeft;
      if (target.left < bounds.left) left += target.left - bounds.left;
      else if (target.right > bounds.right) left += target.right - bounds.right;
      viewport.scrollLeft = Math.max(0, Math.min(viewport.scrollWidth - viewport.clientWidth, left));
    }
    function paint(record, active) {
      if (!record?.control) return;
      set(record.item, "data-minimap-active", active);
      set(record.control, "aria-current", active ? "true" : null);
      set(record.control, "tabindex", active ? "0" : "-1");
    }
    function select(index) {
      if (stopped) return;
      const active = current.find((record) => record.index === index) || null;
      if (active === selected) return;
      paint(selected, false);
      selected = active;
      paint(selected, true);
      if (!selected && current[0]) set(current[0].control, "tabindex", "0");
      else if (current[0] && current[0] !== selected) set(current[0].control, "tabindex", "-1");
      keepVisible(selected);
    }
    function render(slides) {
      if (stopped) return;
      selected = null;
      records.forEach((record) => {
        record.index = -1;
        paint(record, false);
        set(record.item, "data-filter-status", "not-active");
        set(record.item, "aria-hidden", "true");
      });
      const counts = /* @__PURE__ */ new Map();
      slides.forEach((slide) => {
        const id = idFor(slide);
        counts.set(id, (counts.get(id) || 0) + 1);
      });
      current = slides.flatMap((slide, index) => {
        const id = idFor(slide);
        const record = byId.get(id);
        if (!record?.control || counts.get(id) !== 1) return [];
        record.index = index;
        const name = slide.getAttribute("data-launch-title")?.trim() || slide.querySelector(".hero_launches_title")?.textContent.trim() || id.replace(/-/g, " ");
        set(record.control, "aria-label", `Show ${name}, project ${index + 1} of ${slides.length}`);
        set(record.item, "data-filter-status", "active");
        set(record.item, "aria-hidden", "false");
        return [record];
      });
      if (!warned && current.length !== slides.length) {
        warned = true;
        console.warn("[launches-minimap] Some slides have no unique matching thumbnail. Bind data-launch-id to the project Slug on both Collection Items, and keep .hero_minimap_inner inside every thumbnail.");
      }
      list.replaceChildren(...current.map((record) => record.item));
      set(viewport, "hidden", current.length ? null : "");
      viewport.scrollLeft = 0;
      if (current[0]) set(current[0].control, "tabindex", "0");
      select(0);
    }
    function recordFor(target) {
      const item = target.closest?.(".hero_minimap_item");
      const record = byItem.get(item);
      return record?.index >= 0 ? record : null;
    }
    listen(list, "click", (event) => {
      const record = recordFor(event.target);
      if (!record) return;
      event.preventDefault();
      event.stopPropagation();
      if (dragged && event.detail !== 0) return;
      navigate(record.index);
    });
    listen(list, "keydown", (event) => {
      const record = recordFor(event.target);
      if (!record || event.altKey || event.ctrlKey || event.metaKey) return;
      let position = current.indexOf(record);
      if (event.key === "ArrowRight") position = Math.min(current.length - 1, position + 1);
      else if (event.key === "ArrowLeft") position = Math.max(0, position - 1);
      else if (event.key === "Home") position = 0;
      else if (event.key === "End") position = current.length - 1;
      else if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      event.stopPropagation();
      const target = current[position];
      target.control.focus({ preventScroll: true });
      keepVisible(target);
      navigate(target.index);
    });
    listen(list, "transitionend", (event) => {
      if (event.propertyName === "width" && event.target.matches(".hero_minimap_inner")) keepVisible(selected);
    });
    listen(window, "resize", () => keepVisible(selected));
    listen(list, "dragstart", (event) => event.preventDefault());
    listen(viewport, "pointerdown", (event) => {
      if (event.isPrimary === false || event.button > 0) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
      dragged = false;
    });
    listen(window, "pointermove", (event) => {
      if (pointer?.id === event.pointerId && Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 5) dragged = true;
    });
    listen(window, "pointerup", (event) => {
      if (pointer?.id === event.pointerId) pointer = null;
    });
    listen(window, "pointercancel", (event) => {
      if (pointer?.id === event.pointerId) {
        pointer = null;
        dragged = true;
      }
    });
    listen(window, "blur", () => {
      pointer = null;
      dragged = false;
    });
    function suspend() {
      stopped = true;
      controller.abort();
    }
    function destroy() {
      if (destroyed) return;
      destroyed = true;
      suspend();
      list.replaceChildren(...originals);
      savedAttributes.forEach((attributes, element) => attributes.forEach((value, name) => {
        if (value === null) element.removeAttribute(name);
        else element.setAttribute(name, value);
      }));
      viewport.scrollLeft = originalScrollLeft;
    }
    return { render, select, suspend, destroy };
  }

  // odyn:/components/initFilteredLaunchesSlider.js
  function initFilteredLaunchesSlider(container, { deferText = false } = {}) {
    const CARD_TEXT_OFFSETS = {
      charX: "0.25vw",
      wordX: "1vw"
      // Optional word offset
    };
    const wrapper = container.querySelector('[data-smooothy="2"]');
    if (!wrapper || typeof Smooothy === "undefined") return;
    const group = wrapper.closest("[data-filter-group]") || container;
    const buttons = [...group.querySelectorAll("[data-filter-target]")];
    const originals = [...wrapper.children];
    if (!originals.length) return;
    const empty = group.querySelector("[data-filter-empty]");
    const progress = container.querySelector("[data-testimonial-progress]");
    const previous = container.querySelector("[data-slider-prev]");
    const next = container.querySelector("[data-slider-next]");
    const counters = [...container.querySelectorAll('[data-count-display="launches"]')];
    const normalize = (value) => (value || "").trim().toLowerCase();
    function tokensFor(item) {
      const collected = [...item.querySelectorAll("[data-filter-name-collect]")].map((node) => normalize(node.getAttribute("data-filter-name-collect"))).filter(Boolean);
      const values = collected.length ? collected : normalize(item.getAttribute("data-filter-name")).split(/\s+/);
      return new Set(values.flatMap((value) => value.split(/\s+/)).filter(Boolean));
    }
    const allItems = originals;
    const tokens = new Map(allItems.map((item) => [item, tokensFor(item)]));
    const originalAttributes = new Map(allItems.map((item) => [item, {
      style: item.getAttribute("style"),
      status: item.getAttribute("data-filter-status"),
      aria: item.getAttribute("aria-hidden"),
      active: item.getAttribute("data-launch-active")
    }]));
    const readyBefore = wrapper.getAttribute("data-launch-active-ready");
    const originalCursor = wrapper.style.cursor;
    const dragElements = [...wrapper.querySelectorAll("a, img")];
    const originalDraggable = new Map(dragElements.map((element) => [element, element.getAttribute("draggable")]));
    dragElements.forEach((element) => element.setAttribute("draggable", "false"));
    const controller = new AbortController();
    const listen = (target, type, callback, options = {}) => {
      target?.addEventListener(type, callback, { ...options, signal: controller.signal });
    };
    let stopped = false;
    let disposed = false;
    let frame;
    let count = originals.length;
    let activeFilter = null;
    let minimap = null;
    let currentItems = originals;
    let filtering = false;
    let activeCard = null;
    let textRevealed = !deferText;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const textContext = gsap.context(() => {
    }, container);
    const cards = new Map(originals.map((item) => [item, {
      item,
      text: [...item.querySelectorAll("[data-launch-text]")].filter(
        (element) => !element.parentElement?.closest("[data-launch-text]")
      ),
      entries: null,
      animation: null
    }]));
    function prepareCardText(card) {
      if (card.entries || motion.matches || !card.text.length) return;
      card.entries = card.text.flatMap((element) => {
        const result = createSplitText(element, { type: "words,chars" });
        return result ? [{ split: result.instance }] : [];
      });
      card.entries.forEach(({ split }) => hideWordChars(split, CARD_TEXT_OFFSETS));
      card.animation = gsap.timeline({ paused: true });
      card.entries.forEach(({ split }, index) => {
        card.animation.add(animateWordChars(split), index * 0.08);
      });
    }
    function hideCardText(card) {
      if (!card) return;
      card.animation?.pause(0, true);
      card.entries?.forEach(({ split }) => hideWordChars(split, CARD_TEXT_OFFSETS));
      if (card.text.length) gsap.set(card.text, { opacity: 0 });
    }
    function showCardText(card) {
      if (!card) return;
      prepareCardText(card);
      if (card.text.length) gsap.set(card.text, { opacity: 1 });
      if (motion.matches) {
        card.animation?.totalProgress(1).pause();
        card.entries?.forEach(({ split }) => {
          gsap.set(split.words, { x: 0, opacity: 1 });
          gsap.set(split.chars, { x: 0 });
        });
        return;
      }
      card.entries?.forEach(({ split }) => hideWordChars(split, CARD_TEXT_OFFSETS));
      card.animation?.invalidate().restart();
    }
    textContext.add(() => {
      cards.forEach((card) => {
        prepareCardText(card);
        hideCardText(card);
        card.item.setAttribute("data-launch-active", "false");
      });
      wrapper.setAttribute("data-launch-active-ready", "");
    });
    function selectActive(index) {
      if (stopped || filtering) return;
      const selected = count ? Math.max(0, Math.min(count - 1, index)) : -1;
      minimap?.select(selected);
      const nextCard = cards.get(currentItems[selected]) || null;
      if (nextCard === activeCard) return;
      textContext.add(() => {
        if (activeCard) activeCard.item.setAttribute("data-launch-active", "false");
        hideCardText(activeCard);
        activeCard = nextCard;
        if (activeCard) activeCard.item.setAttribute("data-launch-active", "true");
        if (textRevealed) showCardText(activeCard);
      });
    }
    function revealActiveText() {
      if (stopped || textRevealed) return;
      textRevealed = true;
      textContext.add(() => showCardText(activeCard));
    }
    if (motion.addEventListener) listen(motion, "change", () => {
      if (!stopped && motion.matches && textRevealed) {
        textContext.add(() => showCardText(activeCard));
      }
    });
    function paintProgress(core) {
      if (!progress || stopped) return;
      const value = count === 0 ? 0 : count === 1 ? 1 : core.progress;
      progress.style.transform = `scaleX(${Number.isFinite(value) ? value : 0})`;
    }
    const slider = new Smooothy(wrapper, {
      infinite: count >= 6,
      snap: true,
      dragSensitivity: 5e-3,
      lerpFactor: 0.23,
      scrollInput: false,
      onUpdate: paintProgress,
      onSlideChange: selectActive
    });
    slider.virtualScroll?.destroy();
    const resizeSlider = slider.resize.bind(slider);
    slider.resize = () => {
      if (stopped || disposed) return;
      resizeSlider();
    };
    minimap = initLaunchesMinimap(group, {
      navigate(index) {
        if (stopped || !Number.isInteger(index) || index < 0 || index >= count) return;
        if (document.documentElement.classList.contains("is-transitioning")) return;
        slider.goToIndex(index);
        if (slider.config.infinite) {
          slider.target += Math.round((slider.current - slider.target) / count) * count;
        }
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || count === 1) {
          slider.current = slider.target;
          slider.speed = 0;
          slider.update();
          selectActive(index);
        }
      }
    });
    function setControlEnabled(control, enabled) {
      if (!control) return;
      control.setAttribute("aria-disabled", String(!enabled));
      if ("disabled" in control) control.disabled = !enabled;
    }
    function applyFilter(value) {
      if (stopped) return;
      const target = normalize(value) || "all";
      if (target === activeFilter) return;
      activeFilter = target;
      const matches = (item) => target === "all" || tokens.get(item).has(target);
      const visible = originals.filter(matches);
      count = visible.length;
      filtering = true;
      slider.paused = true;
      slider.kill();
      slider.isDragging = false;
      for (const item of allItems) {
        const included = matches(item);
        item.setAttribute("data-filter-status", included ? "active" : "not-active");
        item.setAttribute("aria-hidden", String(!included));
        if (!included) item.querySelectorAll("video").forEach((video) => video.pause());
      }
      wrapper.replaceChildren(...visible);
      minimap?.render(visible);
      currentItems = visible;
      slider.items = visible;
      slider.config.infinite = count >= 6;
      slider.resize();
      filtering = false;
      selectActive(count ? 0 : -1);
      if (count > 1) {
        slider.init();
        slider.paused = false;
      }
      wrapper.style.cursor = "default";
      buttons.forEach((button) => {
        const selected = (normalize(button.getAttribute("data-filter-target")) || "all") === target;
        button.setAttribute("data-filter-status", selected ? "active" : "not-active");
        button.setAttribute("aria-pressed", String(selected));
      });
      setControlEnabled(previous, count > 1);
      setControlEnabled(next, count > 1);
      counters.forEach((counter) => {
        counter.textContent = String(count).padStart(2, "0");
      });
      if (empty) empty.hidden = count !== 0;
      paintProgress(slider);
    }
    listen(group, "click", (event) => {
      const button = event.target.closest("[data-filter-target]");
      if (!button || !buttons.includes(button)) return;
      event.preventDefault();
      applyFilter(button.getAttribute("data-filter-target"));
    });
    listen(previous, "click", (event) => {
      event.preventDefault();
      if (count > 1) slider.goToPrev();
    });
    listen(next, "click", (event) => {
      event.preventDefault();
      if (count > 1) slider.goToNext();
    });
    const wheelSensitivity = 5e-3;
    listen(document, "wheel", (event) => {
      if (stopped || !wrapper.isConnected || count < 2 || slider.isDragging) return;
      if (event.defaultPrevented || event.ctrlKey || event.metaKey) return;
      if (document.documentElement.classList.contains("is-transitioning")) return;
      if (["is-active", "is-open"].includes(document.body.dataset.navigationStatus)) return;
      if (document.body.dataset.socialStatus === "is-open") return;
      if (document.querySelector('[data-bunny-lightbox-status="active"], dialog[open], [aria-modal="true"][aria-hidden="false"]')) return;
      const target = event.target instanceof Element ? event.target : null;
      if (target?.closest('[data-slider-wheel-ignore], input, textarea, select, [contenteditable]:not([contenteditable="false"]), [data-lenis-prevent], [data-lenis-prevent-wheel]')) return;
      let delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (event.deltaMode === 1) delta *= 16;
      else if (event.deltaMode === 2) delta *= window.innerHeight;
      if (!Number.isFinite(delta) || delta === 0) return;
      let nextTarget = slider.target - delta * wheelSensitivity;
      if (!slider.config.infinite) {
        nextTarget = Math.max(Math.min(0, slider.maxScroll), Math.min(0, nextTarget));
      }
      if (nextTarget === slider.target) return;
      event.preventDefault();
      event.stopPropagation();
      slider.target = nextTarget;
    }, { passive: false });
    listen(wrapper, "dragstart", (event) => event.preventDefault(), { capture: true });
    listen(wrapper, "selectstart", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (!target?.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')) event.preventDefault();
    });
    let pointer = null;
    let dragged = false;
    listen(wrapper, "pointerdown", (event) => {
      if (event.isPrimary === false || event.button !== void 0 && event.button !== 0) return;
      pointer = null;
      dragged = false;
      if (count < 2) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
    });
    listen(window, "pointermove", (event) => {
      if (!pointer || event.pointerId !== pointer.id) return;
      if (Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 5) dragged = true;
    });
    listen(window, "pointerup", (event) => {
      if (pointer?.id === event.pointerId) pointer = null;
    });
    listen(window, "pointercancel", (event) => {
      if (pointer?.id === event.pointerId) {
        pointer = null;
        dragged = true;
      }
    });
    listen(window, "blur", () => {
      pointer = null;
      dragged = false;
      slider.isDragging = false;
      slider.isTouching = false;
    });
    listen(wrapper, "click", (event) => {
      if (dragged && event.detail !== 0 && event.target.closest("a")) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, { capture: true });
    const initial = buttons.find((button) => button.getAttribute("data-filter-status") === "active");
    applyFilter(initial?.getAttribute("data-filter-target") || "all");
    function tick() {
      if (stopped) return;
      if (count > 1) slider.update();
      frame = requestAnimationFrame(tick);
    }
    tick();
    function stop() {
      if (stopped) return;
      stopped = true;
      cancelAnimationFrame(frame);
      clearTimeout(slider.resizeTimeout);
      controller.abort();
      slider.paused = true;
      minimap?.suspend();
      cards.forEach((card) => card.animation?.pause());
    }
    onPageSuspend(stop);
    function dispose() {
      if (disposed) return;
      disposed = true;
      stop();
      window.pageSuspendFunctions?.delete(stop);
      slider.destroy();
      minimap?.destroy();
      textContext.revert();
      wrapper.replaceChildren(...originals);
      allItems.forEach((item) => {
        const saved = originalAttributes.get(item);
        for (const [attribute, value] of [["style", saved.style], ["data-filter-status", saved.status], ["aria-hidden", saved.aria], ["data-launch-active", saved.active]]) {
          if (value === null) item.removeAttribute(attribute);
          else item.setAttribute(attribute, value);
        }
      });
      if (readyBefore === null) wrapper.removeAttribute("data-launch-active-ready");
      else wrapper.setAttribute("data-launch-active-ready", readyBefore);
      wrapper.style.cursor = originalCursor;
      dragElements.forEach((element) => {
        const value = originalDraggable.get(element);
        if (value === null) element.removeAttribute("draggable");
        else element.setAttribute("draggable", value);
      });
    }
    dispose.revealText = revealActiveText;
    return dispose;
  }

  // odyn:/pages/launches.js
  function initBeforeEnter2(container, { state }) {
    const heading = container.querySelector(".hero_launches_heading");
    const addedTextEntry = heading && !heading.closest("[data-enter]");
    if (addedTextEntry) heading.setAttribute("data-enter", "text");
    const disposeSlider = initFilteredLaunchesSlider(container, {
      deferText: true
    });
    state.revealLaunchesText = disposeSlider?.revealText;
    return () => {
      disposeSlider?.();
      if (addedTextEntry) heading.removeAttribute("data-enter");
    };
  }
  function setInitialStates5(container, { reducedMotion: reducedMotion2, state }) {
    state.filters = container.querySelectorAll(".hero_launches_filters");
    state.index = container.querySelector(".hero_launches_index");
    state.minimap = container.querySelector(".hero_minimap_contain");
    state.cards = [];
    if (reducedMotion2) return;
    const viewportWidth = document.documentElement.clientWidth || window.innerWidth;
    state.cards = [...container.querySelectorAll('[data-smooothy="2"] .hero_launches_video')].map((element) => ({ element, rect: element.getBoundingClientRect() })).filter(({ rect }) => rect.width > 0 && rect.height > 0 && rect.right > 0 && rect.left < viewportWidth).sort((a, b) => a.rect.left - b.rect.left).map(({ element }) => element);
    if (state.cards.length) {
      gsap.set(state.cards, {
        clipPath: "inset(100% 0% 0% 0%)"
      });
      state.cards.forEach((card) => {
        const media = card.querySelector(".cover-media");
        if (media) {
          gsap.set(media, { scale: 1.4 });
        }
      });
    }
    if (state.index) gsap.set(state.index, { autoAlpha: 0, x: "0.6vw" });
    if (state.filters.length) gsap.set(state.filters, { autoAlpha: 0 });
    if (state.minimap) gsap.set(state.minimap, { autoAlpha: 0 });
  }
  function enter5(container, { isFirstLoad, reducedMotion: reducedMotion2, state }) {
    const tl = gsap.timeline({ defaults: { ease: "ease-transition" } });
    tl.addLabel("text", isFirstLoad ? 0 : 0.4);
    tl.call(
      () => state.revealLaunchesText?.(),
      [],
      reducedMotion2 ? 0 : "text+=0.05"
    );
    if (reducedMotion2) {
      state.cards.forEach((card) => {
        const media = card.querySelector(".cover-media");
        if (media) {
          gsap.set(media, { clearProps: "transform" });
        }
      });
      if (state.index) gsap.set(state.index, { clearProps: "opacity,visibility,transform" });
      if (state.filters.length) gsap.set(state.filters, { clearProps: "opacity,visibility,transform" });
      return tl;
    }
    state.cards.forEach((card, index) => {
      const at = `text+=0.15`;
      const media = card.querySelector(".cover-media");
      tl.to(card, {
        clipPath: "inset(0% 0% 0% 0%)",
        duration: 0.81,
        clearProps: "clipPath"
      }, at);
      if (media) {
        tl.to(media, {
          scale: 1,
          duration: 0.9,
          clearProps: "transform"
        }, at);
      }
    });
    if (state.index) {
      tl.set(state.index, { autoAlpha: 1, immediateRender: false }, "text+=0.5").to(state.index, {
        x: 0,
        duration: 0.45,
        clearProps: "opacity,visibility,transform"
      }, "<");
    }
    if ([state.minimap, state.filters]) {
      tl.to([state.minimap, state.filters], {
        autoAlpha: 1,
        duration: 0.4,
        ease: "ease-fade",
        clearProps: "opacity,visibility"
      }, "text+=0.25");
    }
    return tl;
  }
  var launches_default = {
    setInitialStates: setInitialStates5,
    initBeforeEnter: initBeforeEnter2,
    enter: enter5
  };

  // odyn:/pages/launchCase.js
  function setInitialStates6(container, { isFirstLoad, reducedMotion: reducedMotion2, state }) {
  }
  function intro(container, { isFirstLoad, reducedMotion: reducedMotion2, state }) {
    const q = (s) => container.querySelectorAll(s);
    const tl = gsap.timeline({ defaults: { ease: "ease-transition" } });
    return tl;
  }
  function initInfoModal(container) {
    const modal = container.querySelector(".modal_video_wrap");
    const panel = modal?.querySelector(".modal_video_contain");
    const overlay = modal?.querySelector("[data-overlay-close]");
    if (!modal || !panel || !overlay) return;
    const events = createPageEvents();
    const openButtons = [...container.querySelectorAll("[data-open-info]")];
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timeline;
    let isOpen = false;
    let isVisible = false;
    let stopped = false;
    let opener;
    let scrollLock = null;
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    if (!modal.hasAttribute("aria-label") && !modal.hasAttribute("aria-labelledby")) {
      modal.setAttribute("aria-label", "Project information");
    }
    modal.setAttribute("aria-hidden", "true");
    modal.inert = true;
    panel.setAttribute("tabindex", "-1");
    panel.setAttribute("data-lenis-prevent", "");
    overlay.setAttribute("type", "button");
    overlay.setAttribute("aria-label", "Close project information");
    openButtons.forEach((button) => {
      button.setAttribute("aria-expanded", "false");
    });
    gsap.set(modal, { autoAlpha: 0 });
    gsap.set(panel, {
      xPercent: motion.matches ? 0 : 140,
      autoAlpha: 0
    });
    gsap.set(overlay, { autoAlpha: 0 });
    function lockScroll() {
      if (scrollLock) return;
      scrollLock = {
        overflow: document.body.style.overflow,
        priority: document.body.style.getPropertyPriority("overflow"),
        wasStopped: lenis?.isStopped
      };
      document.body.style.overflow = "hidden";
      lenis?.stop();
    }
    function unlockScroll(resume = true) {
      if (!scrollLock) return;
      document.body.style.setProperty(
        "overflow",
        scrollLock.overflow,
        scrollLock.priority
      );
      if (resume && !scrollLock.wasStopped) lenis?.start();
      scrollLock = null;
    }
    function animateModalOpen(button) {
      if (stopped || isOpen) return;
      overlay.style.pointerEvents = "auto";
      container.querySelectorAll("[data-bunny-player-init] .bunny-player__video").forEach((video) => video.pause());
      timeline?.kill();
      if (!isVisible) {
        gsap.set(panel, {
          xPercent: motion.matches ? 0 : 140,
          autoAlpha: 0
        });
      }
      isOpen = true;
      isVisible = true;
      opener = button;
      lockScroll();
      modal.inert = false;
      modal.setAttribute("aria-hidden", "false");
      openButtons.forEach((element) => {
        element.setAttribute("aria-expanded", "true");
      });
      gsap.set(modal, { autoAlpha: 1 });
      gsap.set(panel, { visibility: "inherit" });
      const duration = motion.matches ? 0.15 : TIMING.slow;
      if (motion.matches) {
        gsap.set(panel, { xPercent: 0 });
      }
      timeline = gsap.timeline();
      timeline.to(panel, {
        xPercent: 0,
        autoAlpha: 1,
        duration,
        ease: "ease-transition"
      }, 0).to(overlay, {
        autoAlpha: 1,
        duration,
        ease: "ease-transition"
      }, 0);
      panel.focus({ preventScroll: true });
    }
    function animateModalClose() {
      if (stopped || !isOpen) return;
      overlay.style.pointerEvents = "none";
      timeline?.kill();
      isOpen = false;
      openButtons.forEach((element) => {
        element.setAttribute("aria-expanded", "false");
      });
      const duration = motion.matches ? 0.15 : TIMING.normal;
      if (motion.matches) {
        gsap.set(panel, { xPercent: 0 });
      }
      timeline = gsap.timeline({
        onComplete: () => {
          isVisible = false;
          if (opener?.isConnected) {
            opener.focus({ preventScroll: true });
          }
          modal.inert = true;
          modal.setAttribute("aria-hidden", "true");
          gsap.set(modal, { autoAlpha: 0 });
          panel.scrollTop = 0;
          unlockScroll();
        }
      });
      timeline.to(panel, {
        xPercent: motion.matches ? 0 : 140,
        autoAlpha: 0,
        duration,
        ease: "ease-transition"
      }, 0).to(overlay, {
        autoAlpha: 0,
        duration,
        ease: "ease-transition"
      }, 0);
    }
    openButtons.forEach((button) => {
      events.on(button, "click", (event) => {
        event.preventDefault();
        animateModalOpen(button);
      });
    });
    modal.querySelectorAll("[data-overlay-close], [data-close-info]").forEach((button) => {
      events.on(button, "click", (event) => {
        event.preventDefault();
        animateModalClose();
      });
    });
    events.on(document, "keydown", (event) => {
      if (!isVisible || stopped) return;
      if (event.key === "Escape") {
        event.preventDefault();
        animateModalClose();
      }
      if (event.key !== "Tab") return;
      const targets = [
        ...modal.querySelectorAll(
          "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]"
        )
      ].filter(
        (element) => element.tabIndex >= 0 && !element.closest("[inert]") && element.getClientRects().length
      );
      const first = targets[0] || panel;
      const last = targets[targets.length - 1] || panel;
      const active = document.activeElement;
      if (event.shiftKey && (active === first || !targets.includes(active))) {
        event.preventDefault();
        last.focus({ preventScroll: true });
      } else if (!event.shiftKey && (active === last || !targets.includes(active))) {
        event.preventDefault();
        first.focus({ preventScroll: true });
      }
    });
    if (motion.addEventListener) {
      events.on(motion, "change", () => {
        if (!stopped && motion.matches && timeline?.isActive()) {
          timeline.totalProgress(1);
        }
      });
    }
    const stopModal = () => {
      if (stopped) return;
      stopped = true;
      timeline?.kill();
      unlockScroll(false);
    };
    onPageSuspend(stopModal);
    return () => {
      stopModal();
      window.pageSuspendFunctions?.delete(stopModal);
    };
  }
  function init5(container) {
    const soundIntent = consumeSoundIntent();
    initBunnyPlayer(container, { soundIntent });
    const disposeInfoModal = initInfoModal(container);
    const cursor = container.querySelector("[data-video-cursor]");
    if (!cursor || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return disposeInfoModal;
    const events = createPageEvents();
    gsap.set(cursor, { xPercent: -100, yPercent: -100, autoAlpha: 0 });
    const xTo = gsap.quickTo(cursor, "x", { duration: 0.3, ease: "ease-transition" });
    const yTo = gsap.quickTo(cursor, "y", { duration: 0.3, ease: "ease-transition" });
    const cursorGap = 16;
    let visible = false;
    const hideCursor = () => {
      gsap.set(cursor, { autoAlpha: 0 });
      visible = false;
    };
    events.on(window, "mousemove", (event) => {
      const x = event.clientX - cursorGap;
      const y = event.clientY - cursorGap;
      xTo(x, visible ? void 0 : x);
      yTo(y, visible ? void 0 : y);
      if (!visible) {
        gsap.set(cursor, { autoAlpha: 1 });
        visible = true;
      }
    }, { passive: true });
    events.on(document.documentElement, "mouseleave", hideCursor);
    events.on(window, "blur", hideCursor);
    const stopCursor = () => {
      hideCursor();
      xTo.tween.kill();
      yTo.tween.kill();
    };
    onPageSuspend(stopCursor);
    return () => {
      disposeInfoModal?.();
      stopCursor();
      window.pageSuspendFunctions?.delete(stopCursor);
    };
  }
  var launchCase_default = {
    setInitialStates: setInitialStates6,
    intro,
    init: init5
  };

  // odyn:/pages/error.js
  var heroSplit = null;
  function setInitialStates7(container) {
  }
  function init6(container) {
    initVideoTimeline(container);
    return () => {
      heroSplit?.revert?.();
      heroSplit = null;
    };
  }
  var error_default = {
    setInitialStates: setInitialStates7,
    init: init6
  };

  // odyn:/components/transitions.js
  var PAGES = { home: home_default, about: about_default, social: social_default, bts: bts_default, launches: launches_default, "launch-video": launchCase_default, timeline: about_default, leaderboard: about_default, error: error_default };
  var TRANSITION = { duration: 1.1, ease: "ease-parallax" };
  var PRELOADER = {
    duration: 0.45,
    // How long the black overlay takes to fade out
    enterAt: 0.15
    // When the page's enter timeline starts during that fade
  };
  var rmMQ = window.matchMedia("(prefers-reduced-motion: reduce)");
  var reducedMotion = rmMQ.matches;
  var initialized = false;
  var onceFunctionsInitialized = false;
  var isTransitioning = false;
  var incomingPage = null;
  var activePage = null;
  var outgoingWork = null;
  function setTransitionCursor(active) {
    document.documentElement.classList.toggle("is-transitioning", active);
  }
  function setTransitioning(active) {
    isTransitioning = active;
    setTransitionCursor(active);
  }
  var updateMotion = (event) => {
    reducedMotion = event.matches;
  };
  if (rmMQ.addEventListener) rmMQ.addEventListener("change", updateMotion);
  else rmMQ.addListener?.(updateMotion);
  window.pageCleanupFunctions = window.pageCleanupFunctions || /* @__PURE__ */ new Set();
  window.pageSuspendFunctions = window.pageSuspendFunctions || /* @__PURE__ */ new Set();
  var getTriggers = () => typeof ScrollTrigger === "undefined" ? [] : ScrollTrigger.getAll();
  var refreshScroll = () => {
    lenis?.resize();
    if (typeof ScrollTrigger !== "undefined") ScrollTrigger.refresh();
  };
  var registerCleanup = (cleanup) => {
    if (typeof cleanup === "function") window.pageCleanupFunctions.add(cleanup);
  };
  var safelyRun = (callbacks) => callbacks.forEach((fn) => {
    try {
      fn();
    } catch (error) {
      console.warn("Page cleanup failed:", error);
    }
  });
  function initOnceFunctions() {
    initLenis();
    if (onceFunctionsInitialized) return;
    onceFunctionsInitialized = true;
    document.addEventListener("click", (event) => {
      if (event.target.closest?.("[data-launch-card]")) requestSoundOnNextLoad();
    });
  }
  function initBeforeEnterFunctions(data, isFirstLoad = false) {
    const container = data.next.container;
    const page = PAGES[data.next.namespace] || null;
    const options = { isFirstLoad, reducedMotion, state: {} };
    const context = gsap.context(() => {
    }, container);
    incomingPage = { container, page, options, context };
    context.add(() => {
      initDisplayCount(container);
      registerCleanup(
        page?.initBeforeEnter?.(container, options)
      );
      options.state.enterText = prepareEnterText(container, options);
      options.state.enterIcons = prepareEnterIcons(container, options);
      registerCleanup(
        page?.setInitialStates?.(container, options)
      );
    });
    applyThemeFrom(container);
  }
  function initAfterEnterFunctions(state) {
    const { container, page, options, context } = state;
    context.add(() => {
      initSplitText(container);
      initSplitTextScrollReveal(container);
      initBasicFunctions(document);
      initScrollTriggerAnimations(document);
      initMenu(document);
      registerCleanup(page?.init?.(container, options));
      observePageSize(container);
    });
  }
  function runPageOnceAnimation(next) {
    return gsap.timeline().call(resetPage, [next], 0);
  }
  function runPageLeaveAnimation(current) {
    const wrap = document.querySelector("[data-transition-wrap]");
    const dark = wrap?.querySelector("[data-transition-dark]");
    const tl = gsap.timeline({ onComplete: () => current.remove() });
    if (reducedMotion) return tl.set(current, { autoAlpha: 0 });
    if (wrap) tl.set(wrap, { zIndex: 2 }, 0);
    if (dark) tl.fromTo(dark, { autoAlpha: 0 }, {
      autoAlpha: 0.8,
      duration: TRANSITION.duration,
      ease: TRANSITION.ease
    }, 0);
    tl.fromTo(current, { y: "0vh", scale: 1 }, {
      y: "-25vh",
      scale: 0.97,
      duration: TRANSITION.duration,
      ease: TRANSITION.ease
    }, 0);
    if (dark) tl.set(dark, { autoAlpha: 0 });
    return tl;
  }
  function createPageEnterAnimation(state) {
    if (!state || state.enterStarted) return null;
    state.enterStarted = true;
    state.options.reducedMotion = reducedMotion;
    let animation;
    state.context.add(() => {
      const entries = state.options.state.enterText;
      entries.forEach((entry) => {
        entry.animation = animateWordChars(entry.split, entry.animationOptions);
      });
      animation = state.page?.enter?.(state.container, state.options) || gsap.timeline();
      if (!("text" in animation.labels)) {
        animation.addLabel("text", state.options.isFirstLoad ? 0 : 0.4);
      }
      entries.forEach(({ animation: textAnimation, delay: delay2 }) => {
        animation.add(textAnimation, `text+=${delay2}`);
      });
      addEnterIconAnimations(animation, state.options.state.enterIcons, state.options);
    });
    if (reducedMotion) animation?.totalProgress?.(1);
    return animation;
  }
  function runPageEnterAnimation(next) {
    const tl = gsap.timeline();
    if (reducedMotion) return tl.set(next, {
      autoAlpha: 1,
      onComplete: () => setTransitionCursor(false)
    });
    tl.set(next, { zIndex: 3 }, 0);
    tl.fromTo(next, { y: "100vh" }, {
      y: "0vh",
      duration: TRANSITION.duration,
      ease: TRANSITION.ease,
      onComplete: () => setTransitionCursor(false)
    }, 0);
    const pageAnimation = createPageEnterAnimation(incomingPage);
    if (pageAnimation) tl.add(pageAnimation, 0);
    return tl;
  }
  function defaultIntro(container) {
    const tl = gsap.timeline({ defaults: { ease: "ease-transition" } });
    const items = container.querySelectorAll("[data-animate]:not([data-enter])");
    if (items.length) tl.fromTo(items, { autoAlpha: 0, y: 24 }, {
      autoAlpha: 1,
      y: 0,
      duration: TIMING.slow,
      stagger: 0.06,
      clearProps: "transform"
    });
    return tl;
  }
  function playIntro(state) {
    let animation;
    state.context.add(() => {
      animation = state.page?.intro?.(state.container, state.options);
    });
    if (state.options.reducedMotion) animation?.progress?.(1);
    return animation;
  }
  function parkOutgoingWork(container) {
    outgoingWork = {
      cleanups: [...window.pageCleanupFunctions],
      triggers: getTriggers(),
      context: activePage?.context
    };
    window.pageCleanupFunctions.clear();
    const suspend = [...window.pageSuspendFunctions];
    window.pageSuspendFunctions.clear();
    outgoingWork.triggers.forEach((trigger) => trigger.disable(false));
    activePage?.context.getTweens().forEach((tween) => tween.pause());
    safelyRun(suspend);
    container.querySelectorAll("video").forEach((video) => video.pause());
  }
  function destroyOutgoingWork() {
    if (!outgoingWork) return;
    const work = outgoingWork;
    outgoingWork = null;
    safelyRun(work.cleanups);
    work.triggers.forEach((trigger) => trigger.kill());
    work.context?.revert();
  }
  function resetPage(container) {
    gsap.set(container, { clearProps: "position,top,left,right,zIndex,transform" });
    window.scrollTo(0, 0);
    lenis?.scrollTo(0, { immediate: true, force: true });
  }
  function runPreloaderAnimation(state) {
    const preloader = document.querySelector("[data-preloader]");
    const revealPage = () => {
      preloader?.remove();
      lenis?.start();
      setTransitionCursor(false);
    };
    if (!preloader || reducedMotion) {
      revealPage();
      return createPageEnterAnimation(state);
    }
    const tl = gsap.timeline();
    tl.to(preloader, {
      autoAlpha: 0,
      duration: PRELOADER.duration,
      ease: "ease-fade",
      onComplete: revealPage
    }, 0);
    const pageAnimation = createPageEnterAnimation(state);
    if (pageAnimation) {
      tl.add(pageAnimation, PRELOADER.enterAt);
    }
    return tl;
  }
  async function finishPage(data, { firstLoad = false } = {}) {
    const state = incomingPage;
    resetPage(state.container);
    if (!firstLoad) resetWebflow(data);
    initAfterEnterFunctions(state);
    activePage = state;
    refreshScroll();
    if (firstLoad) {
      await runPreloaderAnimation(state);
    } else {
      lenis?.start();
      setTransitionCursor(false);
      await createPageEnterAnimation(state);
    }
    await playIntro(state);
    setTransitioning(false);
  }
  function observePageSize(container) {
    if (typeof ResizeObserver === "undefined") return;
    let timer;
    let lastWidth;
    let lastHeight;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      const changed = lastWidth !== void 0 && (width !== lastWidth || height !== lastHeight);
      lastWidth = width;
      lastHeight = height;
      if (!changed) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (!isTransitioning && container.isConnected) refreshScroll();
      }, 150);
    });
    observer.observe(container);
    const stop = () => {
      clearTimeout(timer);
      observer.disconnect();
    };
    window.pageSuspendFunctions.add(stop);
    registerCleanup(stop);
  }
  var themeConfig = {
    light: { nav: "dark", transition: "light" },
    dark: { nav: "light", transition: "dark" }
  };
  function applyThemeFrom(container) {
    const theme = container.dataset.pageTheme;
    if (!theme) return;
    const config = themeConfig[theme] || themeConfig.light;
    document.body.dataset.pageTheme = theme;
    const nav = document.querySelector("[data-theme-nav]");
    const transition = document.querySelector("[data-theme-transition]");
    if (nav) nav.dataset.themeNav = config.nav;
    if (transition) transition.dataset.themeTransition = config.transition;
  }
  function resetWebflow(data) {
    const dom = new DOMParser().parseFromString(data.next.html, "text/html");
    for (const [target, source, attribute] of [
      [document.documentElement, dom.documentElement, "data-wf-page"],
      [document.body, dom.body, "data-page-type"]
    ]) {
      const value = source.getAttribute(attribute);
      if (value === null) target.removeAttribute(attribute);
      else target.setAttribute(attribute, value);
    }
    window.Webflow?.destroy?.();
    window.Webflow?.ready?.();
    window.Webflow?.require?.("ix2")?.init?.();
    const nextNodes = dom.querySelectorAll("[data-nav] [data-barba-update], nav [data-barba-update]");
    document.querySelectorAll("[data-nav] [data-barba-update], nav [data-barba-update]").forEach((current, index) => {
      const next = nextNodes[index];
      if (!next) return;
      for (const attribute of ["class", "aria-current"]) {
        const value = next.getAttribute(attribute);
        if (value === null) current.removeAttribute(attribute);
        else current.setAttribute(attribute, value);
      }
    });
    document.querySelectorAll("a[href]").forEach((link) => {
      const url = new URL(link.href, location.href);
      const current = url.origin === location.origin && url.pathname === location.pathname;
      link.classList.toggle("w--current", current);
    });
  }
  function initPageTransitions() {
    if (initialized) return;
    initialized = true;
    history.scrollRestoration = "manual";
    barba.init({
      debug: false,
      timeout: 7e3,
      preventRunning: true,
      transitions: [{
        name: "default",
        sync: true,
        async once(data) {
          setTransitioning(true);
          initOnceFunctions();
          lenis?.stop();
          initBeforeEnterFunctions(data, true);
          await runPageOnceAnimation(data.next.container);
          await finishPage(data, { firstLoad: true });
        },
        beforeLeave(data) {
          setTransitioning(true);
          lenis?.stop();
          resetMenuForNavigation();
          parkOutgoingWork(data.current.container);
        },
        beforeEnter(data) {
          gsap.set(data.next.container, { position: "fixed", top: 0, left: 0, right: 0, zIndex: 3 });
          initBeforeEnterFunctions(data);
        },
        leave: (data) => runPageLeaveAnimation(data.current.container),
        enter: (data) => runPageEnterAnimation(data.next.container),
        afterLeave: destroyOutgoingWork,
        // With sync:true, both animations finish before afterLeave/afterEnter.
        afterEnter: (data) => finishPage(data)
      }]
    });
  }

  // odyn:/main.js
  if ("scrollRestoration" in history) {
    history.scrollRestoration = "manual";
  }
  window.scrollTo(0, 0);
  initPageTransitions();
})();
//# sourceMappingURL=data:application/json;base64,eyJ2ZXJzaW9uIjozLCJzb3VyY2VzIjpbIi91dGlscy9jb25maWcuanMiLCIvdXRpbHMvbGVuaXMuanMiLCIvdXRpbHMvc3BsaXR0ZXh0LmpzIiwiL3V0aWxzL2xpZmVjeWNsZS5qcyIsIi9jb21wb25lbnRzL2ljb25TeXN0ZW0uanMiLCIvdXRpbHMvY3Vyc29yLmpzIiwiL2NvbXBvbmVudHMvdGV4dHVyZU92ZXJsYXkuanMiLCIvY29tcG9uZW50cy9pbml0VmlkZW9TZXR1cC5qcyIsIi91dGlscy91dGlsaXRpZXMuanMiLCIvdXRpbHMvc291bmRJbnRlbnQuanMiLCIvY29tcG9uZW50cy9zY3JvbGxBbmltYXRpb25zLmpzIiwiL2NvbXBvbmVudHMvbWVudS5qcyIsIi9jb21wb25lbnRzL3ZpZGVvVGltZWxpbmUuanMiLCIvcGFnZXMvaG9tZS5qcyIsIi9wYWdlcy9hYm91dC5qcyIsIi9jb21wb25lbnRzL2luaXRGaWx0ZXJNdWx0aU1hdGNoLmpzIiwiL2NvbXBvbmVudHMvaW5pdFNvY2lhbE1vZGFsLmpzIiwiL3BhZ2VzL3NvY2lhbC5qcyIsIi9wYWdlcy9idHMuanMiLCIvY29tcG9uZW50cy9pbml0TGF1bmNoZXNNaW5pbWFwLmpzIiwiL2NvbXBvbmVudHMvaW5pdEZpbHRlcmVkTGF1bmNoZXNTbGlkZXIuanMiLCIvcGFnZXMvbGF1bmNoZXMuanMiLCIvcGFnZXMvbGF1bmNoQ2FzZS5qcyIsIi9wYWdlcy9lcnJvci5qcyIsIi9jb21wb25lbnRzL3RyYW5zaXRpb25zLmpzIiwiL21haW4uanMiXSwic291cmNlc0NvbnRlbnQiOlsiLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0gLy9cbi8vIEdMT0JBTCBDT05GSUdcbi8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09IC8vXG5cbmdzYXAucmVnaXN0ZXJQbHVnaW4oQ3VzdG9tRWFzZSk7XG5DdXN0b21FYXNlLmNyZWF0ZShcImVhc2UtZmFkZVwiLCBcIjAuMjUsIDAuMSwgMC4yNSwgMVwiKTtcbkN1c3RvbUVhc2UuY3JlYXRlKFwiZWFzZS10cmFuc2l0aW9uXCIsIFwiMC4yMiwgMSwgMC4yOTgsIDAuOTU1XCIpO1xuQ3VzdG9tRWFzZS5jcmVhdGUoXCJlYXNlLXBhcmFsbGF4XCIsIFwiMC43MywgMC4wNSwgMC4xMTIsIDFcIilcbkN1c3RvbUVhc2UuY3JlYXRlKFwiZWFzZS1pbi1vdXRcIiwgXCIwLjY3MzgsIDAsIDAsIDFcIik7XG5DdXN0b21FYXNlLmNyZWF0ZShcImVhc2UtbWVudVwiLCBcIjAuNzYsIDAsIDAuMjQsIDFcIilcblxuXG4vLyBUaW1pbmdcbmV4cG9ydCBjb25zdCBUSU1JTkcgPSB7XG4gIG9mZnNldDogMzc1LFxuICBmYXN0OiAwLjMsXG4gIG1lZGl1bTogMC41LFxuICBub3JtYWw6IDAuNzUsXG4gIHNsb3c6IDEuMDc1LFxuICBzbG93ZXI6IDEuMjUsXG4gIHN0YWdnZXI6IDAuMDUsXG59O1xuXG4vLyBCcmVha3BvaW50c1xuZXhwb3J0IGZ1bmN0aW9uIGNoZWNrSXNNb2JpbGUoKSB7XG4gIHJldHVybiB3aW5kb3cubWF0Y2hNZWRpYShcIihtYXgtd2lkdGg6IDc2N3B4KVwiKS5tYXRjaGVzO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY2hlY2tJc1RhYmxldCgpIHtcbiAgcmV0dXJuIHdpbmRvdy5tYXRjaE1lZGlhKFwiKG1heC13aWR0aDogOTkxcHgpXCIpLm1hdGNoZXM7XG59XG5cbmV4cG9ydCBsZXQgaXNUYWJsZXQgPSBjaGVja0lzVGFibGV0KCk7XG5leHBvcnQgbGV0IGlzTW9iaWxlID0gY2hlY2tJc01vYmlsZSgpO1xuXG5leHBvcnQgZnVuY3Rpb24gdXBkYXRlQnJlYWtwb2ludHMoKSB7XG4gIGlzVGFibGV0ID0gY2hlY2tJc1RhYmxldCgpO1xuICBpc01vYmlsZSA9IGNoZWNrSXNNb2JpbGUoKTtcbn1cblxuZXhwb3J0IGNvbnN0IG1tID0gZ3NhcC5tYXRjaE1lZGlhKCk7XG5cbi8vIENsZWFudXAgcmVnaXN0cnlcbndpbmRvdy5wYWdlQ2xlYW51cEZ1bmN0aW9ucyA9IHdpbmRvdy5wYWdlQ2xlYW51cEZ1bmN0aW9ucyB8fCBuZXcgU2V0KCk7XG53aW5kb3cucGFnZVN1c3BlbmRGdW5jdGlvbnMgPSB3aW5kb3cucGFnZVN1c3BlbmRGdW5jdGlvbnMgfHwgbmV3IFNldCgpO1xuXG4vLyBVdGlsaXR5XG5leHBvcnQgZnVuY3Rpb24gZGVsYXkobiA9IDIwMDApIHtcbiAgcmV0dXJuIG5ldyBQcm9taXNlKChkb25lKSA9PiBzZXRUaW1lb3V0KGRvbmUsIG4pKTtcbn0iLCIvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PSAvL1xuLy8gTEVOSVMgU01PT1RIIFNDUk9MTElOR1xuLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0gLy9cblxuZXhwb3J0IGxldCBsZW5pcztcbmV4cG9ydCBsZXQgbW9kYWxMZW5pcztcblxuZXhwb3J0IGZ1bmN0aW9uIHNldE1vZGFsTGVuaXMoaW5zdGFuY2UpIHtcbiAgbW9kYWxMZW5pcyA9IGluc3RhbmNlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaW5pdExlbmlzKCkge1xuICBpZiAod2luZG93LldlYmZsb3c/LmVudj8uKFwiZWRpdG9yXCIpKSByZXR1cm47XG4gIGlmICh0eXBlb2YgTGVuaXMgPT09IFwidW5kZWZpbmVkXCIpIHJldHVybjtcbiAgaWYgKGxlbmlzKSByZXR1cm47XG5cbiAgbGVuaXMgPSBuZXcgTGVuaXMoe1xuICAgIGxlcnA6IDAuMTY1LFxuICAgIHdoZWVsTXVsdGlwbGllcjogMS4yNSxcbiAgfSk7XG5cbiAgaWYgKHR5cGVvZiBTY3JvbGxUcmlnZ2VyICE9PSBcInVuZGVmaW5lZFwiKSBsZW5pcy5vbihcInNjcm9sbFwiLCBTY3JvbGxUcmlnZ2VyLnVwZGF0ZSk7XG5cbiAgZ3NhcC50aWNrZXIuYWRkKCh0aW1lKSA9PiB7XG4gICAgbGVuaXM/LnJhZih0aW1lICogMTAwMCk7XG4gICAgbW9kYWxMZW5pcz8ucmFmKHRpbWUgKiAxMDAwKTtcbiAgfSk7XG4gIGdzYXAudGlja2VyLmxhZ1Ntb290aGluZygwKTtcblxuICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgKGUpID0+IHtcbiAgICBpZiAoZS50YXJnZXQuY2xvc2VzdChcIiN0by10b3BcIikpIHtcbiAgICAgIGxlbmlzLnNjcm9sbFRvKDAsIHsgZHVyYXRpb246IDEgfSk7XG4gICAgICByZXR1cm47XG4gICAgfVxuXG4gICAgY29uc3QgYW5jaG9yID0gZS50YXJnZXQuY2xvc2VzdCgnYVtocmVmXj1cIiNcIl0nKTtcbiAgICBpZiAoIWFuY2hvcikgcmV0dXJuO1xuXG4gICAgY29uc3QgaHJlZiA9IGFuY2hvci5nZXRBdHRyaWJ1dGUoXCJocmVmXCIpO1xuICAgIGlmIChocmVmID09PSBcIiNcIikgcmV0dXJuO1xuXG4gICAgbGV0IHRhcmdldDtcbiAgICB0cnkgeyB0YXJnZXQgPSBkb2N1bWVudC5nZXRFbGVtZW50QnlJZChkZWNvZGVVUklDb21wb25lbnQoaHJlZi5zbGljZSgxKSkpOyB9IGNhdGNoIHsgcmV0dXJuOyB9XG4gICAgaWYgKCF0YXJnZXQpIHJldHVybjtcblxuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgIGxlbmlzLnNjcm9sbFRvKHRhcmdldCwgeyBkdXJhdGlvbjogMS4yLCBvZmZzZXQ6IDIwIH0pO1xuICB9LCB0cnVlKTtcbn0iLCIvLyBTaGFyZWQgc3BsaXR0aW5nICsgdGV4dCBhbmltYXRpb24gaGVscGVycy5cbi8vIEV4aXN0aW5nIGxpbmUvd29yZC9jaGFyYWN0ZXIgcmV2ZWFscyByZXRhaW4gdGhlaXIgZGVmYXVsdHMuXG5pbXBvcnQgeyBUSU1JTkcgfSBmcm9tIFwiLi9jb25maWcuanNcIjtcblxuY29uc3Qgc3BsaXRDb25maWcgPSB7XG4gIGxpbmVzOiB7IGR1cmF0aW9uOiBUSU1JTkcuc2xvdywgc3RhZ2dlcjogMC4wMyB9LFxuICB3b3JkczogeyBkdXJhdGlvbjogMC42LCBzdGFnZ2VyOiAwLjA2IH0sXG4gIGNoYXJzOiB7IGR1cmF0aW9uOiAwLjQsIHN0YWdnZXI6IDAuMDEgfSxcbn07XG5jb25zdCBwcmVmZXJzUmVkdWNlZE1vdGlvbiA9ICgpID0+XG4gIHdpbmRvdy5tYXRjaE1lZGlhPy4oXCIocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogcmVkdWNlKVwiKS5tYXRjaGVzO1xuY29uc3QgYWRkQ2xlYW51cCA9IChmbikgPT4ge1xuICB3aW5kb3cucGFnZUNsZWFudXBGdW5jdGlvbnMgfHw9IG5ldyBTZXQoKTtcbiAgd2luZG93LnBhZ2VDbGVhbnVwRnVuY3Rpb25zLmFkZChmbik7XG59O1xuXG4vLyBFeGlzdGluZyBBUEk6IGNyZWF0ZVNwbGl0VGV4dChlbGVtZW50KSAtPiB7IGluc3RhbmNlLCB0eXBlIH0uXG4vLyBOZXcgb3B0aW9uYWwgY29uZmlnOiB7IHR5cGU6IFwid29yZHMsY2hhcnNcIiwgd29yZHNDbGFzczogXCJ3b3JkXCIsIC4uLiB9LlxuLy8gVGhlIGZpcnN0IGNhbGwgb3ducyB0aGUgc3BsaXQ7IGxhdGVyIGNhbGxzIHJldXNlIGl0IHVudGlsIHBhZ2UgY2xlYW51cC5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVTcGxpdFRleHQoZWxlbWVudCwgb3B0aW9ucyA9IHt9KSB7XG4gIGlmICghZWxlbWVudCkgcmV0dXJuIG51bGw7XG4gIGlmIChlbGVtZW50Ll9zcGxpdEluc3RhbmNlKSB7XG4gICAgcmV0dXJuIHsgaW5zdGFuY2U6IGVsZW1lbnQuX3NwbGl0SW5zdGFuY2UsIHR5cGU6IGVsZW1lbnQuX3NwbGl0VHlwZSB9O1xuICB9XG4gIGlmIChlbGVtZW50LnRleHRTcGxpdCkge1xuICAgIGNvbnNvbGUud2FybihcIltzcGxpdHRleHRdIFJlbW92ZSBkYXRhLXNwbGl0LXRleHQgYmVmb3JlIHVzaW5nIGFub3RoZXIgc3BsaXQgb24gdGhpcyBlbGVtZW50LlwiLCBlbGVtZW50KTtcbiAgICByZXR1cm4gbnVsbDtcbiAgfVxuICBpZiAodHlwZW9mIFNwbGl0VGV4dCA9PT0gXCJ1bmRlZmluZWRcIikge1xuICAgIGdzYXAuc2V0KGVsZW1lbnQsIHsgYXV0b0FscGhhOiAxIH0pO1xuICAgIHJldHVybiBudWxsO1xuICB9XG4gIGdzYXAucmVnaXN0ZXJQbHVnaW4oU3BsaXRUZXh0KTtcblxuICBjb25zdCB0eXBlID0gKG9wdGlvbnMudHlwZSB8fCBlbGVtZW50LmRhdGFzZXQuc3BsaXRSZXZlYWwgfHwgXCJsaW5lc1wiKS5yZXBsYWNlKC9cXHMvZywgXCJcIik7XG4gIGNvbnN0IHdvcmRDaGFycyA9IHR5cGUgPT09IFwid29yZHMsY2hhcnNcIjtcbiAgY29uc3Qgc3BsaXRUeXBlcyA9IHdvcmRDaGFycyA/IFwid29yZHMsY2hhcnNcIlxuICAgIDogdHlwZSA9PT0gXCJsaW5lc1wiID8gXCJsaW5lc1wiXG4gICAgICA6IHR5cGUgPT09IFwid29yZHNcIiA/IFwibGluZXMsd29yZHNcIiA6IFwibGluZXMsd29yZHMsY2hhcnNcIjtcbiAgY29uc3Qgc3BsaXRJbnN0YW5jZSA9IFNwbGl0VGV4dC5jcmVhdGUoZWxlbWVudCwge1xuICAgIGF1dG9TcGxpdDogIXdvcmRDaGFycyxcbiAgICBtYXNrOiB3b3JkQ2hhcnMgPyB1bmRlZmluZWQgOiBcImxpbmVzXCIsXG4gICAgbGluZXNDbGFzczogXCJsaW5lXCIsXG4gICAgd29yZHNDbGFzczogXCJ3b3JkXCIsXG4gICAgY2hhcnNDbGFzczogXCJsZXR0ZXJcIixcbiAgICAuLi4od29yZENoYXJzID8ge1xuICAgICAgdGFnOiBcInNwYW5cIixcbiAgICAgIGlnbm9yZTogXCJbZGF0YS1zcGxpdC1pZ25vcmVdXCIsXG4gICAgICByZWR1Y2VXaGl0ZVNwYWNlOiBmYWxzZSxcbiAgICAgIGFyaWE6IGVsZW1lbnQuZ2V0QXR0cmlidXRlKFwiYXJpYS1oaWRkZW5cIikgPT09IFwidHJ1ZVwiID8gXCJub25lXCIgOiBcImF1dG9cIixcbiAgICB9IDoge30pLFxuICAgIC4uLm9wdGlvbnMsXG4gICAgdHlwZTogc3BsaXRUeXBlcyxcbiAgfSk7XG4gIGVsZW1lbnQuX3NwbGl0SW5zdGFuY2UgPSBzcGxpdEluc3RhbmNlO1xuICBlbGVtZW50Ll9zcGxpdFR5cGUgPSB0eXBlO1xuICBhZGRDbGVhbnVwKCgpID0+IHtcbiAgICBzcGxpdEluc3RhbmNlLnJldmVydCgpO1xuICAgIGRlbGV0ZSBlbGVtZW50Ll9zcGxpdEluc3RhbmNlO1xuICAgIGRlbGV0ZSBlbGVtZW50Ll9zcGxpdFR5cGU7XG4gIH0pO1xuICBnc2FwLnNldChlbGVtZW50LCB7IGF1dG9BbHBoYTogMSB9KTtcbiAgcmV0dXJuIHsgaW5zdGFuY2U6IHNwbGl0SW5zdGFuY2UsIHR5cGUgfTtcbn1cblxuLy8gRXhpc3RpbmcgdmVydGljYWwgcmV2ZWFsIGhlbHBlcnMsIGFsc28gdXNlZCBieSB0aGUgc29jaWFsIG1vZGFsLlxuZXhwb3J0IGZ1bmN0aW9uIGhpZGVTcGxpdFRleHQoc3BsaXRJbnN0YW5jZSwgdHlwZSkge1xuICBpZiAoc3BsaXRJbnN0YW5jZT8uW3R5cGVdKSB7XG4gICAgZ3NhcC5zZXQoc3BsaXRJbnN0YW5jZVt0eXBlXSwgeyB5UGVyY2VudDogMTUwLCBvcGFjaXR5OiAwIH0pO1xuICB9XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhbmltYXRlU3BsaXRUZXh0KHNwbGl0SW5zdGFuY2UsIHR5cGUsIGFuaW1hdGlvbkNvbmZpZyA9IHt9KSB7XG4gIHJldHVybiBnc2FwLmZyb21UbyhzcGxpdEluc3RhbmNlW3R5cGVdLCB7IHlQZXJjZW50OiAxNTAsIG9wYWNpdHk6IDAgfSwge1xuICAgIHlQZXJjZW50OiAwLFxuICAgIG9wYWNpdHk6IDEsXG4gICAgLi4uc3BsaXRDb25maWdbdHlwZV0sXG4gICAgZWFzZTogXCJlYXNlLXRyYW5zaXRpb25cIixcbiAgICBpbW1lZGlhdGVSZW5kZXI6IGZhbHNlLFxuICAgIC4uLmFuaW1hdGlvbkNvbmZpZyxcbiAgfSk7XG59XG5cbi8vIENhbGwgZHVyaW5nIHNldEluaXRpYWxTdGF0ZXMsIGJlZm9yZSB0aGUgaW5jb21pbmcgY29udGFpbmVyIGlzIGV4cG9zZWQuXG4vLyBTcGxpdC1vbmx5IHVzZXJzIGNhbiBza2lwIHRoaXMgYW5kIHNldCB0aGVpciBvd24gaW5pdGlhbCBzdHlsZXMgaW5zdGVhZC5cbmV4cG9ydCBmdW5jdGlvbiBoaWRlV29yZENoYXJzKHNwbGl0SW5zdGFuY2UsIHsgd29yZFggPSA2NCwgY2hhclggPSAxMiB9ID0ge30pIHtcbiAgaWYgKCFzcGxpdEluc3RhbmNlIHx8IHByZWZlcnNSZWR1Y2VkTW90aW9uKCkpIHJldHVybjtcbiAgZ3NhcC5zZXQoc3BsaXRJbnN0YW5jZS53b3JkcywgeyB4OiB3b3JkWCwgb3BhY2l0eTogMCB9KTtcbiAgZ3NhcC5zZXQoc3BsaXRJbnN0YW5jZS5jaGFycywgeyB4OiBjaGFyWCB9KTtcbn1cblxuLy8gT21pdHRlZC9pbnZhbGlkIGF0dHJpYnV0ZXMgdXNlIHRoZSBoZWxwZXIgZGVmYXVsdHMuIE9ubHkgeCBvZmZzZXRzIG1heSBiZSBuZWdhdGl2ZS5cbmZ1bmN0aW9uIHJlYWRFbnRlck51bWJlcihlbGVtZW50LCBuYW1lLCBhbGxvd05lZ2F0aXZlID0gZmFsc2UpIHtcbiAgY29uc3QgcmF3ID0gZWxlbWVudC5nZXRBdHRyaWJ1dGUoYGRhdGEtZW50ZXItJHtuYW1lfWApO1xuICBpZiAocmF3ID09PSBudWxsIHx8IHJhdy50cmltKCkgPT09IFwiXCIpIHJldHVybiB1bmRlZmluZWQ7XG4gIGNvbnN0IHZhbHVlID0gTnVtYmVyKHJhdyk7XG4gIHJldHVybiBOdW1iZXIuaXNGaW5pdGUodmFsdWUpICYmIChhbGxvd05lZ2F0aXZlIHx8IHZhbHVlID49IDApID8gdmFsdWUgOiB1bmRlZmluZWQ7XG59XG5cbi8vIFNoYXJlZCBwcmVwYXJhdGlvbiBmb3IgZXZlcnkgaW5jb21pbmcgcGFnZS4gUGFnZSBob29rcyByZXVzZSB0aGVzZSByZWNvcmRzLlxuZXhwb3J0IGZ1bmN0aW9uIHByZXBhcmVFbnRlclRleHQoY29udGFpbmVyLCB7IHJlZHVjZWRNb3Rpb24gPSBmYWxzZSB9ID0ge30pIHtcbiAgaWYgKHJlZHVjZWRNb3Rpb24gfHwgcHJlZmVyc1JlZHVjZWRNb3Rpb24oKSkgcmV0dXJuIFtdO1xuICBjb25zdCBlbnRyaWVzID0gW107XG4gIGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1lbnRlcj1cInRleHRcIl0nKS5mb3JFYWNoKChlbGVtZW50KSA9PiB7XG4gICAgLy8gVGhlIG91dGVyIHRleHQgdGFyZ2V0IG93bnMgaXRzIGRlc2NlbmRhbnRzOyBpZ25vcmVkIHN1YnRyZWVzIHN0YXkgaW50YWN0LlxuICAgIGlmIChlbGVtZW50LnBhcmVudEVsZW1lbnQ/LmNsb3Nlc3QoJ1tkYXRhLWVudGVyPVwidGV4dFwiXScpIHx8XG4gICAgICBlbGVtZW50LmNsb3Nlc3QoJ1tkYXRhLXNwbGl0LWlnbm9yZV0nKSkgcmV0dXJuO1xuICAgIGNvbnN0IHJlc3VsdCA9IGNyZWF0ZVNwbGl0VGV4dChlbGVtZW50LCB7IHR5cGU6IFwid29yZHMsY2hhcnNcIiB9KTtcbiAgICBpZiAoIXJlc3VsdCkgcmV0dXJuO1xuICAgIGhpZGVXb3JkQ2hhcnMocmVzdWx0Lmluc3RhbmNlLCB7XG4gICAgICB3b3JkWDogcmVhZEVudGVyTnVtYmVyKGVsZW1lbnQsIFwid29yZC14XCIsIHRydWUpLFxuICAgICAgY2hhclg6IHJlYWRFbnRlck51bWJlcihlbGVtZW50LCBcImNoYXIteFwiLCB0cnVlKSxcbiAgICB9KTtcbiAgICBjb25zdCBkZWxheSA9IE51bWJlcihlbGVtZW50LmdldEF0dHJpYnV0ZShcImRhdGEtZW50ZXItZGVsYXlcIikgfHwgMCk7XG4gICAgZW50cmllcy5wdXNoKHtcbiAgICAgIGVsZW1lbnQsXG4gICAgICBzcGxpdDogcmVzdWx0Lmluc3RhbmNlLFxuICAgICAgZGVsYXk6IE51bWJlci5pc0Zpbml0ZShkZWxheSkgPyBNYXRoLm1heCgwLCBkZWxheSkgOiAwLFxuICAgICAgYW5pbWF0aW9uT3B0aW9uczoge1xuICAgICAgICBkdXJhdGlvbjogcmVhZEVudGVyTnVtYmVyKGVsZW1lbnQsIFwid29yZC1kdXJhdGlvblwiKSxcbiAgICAgICAgY2hhckR1cmF0aW9uOiByZWFkRW50ZXJOdW1iZXIoZWxlbWVudCwgXCJjaGFyLWR1cmF0aW9uXCIpLFxuICAgICAgICB3b3JkU3RhZ2dlcjogcmVhZEVudGVyTnVtYmVyKGVsZW1lbnQsIFwid29yZC1zdGFnZ2VyXCIpLFxuICAgICAgICBjaGFyU3RhZ2dlcjogcmVhZEVudGVyTnVtYmVyKGVsZW1lbnQsIFwiY2hhci1zdGFnZ2VyXCIpLFxuICAgICAgfSxcbiAgICAgIGFuaW1hdGlvbjogbnVsbCxcbiAgICB9KTtcbiAgfSk7XG4gIHJldHVybiBlbnRyaWVzO1xufVxuXG4vLyBSZXR1cm5zIGEgbm9ybWFsIEdTQVAgdGltZWxpbmU6IHRoZSBwYWdlIGRlY2lkZXMgd2hlcmUgdG8gaW5zZXJ0IGl0LlxuLy8gT3BhY2l0eSBpcyBhIHplcm8tZHVyYXRpb24gc2V0OyBlYWNoIHdvcmQgc3RhcnRzIGl0cyBvd24gY2hhcmFjdGVyIHN0YWdnZXIuXG5leHBvcnQgZnVuY3Rpb24gYW5pbWF0ZVdvcmRDaGFycyhzcGxpdEluc3RhbmNlLCB7XG4gIGR1cmF0aW9uID0gMC44NzUsXG4gIGNoYXJEdXJhdGlvbiA9IDAuNTUsXG4gIHdvcmRTdGFnZ2VyID0gMC4wNDAsXG4gIGNoYXJTdGFnZ2VyID0gMC4wMixcbiAgZWFzZSA9IFwiZWFzZS10cmFuc2l0aW9uXCIsXG4gIC4uLnRpbWVsaW5lT3B0aW9uc1xufSA9IHt9KSB7XG4gIGlmICghc3BsaXRJbnN0YW5jZSkgcmV0dXJuIGdzYXAudGltZWxpbmUoKTtcbiAgaWYgKHByZWZlcnNSZWR1Y2VkTW90aW9uKCkpIHtcbiAgICBnc2FwLnNldChzcGxpdEluc3RhbmNlLndvcmRzLCB7IHg6IDAsIG9wYWNpdHk6IDEgfSk7XG4gICAgZ3NhcC5zZXQoc3BsaXRJbnN0YW5jZS5jaGFycywgeyB4OiAwIH0pO1xuICAgIHJldHVybiBnc2FwLnRpbWVsaW5lKCk7XG4gIH1cbiAgY29uc3QgdGwgPSBnc2FwLnRpbWVsaW5lKHRpbWVsaW5lT3B0aW9ucyk7XG4gIHNwbGl0SW5zdGFuY2Uud29yZHMuZm9yRWFjaCgod29yZCwgaW5kZXgpID0+IHtcbiAgICBjb25zdCBhdCA9IGluZGV4ICogd29yZFN0YWdnZXI7XG4gICAgLy8gVXNpbmcgdGhlIGluc3RhbmNlIHdvcmtzIGV2ZW4gaWYgd29yZHNDbGFzcy9jaGFyc0NsYXNzIGFyZSBjdXN0b21pemVkLlxuICAgIGNvbnN0IGNoYXJzID0gc3BsaXRJbnN0YW5jZS5jaGFycy5maWx0ZXIoKGNoYXIpID0+IHdvcmQuY29udGFpbnMoY2hhcikpO1xuICAgIHRsLnNldCh3b3JkLCB7IG9wYWNpdHk6IDEsIGltbWVkaWF0ZVJlbmRlcjogZmFsc2UgfSwgYXQpO1xuICAgIHRsLnRvKHdvcmQsIHsgeDogMCwgZHVyYXRpb24sIGVhc2UgfSwgYXQpO1xuICAgIGlmIChjaGFycy5sZW5ndGgpIHtcbiAgICAgIHRsLnRvKGNoYXJzLCB7IHg6IDAsIGR1cmF0aW9uOiBjaGFyRHVyYXRpb24sIHN0YWdnZXI6IGNoYXJTdGFnZ2VyLCBlYXNlIH0sIGF0KTtcbiAgICB9XG4gIH0pO1xuICByZXR1cm4gdGw7XG59XG5cbi8vIEV4aXN0aW5nIGF0dHJpYnV0ZXMgc3RpbGwgd29yay4gQWRkIGRhdGEtc3BsaXQtcmV2ZWFsPVwid29yZHMsY2hhcnNcIlxuLy8gdG8gb3B0IGEgc2Nyb2xsIGhlYWRpbmcvcGFyYWdyYXBoIGludG8gdGhlIG5ldyBob3Jpem9udGFsIHBhdHRlcm4uXG5leHBvcnQgZnVuY3Rpb24gaW5pdFNwbGl0VGV4dFNjcm9sbFJldmVhbChjb250YWluZXIgPSBkb2N1bWVudCkge1xuICBjb250YWluZXIucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtc3BsaXQ9XCJoZWFkaW5nXCJdJykuZm9yRWFjaCgoaGVhZGluZykgPT4ge1xuICAgIGlmIChoZWFkaW5nLmNsb3Nlc3QoJ1tkYXRhLWVudGVyPVwidGV4dFwiXScpKSByZXR1cm47XG4gICAgaWYgKGhlYWRpbmcuX3NwbGl0U2Nyb2xsUmV2ZWFsKSByZXR1cm47XG4gICAgaWYgKHByZWZlcnNSZWR1Y2VkTW90aW9uKCkgfHwgdHlwZW9mIFNjcm9sbFRyaWdnZXIgPT09IFwidW5kZWZpbmVkXCIpIHtcbiAgICAgIGdzYXAuc2V0KGhlYWRpbmcsIHsgYXV0b0FscGhhOiAxIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBsZXQgdHJpZ2dlciA9IGhlYWRpbmc7XG4gICAgY29uc3Qgc2VsZWN0b3IgPSBoZWFkaW5nLmdldEF0dHJpYnV0ZShcImRhdGEtc3BsaXQtdHJpZ2dlclwiKTtcbiAgICBpZiAoc2VsZWN0b3IpIHtcbiAgICAgIHRyeSB7IHRyaWdnZXIgPSBoZWFkaW5nLmNsb3Nlc3Qoc2VsZWN0b3IpOyB9IGNhdGNoIHsgdHJpZ2dlciA9IG51bGw7IH1cbiAgICAgIGlmICghdHJpZ2dlcikge1xuICAgICAgICBnc2FwLnNldChoZWFkaW5nLCB7IGF1dG9BbHBoYTogMSB9KTtcbiAgICAgICAgY29uc29sZS53YXJuKFwiW3NwbGl0dGV4dF0gZGF0YS1zcGxpdC10cmlnZ2VyIG11c3QgbWF0Y2ggdGhpcyBlbGVtZW50IG9yIGFuIGFuY2VzdG9yLlwiLCBoZWFkaW5nKTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuICAgIH1cbiAgICBjb25zdCBzcGxpdCA9IGNyZWF0ZVNwbGl0VGV4dChoZWFkaW5nKTtcbiAgICBpZiAoIXNwbGl0KSByZXR1cm47XG4gICAgZ3NhcC5yZWdpc3RlclBsdWdpbihTY3JvbGxUcmlnZ2VyKTtcbiAgICBjb25zdCBzY3JvbGxUcmlnZ2VyID0ge1xuICAgICAgdHJpZ2dlcixcbiAgICAgIHN0YXJ0OiBoZWFkaW5nLmdldEF0dHJpYnV0ZShcImRhdGEtc3BsaXQtc3RhcnRcIikgfHwgXCJjbGFtcCh0b3AgODAlKVwiLFxuICAgICAgb25jZTogdHJ1ZSxcbiAgICB9O1xuICAgIGxldCBhbmltYXRpb247XG4gICAgaWYgKHNwbGl0LnR5cGUgPT09IFwid29yZHMsY2hhcnNcIikge1xuICAgICAgaGlkZVdvcmRDaGFycyhzcGxpdC5pbnN0YW5jZSk7XG4gICAgICBhbmltYXRpb24gPSBhbmltYXRlV29yZENoYXJzKHNwbGl0Lmluc3RhbmNlLCB7IHNjcm9sbFRyaWdnZXIgfSk7XG4gICAgfSBlbHNlIHtcbiAgICAgIGhpZGVTcGxpdFRleHQoc3BsaXQuaW5zdGFuY2UsIHNwbGl0LnR5cGUpO1xuICAgICAgYW5pbWF0aW9uID0gYW5pbWF0ZVNwbGl0VGV4dChzcGxpdC5pbnN0YW5jZSwgc3BsaXQudHlwZSwgeyBzY3JvbGxUcmlnZ2VyIH0pO1xuICAgIH1cbiAgICBoZWFkaW5nLl9zcGxpdFNjcm9sbFJldmVhbCA9IGFuaW1hdGlvbjtcbiAgICBhZGRDbGVhbnVwKCgpID0+IHtcbiAgICAgIGFuaW1hdGlvbi5zY3JvbGxUcmlnZ2VyPy5raWxsKCk7XG4gICAgICBhbmltYXRpb24ua2lsbCgpO1xuICAgICAgZGVsZXRlIGhlYWRpbmcuX3NwbGl0U2Nyb2xsUmV2ZWFsO1xuICAgIH0pO1xuICB9KTtcbn1cblxuLy8gRXhpc3RpbmcgbGluZS1tYXNrIGluaXRpYWxpemVyLiBLZWVwIHRoaXMgZm9yIGN1cnJlbnQgZGF0YS1zcGxpdC10ZXh0IGNvbnRlbnQuXG5leHBvcnQgZnVuY3Rpb24gaW5pdFNwbGl0VGV4dChjb250YWluZXIgPSBkb2N1bWVudCkge1xuICBpZiAodHlwZW9mIFNwbGl0VGV4dCA9PT0gXCJ1bmRlZmluZWRcIikgcmV0dXJuO1xuICBnc2FwLnJlZ2lzdGVyUGx1Z2luKFNwbGl0VGV4dCk7XG4gIGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKFwiW2RhdGEtc3BsaXQtdGV4dF1cIikuZm9yRWFjaCgoZWxlbWVudCkgPT4ge1xuICAgIGlmIChlbGVtZW50LmNsb3Nlc3QoJ1tkYXRhLWVudGVyPVwidGV4dFwiXScpKSByZXR1cm47XG4gICAgaWYgKGVsZW1lbnQudGV4dFNwbGl0IHx8IGVsZW1lbnQuX3NwbGl0SW5zdGFuY2UpIHJldHVybjtcbiAgICBjb25zdCBzcGxpdCA9IFNwbGl0VGV4dC5jcmVhdGUoZWxlbWVudCwge1xuICAgICAgdHlwZTogXCJsaW5lc1wiLFxuICAgICAgbGluZXNDbGFzczogXCJsaW5lcy1zcGxpdFwiLFxuICAgICAgbWFzazogXCJsaW5lc1wiLFxuICAgICAgYXV0b1NwbGl0OiB0cnVlLFxuICAgICAgZGVlcFNsaWNlOiB0cnVlLFxuICAgICAgaWdub3JlOiBcIi5uby1zcGxpdFwiLFxuICAgICAgb25TcGxpdDogKHNlbGYpID0+IHtcbiAgICAgICAgZWxlbWVudC50ZXh0U3BsaXQgPSBzZWxmO1xuICAgICAgICBpZiAoZWxlbWVudC5oYXNBdHRyaWJ1dGUoXCJkYXRhLWFuaW1hdGUtc2Nyb2xsXCIpKSB7XG4gICAgICAgICAgcmV0dXJuIGdzYXAuZnJvbVRvKHNlbGYubGluZXMsIHsgeVBlcmNlbnQ6IDE1MCwgb3BhY2l0eTogMCB9LCB7XG4gICAgICAgICAgICB5UGVyY2VudDogMCwgb3BhY2l0eTogMSwgZHVyYXRpb246IFRJTUlORy5zbG93LFxuICAgICAgICAgICAgc3RhZ2dlcjogMC4wMywgZWFzZTogXCJlYXNlLXRyYW5zaXRpb25cIixcbiAgICAgICAgICAgIHNjcm9sbFRyaWdnZXI6IHsgdHJpZ2dlcjogZWxlbWVudCwgc3RhcnQ6IFwiY2xhbXAodG9wIDgwJSlcIiwgb25jZTogdHJ1ZSB9LFxuICAgICAgICAgIH0pO1xuICAgICAgICB9XG4gICAgICAgIHJldHVybiBudWxsO1xuICAgICAgfSxcbiAgICB9KTtcbiAgICBhZGRDbGVhbnVwKCgpID0+IHsgc3BsaXQucmV2ZXJ0KCk7IGRlbGV0ZSBlbGVtZW50LnRleHRTcGxpdDsgfSk7XG4gIH0pO1xufVxuIiwiLy8gU21hbGwgaGVscGVycyBmb3IgY2FsbGJhY2tzIHRoYXQgb3V0bGl2ZSBhIHBhZ2UgKGV2ZW50cywgdGltZXJzLCBhc3luYyB3b3JrKS5cbmV4cG9ydCBmdW5jdGlvbiBjcmVhdGVQYWdlRXZlbnRzKCkge1xuICBjb25zdCBjb250cm9sbGVyID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICB3aW5kb3cucGFnZUNsZWFudXBGdW5jdGlvbnMuYWRkKCgpID0+IGNvbnRyb2xsZXIuYWJvcnQoKSk7XG4gIG9uUGFnZVN1c3BlbmQoKCkgPT4gY29udHJvbGxlci5hYm9ydCgpKTtcbiAgcmV0dXJuIHtcbiAgICBnZXQgZGlzcG9zZWQoKSB7IHJldHVybiBjb250cm9sbGVyLnNpZ25hbC5hYm9ydGVkOyB9LFxuICAgIG9uKHRhcmdldCwgdHlwZSwgbGlzdGVuZXIsIG9wdGlvbnMgPSB7fSkge1xuICAgICAgdGFyZ2V0LmFkZEV2ZW50TGlzdGVuZXIodHlwZSwgbGlzdGVuZXIsIHtcbiAgICAgICAgLi4uKHR5cGVvZiBvcHRpb25zID09PSBcImJvb2xlYW5cIiA/IHsgY2FwdHVyZTogb3B0aW9ucyB9IDogb3B0aW9ucyksXG4gICAgICAgIHNpZ25hbDogY29udHJvbGxlci5zaWduYWwsXG4gICAgICB9KTtcbiAgICB9LFxuICB9O1xufVxuXG5leHBvcnQgZnVuY3Rpb24gb25QYWdlU3VzcGVuZChjYWxsYmFjaykge1xuICB3aW5kb3cucGFnZVN1c3BlbmRGdW5jdGlvbnMgPSB3aW5kb3cucGFnZVN1c3BlbmRGdW5jdGlvbnMgfHwgbmV3IFNldCgpO1xuICB3aW5kb3cucGFnZVN1c3BlbmRGdW5jdGlvbnMuYWRkKGNhbGxiYWNrKTtcbn0iLCJpbXBvcnQgeyBjcmVhdGVQYWdlRXZlbnRzLCBvblBhZ2VTdXNwZW5kIH0gZnJvbSBcIi4uL3V0aWxzL2xpZmVjeWNsZS5qc1wiO1xuLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0gLy9cbi8vIERPVCBJQ09OIFNZU1RFTVxuLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0gLy9cblxuY29uc3QgRE9UX0lDT05fQ09ORklHID0ge1xuICBub2lzZUR1cmF0aW9uOiAwLjgsXG4gIG5vaXNlVGljazogMC4wNyxcbiAgbm9pc2VEZW5zaXR5OiAwLjUsXG4gIHNldHRsZVdpbmRvdzogMC40LFxuICByZWZsaWNrZXJDaGFuY2U6IDAuNixcbiAgbG9ja0RlbGF5OiBbMC4xMiwgMC4yNl0sXG4gIGZsaWNrZXJGYWRlOiAwLjA5LCAgICAgICAgLy8gY3Jvc3NmYWRlIG9uIHRyYW5zaWVudCBmbGlja2VyIHN0ZXBzICgwID0gaGFyZCBjdXRzKVxuICBzZXR0bGVGYWRlOiAwLjE0LCAgICAgICAgIC8vIGZhZGUgZm9yIHRoZSBmaW5hbCBzZXR0bGUgaW50byBhY2NlbnQvYmFzZVxuICBjb2xvcnM6IHtcbiAgICBiYXNlOiAnI0VBRTlFNScsXG4gICAgbG9jazogJyMxNjE3MTYnLFxuICAgIGFjY2VudDogJyNGRjQ1MDAnXG4gIH0sXG4gIGFjY2VudFJhbXA6IFsnI0ZGRTNENicsICcjRkZDM0E4JywgJyNGRjk0NjYnLCAnI0ZGNkEzMycsICcjRkY0NTAwJywgJyNENjNBMDAnXVxufTtcblxuY29uc3QgZG90SWNvbnMgPSB7XG4gIGFycm93OiAnMDAwMDAwMCwwMDAwMTAwLDAwMDAxMTAsMTExMTExMSwwMDAwMTEwLDAwMDAxMDAsMDAwMDAwMCcsXG4gIGhlYXJ0OiAnMDExMDExMCwxMTExMTExLDExMTExMTEsMTExMTExMSwwMTExMTEwLDAwMTExMDAsMDAwMTAwMCcsXG4gIHBsYXk6ICcwMDAwMDAwLDAwMTEwMDAsMDAxMTEwMCwwMDExMTEwLDAwMTExMDAsMDAxMTAwMCwwMDAwMDAwJyxcbiAgc2F2ZWQ6ICcwMTExMTEwLDAxMTExMTAsMDExMTExMCwwMTExMTEwLDAxMTExMTAsMDExMDExMCwwMTAwMDEwJyxcbiAgcGVyc29uOiAnMDAxMTEwMCwwMDExMTAwLDAwMTExMDAsMDExMTExMCwxMDExMTAxLDAwMTAxMDAsMDAxMDEwMCcsXG4gIGdyb3c6ICcwMDAwMDAxLDAwMDAwMTEsMDAwMDExMSwwMDAxMTExLDAwMTExMTEsMDExMTExMSwxMTExMTExJyxcbiAgZGlhbW9uZDogJzAwMDEwMDAsMDAxMTEwMCwwMTExMTEwLDExMTExMTEsMDExMTExMCwwMDExMTAwLDAwMDEwMDAnLFxuICBzcGFya2xlOiAnMTAwMTAwMSwwMTAxMDEwLDAwMTExMDAsMTExMDExMSwwMDExMTAwLDAxMDEwMTAsMTAwMTAwMScsXG4gIHNlbmQ6ICcwMDAwMDEwLDAwMDAxMTAsMDAwMTExMCwwMDExMTEwLDAxMTExMTAsMTEwMDExMCwwMDAwMDEwJyxcbiAgd2F2ZTogJzEwMDAwMDEsMTEwMDEwMSwxMTAwMTExLDExMDExMTEsMTExMTExMSwxMTExMTExLDExMTExMTEnLFxuICBjcm9zczogJzAwMTExMDAsMDEwMDAxMCwxMDEwMTAxLDEwMDEwMDEsMTAxMDEwMSwwMTAwMDEwLDAwMTExMDAnLFxuICBjaXJjbGU6ICcwMTExMTEwLDEwMDAwMDEsMTAxMTEwMSwxMDEwMTAxLDEwMTExMDEsMTAwMDAwMSwwMTExMTEwJyxcbiAgc2VhcmNoOiAnMDExMTAwMCwxMDAwMTAwLDEwMDAxMDAsMTAwMDEwMCwwMTExMTAwLDAwMDAwMTAsMDAwMDAwMSdcbiAgLy8gYWRkIHBhdHRlcm5zIGZyb20gdGhlIGRlc2lnbmVyIHdpZGdldCBoZXJlLCBrZXllZCBieSBkYXRhLWljb24tZ2VuZXJhdGUgdmFsdWVcbn07XG5cbi8vIEVudHJ5IGNhbiBzdGFydCBhbiBpY29uIGJlZm9yZSBpdHMgbm9ybWFsIGhvdmVyL3Njcm9sbCBzZXR1cCBydW5zLlxuY29uc3QgbWFuYWdlZEljb25zID0gbmV3IFdlYWtTZXQoKTtcbmNvbnN0IGluaXRpYWxpemVkSWNvbnMgPSBuZXcgV2Vha1NldCgpO1xuY29uc3QgZW50cnlTdGF0ZXMgPSBuZXcgV2Vha01hcCgpO1xuY29uc3QgcHJlZmVyc1JlZHVjZWRNb3Rpb24gPSAoKSA9PlxuICB3aW5kb3cubWF0Y2hNZWRpYSgnKHByZWZlcnMtcmVkdWNlZC1tb3Rpb246IHJlZHVjZSknKS5tYXRjaGVzO1xuXG5mdW5jdGlvbiB0cmFja0ljb25Xb3JrKGljb25FbCkge1xuICBpZiAobWFuYWdlZEljb25zLmhhcyhpY29uRWwpKSByZXR1cm47XG4gIG1hbmFnZWRJY29ucy5hZGQoaWNvbkVsKTtcbiAgY29uc3Qgc3RvcCA9ICgpID0+IHtcbiAgICBjbGVhckludGVydmFsKGljb25FbC5fbm9pc2UpO1xuICAgIGljb25FbC5fbm9pc2UgPSBudWxsO1xuICAgIGljb25FbC5fdGw/LmtpbGwoKTtcbiAgICBpY29uRWwuX3RsID0gbnVsbDtcbiAgICBnc2FwLmtpbGxUd2VlbnNPZihpY29uRWwuX2RvdHMgfHwgW10pO1xuICAgIGljb25FbC5fcGxheWluZyA9IGZhbHNlO1xuICB9O1xuICBvblBhZ2VTdXNwZW5kKHN0b3ApO1xuICB3aW5kb3cucGFnZUNsZWFudXBGdW5jdGlvbnMuYWRkKCgpID0+IHtcbiAgICBzdG9wKCk7XG4gICAgd2luZG93LnBhZ2VTdXNwZW5kRnVuY3Rpb25zPy5kZWxldGUoc3RvcCk7XG4gICAgbWFuYWdlZEljb25zLmRlbGV0ZShpY29uRWwpO1xuICAgIGluaXRpYWxpemVkSWNvbnMuZGVsZXRlKGljb25FbCk7XG4gICAgaWYgKGVudHJ5U3RhdGVzLmhhcyhpY29uRWwpKSBpY29uRWwucmVtb3ZlQXR0cmlidXRlKCdkYXRhLWljb24tZW50ZXJlZCcpO1xuICAgIGVudHJ5U3RhdGVzLmRlbGV0ZShpY29uRWwpO1xuICB9KTtcbn1cblxuLy8gUmVwbGF5IHRoZSBzYW1lIGVmZmVjdCB1c2VkIGJ5IGhvdmVyLCB3aXRob3V0IGNoYW5naW5nIHRoZSBpY29uJ3MgcGF0dGVybi5cbmV4cG9ydCBmdW5jdGlvbiBwbGF5SWNvbkFuaW1hdGlvbihpY29uRWwpIHtcbiAgaWYgKCFpY29uRWwgfHwgIXdpcmVJY29uRWwoaWNvbkVsLCBpY29uRWwuZGF0YXNldC5pY29uR2VuZXJhdGUpKSByZXR1cm47XG4gIHRyYWNrSWNvbldvcmsoaWNvbkVsKTtcbiAgaWYgKGVudHJ5U3RhdGVzLmhhcyhpY29uRWwpKSB7XG4gICAgZW50cnlTdGF0ZXMuc2V0KGljb25FbCwgJ3N0YXJ0ZWQnKTtcbiAgICBpY29uRWwuc2V0QXR0cmlidXRlKCdkYXRhLWljb24tZW50ZXJlZCcsICcnKTtcbiAgfVxuICBwbGF5RG90SWNvbkdlbmVyYXRlKGljb25FbCwgcHJlZmVyc1JlZHVjZWRNb3Rpb24oKSk7XG59XG5cbi8vIEhvbGQgYSBwYWdlLWVudHJ5IGljb24gaW4gaXRzIGdyZXkgc3RhdGUgdW50aWwgaXRzIHNjaGVkdWxlZCBjYWxsYmFjayBydW5zLlxuZXhwb3J0IGZ1bmN0aW9uIHByZXBhcmVJY29uQW5pbWF0aW9uKGljb25FbCwgeyByZWR1Y2VkTW90aW9uID0gZmFsc2UgfSA9IHt9KSB7XG4gIGlmICghaWNvbkVsIHx8ICF3aXJlSWNvbkVsKGljb25FbCwgaWNvbkVsLmRhdGFzZXQuaWNvbkdlbmVyYXRlKSkgcmV0dXJuIGZhbHNlO1xuICBpZiAoZW50cnlTdGF0ZXMuaGFzKGljb25FbCkpIHJldHVybiB0cnVlO1xuICB0cmFja0ljb25Xb3JrKGljb25FbCk7XG4gIGlmIChyZWR1Y2VkTW90aW9uIHx8IHByZWZlcnNSZWR1Y2VkTW90aW9uKCkpIHtcbiAgICBlbnRyeVN0YXRlcy5zZXQoaWNvbkVsLCAnc3RhcnRlZCcpO1xuICAgIGljb25FbC5zZXRBdHRyaWJ1dGUoJ2RhdGEtaWNvbi1lbnRlcmVkJywgJycpO1xuICAgIHNldEZpbmFsU3RhdGUoaWNvbkVsKTtcbiAgfSBlbHNlIHtcbiAgICBlbnRyeVN0YXRlcy5zZXQoaWNvbkVsLCAncGVuZGluZycpO1xuICAgIGljb25FbC5yZW1vdmVBdHRyaWJ1dGUoJ2RhdGEtaWNvbi1lbnRlcmVkJyk7XG4gICAgZ3NhcC5zZXQoaWNvbkVsLl9kb3RzLCB7IGJhY2tncm91bmRDb2xvcjogRE9UX0lDT05fQ09ORklHLmNvbG9ycy5iYXNlIH0pO1xuICB9XG4gIHJldHVybiB0cnVlO1xufVxuXG4vLyBBbnkgcGFnZSBjYW4gb3B0IGluIHRocm91Z2ggbWFya3VwOyBwYWdlIGhvb2tzIGNhbiBhZGp1c3QgZWFjaCByZWNvcmQncyBgYXRgLlxuZXhwb3J0IGZ1bmN0aW9uIHByZXBhcmVFbnRlckljb25zKGNvbnRhaW5lciwgb3B0aW9ucyA9IHt9KSB7XG4gIGNvbnN0IGVudHJpZXMgPSBbXTtcbiAgY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWVudGVyPVwiaWNvblwiXVtkYXRhLWljb24tZ2VuZXJhdGVdJykuZm9yRWFjaCgoZWxlbWVudCkgPT4ge1xuICAgIGlmICghcHJlcGFyZUljb25BbmltYXRpb24oZWxlbWVudCwgb3B0aW9ucykpIHJldHVybjtcbiAgICBjb25zdCBkZWxheSA9IE51bWJlcihlbGVtZW50LmdldEF0dHJpYnV0ZSgnZGF0YS1lbnRlci1kZWxheScpIHx8IDApO1xuICAgIGVudHJpZXMucHVzaCh7XG4gICAgICBlbGVtZW50LFxuICAgICAgYXQ6IGVsZW1lbnQuZ2V0QXR0cmlidXRlKCdkYXRhLWVudGVyLWF0Jyk/LnRyaW0oKSB8fCAnaWNvbnMnLFxuICAgICAgZGVsYXk6IE51bWJlci5pc0Zpbml0ZShkZWxheSkgPyBNYXRoLm1heCgwLCBkZWxheSkgOiAwLFxuICAgIH0pO1xuICB9KTtcbiAgcmV0dXJuIGVudHJpZXM7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhZGRFbnRlckljb25BbmltYXRpb25zKHRpbWVsaW5lLCBlbnRyaWVzLCB7IHJlZHVjZWRNb3Rpb24gPSBmYWxzZSB9ID0ge30pIHtcbiAgaWYgKCFlbnRyaWVzLmxlbmd0aCkgcmV0dXJuIHRpbWVsaW5lO1xuICBpZiAoISgnaWNvbnMnIGluIHRpbWVsaW5lLmxhYmVscykpIHtcbiAgICB0aW1lbGluZS5hZGRMYWJlbCgnaWNvbnMnLCB0aW1lbGluZS5sYWJlbHMudGV4dCA/PyAwKTtcbiAgfVxuICBlbnRyaWVzLmZvckVhY2goKHsgZWxlbWVudCwgYXQsIGRlbGF5IH0pID0+IHtcbiAgICBpZiAocmVkdWNlZE1vdGlvbiB8fCBwcmVmZXJzUmVkdWNlZE1vdGlvbigpKSB7XG4gICAgICBlbnRyeVN0YXRlcy5zZXQoZWxlbWVudCwgJ3N0YXJ0ZWQnKTtcbiAgICAgIGVsZW1lbnQuc2V0QXR0cmlidXRlKCdkYXRhLWljb24tZW50ZXJlZCcsICcnKTtcbiAgICAgIHNldEZpbmFsU3RhdGUoZWxlbWVudCk7XG4gICAgICByZXR1cm47XG4gICAgfVxuICAgIC8vIEEgY2hpbGQgY3VlIGxldHMgYSBudW1lcmljIGRlbGF5IHdvcmsgd2l0aCBhbnkgR1NBUCBwb3NpdGlvbi9sYWJlbC5cbiAgICAvLyBPbmx5IHRoZSBzdGFydCBpcyBzY2hlZHVsZWQ7IHRoZSBleGlzdGluZyBkb3QgZWZmZWN0IHJ1bnMgaW5kZXBlbmRlbnRseS5cbiAgICBjb25zdCBjdWUgPSBnc2FwLnRpbWVsaW5lKCkuY2FsbChwbGF5SWNvbkFuaW1hdGlvbiwgW2VsZW1lbnRdLCBkZWxheSk7XG4gICAgdGltZWxpbmUuYWRkKGN1ZSwgYXQpO1xuICB9KTtcbiAgcmV0dXJuIHRpbWVsaW5lO1xufVxuXG4vLyBTdGF0aWMgcHJlcGFyYXRpb24gZm9yIG9yZGluYXJ5IGljb25zLiBQZW5kaW5nIGVudHJ5IGljb25zIGtlZXAgdGhlaXIgZ3JleSBzdGF0ZS5cbi8vIE5vIGV2ZW50IGxpc3RlbmVycywgc2Nyb2xsIHRyaWdnZXJzLCBvciBub2lzZSB0aW1lcnMgYXJlIGNyZWF0ZWQgaGVyZS5cbmV4cG9ydCBmdW5jdGlvbiBwcmVwYXJlSWNvblBhdHRlcm5zKGNvbnRhaW5lciA9IGRvY3VtZW50KSB7XG4gIGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKFwiW2RhdGEtaWNvbi1nZW5lcmF0ZV1cIikuZm9yRWFjaCgoaWNvbkVsKSA9PiB7XG4gICAgaWYgKHdpcmVJY29uRWwoaWNvbkVsLCBpY29uRWwuZGF0YXNldC5pY29uR2VuZXJhdGUpICYmXG4gICAgICAhaWNvbkVsLl9wbGF5aW5nICYmIGVudHJ5U3RhdGVzLmdldChpY29uRWwpICE9PSAncGVuZGluZycpIHNldEZpbmFsU3RhdGUoaWNvbkVsKTtcbiAgfSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBpbml0SWNvblN5c3RlbShjb250YWluZXIgPSBkb2N1bWVudCkge1xuICBjb25zdCBjYW5Ib3ZlciA9IHdpbmRvdy5tYXRjaE1lZGlhKCcoaG92ZXI6IGhvdmVyKSBhbmQgKHBvaW50ZXI6IGZpbmUpJykubWF0Y2hlcztcbiAgbGV0IGV2ZW50cztcblxuICBjb250YWluZXIucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtaWNvbi1nZW5lcmF0ZV0nKS5mb3JFYWNoKChpY29uRWwpID0+IHtcbiAgICBpZiAoaW5pdGlhbGl6ZWRJY29ucy5oYXMoaWNvbkVsKSkgcmV0dXJuO1xuICAgIGlmICghd2lyZUljb25FbChpY29uRWwsIGljb25FbC5kYXRhc2V0Lmljb25HZW5lcmF0ZSkpIHJldHVybjtcbiAgICBpbml0aWFsaXplZEljb25zLmFkZChpY29uRWwpO1xuICAgIHRyYWNrSWNvbldvcmsoaWNvbkVsKTtcblxuICAgIGNvbnN0IGlzRW50cnkgPSBpY29uRWwubWF0Y2hlcygnW2RhdGEtZW50ZXI9XCJpY29uXCJdJyk7XG4gICAgaWYgKGlzRW50cnkpIHByZXBhcmVJY29uQW5pbWF0aW9uKGljb25FbCk7XG5cbiAgICBpZiAoIWlzRW50cnkgJiYgaWNvbkVsLmhhc0F0dHJpYnV0ZSgnZGF0YS1zY3JvbGwtaWNvbicpKSB7XG4gICAgICBTY3JvbGxUcmlnZ2VyLmNyZWF0ZSh7XG4gICAgICAgIHRyaWdnZXI6IGljb25FbCxcbiAgICAgICAgc3RhcnQ6ICd0b3AgMTAwJScsXG4gICAgICAgIG9uY2U6IHRydWUsXG4gICAgICAgIG9uRW50ZXI6ICgpID0+IHBsYXlJY29uQW5pbWF0aW9uKGljb25FbClcbiAgICAgIH0pO1xuICAgIH0gZWxzZSBpZiAoIWljb25FbC5fcGxheWluZyAmJiBlbnRyeVN0YXRlcy5nZXQoaWNvbkVsKSAhPT0gJ3BlbmRpbmcnKSB7XG4gICAgICAvLyBQZW5kaW5nIGljb25zIHN0YXkgZ3JleTsgcnVubmluZyBpY29ucyByZXRhaW4gdGhlaXIgY3VycmVudCBkb3QgY29sb3JzLlxuICAgICAgc2V0RmluYWxTdGF0ZShpY29uRWwpO1xuICAgIH1cblxuICAgIGlmIChjYW5Ib3Zlcikge1xuICAgICAgZXZlbnRzIHx8PSBjcmVhdGVQYWdlRXZlbnRzKCk7XG4gICAgICBldmVudHMub24oaWNvbkVsLCAnbW91c2VlbnRlcicsICgpID0+IHtcbiAgICAgICAgaWYgKGVudHJ5U3RhdGVzLmdldChpY29uRWwpICE9PSAncGVuZGluZycpIHBsYXlJY29uQW5pbWF0aW9uKGljb25FbCk7XG4gICAgICB9KTtcbiAgICB9XG4gIH0pO1xufVxuXG4vLyBXaXJlcyBiaXRzL2RvdHMgZm9yIGEgcGF0dGVybiBrZXkgb250byBhbiBpY29uIGVsZW1lbnQuIFJldHVybnMgZmFsc2UgKGFuZCB3YXJucykgb24gYW4gdW5rbm93biBrZXkuXG5mdW5jdGlvbiB3aXJlSWNvbkVsKGljb25FbCwga2V5KSB7XG4gIGNvbnN0IHBhdHRlcm4gPSBkb3RJY29uc1trZXldO1xuICBpZiAoIXBhdHRlcm4pIHtcbiAgICBjb25zb2xlLndhcm4oYFtkb3QtaWNvbnNdIG5vIHBhdHRlcm4gZm91bmQgZm9yIFwiJHtrZXl9XCJgKTtcbiAgICByZXR1cm4gZmFsc2U7XG4gIH1cblxuICBjb25zdCBiaXRzID0gcGF0dGVybi5yZXBsYWNlKC8sL2csICcnKTtcbiAgY29uc3QgZG90cyA9IGljb25FbC5fZG90cyB8fCBBcnJheS5mcm9tKGljb25FbC5xdWVyeVNlbGVjdG9yQWxsKCcuZ19icmFuZF9kb3QnKSk7XG5cbiAgaWYgKGJpdHMubGVuZ3RoICE9PSBkb3RzLmxlbmd0aCkge1xuICAgIGNvbnNvbGUud2FybihgW2RvdC1pY29uc10gcGF0dGVybiBsZW5ndGggJHtiaXRzLmxlbmd0aH0gZG9lc24ndCBtYXRjaCAke2RvdHMubGVuZ3RofSBkb3RzIGluYCwgaWNvbkVsKTtcbiAgfVxuXG4gIGljb25FbC5fYml0cyA9IGJpdHM7XG4gIGljb25FbC5fZG90cyA9IGRvdHM7XG4gIHJldHVybiB0cnVlO1xufVxuXG4vLyBTbmFwcyBkb3RzIHN0cmFpZ2h0IHRvIHRoZWlyIHJlc29sdmVkIGNvbG9ycyDigJQgbm8gbm9pc2UsIG5vIHNldHRsZSwgbm8gc2Nyb2xsIHRyaWdnZXIuXG4vLyBVc2VkIGZvciBpY29ucyB0aGF0IG9wdCBvdXQgb2YgdGhlIHJldmVhbCBhbmltYXRpb24gKG5vIGRhdGEtc2Nyb2xsLWljb24pLlxuZnVuY3Rpb24gc2V0RmluYWxTdGF0ZShpY29uRWwpIHtcbiAgY29uc3QgeyBjb2xvcnMgfSA9IERPVF9JQ09OX0NPTkZJRztcbiAgaWNvbkVsLl9kb3RzLmZvckVhY2goKGRvdCwgaSkgPT4ge1xuICAgIGdzYXAuc2V0KGRvdCwgeyBiYWNrZ3JvdW5kQ29sb3I6IGljb25FbC5fYml0c1tpXSA9PT0gJzEnID8gY29sb3JzLmFjY2VudCA6IGNvbG9ycy5iYXNlIH0pO1xuICB9KTtcbn1cblxuLyoqXG4gKiBTd2FwIGFuIGljb24gZWxlbWVudCB0byBhIG5ldyBwYXR0ZXJuIGJ5IGtleSBhdCBydW50aW1lIGFuZCByZXBsYXkgdGhlIGdlbmVyYXRlXG4gKiBhbmltYXRpb24uIFNldHMgZGF0YS1pY29uLWdlbmVyYXRlIG9uIHRoZSBlbGVtZW50IGRpcmVjdGx5IChub3QgcHJvcGFnYXRlZCBmcm9tXG4gKiBhIHRhcmdldCBhdHRyaWJ1dGUpIHNvIHRoZSBET00gc3RheXMgaW5zcGVjdGFibGUuIE5vLW9wcyBpZiBhbHJlYWR5IHNob3dpbmcgYGtleWAsXG4gKiBzbyBpdCdzIHNhZmUgdG8gY2FsbCBvbiBldmVyeSBob3Zlci9tb3VzZW1vdmUgdGljayB3aXRob3V0IHJlc3RhcnRpbmcgdGhlIGFuaW1hdGlvbi5cbiAqL1xuZXhwb3J0IGZ1bmN0aW9uIHNldEljb25QYXR0ZXJuKGljb25FbCwga2V5KSB7XG4gIGlmICghaWNvbkVsIHx8ICFrZXkpIHJldHVybjtcbiAgaWYgKGljb25FbC5kYXRhc2V0Lmljb25HZW5lcmF0ZSA9PT0ga2V5KSByZXR1cm47XG5cbiAgaWYgKCF3aXJlSWNvbkVsKGljb25FbCwga2V5KSkgcmV0dXJuO1xuICBpY29uRWwuZGF0YXNldC5pY29uR2VuZXJhdGUgPSBrZXk7XG4gIC8vIEEgcGF0dGVybiB1cGRhdGUgYmVmb3JlIGVudHJ5IG11c3Qgbm90IGJ5cGFzcyB0aGUgcGFnZSdzIHRpbWluZy5cbiAgaWYgKGVudHJ5U3RhdGVzLmdldChpY29uRWwpID09PSAncGVuZGluZycpIHJldHVybjtcblxuICAvLyBjdXQgb2ZmIGFueSBpbi1mbGlnaHQgZ2VuZXJhdGUvc2V0dGxlIGJlZm9yZSBzdGFydGluZyB0aGUgbmV3IG9uZVxuICBpZiAoaWNvbkVsLl9ub2lzZSkgY2xlYXJJbnRlcnZhbChpY29uRWwuX25vaXNlKTtcbiAgaWYgKGljb25FbC5fdGwpIGljb25FbC5fdGwua2lsbCgpO1xuICBpY29uRWwuX3BsYXlpbmcgPSBmYWxzZTtcblxuICBwbGF5SWNvbkFuaW1hdGlvbihpY29uRWwpO1xufVxuXG5mdW5jdGlvbiBwbGF5RG90SWNvbkdlbmVyYXRlKGljb25FbCwgcmVkdWNlTW90aW9uKSB7XG4gIGlmIChpY29uRWwuX3BsYXlpbmcpIHJldHVybjtcbiAgaWNvbkVsLl9wbGF5aW5nID0gdHJ1ZTtcblxuICBjb25zdCBkb3RzID0gaWNvbkVsLl9kb3RzO1xuICBjb25zdCBiaXRzID0gaWNvbkVsLl9iaXRzO1xuICBjb25zdCBDID0gRE9UX0lDT05fQ09ORklHO1xuICBjb25zdCB7IGNvbG9ycyB9ID0gQztcblxuICBnc2FwLmtpbGxUd2VlbnNPZihkb3RzKTtcblxuICBpZiAocmVkdWNlTW90aW9uKSB7XG4gICAgZG90cy5mb3JFYWNoKChkb3QsIGkpID0+IHtcbiAgICAgIGdzYXAudG8oZG90LCB7XG4gICAgICAgIGJhY2tncm91bmRDb2xvcjogYml0c1tpXSA9PT0gJzEnID8gY29sb3JzLmFjY2VudCA6IGNvbG9ycy5iYXNlLFxuICAgICAgICBkdXJhdGlvbjogMC4yNSxcbiAgICAgICAgZWFzZTogJ25vbmUnXG4gICAgICB9KTtcbiAgICB9KTtcbiAgICBpY29uRWwuX3BsYXlpbmcgPSBmYWxzZTtcbiAgICByZXR1cm47XG4gIH1cblxuICBjb25zdCB0b3RhbEZyYW1lcyA9IE1hdGgucm91bmQoQy5ub2lzZUR1cmF0aW9uIC8gQy5ub2lzZVRpY2spO1xuICBsZXQgZnJhbWUgPSAwO1xuXG4gIGNvbnN0IG5vaXNlID0gc2V0SW50ZXJ2YWwoKCkgPT4ge1xuICAgIGZyYW1lKys7XG4gICAgY29uc3QgcmFtcCA9IDAuNSArIChmcmFtZSAvIHRvdGFsRnJhbWVzKSAqIDAuNTtcbiAgICBkb3RzLmZvckVhY2goKGRvdCkgPT4ge1xuICAgICAgY29uc3QgdGFyZ2V0ID1cbiAgICAgICAgTWF0aC5yYW5kb20oKSA8IEMubm9pc2VEZW5zaXR5ICogcmFtcFxuICAgICAgICAgID8gZ3NhcC51dGlscy5yYW5kb20oQy5hY2NlbnRSYW1wKVxuICAgICAgICAgIDogY29sb3JzLmJhc2U7XG4gICAgICBnc2FwLnRvKGRvdCwge1xuICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6IHRhcmdldCxcbiAgICAgICAgZHVyYXRpb246IEMuZmxpY2tlckZhZGUsXG4gICAgICAgIGVhc2U6ICdub25lJyxcbiAgICAgICAgb3ZlcndyaXRlOiB0cnVlXG4gICAgICB9KTtcbiAgICB9KTtcbiAgICBpZiAoZnJhbWUgPj0gdG90YWxGcmFtZXMpIHtcbiAgICAgIGNsZWFySW50ZXJ2YWwobm9pc2UpO1xuICAgICAgaWNvbkVsLl9ub2lzZSA9IG51bGw7XG4gICAgICByZXNvbHZlKCk7XG4gICAgfVxuICB9LCBDLm5vaXNlVGljayAqIDEwMDApO1xuXG4gIGljb25FbC5fbm9pc2UgPSBub2lzZTtcblxuICBmdW5jdGlvbiByZXNvbHZlKCkge1xuICAgIGNvbnN0IHRsID0gZ3NhcC50aW1lbGluZSh7XG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7IGljb25FbC5fcGxheWluZyA9IGZhbHNlOyBpY29uRWwuX3RsID0gbnVsbDsgfVxuICAgIH0pO1xuXG4gICAgaWNvbkVsLl90bCA9IHRsO1xuXG4gICAgZG90cy5mb3JFYWNoKChkb3QsIGkpID0+IHtcbiAgICAgIGNvbnN0IGFjdGl2ZSA9IGJpdHNbaV0gPT09ICcxJztcbiAgICAgIGNvbnN0IGQgPSBnc2FwLnV0aWxzLnJhbmRvbSgwLCBDLnNldHRsZVdpbmRvdyk7XG5cbiAgICAgIGlmIChhY3RpdmUpIHtcbiAgICAgICAgdGwudG8oZG90LCB7IGJhY2tncm91bmRDb2xvcjogY29sb3JzLmxvY2ssIGR1cmF0aW9uOiBDLmZsaWNrZXJGYWRlLCBlYXNlOiAnbm9uZScgfSwgZCk7XG5cbiAgICAgICAgaWYgKE1hdGgucmFuZG9tKCkgPCBDLnJlZmxpY2tlckNoYW5jZSkge1xuICAgICAgICAgIHRsLnRvKGRvdCwgeyBiYWNrZ3JvdW5kQ29sb3I6IGNvbG9ycy5iYXNlLCBkdXJhdGlvbjogQy5mbGlja2VyRmFkZSwgZWFzZTogJ25vbmUnIH0sIGQgKyAwLjA1KTtcbiAgICAgICAgICB0bC50byhkb3QsIHsgYmFja2dyb3VuZENvbG9yOiBjb2xvcnMubG9jaywgZHVyYXRpb246IEMuZmxpY2tlckZhZGUsIGVhc2U6ICdub25lJyB9LCBkICsgMC4xKTtcbiAgICAgICAgfVxuXG4gICAgICAgIHRsLnRvKGRvdCwge1xuICAgICAgICAgIGJhY2tncm91bmRDb2xvcjogY29sb3JzLmFjY2VudCxcbiAgICAgICAgICBkdXJhdGlvbjogQy5zZXR0bGVGYWRlLFxuICAgICAgICAgIGVhc2U6ICdub25lJ1xuICAgICAgICB9LCBkICsgZ3NhcC51dGlscy5yYW5kb20oQy5sb2NrRGVsYXlbMF0sIEMubG9ja0RlbGF5WzFdKSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB0bC50byhkb3QsIHtcbiAgICAgICAgICBiYWNrZ3JvdW5kQ29sb3I6IGNvbG9ycy5iYXNlLFxuICAgICAgICAgIGR1cmF0aW9uOiBDLnNldHRsZUZhZGUsXG4gICAgICAgICAgZWFzZTogJ25vbmUnXG4gICAgICAgIH0sIGdzYXAudXRpbHMucmFuZG9tKDAsIEMuc2V0dGxlV2luZG93ICogMC41KSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cbn1cbiIsImltcG9ydCB7IGNyZWF0ZVBhZ2VFdmVudHMsIG9uUGFnZVN1c3BlbmQgfSBmcm9tIFwiLi9saWZlY3ljbGUuanNcIjtcbi8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09IC8vXG4vLyBDVVNUT00gQ1VSU09SXG4vLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PSAvL1xuaW1wb3J0IHsgVElNSU5HIH0gZnJvbSBcIi4vY29uZmlnLmpzXCI7XG5pbXBvcnQgeyBzZXRJY29uUGF0dGVybiB9IGZyb20gXCIuLi9jb21wb25lbnRzL2ljb25TeXN0ZW0uanNcIjsgLy8g4oaQIGFkanVzdCBwYXRoIHRvIHdoZXJldmVyIHRoaXMgYWN0dWFsbHkgbGl2ZXNcblxuZXhwb3J0IGZ1bmN0aW9uIGluaXRDdXJzb3IoY29udGFpbmVyID0gZG9jdW1lbnQpIHtcbiAgY29uc3QgY3Vyc29yID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoXCJbZGF0YS1jdXJzb3JdXCIpO1xuICBjb25zdCBjdXJzb3JUZXh0VGFyZ2V0ID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoXCJbZGF0YS1jdXJzb3ItdGV4dC10YXJnZXRdXCIpO1xuICBjb25zdCBjdXJzb3JJY29uVGFyZ2V0ID0gY3Vyc29yPy5xdWVyeVNlbGVjdG9yKFwiW2RhdGEtaWNvbi1nZW5lcmF0ZV1cIik7IC8vIHVzZXMgdGhlIGljb24ncyBvd24gZXhpc3RpbmcgYXR0cmlidXRlLCBzY29wZWQgdG8gaW5zaWRlIHRoZSBjdXJzb3Ig4oCUIG5vIG5ldyBhdHRyaWJ1dGUgbmVlZGVkXG5cbiAgaWYgKCFjdXJzb3IgfHwgIXdpbmRvdy5tYXRjaE1lZGlhKFwiKGhvdmVyOiBob3ZlcikgYW5kIChwb2ludGVyOiBmaW5lKVwiKS5tYXRjaGVzKSByZXR1cm47XG5cbiAgY29uc3QgZXZlbnRzID0gY3JlYXRlUGFnZUV2ZW50cygpO1xuICBsZXQgZnJhbWVJZDtcbiAgY29uc3QgcXVldWVVcGRhdGUgPSAoKSA9PiB7IGNhbmNlbEFuaW1hdGlvbkZyYW1lKGZyYW1lSWQpOyBmcmFtZUlkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHVwZGF0ZUN1cnNvcik7IH07XG4gIGNvbnN0IHN0b3AgPSAoKSA9PiB7IGNhbmNlbEFuaW1hdGlvbkZyYW1lKGZyYW1lSWQpOyB4VG8udHdlZW4ua2lsbCgpOyB5VG8udHdlZW4ua2lsbCgpOyB9O1xuICB3aW5kb3cucGFnZUNsZWFudXBGdW5jdGlvbnMuYWRkKHN0b3ApO1xuICBvblBhZ2VTdXNwZW5kKHN0b3ApO1xuICBsZXQgbW91c2VYID0gMDtcbiAgbGV0IG1vdXNlWSA9IDA7XG4gIGxldCBoYXNNb3VzZU1vdmVkID0gZmFsc2U7XG5cbiAgY29uc3QgeFRvID0gZ3NhcC5xdWlja1RvKGN1cnNvciwgXCJ4XCIsIHsgZHVyYXRpb246IDAuMywgZWFzZTogXCJlYXNlLXRyYW5zaXRpb25cIiB9KTtcbiAgY29uc3QgeVRvID0gZ3NhcC5xdWlja1RvKGN1cnNvciwgXCJ5XCIsIHsgZHVyYXRpb246IDAuMywgZWFzZTogXCJlYXNlLXRyYW5zaXRpb25cIiB9KTtcblxuICBmdW5jdGlvbiB1cGRhdGVDdXJzb3IoKSB7XG4gICAgY29uc3QgaG92ZXJJdGVtID0gZG9jdW1lbnQuZWxlbWVudEZyb21Qb2ludChtb3VzZVgsIG1vdXNlWSk/LmNsb3Nlc3QoXCJbZGF0YS1jdXJzb3ItaG92ZXJdXCIpO1xuICAgIGNvbnN0IHJlY3QgPSBjdXJzb3IuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG5cbiAgICBjb25zdCBpc0hvdmVyaW5nID0gISFob3Zlckl0ZW07XG4gICAgY29uc3QgaXNFZGdlID0gcmVjdC5yaWdodCA+PSB3aW5kb3cuaW5uZXJXaWR0aDtcblxuICAgIGN1cnNvci5zZXRBdHRyaWJ1dGUoXCJkYXRhLWN1cnNvclwiLCBpc0hvdmVyaW5nID8gKGlzRWRnZSA/IFwiYWN0aXZlLWVkZ2VcIiA6IFwiYWN0aXZlXCIpIDogXCJcIik7XG5cbiAgICBpZiAoaG92ZXJJdGVtICYmIGN1cnNvclRleHRUYXJnZXQpIHtcbiAgICAgIGNvbnN0IHRleHQgPSBob3Zlckl0ZW0uZ2V0QXR0cmlidXRlKFwiZGF0YS1jdXJzb3ItdGV4dFwiKTtcbiAgICAgIGlmICh0ZXh0KSBjdXJzb3JUZXh0VGFyZ2V0LnRleHRDb250ZW50ID0gdGV4dDtcbiAgICB9XG5cbiAgICBpZiAoaG92ZXJJdGVtICYmIGN1cnNvckljb25UYXJnZXQpIHtcbiAgICAgIGNvbnN0IGljb25LZXkgPSBob3Zlckl0ZW0uZ2V0QXR0cmlidXRlKFwiZGF0YS1jdXJzb3ItaWNvblwiKTtcbiAgICAgIGlmIChpY29uS2V5KSBzZXRJY29uUGF0dGVybihjdXJzb3JJY29uVGFyZ2V0LCBpY29uS2V5KTtcbiAgICB9XG4gIH1cblxuICBldmVudHMub24od2luZG93LCBcIm1vdXNlbW92ZVwiLCAoZXZlbnQpID0+IHtcbiAgICBtb3VzZVggPSBldmVudC5jbGllbnRYO1xuICAgIG1vdXNlWSA9IGV2ZW50LmNsaWVudFk7XG4gICAgaGFzTW91c2VNb3ZlZCA9IHRydWU7XG5cbiAgICB4VG8obW91c2VYKTtcbiAgICB5VG8obW91c2VZKTtcblxuICAgIHF1ZXVlVXBkYXRlKCk7XG4gIH0pO1xuXG4gIGV2ZW50cy5vbih3aW5kb3csIFwic2Nyb2xsXCIsICgpID0+IHtcbiAgICBpZiAoIWhhc01vdXNlTW92ZWQpIHJldHVybjtcbiAgICBxdWV1ZVVwZGF0ZSgpO1xuICB9LCB7IHBhc3NpdmU6IHRydWUgfSk7XG5cbiAgZXZlbnRzLm9uKHdpbmRvdywgXCJtb3VzZWRvd25cIiwgKGUpID0+IHtcbiAgICBpZiAoZS5idXR0b24gPT09IDApIGdzYXAudG8oY3Vyc29yLCB7IHNjYWxlOiAwLjksIGR1cmF0aW9uOiAwLjQsIGVhc2U6IFwiZWFzZS10cmFuc2l0aW9uXCIgfSk7XG4gIH0pO1xuXG4gIGV2ZW50cy5vbih3aW5kb3csIFwibW91c2V1cFwiLCAoZSkgPT4ge1xuICAgIGlmIChlLmJ1dHRvbiA9PT0gMCkgZ3NhcC50byhjdXJzb3IsIHsgc2NhbGU6IDEsIGR1cmF0aW9uOiAwLjMsIGVhc2U6IFwiZWFzZS10cmFuc2l0aW9uXCIgfSk7XG4gIH0pO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gaW5pdFByZXZpZXdGb2xsb3dlcihjb250YWluZXIgPSBkb2N1bWVudCkge1xuICBjb25zdCB3cmFwcGVycyA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1mb2xsb3dlci13cmFwXScpO1xuICBpZiAoIXdyYXBwZXJzLmxlbmd0aCkgcmV0dXJuO1xuXG4gIGNvbnN0IFNDQUxFX0ZST00gPSAxLjM7XG5cbiAgd3JhcHBlcnMuZm9yRWFjaCgod3JhcCkgPT4ge1xuICAgIGNvbnN0IGNvbGxlY3Rpb24gPSB3cmFwLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZvbGxvd2VyLWNvbGxlY3Rpb25dJyk7XG4gICAgY29uc3QgaXRlbXMgPSB3cmFwLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWZvbGxvd2VyLWl0ZW1dJyk7XG4gICAgY29uc3QgZm9sbG93ZXIgPSB3cmFwLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZvbGxvd2VyLWN1cnNvcl0nKTtcbiAgICBjb25zdCBmb2xsb3dlcklubmVyID0gd3JhcC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1mb2xsb3dlci1jdXJzb3ItaW5uZXJdJyk7XG5cbiAgICBpZiAoIWNvbGxlY3Rpb24gfHwgIWl0ZW1zLmxlbmd0aCB8fCAhZm9sbG93ZXIgfHwgIWZvbGxvd2VySW5uZXIpIHJldHVybjtcblxuICAgIGNvbnN0IG1tID0gZ3NhcC5tYXRjaE1lZGlhKCk7XG5cbiAgICBtbS5hZGQoXG4gICAgICB7XG4gICAgICAgIG1vdGlvbjogJyhob3ZlcjogaG92ZXIpIGFuZCAocG9pbnRlcjogZmluZSkgYW5kIChwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiBuby1wcmVmZXJlbmNlKScsXG4gICAgICAgIHJlZHVjZWQ6ICcoaG92ZXI6IGhvdmVyKSBhbmQgKHBvaW50ZXI6IGZpbmUpIGFuZCAocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogcmVkdWNlKScsXG4gICAgICB9LFxuICAgICAgKGN0eCkgPT4ge1xuICAgICAgICBjb25zdCB7IG1vdGlvbiB9ID0gY3R4LmNvbmRpdGlvbnM7XG5cbiAgICAgICAgZ3NhcC5zZXQoZm9sbG93ZXIsIHsgeFBlcmNlbnQ6IC01MCwgeVBlcmNlbnQ6IC01MCB9KTtcblxuICAgICAgICBjb25zdCB4VG8gPSBnc2FwLnF1aWNrVG8oZm9sbG93ZXIsICd4JywgeyBkdXJhdGlvbjogMC40NSwgZWFzZTogJ2Vhc2UtdHJhbnNpdGlvbicgfSk7XG4gICAgICAgIGNvbnN0IHlUbyA9IGdzYXAucXVpY2tUbyhmb2xsb3dlciwgJ3knLCB7IGR1cmF0aW9uOiAwLjQ1LCBlYXNlOiAnZWFzZS10cmFuc2l0aW9uJyB9KTtcblxuICAgICAgICBjb25zdCBvbk1vdXNlTW92ZSA9IChlKSA9PiB7XG4gICAgICAgICAgeFRvKGUuY2xpZW50WCk7XG4gICAgICAgICAgeVRvKGUuY2xpZW50WSk7XG4gICAgICAgIH07XG5cbiAgICAgICAgLy8gRmFkZXMgb3V0IGV2ZXJ5IGNsb25lIHRoYXQgaXNuJ3QgYWxyZWFkeSBsZWF2aW5nLiBDbG9uZXMgbWlkLWZhZGVcbiAgICAgICAgLy8gYXJlIGxlZnQgYWxvbmUg4oCUIGtpbGxpbmcgYW5kIHJlc3RhcnRpbmcgdGhlaXIgdHdlZW4gb24gZWFjaCBmYXN0XG4gICAgICAgIC8vIGhvdmVyIHdvdWxkIGtlZXAgZXh0ZW5kaW5nIHRoZWlyIGxpZmV0aW1lLlxuICAgICAgICBjb25zdCBjbGVhclZpc3VhbHMgPSAoKSA9PiB7XG4gICAgICAgICAgZm9sbG93ZXJJbm5lci5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1mb2xsb3dlci12aXN1YWxdJykuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgICAgICAgIGlmIChlbC5kYXRhc2V0LmxlYXZpbmcgPT09ICd0cnVlJykgcmV0dXJuO1xuICAgICAgICAgICAgZWwuZGF0YXNldC5sZWF2aW5nID0gJ3RydWUnO1xuXG4gICAgICAgICAgICBpZiAoIW1vdGlvbikge1xuICAgICAgICAgICAgICBlbC5yZW1vdmUoKTtcbiAgICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgICAgfVxuXG4gICAgICAgICAgICBnc2FwLnRvKGVsLCB7XG4gICAgICAgICAgICAgIGF1dG9BbHBoYTogMCxcbiAgICAgICAgICAgICAgZHVyYXRpb246IFRJTUlORy5mYXN0LFxuICAgICAgICAgICAgICBlYXNlOiAnbm9uZScsXG4gICAgICAgICAgICAgIG92ZXJ3cml0ZTogJ2F1dG8nLFxuICAgICAgICAgICAgICBvbkNvbXBsZXRlOiAoKSA9PiBlbC5yZW1vdmUoKSxcbiAgICAgICAgICAgIH0pO1xuICAgICAgICAgIH0pO1xuICAgICAgICB9O1xuXG4gICAgICAgIGNvbnN0IHNob3dWaXN1YWwgPSAoaXRlbSkgPT4ge1xuICAgICAgICAgIGNsZWFyVmlzdWFscygpO1xuXG4gICAgICAgICAgY29uc3Qgc291cmNlID0gaXRlbS5xdWVyeVNlbGVjdG9yKCdbZGF0YS1mb2xsb3dlci12aXN1YWxdJyk7XG4gICAgICAgICAgaWYgKCFzb3VyY2UpIHJldHVybjtcblxuICAgICAgICAgIGNvbnN0IGNsb25lID0gc291cmNlLmNsb25lTm9kZSh0cnVlKTtcbiAgICAgICAgICBjbG9uZS5zZXRBdHRyaWJ1dGUoJ2FyaWEtaGlkZGVuJywgJ3RydWUnKTtcbiAgICAgICAgICBmb2xsb3dlcklubmVyLmFwcGVuZENoaWxkKGNsb25lKTtcblxuICAgICAgICAgIGlmICghbW90aW9uKSB7XG4gICAgICAgICAgICBnc2FwLnNldChjbG9uZSwgeyBhdXRvQWxwaGE6IDEsIHNjYWxlOiAxIH0pO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIEFsd2F5cyBhIGZyZXNoIGVsZW1lbnQsIHNvIGl0IGFsd2F5cyBzdGFydHMgZnJvbSB0aGUgZnVsbFxuICAgICAgICAgIC8vIHNjYWxlLWluIOKAlCBubyByZXRhcmdldGluZyBicmFuY2ggbmVlZGVkIGhlcmUuXG4gICAgICAgICAgZ3NhcC5zZXQoY2xvbmUsIHtcbiAgICAgICAgICAgIGF1dG9BbHBoYTogMCxcbiAgICAgICAgICAgIHNjYWxlOiBTQ0FMRV9GUk9NLFxuICAgICAgICAgICAgdHJhbnNmb3JtT3JpZ2luOiAnY2VudGVyIGNlbnRlcicsXG4gICAgICAgICAgfSk7XG5cbiAgICAgICAgICBnc2FwLnRvKGNsb25lLCB7XG4gICAgICAgICAgICBzY2FsZTogMSxcbiAgICAgICAgICAgIGR1cmF0aW9uOiBUSU1JTkcubm9ybWFsLFxuICAgICAgICAgICAgZWFzZTogJ2Vhc2UtdHJhbnNpdGlvbicsXG4gICAgICAgICAgfSk7XG4gICAgICAgICAgZ3NhcC50byhjbG9uZSwge1xuICAgICAgICAgICAgYXV0b0FscGhhOiAxLFxuICAgICAgICAgICAgZHVyYXRpb246IFRJTUlORy5mYXN0LFxuICAgICAgICAgICAgZWFzZTogJ25vbmUnLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9O1xuXG4gICAgICAgIGNvbnN0IGJvdW5kID0gWy4uLml0ZW1zXS5tYXAoKGl0ZW0pID0+IHtcbiAgICAgICAgICBjb25zdCBvbkVudGVyID0gKCkgPT4gc2hvd1Zpc3VhbChpdGVtKTtcbiAgICAgICAgICBpdGVtLmFkZEV2ZW50TGlzdGVuZXIoJ21vdXNlZW50ZXInLCBvbkVudGVyKTtcbiAgICAgICAgICByZXR1cm4geyBpdGVtLCBvbkVudGVyIH07XG4gICAgICAgIH0pO1xuXG4gICAgICAgIC8vIExlYXZpbmcgdGhlIGNvbGxlY3Rpb24gaXMgdGhlIG9ubHkgZXhpdC4gUGVyLWl0ZW0gbGVhdmUgaGFuZGxlcnNcbiAgICAgICAgLy8gd291bGQgZmlyZSB3aGlsZSBjcm9zc2luZyB0aGUgZ2FwIGJldHdlZW4gcm93cyBhbmQgZmxhc2ggZW1wdHkuXG4gICAgICAgIGNvbnN0IG9uQ29sbGVjdGlvbkxlYXZlID0gKCkgPT4gY2xlYXJWaXN1YWxzKCk7XG5cbiAgICAgICAgd2luZG93LmFkZEV2ZW50TGlzdGVuZXIoJ21vdXNlbW92ZScsIG9uTW91c2VNb3ZlKTtcbiAgICAgICAgY29sbGVjdGlvbi5hZGRFdmVudExpc3RlbmVyKCdtb3VzZWxlYXZlJywgb25Db2xsZWN0aW9uTGVhdmUpO1xuXG4gICAgICAgIHJldHVybiAoKSA9PiB7XG4gICAgICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ21vdXNlbW92ZScsIG9uTW91c2VNb3ZlKTtcbiAgICAgICAgICBjb2xsZWN0aW9uLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ21vdXNlbGVhdmUnLCBvbkNvbGxlY3Rpb25MZWF2ZSk7XG4gICAgICAgICAgYm91bmQuZm9yRWFjaCgoeyBpdGVtLCBvbkVudGVyIH0pID0+IGl0ZW0ucmVtb3ZlRXZlbnRMaXN0ZW5lcignbW91c2VlbnRlcicsIG9uRW50ZXIpKTtcbiAgICAgICAgICBnc2FwLmtpbGxUd2VlbnNPZihmb2xsb3dlcklubmVyLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWZvbGxvd2VyLXZpc3VhbF0nKSk7XG4gICAgICAgICAgZm9sbG93ZXJJbm5lci5yZXBsYWNlQ2hpbGRyZW4oKTtcbiAgICAgICAgfTtcbiAgICAgIH1cbiAgICApO1xuXG4gICAgd2luZG93LnBhZ2VDbGVhbnVwRnVuY3Rpb25zLmFkZCgoKSA9PiBtbS5raWxsKCkpO1xuICB9KTtcbn0iLCJpbXBvcnQgeyBvblBhZ2VTdXNwZW5kIH0gZnJvbSBcIi4uL3V0aWxzL2xpZmVjeWNsZS5qc1wiO1xuZXhwb3J0IGZ1bmN0aW9uIGluaXRUZXh0dXJlT3ZlcmxheShjb250YWluZXIgPSBkb2N1bWVudCkge1xuICB2YXIgc2V0dGluZ3MgPSB7XG4gICAgZG90U2l6ZTogMi44LFxuICAgIHNwYWNpbmc6IDQsXG4gICAgb3BhY2l0eTogMC40LFxuICAgIGNvbG9yOiBcIiNGRUZDRjZcIixcbiAgICBwYXR0ZXJuOiBcImdyaWRcIixcbiAgICBub2lzZTogMCxcbiAgICB2aWduZXR0ZTogMC4xXG4gIH07XG5cbiAgZnVuY3Rpb24gc2VlZGVkUmFuZG9tKHNlZWQpIHtcbiAgICB2YXIgeCA9IE1hdGguc2luKHNlZWQpICogMTAwMDA7XG4gICAgcmV0dXJuIHggLSBNYXRoLmZsb29yKHgpO1xuICB9XG5cbiAgZnVuY3Rpb24gZHJhdyhjdHgsIHdpZHRoLCBoZWlnaHQpIHtcbiAgICBjdHguY2xlYXJSZWN0KDAsIDAsIHdpZHRoLCBoZWlnaHQpO1xuICAgIHZhciBjb2xzID0gTWF0aC5jZWlsKHdpZHRoIC8gc2V0dGluZ3Muc3BhY2luZykgKyAyO1xuICAgIHZhciByb3dzID0gTWF0aC5jZWlsKGhlaWdodCAvIHNldHRpbmdzLnNwYWNpbmcpICsgMjtcbiAgICB2YXIgY3ggPSB3aWR0aCAvIDIsIGN5ID0gaGVpZ2h0IC8gMjtcbiAgICB2YXIgbWF4RGlzdCA9IE1hdGguc3FydChjeCAqIGN4ICsgY3kgKiBjeSkgfHwgMTtcblxuICAgIGZvciAodmFyIHJvdyA9IC0xOyByb3cgPCByb3dzOyByb3crKykge1xuICAgICAgZm9yICh2YXIgY29sID0gLTE7IGNvbCA8IGNvbHM7IGNvbCsrKSB7XG4gICAgICAgIHZhciB4ID0gY29sICogc2V0dGluZ3Muc3BhY2luZztcbiAgICAgICAgdmFyIHkgPSByb3cgKiBzZXR0aW5ncy5zcGFjaW5nO1xuICAgICAgICBpZiAoc2V0dGluZ3MucGF0dGVybiA9PT0gXCJicmlja1wiICYmIHJvdyAlIDIgIT09IDApIHggKz0gc2V0dGluZ3Muc3BhY2luZyAvIDI7XG5cbiAgICAgICAgdmFyIHNlZWQgPSByb3cgKiA5OTczICsgY29sICogNzkxOTtcbiAgICAgICAgdmFyIGFscGhhID0gc2V0dGluZ3Mub3BhY2l0eTtcbiAgICAgICAgdmFyIHIgPSBzZXR0aW5ncy5kb3RTaXplIC8gMjtcblxuICAgICAgICBpZiAoc2V0dGluZ3Mubm9pc2UgPiAwKSB7XG4gICAgICAgICAgYWxwaGEgKj0gKDEgLSBzZXR0aW5ncy5ub2lzZSkgKyBzZXR0aW5ncy5ub2lzZSAqIHNlZWRlZFJhbmRvbShzZWVkKTtcbiAgICAgICAgICByICo9ICgxIC0gc2V0dGluZ3Mubm9pc2UgKiAwLjUpICsgc2V0dGluZ3Mubm9pc2UgKiAwLjUgKiBzZWVkZWRSYW5kb20oc2VlZCArIDEpO1xuICAgICAgICB9XG4gICAgICAgIGlmIChzZXR0aW5ncy52aWduZXR0ZSA+IDApIHtcbiAgICAgICAgICB2YXIgZGlzdCA9IE1hdGguc3FydChNYXRoLnBvdyh4IC0gY3gsIDIpICsgTWF0aC5wb3coeSAtIGN5LCAyKSkgLyBtYXhEaXN0O1xuICAgICAgICAgIGFscGhhICo9IE1hdGgubWF4KDAsIDEgLSBkaXN0ICogc2V0dGluZ3MudmlnbmV0dGUpO1xuICAgICAgICB9XG5cbiAgICAgICAgYWxwaGEgPSBNYXRoLm1heCgwLCBNYXRoLm1pbigxLCBhbHBoYSkpO1xuICAgICAgICBpZiAoYWxwaGEgPD0gMC4wMDIpIGNvbnRpbnVlO1xuXG4gICAgICAgIGN0eC5nbG9iYWxBbHBoYSA9IGFscGhhO1xuICAgICAgICBjdHguZmlsbFN0eWxlID0gc2V0dGluZ3MuY29sb3I7XG4gICAgICAgIGN0eC5iZWdpblBhdGgoKTtcbiAgICAgICAgY3R4LmFyYyh4LCB5LCBNYXRoLm1heCgwLjE1LCByKSwgMCwgTWF0aC5QSSAqIDIpO1xuICAgICAgICBjdHguZmlsbCgpO1xuICAgICAgfVxuICAgIH1cbiAgICBjdHguZ2xvYmFsQWxwaGEgPSAxO1xuICB9XG5cbiAgZnVuY3Rpb24gc2V0dXAoY2FudmFzKSB7XG4gICAgdmFyIGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KFwiMmRcIik7XG5cbiAgICBsZXQgbGFzdFdpZHRoLCBsYXN0SGVpZ2h0LCBsYXN0RHByO1xuICAgIGZ1bmN0aW9uIHJlc2l6ZSgpIHtcbiAgICAgIHZhciByZWN0ID0gY2FudmFzLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgdmFyIGRwciA9IHdpbmRvdy5kZXZpY2VQaXhlbFJhdGlvIHx8IDE7XG4gICAgICBpZiAocmVjdC53aWR0aCA9PT0gbGFzdFdpZHRoICYmIHJlY3QuaGVpZ2h0ID09PSBsYXN0SGVpZ2h0ICYmIGRwciA9PT0gbGFzdERwcikgcmV0dXJuO1xuICAgICAgbGFzdFdpZHRoID0gcmVjdC53aWR0aDsgbGFzdEhlaWdodCA9IHJlY3QuaGVpZ2h0OyBsYXN0RHByID0gZHByO1xuICAgICAgY2FudmFzLndpZHRoID0gTWF0aC5tYXgoMSwgcmVjdC53aWR0aCAqIGRwcik7XG4gICAgICBjYW52YXMuaGVpZ2h0ID0gTWF0aC5tYXgoMSwgcmVjdC5oZWlnaHQgKiBkcHIpO1xuICAgICAgY3R4LnNldFRyYW5zZm9ybShkcHIsIDAsIDAsIGRwciwgMCwgMCk7XG4gICAgICBkcmF3KGN0eCwgcmVjdC53aWR0aCwgcmVjdC5oZWlnaHQpO1xuICAgIH1cblxuICAgIHdpbmRvdy5hZGRFdmVudExpc3RlbmVyKFwicmVzaXplXCIsIHJlc2l6ZSk7XG4gICAgY29uc3Qgb2JzZXJ2ZXIgPSB3aW5kb3cuUmVzaXplT2JzZXJ2ZXIgPyBuZXcgUmVzaXplT2JzZXJ2ZXIocmVzaXplKSA6IG51bGw7XG4gICAgb2JzZXJ2ZXI/Lm9ic2VydmUoY2FudmFzKTtcbiAgICBjb25zdCBzdG9wID0gKCkgPT4ge1xuICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoXCJyZXNpemVcIiwgcmVzaXplKTtcbiAgICAgIG9ic2VydmVyPy5kaXNjb25uZWN0KCk7XG4gICAgfTtcbiAgICBvblBhZ2VTdXNwZW5kKHN0b3ApO1xuICAgIHdpbmRvdy5wYWdlQ2xlYW51cEZ1bmN0aW9ucy5hZGQoc3RvcCk7XG4gICAgcmVzaXplKCk7XG4gIH1cblxuICBjb250YWluZXIucXVlcnlTZWxlY3RvckFsbChcImNhbnZhc1tkYXRhLWNhbnZhcy1vdmVybGF5XVwiKS5mb3JFYWNoKHNldHVwKTtcbn0iLCJpbXBvcnQgeyBjcmVhdGVQYWdlRXZlbnRzLCBvblBhZ2VTdXNwZW5kIH0gZnJvbSBcIi4uL3V0aWxzL2xpZmVjeWNsZS5qc1wiO1xuZXhwb3J0IGZ1bmN0aW9uIGluaXRMaWdodGJveFBsYXllcihzY29wZSA9IGRvY3VtZW50KSB7XG4gIHZhciBwbGF5ZXIgPSBzY29wZS5xdWVyeVNlbGVjdG9yKFwiW2RhdGEtYnVubnktbGlnaHRib3gtaW5pdF1cIikgfHwgZG9jdW1lbnQucXVlcnlTZWxlY3RvcihcIltkYXRhLWJ1bm55LWxpZ2h0Ym94LWluaXRdXCIpO1xuICBpZiAoIXBsYXllcikgcmV0dXJuO1xuXG4gIHZhciB3cmFwcGVyID0gcGxheWVyLmNsb3Nlc3QoXCJbZGF0YS1idW5ueS1saWdodGJveC1zdGF0dXNdXCIpO1xuICBpZiAoIXdyYXBwZXIpIHJldHVybjtcblxuICB2YXIgdmlkZW8gPSBwbGF5ZXIucXVlcnlTZWxlY3RvcihcInZpZGVvXCIpO1xuICBpZiAoIXZpZGVvKSByZXR1cm47XG4gIGNvbnN0IGV2ZW50cyA9IGNyZWF0ZVBhZ2VFdmVudHMoKTtcbiAgbGV0IHN1c3BlbmRlZCA9IGZhbHNlO1xuICBjb25zdCBzdG9wID0gKCkgPT4ge1xuICAgIHN1c3BlbmRlZCA9IHRydWU7XG4gICAgYXV0b1N0YXJ0T25SZWFkeSA9IGZhbHNlO1xuICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHJhZklkKTtcbiAgICBjbGVhclRpbWVvdXQoaG92ZXJUaW1lcik7XG4gICAgdmlkZW8ucGF1c2UoKTtcbiAgfTtcbiAgb25QYWdlU3VzcGVuZChzdG9wKTtcbiAgd2luZG93LnBhZ2VDbGVhbnVwRnVuY3Rpb25zLmFkZCgoKSA9PiB7IHN0b3AoKTsgZGVsZXRlIHBsYXllci5fYXBwbHlDbGFtcDsgfSk7XG5cbiAgdHJ5IHtcbiAgICB2aWRlby5wYXVzZSgpO1xuICB9IGNhdGNoIChfKSB7IH1cbiAgdHJ5IHtcbiAgICB2aWRlby5yZW1vdmVBdHRyaWJ1dGUoXCJzcmNcIik7XG4gICAgdmlkZW8ubG9hZCgpO1xuICB9IGNhdGNoIChfKSB7IH1cblxuICAvLyBBdHRyaWJ1dGUgaGVscGVyc1xuICBmdW5jdGlvbiBzZXRBdHRyKGVsLCBuYW1lLCB2YWwpIHtcbiAgICB2YXIgc3RyID0gdHlwZW9mIHZhbCA9PT0gXCJib29sZWFuXCIgPyAodmFsID8gXCJ0cnVlXCIgOiBcImZhbHNlXCIpIDogU3RyaW5nKHZhbCk7XG4gICAgaWYgKGVsLmdldEF0dHJpYnV0ZShuYW1lKSAhPT0gc3RyKSBlbC5zZXRBdHRyaWJ1dGUobmFtZSwgc3RyKTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHNldFN0YXR1cyhzKSB7XG4gICAgc2V0QXR0cihwbGF5ZXIsIFwiZGF0YS1wbGF5ZXItc3RhdHVzXCIsIHMpO1xuICB9XG5cbiAgZnVuY3Rpb24gc2V0TXV0ZWRTdGF0ZSh2KSB7XG4gICAgdmlkZW8ubXV0ZWQgPSAhIXY7XG4gICAgc2V0QXR0cihwbGF5ZXIsIFwiZGF0YS1wbGF5ZXItbXV0ZWRcIiwgdmlkZW8ubXV0ZWQpO1xuICB9XG5cbiAgZnVuY3Rpb24gc2V0RnNBdHRyKHYpIHtcbiAgICBzZXRBdHRyKHBsYXllciwgXCJkYXRhLXBsYXllci1mdWxsc2NyZWVuXCIsICEhdik7XG4gIH1cblxuICBmdW5jdGlvbiBzZXRBY3RpdmF0ZWQodikge1xuICAgIHNldEF0dHIocGxheWVyLCBcImRhdGEtcGxheWVyLWFjdGl2YXRlZFwiLCAhIXYpO1xuICB9XG4gIGlmICghcGxheWVyLmhhc0F0dHJpYnV0ZShcImRhdGEtcGxheWVyLWFjdGl2YXRlZFwiKSkgc2V0QWN0aXZhdGVkKGZhbHNlKTtcblxuICAvLyBFbGVtZW50c1xuICB2YXIgdGltZWxpbmUgPSBwbGF5ZXIucXVlcnlTZWxlY3RvcihcIltkYXRhLXBsYXllci10aW1lbGluZV1cIik7XG4gIHZhciBwcm9ncmVzc0JhciA9IHBsYXllci5xdWVyeVNlbGVjdG9yKFwiW2RhdGEtcGxheWVyLXByb2dyZXNzXVwiKTtcbiAgdmFyIGJ1ZmZlcmVkQmFyID0gcGxheWVyLnF1ZXJ5U2VsZWN0b3IoXCJbZGF0YS1wbGF5ZXItYnVmZmVyZWRdXCIpO1xuICB2YXIgaGFuZGxlID0gcGxheWVyLnF1ZXJ5U2VsZWN0b3IoXCJbZGF0YS1wbGF5ZXItdGltZWxpbmUtaGFuZGxlXVwiKTtcbiAgdmFyIHRpbWVEdXJhdGlvbkVscyA9IHBsYXllci5xdWVyeVNlbGVjdG9yQWxsKFwiW2RhdGEtcGxheWVyLXRpbWUtZHVyYXRpb25dXCIpO1xuICB2YXIgdGltZVByb2dyZXNzRWxzID0gcGxheWVyLnF1ZXJ5U2VsZWN0b3JBbGwoXCJbZGF0YS1wbGF5ZXItdGltZS1wcm9ncmVzc11cIik7XG4gIHZhciBwbGF5ZXJQbGFjZWhvbGRlckltZyA9IHBsYXllci5xdWVyeVNlbGVjdG9yKFxuICAgIFwiW2RhdGEtYnVubnktbGlnaHRib3gtcGxhY2Vob2xkZXJdXCJcbiAgKTtcblxuICAvLyBGbGFnc1xuICB2YXIgdXBkYXRlU2l6ZSA9IHBsYXllci5nZXRBdHRyaWJ1dGUoXCJkYXRhLXBsYXllci11cGRhdGUtc2l6ZVwiKTtcbiAgdmFyIGF1dG9wbGF5ID0gcGxheWVyLmdldEF0dHJpYnV0ZShcImRhdGEtcGxheWVyLWF1dG9wbGF5XCIpID09PSBcInRydWVcIjtcbiAgdmFyIGluaXRpYWxNdXRlZCA9IHBsYXllci5nZXRBdHRyaWJ1dGUoXCJkYXRhLXBsYXllci1tdXRlZFwiKSA9PT0gXCJ0cnVlXCI7XG5cbiAgdmFyIHBlbmRpbmdQbGF5ID0gZmFsc2U7XG5cbiAgdmlkZW8ubG9vcCA9IGZhbHNlO1xuICBzZXRNdXRlZFN0YXRlKGluaXRpYWxNdXRlZCk7XG5cbiAgdmlkZW8uc2V0QXR0cmlidXRlKFwicGxheXNpbmxpbmVcIiwgXCJcIik7XG4gIHZpZGVvLnNldEF0dHJpYnV0ZShcIndlYmtpdC1wbGF5c2lubGluZVwiLCBcIlwiKTtcbiAgdmlkZW8ucGxheXNJbmxpbmUgPSB0cnVlO1xuICBpZiAodHlwZW9mIHZpZGVvLmRpc2FibGVSZW1vdGVQbGF5YmFjayAhPT0gXCJ1bmRlZmluZWRcIilcbiAgICB2aWRlby5kaXNhYmxlUmVtb3RlUGxheWJhY2sgPSB0cnVlO1xuICBpZiAoYXV0b3BsYXkpIHZpZGVvLmF1dG9wbGF5ID0gZmFsc2U7XG5cbiAgLy8gU3RhdGVcbiAgdmFyIGlzQXR0YWNoZWQgPSBmYWxzZTtcbiAgdmFyIGN1cnJlbnRTcmMgPSBcIlwiO1xuICB2YXIgbGFzdFBhdXNlQnkgPSBcIlwiO1xuICB2YXIgcmFmSWQ7XG4gIHZhciBhdXRvU3RhcnRPblJlYWR5ID0gZmFsc2U7XG5cbiAgLy8gQ2xhbXAgc2V0dXAgZm9yIFtkYXRhLWJ1bm55LWxpZ2h0Ym94LWNhbGMtaGVpZ2h0XVxuICBmdW5jdGlvbiBzZXR1cExpZ2h0Ym94Q2xhbXAocGxheWVyLCB3cmFwcGVyLCB2aWRlbywgdXBkYXRlU2l6ZSkge1xuICAgIHZhciBjYWxjQm94ID0gd3JhcHBlci5xdWVyeVNlbGVjdG9yKFwiW2RhdGEtYnVubnktbGlnaHRib3gtY2FsYy1oZWlnaHRdXCIpO1xuICAgIGlmICghY2FsY0JveCkgcmV0dXJuO1xuXG4gICAgZnVuY3Rpb24gZ2V0UmF0aW8oKSB7XG4gICAgICBpZiAodXBkYXRlU2l6ZSA9PT0gXCJjb3ZlclwiKSByZXR1cm4gbnVsbDtcblxuICAgICAgaWYgKHVwZGF0ZVNpemUgPT09IFwidHJ1ZVwiKSB7XG4gICAgICAgIGlmICh2aWRlby52aWRlb1dpZHRoICYmIHZpZGVvLnZpZGVvSGVpZ2h0KVxuICAgICAgICAgIHJldHVybiB2aWRlby52aWRlb1dpZHRoIC8gdmlkZW8udmlkZW9IZWlnaHQ7XG4gICAgICAgIHZhciBiZWZvcmUgPSBwbGF5ZXIucXVlcnlTZWxlY3RvcihcIltkYXRhLXBsYXllci1iZWZvcmVdXCIpO1xuICAgICAgICBpZiAoYmVmb3JlICYmIGJlZm9yZS5zdHlsZSAmJiBiZWZvcmUuc3R5bGUucGFkZGluZ1RvcCkge1xuICAgICAgICAgIHZhciBwY3QgPSBwYXJzZUZsb2F0KGJlZm9yZS5zdHlsZS5wYWRkaW5nVG9wKTtcbiAgICAgICAgICBpZiAocGN0ID4gMCkgcmV0dXJuIDEwMCAvIHBjdDtcbiAgICAgICAgfVxuICAgICAgICB2YXIgciA9IHBsYXllci5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgICAgaWYgKHIuaGVpZ2h0ID4gMCkgcmV0dXJuIHIud2lkdGggLyByLmhlaWdodDtcbiAgICAgICAgcmV0dXJuIDE2IC8gOTtcbiAgICAgIH1cblxuICAgICAgdmFyIGJlZm9yZUZhbHNlID0gcGxheWVyLnF1ZXJ5U2VsZWN0b3IoXCJbZGF0YS1wbGF5ZXItYmVmb3JlXVwiKTtcbiAgICAgIGlmIChiZWZvcmVGYWxzZSAmJiBiZWZvcmVGYWxzZS5zdHlsZSAmJiBiZWZvcmVGYWxzZS5zdHlsZS5wYWRkaW5nVG9wKSB7XG4gICAgICAgIHZhciBwYWQgPSBwYXJzZUZsb2F0KGJlZm9yZUZhbHNlLnN0eWxlLnBhZGRpbmdUb3ApO1xuICAgICAgICBpZiAocGFkID4gMCkgcmV0dXJuIDEwMCAvIHBhZDtcbiAgICAgIH1cbiAgICAgIHZhciByYiA9IHBsYXllci5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGlmIChyYi5oZWlnaHQgPiAwKSByZXR1cm4gcmIud2lkdGggLyByYi5oZWlnaHQ7XG4gICAgICByZXR1cm4gMTYgLyA5O1xuICAgIH1cblxuICAgIGZ1bmN0aW9uIGFwcGx5Q2xhbXAoKSB7XG4gICAgICBpZiAodXBkYXRlU2l6ZSA9PT0gXCJjb3ZlclwiKSB7XG4gICAgICAgIGNhbGNCb3guc3R5bGUubWF4V2lkdGggPSBcIlwiO1xuICAgICAgICBjYWxjQm94LnN0eWxlLm1heEhlaWdodCA9IFwiXCI7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgdmFyIHBhcmVudCA9IHdyYXBwZXI7XG4gICAgICB2YXIgY3MgPSBnZXRDb21wdXRlZFN0eWxlKHBhcmVudCk7XG4gICAgICB2YXIgcHQgPSBwYXJzZUZsb2F0KGNzLnBhZGRpbmdUb3ApIHx8IDA7XG4gICAgICB2YXIgcGIgPSBwYXJzZUZsb2F0KGNzLnBhZGRpbmdCb3R0b20pIHx8IDA7XG4gICAgICB2YXIgcGwgPSBwYXJzZUZsb2F0KGNzLnBhZGRpbmdMZWZ0KSB8fCAwO1xuICAgICAgdmFyIHByID0gcGFyc2VGbG9hdChjcy5wYWRkaW5nUmlnaHQpIHx8IDA7XG5cbiAgICAgIHZhciBjdyA9IHBhcmVudC5jbGllbnRXaWR0aCAtIHBsIC0gcHI7XG4gICAgICB2YXIgY2ggPSBwYXJlbnQuY2xpZW50SGVpZ2h0IC0gcHQgLSBwYjtcbiAgICAgIGlmIChjdyA8PSAwIHx8IGNoIDw9IDApIHJldHVybjtcblxuICAgICAgdmFyIHJhdGlvID0gZ2V0UmF0aW8oKTtcbiAgICAgIGlmICghcmF0aW8pIHtcbiAgICAgICAgY2FsY0JveC5zdHlsZS5tYXhXaWR0aCA9IFwiXCI7XG4gICAgICAgIGNhbGNCb3guc3R5bGUubWF4SGVpZ2h0ID0gXCJcIjtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICB2YXIgaElmRnVsbFdpZHRoID0gY3cgLyByYXRpbztcblxuICAgICAgaWYgKGhJZkZ1bGxXaWR0aCA8PSBjaCkge1xuICAgICAgICBjYWxjQm94LnN0eWxlLm1heFdpZHRoID0gXCIxMDAlXCI7XG4gICAgICAgIGNhbGNCb3guc3R5bGUubWF4SGVpZ2h0ID0gKGhJZkZ1bGxXaWR0aCAvIGNoKSAqIDEwMCArIFwiJVwiO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY2FsY0JveC5zdHlsZS5tYXhIZWlnaHQgPSBcIjEwMCVcIjtcbiAgICAgICAgY2FsY0JveC5zdHlsZS5tYXhXaWR0aCA9ICgoY2ggKiByYXRpbykgLyBjdykgKiAxMDAgKyBcIiVcIjtcbiAgICAgIH1cbiAgICB9XG5cbiAgICB2YXIgcmFmUGVuZGluZyA9IGZhbHNlO1xuXG4gICAgZnVuY3Rpb24gZGVib3VuY2VkQXBwbHkoKSB7XG4gICAgICBpZiAoc3VzcGVuZGVkIHx8IHJhZlBlbmRpbmcpIHJldHVybjtcbiAgICAgIGlmICh3cmFwcGVyLmdldEF0dHJpYnV0ZShcImRhdGEtYnVubnktbGlnaHRib3gtc3RhdHVzXCIpICE9PSBcImFjdGl2ZVwiKVxuICAgICAgICByZXR1cm47XG4gICAgICByYWZQZW5kaW5nID0gdHJ1ZTtcbiAgICAgIHJlcXVlc3RBbmltYXRpb25GcmFtZShmdW5jdGlvbiAoKSB7XG4gICAgICAgIHJhZlBlbmRpbmcgPSBmYWxzZTtcbiAgICAgICAgaWYgKCFzdXNwZW5kZWQpIGFwcGx5Q2xhbXAoKTtcbiAgICAgIH0pO1xuICAgIH1cblxuICAgIHZhciBybyA9IG5ldyBSZXNpemVPYnNlcnZlcihkZWJvdW5jZWRBcHBseSk7XG4gICAgcm8ub2JzZXJ2ZSh3cmFwcGVyKTtcbiAgICBvblBhZ2VTdXNwZW5kKCgpID0+IHJvLmRpc2Nvbm5lY3QoKSk7XG4gICAgd2luZG93LnBhZ2VDbGVhbnVwRnVuY3Rpb25zLmFkZCgoKSA9PiByby5kaXNjb25uZWN0KCkpO1xuXG4gICAgZXZlbnRzLm9uKHdpbmRvdywgXCJyZXNpemVcIiwgZGVib3VuY2VkQXBwbHkpO1xuICAgIGV2ZW50cy5vbih3aW5kb3csIFwib3JpZW50YXRpb25jaGFuZ2VcIiwgZGVib3VuY2VkQXBwbHkpO1xuXG4gICAgaWYgKHVwZGF0ZVNpemUgPT09IFwidHJ1ZVwiKSB7XG4gICAgICBldmVudHMub24odmlkZW8sIFwibG9hZGVkbWV0YWRhdGFcIiwgZGVib3VuY2VkQXBwbHkpO1xuICAgICAgZXZlbnRzLm9uKHZpZGVvLCBcImxvYWRlZGRhdGFcIiwgZGVib3VuY2VkQXBwbHkpO1xuICAgICAgZXZlbnRzLm9uKHZpZGVvLCBcInBsYXlpbmdcIiwgZGVib3VuY2VkQXBwbHkpO1xuICAgIH1cblxuICAgIHBsYXllci5fYXBwbHlDbGFtcCA9IGRlYm91bmNlZEFwcGx5O1xuICAgIGRlYm91bmNlZEFwcGx5KCk7XG4gIH1cblxuICBzZXR1cExpZ2h0Ym94Q2xhbXAocGxheWVyLCB3cmFwcGVyLCB2aWRlbywgdXBkYXRlU2l6ZSk7XG5cbiAgLy8gU2ltcGxpZmllZCBhdHRhY2htZW50IGZvciBkaXJlY3QgTVA0XG4gIGZ1bmN0aW9uIGF0dGFjaE1lZGlhRm9yKHNyYykge1xuICAgIGlmIChjdXJyZW50U3JjID09PSBzcmMgJiYgaXNBdHRhY2hlZCkgcmV0dXJuO1xuXG4gICAgaWYgKHRpbWVEdXJhdGlvbkVscy5sZW5ndGgpIHNldFRleHQodGltZUR1cmF0aW9uRWxzLCBcIjAwOjAwXCIpO1xuXG4gICAgY3VycmVudFNyYyA9IHNyYztcbiAgICBpc0F0dGFjaGVkID0gdHJ1ZTtcblxuICAgIHZpZGVvLnByZWxvYWQgPSBcIm1ldGFkYXRhXCI7IC8vIENoYW5nZWQgZnJvbSBcImF1dG9cIiB0byBzYXZlIGJhbmR3aWR0aFxuICAgIHZpZGVvLnNyYyA9IHNyYztcblxuICAgIGZ1bmN0aW9uIG9uUmVhZHkoKSB7XG4gICAgICByZWFkeUlmSWRsZShwbGF5ZXIsIHBlbmRpbmdQbGF5KTtcbiAgICAgIHVwZGF0ZUJlZm9yZVJhdGlvKCk7XG4gICAgICBpZiAodHlwZW9mIHBsYXllci5fYXBwbHlDbGFtcCA9PT0gXCJmdW5jdGlvblwiKSBwbGF5ZXIuX2FwcGx5Q2xhbXAoKTtcbiAgICAgIGlmICh0aW1lRHVyYXRpb25FbHMubGVuZ3RoICYmIHZpZGVvLmR1cmF0aW9uKVxuICAgICAgICBzZXRUZXh0KHRpbWVEdXJhdGlvbkVscywgZm9ybWF0VGltZSh2aWRlby5kdXJhdGlvbikpO1xuXG4gICAgICBpZiAoXG4gICAgICAgIGF1dG9TdGFydE9uUmVhZHkgJiZcbiAgICAgICAgd3JhcHBlci5nZXRBdHRyaWJ1dGUoXCJkYXRhLWJ1bm55LWxpZ2h0Ym94LXN0YXR1c1wiKSA9PT0gXCJhY3RpdmVcIlxuICAgICAgKSB7XG4gICAgICAgIHNldFN0YXR1cyhcImxvYWRpbmdcIik7XG4gICAgICAgIHNhZmVQbGF5KHZpZGVvKTtcbiAgICAgICAgYXV0b1N0YXJ0T25SZWFkeSA9IGZhbHNlO1xuICAgICAgfVxuICAgIH1cblxuICAgIGV2ZW50cy5vbih2aWRlbywgXCJsb2FkZWRtZXRhZGF0YVwiLCBvblJlYWR5LCB7IG9uY2U6IHRydWUgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBlbnN1cmVPcGVuVUkoaXNBY3RpdmUpIHtcbiAgICB2YXIgc3RhdGUgPSBpc0FjdGl2ZSA/IFwiYWN0aXZlXCIgOiBcIm5vdC1hY3RpdmVcIjtcbiAgICBpZiAod3JhcHBlci5nZXRBdHRyaWJ1dGUoXCJkYXRhLWJ1bm55LWxpZ2h0Ym94LXN0YXR1c1wiKSAhPT0gc3RhdGUpIHtcbiAgICAgIHdyYXBwZXIuc2V0QXR0cmlidXRlKFwiZGF0YS1idW5ueS1saWdodGJveC1zdGF0dXNcIiwgc3RhdGUpO1xuICAgIH1cbiAgICBpZiAoaXNBY3RpdmUgJiYgdHlwZW9mIHBsYXllci5fYXBwbHlDbGFtcCA9PT0gXCJmdW5jdGlvblwiKVxuICAgICAgcGxheWVyLl9hcHBseUNsYW1wKCk7XG4gIH1cblxuICAvLyBDZW50cmFsaXplZCBvcGVuIHBvbGljeVxuICBmdW5jdGlvbiBpc1NhbWVTcmMobmV4dCkge1xuICAgIHJldHVybiBjdXJyZW50U3JjICYmIGN1cnJlbnRTcmMgPT09IG5leHQ7XG4gIH1cblxuICBmdW5jdGlvbiBwbGFuT25PcGVuKG5leHQpIHtcbiAgICB2YXIgc2FtZSA9IGlzU2FtZVNyYyhuZXh0KTtcbiAgICBpZiAoIXNhbWUpIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGlmICghdmlkZW8ucGF1c2VkICYmICF2aWRlby5lbmRlZCkgdmlkZW8ucGF1c2UoKTtcbiAgICAgIH0gY2F0Y2ggKF8pIHsgfVxuXG4gICAgICBpc0F0dGFjaGVkID0gZmFsc2U7XG4gICAgICBjdXJyZW50U3JjID0gXCJcIjtcbiAgICAgIGlmICh0aW1lRHVyYXRpb25FbHMubGVuZ3RoKSBzZXRUZXh0KHRpbWVEdXJhdGlvbkVscywgXCIwMDowMFwiKTtcbiAgICAgIHNldEFjdGl2YXRlZChmYWxzZSk7XG4gICAgICBzZXRTdGF0dXMoXCJpZGxlXCIpO1xuXG4gICAgICBhdHRhY2hNZWRpYUZvcihuZXh0KTtcbiAgICAgIGF1dG9TdGFydE9uUmVhZHkgPSAhIWF1dG9wbGF5O1xuICAgICAgcGVuZGluZ1BsYXkgPSAhIWF1dG9wbGF5O1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBhdXRvU3RhcnRPblJlYWR5ID0gISFhdXRvcGxheTtcbiAgICBpZiAoYXV0b3BsYXkpIHtcbiAgICAgIHNldFN0YXR1cyhcImxvYWRpbmdcIik7XG4gICAgICBzYWZlUGxheSh2aWRlbyk7XG4gICAgfSBlbHNlIHtcbiAgICAgIHRyeSB7XG4gICAgICAgIGlmICghdmlkZW8ucGF1c2VkICYmICF2aWRlby5lbmRlZCkgdmlkZW8ucGF1c2UoKTtcbiAgICAgIH0gY2F0Y2ggKF8pIHsgfVxuICAgICAgc2V0QWN0aXZhdGVkKGZhbHNlKTtcbiAgICAgIHNldFN0YXR1cyhcInBhdXNlZFwiKTtcbiAgICB9XG4gIH1cblxuICAvLyBPcGVuL0Nsb3NlIEFQSVxuICBmdW5jdGlvbiBvcGVuTGlnaHRib3goc3JjLCBwbGFjZWhvbGRlclVybCkge1xuICAgIGlmICghc3JjKSByZXR1cm47XG5cbiAgICBmdW5jdGlvbiBhY3RpdmF0ZSgpIHtcbiAgICAgIGVuc3VyZU9wZW5VSSh0cnVlKTtcbiAgICAgIHBsYW5Pbk9wZW4oc3JjKTtcbiAgICB9XG5cbiAgICBpZiAocGxheWVyUGxhY2Vob2xkZXJJbWcgJiYgcGxhY2Vob2xkZXJVcmwpIHtcbiAgICAgIHZhciBuZWVkc1N3YXAgPVxuICAgICAgICBwbGF5ZXJQbGFjZWhvbGRlckltZy5nZXRBdHRyaWJ1dGUoXCJzcmNcIikgIT09IHBsYWNlaG9sZGVyVXJsO1xuICAgICAgaWYgKFxuICAgICAgICBuZWVkc1N3YXAgfHxcbiAgICAgICAgIXBsYXllclBsYWNlaG9sZGVySW1nLmNvbXBsZXRlIHx8XG4gICAgICAgICFwbGF5ZXJQbGFjZWhvbGRlckltZy5uYXR1cmFsV2lkdGhcbiAgICAgICkge1xuICAgICAgICBwbGF5ZXJQbGFjZWhvbGRlckltZy5vbmxvYWQgPSBmdW5jdGlvbiAoKSB7XG4gICAgICAgICAgcGxheWVyUGxhY2Vob2xkZXJJbWcub25sb2FkID0gbnVsbDtcbiAgICAgICAgICBhY3RpdmF0ZSgpO1xuICAgICAgICB9O1xuICAgICAgICBwbGF5ZXJQbGFjZWhvbGRlckltZy5vbmVycm9yID0gZnVuY3Rpb24gKCkge1xuICAgICAgICAgIHBsYXllclBsYWNlaG9sZGVySW1nLm9uZXJyb3IgPSBudWxsO1xuICAgICAgICAgIGFjdGl2YXRlKCk7XG4gICAgICAgIH07XG4gICAgICAgIGlmIChuZWVkc1N3YXApIHBsYXllclBsYWNlaG9sZGVySW1nLnNldEF0dHJpYnV0ZShcInNyY1wiLCBwbGFjZWhvbGRlclVybCk7XG4gICAgICAgIGVsc2UgcGxheWVyUGxhY2Vob2xkZXJJbWcuZGlzcGF0Y2hFdmVudChuZXcgRXZlbnQoXCJsb2FkXCIpKTtcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGFjdGl2YXRlKCk7XG4gICAgICB9XG4gICAgfSBlbHNlIHtcbiAgICAgIGFjdGl2YXRlKCk7XG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gdG9nZ2xlUGxheSgpIHtcbiAgICBpZiAodmlkZW8ucGF1c2VkIHx8IHZpZGVvLmVuZGVkKSB7XG4gICAgICBwZW5kaW5nUGxheSA9IHRydWU7XG4gICAgICBsYXN0UGF1c2VCeSA9IFwiXCI7XG4gICAgICBzZXRTdGF0dXMoXCJsb2FkaW5nXCIpO1xuICAgICAgc2FmZVBsYXkodmlkZW8pO1xuICAgIH0gZWxzZSB7XG4gICAgICBsYXN0UGF1c2VCeSA9IFwibWFudWFsXCI7XG4gICAgICB2aWRlby5wYXVzZSgpO1xuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHRvZ2dsZU11dGUoKSB7XG4gICAgc2V0TXV0ZWRTdGF0ZSghdmlkZW8ubXV0ZWQpO1xuICB9XG5cbiAgZXZlbnRzLm9uKHBsYXllciwgXCJjbGlja1wiLCBmdW5jdGlvbiAoZSkge1xuICAgIHZhciBidG4gPSBlLnRhcmdldC5jbG9zZXN0KFwiW2RhdGEtcGxheWVyLWNvbnRyb2xdXCIpO1xuICAgIGlmICghYnRuIHx8ICFwbGF5ZXIuY29udGFpbnMoYnRuKSkgcmV0dXJuO1xuICAgIHZhciB0eXBlID0gYnRuLmdldEF0dHJpYnV0ZShcImRhdGEtcGxheWVyLWNvbnRyb2xcIik7XG4gICAgaWYgKHR5cGUgPT09IFwicGxheVwiIHx8IHR5cGUgPT09IFwicGF1c2VcIiB8fCB0eXBlID09PSBcInBsYXlwYXVzZVwiKVxuICAgICAgdG9nZ2xlUGxheSgpO1xuICAgIGVsc2UgaWYgKHR5cGUgPT09IFwibXV0ZVwiKSB0b2dnbGVNdXRlKCk7XG4gICAgZWxzZSBpZiAodHlwZSA9PT0gXCJmdWxsc2NyZWVuXCIpIHRvZ2dsZUZ1bGxzY3JlZW4oKTtcbiAgfSk7XG5cbiAgLy8gRnVsbHNjcmVlbiBoZWxwZXJzXG4gIGZ1bmN0aW9uIGlzRnNBY3RpdmUoKSB7XG4gICAgcmV0dXJuICEhKGRvY3VtZW50LmZ1bGxzY3JlZW5FbGVtZW50IHx8IGRvY3VtZW50LndlYmtpdEZ1bGxzY3JlZW5FbGVtZW50KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGVudGVyRnVsbHNjcmVlbigpIHtcbiAgICBpZiAocGxheWVyLnJlcXVlc3RGdWxsc2NyZWVuKSByZXR1cm4gcGxheWVyLnJlcXVlc3RGdWxsc2NyZWVuKCk7XG4gICAgaWYgKHZpZGVvLnJlcXVlc3RGdWxsc2NyZWVuKSByZXR1cm4gdmlkZW8ucmVxdWVzdEZ1bGxzY3JlZW4oKTtcbiAgICBpZiAoXG4gICAgICB2aWRlby53ZWJraXRTdXBwb3J0c0Z1bGxzY3JlZW4gJiZcbiAgICAgIHR5cGVvZiB2aWRlby53ZWJraXRFbnRlckZ1bGxzY3JlZW4gPT09IFwiZnVuY3Rpb25cIlxuICAgIClcbiAgICAgIHJldHVybiB2aWRlby53ZWJraXRFbnRlckZ1bGxzY3JlZW4oKTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGV4aXRGdWxsc2NyZWVuKCkge1xuICAgIGlmIChkb2N1bWVudC5leGl0RnVsbHNjcmVlbikgcmV0dXJuIGRvY3VtZW50LmV4aXRGdWxsc2NyZWVuKCk7XG4gICAgaWYgKGRvY3VtZW50LndlYmtpdEV4aXRGdWxsc2NyZWVuKSByZXR1cm4gZG9jdW1lbnQud2Via2l0RXhpdEZ1bGxzY3JlZW4oKTtcbiAgICBpZiAoXG4gICAgICB2aWRlby53ZWJraXREaXNwbGF5aW5nRnVsbHNjcmVlbiAmJlxuICAgICAgdHlwZW9mIHZpZGVvLndlYmtpdEV4aXRGdWxsc2NyZWVuID09PSBcImZ1bmN0aW9uXCJcbiAgICApXG4gICAgICByZXR1cm4gdmlkZW8ud2Via2l0RXhpdEZ1bGxzY3JlZW4oKTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHRvZ2dsZUZ1bGxzY3JlZW4oKSB7XG4gICAgaWYgKGlzRnNBY3RpdmUoKSB8fCB2aWRlby53ZWJraXREaXNwbGF5aW5nRnVsbHNjcmVlbikgZXhpdEZ1bGxzY3JlZW4oKTtcbiAgICBlbHNlIGVudGVyRnVsbHNjcmVlbigpO1xuICB9XG5cbiAgZXZlbnRzLm9uKGRvY3VtZW50LCBcImZ1bGxzY3JlZW5jaGFuZ2VcIiwgZnVuY3Rpb24gKCkge1xuICAgIHNldEZzQXR0cihpc0ZzQWN0aXZlKCkpO1xuICB9KTtcbiAgZXZlbnRzLm9uKGRvY3VtZW50LCBcIndlYmtpdGZ1bGxzY3JlZW5jaGFuZ2VcIiwgZnVuY3Rpb24gKCkge1xuICAgIHNldEZzQXR0cihpc0ZzQWN0aXZlKCkpO1xuICB9KTtcbiAgZXZlbnRzLm9uKHZpZGVvLCBcIndlYmtpdGJlZ2luZnVsbHNjcmVlblwiLCBmdW5jdGlvbiAoKSB7XG4gICAgc2V0RnNBdHRyKHRydWUpO1xuICB9KTtcbiAgZXZlbnRzLm9uKHZpZGVvLCBcIndlYmtpdGVuZGZ1bGxzY3JlZW5cIiwgZnVuY3Rpb24gKCkge1xuICAgIHNldEZzQXR0cihmYWxzZSk7XG4gIH0pO1xuXG4gIC8vIFRpbWUgdGV4dCAobm90IGluIHJBRilcbiAgZnVuY3Rpb24gdXBkYXRlVGltZVRleHRzKCkge1xuICAgIGlmICh0aW1lRHVyYXRpb25FbHMubGVuZ3RoKVxuICAgICAgc2V0VGV4dCh0aW1lRHVyYXRpb25FbHMsIGZvcm1hdFRpbWUodmlkZW8uZHVyYXRpb24pKTtcbiAgICBpZiAodGltZVByb2dyZXNzRWxzLmxlbmd0aClcbiAgICAgIHNldFRleHQodGltZVByb2dyZXNzRWxzLCBmb3JtYXRUaW1lKHZpZGVvLmN1cnJlbnRUaW1lKSk7XG4gIH1cblxuICBldmVudHMub24odmlkZW8sIFwidGltZXVwZGF0ZVwiLCB1cGRhdGVUaW1lVGV4dHMpO1xuICBldmVudHMub24odmlkZW8sIFwibG9hZGVkbWV0YWRhdGFcIiwgZnVuY3Rpb24gKCkge1xuICAgIHVwZGF0ZVRpbWVUZXh0cygpO1xuICAgIHVwZGF0ZUJlZm9yZVJhdGlvKCk7XG4gIH0pO1xuICBldmVudHMub24odmlkZW8sIFwibG9hZGVkZGF0YVwiLCBmdW5jdGlvbiAoKSB7XG4gICAgdXBkYXRlQmVmb3JlUmF0aW8oKTtcbiAgfSk7XG4gIGV2ZW50cy5vbih2aWRlbywgXCJwbGF5aW5nXCIsIGZ1bmN0aW9uICgpIHtcbiAgICB1cGRhdGVCZWZvcmVSYXRpbygpO1xuICB9KTtcbiAgZXZlbnRzLm9uKHZpZGVvLCBcImR1cmF0aW9uY2hhbmdlXCIsIHVwZGF0ZVRpbWVUZXh0cyk7XG5cbiAgLy8gckFGIHZpc3VhbHMgKHByb2dyZXNzICsgaGFuZGxlICsgdGltZSBsYWJlbClcbiAgZnVuY3Rpb24gc2V0UGxheWhlYWRVSShwY3QpIHtcbiAgICBpZiAocHJvZ3Jlc3NCYXIpXG4gICAgICBwcm9ncmVzc0Jhci5zdHlsZS50cmFuc2Zvcm0gPSBcInRyYW5zbGF0ZVgoXCIgKyAoLTEwMCArIHBjdCkgKyBcIiUpXCI7XG4gICAgaWYgKGhhbmRsZSkgaGFuZGxlLnN0eWxlLmxlZnQgPSBwY3QgKyBcIiVcIjtcbiAgICB0aW1lUHJvZ3Jlc3NFbHMuZm9yRWFjaChmdW5jdGlvbiAoZWwpIHtcbiAgICAgIGVsLnN0eWxlLmxlZnQgPSBwY3QgKyBcIiVcIjtcbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHVwZGF0ZVByb2dyZXNzVmlzdWFscygpIHtcbiAgICBpZiAoIXZpZGVvLmR1cmF0aW9uKSByZXR1cm47XG4gICAgdmFyIHBsYXllZFBjdCA9ICh2aWRlby5jdXJyZW50VGltZSAvIHZpZGVvLmR1cmF0aW9uKSAqIDEwMDtcbiAgICBzZXRQbGF5aGVhZFVJKHBsYXllZFBjdCk7XG4gIH1cblxuICBmdW5jdGlvbiBsb29wKCkge1xuICAgIHVwZGF0ZVByb2dyZXNzVmlzdWFscygpO1xuICAgIGlmICghdmlkZW8ucGF1c2VkICYmICF2aWRlby5lbmRlZCkgcmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUobG9vcCk7XG4gIH1cblxuICAvLyBCdWZmZXJlZCBiYXIgKG5vdCBpbiByQUYpXG4gIGZ1bmN0aW9uIHVwZGF0ZUJ1ZmZlcmVkQmFyKCkge1xuICAgIGlmICghYnVmZmVyZWRCYXIgfHwgIXZpZGVvLmR1cmF0aW9uIHx8ICF2aWRlby5idWZmZXJlZC5sZW5ndGgpIHJldHVybjtcbiAgICB2YXIgZW5kID0gdmlkZW8uYnVmZmVyZWQuZW5kKHZpZGVvLmJ1ZmZlcmVkLmxlbmd0aCAtIDEpO1xuICAgIHZhciBidWZmUGN0ID0gKGVuZCAvIHZpZGVvLmR1cmF0aW9uKSAqIDEwMDtcbiAgICBidWZmZXJlZEJhci5zdHlsZS50cmFuc2Zvcm0gPSBcInRyYW5zbGF0ZVgoXCIgKyAoLTEwMCArIGJ1ZmZQY3QpICsgXCIlKVwiO1xuICB9XG5cbiAgZXZlbnRzLm9uKHZpZGVvLCBcInByb2dyZXNzXCIsIHVwZGF0ZUJ1ZmZlcmVkQmFyKTtcbiAgZXZlbnRzLm9uKHZpZGVvLCBcImxvYWRlZG1ldGFkYXRhXCIsIHVwZGF0ZUJ1ZmZlcmVkQmFyKTtcbiAgZXZlbnRzLm9uKHZpZGVvLCBcImR1cmF0aW9uY2hhbmdlXCIsIHVwZGF0ZUJ1ZmZlcmVkQmFyKTtcblxuICAvLyBNZWRpYSBldmVudCB3aXJpbmdcbiAgZXZlbnRzLm9uKHZpZGVvLCBcInBsYXlcIiwgZnVuY3Rpb24gKCkge1xuICAgIHNldEFjdGl2YXRlZCh0cnVlKTtcbiAgICBjYW5jZWxBbmltYXRpb25GcmFtZShyYWZJZCk7XG4gICAgbG9vcCgpO1xuICAgIHNldFN0YXR1cyhcInBsYXlpbmdcIik7XG4gIH0pO1xuICBldmVudHMub24odmlkZW8sIFwicGxheWluZ1wiLCBmdW5jdGlvbiAoKSB7XG4gICAgcGVuZGluZ1BsYXkgPSBmYWxzZTtcbiAgICBzZXRTdGF0dXMoXCJwbGF5aW5nXCIpO1xuICB9KTtcbiAgZXZlbnRzLm9uKHZpZGVvLCBcInBhdXNlXCIsIGZ1bmN0aW9uICgpIHtcbiAgICBwZW5kaW5nUGxheSA9IGZhbHNlO1xuICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHJhZklkKTtcbiAgICB1cGRhdGVQcm9ncmVzc1Zpc3VhbHMoKTtcbiAgICBzZXRTdGF0dXMoXCJwYXVzZWRcIik7XG4gIH0pO1xuICBldmVudHMub24odmlkZW8sIFwid2FpdGluZ1wiLCBmdW5jdGlvbiAoKSB7XG4gICAgc2V0U3RhdHVzKFwibG9hZGluZ1wiKTtcbiAgfSk7XG4gIGV2ZW50cy5vbih2aWRlbywgXCJjYW5wbGF5XCIsIGZ1bmN0aW9uICgpIHtcbiAgICByZWFkeUlmSWRsZShwbGF5ZXIsIHBlbmRpbmdQbGF5KTtcbiAgfSk7XG5cbiAgLy8gVmlkZW8gZW5kZWRcbiAgZXZlbnRzLm9uKHZpZGVvLCBcImVuZGVkXCIsIGZ1bmN0aW9uICgpIHtcbiAgICBwZW5kaW5nUGxheSA9IGZhbHNlO1xuICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHJhZklkKTtcbiAgICB1cGRhdGVQcm9ncmVzc1Zpc3VhbHMoKTtcbiAgICBzZXRBY3RpdmF0ZWQoZmFsc2UpO1xuICAgIHZpZGVvLmN1cnJlbnRUaW1lID0gMDtcblxuICAgIC8vIEV4aXQgZnVsbHNjcmVlbiBpZiBhY3RpdmVcbiAgICBpZiAoXG4gICAgICBkb2N1bWVudC5mdWxsc2NyZWVuRWxlbWVudCB8fFxuICAgICAgZG9jdW1lbnQud2Via2l0RnVsbHNjcmVlbkVsZW1lbnQgfHxcbiAgICAgIHZpZGVvLndlYmtpdERpc3BsYXlpbmdGdWxsc2NyZWVuXG4gICAgKSB7XG4gICAgICBpZiAoZG9jdW1lbnQuZXhpdEZ1bGxzY3JlZW4pIGRvY3VtZW50LmV4aXRGdWxsc2NyZWVuKCk7XG4gICAgICBlbHNlIGlmIChkb2N1bWVudC53ZWJraXRFeGl0RnVsbHNjcmVlbikgZG9jdW1lbnQud2Via2l0RXhpdEZ1bGxzY3JlZW4oKTtcbiAgICAgIGVsc2UgaWYgKHZpZGVvLndlYmtpdEV4aXRGdWxsc2NyZWVuKSB2aWRlby53ZWJraXRFeGl0RnVsbHNjcmVlbigpO1xuICAgIH1cblxuICAgIGNsb3NlTGlnaHRib3goKTtcbiAgfSk7XG5cbiAgLy8gU2NydWJiaW5nIChwb2ludGVyIGV2ZW50cylcbiAgaWYgKHRpbWVsaW5lKSB7XG4gICAgdmFyIGRyYWdnaW5nID0gZmFsc2UsXG4gICAgICB3YXNQbGF5aW5nID0gZmFsc2UsXG4gICAgICB0YXJnZXRUaW1lID0gMCxcbiAgICAgIGxhc3RTZWVrVHMgPSAwLFxuICAgICAgc2Vla1Rocm90dGxlID0gMTgwLFxuICAgICAgcmVjdCA9IG51bGw7XG5cbiAgICBldmVudHMub24od2luZG93LCBcInJlc2l6ZVwiLCBmdW5jdGlvbiAoKSB7XG4gICAgICBpZiAoIWRyYWdnaW5nKSByZWN0ID0gbnVsbDtcbiAgICB9KTtcblxuICAgIGZ1bmN0aW9uIGdldEZyYWN0aW9uRnJvbVgoeCkge1xuICAgICAgaWYgKCFyZWN0KSByZWN0ID0gdGltZWxpbmUuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgICB2YXIgZiA9ICh4IC0gcmVjdC5sZWZ0KSAvIHJlY3Qud2lkdGg7XG4gICAgICBpZiAoZiA8IDApIGYgPSAwO1xuICAgICAgaWYgKGYgPiAxKSBmID0gMTtcbiAgICAgIHJldHVybiBmO1xuICAgIH1cblxuICAgIGZ1bmN0aW9uIHByZXZpZXdBdEZyYWN0aW9uKGYpIHtcbiAgICAgIGlmICghdmlkZW8uZHVyYXRpb24pIHJldHVybjtcbiAgICAgIHZhciBwY3QgPSBmICogMTAwO1xuICAgICAgc2V0UGxheWhlYWRVSShwY3QpO1xuICAgICAgaWYgKHRpbWVQcm9ncmVzc0Vscy5sZW5ndGgpXG4gICAgICAgIHNldFRleHQodGltZVByb2dyZXNzRWxzLCBmb3JtYXRUaW1lKGYgKiB2aWRlby5kdXJhdGlvbikpO1xuICAgIH1cblxuICAgIGZ1bmN0aW9uIG1heWJlU2Vlayhub3cpIHtcbiAgICAgIGlmICghdmlkZW8uZHVyYXRpb24pIHJldHVybjtcbiAgICAgIGlmIChub3cgLSBsYXN0U2Vla1RzIDwgc2Vla1Rocm90dGxlKSByZXR1cm47XG4gICAgICBsYXN0U2Vla1RzID0gbm93O1xuICAgICAgdmlkZW8uY3VycmVudFRpbWUgPSB0YXJnZXRUaW1lO1xuICAgIH1cblxuICAgIGZ1bmN0aW9uIG9uUG9pbnRlckRvd24oZSkge1xuICAgICAgaWYgKCF2aWRlby5kdXJhdGlvbikgcmV0dXJuO1xuICAgICAgZHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgd2FzUGxheWluZyA9ICF2aWRlby5wYXVzZWQgJiYgIXZpZGVvLmVuZGVkO1xuICAgICAgaWYgKHdhc1BsYXlpbmcpIHZpZGVvLnBhdXNlKCk7XG4gICAgICBwbGF5ZXIuc2V0QXR0cmlidXRlKFwiZGF0YS10aW1lbGluZS1kcmFnXCIsIFwidHJ1ZVwiKTtcbiAgICAgIHJlY3QgPSB0aW1lbGluZS5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIHZhciBmID0gZ2V0RnJhY3Rpb25Gcm9tWChlLmNsaWVudFgpO1xuICAgICAgdGFyZ2V0VGltZSA9IGYgKiB2aWRlby5kdXJhdGlvbjtcbiAgICAgIHByZXZpZXdBdEZyYWN0aW9uKGYpO1xuICAgICAgbWF5YmVTZWVrKHBlcmZvcm1hbmNlLm5vdygpKTtcbiAgICAgIHRpbWVsaW5lLnNldFBvaW50ZXJDYXB0dXJlICYmIHRpbWVsaW5lLnNldFBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICAgIGV2ZW50cy5vbih3aW5kb3csIFwicG9pbnRlcm1vdmVcIiwgb25Qb2ludGVyTW92ZSwgeyBwYXNzaXZlOiBmYWxzZSB9KTtcbiAgICAgIGV2ZW50cy5vbih3aW5kb3csIFwicG9pbnRlcnVwXCIsIG9uUG9pbnRlclVwLCB7IHBhc3NpdmU6IHRydWUgfSk7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgfVxuXG4gICAgZnVuY3Rpb24gb25Qb2ludGVyTW92ZShlKSB7XG4gICAgICBpZiAoIWRyYWdnaW5nKSByZXR1cm47XG4gICAgICB2YXIgZiA9IGdldEZyYWN0aW9uRnJvbVgoZS5jbGllbnRYKTtcbiAgICAgIHRhcmdldFRpbWUgPSBmICogdmlkZW8uZHVyYXRpb247XG4gICAgICBwcmV2aWV3QXRGcmFjdGlvbihmKTtcbiAgICAgIG1heWJlU2VlayhwZXJmb3JtYW5jZS5ub3coKSk7XG4gICAgICBlLnByZXZlbnREZWZhdWx0KCk7XG4gICAgfVxuXG4gICAgZnVuY3Rpb24gb25Qb2ludGVyVXAoKSB7XG4gICAgICBpZiAoIWRyYWdnaW5nKSByZXR1cm47XG4gICAgICBkcmFnZ2luZyA9IGZhbHNlO1xuICAgICAgcGxheWVyLnNldEF0dHJpYnV0ZShcImRhdGEtdGltZWxpbmUtZHJhZ1wiLCBcImZhbHNlXCIpO1xuICAgICAgcmVjdCA9IG51bGw7XG4gICAgICB2aWRlby5jdXJyZW50VGltZSA9IHRhcmdldFRpbWU7XG4gICAgICBpZiAod2FzUGxheWluZykgc2FmZVBsYXkodmlkZW8pO1xuICAgICAgZWxzZSB7XG4gICAgICAgIHVwZGF0ZVByb2dyZXNzVmlzdWFscygpO1xuICAgICAgICB1cGRhdGVUaW1lVGV4dHMoKTtcbiAgICAgIH1cbiAgICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKFwicG9pbnRlcm1vdmVcIiwgb25Qb2ludGVyTW92ZSk7XG4gICAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcihcInBvaW50ZXJ1cFwiLCBvblBvaW50ZXJVcCk7XG4gICAgfVxuXG4gICAgZXZlbnRzLm9uKHRpbWVsaW5lLCBcInBvaW50ZXJkb3duXCIsIG9uUG9pbnRlckRvd24sIHsgcGFzc2l2ZTogZmFsc2UgfSk7XG4gICAgaWYgKGhhbmRsZSlcbiAgICAgIGV2ZW50cy5vbihoYW5kbGUsIFwicG9pbnRlcmRvd25cIiwgb25Qb2ludGVyRG93biwgeyBwYXNzaXZlOiBmYWxzZSB9KTtcbiAgfVxuXG4gIC8vIEhvdmVyL2lkbGUgZGV0ZWN0aW9uIChwb2ludGVyLWJhc2VkKVxuICB2YXIgaG92ZXJUaW1lcjtcbiAgdmFyIGhvdmVySGlkZURlbGF5ID0gMzAwMDtcblxuICBmdW5jdGlvbiBzZXRIb3ZlcihzdGF0ZSkge1xuICAgIGlmIChwbGF5ZXIuZ2V0QXR0cmlidXRlKFwiZGF0YS1wbGF5ZXItaG92ZXJcIikgIT09IHN0YXRlKSB7XG4gICAgICBwbGF5ZXIuc2V0QXR0cmlidXRlKFwiZGF0YS1wbGF5ZXItaG92ZXJcIiwgc3RhdGUpO1xuICAgIH1cbiAgfVxuXG4gIGZ1bmN0aW9uIHNjaGVkdWxlSGlkZSgpIHtcbiAgICBjbGVhclRpbWVvdXQoaG92ZXJUaW1lcik7XG4gICAgaG92ZXJUaW1lciA9IHNldFRpbWVvdXQoZnVuY3Rpb24gKCkge1xuICAgICAgc2V0SG92ZXIoXCJpZGxlXCIpO1xuICAgIH0sIGhvdmVySGlkZURlbGF5KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHdha2VDb250cm9scygpIHtcbiAgICBzZXRIb3ZlcihcImFjdGl2ZVwiKTtcbiAgICBzY2hlZHVsZUhpZGUoKTtcbiAgfVxuXG4gIHZhciBpc1RvdWNoRGV2aWNlID0gJ29udG91Y2hzdGFydCcgaW4gd2luZG93IHx8IG5hdmlnYXRvci5tYXhUb3VjaFBvaW50cyA+IDA7XG5cbiAgLy8gTU9ESUZZOiBPbmx5IGFkZCBwb2ludGVyZG93biB3YWtlIG9uIG5vbi10b3VjaCBkZXZpY2VzXG4gIGlmICghaXNUb3VjaERldmljZSkge1xuICAgIGV2ZW50cy5vbihwbGF5ZXIsICdwb2ludGVyZG93bicsIHdha2VDb250cm9scyk7XG4gIH1cbiAgZXZlbnRzLm9uKGRvY3VtZW50LCBcImZ1bGxzY3JlZW5jaGFuZ2VcIiwgd2FrZUNvbnRyb2xzKTtcbiAgZXZlbnRzLm9uKGRvY3VtZW50LCBcIndlYmtpdGZ1bGxzY3JlZW5jaGFuZ2VcIiwgd2FrZUNvbnRyb2xzKTtcblxuICB2YXIgdHJhY2tpbmdNb3ZlID0gZmFsc2U7XG5cbiAgZnVuY3Rpb24gb25Qb2ludGVyTW92ZUdsb2JhbChlKSB7XG4gICAgLy8gTU9ESUZZOiBTa2lwIG9uIHRvdWNoIGRldmljZXNcbiAgICBpZiAoaXNUb3VjaERldmljZSkgcmV0dXJuO1xuXG4gICAgdmFyIHIgPSBwbGF5ZXIuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgaWYgKFxuICAgICAgZS5jbGllbnRYID49IHIubGVmdCAmJlxuICAgICAgZS5jbGllbnRYIDw9IHIucmlnaHQgJiZcbiAgICAgIGUuY2xpZW50WSA+PSByLnRvcCAmJlxuICAgICAgZS5jbGllbnRZIDw9IHIuYm90dG9tXG4gICAgKVxuICAgICAgd2FrZUNvbnRyb2xzKCk7XG4gIH1cblxuICBldmVudHMub24ocGxheWVyLCBcInBvaW50ZXJlbnRlclwiLCBmdW5jdGlvbiAoKSB7XG4gICAgaWYgKGlzVG91Y2hEZXZpY2UpIHtcbiAgICAgIHNldEhvdmVyKCdhY3RpdmUnKTsgLy8gQWx3YXlzIHNob3cgY29udHJvbHMgb24gdG91Y2hcbiAgICAgIHJldHVybjtcbiAgICB9XG5cbiAgICB3YWtlQ29udHJvbHMoKTtcbiAgICBpZiAoIXRyYWNraW5nTW92ZSkge1xuICAgICAgdHJhY2tpbmdNb3ZlID0gdHJ1ZTtcbiAgICAgIGV2ZW50cy5vbih3aW5kb3csIFwicG9pbnRlcm1vdmVcIiwgb25Qb2ludGVyTW92ZUdsb2JhbCwge1xuICAgICAgICBwYXNzaXZlOiB0cnVlLFxuICAgICAgfSk7XG4gICAgfVxuICB9KTtcbiAgZXZlbnRzLm9uKHBsYXllciwgXCJwb2ludGVybGVhdmVcIiwgZnVuY3Rpb24gKCkge1xuICAgIC8vIE1PRElGWTogRG9uJ3QgaGlkZSBvbiB0b3VjaCBkZXZpY2VzXG4gICAgaWYgKGlzVG91Y2hEZXZpY2UpIHJldHVybjtcblxuICAgIHNldEhvdmVyKFwiaWRsZVwiKTtcbiAgICBjbGVhclRpbWVvdXQoaG92ZXJUaW1lcik7XG4gICAgaWYgKHRyYWNraW5nTW92ZSkge1xuICAgICAgdHJhY2tpbmdNb3ZlID0gZmFsc2U7XG4gICAgICB3aW5kb3cucmVtb3ZlRXZlbnRMaXN0ZW5lcihcInBvaW50ZXJtb3ZlXCIsIG9uUG9pbnRlck1vdmVHbG9iYWwpO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gQ2xvc2UgRnVuY3Rpb25cbiAgZnVuY3Rpb24gY2xvc2VMaWdodGJveCgpIHtcbiAgICBlbnN1cmVPcGVuVUkoZmFsc2UpO1xuXG4gICAgdmFyIGhhc1BsYXllZCA9IGZhbHNlO1xuICAgIHRyeSB7XG4gICAgICBpZiAodmlkZW8ucGxheWVkICYmIHZpZGVvLnBsYXllZC5sZW5ndGgpIHtcbiAgICAgICAgZm9yICh2YXIgaSA9IDA7IGkgPCB2aWRlby5wbGF5ZWQubGVuZ3RoOyBpKyspIHtcbiAgICAgICAgICBpZiAodmlkZW8ucGxheWVkLmVuZChpKSA+IDApIHtcbiAgICAgICAgICAgIGhhc1BsYXllZCA9IHRydWU7XG4gICAgICAgICAgICBicmVhaztcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIGhhc1BsYXllZCA9IHZpZGVvLmN1cnJlbnRUaW1lID4gMDtcbiAgICAgIH1cbiAgICB9IGNhdGNoIChfKSB7IH1cblxuICAgIHRyeSB7XG4gICAgICBpZiAoIXZpZGVvLnBhdXNlZCAmJiAhdmlkZW8uZW5kZWQpIHZpZGVvLnBhdXNlKCk7XG4gICAgfSBjYXRjaCAoXykgeyB9XG5cbiAgICBzZXRBY3RpdmF0ZWQoZmFsc2UpO1xuICAgIHNldFN0YXR1cyhoYXNQbGF5ZWQgPyBcInBhdXNlZFwiIDogXCJpZGxlXCIpO1xuICB9XG5cbiAgLy8gR2xvYmFsIG9wZW4vY2xvc2UgY29udHJvbHMgKyBFU0NcbiAgZXZlbnRzLm9uKGRvY3VtZW50LCBcImNsaWNrXCIsIGZ1bmN0aW9uIChlKSB7XG4gICAgdmFyIG9wZW5CdG4gPSBlLnRhcmdldC5jbG9zZXN0KCdbZGF0YS1idW5ueS1saWdodGJveC1jb250cm9sPVwib3BlblwiXScpO1xuICAgIGlmIChvcGVuQnRuKSB7XG4gICAgICB2YXIgc3JjID0gb3BlbkJ0bi5nZXRBdHRyaWJ1dGUoXCJkYXRhLWJ1bm55LWxpZ2h0Ym94LXNyY1wiKSB8fCBcIlwiO1xuICAgICAgaWYgKCFzcmMpIHJldHVybjtcbiAgICAgIHZhciBpbWdFbCA9IG9wZW5CdG4ucXVlcnlTZWxlY3RvcihcIltkYXRhLWJ1bm55LWxpZ2h0Ym94LXBsYWNlaG9sZGVyXVwiKTtcbiAgICAgIHZhciBwbGFjZWhvbGRlclVybCA9IGltZ0VsID8gaW1nRWwuZ2V0QXR0cmlidXRlKFwic3JjXCIpIDogXCJcIjtcbiAgICAgIG9wZW5MaWdodGJveChzcmMsIHBsYWNlaG9sZGVyVXJsKTtcbiAgICAgIHJldHVybjtcbiAgICB9XG4gICAgdmFyIGNsb3NlQnRuID0gZS50YXJnZXQuY2xvc2VzdCgnW2RhdGEtYnVubnktbGlnaHRib3gtY29udHJvbD1cImNsb3NlXCJdJyk7XG4gICAgaWYgKGNsb3NlQnRuKSB7XG4gICAgICB2YXIgY2xvc2VJbldyYXBwZXIgPSBjbG9zZUJ0bi5jbG9zZXN0KFwiW2RhdGEtYnVubnktbGlnaHRib3gtc3RhdHVzXVwiKTtcbiAgICAgIGlmIChjbG9zZUluV3JhcHBlciA9PT0gd3JhcHBlcikgY2xvc2VMaWdodGJveCgpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgfSk7XG5cbiAgZXZlbnRzLm9uKGRvY3VtZW50LCBcImtleWRvd25cIiwgZnVuY3Rpb24gKGUpIHtcbiAgICBpZiAoZS5rZXkgPT09IFwiRXNjYXBlXCIpIGNsb3NlTGlnaHRib3goKTtcbiAgfSk7XG5cbiAgLy8gSGVscGVyIHV0aWxpdGllc1xuICBmdW5jdGlvbiBwYWQyKG4pIHtcbiAgICByZXR1cm4gKG4gPCAxMCA/IFwiMFwiIDogXCJcIikgKyBuO1xuICB9XG5cbiAgZnVuY3Rpb24gZm9ybWF0VGltZShzZWMpIHtcbiAgICBpZiAoIWlzRmluaXRlKHNlYykgfHwgc2VjIDwgMCkgcmV0dXJuIFwiMDA6MDBcIjtcbiAgICB2YXIgcyA9IE1hdGguZmxvb3Ioc2VjKSxcbiAgICAgIGggPSBNYXRoLmZsb29yKHMgLyAzNjAwKSxcbiAgICAgIG0gPSBNYXRoLmZsb29yKChzICUgMzYwMCkgLyA2MCksXG4gICAgICByID0gcyAlIDYwO1xuICAgIHJldHVybiBoID4gMCA/IGggKyBcIjpcIiArIHBhZDIobSkgKyBcIjpcIiArIHBhZDIocikgOiBwYWQyKG0pICsgXCI6XCIgKyBwYWQyKHIpO1xuICB9XG5cbiAgZnVuY3Rpb24gc2V0VGV4dChub2RlcywgdGV4dCkge1xuICAgIG5vZGVzLmZvckVhY2goZnVuY3Rpb24gKG4pIHtcbiAgICAgIG4udGV4dENvbnRlbnQgPSB0ZXh0O1xuICAgIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gc2FmZVBsYXkodmlkZW8pIHtcbiAgICBpZiAoc3VzcGVuZGVkIHx8IGV2ZW50cy5kaXNwb3NlZCkgcmV0dXJuO1xuICAgIHZhciBwID0gdmlkZW8ucGxheSgpO1xuICAgIGlmIChwICYmIHR5cGVvZiBwLnRoZW4gPT09IFwiZnVuY3Rpb25cIikgcC5jYXRjaChmdW5jdGlvbiAoKSB7IH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gcmVhZHlJZklkbGUocGxheWVyLCBwZW5kaW5nUGxheSkge1xuICAgIGlmIChcbiAgICAgICFwZW5kaW5nUGxheSAmJlxuICAgICAgcGxheWVyLmdldEF0dHJpYnV0ZShcImRhdGEtcGxheWVyLWFjdGl2YXRlZFwiKSAhPT0gXCJ0cnVlXCIgJiZcbiAgICAgIHBsYXllci5nZXRBdHRyaWJ1dGUoXCJkYXRhLXBsYXllci1zdGF0dXNcIikgPT09IFwiaWRsZVwiXG4gICAgKSB7XG4gICAgICBwbGF5ZXIuc2V0QXR0cmlidXRlKFwiZGF0YS1wbGF5ZXItc3RhdHVzXCIsIFwicmVhZHlcIik7XG4gICAgfVxuICB9XG5cbiAgLy8gU2ltcGxpZmllZCByYXRpbyBzZXR0ZXIgKG5vIEhMUyBmYWxsYmFjayBuZWVkZWQpXG4gIGZ1bmN0aW9uIHVwZGF0ZUJlZm9yZVJhdGlvKCkge1xuICAgIGlmICh1cGRhdGVTaXplICE9PSBcInRydWVcIikgcmV0dXJuO1xuICAgIHZhciBiZWZvcmUgPSBwbGF5ZXIucXVlcnlTZWxlY3RvcihcIltkYXRhLXBsYXllci1iZWZvcmVdXCIpO1xuICAgIGlmICghYmVmb3JlKSByZXR1cm47XG5cbiAgICBpZiAodmlkZW8udmlkZW9XaWR0aCAmJiB2aWRlby52aWRlb0hlaWdodCkge1xuICAgICAgYmVmb3JlLnN0eWxlLnBhZGRpbmdUb3AgPSAodmlkZW8udmlkZW9IZWlnaHQgLyB2aWRlby52aWRlb1dpZHRoKSAqIDEwMCArIFwiJVwiO1xuICAgICAgaWYgKHR5cGVvZiBwbGF5ZXIuX2FwcGx5Q2xhbXAgPT09IFwiZnVuY3Rpb25cIikgcGxheWVyLl9hcHBseUNsYW1wKCk7XG4gICAgfVxuICB9XG59XG5leHBvcnQgZnVuY3Rpb24gaW5pdEJ1bm55UGxheWVyKHNjb3BlID0gZG9jdW1lbnQsIHsgc291bmRJbnRlbnQgPSBmYWxzZSB9ID0ge30pIHtcbiAgY29uc3QgZXZlbnRzID0gY3JlYXRlUGFnZUV2ZW50cygpO1xuICBsZXQgc3VzcGVuZGVkID0gZmFsc2U7XG4gIG9uUGFnZVN1c3BlbmQoKCkgPT4geyBzdXNwZW5kZWQgPSB0cnVlOyB9KTtcbiAgc2NvcGUucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtYnVubnktcGxheWVyLWluaXRdJykuZm9yRWFjaChmdW5jdGlvbiAocGxheWVyKSB7XG4gICAgLy8gZ3VhcmQgYWdhaW5zdCByZS1pbml0aWFsaXppbmcgdGhlIHNhbWUgZWxlbWVudCB0d2ljZSDigJQgZS5nLiByZW9wZW5pbmcgYSBtb2RhbFxuICAgIGlmIChwbGF5ZXIuZGF0YXNldC5wbGF5ZXJCb3VuZCA9PT0gJ3RydWUnKSByZXR1cm47XG4gICAgcGxheWVyLmRhdGFzZXQucGxheWVyQm91bmQgPSAndHJ1ZSc7XG5cbiAgICB2YXIgdmlkZW8gPSBwbGF5ZXIucXVlcnlTZWxlY3RvcignLmJ1bm55LXBsYXllcl9fdmlkZW8nKTtcbiAgICBpZiAoIXZpZGVvKSB7IGRlbGV0ZSBwbGF5ZXIuZGF0YXNldC5wbGF5ZXJCb3VuZDsgcmV0dXJuOyB9XG5cbiAgICAvLyBzcmMgbm93IGxpdmVzIG9uIHRoZSB2aWRlbyB0YWcgaXRzZWxmLCBub3QgYSBzZXBhcmF0ZSBkYXRhLXBsYXllci1zcmMgYXR0cmlidXRlXG4gICAgdmFyIHNyYyA9IHZpZGVvLmdldEF0dHJpYnV0ZSgnc3JjJyk7XG4gICAgaWYgKCFzcmMpIHsgZGVsZXRlIHBsYXllci5kYXRhc2V0LnBsYXllckJvdW5kOyByZXR1cm47IH1cbiAgICBjb25zdCBzdG9wID0gKCkgPT4ge1xuICAgICAgaW8/LmRpc2Nvbm5lY3QoKTtcbiAgICAgIGNhbmNlbEFuaW1hdGlvbkZyYW1lKHJhZklkKTtcbiAgICAgIGNsZWFyVGltZW91dChob3ZlclRpbWVyKTtcbiAgICAgIHZpZGVvLnBhdXNlKCk7XG4gICAgfTtcbiAgICBvblBhZ2VTdXNwZW5kKHN0b3ApO1xuICAgIHdpbmRvdy5wYWdlQ2xlYW51cEZ1bmN0aW9ucy5hZGQoKCkgPT4ge1xuICAgICAgc3RvcCgpO1xuICAgICAgZGVsZXRlIHBsYXllci5kYXRhc2V0LnBsYXllckJvdW5kO1xuICAgICAgLy8gQSBsaWdodGJveCBtYXkgbGl2ZSBvdXRzaWRlIHRoZSBzd2FwcGVkIGNvbnRhaW5lci5cbiAgICAgIHZpZGVvLnNldEF0dHJpYnV0ZSgnc3JjJywgc3JjKTtcbiAgICB9KTtcblxuICAgIHRyeSB7IHZpZGVvLnBhdXNlKCk7IH0gY2F0Y2ggKF8pIHsgfVxuICAgIHRyeSB7IHZpZGVvLnJlbW92ZUF0dHJpYnV0ZSgnc3JjJyk7IHZpZGVvLmxvYWQoKTsgfSBjYXRjaCAoXykgeyB9XG5cbiAgICAvLyBUaHVtYm5haWwgaXNuJ3QgcHJvdmlkZWQgYnkgdGhlIENNUyDigJQgZ2VuZXJhdGUgb25lIGZyb20gdGhlIGZpbGUgaXRzZWxmIHNvIHRoZVxuICAgIC8vIHBsYXllciBpc24ndCBibGFuayB3aGlsZSBsYXp5LWxvYWRlZC4gUnVucyByZWdhcmRsZXNzIG9mIGxhenkgbW9kZSwgc2luY2UgZXZlcnlcbiAgICAvLyBtb2RlIGN1cnJlbnRseSBzaG93cyBub3RoaW5nIHVudGlsIGNsaWNrZWQuXG4gICAgZ2VuZXJhdGVUaHVtYm5haWwoc3JjKS50aGVuKGZ1bmN0aW9uIChwb3N0ZXJVcmwpIHtcbiAgICAgIGlmICghZXZlbnRzLmRpc3Bvc2VkICYmICFzdXNwZW5kZWQgJiYgcG9zdGVyVXJsKSB2aWRlby5wb3N0ZXIgPSBwb3N0ZXJVcmw7XG4gICAgfSk7XG5cbiAgICAvLyBBdHRyaWJ1dGUgaGVscGVyc1xuICAgIGZ1bmN0aW9uIHNldFN0YXR1cyhzKSB7XG4gICAgICBpZiAocGxheWVyLmdldEF0dHJpYnV0ZSgnZGF0YS1wbGF5ZXItc3RhdHVzJykgIT09IHMpIHtcbiAgICAgICAgcGxheWVyLnNldEF0dHJpYnV0ZSgnZGF0YS1wbGF5ZXItc3RhdHVzJywgcyk7XG4gICAgICB9XG4gICAgfVxuICAgIGZ1bmN0aW9uIHNldE11dGVkU3RhdGUodikge1xuICAgICAgdmlkZW8ubXV0ZWQgPSAhIXY7XG4gICAgICBwbGF5ZXIuc2V0QXR0cmlidXRlKCdkYXRhLXBsYXllci1tdXRlZCcsIHZpZGVvLm11dGVkID8gJ3RydWUnIDogJ2ZhbHNlJyk7XG4gICAgfVxuICAgIGZ1bmN0aW9uIHNldEZzQXR0cih2KSB7IHBsYXllci5zZXRBdHRyaWJ1dGUoJ2RhdGEtcGxheWVyLWZ1bGxzY3JlZW4nLCB2ID8gJ3RydWUnIDogJ2ZhbHNlJyk7IH1cbiAgICBmdW5jdGlvbiBzZXRBY3RpdmF0ZWQodikgeyBwbGF5ZXIuc2V0QXR0cmlidXRlKCdkYXRhLXBsYXllci1hY3RpdmF0ZWQnLCB2ID8gJ3RydWUnIDogJ2ZhbHNlJyk7IH1cbiAgICBpZiAoIXBsYXllci5oYXNBdHRyaWJ1dGUoJ2RhdGEtcGxheWVyLWFjdGl2YXRlZCcpKSBzZXRBY3RpdmF0ZWQoZmFsc2UpO1xuXG4gICAgLy8gRWxlbWVudHNcbiAgICB2YXIgdGltZWxpbmUgPSBwbGF5ZXIucXVlcnlTZWxlY3RvcignW2RhdGEtcGxheWVyLXRpbWVsaW5lXScpO1xuICAgIHZhciBwcm9ncmVzc0JhciA9IHBsYXllci5xdWVyeVNlbGVjdG9yKCdbZGF0YS1wbGF5ZXItcHJvZ3Jlc3NdJyk7XG4gICAgdmFyIGJ1ZmZlcmVkQmFyID0gcGxheWVyLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXBsYXllci1idWZmZXJlZF0nKTtcbiAgICB2YXIgaGFuZGxlID0gcGxheWVyLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXBsYXllci10aW1lbGluZS1oYW5kbGVdJyk7XG4gICAgdmFyIHRpbWVEdXJhdGlvbkVscyA9IHBsYXllci5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1wbGF5ZXItdGltZS1kdXJhdGlvbl0nKTtcbiAgICB2YXIgdGltZVByb2dyZXNzRWxzID0gcGxheWVyLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLXBsYXllci10aW1lLXByb2dyZXNzXScpO1xuXG4gICAgLy8gRmxhZ3NcbiAgICB2YXIgdXBkYXRlU2l6ZSA9IHBsYXllci5nZXRBdHRyaWJ1dGUoJ2RhdGEtcGxheWVyLXVwZGF0ZS1zaXplJyk7IC8vIFwidHJ1ZVwiIHwgXCJjb3ZlclwiIHwgbnVsbFxuICAgIHZhciBsYXp5TW9kZSA9IHBsYXllci5nZXRBdHRyaWJ1dGUoJ2RhdGEtcGxheWVyLWxhenknKTsgLy8gXCJ0cnVlXCIgfCBcIm1ldGFcIiB8IG51bGxcbiAgICB2YXIgaXNMYXp5VHJ1ZSA9IGxhenlNb2RlID09PSAndHJ1ZSc7XG4gICAgdmFyIGlzTGF6eU1ldGEgPSBsYXp5TW9kZSA9PT0gJ21ldGEnO1xuICAgIHZhciBhdXRvcGxheSA9IHBsYXllci5nZXRBdHRyaWJ1dGUoJ2RhdGEtcGxheWVyLWF1dG9wbGF5JykgPT09ICd0cnVlJztcbiAgICB2YXIgaW5pdGlhbE11dGVkID0gcGxheWVyLmdldEF0dHJpYnV0ZSgnZGF0YS1wbGF5ZXItbXV0ZWQnKSA9PT0gJ3RydWUnO1xuXG4gICAgLy8gVXNlZCB0byBzdXBwcmVzcyAncmVhZHknIGZsaWNrZXIgd2hlbiB1c2VyIGp1c3QgcHJlc3NlZCBwbGF5IGluIGxhenkgbW9kZXNcbiAgICB2YXIgcGVuZGluZ1BsYXkgPSBmYWxzZTtcblxuICAgIHZhciB3YW50c1NvdW5kID0gc291bmRJbnRlbnQgfHwgcGxheWVyLmdldEF0dHJpYnV0ZSgnZGF0YS1wbGF5ZXItYXV0b3BsYXktc291bmQnKSA9PT0gJ3RydWUnO1xuXG4gICAgLy8gQWx3YXlzIHN0YXJ0IG11dGVkIOKAlCBtdXRlZCBhdXRvcGxheSBpcyB1bmNvbmRpdGlvbmFsbHkgYWxsb3dlZCBldmVyeXdoZXJlLlxuICAgIGlmIChhdXRvcGxheSkgeyBzZXRNdXRlZFN0YXRlKHRydWUpOyB2aWRlby5sb29wID0gdHJ1ZTsgfSBlbHNlIHsgc2V0TXV0ZWRTdGF0ZShpbml0aWFsTXV0ZWQpOyB9XG5cbiAgICAvLyBCZXN0LWVmZm9ydCByZWFsIHVubXV0ZSwgZ2F0ZWQgb24gcGxheWJhY2sgYWN0dWFsbHkgc3RhcnRpbmcuXG4gICAgaWYgKGF1dG9wbGF5ICYmIHdhbnRzU291bmQpIHtcbiAgICAgIGV2ZW50cy5vbih2aWRlbywgJ3BsYXlpbmcnLCBmdW5jdGlvbiB0cnlVbm11dGUoKSB7XG4gICAgICAgIHZpZGVvLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BsYXlpbmcnLCB0cnlVbm11dGUpO1xuICAgICAgICBzZXRNdXRlZFN0YXRlKGZhbHNlKTtcbiAgICAgIH0sIHsgb25jZTogdHJ1ZSB9KTtcbiAgICB9XG5cbiAgICB2aWRlby5zZXRBdHRyaWJ1dGUoJ211dGVkJywgJycpO1xuICAgIHZpZGVvLnNldEF0dHJpYnV0ZSgncGxheXNpbmxpbmUnLCAnJyk7XG4gICAgdmlkZW8uc2V0QXR0cmlidXRlKCd3ZWJraXQtcGxheXNpbmxpbmUnLCAnJyk7XG4gICAgdmlkZW8ucGxheXNJbmxpbmUgPSB0cnVlO1xuICAgIGlmICh0eXBlb2YgdmlkZW8uZGlzYWJsZVJlbW90ZVBsYXliYWNrICE9PSAndW5kZWZpbmVkJykgdmlkZW8uZGlzYWJsZVJlbW90ZVBsYXliYWNrID0gdHJ1ZTtcbiAgICBpZiAoYXV0b3BsYXkpIHZpZGVvLmF1dG9wbGF5ID0gZmFsc2U7XG5cbiAgICAvLyBNaW5pbWFsIHJhdGlvIGZldGNoIHdoZW4gcmVxdWVzdGVkIChhbmQgbm90IGFscmVhZHkgaGFuZGxlZCBieSBsYXp5IG1ldGEpXG4gICAgaWYgKHVwZGF0ZVNpemUgPT09ICd0cnVlJyAmJiAhaXNMYXp5TWV0YSkge1xuICAgICAgaWYgKGlzTGF6eVRydWUpIHtcbiAgICAgICAgLy8gRG8gbm90aGluZzogbm8gZmV0Y2gsIG5vIDx2aWRlbz4gdG91Y2ggd2hlbiBsYXp5PXRydWVcbiAgICAgIH0gZWxzZSB7XG4gICAgICAgIHZhciBwcmV2ID0gdmlkZW8ucHJlbG9hZDtcbiAgICAgICAgdmlkZW8ucHJlbG9hZCA9ICdtZXRhZGF0YSc7XG4gICAgICAgIHZhciBvbk1ldGEyID0gZnVuY3Rpb24gKCkge1xuICAgICAgICAgIHNldEJlZm9yZVJhdGlvKHBsYXllciwgdXBkYXRlU2l6ZSwgdmlkZW8udmlkZW9XaWR0aCwgdmlkZW8udmlkZW9IZWlnaHQpO1xuICAgICAgICAgIHZpZGVvLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2xvYWRlZG1ldGFkYXRhJywgb25NZXRhMik7XG4gICAgICAgICAgdmlkZW8ucHJlbG9hZCA9IHByZXYgfHwgJyc7XG4gICAgICAgIH07XG4gICAgICAgIGV2ZW50cy5vbih2aWRlbywgJ2xvYWRlZG1ldGFkYXRhJywgb25NZXRhMiwgeyBvbmNlOiB0cnVlIH0pO1xuICAgICAgICB2aWRlby5zcmMgPSBzcmM7XG4gICAgICB9XG4gICAgfVxuXG4gICAgLy8gIExhenkgbWV0YSBmZXRjaCAoZHVyYXRpb24gKyBhc3BlY3QpIHdpdGhvdXQgYXR0YWNoaW5nIHBsYXliYWNrXG4gICAgZnVuY3Rpb24gZmV0Y2hNZXRhT25jZSgpIHtcbiAgICAgIGdldFNvdXJjZU1ldGEoc3JjKS50aGVuKGZ1bmN0aW9uIChtZXRhKSB7XG4gICAgICAgIGlmIChtZXRhLndpZHRoICYmIG1ldGEuaGVpZ2h0KSBzZXRCZWZvcmVSYXRpbyhwbGF5ZXIsIHVwZGF0ZVNpemUsIG1ldGEud2lkdGgsIG1ldGEuaGVpZ2h0KTtcbiAgICAgICAgaWYgKHRpbWVEdXJhdGlvbkVscy5sZW5ndGggJiYgaXNGaW5pdGUobWV0YS5kdXJhdGlvbikgJiYgbWV0YS5kdXJhdGlvbiA+IDApIHtcbiAgICAgICAgICBzZXRUZXh0KHRpbWVEdXJhdGlvbkVscywgZm9ybWF0VGltZShtZXRhLmR1cmF0aW9uKSk7XG4gICAgICAgIH1cbiAgICAgICAgcmVhZHlJZklkbGUocGxheWVyLCBwZW5kaW5nUGxheSk7XG4gICAgICB9KTtcbiAgICB9XG5cbiAgICAvLyBBdHRhY2ggbWVkaWEgb25seSBvbmNlIChmb3IgYWN0dWFsIHBsYXliYWNrKVxuICAgIHZhciBpc0F0dGFjaGVkID0gZmFsc2U7XG4gICAgdmFyIHVzZXJJbnRlcmFjdGVkID0gZmFsc2U7XG4gICAgdmFyIGxhc3RQYXVzZUJ5ID0gJyc7XG4gICAgZnVuY3Rpb24gYXR0YWNoTWVkaWFPbmNlKCkge1xuICAgICAgaWYgKGlzQXR0YWNoZWQpIHJldHVybjtcbiAgICAgIGlzQXR0YWNoZWQgPSB0cnVlO1xuXG4gICAgICB2aWRlby5zcmMgPSBzcmM7XG4gICAgICBldmVudHMub24odmlkZW8sICdsb2FkZWRtZXRhZGF0YScsIGZ1bmN0aW9uICgpIHtcbiAgICAgICAgcmVhZHlJZklkbGUocGxheWVyLCBwZW5kaW5nUGxheSk7XG4gICAgICAgIGlmICh1cGRhdGVTaXplID09PSAndHJ1ZScpIHNldEJlZm9yZVJhdGlvKHBsYXllciwgdXBkYXRlU2l6ZSwgdmlkZW8udmlkZW9XaWR0aCwgdmlkZW8udmlkZW9IZWlnaHQpO1xuICAgICAgICBpZiAodGltZUR1cmF0aW9uRWxzLmxlbmd0aCkgc2V0VGV4dCh0aW1lRHVyYXRpb25FbHMsIGZvcm1hdFRpbWUodmlkZW8uZHVyYXRpb24pKTtcbiAgICAgIH0sIHsgb25jZTogdHJ1ZSB9KTtcbiAgICB9XG5cbiAgICAvLyBJbml0aWFsaXplIGJhc2VkIG9uIGxhenkgbW9kZVxuICAgIGlmIChpc0xhenlNZXRhKSB7XG4gICAgICBmZXRjaE1ldGFPbmNlKCk7XG4gICAgICB2aWRlby5wcmVsb2FkID0gJ25vbmUnO1xuICAgIH0gZWxzZSBpZiAoaXNMYXp5VHJ1ZSkge1xuICAgICAgdmlkZW8ucHJlbG9hZCA9ICdub25lJztcbiAgICB9IGVsc2Uge1xuICAgICAgYXR0YWNoTWVkaWFPbmNlKCk7XG4gICAgfVxuXG4gICAgLy8gVG9nZ2xlIHBsYXkvcGF1c2VcbiAgICBmdW5jdGlvbiB0b2dnbGVQbGF5KCkge1xuICAgICAgdXNlckludGVyYWN0ZWQgPSB0cnVlO1xuICAgICAgaWYgKHZpZGVvLnBhdXNlZCB8fCB2aWRlby5lbmRlZCkge1xuICAgICAgICBpZiAoKGlzTGF6eVRydWUgfHwgaXNMYXp5TWV0YSkgJiYgIWlzQXR0YWNoZWQpIGF0dGFjaE1lZGlhT25jZSgpO1xuICAgICAgICBwZW5kaW5nUGxheSA9IHRydWU7XG4gICAgICAgIGxhc3RQYXVzZUJ5ID0gJyc7XG4gICAgICAgIHNldFN0YXR1cygnbG9hZGluZycpO1xuICAgICAgICBzYWZlUGxheSh2aWRlbyk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICBsYXN0UGF1c2VCeSA9ICdtYW51YWwnO1xuICAgICAgICB2aWRlby5wYXVzZSgpO1xuICAgICAgfVxuICAgIH1cblxuICAgIC8vIFRvZ2dsZSBtdXRlXG4gICAgZnVuY3Rpb24gdG9nZ2xlTXV0ZSgpIHtcbiAgICAgIHZpZGVvLm11dGVkID0gIXZpZGVvLm11dGVkO1xuICAgICAgcGxheWVyLnNldEF0dHJpYnV0ZSgnZGF0YS1wbGF5ZXItbXV0ZWQnLCB2aWRlby5tdXRlZCA/ICd0cnVlJyA6ICdmYWxzZScpO1xuICAgIH1cblxuICAgIC8vIEZ1bGxzY3JlZW4gaGVscGVyc1xuICAgIGZ1bmN0aW9uIGlzRnNBY3RpdmUoKSB7IHJldHVybiAhIShkb2N1bWVudC5mdWxsc2NyZWVuRWxlbWVudCB8fCBkb2N1bWVudC53ZWJraXRGdWxsc2NyZWVuRWxlbWVudCk7IH1cbiAgICBmdW5jdGlvbiBlbnRlckZ1bGxzY3JlZW4oKSB7XG4gICAgICBpZiAocGxheWVyLnJlcXVlc3RGdWxsc2NyZWVuKSByZXR1cm4gcGxheWVyLnJlcXVlc3RGdWxsc2NyZWVuKCk7XG4gICAgICBpZiAodmlkZW8ucmVxdWVzdEZ1bGxzY3JlZW4pIHJldHVybiB2aWRlby5yZXF1ZXN0RnVsbHNjcmVlbigpO1xuICAgICAgaWYgKHZpZGVvLndlYmtpdFN1cHBvcnRzRnVsbHNjcmVlbiAmJiB0eXBlb2YgdmlkZW8ud2Via2l0RW50ZXJGdWxsc2NyZWVuID09PSAnZnVuY3Rpb24nKSByZXR1cm4gdmlkZW8ud2Via2l0RW50ZXJGdWxsc2NyZWVuKCk7XG4gICAgfVxuICAgIGZ1bmN0aW9uIGV4aXRGdWxsc2NyZWVuKCkge1xuICAgICAgaWYgKGRvY3VtZW50LmV4aXRGdWxsc2NyZWVuKSByZXR1cm4gZG9jdW1lbnQuZXhpdEZ1bGxzY3JlZW4oKTtcbiAgICAgIGlmIChkb2N1bWVudC53ZWJraXRFeGl0RnVsbHNjcmVlbikgcmV0dXJuIGRvY3VtZW50LndlYmtpdEV4aXRGdWxsc2NyZWVuKCk7XG4gICAgICBpZiAodmlkZW8ud2Via2l0RGlzcGxheWluZ0Z1bGxzY3JlZW4gJiYgdHlwZW9mIHZpZGVvLndlYmtpdEV4aXRGdWxsc2NyZWVuID09PSAnZnVuY3Rpb24nKSByZXR1cm4gdmlkZW8ud2Via2l0RXhpdEZ1bGxzY3JlZW4oKTtcbiAgICB9XG4gICAgZnVuY3Rpb24gdG9nZ2xlRnVsbHNjcmVlbigpIHsgaWYgKGlzRnNBY3RpdmUoKSB8fCB2aWRlby53ZWJraXREaXNwbGF5aW5nRnVsbHNjcmVlbikgZXhpdEZ1bGxzY3JlZW4oKTsgZWxzZSBlbnRlckZ1bGxzY3JlZW4oKTsgfVxuICAgIGV2ZW50cy5vbihkb2N1bWVudCwgJ2Z1bGxzY3JlZW5jaGFuZ2UnLCBmdW5jdGlvbiAoKSB7IHNldEZzQXR0cihpc0ZzQWN0aXZlKCkpOyB9KTtcbiAgICBldmVudHMub24oZG9jdW1lbnQsICd3ZWJraXRmdWxsc2NyZWVuY2hhbmdlJywgZnVuY3Rpb24gKCkgeyBzZXRGc0F0dHIoaXNGc0FjdGl2ZSgpKTsgfSk7XG4gICAgZXZlbnRzLm9uKHZpZGVvLCAnd2Via2l0YmVnaW5mdWxsc2NyZWVuJywgZnVuY3Rpb24gKCkgeyBzZXRGc0F0dHIodHJ1ZSk7IH0pO1xuICAgIGV2ZW50cy5vbih2aWRlbywgJ3dlYmtpdGVuZGZ1bGxzY3JlZW4nLCBmdW5jdGlvbiAoKSB7IHNldEZzQXR0cihmYWxzZSk7IH0pO1xuXG4gICAgLy8gQ29udHJvbHMgKGRlbGVnYXRlZClcbiAgICBldmVudHMub24ocGxheWVyLCAnY2xpY2snLCBmdW5jdGlvbiAoZSkge1xuICAgICAgdmFyIGJ0biA9IGUudGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLXBsYXllci1jb250cm9sXScpO1xuICAgICAgaWYgKCFidG4gfHwgIXBsYXllci5jb250YWlucyhidG4pKSByZXR1cm47XG4gICAgICB2YXIgdHlwZSA9IGJ0bi5nZXRBdHRyaWJ1dGUoJ2RhdGEtcGxheWVyLWNvbnRyb2wnKTtcbiAgICAgIGlmICh0eXBlID09PSAncGxheScgfHwgdHlwZSA9PT0gJ3BhdXNlJyB8fCB0eXBlID09PSAncGxheXBhdXNlJykgdG9nZ2xlUGxheSgpO1xuICAgICAgZWxzZSBpZiAodHlwZSA9PT0gJ211dGUnKSB0b2dnbGVNdXRlKCk7XG4gICAgICBlbHNlIGlmICh0eXBlID09PSAnZnVsbHNjcmVlbicpIHRvZ2dsZUZ1bGxzY3JlZW4oKTtcbiAgICB9KTtcblxuICAgIC8vIFRpbWUgdGV4dCAobm90IGluIHJBRilcbiAgICBmdW5jdGlvbiB1cGRhdGVUaW1lVGV4dHMoKSB7XG4gICAgICBpZiAodGltZUR1cmF0aW9uRWxzLmxlbmd0aCkgc2V0VGV4dCh0aW1lRHVyYXRpb25FbHMsIGZvcm1hdFRpbWUodmlkZW8uZHVyYXRpb24pKTtcbiAgICAgIGlmICh0aW1lUHJvZ3Jlc3NFbHMubGVuZ3RoKSBzZXRUZXh0KHRpbWVQcm9ncmVzc0VscywgZm9ybWF0VGltZSh2aWRlby5jdXJyZW50VGltZSkpO1xuICAgIH1cbiAgICBldmVudHMub24odmlkZW8sICd0aW1ldXBkYXRlJywgdXBkYXRlVGltZVRleHRzKTtcbiAgICBldmVudHMub24odmlkZW8sICdsb2FkZWRtZXRhZGF0YScsIGZ1bmN0aW9uICgpIHsgdXBkYXRlVGltZVRleHRzKCk7IG1heWJlU2V0UmF0aW9Gcm9tVmlkZW8ocGxheWVyLCB1cGRhdGVTaXplLCB2aWRlbyk7IH0pO1xuICAgIGV2ZW50cy5vbih2aWRlbywgJ2xvYWRlZGRhdGEnLCBmdW5jdGlvbiAoKSB7IG1heWJlU2V0UmF0aW9Gcm9tVmlkZW8ocGxheWVyLCB1cGRhdGVTaXplLCB2aWRlbyk7IH0pO1xuICAgIGV2ZW50cy5vbih2aWRlbywgJ3BsYXlpbmcnLCBmdW5jdGlvbiAoKSB7IG1heWJlU2V0UmF0aW9Gcm9tVmlkZW8ocGxheWVyLCB1cGRhdGVTaXplLCB2aWRlbyk7IH0pO1xuICAgIGV2ZW50cy5vbih2aWRlbywgJ2R1cmF0aW9uY2hhbmdlJywgdXBkYXRlVGltZVRleHRzKTtcblxuICAgIC8vIHJBRiB2aXN1YWxzIChwcm9ncmVzcyArIGhhbmRsZSBvbmx5KVxuXG4gICAgdmFyIHJhZklkO1xuXG4gICAgZnVuY3Rpb24gc2V0UGxheWhlYWRVSShwY3QpIHtcbiAgICAgIGlmIChwcm9ncmVzc0JhcikgcHJvZ3Jlc3NCYXIuc3R5bGUudHJhbnNmb3JtID0gJ3RyYW5zbGF0ZVgoJyArICgtMTAwICsgcGN0KSArICclKSc7XG4gICAgICBpZiAoaGFuZGxlKSBoYW5kbGUuc3R5bGUubGVmdCA9IHBjdCArICclJztcbiAgICAgIHRpbWVQcm9ncmVzc0Vscy5mb3JFYWNoKGZ1bmN0aW9uIChlbCkgeyBlbC5zdHlsZS5sZWZ0ID0gcGN0ICsgJyUnOyB9KTtcbiAgICB9XG5cbiAgICBmdW5jdGlvbiB1cGRhdGVQcm9ncmVzc1Zpc3VhbHMoKSB7XG4gICAgICBpZiAoIXZpZGVvLmR1cmF0aW9uKSByZXR1cm47XG4gICAgICB2YXIgcGxheWVkUGN0ID0gKHZpZGVvLmN1cnJlbnRUaW1lIC8gdmlkZW8uZHVyYXRpb24pICogMTAwO1xuICAgICAgc2V0UGxheWhlYWRVSShwbGF5ZWRQY3QpO1xuICAgIH1cbiAgICBmdW5jdGlvbiBsb29wKCkge1xuICAgICAgdXBkYXRlUHJvZ3Jlc3NWaXN1YWxzKCk7XG4gICAgICBpZiAoIXZpZGVvLnBhdXNlZCAmJiAhdmlkZW8uZW5kZWQpIHJhZklkID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKGxvb3ApO1xuICAgIH1cblxuICAgIC8vIEJ1ZmZlcmVkIGJhciAobm90IGluIHJBRilcbiAgICBmdW5jdGlvbiB1cGRhdGVCdWZmZXJlZEJhcigpIHtcbiAgICAgIGlmICghYnVmZmVyZWRCYXIgfHwgIXZpZGVvLmR1cmF0aW9uIHx8ICF2aWRlby5idWZmZXJlZC5sZW5ndGgpIHJldHVybjtcbiAgICAgIHZhciBlbmQgPSB2aWRlby5idWZmZXJlZC5lbmQodmlkZW8uYnVmZmVyZWQubGVuZ3RoIC0gMSk7XG4gICAgICB2YXIgYnVmZlBjdCA9IChlbmQgLyB2aWRlby5kdXJhdGlvbikgKiAxMDA7XG4gICAgICBidWZmZXJlZEJhci5zdHlsZS50cmFuc2Zvcm0gPSAndHJhbnNsYXRlWCgnICsgKC0xMDAgKyBidWZmUGN0KSArICclKSc7XG4gICAgfVxuICAgIGV2ZW50cy5vbih2aWRlbywgJ3Byb2dyZXNzJywgdXBkYXRlQnVmZmVyZWRCYXIpO1xuICAgIGV2ZW50cy5vbih2aWRlbywgJ2xvYWRlZG1ldGFkYXRhJywgdXBkYXRlQnVmZmVyZWRCYXIpO1xuICAgIGV2ZW50cy5vbih2aWRlbywgJ2R1cmF0aW9uY2hhbmdlJywgdXBkYXRlQnVmZmVyZWRCYXIpO1xuXG4gICAgLy8gTWVkaWEgZXZlbnQgd2lyaW5nXG4gICAgZXZlbnRzLm9uKHZpZGVvLCAncGxheScsIGZ1bmN0aW9uICgpIHsgc2V0QWN0aXZhdGVkKHRydWUpOyBjYW5jZWxBbmltYXRpb25GcmFtZShyYWZJZCk7IGxvb3AoKTsgc2V0U3RhdHVzKCdwbGF5aW5nJyk7IH0pO1xuICAgIGV2ZW50cy5vbih2aWRlbywgJ3BsYXlpbmcnLCBmdW5jdGlvbiAoKSB7IHBlbmRpbmdQbGF5ID0gZmFsc2U7IHNldFN0YXR1cygncGxheWluZycpOyB9KTtcbiAgICBldmVudHMub24odmlkZW8sICdwYXVzZScsIGZ1bmN0aW9uICgpIHsgcGVuZGluZ1BsYXkgPSBmYWxzZTsgY2FuY2VsQW5pbWF0aW9uRnJhbWUocmFmSWQpOyB1cGRhdGVQcm9ncmVzc1Zpc3VhbHMoKTsgc2V0U3RhdHVzKCdwYXVzZWQnKTsgfSk7XG4gICAgZXZlbnRzLm9uKHZpZGVvLCAnd2FpdGluZycsIGZ1bmN0aW9uICgpIHsgc2V0U3RhdHVzKCdsb2FkaW5nJyk7IH0pO1xuICAgIGV2ZW50cy5vbih2aWRlbywgJ2NhbnBsYXknLCBmdW5jdGlvbiAoKSB7IHJlYWR5SWZJZGxlKHBsYXllciwgcGVuZGluZ1BsYXkpOyB9KTtcbiAgICBldmVudHMub24odmlkZW8sICdlbmRlZCcsIGZ1bmN0aW9uICgpIHsgcGVuZGluZ1BsYXkgPSBmYWxzZTsgY2FuY2VsQW5pbWF0aW9uRnJhbWUocmFmSWQpOyB1cGRhdGVQcm9ncmVzc1Zpc3VhbHMoKTsgc2V0U3RhdHVzKCdwYXVzZWQnKTsgc2V0QWN0aXZhdGVkKGZhbHNlKTsgfSk7XG5cbiAgICAvLyBTY3J1YmJpbmcgKHBvaW50ZXIgZXZlbnRzKVxuICAgIGlmICh0aW1lbGluZSkge1xuICAgICAgdmFyIGRyYWdnaW5nID0gZmFsc2UsIHdhc1BsYXlpbmcgPSBmYWxzZSwgdGFyZ2V0VGltZSA9IDAsIGxhc3RTZWVrVHMgPSAwLCBzZWVrVGhyb3R0bGUgPSAxODAsIHJlY3QgPSBudWxsO1xuICAgICAgZXZlbnRzLm9uKHdpbmRvdywgJ3Jlc2l6ZScsIGZ1bmN0aW9uICgpIHsgaWYgKCFkcmFnZ2luZykgcmVjdCA9IG51bGw7IH0pO1xuICAgICAgZnVuY3Rpb24gZ2V0RnJhY3Rpb25Gcm9tWCh4KSB7XG4gICAgICAgIGlmICghcmVjdCkgcmVjdCA9IHRpbWVsaW5lLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgICB2YXIgZiA9ICh4IC0gcmVjdC5sZWZ0KSAvIHJlY3Qud2lkdGg7IGlmIChmIDwgMCkgZiA9IDA7IGlmIChmID4gMSkgZiA9IDE7IHJldHVybiBmO1xuICAgICAgfVxuICAgICAgZnVuY3Rpb24gcHJldmlld0F0RnJhY3Rpb24oZikge1xuICAgICAgICBpZiAoIXZpZGVvLmR1cmF0aW9uKSByZXR1cm47XG4gICAgICAgIHZhciBwY3QgPSBmICogMTAwO1xuICAgICAgICBzZXRQbGF5aGVhZFVJKHBjdCk7XG4gICAgICAgIGlmICh0aW1lUHJvZ3Jlc3NFbHMubGVuZ3RoKSBzZXRUZXh0KHRpbWVQcm9ncmVzc0VscywgZm9ybWF0VGltZShmICogdmlkZW8uZHVyYXRpb24pKTtcbiAgICAgIH1cbiAgICAgIGZ1bmN0aW9uIG1heWJlU2Vlayhub3cpIHtcbiAgICAgICAgaWYgKCF2aWRlby5kdXJhdGlvbikgcmV0dXJuO1xuICAgICAgICBpZiAoKG5vdyAtIGxhc3RTZWVrVHMpIDwgc2Vla1Rocm90dGxlKSByZXR1cm47XG4gICAgICAgIGxhc3RTZWVrVHMgPSBub3c7IHZpZGVvLmN1cnJlbnRUaW1lID0gdGFyZ2V0VGltZTtcbiAgICAgIH1cbiAgICAgIGZ1bmN0aW9uIG9uUG9pbnRlckRvd24oZSkge1xuICAgICAgICBpZiAoIXZpZGVvLmR1cmF0aW9uKSByZXR1cm47XG4gICAgICAgIGRyYWdnaW5nID0gdHJ1ZTsgd2FzUGxheWluZyA9ICF2aWRlby5wYXVzZWQgJiYgIXZpZGVvLmVuZGVkOyBpZiAod2FzUGxheWluZykgdmlkZW8ucGF1c2UoKTtcbiAgICAgICAgcGxheWVyLnNldEF0dHJpYnV0ZSgnZGF0YS10aW1lbGluZS1kcmFnJywgJ3RydWUnKTsgcmVjdCA9IHRpbWVsaW5lLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgICB2YXIgZiA9IGdldEZyYWN0aW9uRnJvbVgoZS5jbGllbnRYKTsgdGFyZ2V0VGltZSA9IGYgKiB2aWRlby5kdXJhdGlvbjsgcHJldmlld0F0RnJhY3Rpb24oZik7IG1heWJlU2VlayhwZXJmb3JtYW5jZS5ub3coKSk7XG4gICAgICAgIHRpbWVsaW5lLnNldFBvaW50ZXJDYXB0dXJlICYmIHRpbWVsaW5lLnNldFBvaW50ZXJDYXB0dXJlKGUucG9pbnRlcklkKTtcbiAgICAgICAgZXZlbnRzLm9uKHdpbmRvdywgJ3BvaW50ZXJtb3ZlJywgb25Qb2ludGVyTW92ZSwgeyBwYXNzaXZlOiBmYWxzZSB9KTtcbiAgICAgICAgZXZlbnRzLm9uKHdpbmRvdywgJ3BvaW50ZXJ1cCcsIG9uUG9pbnRlclVwLCB7IHBhc3NpdmU6IHRydWUgfSk7XG4gICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICAgIH1cbiAgICAgIGZ1bmN0aW9uIG9uUG9pbnRlck1vdmUoZSkge1xuICAgICAgICBpZiAoIWRyYWdnaW5nKSByZXR1cm47XG4gICAgICAgIHZhciBmID0gZ2V0RnJhY3Rpb25Gcm9tWChlLmNsaWVudFgpOyB0YXJnZXRUaW1lID0gZiAqIHZpZGVvLmR1cmF0aW9uOyBwcmV2aWV3QXRGcmFjdGlvbihmKTsgbWF5YmVTZWVrKHBlcmZvcm1hbmNlLm5vdygpKTsgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgfVxuICAgICAgZnVuY3Rpb24gb25Qb2ludGVyVXAoKSB7XG4gICAgICAgIGlmICghZHJhZ2dpbmcpIHJldHVybjtcbiAgICAgICAgZHJhZ2dpbmcgPSBmYWxzZTsgcGxheWVyLnNldEF0dHJpYnV0ZSgnZGF0YS10aW1lbGluZS1kcmFnJywgJ2ZhbHNlJyk7IHJlY3QgPSBudWxsOyB2aWRlby5jdXJyZW50VGltZSA9IHRhcmdldFRpbWU7XG4gICAgICAgIGlmICh3YXNQbGF5aW5nKSBzYWZlUGxheSh2aWRlbyk7IGVsc2UgeyB1cGRhdGVQcm9ncmVzc1Zpc3VhbHMoKTsgdXBkYXRlVGltZVRleHRzKCk7IH1cbiAgICAgICAgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgb25Qb2ludGVyTW92ZSk7XG4gICAgICAgIHdpbmRvdy5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBvblBvaW50ZXJVcCk7XG4gICAgICB9XG4gICAgICBldmVudHMub24odGltZWxpbmUsICdwb2ludGVyZG93bicsIG9uUG9pbnRlckRvd24sIHsgcGFzc2l2ZTogZmFsc2UgfSk7XG4gICAgICBpZiAoaGFuZGxlKSBldmVudHMub24oaGFuZGxlLCAncG9pbnRlcmRvd24nLCBvblBvaW50ZXJEb3duLCB7IHBhc3NpdmU6IGZhbHNlIH0pO1xuICAgIH1cblxuICAgIC8vIEhvdmVyL2lkbGUgZGV0ZWN0aW9uIChwb2ludGVyLWJhc2VkKVxuICAgIHZhciBob3ZlclRpbWVyO1xuICAgIHZhciBob3ZlckhpZGVEZWxheSA9IDMwMDA7XG4gICAgZnVuY3Rpb24gc2V0SG92ZXIoc3RhdGUpIHtcbiAgICAgIGlmIChwbGF5ZXIuZ2V0QXR0cmlidXRlKCdkYXRhLXBsYXllci1ob3ZlcicpICE9PSBzdGF0ZSkge1xuICAgICAgICBwbGF5ZXIuc2V0QXR0cmlidXRlKCdkYXRhLXBsYXllci1ob3ZlcicsIHN0YXRlKTtcbiAgICAgIH1cbiAgICB9XG4gICAgZnVuY3Rpb24gc2NoZWR1bGVIaWRlKCkgeyBjbGVhclRpbWVvdXQoaG92ZXJUaW1lcik7IGhvdmVyVGltZXIgPSBzZXRUaW1lb3V0KGZ1bmN0aW9uICgpIHsgc2V0SG92ZXIoJ2lkbGUnKTsgfSwgaG92ZXJIaWRlRGVsYXkpOyB9XG4gICAgZnVuY3Rpb24gd2FrZUNvbnRyb2xzKCkgeyBzZXRIb3ZlcignYWN0aXZlJyk7IHNjaGVkdWxlSGlkZSgpOyB9XG4gICAgZXZlbnRzLm9uKHBsYXllciwgJ3BvaW50ZXJkb3duJywgd2FrZUNvbnRyb2xzKTtcbiAgICBldmVudHMub24oZG9jdW1lbnQsICdmdWxsc2NyZWVuY2hhbmdlJywgd2FrZUNvbnRyb2xzKTtcbiAgICBldmVudHMub24oZG9jdW1lbnQsICd3ZWJraXRmdWxsc2NyZWVuY2hhbmdlJywgd2FrZUNvbnRyb2xzKTtcbiAgICB2YXIgdHJhY2tpbmdNb3ZlID0gZmFsc2U7XG4gICAgZnVuY3Rpb24gb25Qb2ludGVyTW92ZUdsb2JhbChlKSB7XG4gICAgICB2YXIgciA9IHBsYXllci5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKTtcbiAgICAgIGlmIChlLmNsaWVudFggPj0gci5sZWZ0ICYmIGUuY2xpZW50WCA8PSByLnJpZ2h0ICYmIGUuY2xpZW50WSA+PSByLnRvcCAmJiBlLmNsaWVudFkgPD0gci5ib3R0b20pIHdha2VDb250cm9scygpO1xuICAgIH1cbiAgICBldmVudHMub24ocGxheWVyLCAncG9pbnRlcmVudGVyJywgZnVuY3Rpb24gKCkge1xuICAgICAgd2FrZUNvbnRyb2xzKCk7XG4gICAgICBpZiAoIXRyYWNraW5nTW92ZSkgeyB0cmFja2luZ01vdmUgPSB0cnVlOyBldmVudHMub24od2luZG93LCAncG9pbnRlcm1vdmUnLCBvblBvaW50ZXJNb3ZlR2xvYmFsLCB7IHBhc3NpdmU6IHRydWUgfSk7IH1cbiAgICB9KTtcbiAgICBldmVudHMub24ocGxheWVyLCAncG9pbnRlcmxlYXZlJywgZnVuY3Rpb24gKCkge1xuICAgICAgc2V0SG92ZXIoJ2lkbGUnKTsgY2xlYXJUaW1lb3V0KGhvdmVyVGltZXIpO1xuICAgICAgaWYgKHRyYWNraW5nTW92ZSkgeyB0cmFja2luZ01vdmUgPSBmYWxzZTsgd2luZG93LnJlbW92ZUV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJtb3ZlJywgb25Qb2ludGVyTW92ZUdsb2JhbCk7IH1cbiAgICB9KTtcblxuICAgIC8vIEluLXZpZXcgYXV0byBwbGF5L3BhdXNlIChvbmx5IHdoZW4gYXV0b3BsYXkgaXMgdHJ1ZSlcbiAgICBpZiAoYXV0b3BsYXkpIHtcbiAgICAgIHZhciBpbyA9IG5ldyBJbnRlcnNlY3Rpb25PYnNlcnZlcihmdW5jdGlvbiAoZW50cmllcykge1xuICAgICAgICBlbnRyaWVzLmZvckVhY2goZnVuY3Rpb24gKGVudHJ5KSB7XG4gICAgICAgICAgdmFyIGluVmlldyA9IGVudHJ5LmlzSW50ZXJzZWN0aW5nICYmIGVudHJ5LmludGVyc2VjdGlvblJhdGlvID4gMDtcblxuICAgICAgICAgIGlmIChpblZpZXcpIHtcbiAgICAgICAgICAgIGlmICgoaXNMYXp5VHJ1ZSB8fCBpc0xhenlNZXRhKSAmJiAhaXNBdHRhY2hlZCkgYXR0YWNoTWVkaWFPbmNlKCk7XG5cbiAgICAgICAgICAgIGlmICh2aWRlby5wYXVzZWQpIHtcbiAgICAgICAgICAgICAgbGFzdFBhdXNlQnkgPSAnJztcbiAgICAgICAgICAgICAgcGVuZGluZ1BsYXkgPSB0cnVlO1xuICAgICAgICAgICAgICBzZXRTdGF0dXMoJ2xvYWRpbmcnKTtcbiAgICAgICAgICAgICAgc2FmZVBsYXkodmlkZW8pO1xuICAgICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgICAgc2V0U3RhdHVzKCdwbGF5aW5nJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfSBlbHNlIHtcbiAgICAgICAgICAgIGlmICghdmlkZW8ucGF1c2VkICYmICF2aWRlby5lbmRlZCkge1xuICAgICAgICAgICAgICBsYXN0UGF1c2VCeSA9ICdpbyc7XG4gICAgICAgICAgICAgIHZpZGVvLnBhdXNlKCk7XG4gICAgICAgICAgICAgIHNldFN0YXR1cygncGF1c2VkJyk7XG4gICAgICAgICAgICB9XG4gICAgICAgICAgfVxuICAgICAgICB9KTtcbiAgICAgIH0sIHsgdGhyZXNob2xkOiAwLjEgfSk7XG5cbiAgICAgIGlvLm9ic2VydmUocGxheWVyKTtcbiAgICB9XG4gIH0pO1xuXG4gIC8vIEhlbHBlcjogdGltZS90ZXh0L21ldGEvcmF0aW8gdXRpbGl0aWVzXG4gIGZ1bmN0aW9uIHBhZDIobikgeyByZXR1cm4gKG4gPCAxMCA/ICcwJyA6ICcnKSArIG47IH1cbiAgZnVuY3Rpb24gZm9ybWF0VGltZShzZWMpIHtcbiAgICBpZiAoIWlzRmluaXRlKHNlYykgfHwgc2VjIDwgMCkgcmV0dXJuICcwMDowMCc7XG4gICAgdmFyIHMgPSBNYXRoLmZsb29yKHNlYyksIGggPSBNYXRoLmZsb29yKHMgLyAzNjAwKSwgbSA9IE1hdGguZmxvb3IoKHMgJSAzNjAwKSAvIDYwKSwgciA9IHMgJSA2MDtcbiAgICByZXR1cm4gaCA+IDAgPyAoaCArICc6JyArIHBhZDIobSkgKyAnOicgKyBwYWQyKHIpKSA6IChwYWQyKG0pICsgJzonICsgcGFkMihyKSk7XG4gIH1cbiAgZnVuY3Rpb24gc2V0VGV4dChub2RlcywgdGV4dCkgeyBub2Rlcy5mb3JFYWNoKGZ1bmN0aW9uIChuKSB7IG4udGV4dENvbnRlbnQgPSB0ZXh0OyB9KTsgfVxuXG4gIGZ1bmN0aW9uIHNhZmVQbGF5KHZpZGVvKSB7XG4gICAgaWYgKHN1c3BlbmRlZCB8fCBldmVudHMuZGlzcG9zZWQpIHJldHVybjtcbiAgICB2YXIgcCA9IHZpZGVvLnBsYXkoKTtcbiAgICBpZiAocCAmJiB0eXBlb2YgcC50aGVuID09PSAnZnVuY3Rpb24nKSBwLmNhdGNoKGZ1bmN0aW9uICgpIHsgfSk7XG4gIH1cblxuICBmdW5jdGlvbiByZWFkeUlmSWRsZShwbGF5ZXIsIHBlbmRpbmdQbGF5KSB7XG4gICAgaWYgKCFwZW5kaW5nUGxheSAmJlxuICAgICAgcGxheWVyLmdldEF0dHJpYnV0ZSgnZGF0YS1wbGF5ZXItYWN0aXZhdGVkJykgIT09ICd0cnVlJyAmJlxuICAgICAgcGxheWVyLmdldEF0dHJpYnV0ZSgnZGF0YS1wbGF5ZXItc3RhdHVzJykgPT09ICdpZGxlJykge1xuICAgICAgcGxheWVyLnNldEF0dHJpYnV0ZSgnZGF0YS1wbGF5ZXItc3RhdHVzJywgJ3JlYWR5Jyk7XG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc2V0QmVmb3JlUmF0aW8ocGxheWVyLCB1cGRhdGVTaXplLCB3LCBoKSB7XG4gICAgaWYgKHVwZGF0ZVNpemUgIT09ICd0cnVlJyB8fCAhdyB8fCAhaCkgcmV0dXJuO1xuICAgIHZhciBiZWZvcmUgPSBwbGF5ZXIucXVlcnlTZWxlY3RvcignW2RhdGEtcGxheWVyLWJlZm9yZV0nKTtcbiAgICBpZiAoIWJlZm9yZSkgcmV0dXJuO1xuICAgIGJlZm9yZS5zdHlsZS5wYWRkaW5nVG9wID0gKGggLyB3ICogMTAwKSArICclJztcbiAgfVxuICBmdW5jdGlvbiBtYXliZVNldFJhdGlvRnJvbVZpZGVvKHBsYXllciwgdXBkYXRlU2l6ZSwgdmlkZW8pIHtcbiAgICBpZiAodXBkYXRlU2l6ZSAhPT0gJ3RydWUnKSByZXR1cm47XG4gICAgdmFyIGJlZm9yZSA9IHBsYXllci5xdWVyeVNlbGVjdG9yKCdbZGF0YS1wbGF5ZXItYmVmb3JlXScpO1xuICAgIGlmICghYmVmb3JlKSByZXR1cm47XG4gICAgdmFyIGhhc1BhZCA9IGJlZm9yZS5zdHlsZS5wYWRkaW5nVG9wICYmIGJlZm9yZS5zdHlsZS5wYWRkaW5nVG9wICE9PSAnMCUnO1xuICAgIGlmICghaGFzUGFkICYmIHZpZGVvLnZpZGVvV2lkdGggJiYgdmlkZW8udmlkZW9IZWlnaHQpIHtcbiAgICAgIHNldEJlZm9yZVJhdGlvKHBsYXllciwgdXBkYXRlU2l6ZSwgdmlkZW8udmlkZW9XaWR0aCwgdmlkZW8udmlkZW9IZWlnaHQpO1xuICAgIH1cbiAgfVxuXG4gIC8vIEdlbmVyYXRlcyBhIHBvc3RlciBieSBzZWVraW5nIGEgdGhyb3dhd2F5IDx2aWRlbz4gdG8gYSBicmllZiBvZmZzZXQgYW5kIGNhcHR1cmluZyB0aGVcbiAgLy8gZGVjb2RlZCBmcmFtZSBvbnRvIGEgY2FudmFzLiBSZXF1aXJlcyB0aGUgdmlkZW8gaG9zdCB0byBzZW5kIENPUlMgaGVhZGVyc1xuICAvLyAoQWNjZXNzLUNvbnRyb2wtQWxsb3ctT3JpZ2luKSDigJQgd2l0aG91dCB0aGF0LCBjYW52YXMudG9EYXRhVVJMKCkgdGhyb3dzIGEgU2VjdXJpdHlFcnJvclxuICAvLyBhbmQgdGhpcyBzaWxlbnRseSByZXNvbHZlcyBudWxsICh2aWRlbyBqdXN0IHN0YXlzIGJsYW5rIHVudGlsIHBsYXllZCwgc2FtZSBhcyBiZWZvcmUpLlxuICBmdW5jdGlvbiBnZW5lcmF0ZVRodW1ibmFpbChzcmMpIHtcbiAgICByZXR1cm4gbmV3IFByb21pc2UoZnVuY3Rpb24gKHJlc29sdmUpIHtcbiAgICAgIHZhciBwcm9iZSA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ3ZpZGVvJyk7XG4gICAgICBwcm9iZS5jcm9zc09yaWdpbiA9ICdhbm9ueW1vdXMnOyAvLyBtdXN0IGJlIHNldCBiZWZvcmUgc3JjLCBvciB0aGUgY2FudmFzIGlzIHRhaW50ZWRcbiAgICAgIHByb2JlLnByZWxvYWQgPSAnbWV0YWRhdGEnO1xuICAgICAgcHJvYmUubXV0ZWQgPSB0cnVlO1xuICAgICAgcHJvYmUucGxheXNJbmxpbmUgPSB0cnVlO1xuXG4gICAgICB2YXIgc2V0dGxlZCA9IGZhbHNlO1xuICAgICAgZnVuY3Rpb24gZmluaXNoKHVybCkge1xuICAgICAgICBpZiAoc2V0dGxlZCkgcmV0dXJuO1xuICAgICAgICBzZXR0bGVkID0gdHJ1ZTtcbiAgICAgICAgcHJvYmUucmVtb3ZlRXZlbnRMaXN0ZW5lcignbG9hZGVkbWV0YWRhdGEnLCBvbkxvYWRlZE1ldGEpO1xuICAgICAgICBwcm9iZS5yZW1vdmVFdmVudExpc3RlbmVyKCdzZWVrZWQnLCBvblNlZWtlZCk7XG4gICAgICAgIHByb2JlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2Vycm9yJywgb25FcnJvcik7XG4gICAgICAgIHByb2JlLnJlbW92ZUF0dHJpYnV0ZSgnc3JjJyk7XG4gICAgICAgIHByb2JlLmxvYWQoKTtcbiAgICAgICAgcmVzb2x2ZSh1cmwpO1xuICAgICAgfVxuXG4gICAgICBmdW5jdGlvbiBvbkxvYWRlZE1ldGEoKSB7XG4gICAgICAgIC8vIHNlZWsgYSB0b3VjaCBwYXN0IDAg4oCUIHRoZSBsaXRlcmFsIGZpcnN0IGZyYW1lIGlzIG9mdGVuIGJsYWNrL2ZhZGVkIG9uIHNob3J0LWZvcm0gZWRpdHNcbiAgICAgICAgdmFyIHRhcmdldCA9IE1hdGgubWluKDAuMSwgKHByb2JlLmR1cmF0aW9uIHx8IDApIC8gMik7XG4gICAgICAgIHByb2JlLmN1cnJlbnRUaW1lID0gdGFyZ2V0O1xuICAgICAgfVxuXG4gICAgICBmdW5jdGlvbiBvblNlZWtlZCgpIHtcbiAgICAgICAgdHJ5IHtcbiAgICAgICAgICB2YXIgY2FudmFzID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnY2FudmFzJyk7XG4gICAgICAgICAgY2FudmFzLndpZHRoID0gcHJvYmUudmlkZW9XaWR0aDtcbiAgICAgICAgICBjYW52YXMuaGVpZ2h0ID0gcHJvYmUudmlkZW9IZWlnaHQ7XG4gICAgICAgICAgdmFyIGN0eCA9IGNhbnZhcy5nZXRDb250ZXh0KCcyZCcpO1xuICAgICAgICAgIGN0eC5kcmF3SW1hZ2UocHJvYmUsIDAsIDAsIGNhbnZhcy53aWR0aCwgY2FudmFzLmhlaWdodCk7XG4gICAgICAgICAgZmluaXNoKGNhbnZhcy50b0RhdGFVUkwoJ2ltYWdlL2pwZWcnLCAwLjcpKTtcbiAgICAgICAgfSBjYXRjaCAoZXJyKSB7XG4gICAgICAgICAgLy8gdGFpbnRlZCBjYW52YXMgKENPUlMgbWlzY29uZmlndXJlZCBvbiB0aGUgQ0ROKSBvciBkZWNvZGUgZmFpbHVyZVxuICAgICAgICAgIGZpbmlzaChudWxsKTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBmdW5jdGlvbiBvbkVycm9yKCkge1xuICAgICAgICBmaW5pc2gobnVsbCk7XG4gICAgICB9XG5cbiAgICAgIHByb2JlLmFkZEV2ZW50TGlzdGVuZXIoJ2xvYWRlZG1ldGFkYXRhJywgb25Mb2FkZWRNZXRhLCB7IG9uY2U6IHRydWUgfSk7XG4gICAgICBwcm9iZS5hZGRFdmVudExpc3RlbmVyKCdzZWVrZWQnLCBvblNlZWtlZCwgeyBvbmNlOiB0cnVlIH0pO1xuICAgICAgcHJvYmUuYWRkRXZlbnRMaXN0ZW5lcignZXJyb3InLCBvbkVycm9yLCB7IG9uY2U6IHRydWUgfSk7XG5cbiAgICAgIHdpbmRvdy5wYWdlQ2xlYW51cEZ1bmN0aW9ucy5hZGQoKCkgPT4gZmluaXNoKG51bGwpKTtcbiAgICAgIG9uUGFnZVN1c3BlbmQoKCkgPT4gZmluaXNoKG51bGwpKTtcbiAgICAgIHByb2JlLnNyYyA9IHNyYztcbiAgICB9KTtcbiAgfVxuXG4gIC8vIExpZ2h0d2VpZ2h0IG1ldGFkYXRhIHByb2JlIGZvciBkaXJlY3QgdmlkZW8gZmlsZXMg4oCUIG5vIEhMUyBwYXJzaW5nIGludm9sdmVkLlxuICBmdW5jdGlvbiBnZXRTb3VyY2VNZXRhKHNyYykge1xuICAgIHJldHVybiBuZXcgUHJvbWlzZShmdW5jdGlvbiAocmVzb2x2ZSkge1xuICAgICAgdmFyIHByb2JlID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgndmlkZW8nKTtcbiAgICAgIHByb2JlLnByZWxvYWQgPSAnbWV0YWRhdGEnO1xuICAgICAgcHJvYmUubXV0ZWQgPSB0cnVlO1xuICAgICAgcHJvYmUuc3JjID0gc3JjO1xuICAgICAgdmFyIGRvbmUgPSBmYWxzZTtcbiAgICAgIGZ1bmN0aW9uIGZpbmlzaChtZXRhKSB7XG4gICAgICAgIGlmIChkb25lKSByZXR1cm47XG4gICAgICAgIGRvbmUgPSB0cnVlO1xuICAgICAgICBwcm9iZS5yZW1vdmVFdmVudExpc3RlbmVyKCdsb2FkZWRtZXRhZGF0YScsIG9uTWV0YSk7XG4gICAgICAgIHByb2JlLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2Vycm9yJywgb25FcnIpO1xuICAgICAgICBwcm9iZS5yZW1vdmVBdHRyaWJ1dGUoJ3NyYycpO1xuICAgICAgICBwcm9iZS5sb2FkKCk7XG4gICAgICAgIHJlc29sdmUobWV0YSk7XG4gICAgICB9XG4gICAgICBmdW5jdGlvbiBvbk1ldGEoKSB7XG4gICAgICAgIGZpbmlzaCh7IHdpZHRoOiBwcm9iZS52aWRlb1dpZHRoIHx8IDAsIGhlaWdodDogcHJvYmUudmlkZW9IZWlnaHQgfHwgMCwgZHVyYXRpb246IHByb2JlLmR1cmF0aW9uIH0pO1xuICAgICAgfVxuICAgICAgZnVuY3Rpb24gb25FcnIoKSB7XG4gICAgICAgIGZpbmlzaCh7IHdpZHRoOiAwLCBoZWlnaHQ6IDAsIGR1cmF0aW9uOiBOYU4gfSk7XG4gICAgICB9XG4gICAgICBwcm9iZS5hZGRFdmVudExpc3RlbmVyKCdsb2FkZWRtZXRhZGF0YScsIG9uTWV0YSwgeyBvbmNlOiB0cnVlIH0pO1xuICAgICAgcHJvYmUuYWRkRXZlbnRMaXN0ZW5lcignZXJyb3InLCBvbkVyciwgeyBvbmNlOiB0cnVlIH0pO1xuICAgICAgY29uc3QgY2FuY2VsID0gKCkgPT4gZmluaXNoKHsgd2lkdGg6IDAsIGhlaWdodDogMCwgZHVyYXRpb246IE5hTiB9KTtcbiAgICAgIG9uUGFnZVN1c3BlbmQoY2FuY2VsKTtcbiAgICAgIHdpbmRvdy5wYWdlQ2xlYW51cEZ1bmN0aW9ucy5hZGQoY2FuY2VsKTtcbiAgICB9KTtcbiAgfVxufVxuXG5leHBvcnQgZnVuY3Rpb24gaW5pdE1lZGlhU2V0dXAoc2NvcGUgPSBkb2N1bWVudCkge1xuICBpbml0TWVkaWFTZXR1cC5fY2xlYW51cD8uZm9yRWFjaChmbiA9PiBmbigpKTtcblxuICBjb25zdCBjbGVhbnVwRm5zID0gW107XG4gIGluaXRNZWRpYVNldHVwLl9jbGVhbnVwID0gY2xlYW51cEZucztcbiAgY29uc3QgY2xlYW51cCA9ICgpID0+IHtcbiAgICBjbGVhbnVwRm5zLnNwbGljZSgwKS5mb3JFYWNoKGZuID0+IGZuKCkpO1xuICAgIGlmIChpbml0TWVkaWFTZXR1cC5fY2xlYW51cCA9PT0gY2xlYW51cEZucykgaW5pdE1lZGlhU2V0dXAuX2NsZWFudXAgPSBudWxsO1xuICB9O1xuICB3aW5kb3cucGFnZUNsZWFudXBGdW5jdGlvbnMuYWRkKGNsZWFudXApO1xuICBvblBhZ2VTdXNwZW5kKGNsZWFudXApO1xuXG4gIGNvbnN0IG1lZGlhRWxlbWVudHMgPSBzY29wZS5xdWVyeVNlbGVjdG9yQWxsKFwiW2RhdGEtbWVkaWEtaW5pdF1cIik7XG4gIGlmICghbWVkaWFFbGVtZW50cy5sZW5ndGgpIHJldHVybjtcblxuICBnc2FwLnJlZ2lzdGVyUGx1Z2luKFNjcm9sbFRyaWdnZXIpO1xuXG4gIGNvbnN0IHBhdXNlRGVsYXkgPSAyMDA7XG4gIGNvbnN0IGlzSG92ZXJEZXZpY2UgPSB3aW5kb3cubWF0Y2hNZWRpYShcbiAgICBcIihob3ZlcjogaG92ZXIpIGFuZCAocG9pbnRlcjogZmluZSlcIlxuICApLm1hdGNoZXM7XG5cbiAgbWVkaWFFbGVtZW50cy5mb3JFYWNoKG1lZGlhRWwgPT4ge1xuICAgIGNvbnN0IHZpZGVvID0gbWVkaWFFbC5xdWVyeVNlbGVjdG9yKFwiW2RhdGEtbWVkaWEtdmlkZW8tc3JjXVwiKTtcbiAgICBpZiAoIXZpZGVvKSByZXR1cm47XG5cbiAgICBjb25zdCBtb2RlID0gbWVkaWFFbC5kYXRhc2V0Lm1lZGlhTW9kZSB8fCBcImF1dG9wbGF5XCI7XG4gICAgY29uc3QgdG91Y2hNb2RlID0gbWVkaWFFbC5kYXRhc2V0Lm1lZGlhVG91Y2hNb2RlO1xuICAgIGNvbnN0IHJlc2V0QXR0ciA9IG1lZGlhRWwuZGF0YXNldC5tZWRpYVJlc2V0O1xuICAgIGNvbnN0IHBhdXNlZFN0YXR1c0F0dHIgPSBtZWRpYUVsLmRhdGFzZXQubWVkaWFPblBhdXNlO1xuICAgIGNvbnN0IHRvZ2dsZUVsZW1lbnRzID0gW1xuICAgICAgLi4ubWVkaWFFbC5xdWVyeVNlbGVjdG9yQWxsKFwiW2RhdGEtbWVkaWEtdG9nZ2xlXVwiKVxuICAgIF07XG5cbiAgICBjb25zdCBhY3RpdmVNb2RlID0gIWlzSG92ZXJEZXZpY2VcbiAgICAgID8gdG91Y2hNb2RlIHx8IChtb2RlID09PSBcImhvdmVyXCIgPyBcImF1dG9wbGF5XCIgOiBtb2RlKVxuICAgICAgOiBtb2RlO1xuXG4gICAgY29uc3Qgc2hvdWxkUmVzZXRPblBhdXNlID1cbiAgICAgIHJlc2V0QXR0ciA9PT0gXCJ0cnVlXCJcbiAgICAgICAgPyB0cnVlXG4gICAgICAgIDogcmVzZXRBdHRyID09PSBcImZhbHNlXCJcbiAgICAgICAgICA/IGZhbHNlXG4gICAgICAgICAgOiBhY3RpdmVNb2RlID09PSBcImhvdmVyXCI7XG5cbiAgICBjb25zdCBwYXVzZWRTdGF0dXMgPVxuICAgICAgcGF1c2VkU3RhdHVzQXR0ciA9PT0gXCJwYXVzZWRcIiA/IFwicGF1c2VkXCIgOiBcIm5vdC1hY3RpdmVcIjtcblxuICAgIGNvbnN0IGNsaWNrVGFyZ2V0cyA9IHRvZ2dsZUVsZW1lbnRzLmxlbmd0aFxuICAgICAgPyB0b2dnbGVFbGVtZW50c1xuICAgICAgOiBbbWVkaWFFbF07XG5cbiAgICBjb25zdCBzaG91bGRVc2VDbGlja1RvZ2dsZSA9XG4gICAgICBhY3RpdmVNb2RlID09PSBcImNsaWNrXCIgfHxcbiAgICAgIChhY3RpdmVNb2RlID09PSBcImF1dG9wbGF5XCIgJiYgdG9nZ2xlRWxlbWVudHMubGVuZ3RoID4gMCk7XG5cbiAgICBsZXQgaXNJblZpZXcgPSBmYWxzZTtcbiAgICBsZXQgaXNIb3ZlcmluZyA9IGZhbHNlO1xuICAgIGxldCBoYXNMb2FkZWQgPSBmYWxzZTtcbiAgICBsZXQgaGFzU2hvd25GcmFtZSA9IGZhbHNlO1xuICAgIGxldCB1c2VyUGF1c2VkID0gZmFsc2U7XG4gICAgbGV0IHVzZXJBY3RpdmF0ZWQgPSBmYWxzZTtcbiAgICBsZXQgaXNBY3RpdmF0ZWQgPSBmYWxzZTtcbiAgICBsZXQgc2hvdWxkQmVQbGF5aW5nID0gZmFsc2U7XG4gICAgbGV0IHBhdXNlVGltZXIgPSBudWxsO1xuXG4gICAgY29uc3Qgc2V0U3RhdHVzID0gc3RhdHVzID0+IHtcbiAgICAgIG1lZGlhRWwuZGF0YXNldC5tZWRpYVN0YXR1cyA9IHN0YXR1cztcbiAgICB9O1xuXG4gICAgY29uc3QgY2xlYXJQYXVzZVRpbWVyID0gKCkgPT4ge1xuICAgICAgY2xlYXJUaW1lb3V0KHBhdXNlVGltZXIpO1xuICAgIH07XG5cbiAgICBjb25zdCBhZGRDbGVhbnVwID0gZm4gPT4ge1xuICAgICAgY2xlYW51cEZucy5wdXNoKGZuKTtcbiAgICB9O1xuXG4gICAgY29uc3Qgb24gPSAodGFyZ2V0LCBldmVudCwgaGFuZGxlcikgPT4ge1xuICAgICAgdGFyZ2V0LmFkZEV2ZW50TGlzdGVuZXIoZXZlbnQsIGhhbmRsZXIpO1xuICAgICAgYWRkQ2xlYW51cCgoKSA9PiB0YXJnZXQucmVtb3ZlRXZlbnRMaXN0ZW5lcihldmVudCwgaGFuZGxlcikpO1xuICAgIH07XG5cbiAgICBjb25zdCBwbGF5QXR0ZW1wdCA9ICgpID0+IHtcbiAgICAgIHZpZGVvLnBsYXkoKVxuICAgICAgICAudGhlbigoKSA9PiB7XG4gICAgICAgICAgaWYgKHNob3VsZEJlUGxheWluZykgc2V0U3RhdHVzKFwicGxheWluZ1wiKTtcbiAgICAgICAgfSlcbiAgICAgICAgLmNhdGNoKCgpID0+IHsgfSk7XG4gICAgfTtcblxuICAgIGNvbnN0IGxvYWRWaWRlbyA9ICgpID0+IHtcbiAgICAgIGlmIChoYXNMb2FkZWQpIHJldHVybjtcblxuICAgICAgY29uc3Qgc3JjID0gdmlkZW8uZGF0YXNldC5tZWRpYVZpZGVvU3JjO1xuICAgICAgaWYgKCFzcmMpIHJldHVybjtcblxuICAgICAgdmlkZW8ubXV0ZWQgPSB0cnVlO1xuICAgICAgdmlkZW8ucGxheXNJbmxpbmUgPSB0cnVlO1xuICAgICAgLy8gTmF0aXZlIGxvb3AgcmVwbGFjZXMgdGhlIG1hbnVhbCBgZW5kZWRgIOKGkiBzZWVrIOKGkiBwbGF5IGN5Y2xlLFxuICAgICAgLy8gd2hpY2ggd2FzIGZpcmluZyB3YWl0aW5nL3BsYXlpbmcgb24gZXZlcnkgbG9vcCBib3VuZGFyeS5cbiAgICAgIHZpZGVvLmxvb3AgPSB0cnVlO1xuICAgICAgdmlkZW8uc2V0QXR0cmlidXRlKFwibXV0ZWRcIiwgXCJcIik7XG4gICAgICB2aWRlby5zZXRBdHRyaWJ1dGUoXCJwbGF5c2lubGluZVwiLCBcIlwiKTtcbiAgICAgIHZpZGVvLnNldEF0dHJpYnV0ZShcIndlYmtpdC1wbGF5c2lubGluZVwiLCBcIlwiKTtcblxuICAgICAgdmlkZW8uc3JjID0gc3JjO1xuICAgICAgdmlkZW8ubG9hZCgpO1xuICAgICAgaGFzTG9hZGVkID0gdHJ1ZTtcbiAgICB9O1xuXG4gICAgY29uc3Qgc2hvdWxkUmVzdW1lID0gKCkgPT4ge1xuICAgICAgaWYgKCFpc0luVmlldyB8fCBkb2N1bWVudC5oaWRkZW4pIHJldHVybiBmYWxzZTtcblxuICAgICAgaWYgKGFjdGl2ZU1vZGUgPT09IFwiYXV0b3BsYXlcIikgcmV0dXJuICF1c2VyUGF1c2VkO1xuXG4gICAgICBpZiAoYWN0aXZlTW9kZSA9PT0gXCJjbGlja1wiKSB7XG4gICAgICAgIHJldHVybiB1c2VyQWN0aXZhdGVkICYmICF1c2VyUGF1c2VkO1xuICAgICAgfVxuXG4gICAgICByZXR1cm4gaXNIb3ZlcmluZztcbiAgICB9O1xuXG4gICAgY29uc3QgcGxheVZpZGVvID0gKCkgPT4ge1xuICAgICAgaWYgKCFpc0luVmlldyB8fCBkb2N1bWVudC5oaWRkZW4pIHJldHVybjtcblxuICAgICAgc2hvdWxkQmVQbGF5aW5nID0gdHJ1ZTtcbiAgICAgIGNsZWFyUGF1c2VUaW1lcigpO1xuICAgICAgbG9hZFZpZGVvKCk7XG5cbiAgICAgIC8vIE9uY2UgYSBmcmFtZSBoYXMgYmVlbiBwYWludGVkIHRoZSB2aWRlbyBlbGVtZW50IGhvbGRzIGl0LFxuICAgICAgLy8gc28gdGhlIHRodW1ibmFpbCBoYXMgbm8gam9iIOKAlCBnbyBzdHJhaWdodCB0byBcInBsYXlpbmdcIi5cbiAgICAgIHNldFN0YXR1cyhcbiAgICAgICAgaGFzU2hvd25GcmFtZSB8fCB2aWRlby5yZWFkeVN0YXRlID49IDMgPyBcInBsYXlpbmdcIiA6IFwibG9hZGluZ1wiXG4gICAgICApO1xuICAgICAgcGxheUF0dGVtcHQoKTtcbiAgICB9O1xuXG4gICAgY29uc3QgcGF1c2VWaWRlbyA9IChkZWxheSA9IDAsIHJlc2V0ID0gZmFsc2UpID0+IHtcbiAgICAgIHNob3VsZEJlUGxheWluZyA9IGZhbHNlO1xuICAgICAgY2xlYXJQYXVzZVRpbWVyKCk7XG5cbiAgICAgIHBhdXNlVGltZXIgPSBzZXRUaW1lb3V0KCgpID0+IHtcbiAgICAgICAgdmlkZW8ucGF1c2UoKTtcblxuICAgICAgICBpZiAocmVzZXQpIHtcbiAgICAgICAgICB2aWRlby5jdXJyZW50VGltZSA9IDA7XG4gICAgICAgICAgaGFzU2hvd25GcmFtZSA9IGZhbHNlO1xuICAgICAgICB9XG4gICAgICB9LCBkZWxheSk7XG4gICAgfTtcblxuICAgIGNvbnN0IGhhbmRsZUhvdmVySW4gPSAoKSA9PiB7XG4gICAgICBpZiAoIWlzSW5WaWV3IHx8IGRvY3VtZW50LmhpZGRlbikgcmV0dXJuO1xuXG4gICAgICBpc0hvdmVyaW5nID0gdHJ1ZTtcbiAgICAgIGNsZWFyUGF1c2VUaW1lcigpO1xuXG4gICAgICBpZiAoIXZpZGVvLnBhdXNlZCkge1xuICAgICAgICBzaG91bGRCZVBsYXlpbmcgPSB0cnVlO1xuICAgICAgICBzZXRTdGF0dXMoXCJwbGF5aW5nXCIpO1xuICAgICAgICByZXR1cm47XG4gICAgICB9XG5cbiAgICAgIHBsYXlWaWRlbygpO1xuICAgIH07XG5cbiAgICBjb25zdCBoYW5kbGVIb3Zlck91dCA9ICgpID0+IHtcbiAgICAgIGlmICghaXNJblZpZXcpIHJldHVybjtcblxuICAgICAgaXNIb3ZlcmluZyA9IGZhbHNlO1xuICAgICAgc2V0U3RhdHVzKHBhdXNlZFN0YXR1cyk7XG4gICAgICBwYXVzZVZpZGVvKHBhdXNlRGVsYXksIHNob3VsZFJlc2V0T25QYXVzZSk7XG4gICAgfTtcblxuICAgIGNvbnN0IGhhbmRsZUNsaWNrID0gKCkgPT4ge1xuICAgICAgaWYgKCFpc0luVmlldyB8fCBkb2N1bWVudC5oaWRkZW4pIHJldHVybjtcblxuICAgICAgY2xlYXJQYXVzZVRpbWVyKCk7XG5cbiAgICAgIGlmICh2aWRlby5wYXVzZWQpIHtcbiAgICAgICAgdXNlckFjdGl2YXRlZCA9IHRydWU7XG4gICAgICAgIHVzZXJQYXVzZWQgPSBmYWxzZTtcbiAgICAgICAgcGxheVZpZGVvKCk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB1c2VyQWN0aXZhdGVkID0gdHJ1ZTtcbiAgICAgICAgdXNlclBhdXNlZCA9IHRydWU7XG4gICAgICAgIHNldFN0YXR1cyhwYXVzZWRTdGF0dXMpO1xuICAgICAgICBwYXVzZVZpZGVvKHBhdXNlRGVsYXksIHNob3VsZFJlc2V0T25QYXVzZSk7XG4gICAgICB9XG4gICAgfTtcblxuICAgIGNvbnN0IGhhbmRsZVZpZXdwb3J0ID0gaW5WaWV3ID0+IHtcbiAgICAgIGNvbnN0IHdhc0luVmlldyA9IGlzSW5WaWV3O1xuICAgICAgaXNJblZpZXcgPSBpblZpZXc7XG5cbiAgICAgIGlmICghaXNBY3RpdmF0ZWQgJiYgaXNJblZpZXcpIHtcbiAgICAgICAgaXNBY3RpdmF0ZWQgPSB0cnVlO1xuXG4gICAgICAgIGlmIChzaG91bGRVc2VDbGlja1RvZ2dsZSkge1xuICAgICAgICAgIGNsaWNrVGFyZ2V0cy5mb3JFYWNoKHRvZ2dsZUVsID0+IHtcbiAgICAgICAgICAgIG9uKHRvZ2dsZUVsLCBcImNsaWNrXCIsIGhhbmRsZUNsaWNrKTtcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIGlmIChhY3RpdmVNb2RlID09PSBcImhvdmVyXCIpIHtcbiAgICAgICAgICBvbihtZWRpYUVsLCBcIm1vdXNlZW50ZXJcIiwgaGFuZGxlSG92ZXJJbik7XG4gICAgICAgICAgb24obWVkaWFFbCwgXCJtb3VzZWxlYXZlXCIsIGhhbmRsZUhvdmVyT3V0KTtcbiAgICAgICAgfVxuICAgICAgfVxuXG4gICAgICBpZiAoaXNJblZpZXcpIHtcbiAgICAgICAgaWYgKCF3YXNJblZpZXcgJiYgc2hvdWxkUmVzdW1lKCkpIHBsYXlWaWRlbygpO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgaXNIb3ZlcmluZyA9IGZhbHNlO1xuXG4gICAgICAgIC8vIE9mZnNjcmVlbiDigJQgbm9ib2R5IGNhbiBzZWUgaXQsIGxlYXZlIHN0YXR1cyBhbG9uZS5cbiAgICAgICAgaWYgKCF2aWRlby5wYXVzZWQgfHwgc2hvdWxkQmVQbGF5aW5nKSBwYXVzZVZpZGVvKDAsIGZhbHNlKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgY29uc3QgaGFuZGxlUGFnZVZpc2liaWxpdHlDaGFuZ2UgPSAoKSA9PiB7XG4gICAgICBpZiAoZG9jdW1lbnQuaGlkZGVuKSB7XG4gICAgICAgIGlmICghdmlkZW8ucGF1c2VkIHx8IHNob3VsZEJlUGxheWluZykgcGF1c2VWaWRlbygwLCBmYWxzZSk7XG4gICAgICAgIHJldHVybjtcbiAgICAgIH1cblxuICAgICAgaWYgKHNob3VsZFJlc3VtZSgpKSBwbGF5VmlkZW8oKTtcbiAgICB9O1xuXG4gICAgc2V0U3RhdHVzKFwibm90LWFjdGl2ZVwiKTtcblxuICAgIG9uKHZpZGVvLCBcInBsYXlpbmdcIiwgKCkgPT4ge1xuICAgICAgaGFzU2hvd25GcmFtZSA9IHRydWU7XG4gICAgICBpZiAoc2hvdWxkQmVQbGF5aW5nKSBzZXRTdGF0dXMoXCJwbGF5aW5nXCIpO1xuICAgIH0pO1xuXG4gICAgb24odmlkZW8sIFwid2FpdGluZ1wiLCAoKSA9PiB7XG4gICAgICAvLyBPbmx5IHN1cmZhY2UgbG9hZGluZyBiZWZvcmUgdGhlIGZpcnN0IGZyYW1lIGV4aXN0cztcbiAgICAgIC8vIG1pZC1wbGF5YmFjayBzdGFsbHMgbXVzdCBub3QgZmxhc2ggdGhlIHRodW1ibmFpbC5cbiAgICAgIGlmIChzaG91bGRCZVBsYXlpbmcgJiYgIWhhc1Nob3duRnJhbWUpIHNldFN0YXR1cyhcImxvYWRpbmdcIik7XG4gICAgfSk7XG5cbiAgICBvbih2aWRlbywgXCJjYW5wbGF5XCIsICgpID0+IHtcbiAgICAgIGlmIChzaG91bGRCZVBsYXlpbmcgJiYgaXNJblZpZXcgJiYgIWRvY3VtZW50LmhpZGRlbikge1xuICAgICAgICBwbGF5QXR0ZW1wdCgpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgb24odmlkZW8sIFwibG9hZGVkZGF0YVwiLCAoKSA9PiB7XG4gICAgICBpZiAoc2hvdWxkQmVQbGF5aW5nICYmIGlzSW5WaWV3ICYmICFkb2N1bWVudC5oaWRkZW4pIHtcbiAgICAgICAgcGxheUF0dGVtcHQoKTtcbiAgICAgIH1cbiAgICB9KTtcblxuICAgIG9uKGRvY3VtZW50LCBcInZpc2liaWxpdHljaGFuZ2VcIiwgaGFuZGxlUGFnZVZpc2liaWxpdHlDaGFuZ2UpO1xuXG4gICAgY29uc3Qgc2Nyb2xsVHJpZ2dlciA9IFNjcm9sbFRyaWdnZXIuY3JlYXRlKHtcbiAgICAgIHRyaWdnZXI6IG1lZGlhRWwsXG4gICAgICBzdGFydDogXCJ0b3AgYm90dG9tXCIsXG4gICAgICBlbmQ6IFwiYm90dG9tIHRvcFwiLFxuICAgICAgb25Ub2dnbGU6IHNlbGYgPT4gaGFuZGxlVmlld3BvcnQoc2VsZi5pc0FjdGl2ZSksXG4gICAgICBvblJlZnJlc2g6IHNlbGYgPT4gaGFuZGxlVmlld3BvcnQoc2VsZi5pc0FjdGl2ZSlcbiAgICB9KTtcblxuICAgIC8vIFN5bmMgdmlkZW9zIGFscmVhZHkgaW4gdmlldyB3aGVuIHNldHVwIHJ1bnMuXG4gICAgaGFuZGxlVmlld3BvcnQoc2Nyb2xsVHJpZ2dlci5pc0FjdGl2ZSk7XG5cbiAgICBhZGRDbGVhbnVwKCgpID0+IHNjcm9sbFRyaWdnZXIua2lsbCgpKTtcblxuICAgIGFkZENsZWFudXAoKCkgPT4ge1xuICAgICAgY2xlYXJQYXVzZVRpbWVyKCk7XG4gICAgICBzaG91bGRCZVBsYXlpbmcgPSBmYWxzZTtcbiAgICAgIHZpZGVvLnBhdXNlKCk7XG4gICAgfSk7XG4gIH0pO1xufSIsImltcG9ydCB7IGNyZWF0ZVBhZ2VFdmVudHMsIG9uUGFnZVN1c3BlbmQgfSBmcm9tIFwiLi9saWZlY3ljbGUuanNcIjtcbi8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09IC8vXG4vLyBVVElMSVRJRVNcbi8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09IC8vXG5cbmltcG9ydCB7IGNoZWNrSXNNb2JpbGUsIHVwZGF0ZUJyZWFrcG9pbnRzIH0gZnJvbSBcIi4uL3V0aWxzL2NvbmZpZy5qc1wiO1xuaW1wb3J0IHsgaW5pdExlbmlzIH0gZnJvbSBcIi4uL3V0aWxzL2xlbmlzLmpzXCI7XG5pbXBvcnQgeyBpbml0Q3Vyc29yIH0gZnJvbSBcIi4uL3V0aWxzL2N1cnNvci5qc1wiO1xuaW1wb3J0IHsgaW5pdFRleHR1cmVPdmVybGF5IH0gZnJvbSBcIi4uL2NvbXBvbmVudHMvdGV4dHVyZU92ZXJsYXkuanNcIlxuaW1wb3J0IHsgaW5pdEljb25TeXN0ZW0gfSBmcm9tIFwiLi4vY29tcG9uZW50cy9pY29uU3lzdGVtLmpzXCJcbmltcG9ydCB7IFRJTUlORyB9IGZyb20gXCIuLi91dGlscy9jb25maWcuanNcIjtcbmltcG9ydCB7IGluaXRNZWRpYVNldHVwIH0gZnJvbSAnLi4vY29tcG9uZW50cy9pbml0VmlkZW9TZXR1cC5qcyc7XG5cbmxldCByZXNwb25zaXZlU2Nyb2xsaW5nSW5pdGlhbGl6ZWQgPSBmYWxzZTtcbmZ1bmN0aW9uIGluaXRSZXNwb25zaXZlU2Nyb2xsaW5nKCkge1xuICBpZiAocmVzcG9uc2l2ZVNjcm9sbGluZ0luaXRpYWxpemVkKSByZXR1cm47XG4gIHJlc3BvbnNpdmVTY3JvbGxpbmdJbml0aWFsaXplZCA9IHRydWU7XG4gIGxldCByZXNpemVUaW1lcjtcbiAgbGV0IHdhc01vYmlsZSA9IGNoZWNrSXNNb2JpbGUoKTtcblxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcihcInJlc2l6ZVwiLCAoKSA9PiB7XG4gICAgY2xlYXJUaW1lb3V0KHJlc2l6ZVRpbWVyKTtcbiAgICByZXNpemVUaW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgdXBkYXRlQnJlYWtwb2ludHMoKTtcbiAgICAgIGNvbnN0IG5vd01vYmlsZSA9IGNoZWNrSXNNb2JpbGUoKTtcbiAgICAgIGlmICh3YXNNb2JpbGUgIT09IG5vd01vYmlsZSkge1xuICAgICAgICB3YXNNb2JpbGUgPSBub3dNb2JpbGU7XG4gICAgICAgIGluaXRMZW5pcygpO1xuICAgICAgICBTY3JvbGxUcmlnZ2VyLnJlZnJlc2goKTtcbiAgICAgIH1cbiAgICB9LCAxNTApO1xuICB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGluaXREaXNwbGF5Q291bnQoY29udGFpbmVyID0gZG9jdW1lbnQpIHtcbiAgY29uc3QgY291bnRHcm91cHMgPSBjb250YWluZXIucXVlcnlTZWxlY3RvckFsbChcIltkYXRhLWNvdW50LWdyb3VwXVwiKTtcbiAgaWYgKCFjb3VudEdyb3Vwcy5sZW5ndGgpIHJldHVybjtcblxuICBjb3VudEdyb3Vwcy5mb3JFYWNoKChncm91cCkgPT4ge1xuICAgIGNvbnN0IG5hbWUgPSBncm91cC5kYXRhc2V0LmNvdW50R3JvdXA7XG4gICAgY29uc3QgY291bnQgPSBncm91cC5xdWVyeVNlbGVjdG9yQWxsKFwiW2RhdGEtY291bnQtaXRlbV1cIikubGVuZ3RoO1xuICAgIGNvbnN0IGRpc3BsYXlzID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoXG4gICAgICBgW2RhdGEtY291bnQtZGlzcGxheT1cIiR7bmFtZX1cIl1gXG4gICAgKTtcblxuICAgIGRpc3BsYXlzLmZvckVhY2goKGRpc3BsYXkpID0+IHtcbiAgICAgIGRpc3BsYXkudGV4dENvbnRlbnQgPSBgMCR7Y291bnR9YDtcbiAgICB9KTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIGluaXREeW5hbWljRm9vdGVyKGNvbnRhaW5lciA9IGRvY3VtZW50KSB7XG4gIC8vIOKUgOKUgCBZZWFyIOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgFxuICBjb25zdCBjdXJyZW50WWVhciA9IG5ldyBEYXRlKCkuZ2V0RnVsbFllYXIoKTtcbiAgY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoXCJbZGF0YS1mb290ZXIteWVhcl1cIikuZm9yRWFjaCgoZWwpID0+IHtcbiAgICBlbC50ZXh0Q29udGVudCA9IGN1cnJlbnRZZWFyO1xuICB9KTtcblxuICAvLyDilIDilIAgSGVscGVycyDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIDilIBcbiAgY29uc3QgVFogPSBcIkFtZXJpY2EvVG9yb250b1wiO1xuXG4gIGZ1bmN0aW9uIGdldFZORGF0ZSgpIHtcbiAgICByZXR1cm4gbmV3IERhdGUobmV3IERhdGUoKS50b0xvY2FsZVN0cmluZyhcImVuLVVTXCIsIHsgdGltZVpvbmU6IFRaIH0pKTtcbiAgfVxuXG4gIC8vIOKUgOKUgCBEYXRlIOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgOKUgFxuICBmdW5jdGlvbiB1cGRhdGVEYXRlKCkge1xuICAgIGNvbnN0IGZvb3RlckRhdGVFbGVtZW50cyA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKFwiW2RhdGEtZm9vdGVyLWRhdGVdXCIpO1xuICAgIGlmICghZm9vdGVyRGF0ZUVsZW1lbnRzLmxlbmd0aCkgcmV0dXJuO1xuXG4gICAgY29uc3Qgbm93ID0gZ2V0Vk5EYXRlKCk7XG5cbiAgICBjb25zdCBkYXlOYW1lID0gbm93LnRvTG9jYWxlRGF0ZVN0cmluZyhcImVuLVVTXCIsIHtcbiAgICAgIHdlZWtkYXk6IFwibG9uZ1wiLFxuICAgICAgdGltZVpvbmU6IFRaLFxuICAgIH0pO1xuICAgIGNvbnN0IG1vbnRoQWJiciA9IG5vdy50b0xvY2FsZURhdGVTdHJpbmcoXCJlbi1VU1wiLCB7XG4gICAgICBtb250aDogXCJzaG9ydFwiLFxuICAgICAgdGltZVpvbmU6IFRaLFxuICAgIH0pO1xuICAgIGNvbnN0IGRheSA9IG5vdy5nZXREYXRlKCk7XG5cbiAgICBjb25zdCBkYXRlU3RyaW5nID0gYCR7ZGF5TmFtZX0sICR7bW9udGhBYmJyfSAke2RheX0gKEdNVCAtMDQpYDtcblxuICAgIGZvb3RlckRhdGVFbGVtZW50cy5mb3JFYWNoKChlbCkgPT4ge1xuICAgICAgZWwudGV4dENvbnRlbnQgPSBkYXRlU3RyaW5nO1xuICAgIH0pO1xuICB9XG5cbiAgLy8g4pSA4pSAIFRpbWUg4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSA4pSAXG4gIGZ1bmN0aW9uIHVwZGF0ZUxvY2F0aW9uVGltZSgpIHtcbiAgICBjb25zdCBmb290ZXJUaW1lRWxlbWVudHMgPSBjb250YWluZXIucXVlcnlTZWxlY3RvckFsbChcIltkYXRhLWZvb3Rlci10aW1lXVwiKTtcbiAgICBpZiAoIWZvb3RlclRpbWVFbGVtZW50cy5sZW5ndGgpIHJldHVybjtcblxuICAgIGNvbnN0IG5vdyA9IG5ldyBEYXRlKCk7XG5cbiAgICBjb25zdCB0aW1lU3RyaW5nID0gbm93LnRvTG9jYWxlVGltZVN0cmluZyhcImVuLVVTXCIsIHtcbiAgICAgIGhvdXIxMjogdHJ1ZSxcbiAgICAgIGhvdXI6IFwiMi1kaWdpdFwiLFxuICAgICAgbWludXRlOiBcIjItZGlnaXRcIixcbiAgICAgIHRpbWVab25lOiBcIkFtZXJpY2EvVG9yb250b1wiLFxuICAgIH0pO1xuXG4gICAgY29uc3QgcGVyaW9kID0gdGltZVN0cmluZy5tYXRjaCgvQU18UE0vKT8uWzBdID8/IFwiXCI7XG4gICAgY29uc3QgdGltZVBhcnQgPSB0aW1lU3RyaW5nLnJlcGxhY2UoL1tcXHNcXHUyMDJmXSooQU18UE0pLywgXCJcIikudHJpbSgpO1xuICAgIGNvbnN0IFtob3VycywgbWludXRlc10gPSB0aW1lUGFydC5zcGxpdChcIjpcIik7XG5cbiAgICBmb290ZXJUaW1lRWxlbWVudHMuZm9yRWFjaCgoZWxlbWVudCkgPT4ge1xuICAgICAgZWxlbWVudC5pbm5lckhUTUwgPSBgJHtob3Vyc308c3BhbiBjbGFzcz1cImJsaW5raW5nLWNvbG9uXCI+Ojwvc3Bhbj4ke21pbnV0ZXN9PHNwYW4gY2xhc3M9XCJmb290ZXJfdGltZV9wZXJpb2RcIj4ke3BlcmlvZH08L3NwYW4+YDtcbiAgICB9KTtcbiAgfVxuXG4gIHVwZGF0ZURhdGUoKTtcbiAgdXBkYXRlTG9jYXRpb25UaW1lKCk7XG5cbiAgY29uc3QgaW50ZXJ2YWxJZCA9IHNldEludGVydmFsKCgpID0+IHtcbiAgICB1cGRhdGVEYXRlKCk7XG4gICAgdXBkYXRlTG9jYXRpb25UaW1lKCk7XG4gIH0sIDEwMDApO1xuXG4gIHdpbmRvdy5wYWdlQ2xlYW51cEZ1bmN0aW9ucy5hZGQoKCkgPT4gY2xlYXJJbnRlcnZhbChpbnRlcnZhbElkKSk7XG4gIG9uUGFnZVN1c3BlbmQoKCkgPT4gY2xlYXJJbnRlcnZhbChpbnRlcnZhbElkKSk7XG59XG5cbmZ1bmN0aW9uIGluaXRUZXh0TGluayhjb250YWluZXIgPSBkb2N1bWVudCkge1xuICBjb25zdCBidXR0b25zID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWJ1dHRvbi0wMzJdJyk7XG4gIGlmIChidXR0b25zLmxlbmd0aCA9PT0gMCkgcmV0dXJuO1xuXG4gIGJ1dHRvbnMuZm9yRWFjaCgoZWxlbWVudCkgPT4ge1xuICAgIGNvbnN0IHRleHQgPSBlbGVtZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWJ1dHRvbi0wMzItdGV4dF0nKTtcbiAgICBjb25zdCBpY29uID0gZWxlbWVudC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1idXR0b24tMDMyLWljb25dJyk7XG4gICAgaWYgKCF0ZXh0KSByZXR1cm47XG5cbiAgICBjb25zdCBzcGxpdFRleHQgPSBuZXcgU3BsaXRUZXh0KHRleHQsIHtcbiAgICAgIHR5cGU6ICdjaGFycycsXG4gICAgICB0YWc6ICdzcGFuJyxcbiAgICAgIGNoYXJzQ2xhc3M6ICdidXR0b24tMDMyX19zcGxpdC1jaGFyJyxcbiAgICAgIHByb3BJbmRleDogdHJ1ZSxcbiAgICB9KTtcblxuICAgIHdpbmRvdy5wYWdlQ2xlYW51cEZ1bmN0aW9ucy5hZGQoKCkgPT4gc3BsaXRUZXh0LnJldmVydCgpKTtcbiAgICBnc2FwLnNldChzcGxpdFRleHQuY2hhcnMsIHsgZGlzcGxheTogJ2lubGluZS1ibG9jaycgfSk7XG5cbiAgICBpZiAoIWljb24pIHJldHVybjtcblxuICAgIGNvbnN0IGNoYXJDb3VudCA9IHNwbGl0VGV4dC5jaGFycz8ubGVuZ3RoID8/IDA7XG4gICAgY29uc3QgaWNvbklzQmVmb3JlVGV4dCA9ICEhKGljb24uY29tcGFyZURvY3VtZW50UG9zaXRpb24odGV4dCkgJiBOb2RlLkRPQ1VNRU5UX1BPU0lUSU9OX0ZPTExPV0lORyk7XG4gICAgY29uc3QgaW5kZXggPSBpY29uSXNCZWZvcmVUZXh0ID8gMCA6IGNoYXJDb3VudCArIDE7XG5cbiAgICBpY29uLnN0eWxlLnNldFByb3BlcnR5KCctLWluZGV4JywgaW5kZXgpO1xuICAgIGVsZW1lbnQuc3R5bGUuc2V0UHJvcGVydHkoJy0tYnV0dG9uLTAzMi1pbmRleC1vZmZzZXQnLCAnMCcpO1xuICB9KTtcblxuXG59XG5cbmZ1bmN0aW9uIGluaXROdW1iZXJPZG9tZXRlcihjb250YWluZXIgPSBkb2N1bWVudCkge1xuICBjb25zdCBwcmVmZXJzUmVkdWNlZE1vdGlvbiA9IHdpbmRvdy5tYXRjaE1lZGlhKCcocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogcmVkdWNlKScpLm1hdGNoZXNcbiAgY29uc3QgaW5pdEZsYWcgPSAnZGF0YS1vZG9tZXRlci1pbml0aWFsaXplZCdcbiAgY29uc3QgYWN0aXZlVHdlZW5zID0gbmV3IFdlYWtNYXAoKVxuXG4gIC8vIENvbmZpZ3VyYXRpb25cbiAgY29uc3QgZGVmYXVsdHMgPSB7XG4gICAgZHVyYXRpb246IDEuOCxcbiAgICBlYXNlOiAnZWFzZS1pbi1vdXQnLFxuICAgIGVsZW1lbnRTdGFnZ2VyOiAwLjQsXG4gICAgZGlnaXRTdGFnZ2VyOiAwLjA4LFxuICAgIHJldmVhbER1cmF0aW9uOiAxLjI1LFxuICAgIHJldmVhbEVhc2U6ICdlYXNlLXRyYW5zaXRpb24nLFxuICAgIHRyaWdnZXJTdGFydDogJ3RvcCA4MCUnLFxuICAgIHN0YWdnZXJPcmRlcjogJ2xlZnQnLFxuICAgIGRpZ2l0Q3ljbGVzOiAzXG4gIH1cblxuICAvLyBTY3JvbGwtdHJpZ2dlcmVkIGdyb3Vwc1xuICBjb250YWluZXIucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtb2RvbWV0ZXItZ3JvdXBdJykuZm9yRWFjaChncm91cCA9PiB7XG4gICAgaWYgKGdyb3VwLmhhc0F0dHJpYnV0ZShpbml0RmxhZykpIHJldHVyblxuICAgIGdyb3VwLnNldEF0dHJpYnV0ZShpbml0RmxhZywgJycpXG5cbiAgICBjb25zdCBlbGVtZW50cyA9IEFycmF5LmZyb20oZ3JvdXAucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtb2RvbWV0ZXItZWxlbWVudF0nKSlcbiAgICBpZiAoIWVsZW1lbnRzLmxlbmd0aCB8fCBwcmVmZXJzUmVkdWNlZE1vdGlvbikgcmV0dXJuXG5cbiAgICBjb25zdCBzdGFnZ2VyT3JkZXIgPSBncm91cC5nZXRBdHRyaWJ1dGUoJ2RhdGEtb2RvbWV0ZXItc3RhZ2dlci1vcmRlcicpIHx8IGRlZmF1bHRzLnN0YWdnZXJPcmRlclxuICAgIGNvbnN0IHRyaWdnZXJTdGFydCA9IGdyb3VwLmdldEF0dHJpYnV0ZSgnZGF0YS1vZG9tZXRlci10cmlnZ2VyLXN0YXJ0JykgfHwgZGVmYXVsdHMudHJpZ2dlclN0YXJ0XG4gICAgY29uc3QgZWxlbWVudFN0YWdnZXIgPSBwYXJzZUZsb2F0KGdyb3VwLmdldEF0dHJpYnV0ZSgnZGF0YS1vZG9tZXRlci1zdGFnZ2VyJykpIHx8IGRlZmF1bHRzLmVsZW1lbnRTdGFnZ2VyXG5cbiAgICBjb25zdCBlbGVtZW50RGF0YSA9IGVsZW1lbnRzLm1hcChlbCA9PiB7XG4gICAgICBjb25zdCBvcmlnaW5hbFRleHQgPSBlbC50ZXh0Q29udGVudC50cmltKClcbiAgICAgIGNvbnN0IGhhc0V4cGxpY2l0U3RhcnQgPSBlbC5oYXNBdHRyaWJ1dGUoJ2RhdGEtb2RvbWV0ZXItc3RhcnQnKVxuICAgICAgY29uc3Qgc3RhcnRWYWx1ZSA9IHBhcnNlRmxvYXQoZWwuZ2V0QXR0cmlidXRlKCdkYXRhLW9kb21ldGVyLXN0YXJ0JykpIHx8IDBcbiAgICAgIGNvbnN0IGR1cmF0aW9uID0gcGFyc2VGbG9hdChlbC5nZXRBdHRyaWJ1dGUoJ2RhdGEtb2RvbWV0ZXItZHVyYXRpb24nKSkgfHwgZGVmYXVsdHMuZHVyYXRpb25cbiAgICAgIGNvbnN0IHN0ZXAgPSBnZXRMaW5lSGVpZ2h0UmF0aW8oZWwpXG5cbiAgICAgIGxldCBzZWdtZW50cyA9IHBhcnNlU2VnbWVudHMob3JpZ2luYWxUZXh0KVxuICAgICAgc2VnbWVudHMgPSBtYXBTdGFydERpZ2l0cyhzZWdtZW50cywgc3RhcnRWYWx1ZSlcbiAgICAgIHNlZ21lbnRzID0gbWFya0hpZGRlblNlZ21lbnRzKHNlZ21lbnRzLCBzdGFydFZhbHVlKVxuXG4gICAgICBjb25zdCBncm93ID0gc2hvdWxkR3JvdyhlbCwgaGFzRXhwbGljaXRTdGFydCwgc3RhcnRWYWx1ZSwgc2VnbWVudHMpXG4gICAgICBjb25zdCB7IHJvbGxlcnMsIHJldmVhbEVscyB9ID0gYnVpbGRSb2xsZXJET00oZWwsIHNlZ21lbnRzLCBzdGVwLCBncm93KVxuXG4gICAgICBjb25zdCBmb250U2l6ZSA9IHBhcnNlRmxvYXQoZ2V0Q29tcHV0ZWRTdHlsZShlbCkuZm9udFNpemUpXG4gICAgICBjb25zdCByZXZlYWxEYXRhID0gcmV2ZWFsRWxzLm1hcChyZXZlYWxFbCA9PiB7XG4gICAgICAgIGNvbnN0IHdpZHRoRW0gPSByZXZlYWxFbC5vZmZzZXRXaWR0aCAvIGZvbnRTaXplXG4gICAgICAgIGdzYXAuc2V0KHJldmVhbEVsLCB7IHdpZHRoOiAwLCBvdmVyZmxvdzogJ2hpZGRlbicgfSlcbiAgICAgICAgcmV0dXJuIHsgZWw6IHJldmVhbEVsLCB3aWR0aEVtIH1cbiAgICAgIH0pXG5cbiAgICAgIHJldHVybiB7IGVsLCByb2xsZXJzLCBkdXJhdGlvbiwgc3RlcCwgcmV2ZWFsRGF0YSwgb3JpZ2luYWxUZXh0IH1cbiAgICB9KVxuXG4gICAgY29uc3Qgb3JkZXJlZCA9IGFwcGx5U3RhZ2dlck9yZGVyKGVsZW1lbnREYXRhLCBzdGFnZ2VyT3JkZXIpXG5cbiAgICBjb25zdCB0bCA9IGdzYXAudGltZWxpbmUoe1xuICAgICAgc2Nyb2xsVHJpZ2dlcjoge1xuICAgICAgICB0cmlnZ2VyOiBncm91cCxcbiAgICAgICAgc3RhcnQ6IHRyaWdnZXJTdGFydCxcbiAgICAgICAgb25jZTogdHJ1ZVxuICAgICAgfSxcbiAgICAgIG9uQ29tcGxldGUoKSB7XG4gICAgICAgIGVsZW1lbnREYXRhLmZvckVhY2goKHsgZWwsIG9yaWdpbmFsVGV4dCwgc3RlcCB9KSA9PiB7XG4gICAgICAgICAgY2xlYW51cEVsZW1lbnQoZWwsIG9yaWdpbmFsVGV4dClcbiAgICAgICAgfSlcbiAgICAgIH1cbiAgICB9KVxuXG4gICAgb3JkZXJlZC5mb3JFYWNoKChkYXRhLCBvcmRlcklkeCkgPT4ge1xuICAgICAgY29uc3QgeyByb2xsZXJzLCBkdXJhdGlvbiwgc3RlcCwgcmV2ZWFsRGF0YSB9ID0gZGF0YVxuICAgICAgY29uc3Qgb2Zmc2V0ID0gb3JkZXJJZHggKiBlbGVtZW50U3RhZ2dlclxuXG4gICAgICByZXZlYWxEYXRhLmZvckVhY2goKHsgZWwsIHdpZHRoRW0gfSkgPT4ge1xuICAgICAgICB0bC50byhlbCwge1xuICAgICAgICAgIHdpZHRoOiB3aWR0aEVtICsgJ2VtJyxcbiAgICAgICAgICBvcGFjaXR5OiAxLFxuICAgICAgICAgIGR1cmF0aW9uOiBkZWZhdWx0cy5yZXZlYWxEdXJhdGlvbixcbiAgICAgICAgICBlYXNlOiBkZWZhdWx0cy5yZXZlYWxFYXNlXG4gICAgICAgIH0sIG9mZnNldClcbiAgICAgIH0pXG5cbiAgICAgIHJvbGxlcnMuZm9yRWFjaCgoeyByb2xsZXIsIHRhcmdldFBvcyB9LCBkaWdpdElkeCkgPT4ge1xuICAgICAgICBjb25zdCByZXZlcnNlZElkeCA9IHJvbGxlcnMubGVuZ3RoIC0gMSAtIGRpZ2l0SWR4XG4gICAgICAgIHRsLnRvKHJvbGxlciwge1xuICAgICAgICAgIHk6IC10YXJnZXRQb3MgKiBzdGVwICsgJ2VtJyxcbiAgICAgICAgICBkdXJhdGlvbixcbiAgICAgICAgICBlYXNlOiBkZWZhdWx0cy5lYXNlLFxuICAgICAgICAgIGZvcmNlM0Q6IHRydWVcbiAgICAgICAgfSwgb2Zmc2V0ICsgcmV2ZXJzZWRJZHggKiBkZWZhdWx0cy5kaWdpdFN0YWdnZXIpXG4gICAgICB9KVxuICAgIH0pXG4gIH0pXG5cbiAgLy8gUHJvZ3JhbW1hdGljIHVwZGF0ZSAob3B0aW9uYWwgYWRkLW9uKVxuICByZXR1cm4gZnVuY3Rpb24gdXBkYXRlT2RvbWV0ZXIoZWwsIG5ld1RleHQsIG9wdGlvbnMgPSB7fSkge1xuICAgIGNvbnN0IGN1cnJlbnRUZXh0ID0gZWwudGV4dENvbnRlbnQudHJpbSgpXG4gICAgaWYgKGN1cnJlbnRUZXh0ID09PSBuZXdUZXh0KSByZXR1cm5cblxuICAgIGNvbnN0IGR1cmF0aW9uID0gb3B0aW9ucy5kdXJhdGlvbiB8fCBkZWZhdWx0cy5kdXJhdGlvblxuICAgIGNvbnN0IGVhc2UgPSBvcHRpb25zLmVhc2UgfHwgZGVmYXVsdHMuZWFzZVxuICAgIGNvbnN0IHN0ZXAgPSBnZXRMaW5lSGVpZ2h0UmF0aW8oZWwpXG5cbiAgICAvLyBLaWxsIGFueSBydW5uaW5nIGFuaW1hdGlvbiBhbmQgY2xlYXIgaXRzIGlubGluZSBzdHlsZSBsb2Nrc1xuICAgIGNvbnN0IGV4aXN0aW5nID0gYWN0aXZlVHdlZW5zLmdldChlbClcbiAgICBpZiAoZXhpc3RpbmcpIHtcbiAgICAgIGV4aXN0aW5nLmtpbGwoKVxuICAgICAgZ3NhcC5zZXQoZWwsIHsgY2xlYXJQcm9wczogJ3dpZHRoLG92ZXJmbG93JyB9KVxuICAgIH1cblxuICAgIC8vIE1lYXN1cmUgY3VycmVudCB3aWR0aCBiZWZvcmUgcmVidWlsZGluZyAoaW4gZW0gZm9yIHJlc3BvbnNpdmUgc2NhbGluZylcbiAgICBjb25zdCBmb250U2l6ZSA9IHBhcnNlRmxvYXQoZ2V0Q29tcHV0ZWRTdHlsZShlbCkuZm9udFNpemUpXG4gICAgY29uc3Qgb2xkV2lkdGhFbSA9IGVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpLndpZHRoIC8gZm9udFNpemVcblxuICAgIC8vIFBhcnNlIGN1cnJlbnQgdGV4dCBhcyBzdGFydCwgbmV3IHRleHQgYXMgZW5kXG4gICAgY29uc3Qgc3RhcnRTZWdtZW50cyA9IHBhcnNlU2VnbWVudHMoY3VycmVudFRleHQpXG4gICAgY29uc3Qgc3RhcnREaWdpdHNTdHIgPSBzdGFydFNlZ21lbnRzXG4gICAgICAuZmlsdGVyKHMgPT4gcy50eXBlID09PSAnZGlnaXQnKVxuICAgICAgLm1hcChzID0+IHMuY2hhcilcbiAgICAgIC5qb2luKCcnKVxuICAgIGNvbnN0IHN0YXJ0VmFsdWUgPSBwYXJzZUludChzdGFydERpZ2l0c1N0ciwgMTApIHx8IDBcblxuICAgIGxldCBzZWdtZW50cyA9IHBhcnNlU2VnbWVudHMobmV3VGV4dClcbiAgICBzZWdtZW50cyA9IG1hcFN0YXJ0RGlnaXRzKHNlZ21lbnRzLCBzdGFydFZhbHVlKVxuICAgIHNlZ21lbnRzID0gbWFya0hpZGRlblNlZ21lbnRzKHNlZ21lbnRzLCBzdGFydFZhbHVlKVxuICAgIGNvbnN0IHsgcm9sbGVycywgcmV2ZWFsRWxzIH0gPSBidWlsZFJvbGxlckRPTShlbCwgc2VnbWVudHMsIHN0ZXAsIHRydWUpXG5cbiAgICAvLyBNZWFzdXJlIG5ldyBuYXR1cmFsIHdpZHRoIChpbiBlbSlcbiAgICBjb25zdCBuZXdXaWR0aEVtID0gZWwuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkud2lkdGggLyBmb250U2l6ZVxuICAgIGNvbnN0IHdpZHRoQ2hhbmdlZCA9IE1hdGguYWJzKG9sZFdpZHRoRW0gLSBuZXdXaWR0aEVtKSA+IDAuMDFcblxuICAgIC8vIExvY2sgdG8gb2xkIHdpZHRoIGZvciBzbW9vdGggdHJhbnNpdGlvblxuICAgIGlmICh3aWR0aENoYW5nZWQpIHtcbiAgICAgIGdzYXAuc2V0KGVsLCB7IHdpZHRoOiBvbGRXaWR0aEVtICsgJ2VtJywgb3ZlcmZsb3c6ICdoaWRkZW4nIH0pXG4gICAgfVxuXG4gICAgY29uc3QgdGwgPSBnc2FwLnRpbWVsaW5lKHtcbiAgICAgIG9uQ29tcGxldGUoKSB7XG4gICAgICAgIGNsZWFudXBFbGVtZW50KGVsLCBuZXdUZXh0KVxuICAgICAgICBhY3RpdmVUd2VlbnMuZGVsZXRlKGVsKVxuICAgICAgfVxuICAgIH0pXG4gICAgYWN0aXZlVHdlZW5zLnNldChlbCwgdGwpXG5cbiAgICAvLyBBbmltYXRlIGVsZW1lbnQgd2lkdGhcbiAgICBpZiAod2lkdGhDaGFuZ2VkKSB7XG4gICAgICB0bC50byhlbCwge1xuICAgICAgICB3aWR0aDogbmV3V2lkdGhFbSArICdlbScsXG4gICAgICAgIGR1cmF0aW9uOiBkZWZhdWx0cy5yZXZlYWxEdXJhdGlvbixcbiAgICAgICAgZWFzZTogZGVmYXVsdHMucmV2ZWFsRWFzZVxuICAgICAgfSwgMClcbiAgICB9XG5cbiAgICAvLyBGYWRlIGluIGhpZGRlbiBzdGF0aWNzXG4gICAgcmV2ZWFsRWxzLmZvckVhY2gocmV2ZWFsRWwgPT4ge1xuICAgICAgaWYgKHJldmVhbEVsLmdldEF0dHJpYnV0ZSgnZGF0YS1vZG9tZXRlci1wYXJ0JykgPT09ICdzdGF0aWMnKSB7XG4gICAgICAgIHRsLnRvKHJldmVhbEVsLCB7IG9wYWNpdHk6IDEsIGR1cmF0aW9uOiAwLjIgfSwgMClcbiAgICAgIH1cbiAgICB9KVxuXG4gICAgLy8gUm9sbCBkaWdpdHNcbiAgICByb2xsZXJzLmZvckVhY2goKHsgcm9sbGVyLCB0YXJnZXRQb3MgfSwgZGlnaXRJZHgpID0+IHtcbiAgICAgIGNvbnN0IHJldmVyc2VkSWR4ID0gcm9sbGVycy5sZW5ndGggLSAxIC0gZGlnaXRJZHhcbiAgICAgIHRsLnRvKHJvbGxlciwge1xuICAgICAgICB5OiAtdGFyZ2V0UG9zICogc3RlcCArICdlbScsXG4gICAgICAgIGR1cmF0aW9uLFxuICAgICAgICBlYXNlLFxuICAgICAgICBmb3JjZTNEOiB0cnVlXG4gICAgICB9LCByZXZlcnNlZElkeCAqIGRlZmF1bHRzLmRpZ2l0U3RhZ2dlcilcbiAgICB9KVxuICB9XG5cbiAgLy8gSGVscGVyc1xuICBmdW5jdGlvbiBnZXRMaW5lSGVpZ2h0UmF0aW8oZWwpIHtcbiAgICBjb25zdCBjcyA9IGdldENvbXB1dGVkU3R5bGUoZWwpXG4gICAgY29uc3QgbGggPSBjcy5saW5lSGVpZ2h0XG4gICAgaWYgKGxoID09PSAnbm9ybWFsJykgcmV0dXJuIDEuMlxuICAgIHJldHVybiBwYXJzZUZsb2F0KGxoKSAvIHBhcnNlRmxvYXQoY3MuZm9udFNpemUpXG4gIH1cblxuICBmdW5jdGlvbiBwYXJzZVNlZ21lbnRzKHRleHQpIHtcbiAgICByZXR1cm4gWy4uLnRleHRdLm1hcChjaGFyID0+ICh7XG4gICAgICB0eXBlOiAvXFxkLy50ZXN0KGNoYXIpID8gJ2RpZ2l0JyA6ICdzdGF0aWMnLFxuICAgICAgY2hhclxuICAgIH0pKVxuICB9XG5cbiAgZnVuY3Rpb24gbWFwU3RhcnREaWdpdHMoc2VnbWVudHMsIHN0YXJ0VmFsdWUpIHtcbiAgICBjb25zdCBkaWdpdFNsb3RzID0gc2VnbWVudHMuZmlsdGVyKHMgPT4gcy50eXBlID09PSAnZGlnaXQnKVxuICAgIGNvbnN0IHBhZGRlZCA9IFN0cmluZyhNYXRoLmZsb29yKE1hdGguYWJzKHN0YXJ0VmFsdWUpKSlcbiAgICAgIC5wYWRTdGFydChkaWdpdFNsb3RzLmxlbmd0aCwgJzAnKVxuICAgICAgLnNsaWNlKC1kaWdpdFNsb3RzLmxlbmd0aClcbiAgICBsZXQgZGkgPSAwXG4gICAgcmV0dXJuIHNlZ21lbnRzLm1hcChzID0+XG4gICAgICBzLnR5cGUgPT09ICdkaWdpdCdcbiAgICAgICAgPyB7IC4uLnMsIHN0YXJ0RGlnaXQ6IHBhcnNlSW50KHBhZGRlZFtkaSsrXSwgMTApIH1cbiAgICAgICAgOiBzXG4gICAgKVxuICB9XG5cbiAgZnVuY3Rpb24gbWFya0hpZGRlblNlZ21lbnRzKHNlZ21lbnRzLCBzdGFydFZhbHVlKSB7XG4gICAgY29uc3QgdG90YWxEaWdpdHMgPSBzZWdtZW50cy5maWx0ZXIocyA9PiBzLnR5cGUgPT09ICdkaWdpdCcpLmxlbmd0aFxuICAgIGNvbnN0IGFic1N0YXJ0ID0gTWF0aC5mbG9vcihNYXRoLmFicyhzdGFydFZhbHVlKSlcbiAgICBjb25zdCBzdGFydERpZ2l0Q291bnQgPSBhYnNTdGFydCA9PT0gMCA/IDEgOiBTdHJpbmcoYWJzU3RhcnQpLmxlbmd0aFxuICAgIGNvbnN0IGxlYWRpbmdaZXJvcyA9IE1hdGgubWF4KDAsIHRvdGFsRGlnaXRzIC0gc3RhcnREaWdpdENvdW50KVxuICAgIGlmIChsZWFkaW5nWmVyb3MgPT09IDApIHJldHVybiBzZWdtZW50c1xuICAgIGxldCBkaWdpdHNTZWVuID0gMFxuICAgIGxldCBmaXJzdERpZ2l0U2VlbiA9IGZhbHNlXG4gICAgbGV0IHByZXZEaWdpdEhpZGRlbiA9IGZhbHNlXG4gICAgcmV0dXJuIHNlZ21lbnRzLm1hcChzZWcgPT4ge1xuICAgICAgaWYgKHNlZy50eXBlID09PSAnZGlnaXQnKSB7XG4gICAgICAgIGZpcnN0RGlnaXRTZWVuID0gdHJ1ZVxuICAgICAgICBjb25zdCBoaWRkZW4gPSBkaWdpdHNTZWVuIDwgbGVhZGluZ1plcm9zXG4gICAgICAgIHByZXZEaWdpdEhpZGRlbiA9IGhpZGRlblxuICAgICAgICBkaWdpdHNTZWVuKytcbiAgICAgICAgcmV0dXJuIHsgLi4uc2VnLCBoaWRkZW4gfVxuICAgICAgfVxuICAgICAgY29uc3QgaGlkZGVuID0gZmlyc3REaWdpdFNlZW4gJiYgcHJldkRpZ2l0SGlkZGVuXG4gICAgICByZXR1cm4geyAuLi5zZWcsIGhpZGRlbiB9XG4gICAgfSlcbiAgfVxuXG4gIGZ1bmN0aW9uIHNob3VsZEdyb3coZWwsIGhhc0V4cGxpY2l0U3RhcnQsIHN0YXJ0VmFsdWUsIHNlZ21lbnRzKSB7XG4gICAgaWYgKGVsLmhhc0F0dHJpYnV0ZSgnZGF0YS1vZG9tZXRlci1ncm93JykpIHtcbiAgICAgIHJldHVybiBlbC5nZXRBdHRyaWJ1dGUoJ2RhdGEtb2RvbWV0ZXItZ3JvdycpICE9PSAnZmFsc2UnXG4gICAgfVxuICAgIGlmICghaGFzRXhwbGljaXRTdGFydCkgcmV0dXJuIGZhbHNlXG4gICAgY29uc3QgYWJzU3RhcnQgPSBNYXRoLmZsb29yKE1hdGguYWJzKHN0YXJ0VmFsdWUpKVxuICAgIGNvbnN0IHN0YXJ0RGlnaXRDb3VudCA9IGFic1N0YXJ0ID09PSAwID8gMSA6IFN0cmluZyhhYnNTdGFydCkubGVuZ3RoXG4gICAgY29uc3QgZW5kRGlnaXRDb3VudCA9IHNlZ21lbnRzLmZpbHRlcihzID0+IHMudHlwZSA9PT0gJ2RpZ2l0JykubGVuZ3RoXG4gICAgcmV0dXJuIHN0YXJ0RGlnaXRDb3VudCA8IGVuZERpZ2l0Q291bnRcbiAgfVxuXG4gIGZ1bmN0aW9uIGJ1aWxkUm9sbGVyRE9NKGVsLCBzZWdtZW50cywgc3RlcCwgZ3Jvdykge1xuICAgIGVsLmlubmVySFRNTCA9ICcnXG4gICAgZWwuc3R5bGUuaGVpZ2h0ID0gJydcbiAgICBjb25zdCByb2xsZXJzID0gW11cbiAgICBjb25zdCByZXZlYWxFbHMgPSBbXVxuICAgIGNvbnN0IHRvdGFsQ2VsbHMgPSAxMCAqIGRlZmF1bHRzLmRpZ2l0Q3ljbGVzXG4gICAgc2VnbWVudHMuZm9yRWFjaChzZWcgPT4ge1xuICAgICAgaWYgKHNlZy50eXBlID09PSAnc3RhdGljJykge1xuICAgICAgICBjb25zdCBzcGFuID0gZG9jdW1lbnQuY3JlYXRlRWxlbWVudCgnc3BhbicpXG4gICAgICAgIHNwYW4uc2V0QXR0cmlidXRlKCdkYXRhLW9kb21ldGVyLXBhcnQnLCAnc3RhdGljJylcbiAgICAgICAgc3Bhbi5zdHlsZS5oZWlnaHQgPSBzdGVwICsgJ2VtJ1xuICAgICAgICBzcGFuLnN0eWxlLmxpbmVIZWlnaHQgPSBzdGVwXG4gICAgICAgIHNwYW4udGV4dENvbnRlbnQgPSBzZWcuY2hhclxuICAgICAgICBlbC5hcHBlbmRDaGlsZChzcGFuKVxuICAgICAgICBpZiAoZ3JvdyAmJiBzZWcuaGlkZGVuKSB7XG4gICAgICAgICAgZ3NhcC5zZXQoc3BhbiwgeyBvcGFjaXR5OiAwIH0pXG4gICAgICAgICAgcmV2ZWFsRWxzLnB1c2goc3BhbilcbiAgICAgICAgfVxuICAgICAgICByZXR1cm5cbiAgICAgIH1cbiAgICAgIGNvbnN0IG1hc2sgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJylcbiAgICAgIG1hc2suc2V0QXR0cmlidXRlKCdkYXRhLW9kb21ldGVyLXBhcnQnLCAnbWFzaycpXG4gICAgICBtYXNrLnN0eWxlLmhlaWdodCA9IHN0ZXAgKyAnZW0nXG4gICAgICBtYXNrLnN0eWxlLmxpbmVIZWlnaHQgPSBzdGVwXG4gICAgICBjb25zdCByb2xsZXIgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCdzcGFuJylcbiAgICAgIHJvbGxlci5zZXRBdHRyaWJ1dGUoJ2RhdGEtb2RvbWV0ZXItcGFydCcsICdyb2xsZXInKVxuICAgICAgcm9sbGVyLnN0eWxlLmxpbmVIZWlnaHQgPSBzdGVwXG5cbiAgICAgIGNvbnN0IGRpZ2l0cyA9IFtdXG4gICAgICBmb3IgKGxldCBkID0gMDsgZCA8IHRvdGFsQ2VsbHM7IGQrKykge1xuICAgICAgICBkaWdpdHMucHVzaChkICUgMTApXG4gICAgICB9XG4gICAgICByb2xsZXIudGV4dENvbnRlbnQgPSBkaWdpdHMuam9pbignXFxuJylcbiAgICAgIG1hc2suYXBwZW5kQ2hpbGQocm9sbGVyKVxuICAgICAgZWwuYXBwZW5kQ2hpbGQobWFzaylcbiAgICAgIGNvbnN0IHN0YXJ0RGlnaXQgPSBzZWcuc3RhcnREaWdpdCB8fCAwXG4gICAgICBjb25zdCBpc1JldmVhbCA9IGdyb3cgJiYgc2VnLmhpZGRlblxuICAgICAgZ3NhcC5zZXQocm9sbGVyLCB7IHk6IGlzUmV2ZWFsID8gc3RlcCArICdlbScgOiAtc3RhcnREaWdpdCAqIHN0ZXAgKyAnZW0nIH0pXG4gICAgICBjb25zdCBlbmREaWdpdCA9IHBhcnNlSW50KHNlZy5jaGFyLCAxMClcbiAgICAgIGNvbnN0IHRhcmdldFBvcyA9IGVuZERpZ2l0ID4gc3RhcnREaWdpdCA/IGVuZERpZ2l0IDogMTAgKyBlbmREaWdpdFxuICAgICAgcm9sbGVycy5wdXNoKHsgcm9sbGVyLCB0YXJnZXRQb3MgfSlcbiAgICAgIGlmIChpc1JldmVhbCkgcmV2ZWFsRWxzLnB1c2gobWFzaylcbiAgICB9KVxuICAgIHJldHVybiB7IHJvbGxlcnMsIHJldmVhbEVscyB9XG4gIH1cblxuICBmdW5jdGlvbiBjbGVhbnVwRWxlbWVudChlbCwgb3JpZ2luYWxUZXh0KSB7XG4gICAgZWwuc3R5bGUub3ZlcmZsb3cgPSAnJ1xuICAgIGVsLnN0eWxlLmhlaWdodCA9ICcnXG5cbiAgICAvLyBSZW1vdmUgcm9sbGVycywgc2V0IGZpbmFsIGRpZ2l0LCBjbGVhciBpbmxpbmUgYmxvYXQgKGJ1dCBwcmVzZXJ2ZSB3aWR0aClcbiAgICBjb25zdCBkaWdpdHMgPSBbLi4ub3JpZ2luYWxUZXh0XS5maWx0ZXIoYyA9PiAvXFxkLy50ZXN0KGMpKVxuICAgIGxldCBkaSA9IDBcblxuICAgIGVsLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLW9kb21ldGVyLXBhcnQ9XCJtYXNrXCJdJykuZm9yRWFjaChtYXNrID0+IHtcbiAgICAgIGNvbnN0IHJvbGxlciA9IG1hc2sucXVlcnlTZWxlY3RvcignW2RhdGEtb2RvbWV0ZXItcGFydD1cInJvbGxlclwiXScpXG4gICAgICBpZiAocm9sbGVyKSByb2xsZXIucmVtb3ZlKClcbiAgICAgIG1hc2sudGV4dENvbnRlbnQgPSBkaWdpdHNbZGkrK10gfHwgJydcbiAgICAgIG1hc2suc3R5bGUub3BhY2l0eSA9ICcnXG4gICAgICBtYXNrLnN0eWxlLm92ZXJmbG93ID0gJydcbiAgICB9KVxuXG4gICAgZWwucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtb2RvbWV0ZXItcGFydD1cInN0YXRpY1wiXScpLmZvckVhY2goc3RhdCA9PiB7XG4gICAgICBzdGF0LnN0eWxlLm9wYWNpdHkgPSAnJ1xuICAgIH0pXG4gIH1cblxuICBmdW5jdGlvbiByZWNhbGNPblJlc2l6ZSgpIHtcbiAgICBjb250YWluZXIucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtb2RvbWV0ZXItZWxlbWVudF0nKS5mb3JFYWNoKGVsID0+IHtcbiAgICAgIC8vIEZvcmNlLWNvbXBsZXRlIGFueSBydW5uaW5nIHByb2dyYW1tYXRpYyBhbmltYXRpb25cbiAgICAgIGNvbnN0IHJ1bm5pbmcgPSBhY3RpdmVUd2VlbnMuZ2V0KGVsKVxuICAgICAgaWYgKHJ1bm5pbmcpIHtcbiAgICAgICAgcnVubmluZy5wcm9ncmVzcygxKVxuICAgICAgICBhY3RpdmVUd2VlbnMuZGVsZXRlKGVsKVxuICAgICAgfVxuXG4gICAgICBjb25zdCBoYXNSb2xsZXJzID0gZWwucXVlcnlTZWxlY3RvcignW2RhdGEtb2RvbWV0ZXItcGFydD1cInJvbGxlclwiXScpXG5cbiAgICAgIGlmIChoYXNSb2xsZXJzKSB7XG4gICAgICAgIC8vIFByZS10cmlnZ2VyZWQ6IHJlY2FsY3VsYXRlIHN0ZXAtYmFzZWQgaW5saW5lIHN0eWxlc1xuICAgICAgICBjb25zdCBzdGVwID0gZ2V0TGluZUhlaWdodFJhdGlvKGVsKVxuICAgICAgICBlbC5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1vZG9tZXRlci1wYXJ0PVwibWFza1wiXScpLmZvckVhY2gobWFzayA9PiB7XG4gICAgICAgICAgbWFzay5zdHlsZS5oZWlnaHQgPSBzdGVwICsgJ2VtJ1xuICAgICAgICAgIG1hc2suc3R5bGUubGluZUhlaWdodCA9IHN0ZXBcbiAgICAgICAgfSlcbiAgICAgICAgZWwucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtb2RvbWV0ZXItcGFydD1cInJvbGxlclwiXScpLmZvckVhY2gocm9sbGVyID0+IHtcbiAgICAgICAgICByb2xsZXIuc3R5bGUubGluZUhlaWdodCA9IHN0ZXBcbiAgICAgICAgfSlcbiAgICAgICAgZWwucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtb2RvbWV0ZXItcGFydD1cInN0YXRpY1wiXScpLmZvckVhY2goc3RhdCA9PiB7XG4gICAgICAgICAgc3RhdC5zdHlsZS5saW5lSGVpZ2h0ID0gc3RlcFxuICAgICAgICB9KVxuICAgICAgfVxuICAgICAgLy8gQ29tcGxldGVkIGVsZW1lbnRzOiB3aWR0aCBpcyBlbS1iYXNlZCwgc2NhbGVzIGF1dG9tYXRpY2FsbHksIGRvbid0IHRvdWNoXG4gICAgfSlcbiAgICBTY3JvbGxUcmlnZ2VyLnJlZnJlc2goKVxuICB9XG5cbiAgbGV0IHJlc2l6ZVRpbWVyXG4gIGxldCBsYXN0V2lkdGggPSB3aW5kb3cuaW5uZXJXaWR0aFxuICB3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigncmVzaXplJywgKCkgPT4ge1xuICAgIGNsZWFyVGltZW91dChyZXNpemVUaW1lcilcbiAgICByZXNpemVUaW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKHdpbmRvdy5pbm5lcldpZHRoID09PSBsYXN0V2lkdGgpIHJldHVyblxuICAgICAgbGFzdFdpZHRoID0gd2luZG93LmlubmVyV2lkdGhcbiAgICAgIHJlY2FsY09uUmVzaXplKClcbiAgICB9LCAyNTApXG4gIH0pXG5cbiAgZnVuY3Rpb24gYXBwbHlTdGFnZ2VyT3JkZXIoaXRlbXMsIG9yZGVyKSB7XG4gICAgY29uc3QgYXJyID0gWy4uLml0ZW1zXVxuICAgIGlmIChvcmRlciA9PT0gJ3JpZ2h0JykgcmV0dXJuIGFyci5yZXZlcnNlKClcbiAgICBpZiAob3JkZXIgPT09ICdyYW5kb20nKSByZXR1cm4gc2h1ZmZsZUFycmF5KGFycilcbiAgICByZXR1cm4gYXJyXG4gIH1cblxuICBmdW5jdGlvbiBzaHVmZmxlQXJyYXkoYXJyKSB7XG4gICAgZm9yIChsZXQgaSA9IGFyci5sZW5ndGggLSAxOyBpID4gMDsgaS0tKSB7XG4gICAgICBjb25zdCBqID0gTWF0aC5mbG9vcihNYXRoLnJhbmRvbSgpICogKGkgKyAxKSlcbiAgICAgICAgO1thcnJbaV0sIGFycltqXV0gPSBbYXJyW2pdLCBhcnJbaV1dXG4gICAgfVxuICAgIHJldHVybiBhcnJcbiAgfVxufVxuXG5mdW5jdGlvbiBpbml0QW5hbG9nQ2xvY2soY29udGFpbmVyID0gZG9jdW1lbnQpIHtcbiAgY29uc3QgY2xvY2tzID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWFuYWxvZy1jbG9jay1pbml0XScpO1xuICBpZiAoIWNsb2Nrcy5sZW5ndGgpIHJldHVybjtcblxuICBjb25zdCBkZWZhdWx0VGltZXpvbmUgPSAnQW1lcmljYS9Ub3JvbnRvJztcblxuICBjbG9ja3MuZm9yRWFjaCgoY2xvY2spID0+IHtcbiAgICBjb25zdCB0aW1lem9uZSA9IGNsb2NrLmdldEF0dHJpYnV0ZSgnZGF0YS1hbmFsb2ctY2xvY2staW5pdCcpIHx8IGRlZmF1bHRUaW1lem9uZTtcbiAgICBjb25zdCBob3VySGFuZCA9IGNsb2NrLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWFuYWxvZy1jbG9jay1ob3VyXScpO1xuICAgIGNvbnN0IG1pbnV0ZUhhbmQgPSBjbG9jay5xdWVyeVNlbGVjdG9yKCdbZGF0YS1hbmFsb2ctY2xvY2stbWludXRlXScpO1xuICAgIGNvbnN0IHNlY29uZEhhbmQgPSBjbG9jay5xdWVyeVNlbGVjdG9yKCdbZGF0YS1hbmFsb2ctY2xvY2stc2Vjb25kXScpO1xuXG4gICAgY29uc3QgZm9ybWF0dGVyID0gbmV3IEludGwuRGF0ZVRpbWVGb3JtYXQoJ2VuLVVTJywge1xuICAgICAgdGltZVpvbmU6IHRpbWV6b25lLFxuICAgICAgaG91cjogJzItZGlnaXQnLFxuICAgICAgbWludXRlOiAnMi1kaWdpdCcsXG4gICAgICBzZWNvbmQ6ICcyLWRpZ2l0JyxcbiAgICAgIGhvdXIxMjogZmFsc2VcbiAgICB9KTtcblxuICAgIGxldCBmcmFtZUlkO1xuICAgIGxldCBzdG9wcGVkID0gZmFsc2U7XG4gICAgbGV0IHByZXZpb3VzU2Vjb25kO1xuICAgIGxldCBzZWNvbmRSb3RhdGlvbjtcblxuICAgIGZ1bmN0aW9uIHVwZGF0ZUNsb2NrKCkge1xuICAgICAgaWYgKHN0b3BwZWQpIHJldHVybjtcbiAgICAgIGNvbnN0IG5vdyA9IG5ldyBEYXRlKCk7XG4gICAgICBjb25zdCBwYXJ0cyA9IE9iamVjdC5mcm9tRW50cmllcyhcbiAgICAgICAgZm9ybWF0dGVyLmZvcm1hdFRvUGFydHMobm93KS5tYXAoKHBhcnQpID0+IFtwYXJ0LnR5cGUsIHBhcnQudmFsdWVdKVxuICAgICAgKTtcblxuICAgICAgY29uc3QgaG91cnMgPSBOdW1iZXIocGFydHMuaG91cik7XG4gICAgICBjb25zdCBtaW51dGVzID0gTnVtYmVyKHBhcnRzLm1pbnV0ZSk7XG4gICAgICBjb25zdCBzZWNvbmRzID0gTnVtYmVyKHBhcnRzLnNlY29uZCk7XG4gICAgICBjb25zdCBtaWxsaXNlY29uZHMgPSBub3cuZ2V0TWlsbGlzZWNvbmRzKCk7XG5cbiAgICAgIGNvbnN0IHNtb290aFNlY29uZHMgPSBzZWNvbmRzICsgbWlsbGlzZWNvbmRzIC8gMTAwMDtcbiAgICAgIGNvbnN0IHNtb290aE1pbnV0ZXMgPSBtaW51dGVzICsgc21vb3RoU2Vjb25kcyAvIDYwO1xuICAgICAgY29uc3Qgc21vb3RoSG91cnMgPSAoaG91cnMgJSAxMikgKyBzbW9vdGhNaW51dGVzIC8gNjA7XG5cbiAgICAgIGlmIChob3VySGFuZCkgaG91ckhhbmQuc3R5bGUudHJhbnNmb3JtID0gYHJvdGF0ZSgke3Ntb290aEhvdXJzICogMzB9ZGVnKWA7XG4gICAgICBpZiAobWludXRlSGFuZCkgbWludXRlSGFuZC5zdHlsZS50cmFuc2Zvcm0gPSBgcm90YXRlKCR7c21vb3RoTWludXRlcyAqIDZ9ZGVnKWA7XG5cbiAgICAgIGlmIChzZWNvbmRIYW5kICYmIHNlY29uZHMgIT09IHByZXZpb3VzU2Vjb25kKSB7XG4gICAgICAgIGlmIChwcmV2aW91c1NlY29uZCA9PT0gdW5kZWZpbmVkKSB7XG4gICAgICAgICAgc2Vjb25kUm90YXRpb24gPSBzZWNvbmRzICogNjtcbiAgICAgICAgICBzZWNvbmRIYW5kLnN0eWxlLnRyYW5zaXRpb24gPSAnbm9uZSc7XG4gICAgICAgICAgc2Vjb25kSGFuZC5zdHlsZS50cmFuc2Zvcm0gPSBgcm90YXRlKCR7c2Vjb25kUm90YXRpb259ZGVnKWA7XG4gICAgICAgICAgc2Vjb25kSGFuZC5vZmZzZXRIZWlnaHQ7XG4gICAgICAgICAgc2Vjb25kSGFuZC5zdHlsZS50cmFuc2l0aW9uID0gJyc7XG4gICAgICAgIH0gZWxzZSB7XG4gICAgICAgICAgc2Vjb25kUm90YXRpb24gKz0gNjtcbiAgICAgICAgICBzZWNvbmRIYW5kLnN0eWxlLnRyYW5zZm9ybSA9IGByb3RhdGUoJHtzZWNvbmRSb3RhdGlvbn1kZWcpYDtcbiAgICAgICAgfVxuXG4gICAgICAgIHByZXZpb3VzU2Vjb25kID0gc2Vjb25kcztcbiAgICAgIH1cblxuICAgICAgZnJhbWVJZCA9IHJlcXVlc3RBbmltYXRpb25GcmFtZSh1cGRhdGVDbG9jayk7XG4gICAgfVxuXG4gICAgdXBkYXRlQ2xvY2soKTtcbiAgICBjb25zdCBzdG9wID0gKCkgPT4geyBzdG9wcGVkID0gdHJ1ZTsgY2FuY2VsQW5pbWF0aW9uRnJhbWUoZnJhbWVJZCk7IH07XG4gICAgb25QYWdlU3VzcGVuZChzdG9wKTtcbiAgICB3aW5kb3cucGFnZUNsZWFudXBGdW5jdGlvbnMuYWRkKHN0b3ApO1xuICB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGluaXRJbWFnZUN5Y2xlcihjb250YWluZXIsIHtcbiAgaXRlbVNlbGVjdG9yID0gbnVsbCwgICAvLyBvbWl0IGZvciBhIGZsYXQgbGlzdCDigJQgY29udGFpbmVyIGl0c2VsZiBiZWNvbWVzIHRoZSBcIml0ZW1cIlxuICBpbWFnZVNlbGVjdG9yLFxuICBtb2RlID0gXCJzY3JvbGxcIiwgICAgICAgLy8gXCJzY3JvbGxcIiB8IFwiaG92ZXJcIlxuICBpbnRlcnZhbCA9IDUwMCwgICAgICAgIC8vIHNjcm9sbCBtb2RlXG4gIGhvdmVySW50ZXJ2YWwgPSAzNTAsICAgLy8gaG92ZXIgbW9kZVxuICBzdGFydEltbWVkaWF0ZWx5ID0gZmFsc2UsXG59ID0ge30pIHtcbiAgaWYgKCFjb250YWluZXIpIHJldHVybjtcbiAgY29uc3QgaXRlbXMgPSBpdGVtU2VsZWN0b3JcbiAgICA/IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKGl0ZW1TZWxlY3RvcilcbiAgICA6IFtjb250YWluZXJdO1xuXG4gIGlmICghaXRlbXMubGVuZ3RoKSByZXR1cm47XG5cbiAgY29uc3QgbG9vcHMgPSBbXTtcblxuICBpdGVtcy5mb3JFYWNoKChpdGVtKSA9PiB7XG4gICAgY29uc3QgaW1hZ2VzID0gaXRlbS5xdWVyeVNlbGVjdG9yQWxsKGltYWdlU2VsZWN0b3IpO1xuICAgIGlmICghaW1hZ2VzLmxlbmd0aCkgcmV0dXJuO1xuXG4gICAgbGV0IGN1cnJlbnRJbmRleCA9IDA7XG4gICAgbGV0IGN5Y2xlSW50ZXJ2YWw7XG5cbiAgICAvLyBCYXNlIHN0YXRlLiBSdW5zIGluIGV2ZXJ5IG1vZGUsIGluY2x1ZGluZyByZWR1Y2VkIG1vdGlvbiDigJRcbiAgICAvLyB3aXRob3V0IHRoaXMsIGFsbCBpbWFnZXMgc3RhY2sgdmlzaWJsZSBhdCBvbmNlLlxuICAgIGltYWdlcy5mb3JFYWNoKChpbWFnZSwgaW5kZXgpID0+IHtcbiAgICAgIGdzYXAuc2V0KGltYWdlLCB7IG9wYWNpdHk6IGluZGV4ID09PSAwID8gMSA6IDAgfSk7XG4gICAgfSk7XG5cbiAgICBmdW5jdGlvbiBzdGVwKCkge1xuICAgICAgaWYgKGltYWdlcy5sZW5ndGggPD0gMSkgcmV0dXJuO1xuICAgICAgZ3NhcC5zZXQoaW1hZ2VzW2N1cnJlbnRJbmRleF0sIHsgb3BhY2l0eTogMCB9KTtcbiAgICAgIGN1cnJlbnRJbmRleCA9IChjdXJyZW50SW5kZXggKyAxKSAlIGltYWdlcy5sZW5ndGg7XG4gICAgICBnc2FwLnNldChpbWFnZXNbY3VycmVudEluZGV4XSwgeyBvcGFjaXR5OiAxIH0pO1xuICAgIH1cblxuICAgIGZ1bmN0aW9uIHN0YXJ0KHsgaW1tZWRpYXRlID0gZmFsc2UgfSA9IHt9KSB7XG4gICAgICBpZiAoY3ljbGVJbnRlcnZhbCB8fCBpbWFnZXMubGVuZ3RoIDw9IDEpIHJldHVybjtcbiAgICAgIGlmIChpbW1lZGlhdGUpIHN0ZXAoKTtcbiAgICAgIGN5Y2xlSW50ZXJ2YWwgPSBzZXRJbnRlcnZhbChcbiAgICAgICAgc3RlcCxcbiAgICAgICAgbW9kZSA9PT0gXCJob3ZlclwiID8gaG92ZXJJbnRlcnZhbCA6IGludGVydmFsXG4gICAgICApO1xuICAgIH1cblxuICAgIGZ1bmN0aW9uIHN0b3AoKSB7XG4gICAgICBjbGVhckludGVydmFsKGN5Y2xlSW50ZXJ2YWwpO1xuICAgICAgY3ljbGVJbnRlcnZhbCA9IG51bGw7XG4gICAgfVxuXG4gICAgbG9vcHMucHVzaCh7IGl0ZW0sIHN0YXJ0LCBzdG9wIH0pO1xuICB9KTtcblxuICBpZiAoIWxvb3BzLmxlbmd0aCkgcmV0dXJuO1xuXG4gIGNvbnN0IG1tID0gZ3NhcC5tYXRjaE1lZGlhKCk7XG4gIGNvbnN0IHN0b3BBbGwgPSAoKSA9PiBsb29wcy5mb3JFYWNoKChsKSA9PiBsLnN0b3AoKSk7XG4gIG9uUGFnZVN1c3BlbmQoc3RvcEFsbCk7XG5cbiAgaWYgKG1vZGUgPT09IFwiaG92ZXJcIikge1xuICAgIC8vIEdhdGVkIG9uIGEgcmVhbCBwb2ludGVyLiBpT1Mgc3ludGhlc2lzZXMgbW91c2VlbnRlciBvbiB0YXAgZm9yXG4gICAgLy8gZWxlbWVudHMgdGhhdCBoYXZlIGhvdmVyIGhhbmRsZXJzLCBzbyB3aXRob3V0IHRoaXMgYSB0YXAgd291bGRcbiAgICAvLyBzdGFydCB0aGUgbG9vcCBhbmQgbGVhdmUgaXQgZnJvemVuIG1pZC1zZXQuXG4gICAgbW0uYWRkKFwiKGhvdmVyOiBob3ZlcikgYW5kIChwb2ludGVyOiBmaW5lKVwiLCAoKSA9PiB7XG4gICAgICBjb25zdCBib3VuZCA9IGxvb3BzLm1hcCgobCkgPT4ge1xuICAgICAgICBjb25zdCBvbkVudGVyID0gKCkgPT4gbC5zdGFydCh7IGltbWVkaWF0ZTogdHJ1ZSB9KTtcbiAgICAgICAgY29uc3Qgb25MZWF2ZSA9ICgpID0+IGwuc3RvcCgpO1xuICAgICAgICBsLml0ZW0uYWRkRXZlbnRMaXN0ZW5lcihcIm1vdXNlZW50ZXJcIiwgb25FbnRlcik7XG4gICAgICAgIGwuaXRlbS5hZGRFdmVudExpc3RlbmVyKFwibW91c2VsZWF2ZVwiLCBvbkxlYXZlKTtcbiAgICAgICAgcmV0dXJuIHsgbCwgb25FbnRlciwgb25MZWF2ZSB9O1xuICAgICAgfSk7XG5cbiAgICAgIHJldHVybiAoKSA9PiB7XG4gICAgICAgIGJvdW5kLmZvckVhY2goKHsgbCwgb25FbnRlciwgb25MZWF2ZSB9KSA9PiB7XG4gICAgICAgICAgbC5pdGVtLnJlbW92ZUV2ZW50TGlzdGVuZXIoXCJtb3VzZWVudGVyXCIsIG9uRW50ZXIpO1xuICAgICAgICAgIGwuaXRlbS5yZW1vdmVFdmVudExpc3RlbmVyKFwibW91c2VsZWF2ZVwiLCBvbkxlYXZlKTtcbiAgICAgICAgICBsLnN0b3AoKTtcbiAgICAgICAgfSk7XG4gICAgICB9O1xuICAgIH0pO1xuICB9IGVsc2Uge1xuICAgIC8vIEF1dG9wbGF5IGlzIHVucmVxdWVzdGVkIG1vdGlvbiwgc28gaXQncyBvcHQtb3V0IGZvciByZWR1Y2VkIG1vdGlvbi5cbiAgICAvLyBUaG9zZSB1c2VycyBrZWVwIGltYWdlIDAsIHNldCBhYm92ZS5cbiAgICBtbS5hZGQoXCIocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogbm8tcHJlZmVyZW5jZSlcIiwgKCkgPT4ge1xuICAgICAgY29uc3Qgc3RhcnRBbGwgPSAoKSA9PiBsb29wcy5mb3JFYWNoKChsb29wKSA9PiBsb29wLnN0YXJ0KCkpO1xuXG4gICAgICBjb25zdCB0cmlnZ2VyID0gU2Nyb2xsVHJpZ2dlci5jcmVhdGUoe1xuICAgICAgICB0cmlnZ2VyOiBjb250YWluZXIsXG4gICAgICAgIHN0YXJ0OiBcInRvcCBib3R0b21cIixcbiAgICAgICAgZW5kOiBcImJvdHRvbSB0b3BcIixcbiAgICAgICAgb25FbnRlcjogc3RhcnRBbGwsXG4gICAgICAgIG9uTGVhdmU6IHN0b3BBbGwsXG4gICAgICAgIG9uRW50ZXJCYWNrOiBzdGFydEFsbCxcbiAgICAgICAgb25MZWF2ZUJhY2s6IHN0b3BBbGwsXG4gICAgICB9KTtcblxuICAgICAgLy8gQWxsb3cgdGhlIGluY29taW5nIGhlcm8gdG8gY3ljbGUgaW1tZWRpYXRlbHkuXG4gICAgICBpZiAoc3RhcnRJbW1lZGlhdGVseSkgc3RhcnRBbGwoKTtcblxuICAgICAgcmV0dXJuICgpID0+IHtcbiAgICAgICAgc3RvcEFsbCgpO1xuICAgICAgICB0cmlnZ2VyLmtpbGwoKTtcbiAgICAgIH07XG4gICAgfSk7XG4gIH1cblxuICB3aW5kb3cucGFnZUNsZWFudXBGdW5jdGlvbnMuYWRkKCgpID0+IHtcbiAgICBzdG9wQWxsKCk7XG4gICAgbW0ua2lsbCgpO1xuICB9KTtcbn1cblxuXG5cbmV4cG9ydCBmdW5jdGlvbiBpbml0QmFzaWNGdW5jdGlvbnMoY29udGFpbmVyID0gZG9jdW1lbnQpIHtcbiAgaW5pdEltYWdlQ3ljbGVyKGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKFwiLmdfZm9vdGVyX2lubmVyXCIpLCB7XG4gICAgaXRlbVNlbGVjdG9yOiBcIi5idXR0b24tMDMyXCIsXG4gICAgaW1hZ2VTZWxlY3RvcjogXCIuYnV0dG9uLTAzMl9faW1hZ2VcIixcbiAgICBtb2RlOiBcImhvdmVyXCIsXG4gIH0pO1xuICBpbml0Q3Vyc29yKGNvbnRhaW5lcik7XG4gIGluaXRSZXNwb25zaXZlU2Nyb2xsaW5nKCk7XG4gIGluaXREeW5hbWljRm9vdGVyKGNvbnRhaW5lcik7XG4gIGluaXRUZXh0dXJlT3ZlcmxheShjb250YWluZXIpO1xuICBpbml0SWNvblN5c3RlbShjb250YWluZXIpO1xuICBpbml0TnVtYmVyT2RvbWV0ZXIoY29udGFpbmVyKTtcbiAgaW5pdEFuYWxvZ0Nsb2NrKGNvbnRhaW5lcik7XG4gIGNvbnN0IGV2ZW50cyA9IGNyZWF0ZVBhZ2VFdmVudHMoKTtcbiAgZG9jdW1lbnQuZm9udHMucmVhZHkudGhlbihmdW5jdGlvbiAoKSB7XG4gICAgaWYgKCFldmVudHMuZGlzcG9zZWQpIGluaXRUZXh0TGluayhjb250YWluZXIpO1xuICB9KTtcbiAgaW5pdE1lZGlhU2V0dXAoY29udGFpbmVyKTtcbn0iLCIvLyB1dGlscy9zb3VuZEludGVudC5qc1xubGV0IHBlbmRpbmcgPSBmYWxzZTtcblxuZXhwb3J0IGZ1bmN0aW9uIHJlcXVlc3RTb3VuZE9uTmV4dExvYWQoKSB7XG4gIHBlbmRpbmcgPSB0cnVlO1xufVxuXG5leHBvcnQgZnVuY3Rpb24gY29uc3VtZVNvdW5kSW50ZW50KCkge1xuICBjb25zdCB3YXMgPSBwZW5kaW5nO1xuICBwZW5kaW5nID0gZmFsc2U7IC8vIG9uZS1zaG90IOKAlCBkaXJlY3QgbGlua3MgYW5kIGJhY2svZm9yd2FyZCBzdGF5IG11dGVkLWJ5LWRlZmF1bHRcbiAgcmV0dXJuIHdhcztcbn0iLCIvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PSAvL1xuLy8gU0NST0xMIFRSSUdHRVIgQU5JTUFUSU9OU1xuLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0gLy9cblxuaW1wb3J0IHsgVElNSU5HIH0gZnJvbSBcIi4uL3V0aWxzL2NvbmZpZy5qc1wiO1xuXG5leHBvcnQgZnVuY3Rpb24gaW5pdFNjcm9sbFRyaWdnZXJBbmltYXRpb25zKGNvbnRhaW5lciA9IGRvY3VtZW50KSB7XG5cbiAgZnVuY3Rpb24gaW5pdE5hdmJhckJnKCkge1xuICAgIGNvbnN0IE5BVl9CR19USFJFU0hPTEQgPSAyMDA7XG4gICAgY29uc3QgYmcgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcihcIi5uYXZiYXJfYmdcIik7XG4gICAgaWYgKCFiZykgcmV0dXJuO1xuXG4gICAgY29uc3QgbW0gPSBnc2FwLm1hdGNoTWVkaWEoKTtcblxuICAgIG1tLmFkZChcbiAgICAgIHtcbiAgICAgICAgbW90aW9uOiBcIihwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiBuby1wcmVmZXJlbmNlKVwiLFxuICAgICAgICByZWR1Y2VkOiBcIihwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiByZWR1Y2UpXCIsXG4gICAgICB9LFxuICAgICAgKGN0eCkgPT4ge1xuICAgICAgICBjb25zdCB7IG1vdGlvbiB9ID0gY3R4LmNvbmRpdGlvbnM7XG5cbiAgICAgICAgLy8gYXV0b0FscGhhLCBub3Qgb3BhY2l0eSDigJQgV2ViZmxvdyBoYXMgdmlzaWJpbGl0eTogaGlkZGVuIG9uIHRoaXMgZWxlbWVudC5cbiAgICAgICAgZ3NhcC5zZXQoYmcsIHtcbiAgICAgICAgICB0cmFuc2Zvcm1PcmlnaW46IFwidG9wIGNlbnRlclwiLFxuICAgICAgICAgIHNjYWxlWTogbW90aW9uID8gMS4wNyA6IDEsXG4gICAgICAgICAgYXV0b0FscGhhOiAwLFxuICAgICAgICB9KTtcblxuICAgICAgICBjb25zdCB0bCA9IGdzYXAudGltZWxpbmUoeyBwYXVzZWQ6IHRydWUgfSk7XG5cbiAgICAgICAgaWYgKG1vdGlvbikge1xuICAgICAgICAgIHRsLnRvKGJnLCB7XG4gICAgICAgICAgICBzY2FsZVk6IDEsXG4gICAgICAgICAgICBkdXJhdGlvbjogVElNSU5HLm5vcm1hbCxcbiAgICAgICAgICAgIGVhc2U6IFwiZWFzZS10cmFuc2l0aW9uXCIsXG4gICAgICAgICAgfSkudG8oXG4gICAgICAgICAgICBiZyxcbiAgICAgICAgICAgIHtcbiAgICAgICAgICAgICAgYXV0b0FscGhhOiAxLFxuICAgICAgICAgICAgICBkdXJhdGlvbjogVElNSU5HLmZhc3QsXG4gICAgICAgICAgICAgIGVhc2U6IFwibm9uZVwiLFxuICAgICAgICAgICAgfSxcbiAgICAgICAgICAgIDBcbiAgICAgICAgICApO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHRsLnRvKGJnLCB7XG4gICAgICAgICAgICBhdXRvQWxwaGE6IDEsXG4gICAgICAgICAgICBkdXJhdGlvbjogVElNSU5HLmZhc3QsXG4gICAgICAgICAgICBlYXNlOiBcIm5vbmVcIixcbiAgICAgICAgICB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIGNvbnN0IHRyaWdnZXIgPSBTY3JvbGxUcmlnZ2VyLmNyZWF0ZSh7XG4gICAgICAgICAgc3RhcnQ6IE5BVl9CR19USFJFU0hPTEQsXG4gICAgICAgICAgZW5kOiAoKSA9PiBTY3JvbGxUcmlnZ2VyLm1heFNjcm9sbCh3aW5kb3cpLFxuICAgICAgICAgIG9uRW50ZXI6ICgpID0+IHRsLnRpbWVTY2FsZSgxKS5wbGF5KCksXG4gICAgICAgICAgb25MZWF2ZUJhY2s6ICgpID0+IHRsLnRpbWVTY2FsZSgxLjQpLnJldmVyc2UoKSxcbiAgICAgICAgfSk7XG5cbiAgICAgICAgcmV0dXJuICgpID0+IHtcbiAgICAgICAgICB0bC5raWxsKCk7XG4gICAgICAgICAgdHJpZ2dlci5raWxsKCk7XG4gICAgICAgIH07XG4gICAgICB9XG4gICAgKTtcblxuICAgIHdpbmRvdy5wYWdlQ2xlYW51cEZ1bmN0aW9ucy5hZGQoKCkgPT4gbW0ua2lsbCgpKTtcbiAgfVxuICBmdW5jdGlvbiBpbml0Rm9vdGVyUGFyYWxsYXgoKSB7XG4gICAgY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWZvb3Rlci1wYXJhbGxheF0nKS5mb3JFYWNoKGVsID0+IHtcbiAgICAgIGNvbnN0IHRsID0gZ3NhcC50aW1lbGluZSh7XG4gICAgICAgIHNjcm9sbFRyaWdnZXI6IHtcbiAgICAgICAgICB0cmlnZ2VyOiBlbCxcbiAgICAgICAgICBzdGFydDogJ2NsYW1wKHRvcCBib3R0b20pJyxcbiAgICAgICAgICBlbmQ6ICdjbGFtcCh0b3AgMjAlKScsXG4gICAgICAgICAgc2NydWI6IHRydWUsXG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICBjb25zdCBpbm5lciA9IGVsLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWZvb3Rlci1wYXJhbGxheC1pbm5lcl0nKTtcbiAgICAgIGNvbnN0IGRhcmsgPSBlbC5xdWVyeVNlbGVjdG9yKCdbZGF0YS1mb290ZXItcGFyYWxsYXgtZGFya10nKTtcblxuICAgICAgaWYgKGlubmVyKSB7XG4gICAgICAgIHRsLmZyb20oaW5uZXIsIHtcbiAgICAgICAgICB5UGVyY2VudDogLTI1LFxuICAgICAgICAgIGVhc2U6ICdsaW5lYXInXG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICBpZiAoZGFyaykge1xuICAgICAgICB0bC5mcm9tKGRhcmssIHtcbiAgICAgICAgICBvcGFjaXR5OiAwLjUsXG4gICAgICAgICAgZWFzZTogJ2xpbmVhcidcbiAgICAgICAgfSwgJzwnKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGluaXRGb290ZXJOYXZBbmltYXRpb24oKSB7XG4gICAgY29uc3QgbmF2YmFyID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoXCIubmF2YmFyX3dyYXBcIik7XG4gICAgY29uc3QgZm9vdGVyID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoXCIuZ19mb290ZXJfd3JhcFwiKTtcblxuICAgIGlmICghbmF2YmFyIHx8ICFmb290ZXIpIHJldHVybjtcblxuICAgIGxldCBuYXZIaWRkZW4gPSBudWxsO1xuICAgIGNvbnN0IHNldE5hdkhpZGRlbiA9IChoaWRlKSA9PiB7XG4gICAgICBpZiAoaGlkZSA9PT0gbmF2SGlkZGVuKSByZXR1cm47XG4gICAgICBuYXZIaWRkZW4gPSBoaWRlO1xuICAgICAgZ3NhcC50byhuYXZiYXIsIHtcbiAgICAgICAgb3BhY2l0eTogaGlkZSA/IDAgOiAxLFxuICAgICAgICBwb2ludGVyRXZlbnRzOiBoaWRlID8gXCJub25lXCIgOiBcImF1dG9cIixcbiAgICAgICAgZHVyYXRpb246IDAuNCxcbiAgICAgICAgZWFzZTogXCJwb3dlcjIub3V0XCIsXG4gICAgICAgIG92ZXJ3cml0ZTogdHJ1ZSxcbiAgICAgIH0pO1xuICAgIH07XG5cbiAgICAvLyBIaWRlIHRoZSBuYXYgb25seSB3aGVuIHRoZSB1c2VyIGhhcyBhY3R1YWxseSBzY3JvbGxlZCB0aGUgZm9vdGVyIGludG8gdmlldy5cbiAgICAvLyBJZiB0aGUgcGFnZSBpcyBzaG9ydCBlbm91Z2ggdGhhdCB0aGUgZm9vdGVyIGlzIHZpc2libGUgYXQgc2Nyb2xsIDAgKGUuZy4gYWZ0ZXJcbiAgICAvLyBmaWx0ZXJpbmcpLCBzdGFydCByZXNvbHZlcyB0byA8PSAwIGFuZCB0aGUgbmF2IHN0YXlzIHZpc2libGUuXG4gICAgLy8gUmUtZXZhbHVhdGVkIG9uIGV2ZXJ5IHJlZnJlc2gsIHNvIGZpbHRlcmluZy9yZXNpemluZyBjYW4ndCBzdHJhbmQgaXQgaGlkZGVuLlxuICAgIGNvbnN0IHN5bmMgPSAoc2VsZikgPT4gc2V0TmF2SGlkZGVuKHNlbGYuaXNBY3RpdmUgJiYgc2VsZi5zdGFydCA+IDApO1xuXG4gICAgY29uc3QgdHJpZ2dlciA9IFNjcm9sbFRyaWdnZXIuY3JlYXRlKHtcbiAgICAgIHRyaWdnZXI6IGZvb3RlcixcbiAgICAgIHN0YXJ0OiBcInRvcCBib3R0b21cIixcbiAgICAgIG9uVG9nZ2xlOiBzeW5jLFxuICAgICAgb25SZWZyZXNoOiBzeW5jLFxuICAgIH0pO1xuXG4gICAgc3luYyh0cmlnZ2VyKTtcbiAgfVxuICBpbml0Rm9vdGVyTmF2QW5pbWF0aW9uKCk7XG4gIGluaXRGb290ZXJQYXJhbGxheCgpO1xuICAvLyBpbml0TmF2YmFyQmcoKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGluaXRIb21lU2Nyb2xsKHNjb3BlID0gZG9jdW1lbnQpIHtcbiAgY29uc3QgbW0gPSBnc2FwLm1hdGNoTWVkaWEoKTtcbiAgd2luZG93LnBhZ2VDbGVhbnVwRnVuY3Rpb25zLmFkZCgoKSA9PiBtbS5raWxsKCkpO1xuICBmdW5jdGlvbiBpbml0U2VydmljZXNQYXJhbGxheCgpIHtcbiAgICBjb25zdCBjb250YWluZXIgPSBzY29wZS5xdWVyeVNlbGVjdG9yKCcuc2VydmljZXNfaG9tZV9wcm9vZicpO1xuICAgIGlmICghY29udGFpbmVyKSByZXR1cm47XG5cbiAgICBjb25zdCBpdGVtcyA9IGdzYXAudXRpbHMudG9BcnJheSgnLnNlcnZpY2VzX2JvdHRvbV9jYXJvdXNlbCcsIGNvbnRhaW5lcik7XG4gICAgaWYgKCFpdGVtcy5sZW5ndGgpIHJldHVybjtcblxuICAgIGdzYXAudG8oaXRlbXMsIHtcbiAgICAgIHhQZXJjZW50OiAtNDAsXG4gICAgICBlYXNlOiAnbm9uZScsIC8vIHNjcnViIGFscmVhZHkgbWFwcyBwcm9ncmVzcyAxOjEgdG8gc2Nyb2xsIOKAlCBhbiBlYXNlZCBjdXJ2ZSBoZXJlIHdvdWxkIGRvdWJsZS1lYXNlIGFuZCBsYWcgYmVoaW5kIHRoZSBzY3JvbGxiYXJcbiAgICAgIHNjcm9sbFRyaWdnZXI6IHtcbiAgICAgICAgdHJpZ2dlcjogY29udGFpbmVyLFxuICAgICAgICBzdGFydDogJ3RvcCBib3R0b20nLCAvLyBwYXJhbGxheCBiZWdpbnMgYXMgc29vbiBhcyBjb250YWluZXIgZW50ZXJzIHZpZXdwb3J0XG4gICAgICAgIGVuZDogJ2JvdHRvbSB0b3AnLCAgIC8vIGVuZHMgb25jZSBpdCBmdWxseSBleGl0c1xuICAgICAgICBzY3J1YjogdHJ1ZSxcblxuICAgICAgfVxuICAgIH0pO1xuICB9XG5cbiAgaW5pdFNlcnZpY2VzUGFyYWxsYXgoKTtcblxuICBmdW5jdGlvbiBpbml0UHJvamVjdHNJbmRleFN5bmMoKSB7XG4gICAgY29uc3Qgd3JhcCA9IHNjb3BlLnF1ZXJ5U2VsZWN0b3IoJy5wcm9qZWN0c19ob21lX2NvbnRhaW4nKTtcbiAgICBpZiAoIXdyYXApIHJldHVybjtcbiAgICBjb25zdCBjb250ZW50Q29udGFpbmVyID0gd3JhcC5xdWVyeVNlbGVjdG9yKFwiLnByb2plY3RzX2hvbWVfbGlzdFwiKVxuICAgIGNvbnN0IGl0ZW1zID0gZ3NhcC51dGlscy50b0FycmF5KCcucHJvamVjdHNfaG9tZV9pdGVtJywgd3JhcCk7XG4gICAgY29uc3QgdmlkZW9zID0gZ3NhcC51dGlscy50b0FycmF5KCcucHJvamVjdHNfaG9tZV92aWRlbycsIHdyYXApO1xuICAgIGNvbnN0IHZpZGVvRWxzID0gdmlkZW9zLm1hcCgodikgPT4gdi5xdWVyeVNlbGVjdG9yKCd2aWRlbycpKTtcbiAgICBjb25zdCBvdmVybGF5cyA9IHZpZGVvcy5tYXAoKHYpID0+IHYucXVlcnlTZWxlY3RvcignLnByb2plY3RzX2hvbWVfb3ZlcmxheScpKTtcblxuICAgIGlmICghaXRlbXMubGVuZ3RoIHx8ICF2aWRlb3MubGVuZ3RoKSByZXR1cm47XG5cbiAgICBpZiAoaXRlbXMubGVuZ3RoICE9PSB2aWRlb3MubGVuZ3RoKSB7XG4gICAgICBjb25zb2xlLndhcm4oYFtwcm9qZWN0cy1zeW5jXSAke2l0ZW1zLmxlbmd0aH0gaXRlbXMgdnMgJHt2aWRlb3MubGVuZ3RofSB2aWRlb3Mg4oCUIGluZGV4IG1hdGNoaW5nIHdpbGwgZHJpZnQgaWYgdGhlc2UgYXJlbid0IGJvdW5kIHRvIHRoZSBzYW1lIGNvbGxlY3Rpb24gb3JkZXIuYCk7XG4gICAgfVxuXG4gICAgY29uc3QgcmVkdWNlTW90aW9uID0gd2luZG93Lm1hdGNoTWVkaWEoJyhwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiByZWR1Y2UpJykubWF0Y2hlcztcbiAgICBjb25zdCBJTkFDVElWRV9PUEFDSVRZID0gMC4yMjU7XG4gICAgY29uc3QgSU5BQ1RJVkVfU0NBTEUgPSAwLjk3O1xuXG4gICAgLy8gRXhpdCBjbGVhcnMgZmFzdCBhbmQgZmFyIHNvIGl0IGlzbid0IHNpdHRpbmcgdW5kZXIgdGhlIGluY29taW5nIHNob3QuXG4gICAgY29uc3QgRVhJVF9ZID0gLTY0O1xuXG4gICAgLy8gRW50cmFuY2UgdHJhdmVsIHZhcmllcyBieSBpbXBvcnRhbmNlIOKAlCB0aGUgd2F2ZSwgbm90IHRoZSBtZXRyb25vbWUuXG4gICAgY29uc3QgTEVBRF9ZID0gNDg7XG4gICAgY29uc3QgREVTQ19ZID0gMzI7XG4gICAgY29uc3QgUkVTVUxUX1kgPSAyMDtcblxuICAgIGxldCBhY3RpdmVJbmRleCA9IDA7XG5cbiAgICBjb25zdCB0cmlnZ2VycyA9IFtdO1xuXG4gICAgZnVuY3Rpb24gaXRlbVRhcmdldHMoaXRlbSkge1xuICAgICAgcmV0dXJuIHtcbiAgICAgICAgbGVhZDogW2l0ZW0ucXVlcnlTZWxlY3RvcignLnByb2plY3RzX2hvbWVfbG9nby12aXN1YWwnKSwgaXRlbS5xdWVyeVNlbGVjdG9yKCcucHJvamVjdHNfaG9tZV90aXRsZScpXS5maWx0ZXIoQm9vbGVhbiksXG4gICAgICAgIGRlc2NyaXB0aW9uOiBpdGVtLnF1ZXJ5U2VsZWN0b3IoJy5wcm9qZWN0c19ob21lX2Rlc2NyaXB0aW9uJyksXG4gICAgICAgIHJlc3VsdHM6IGl0ZW0ucXVlcnlTZWxlY3RvckFsbCgnLnByb2plY3RzX2hvbWVfcmVzdWx0cy1jb250YWluJyksXG4gICAgICB9O1xuICAgIH1cblxuICAgIGZ1bmN0aW9uIGFsbFRhcmdldHMoaXRlbSkge1xuICAgICAgY29uc3QgeyBsZWFkLCBkZXNjcmlwdGlvbiwgcmVzdWx0cyB9ID0gaXRlbVRhcmdldHMoaXRlbSk7XG4gICAgICByZXR1cm4gWy4uLmxlYWQsIGRlc2NyaXB0aW9uLCAuLi5yZXN1bHRzXS5maWx0ZXIoQm9vbGVhbik7XG4gICAgfVxuXG4gICAgZnVuY3Rpb24ga2lsbEl0ZW1Ud2VlbihpdGVtKSB7XG4gICAgICBpZiAoaXRlbS5fdGwpIGl0ZW0uX3RsLmtpbGwoKTtcbiAgICB9XG5cbiAgICAvLyBFeGl0cyB1cHdhcmQsIGZhZGluZyBhcyBpdCBnb2VzLlxuICAgIGZ1bmN0aW9uIGFuaW1hdGVJdGVtT3V0KGl0ZW0pIHtcbiAgICAgIGtpbGxJdGVtVHdlZW4oaXRlbSk7XG4gICAgICBjb25zdCB0YXJnZXRzID0gYWxsVGFyZ2V0cyhpdGVtKTtcblxuICAgICAgY29uc3QgdGwgPSBnc2FwLnRpbWVsaW5lKCk7XG4gICAgICBpdGVtLl90bCA9IHRsO1xuXG4gICAgICB0bC50byh0YXJnZXRzLCB7XG4gICAgICAgIHk6IEVYSVRfWSxcbiAgICAgICAgZHVyYXRpb246IFRJTUlORy5mYXN0LFxuICAgICAgICBlYXNlOiAnZWFzZS10cmFuc2l0aW9uJyxcblxuICAgICAgfSwgMCkudG8odGFyZ2V0cywge1xuICAgICAgICBhdXRvQWxwaGE6IDAsXG4gICAgICAgIGR1cmF0aW9uOiAwLjIsXG4gICAgICAgIGVhc2U6ICdlYXNlLXRyYW5zaXRpb24nLFxuICAgICAgfSwgMClcbiAgICAgICAgLnNldCh0YXJnZXRzLCB7IHk6IDAgfSk7XG5cbiAgICAgIHJldHVybiB0bDtcbiAgICB9XG5cbiAgICAvLyBgZGlyZWN0aW9uYCBrZXB0IGZvciBjYWxsLXNpdGUgY29tcGF0aWJpbGl0eTsgZW50cmFuY2UgYXhpcyBpcyBmaXhlZC5cbiAgICAvLyBTdGFydHMgYXQgdD0wLCBjb25jdXJyZW50IHdpdGggdGhlIG91dGdvaW5nIGl0ZW0ncyBleGl0LlxuICAgIGZ1bmN0aW9uIGFuaW1hdGVJdGVtSW4oaXRlbSwgZGlyZWN0aW9uKSB7XG4gICAgICBjb25zdCB7IGxlYWQsIGRlc2NyaXB0aW9uLCByZXN1bHRzIH0gPSBpdGVtVGFyZ2V0cyhpdGVtKTtcblxuICAgICAgLy8gTm8ga2lsbEl0ZW1Ud2VlbiBoZXJlIOKAlCB0aGUgb3V0Z29pbmcgaXRlbSBvd25zIGEgZGlmZmVyZW50IHRpbWVsaW5lLFxuICAgICAgLy8gYW5kIHRoaXMgaXRlbSdzIG93biBwcmV2aW91cyB0aW1lbGluZSB3YXMgYWxyZWFkeSBraWxsZWQgd2hlbiBpdCBleGl0ZWQuXG4gICAgICBjb25zdCB0bCA9IGdzYXAudGltZWxpbmUoKTtcbiAgICAgIGl0ZW0uX3RsID0gdGw7XG5cbiAgICAgIHRsLmZyb21UbyhsZWFkLCB7XG4gICAgICAgIHk6IExFQURfWSxcbiAgICAgIH0sIHtcbiAgICAgICAgeTogMCxcbiAgICAgICAgZHVyYXRpb246IFRJTUlORy5ub3JtYWwsIGVhc2U6ICdlYXNlLXRyYW5zaXRpb24nLCBzdGFnZ2VyOiAwLjA0LFxuICAgICAgfSwgMClcbiAgICAgICAgLnRvKGxlYWQsIHtcbiAgICAgICAgICBhdXRvQWxwaGE6IDEsIGR1cmF0aW9uOiAwLCBzdGFnZ2VyOiAwLjA0LFxuICAgICAgICB9LCAwKTtcblxuICAgICAgaWYgKGRlc2NyaXB0aW9uKSB7XG4gICAgICAgIHRsLmZyb21UbyhkZXNjcmlwdGlvbiwge1xuICAgICAgICAgIHk6IERFU0NfWSxcbiAgICAgICAgfSwge1xuICAgICAgICAgIHk6IDAsXG4gICAgICAgICAgZHVyYXRpb246IFRJTUlORy5ub3JtYWwsIGVhc2U6ICdlYXNlLXRyYW5zaXRpb24nLFxuICAgICAgICB9LCAwLjA2KVxuICAgICAgICAgIC50byhkZXNjcmlwdGlvbiwge1xuICAgICAgICAgICAgYXV0b0FscGhhOiAxLCBkdXJhdGlvbjogMCxcbiAgICAgICAgICB9LCAwLjA2KTtcbiAgICAgIH1cblxuICAgICAgaWYgKHJlc3VsdHMubGVuZ3RoKSB7XG4gICAgICAgIHRsLmZyb21UbyhyZXN1bHRzLCB7XG4gICAgICAgICAgeTogUkVTVUxUX1ksXG4gICAgICAgIH0sIHtcbiAgICAgICAgICB5OiAwLFxuICAgICAgICAgIGR1cmF0aW9uOiBUSU1JTkcubm9ybWFsLCBlYXNlOiAnZWFzZS10cmFuc2l0aW9uJywgc3RhZ2dlcjogMC4wNSxcbiAgICAgICAgfSwgMC4xMilcbiAgICAgICAgICAudG8ocmVzdWx0cywge1xuICAgICAgICAgICAgYXV0b0FscGhhOiAxLCBkdXJhdGlvbjogMCwgc3RhZ2dlcjogMC4wNSxcbiAgICAgICAgICB9LCAwLjEyKTtcbiAgICAgIH1cblxuICAgICAgcmV0dXJuIHRsO1xuICAgIH1cblxuICAgIGdzYXAuc2V0KGl0ZW1zLCB7IGF1dG9BbHBoYTogMSB9KTtcbiAgICBpdGVtcy5mb3JFYWNoKChpdGVtLCBpKSA9PiB7XG4gICAgICBnc2FwLnNldChhbGxUYXJnZXRzKGl0ZW0pLCB7IGF1dG9BbHBoYTogaSA9PT0gMCA/IDEgOiAwLCB5OiAwIH0pO1xuICAgIH0pO1xuXG4gICAgZ3NhcC5zZXQodmlkZW9zLCB7XG4gICAgICBvcGFjaXR5OiBJTkFDVElWRV9PUEFDSVRZLFxuICAgICAgc2NhbGU6IHJlZHVjZU1vdGlvbiA/IDEgOiBJTkFDVElWRV9TQ0FMRSxcbiAgICAgIHRyYW5zZm9ybU9yaWdpbjogJ3JpZ2h0IGNlbnRlcicsXG4gICAgfSk7XG4gICAgZ3NhcC5zZXQodmlkZW9zWzBdLCB7IG9wYWNpdHk6IDEsIHNjYWxlOiAxIH0pO1xuXG4gICAgLy8gb3ZlcmxheTogaW52ZXJzZSBvZiBhY3RpdmUgc3RhdGUg4oCUIHZpc2libGUgKDEpIHdoaWxlIGluYWN0aXZlLCBjbGVhcmVkICgwKSBvbmNlIGFjdGl2ZVxuICAgIGdzYXAuc2V0KG92ZXJsYXlzLmZpbHRlcihCb29sZWFuKSwgeyBvcGFjaXR5OiAxIH0pO1xuICAgIGlmIChvdmVybGF5c1swXSkgZ3NhcC5zZXQob3ZlcmxheXNbMF0sIHsgb3BhY2l0eTogMCB9KTtcblxuICAgIGl0ZW1zLmZvckVhY2goKGVsLCBpKSA9PiBlbC5zZXRBdHRyaWJ1dGUoJ2FyaWEtaGlkZGVuJywgaSA9PT0gMCA/ICdmYWxzZScgOiAndHJ1ZScpKTtcbiAgICB2aWRlb3NbMF0uY2xhc3NMaXN0LmFkZCgnaXMtYWN0aXZlJyk7XG5cbiAgICB2aWRlb0Vscy5mb3JFYWNoKCh2aWRlb0VsLCBpKSA9PiB7XG4gICAgICBpZiAoIXZpZGVvRWwpIHJldHVybjtcbiAgICAgIGlmIChpID09PSAwKSB7XG4gICAgICAgIHZpZGVvRWwucGxheSgpLmNhdGNoKCgpID0+IHsgfSk7XG4gICAgICB9IGVsc2Uge1xuICAgICAgICB2aWRlb0VsLnBhdXNlKCk7XG4gICAgICB9XG4gICAgfSk7XG5cbiAgICBnc2FwLnNldChjb250ZW50Q29udGFpbmVyLCB7IGF1dG9BbHBoYTogMCB9KTtcblxuICAgIGNvbnN0IHJldmVhbFR3ZWVuID0gZ3NhcC5mcm9tVG8oXG4gICAgICBjb250ZW50Q29udGFpbmVyLFxuICAgICAgeyBhdXRvQWxwaGE6IDAgfSxcbiAgICAgIHtcbiAgICAgICAgYXV0b0FscGhhOiAxLFxuICAgICAgICBlYXNlOiAnbm9uZScsXG4gICAgICAgIHNjcm9sbFRyaWdnZXI6IHtcbiAgICAgICAgICB0cmlnZ2VyOiB3cmFwLFxuICAgICAgICAgIHN0YXJ0OiAndG9wIDYwJScsXG4gICAgICAgICAgZW5kOiAndG9wIDQwJScsXG4gICAgICAgICAgc2NydWI6IHRydWUsXG4gICAgICAgIH1cbiAgICAgIH1cbiAgICApO1xuXG4gICAgZnVuY3Rpb24gc2V0QWN0aXZlKGluZGV4LCBkaXJlY3Rpb24gPSAxKSB7XG4gICAgICBpZiAoaW5kZXggPT09IGFjdGl2ZUluZGV4IHx8ICFpdGVtc1tpbmRleF0pIHJldHVybjtcblxuICAgICAgY29uc3QgcHJldkluZGV4ID0gYWN0aXZlSW5kZXg7XG4gICAgICBhY3RpdmVJbmRleCA9IGluZGV4O1xuXG4gICAgICBjb25zdCBvdXRnb2luZ0l0ZW0gPSBpdGVtc1twcmV2SW5kZXhdO1xuICAgICAgY29uc3QgaW5jb21pbmdJdGVtID0gaXRlbXNbaW5kZXhdO1xuICAgICAgY29uc3Qgb3V0Z29pbmdWaWRlbyA9IHZpZGVvc1twcmV2SW5kZXhdO1xuICAgICAgY29uc3QgaW5jb21pbmdWaWRlbyA9IHZpZGVvc1tpbmRleF07XG4gICAgICBjb25zdCBvdXRnb2luZ1ZpZGVvRWwgPSB2aWRlb0Vsc1twcmV2SW5kZXhdO1xuICAgICAgY29uc3QgaW5jb21pbmdWaWRlb0VsID0gdmlkZW9FbHNbaW5kZXhdO1xuICAgICAgY29uc3Qgb3V0Z29pbmdPdmVybGF5ID0gb3ZlcmxheXNbcHJldkluZGV4XTtcbiAgICAgIGNvbnN0IGluY29taW5nT3ZlcmxheSA9IG92ZXJsYXlzW2luZGV4XTtcblxuICAgICAgb3V0Z29pbmdWaWRlby5jbGFzc0xpc3QucmVtb3ZlKCdpcy1hY3RpdmUnKTtcbiAgICAgIGluY29taW5nVmlkZW8uY2xhc3NMaXN0LmFkZCgnaXMtYWN0aXZlJyk7XG4gICAgICBvdXRnb2luZ0l0ZW0uc2V0QXR0cmlidXRlKCdhcmlhLWhpZGRlbicsICd0cnVlJyk7XG4gICAgICBpbmNvbWluZ0l0ZW0uc2V0QXR0cmlidXRlKCdhcmlhLWhpZGRlbicsICdmYWxzZScpO1xuXG4gICAgICBvdXRnb2luZ1ZpZGVvRWw/LnBhdXNlKCk7XG4gICAgICBpbmNvbWluZ1ZpZGVvRWw/LnBsYXkoKS5jYXRjaCgoKSA9PiB7IH0pO1xuXG4gICAgICBpZiAocmVkdWNlTW90aW9uKSB7XG4gICAgICAgIGdzYXAuc2V0KGFsbFRhcmdldHMob3V0Z29pbmdJdGVtKSwgeyBhdXRvQWxwaGE6IDAsIHk6IDAgfSk7XG4gICAgICAgIGdzYXAuc2V0KGFsbFRhcmdldHMoaW5jb21pbmdJdGVtKSwgeyBhdXRvQWxwaGE6IDEsIHk6IDAgfSk7XG4gICAgICAgIGdzYXAuc2V0KG91dGdvaW5nVmlkZW8sIHsgb3BhY2l0eTogSU5BQ1RJVkVfT1BBQ0lUWSwgc2NhbGU6IDEgfSk7XG4gICAgICAgIGdzYXAuc2V0KGluY29taW5nVmlkZW8sIHsgb3BhY2l0eTogMSwgc2NhbGU6IDEgfSk7XG4gICAgICAgIGlmIChvdXRnb2luZ092ZXJsYXkpIGdzYXAuc2V0KG91dGdvaW5nT3ZlcmxheSwgeyBvcGFjaXR5OiAxIH0pO1xuICAgICAgICBpZiAoaW5jb21pbmdPdmVybGF5KSBnc2FwLnNldChpbmNvbWluZ092ZXJsYXksIHsgb3BhY2l0eTogMCB9KTtcbiAgICAgICAgcmV0dXJuO1xuICAgICAgfVxuXG4gICAgICBhbmltYXRlSXRlbU91dChvdXRnb2luZ0l0ZW0pO1xuICAgICAgYW5pbWF0ZUl0ZW1JbihpbmNvbWluZ0l0ZW0sIGRpcmVjdGlvbik7XG5cbiAgICAgIC8vICdhdXRvJyBvdmVyd3JpdGVzIG9ubHkgY29uZmxpY3RpbmcgcHJvcGVydGllcy4gV2l0aCBgdHJ1ZWAsIHRoZSBvcGFjaXR5XG4gICAgICAvLyB0d2VlbiBiZWxvdyB3b3VsZCBraWxsIHRoZSBzY2FsZSB0d2VlbiBvbiB0aGUgc2FtZSBlbGVtZW50IG1pZC1mbGlnaHQuXG4gICAgICBnc2FwLnRvKG91dGdvaW5nVmlkZW8sIHsgb3BhY2l0eTogSU5BQ1RJVkVfT1BBQ0lUWSwgZHVyYXRpb246IDAuMiwgZWFzZTogJ2Vhc2UtZmFkZScsIG92ZXJ3cml0ZTogJ2F1dG8nIH0pO1xuICAgICAgZ3NhcC50byhpbmNvbWluZ1ZpZGVvLCB7IG9wYWNpdHk6IDEsIGR1cmF0aW9uOiAwLjIsIGVhc2U6ICdlYXNlLWZhZGUnLCBvdmVyd3JpdGU6ICdhdXRvJyB9KTtcblxuICAgICAgZ3NhcC50byhvdXRnb2luZ1ZpZGVvLCB7XG4gICAgICAgIHNjYWxlOiBJTkFDVElWRV9TQ0FMRSxcbiAgICAgICAgZHVyYXRpb246IFRJTUlORy5ub3JtYWwsXG4gICAgICAgIGVhc2U6ICdlYXNlLXRyYW5zaXRpb24nLFxuICAgICAgICBvdmVyd3JpdGU6ICdhdXRvJyxcbiAgICAgIH0pO1xuICAgICAgZ3NhcC50byhpbmNvbWluZ1ZpZGVvLCB7XG4gICAgICAgIHNjYWxlOiAxLFxuICAgICAgICBkdXJhdGlvbjogVElNSU5HLm5vcm1hbCxcbiAgICAgICAgZWFzZTogJ2Vhc2UtdHJhbnNpdGlvbicsXG4gICAgICAgIG92ZXJ3cml0ZTogJ2F1dG8nLFxuICAgICAgfSk7XG5cbiAgICAgIGlmIChvdXRnb2luZ092ZXJsYXkpIGdzYXAudG8ob3V0Z29pbmdPdmVybGF5LCB7IG9wYWNpdHk6IDEsIGR1cmF0aW9uOiAwLjIsIGVhc2U6ICdlYXNlLWZhZGUnLCBvdmVyd3JpdGU6ICdhdXRvJyB9KTtcbiAgICAgIGlmIChpbmNvbWluZ092ZXJsYXkpIGdzYXAudG8oaW5jb21pbmdPdmVybGF5LCB7IG9wYWNpdHk6IDAsIGR1cmF0aW9uOiAwLjIsIGVhc2U6ICdlYXNlLWZhZGUnLCBvdmVyd3JpdGU6ICdhdXRvJyB9KTtcbiAgICB9XG5cbiAgICB2aWRlb3MuZm9yRWFjaCgodmlkZW8sIGkpID0+IHtcbiAgICAgIHRyaWdnZXJzLnB1c2goU2Nyb2xsVHJpZ2dlci5jcmVhdGUoe1xuICAgICAgICB0cmlnZ2VyOiB2aWRlbyxcbiAgICAgICAgc3RhcnQ6ICd0b3AgY2VudGVyJyxcbiAgICAgICAgZW5kOiAnYm90dG9tIGNlbnRlcicsXG4gICAgICAgIG9uRW50ZXI6IChzZWxmKSA9PiBzZXRBY3RpdmUoaSwgc2VsZi5kaXJlY3Rpb24pLFxuICAgICAgICBvbkVudGVyQmFjazogKHNlbGYpID0+IHNldEFjdGl2ZShpLCBzZWxmLmRpcmVjdGlvbilcbiAgICAgIH0pKTtcbiAgICB9KTtcblxuICAgIHdpbmRvdy5wYWdlQ2xlYW51cEZ1bmN0aW9ucy5hZGQoKCkgPT4ge1xuICAgICAgdHJpZ2dlcnMuZm9yRWFjaCgodCkgPT4gdC5raWxsKCkpO1xuICAgICAgcmV2ZWFsVHdlZW4uc2Nyb2xsVHJpZ2dlcj8ua2lsbCgpO1xuICAgICAgcmV2ZWFsVHdlZW4ua2lsbCgpO1xuICAgICAgaXRlbXMuZm9yRWFjaCgoaXRlbSkgPT4ga2lsbEl0ZW1Ud2VlbihpdGVtKSk7XG4gICAgICBnc2FwLmtpbGxUd2VlbnNPZihbLi4udmlkZW9zLCAuLi5vdmVybGF5cy5maWx0ZXIoQm9vbGVhbildKTtcbiAgICAgIHZpZGVvRWxzLmZvckVhY2goKGVsKSA9PiBlbD8ucGF1c2UoKSk7XG4gICAgfSk7XG4gIH1cbiAgaW5pdFByb2plY3RzSW5kZXhTeW5jKCk7XG5cbiAgZnVuY3Rpb24gaW5pdFBhcmFsbGF4SW1hZ2VzKCkge1xuICAgIGNvbnN0IHNjcm9sbENvbnRhaW5lcnMgPSBzY29wZS5xdWVyeVNlbGVjdG9yQWxsKFwiW2RhdGEtc2Nyb2xsLWNvbnRhaW5lcl1cIik7XG5cbiAgICBpZiAoIXNjcm9sbENvbnRhaW5lcnMubGVuZ3RoKSByZXR1cm47XG5cbiAgICBjb25zdCBwcmVmZXJzUmVkdWNlZE1vdGlvbiA9IHdpbmRvdy5tYXRjaE1lZGlhKFxuICAgICAgXCIocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogcmVkdWNlKVwiXG4gICAgKS5tYXRjaGVzO1xuXG4gICAgbW0uYWRkKFwiKG1pbi13aWR0aDogOTkycHgpXCIsICgpID0+IHtcbiAgICAgIGlmIChwcmVmZXJzUmVkdWNlZE1vdGlvbikgcmV0dXJuO1xuXG4gICAgICBjb25zdCBvdmVybGF5Q29udGFpbmVyID0gc2NvcGUucXVlcnlTZWxlY3RvcihcIltkYXRhLW92ZXJsYXktY29udGFpbmVyXVwiKTtcblxuICAgICAgaWYgKG92ZXJsYXlDb250YWluZXIpIHtcbiAgICAgICAgY29uc3QgdGFyZ2V0T3BhY2l0eSA9IHBhcnNlRmxvYXQob3ZlcmxheUNvbnRhaW5lci5kYXRhc2V0LnRhcmdldE9wYWNpdHkpIHx8IDAuNjtcblxuICAgICAgICBnc2FwLnRvKFwiW2RhdGEtb3ZlcmxheS1zY3JvbGxdXCIsIHtcbiAgICAgICAgICBvcGFjaXR5OiB0YXJnZXRPcGFjaXR5LFxuICAgICAgICAgIHNjcm9sbFRyaWdnZXI6IHtcbiAgICAgICAgICAgIHRyaWdnZXI6IG92ZXJsYXlDb250YWluZXIsXG4gICAgICAgICAgICBzdGFydDogXCJ0b3AgdG9wXCIsIC8vIFN0YXJ0IGF0IHRoZSB0b3Agb2YgdGhlIGhlcm8gc2VjdGlvblxuICAgICAgICAgICAgZW5kOiBcImJvdHRvbSB0b3BcIiwgLy8gRW5kIHdoZW4gdGhlIGJvdHRvbSBvZiB0aGUgaGVybyBzZWN0aW9uIHJlYWNoZXMgdGhlIHRvcCBvZiB0aGUgdmlld3BvcnRcbiAgICAgICAgICAgIHNjcnViOiB0cnVlLCAvLyBTbW9vdGggc2NydWJiaW5nIGVmZmVjdCB0aWVkIHRvIHNjcm9sbCBwb3NpdGlvblxuICAgICAgICAgIH0sXG4gICAgICAgIH0pO1xuICAgICAgfVxuXG4gICAgICBzY3JvbGxDb250YWluZXJzLmZvckVhY2goKHNjcm9sbENvbnRhaW5lcikgPT4ge1xuICAgICAgICBjb25zdCB0cmFuc2xhdGVFbGVtZW50cyA9IHNjcm9sbENvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKFxuICAgICAgICAgICdbZGF0YS10cmFuc2xhdGUtaGVybz1cInRydWVcIl0nXG4gICAgICAgICk7XG5cbiAgICAgICAgaWYgKCF0cmFuc2xhdGVFbGVtZW50cy5sZW5ndGgpIHJldHVybjtcblxuICAgICAgICBjb25zdCB0YXJnZXRUcmFuc2xhdGUgPVxuICAgICAgICAgIHBhcnNlRmxvYXQoc2Nyb2xsQ29udGFpbmVyLmRhdGFzZXQudGFyZ2V0VHJhbnNsYXRlKSB8fCA4MDA7XG4gICAgICAgIGNvbnN0IGludmVyc2VUcmFuc2xhdGUgPSBzY3JvbGxDb250YWluZXIuZGF0YXNldC5pbnZlcnNlVHJhbnNsYXRlXG4gICAgICAgICAgPyBwYXJzZUZsb2F0KHNjcm9sbENvbnRhaW5lci5kYXRhc2V0LmludmVyc2VUcmFuc2xhdGUpXG4gICAgICAgICAgOiAtdGFyZ2V0VHJhbnNsYXRlO1xuXG4gICAgICAgIGNvbnN0IGRpcmVjdGlvbiA9IHNjcm9sbENvbnRhaW5lci5kYXRhc2V0LmRpcmVjdGlvbiB8fCBcInZlcnRpY2FsXCI7XG4gICAgICAgIGNvbnN0IGlzSG9yaXpvbnRhbERpcmVjdGlvbiA9IGRpcmVjdGlvbiA9PT0gXCJob3Jpem9udGFsXCI7XG5cbiAgICAgICAgY29uc3Qgc3RhcnRQb3NpdGlvbiA9XG4gICAgICAgICAgc2Nyb2xsQ29udGFpbmVyLmRhdGFzZXQuc3RhcnQgfHxcbiAgICAgICAgICAoaXNIb3Jpem9udGFsRGlyZWN0aW9uID8gXCJsZWZ0IHJpZ2h0XCIgOiBcInRvcCB0b3BcIik7XG4gICAgICAgIGNvbnN0IGVuZFBvc2l0aW9uID1cbiAgICAgICAgICBzY3JvbGxDb250YWluZXIuZGF0YXNldC5lbmQgfHxcbiAgICAgICAgICAoaXNIb3Jpem9udGFsRGlyZWN0aW9uID8gXCJyaWdodCBsZWZ0XCIgOiBcImJvdHRvbSB0b3BcIik7XG5cbiAgICAgICAgY29uc3QgcHJvcCA9IGlzSG9yaXpvbnRhbERpcmVjdGlvbiA/IFwieFwiIDogXCJ5XCI7XG5cbiAgICAgICAgdHJhbnNsYXRlRWxlbWVudHMuZm9yRWFjaCgoZWxlbWVudCkgPT4ge1xuICAgICAgICAgIGNvbnN0IHNjcm9sbFRyaWdnZXJDb25maWcgPSB7XG4gICAgICAgICAgICB0cmlnZ2VyOiBzY3JvbGxDb250YWluZXIsXG4gICAgICAgICAgICBzdGFydDogc3RhcnRQb3NpdGlvbixcbiAgICAgICAgICAgIGVuZDogZW5kUG9zaXRpb24sXG4gICAgICAgICAgICBzY3J1YjogdHJ1ZSxcbiAgICAgICAgICAgIGludmFsaWRhdGVPblJlZnJlc2g6IHRydWUsXG4gICAgICAgICAgICBpbW1lZGlhdGVSZW5kZXI6IGZhbHNlLFxuICAgICAgICAgIH07XG5cbiAgICAgICAgICBpZiAoaXNIb3Jpem9udGFsRGlyZWN0aW9uKSB7XG4gICAgICAgICAgICBzY3JvbGxUcmlnZ2VyQ29uZmlnLmhvcml6b250YWwgPSB0cnVlO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIGdzYXAuZnJvbVRvKFxuICAgICAgICAgICAgZWxlbWVudCxcbiAgICAgICAgICAgIHsgW3Byb3BdOiBpbnZlcnNlVHJhbnNsYXRlIH0sXG4gICAgICAgICAgICB7XG4gICAgICAgICAgICAgIFtwcm9wXTogdGFyZ2V0VHJhbnNsYXRlLFxuICAgICAgICAgICAgICBlYXNlOiBcIm5vbmVcIixcbiAgICAgICAgICAgICAgc2Nyb2xsVHJpZ2dlcjogc2Nyb2xsVHJpZ2dlckNvbmZpZyxcbiAgICAgICAgICAgIH1cbiAgICAgICAgICApO1xuICAgICAgICB9KTtcbiAgICAgIH0pO1xuICAgIH0pO1xuICB9XG4gIC8vIENhbGwgaW5pdFBhcmFsbGF4SW1hZ2VzKCkgaGVyZSBpZiB0aGlzIG9wdGlvbmFsIGRlc2t0b3AgZWZmZWN0IGlzIGRlc2lyZWQuXG59XG5cbmV4cG9ydCBmdW5jdGlvbiBpbml0QlRTU2Nyb2xsKGNvbnRhaW5lcikge1xuICBjb25zdCBzZWN0aW9ucyA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKFwiW2RhdGEtYnRzLXNlY3Rpb25dXCIpO1xuICBpZiAoIXNlY3Rpb25zLmxlbmd0aCkgcmV0dXJuO1xuXG4gIGNvbnN0IHR3ZWVucyA9IFtdO1xuXG4gIHNlY3Rpb25zLmZvckVhY2goKHNlY3Rpb24pID0+IHtcbiAgICBjb25zdCBoZWFkaW5nID0gc2VjdGlvbi5xdWVyeVNlbGVjdG9yKFwiLnl0X2J0c19oZWFkaW5nXCIpO1xuICAgIGlmICghaGVhZGluZykgcmV0dXJuO1xuXG4gICAgY29uc3QgdHdlZW4gPSBnc2FwLmZyb21UbyhcbiAgICAgIGhlYWRpbmcsXG4gICAgICB7IHlQZXJjZW50OiAyMDAgfSxcbiAgICAgIHtcbiAgICAgICAgeVBlcmNlbnQ6IC01MCxcbiAgICAgICAgZWFzZTogXCJub25lXCIsIC8vIHNjcnViIGFscmVhZHkgZHJpdmVzIHRoZSBtb3Rpb24g4oCUIGFuIGVhc2VkIHR3ZWVuIGRvdWJsZS1jdXJ2ZXMgYWdhaW5zdCB0aGUgc2Nyb2xsYmFyXG4gICAgICAgIHNjcm9sbFRyaWdnZXI6IHtcbiAgICAgICAgICB0cmlnZ2VyOiBzZWN0aW9uLFxuICAgICAgICAgIHN0YXJ0OiBcInRvcCBib3R0b21cIixcbiAgICAgICAgICBlbmQ6IFwiMzAlIHRvcFwiLFxuICAgICAgICAgIHNjcnViOiB0cnVlLFxuICAgICAgICAgIC8vIG1hcmtlcnM6IHRydWUsXG4gICAgICAgIH0sXG4gICAgICB9XG4gICAgKTtcblxuICAgIHR3ZWVucy5wdXNoKHR3ZWVuKTtcbiAgfSk7XG5cbiAgd2luZG93LnBhZ2VDbGVhbnVwRnVuY3Rpb25zPy5hZGQoKCkgPT4ge1xuICAgIHR3ZWVucy5mb3JFYWNoKCh0KSA9PiB7XG4gICAgICB0LnNjcm9sbFRyaWdnZXI/LmtpbGwoKTtcbiAgICAgIHQua2lsbCgpO1xuICAgIH0pO1xuICB9KTtcbn0iLCJpbXBvcnQgeyBUSU1JTkcgfSBmcm9tIFwiLi4vdXRpbHMvY29uZmlnLmpzXCI7XG5cbmNvbnN0IFNFTCA9IHtcbiAgd3JhcDogXCIubWVudV93cmFwXCIsXG4gIGJ0bjogXCJbZGF0YS1tZW51LWJ0bl1cIixcbiAgbGluazogXCIubWVudV9saW5rc19saVwiLFxuICBib3R0b206IFwiLm1lbnVfY29udGFpbl9ib3R0b21fd3JhcFwiLFxufTtcblxuY29uc3QgTElOS19TVEFHR0VSID0gMC4wNTtcblxuLy8gVGhlIG9ubHkgdGhpbmcgd2UgaG9sZCBhY3Jvc3MgY2FsbHMuIEtpbGxpbmcgYW4gYWxyZWFkeS1kZWFkIHRpbWVsaW5lXG4vLyBpcyBhIG5vLW9wLCBzbyBhIHN0YWxlIHRlYXJkb3duIHRvdWNoaW5nIHRoaXMgaXMgaGFybWxlc3MuXG5sZXQgbWVudVRpbWVsaW5lID0gbnVsbDtcblxuY29uc3QgcHJlZmVyc1JlZHVjZWRNb3Rpb24gPSAoKSA9PlxuICB3aW5kb3cubWF0Y2hNZWRpYShcIihwcmVmZXJzLXJlZHVjZWQtbW90aW9uOiByZWR1Y2UpXCIpLm1hdGNoZXM7XG5cbi8vIFNpbmdsZSBzb3VyY2Ugb2YgdHJ1dGg6IHJlYWQgdGhlIERPTSBhdCBjYWxsIHRpbWUsIGV2ZXJ5IHRpbWUuXG4vLyBgc2NvcGVgIG1hdHRlcnMgb25seSBkdXJpbmcgYSBCYXJiYSBzeW5jIHRyYW5zaXRpb24sIHdoZW4gYm90aCB0aGVcbi8vIG91dGdvaW5nIGFuZCBpbmNvbWluZyBjb250YWluZXJzIGFyZSBtb3VudGVkLiBJbnRlcmFjdGlvbiBoYW5kbGVycyBjYW5cbi8vIHNhZmVseSBkZWZhdWx0IHRvIGBkb2N1bWVudGAgYmVjYXVzZSB0aGV5IG9ubHkgZmlyZSBhZnRlciBzZXR0bGVQYWdlKCkuXG5mdW5jdGlvbiBnZXRNZW51RWxzKHNjb3BlID0gZG9jdW1lbnQpIHtcbiAgY29uc3Qgd3JhcCA9IHNjb3BlLnF1ZXJ5U2VsZWN0b3IoU0VMLndyYXApO1xuICBpZiAoIXdyYXApIHJldHVybiBudWxsO1xuXG4gIHJldHVybiB7XG4gICAgd3JhcCxcbiAgICBsaW5rczogd3JhcC5xdWVyeVNlbGVjdG9yQWxsKFNFTC5saW5rKSxcbiAgICBtZW51Qm90dG9tOiB3cmFwLnF1ZXJ5U2VsZWN0b3JBbGwoU0VMLmJvdHRvbSksXG4gIH07XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBpbml0TWVudShjb250YWluZXIgPSBkb2N1bWVudCkge1xuICAvLyBDYWxsZWQgYWZ0ZXIgdGhlIHByZXZpb3VzIHBhZ2UgaGFzIGJlZW4gcmVtb3ZlZC5cbiAgY29uc3QgZWxzID0gZ2V0TWVudUVscyhjb250YWluZXIpO1xuICBjb25zdCBtZW51QnRucyA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKFNFTC5idG4pO1xuICBpZiAoIWVscyB8fCAhbWVudUJ0bnMubGVuZ3RoKSByZXR1cm47XG5cbiAgY29uc3QgYm9keSA9IGRvY3VtZW50LmJvZHk7XG4gIGNvbnN0IGFuY2hvcnMgPSBbLi4uZWxzLmxpbmtzXS5tYXAoKGxpKSA9PiBsaS5xdWVyeVNlbGVjdG9yKFwiYVwiKSkuZmlsdGVyKEJvb2xlYW4pO1xuXG4gIHNldE1lbnVJbml0aWFsU3RhdGVzKGVscyk7XG5cbiAgY29uc3QgdG9nZ2xlTWVudSA9ICgpID0+IHtcbiAgICBjb25zdCBpc09wZW4gPSBib2R5LmRhdGFzZXQubmF2aWdhdGlvblN0YXR1cyA9PT0gXCJpcy1hY3RpdmVcIjtcbiAgICBib2R5LmRhdGFzZXQubmF2aWdhdGlvblN0YXR1cyA9IGlzT3BlbiA/IFwiaXMtY2xvc2VkXCIgOiBcImlzLWFjdGl2ZVwiO1xuICAgIGlzT3BlbiA/IGFuaW1hdGVNZW51Q2xvc2UoKSA6IGFuaW1hdGVNZW51T3BlbigpO1xuICB9O1xuXG4gIGNvbnN0IGNsb3NlTWVudSA9ICgpID0+IHtcbiAgICBpZiAoYm9keS5kYXRhc2V0Lm5hdmlnYXRpb25TdGF0dXMgIT09IFwiaXMtYWN0aXZlXCIpIHJldHVybjtcbiAgICBib2R5LmRhdGFzZXQubmF2aWdhdGlvblN0YXR1cyA9IFwiaXMtY2xvc2VkXCI7XG4gICAgYW5pbWF0ZU1lbnVDbG9zZSgpO1xuICB9O1xuXG4gIGNvbnN0IG9uS2V5ZG93biA9IChlKSA9PiB7XG4gICAgaWYgKGUua2V5ID09PSBcIkVzY2FwZVwiKSBjbG9zZU1lbnUoKTtcbiAgfTtcblxuICBtZW51QnRucy5mb3JFYWNoKChidG4pID0+IGJ0bi5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgdG9nZ2xlTWVudSkpO1xuICBhbmNob3JzLmZvckVhY2goKGEpID0+IGEuYWRkRXZlbnRMaXN0ZW5lcihcImNsaWNrXCIsIGNsb3NlTWVudSkpO1xuICBkb2N1bWVudC5hZGRFdmVudExpc3RlbmVyKFwia2V5ZG93blwiLCBvbktleWRvd24pO1xuXG4gIC8vIEhhbmRsZXIgcmVmcyBhcmUgdGhlIG9ubHkgc3RhdGUgdGhlIGNsZWFudXAgbmVlZHMuIE5vIGVsZW1lbnQgY2FjaGVcbiAgLy8gdG8gZ28gc3RhbGUsIG5vIG1vZHVsZSB2YXJpYWJsZSBmb3IgYSBsYXRlciB0ZWFyZG93biB0byBudWxsIG91dC5cbiAgd2luZG93LnBhZ2VDbGVhbnVwRnVuY3Rpb25zPy5hZGQoKCkgPT4ge1xuICAgIG1lbnVUaW1lbGluZT8ua2lsbCgpO1xuICAgIG1lbnVCdG5zLmZvckVhY2goKGJ0bikgPT4gYnRuLnJlbW92ZUV2ZW50TGlzdGVuZXIoXCJjbGlja1wiLCB0b2dnbGVNZW51KSk7XG4gICAgYW5jaG9ycy5mb3JFYWNoKChhKSA9PiBhLnJlbW92ZUV2ZW50TGlzdGVuZXIoXCJjbGlja1wiLCBjbG9zZU1lbnUpKTtcbiAgICBkb2N1bWVudC5yZW1vdmVFdmVudExpc3RlbmVyKFwia2V5ZG93blwiLCBvbktleWRvd24pO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gc2V0TWVudUluaXRpYWxTdGF0ZXMoZWxzKSB7XG4gIGdzYXAuc2V0KGVscy53cmFwLCB7IGF1dG9BbHBoYTogMCB9KTtcblxuICAvLyBTY29wZWQgdG8gdGhpcyBlbGVtZW50IHNldCwgc28gaXQgZGllcyB3aXRoIHRoZSBjb250YWluZXIgcmF0aGVyIHRoYW5cbiAgLy8gbGVha2luZyBhIG5ldyBtYXRjaE1lZGlhIGNvbnRleHQgb24gZXZlcnkgbmF2aWdhdGlvbi5cbiAgY29uc3QgbW0gPSBnc2FwLm1hdGNoTWVkaWEoKTtcblxuICBtbS5hZGQoXCIocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogbm8tcHJlZmVyZW5jZSlcIiwgKCkgPT4ge1xuICAgIGdzYXAuc2V0KGVscy5saW5rcywgeyB5UGVyY2VudDogODAsIG9wYWNpdHk6IDAsIHNjYWxlOiAwLjk3IH0pO1xuICAgIGdzYXAuc2V0KGVscy5tZW51Qm90dG9tLCB7IHhQZXJjZW50OiAtMTAsIG9wYWNpdHk6IDAsIHNjYWxlOiAwLjk3IH0pO1xuICB9KTtcblxuICBtbS5hZGQoXCIocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogcmVkdWNlKVwiLCAoKSA9PiB7XG4gICAgZ3NhcC5zZXQoW2Vscy5saW5rcywgZWxzLm1lbnVCb3R0b21dLCB7IHlQZXJjZW50OiAwLCB4UGVyY2VudDogMCwgb3BhY2l0eTogMCB9KTtcbiAgfSk7XG5cbiAgd2luZG93LnBhZ2VDbGVhbnVwRnVuY3Rpb25zPy5hZGQoKCkgPT4gbW0ua2lsbCgpKTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGFuaW1hdGVNZW51T3BlbigpIHtcbiAgY29uc3QgZWxzID0gZ2V0TWVudUVscygpO1xuICBpZiAoIWVscykgcmV0dXJuO1xuXG4gIG1lbnVUaW1lbGluZT8ua2lsbCgpO1xuXG4gIGRvY3VtZW50LmJvZHkuc2V0QXR0cmlidXRlKFwiZGF0YS1sZW5pcy1wcmV2ZW50XCIsIFwidHJ1ZVwiKTtcbiAgZG9jdW1lbnQuYm9keS5jbGFzc0xpc3QuYWRkKFwib3ZlcmZsb3ctaGlkZGVuXCIpO1xuXG4gIG1lbnVUaW1lbGluZSA9IGdzYXAudGltZWxpbmUoKTtcblxuICBtZW51VGltZWxpbmUudG8oZWxzLndyYXAsIHtcbiAgICBhdXRvQWxwaGE6IDEsXG4gICAgZHVyYXRpb246IFRJTUlORy5mYXN0LFxuICAgIGVhc2U6IFwiZWFzZS1tZW51XCIsXG4gIH0pO1xuXG4gIGlmIChwcmVmZXJzUmVkdWNlZE1vdGlvbigpKSB7XG4gICAgbWVudVRpbWVsaW5lLnRvKFxuICAgICAgW2Vscy5saW5rcywgZWxzLm1lbnVCb3R0b21dLFxuICAgICAgeyBvcGFjaXR5OiAxLCBkdXJhdGlvbjogVElNSU5HLmZhc3QsIGVhc2U6IFwibm9uZVwiLCBzdGFnZ2VyOiBMSU5LX1NUQUdHRVIgfSxcbiAgICAgIDBcbiAgICApO1xuICAgIHJldHVybjtcbiAgfVxuXG4gIG1lbnVUaW1lbGluZVxuICAgIC50byhcbiAgICAgIGVscy5saW5rcyxcbiAgICAgIHtcbiAgICAgICAgeVBlcmNlbnQ6IDAsXG4gICAgICAgIHNjYWxlOiAxLFxuICAgICAgICBkdXJhdGlvbjogVElNSU5HLnNsb3csXG4gICAgICAgIGVhc2U6IFwiZWFzZS10cmFuc2l0aW9uXCIsXG4gICAgICAgIHN0YWdnZXI6IExJTktfU1RBR0dFUixcbiAgICAgIH0sXG4gICAgICAwXG4gICAgKVxuICAgIC50byhlbHMubGlua3MsIHsgb3BhY2l0eTogMSwgZHVyYXRpb246IDAsIHN0YWdnZXI6IExJTktfU1RBR0dFUiB9LCAwKVxuICAgIC50byhcbiAgICAgIGVscy5tZW51Qm90dG9tLFxuICAgICAgeyB4UGVyY2VudDogMCwgc2NhbGU6IDEsIGR1cmF0aW9uOiBUSU1JTkcuc2xvdywgZWFzZTogXCJlYXNlLXRyYW5zaXRpb25cIiB9LFxuICAgICAgMC4wNVxuICAgIClcbiAgICAudG8oZWxzLm1lbnVCb3R0b20sIHsgb3BhY2l0eTogMSwgZHVyYXRpb246IDAgfSwgMC4wNSk7XG59XG5cbmV4cG9ydCBmdW5jdGlvbiBhbmltYXRlTWVudUNsb3NlKCkge1xuICBjb25zdCBlbHMgPSBnZXRNZW51RWxzKCk7XG4gIGlmICghZWxzKSByZXR1cm47XG5cbiAgbWVudVRpbWVsaW5lPy5raWxsKCk7XG5cbiAgZG9jdW1lbnQuYm9keS5yZW1vdmVBdHRyaWJ1dGUoXCJkYXRhLWxlbmlzLXByZXZlbnRcIik7XG4gIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LnJlbW92ZShcIm92ZXJmbG93LWhpZGRlblwiKTtcblxuICBtZW51VGltZWxpbmUgPSBnc2FwLnRpbWVsaW5lKHsgb25Db21wbGV0ZTogKCkgPT4gcmVzZXRNZW51KGVscykgfSk7XG5cbiAgbWVudVRpbWVsaW5lLnRvKGVscy53cmFwLCB7XG4gICAgYXV0b0FscGhhOiAwLFxuICAgIGR1cmF0aW9uOiBUSU1JTkcuZmFzdCxcbiAgICBlYXNlOiBcImVhc2UtbWVudVwiLFxuICB9KTtcbn1cblxuZnVuY3Rpb24gcmVzZXRNZW51KGVscykge1xuICBjb25zdCByZWR1Y2VkID0gcHJlZmVyc1JlZHVjZWRNb3Rpb24oKTtcbiAgZ3NhcC5zZXQoZWxzLmxpbmtzLCB7IHlQZXJjZW50OiByZWR1Y2VkID8gMCA6IDgwLCBvcGFjaXR5OiAwIH0pO1xuICBnc2FwLnNldChlbHMubWVudUJvdHRvbSwgeyB4UGVyY2VudDogcmVkdWNlZCA/IDAgOiAtMTAsIG9wYWNpdHk6IDAgfSk7XG59XG5cbi8vIE5hdmlnYXRpb24gYWxyZWFkeSBhbmltYXRlcyB0aGUgZnVsbCBwYWdlOyBkbyBub3QgcnVuIGFub3RoZXIgbWVudSBmYWRlIG92ZXIgaXQuXG5leHBvcnQgZnVuY3Rpb24gcmVzZXRNZW51Rm9yTmF2aWdhdGlvbigpIHtcbiAgbWVudVRpbWVsaW5lPy5raWxsKCk7XG4gIGNvbnN0IGVscyA9IGdldE1lbnVFbHMoKTtcbiAgaWYgKGVscykge1xuICAgIGdzYXAuc2V0KGVscy53cmFwLCB7IGF1dG9BbHBoYTogMCB9KTtcbiAgICByZXNldE1lbnUoZWxzKTtcbiAgfVxuICBkb2N1bWVudC5ib2R5LmRhdGFzZXQubmF2aWdhdGlvblN0YXR1cyA9IFwiaXMtY2xvc2VkXCI7XG4gIGRvY3VtZW50LmJvZHkucmVtb3ZlQXR0cmlidXRlKFwiZGF0YS1sZW5pcy1wcmV2ZW50XCIpO1xuICBkb2N1bWVudC5ib2R5LmNsYXNzTGlzdC5yZW1vdmUoXCJvdmVyZmxvdy1oaWRkZW5cIik7XG59XG4iLCJleHBvcnQgZnVuY3Rpb24gaW5pdFZpZGVvVGltZWxpbmUoY29udGFpbmVyID0gZG9jdW1lbnQpIHtcbiAgY29uc3QgU0xPVF9XSURUSF9WVyA9IDI2OyAgICAvLyBmaXhlZCBzcGFjaW5nIHVzZWQgb25seSBmb3IgcG9zaXRpb25pbmcsIHNhbWUgZm9yIGV2ZXJ5IGJsb2NrXG4gIGNvbnN0IEdBUF9WVyA9IDE7ICAgICAgICAgICAgLy8gdW5pZm9ybSBnYXAgYmV0d2VlbiBldmVyeSBibG9ja1xuICBjb25zdCBPVVRMSU5FX1BBRF9WVyA9IDAuNDsgIC8vIGJyZWF0aGluZyByb29tIHNvIHRoZSBmb2N1cyByaW5nIGlzbid0IGNsaXBwZWQgYnkgb3ZlcmZsb3c6aGlkZGVuXG5cbiAgZnVuY3Rpb24gdncocHgpIHsgcmV0dXJuIHB4IC8gKHdpbmRvdy5pbm5lcldpZHRoIC8gMTAwKTsgfVxuICBmdW5jdGlvbiBzeW5jV2lkdGhGcm9tRE9NKHN0YXRlLCBpZCkge1xuICAgIHN0YXRlLndpZHRoc1tpZF0gPSB2dyhzdGF0ZS5lbHNbaWRdLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpLndpZHRoKTtcbiAgfVxuXG4gIGZ1bmN0aW9uIGluaXQoKSB7XG4gICAgY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoJy5zZXJ2aWNlc19ib3R0b21fY2Fyb3VzZWwnKS5mb3JFYWNoKHNldHVwQ2Fyb3VzZWwpO1xuICB9XG5cbiAgZnVuY3Rpb24gc2V0dXBDYXJvdXNlbChjYXJvdXNlbCkge1xuICAgIGNvbnN0IGl0ZW1zID0gQXJyYXkuZnJvbShjYXJvdXNlbC5xdWVyeVNlbGVjdG9yQWxsKCc6c2NvcGUgPiAuc2VydmljZXNfYm90dG9tX3RpbWVsaW5lJykpO1xuICAgIGlmICghaXRlbXMubGVuZ3RoKSByZXR1cm47XG5cbiAgICBjb25zdCB0cmFjayA9IGRvY3VtZW50LmNyZWF0ZUVsZW1lbnQoJ2RpdicpO1xuICAgIHRyYWNrLmNsYXNzTmFtZSA9ICdzZXJ2aWNlc19ib3R0b21fdHJhY2snO1xuICAgIGNhcm91c2VsLmNsYXNzTGlzdC5hZGQoJ2lzLXRpbWVsaW5lLWVuaGFuY2VkJyk7XG4gICAgY2Fyb3VzZWwuaW5zZXJ0QmVmb3JlKHRyYWNrLCBpdGVtc1swXSk7XG4gICAgaXRlbXMuZm9yRWFjaChlbCA9PiB0cmFjay5hcHBlbmRDaGlsZChlbCkpO1xuXG4gICAgY29uc3Qgc3RhdGUgPSB7IG9yZGVyOiBbXSwgd2lkdGhzOiB7fSwgbGVmdHM6IHt9LCBlbHM6IHt9IH07XG4gICAgbGV0IG1heEhlaWdodFZ3ID0gMDtcblxuICAgIGl0ZW1zLmZvckVhY2goZWwgPT4ge1xuICAgICAgY29uc3QgaWQgPSAnYicgKyBNYXRoLnJhbmRvbSgpLnRvU3RyaW5nKDM2KS5zbGljZSgyLCA5KTtcbiAgICAgIGVsLmRhdGFzZXQuYmxvY2tJZCA9IGlkO1xuICAgICAgZWwudGFiSW5kZXggPSAwOyAvLyBtYWtlcyB0aGUgYmxvY2sgbmF0aXZlbHkgZm9jdXNhYmxlIOKAlCBzZWxlY3Rpb24gaXMganVzdCA6Zm9jdXMgaW4gQ1NTXG4gICAgICBlbC5jbGFzc0xpc3QuYWRkKCdpcy10cmFjay1ibG9jaycpOyAvLyBhZGQgZmlyc3Qgc28gQ1NTIG1pbi13aWR0aCBpcyBhbHJlYWR5IGFjdGl2ZSB3aGVuIHdlIG1lYXN1cmUgYmVsb3dcbiAgICAgIHN0YXRlLm9yZGVyLnB1c2goaWQpO1xuICAgICAgc3RhdGUuZWxzW2lkXSA9IGVsO1xuXG4gICAgICBjb25zdCBleHBsaWNpdFdpZHRoID0gcGFyc2VGbG9hdChlbC5kYXRhc2V0LndpZHRoVncpO1xuICAgICAgY29uc3QgcmVjdCA9IGVsLmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpO1xuICAgICAgc3RhdGUud2lkdGhzW2lkXSA9IE51bWJlci5pc0Zpbml0ZShleHBsaWNpdFdpZHRoKSA/IGV4cGxpY2l0V2lkdGggOiB2dyhyZWN0LndpZHRoKTtcblxuICAgICAgbWF4SGVpZ2h0VncgPSBNYXRoLm1heChtYXhIZWlnaHRWdywgdncocmVjdC5oZWlnaHQpKTtcbiAgICB9KTtcblxuICAgIHRyYWNrLnN0eWxlLmhlaWdodCA9IChtYXhIZWlnaHRWdyArIE9VVExJTkVfUEFEX1ZXICogMikgKyAndncnO1xuICAgIHJlcGFja0FuZEFwcGx5KHN0YXRlLCB0cmFjaywgbnVsbCk7XG4gICAgLy8gaWYgYW55IGV4cGxpY2l0IGRhdGEtd2lkdGgtdncgd2FzIHNtYWxsZXIgdGhhbiB0aGUgQ1NTIG1pbi13aWR0aCBmbG9vciwgdGhlIERPTSBqdXN0XG4gICAgLy8gcmVuZGVyZWQgd2lkZXIgdGhhbiBzdGF0ZS53aWR0aHMga25vd3Mg4oCUIHN5bmMgYmFjayBvbmNlIGFuZCByZS1wYWNrIGJlZm9yZSBhbnl0aGluZyBlbHNlIHJ1bnMuXG4gICAgc3RhdGUub3JkZXIuZm9yRWFjaChpZCA9PiBzeW5jV2lkdGhGcm9tRE9NKHN0YXRlLCBpZCkpO1xuICAgIHJlcGFja0FuZEFwcGx5KHN0YXRlLCB0cmFjaywgbnVsbCk7XG4gICAgYmluZEV2ZW50cyhzdGF0ZSwgdHJhY2spO1xuICB9XG5cbiAgZnVuY3Rpb24gcmVwYWNrQW5kQXBwbHkoc3RhdGUsIHRyYWNrLCBleGNsdWRlSWQpIHtcbiAgICBsZXQgbGVmdCA9IE9VVExJTkVfUEFEX1ZXO1xuICAgIHN0YXRlLm9yZGVyLmZvckVhY2goaWQgPT4ge1xuICAgICAgc3RhdGUubGVmdHNbaWRdID0gbGVmdDtcbiAgICAgIC8vIG5ldmVyIGxldCB0aGUgZml4ZWQgZm9vdHByaW50IGJlIHNtYWxsZXIgdGhhbiB0aGUgYmxvY2sncyByZWFsIHdpZHRoLCBvciBpdCdkIG92ZXJsYXAgaW1tZWRpYXRlbHlcbiAgICAgIGNvbnN0IGZvb3RwcmludCA9IE1hdGgubWF4KFNMT1RfV0lEVEhfVlcsIHN0YXRlLndpZHRoc1tpZF0pO1xuICAgICAgbGVmdCArPSBmb290cHJpbnQgKyBHQVBfVlc7XG4gICAgICBjb25zdCBlbCA9IHN0YXRlLmVsc1tpZF07XG4gICAgICBlbC5zdHlsZS53aWR0aCA9IHN0YXRlLndpZHRoc1tpZF0gKyAndncnO1xuICAgICAgZWwuc3R5bGUudG9wID0gT1VUTElORV9QQURfVlcgKyAndncnO1xuICAgICAgaWYgKGlkICE9PSBleGNsdWRlSWQpIGVsLnN0eWxlLmxlZnQgPSBzdGF0ZS5sZWZ0c1tpZF0gKyAndncnO1xuICAgIH0pO1xuICAgIHRyYWNrLnN0eWxlLndpZHRoID0gTWF0aC5tYXgoMCwgbGVmdCAtIEdBUF9WVyArIE9VVExJTkVfUEFEX1ZXKSArICd2dyc7XG4gIH1cblxuICBmdW5jdGlvbiBiaW5kRXZlbnRzKHN0YXRlLCB0cmFjaykge1xuICAgIHN0YXRlLm9yZGVyLmZvckVhY2goaWQgPT4ge1xuICAgICAgY29uc3QgZWwgPSBzdGF0ZS5lbHNbaWRdO1xuICAgICAgY29uc3QgaGFuZGxlcyA9IGVsLnF1ZXJ5U2VsZWN0b3JBbGwoJy5zZXJ2aWNlc19ib3R0b21fZHJhZycpO1xuICAgICAgY29uc3QgaGFuZGxlTCA9IGhhbmRsZXNbMF07XG4gICAgICBjb25zdCBoYW5kbGVSID0gaGFuZGxlc1sxXTtcbiAgICAgIGNvbnN0IHZpc3VhbCA9IGVsLnF1ZXJ5U2VsZWN0b3IoJy5zZXJ2aWNlc19ib3R0b21fdmlzdWFsJykgfHwgZWw7XG5cbiAgICAgIC8vIGNsaWNraW5nIGFueXdoZXJlIG9uIHRoZSBjYXJkICh0aXRsZSwgcGFkZGluZywgZXRjLikgc2VsZWN0cyBpdCwgZXZlbiBpZiBpdCdzIG5vdCBhIGRyYWcvcmVzaXplXG4gICAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVyZG93bicsICgpID0+IGVsLmZvY3VzKCkpO1xuXG4gICAgICB2aXN1YWwuc3R5bGUudG91Y2hBY3Rpb24gPSAnbm9uZSc7XG4gICAgICB2aXN1YWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBlID0+IHN0YXJ0RHJhZyhlLCBzdGF0ZSwgdHJhY2ssIGlkKSk7XG5cbiAgICAgIGlmIChoYW5kbGVMKSB7IGhhbmRsZUwuc3R5bGUudG91Y2hBY3Rpb24gPSAnbm9uZSc7IGhhbmRsZUwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcmRvd24nLCBlID0+IHN0YXJ0UmVzaXplKGUsIHN0YXRlLCB0cmFjaywgaWQsICdsZWZ0JykpOyB9XG4gICAgICBpZiAoaGFuZGxlUikgeyBoYW5kbGVSLnN0eWxlLnRvdWNoQWN0aW9uID0gJ25vbmUnOyBoYW5kbGVSLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJkb3duJywgZSA9PiBzdGFydFJlc2l6ZShlLCBzdGF0ZSwgdHJhY2ssIGlkLCAncmlnaHQnKSk7IH1cbiAgICB9KTtcbiAgfVxuXG4gIGZ1bmN0aW9uIHN0YXJ0RHJhZyhlLCBzdGF0ZSwgdHJhY2ssIGlkKSB7XG4gICAgZS5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIGNvbnN0IGVsID0gc3RhdGUuZWxzW2lkXTtcbiAgICBlbC5mb2N1cygpO1xuICAgIGNvbnN0IHN0YXJ0WCA9IGUuY2xpZW50WDtcbiAgICBjb25zdCBzdGFydExlZnRWdyA9IHN0YXRlLmxlZnRzW2lkXTtcbiAgICBsZXQgZHJhZ2dpbmcgPSBmYWxzZTtcbiAgICBjb25zdCBUSFJFU0hPTEQgPSA0OyAvLyBweCDigJQgcmF3IHBvaW50ZXIgdG9sZXJhbmNlIGJlZm9yZSBhIGNsaWNrIGJlY29tZXMgYSBkcmFnXG5cbiAgICBlbC5zZXRQb2ludGVyQ2FwdHVyZShlLnBvaW50ZXJJZCk7XG5cbiAgICBmdW5jdGlvbiBvbk1vdmUoZXYpIHtcbiAgICAgIGNvbnN0IGR4UHggPSBldi5jbGllbnRYIC0gc3RhcnRYO1xuICAgICAgaWYgKCFkcmFnZ2luZykge1xuICAgICAgICBpZiAoTWF0aC5hYnMoZHhQeCkgPCBUSFJFU0hPTEQpIHJldHVybjtcbiAgICAgICAgZHJhZ2dpbmcgPSB0cnVlO1xuICAgICAgICBlbC5jbGFzc0xpc3QuYWRkKCdpcy1kcmFnZ2luZycpO1xuICAgICAgICBlbC5zdHlsZS56SW5kZXggPSAxMDtcbiAgICAgIH1cbiAgICAgIGNvbnN0IGN1cnJlbnRMZWZ0VncgPSBNYXRoLm1heChPVVRMSU5FX1BBRF9WVywgc3RhcnRMZWZ0VncgKyB2dyhkeFB4KSk7XG4gICAgICBlbC5zdHlsZS5sZWZ0ID0gY3VycmVudExlZnRWdyArICd2dyc7XG4gICAgICBtYXliZVJlb3JkZXIoc3RhdGUsIHRyYWNrLCBpZCwgY3VycmVudExlZnRWdyk7XG4gICAgfVxuXG4gICAgZnVuY3Rpb24gb25VcChldikge1xuICAgICAgZWwucmVsZWFzZVBvaW50ZXJDYXB0dXJlKGV2LnBvaW50ZXJJZCk7XG4gICAgICBlbC5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIG9uTW92ZSk7XG4gICAgICBlbC5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVydXAnLCBvblVwKTtcbiAgICAgIGVsLmNsYXNzTGlzdC5yZW1vdmUoJ2lzLWRyYWdnaW5nJyk7XG4gICAgICBlbC5zdHlsZS56SW5kZXggPSAnJztcbiAgICAgIGlmIChkcmFnZ2luZykgcmVwYWNrQW5kQXBwbHkoc3RhdGUsIHRyYWNrLCBudWxsKTsgLy8gc25hcCBpbnRvIGZpbmFsIHNsb3RcbiAgICB9XG5cbiAgICBlbC5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIG9uTW92ZSk7XG4gICAgZWwuYWRkRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgb25VcCk7XG4gIH1cblxuICBmdW5jdGlvbiBtYXliZVJlb3JkZXIoc3RhdGUsIHRyYWNrLCBkcmFnZ2VkSWQsIGRyYWdnZWRMZWZ0VncpIHtcbiAgICBjb25zdCBvdGhlcnMgPSBzdGF0ZS5vcmRlci5maWx0ZXIoaWQgPT4gaWQgIT09IGRyYWdnZWRJZCk7XG4gICAgbGV0IGxlZnQgPSBPVVRMSU5FX1BBRF9WVywgbmV3SW5kZXggPSBvdGhlcnMubGVuZ3RoO1xuICAgIGZvciAobGV0IGkgPSAwOyBpIDwgb3RoZXJzLmxlbmd0aDsgaSsrKSB7XG4gICAgICBjb25zdCBmb290cHJpbnQgPSBNYXRoLm1heChTTE9UX1dJRFRIX1ZXLCBzdGF0ZS53aWR0aHNbb3RoZXJzW2ldXSk7XG4gICAgICBjb25zdCBtaWQgPSBsZWZ0ICsgZm9vdHByaW50IC8gMjtcbiAgICAgIGlmIChkcmFnZ2VkTGVmdFZ3IDwgbWlkKSB7IG5ld0luZGV4ID0gaTsgYnJlYWs7IH1cbiAgICAgIGxlZnQgKz0gZm9vdHByaW50ICsgR0FQX1ZXO1xuICAgIH1cbiAgICBjb25zdCBuZXdPcmRlciA9IG90aGVycy5zbGljZSgpO1xuICAgIG5ld09yZGVyLnNwbGljZShuZXdJbmRleCwgMCwgZHJhZ2dlZElkKTtcbiAgICBpZiAobmV3T3JkZXIuam9pbignLCcpICE9PSBzdGF0ZS5vcmRlci5qb2luKCcsJykpIHtcbiAgICAgIHN0YXRlLm9yZGVyID0gbmV3T3JkZXI7XG4gICAgICByZXBhY2tBbmRBcHBseShzdGF0ZSwgdHJhY2ssIGRyYWdnZWRJZCk7IC8vIGV2ZXJ5b25lIGJ1dCB0aGUgZHJhZ2dlZCBibG9jayByZS1zZXR0bGVzXG4gICAgfVxuICB9XG5cbiAgZnVuY3Rpb24gc3RhcnRSZXNpemUoZSwgc3RhdGUsIHRyYWNrLCBpZCwgc2lkZSkge1xuICAgIGUucHJldmVudERlZmF1bHQoKTtcbiAgICBlLnN0b3BQcm9wYWdhdGlvbigpO1xuICAgIGNvbnN0IGVsID0gc3RhdGUuZWxzW2lkXTtcbiAgICBlbC5mb2N1cygpO1xuICAgIGNvbnN0IGhhbmRsZSA9IGUuY3VycmVudFRhcmdldDtcbiAgICBoYW5kbGUuc2V0UG9pbnRlckNhcHR1cmUoZS5wb2ludGVySWQpO1xuICAgIGVsLmNsYXNzTGlzdC5hZGQoJ2lzLXJlc2l6aW5nJyk7XG5cbiAgICBjb25zdCBzdGFydFggPSBlLmNsaWVudFg7XG4gICAgY29uc3Qgc3RhcnRXaWR0aFZ3ID0gc3RhdGUud2lkdGhzW2lkXTtcbiAgICBjb25zdCBzdGFydExlZnRWdyA9IHN0YXRlLmxlZnRzW2lkXTtcbiAgICBjb25zdCBpZHggPSBzdGF0ZS5vcmRlci5pbmRleE9mKGlkKTtcbiAgICBjb25zdCBwcmV2SWQgPSBpZHggPiAwID8gc3RhdGUub3JkZXJbaWR4IC0gMV0gOiBudWxsO1xuICAgIGNvbnN0IG5leHRJZCA9IGlkeCA8IHN0YXRlLm9yZGVyLmxlbmd0aCAtIDEgPyBzdGF0ZS5vcmRlcltpZHggKyAxXSA6IG51bGw7XG5cbiAgICBjb25zdCBtaW5MZWZ0VncgPSBwcmV2SWQgPyBzdGF0ZS5sZWZ0c1twcmV2SWRdICsgc3RhdGUud2lkdGhzW3ByZXZJZF0gKyBHQVBfVlcgOiBPVVRMSU5FX1BBRF9WVztcbiAgICBjb25zdCBtYXhSaWdodFZ3ID0gbmV4dElkID8gc3RhdGUubGVmdHNbbmV4dElkXSAtIEdBUF9WVyA6IEluZmluaXR5OyAvLyBoYXJkIHN0b3AgYXQgbmVpZ2hib3IncyBhY3R1YWwgZWRnZVxuXG5cbiAgICBjb25zdCBtaW5XaWR0aFZ3ID0gdncocGFyc2VGbG9hdChnZXRDb21wdXRlZFN0eWxlKGVsKS5taW5XaWR0aCkpIHx8IDA7XG5cbiAgICBmdW5jdGlvbiBvbk1vdmUoZXYpIHtcbiAgICAgIGNvbnN0IGR4VncgPSB2dyhldi5jbGllbnRYIC0gc3RhcnRYKTtcbiAgICAgIGlmIChzaWRlID09PSAncmlnaHQnKSB7XG4gICAgICAgIGNvbnN0IHByb3Bvc2VkV2lkdGggPSBjbGFtcChzdGFydFdpZHRoVncgKyBkeFZ3LCBtaW5XaWR0aFZ3LCBtYXhSaWdodFZ3IC0gc3RhcnRMZWZ0VncpO1xuICAgICAgICBlbC5zdHlsZS53aWR0aCA9IHByb3Bvc2VkV2lkdGggKyAndncnO1xuICAgICAgfSBlbHNlIHtcbiAgICAgICAgY29uc3Qgc3RhcnRBYnNSaWdodCA9IHN0YXJ0TGVmdFZ3ICsgc3RhcnRXaWR0aFZ3O1xuICAgICAgICBjb25zdCBuZXdMZWZ0ID0gY2xhbXAoc3RhcnRMZWZ0VncgKyBkeFZ3LCBtaW5MZWZ0VncsIHN0YXJ0QWJzUmlnaHQgLSBtaW5XaWR0aFZ3KTtcbiAgICAgICAgc3RhdGUubGVmdHNbaWRdID0gbmV3TGVmdDtcbiAgICAgICAgZWwuc3R5bGUubGVmdCA9IG5ld0xlZnQgKyAndncnO1xuICAgICAgICBlbC5zdHlsZS53aWR0aCA9IChzdGFydEFic1JpZ2h0IC0gbmV3TGVmdCkgKyAndncnO1xuICAgICAgfVxuICAgICAgc3luY1dpZHRoRnJvbURPTShzdGF0ZSwgaWQpOyAvLyBzdGlsbCBjb3JyZWN0IGFueSB0aW55IHJvdW5kaW5nIHZzIENTUydzIG93biByZXNvbHZlZCB2YWx1ZVxuICAgIH1cblxuICAgIGZ1bmN0aW9uIG9uVXAoZXYpIHtcbiAgICAgIGhhbmRsZS5yZWxlYXNlUG9pbnRlckNhcHR1cmUoZXYucG9pbnRlcklkKTtcbiAgICAgIGhhbmRsZS5yZW1vdmVFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIG9uTW92ZSk7XG4gICAgICBoYW5kbGUucmVtb3ZlRXZlbnRMaXN0ZW5lcigncG9pbnRlcnVwJywgb25VcCk7XG4gICAgICBlbC5jbGFzc0xpc3QucmVtb3ZlKCdpcy1yZXNpemluZycpO1xuICAgIH1cblxuICAgIGhhbmRsZS5hZGRFdmVudExpc3RlbmVyKCdwb2ludGVybW92ZScsIG9uTW92ZSk7XG4gICAgaGFuZGxlLmFkZEV2ZW50TGlzdGVuZXIoJ3BvaW50ZXJ1cCcsIG9uVXApO1xuICB9XG5cbiAgZnVuY3Rpb24gY2xhbXAodiwgbWluLCBtYXgpIHsgcmV0dXJuIE1hdGgubWF4KG1pbiwgTWF0aC5taW4obWF4LCB2KSk7IH1cblxuICBpbml0KCk7XG59IiwiaW1wb3J0IHsgY3JlYXRlUGFnZUV2ZW50cywgb25QYWdlU3VzcGVuZCB9IGZyb20gXCIuLi91dGlscy9saWZlY3ljbGUuanNcIjtcbi8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09IC8vXG4vLyBIT01FIFBBR0Vcbi8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09IC8vXG5cbmltcG9ydCB7IFRJTUlORyB9IGZyb20gXCIuLi91dGlscy9jb25maWcuanNcIjtcbmltcG9ydCB7IGluaXRWaWRlb1RpbWVsaW5lIH0gZnJvbSBcIi4uL2NvbXBvbmVudHMvdmlkZW9UaW1lbGluZS5qc1wiXG5pbXBvcnQgeyBpbml0SG9tZVNjcm9sbCB9IGZyb20gXCIuLi9jb21wb25lbnRzL3Njcm9sbEFuaW1hdGlvbnMuanNcIlxuaW1wb3J0IHsgaW5pdExpZ2h0Ym94UGxheWVyIH0gZnJvbSBcIi4uL2NvbXBvbmVudHMvaW5pdFZpZGVvU2V0dXAuanNcIlxuaW1wb3J0IHsgaW5pdEltYWdlQ3ljbGVyIH0gZnJvbSBcIi4uL3V0aWxzL3V0aWxpdGllcy5qc1wiXG5cbmZ1bmN0aW9uIG5vcm1hbGl6ZVNvY2lhbFByb2plY3RMaW5rcyhjb250YWluZXIpIHtcbiAgY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoXCJhW2hyZWZdXCIpLmZvckVhY2goKGxpbmspID0+IHtcbiAgICB0cnkge1xuICAgICAgY29uc3QgdXJsID0gbmV3IFVSTChcbiAgICAgICAgbGluay5nZXRBdHRyaWJ1dGUoXCJocmVmXCIpLFxuICAgICAgICB3aW5kb3cubG9jYXRpb24ub3JpZ2luXG4gICAgICApO1xuXG4gICAgICBjb25zdCBtYXRjaCA9IHVybC5wYXRobmFtZS5tYXRjaChcbiAgICAgICAgL15cXC9zb2NpYWwtY29udGVudFxcLyhbXi9dKylcXC8/JC9cbiAgICAgICk7XG5cbiAgICAgIGlmICh1cmwub3JpZ2luICE9PSB3aW5kb3cubG9jYXRpb24ub3JpZ2luIHx8ICFtYXRjaCkgcmV0dXJuO1xuXG4gICAgICB1cmwucGF0aG5hbWUgPSBcIi9zb2NpYWwtY29udGVudFwiO1xuICAgICAgdXJsLnNlYXJjaFBhcmFtcy5zZXQoXCJwcm9qZWN0XCIsIGRlY29kZVVSSUNvbXBvbmVudChtYXRjaFsxXSkpO1xuXG4gICAgICBsaW5rLnNldEF0dHJpYnV0ZShcImhyZWZcIiwgYCR7dXJsLnBhdGhuYW1lfSR7dXJsLnNlYXJjaH0ke3VybC5oYXNofWApO1xuICAgIH0gY2F0Y2gge1xuICAgICAgLy8gSWdub3JlIG1hbGZvcm1lZCBVUkxzLlxuICAgIH1cbiAgfSk7XG59XG5cbi8vIFN0b3JlIHBlci12aXNpdCBpbnRybyBkYXRhIGluIG9wdGlvbnMuc3RhdGU7IHJldHVybiBjbGVhbnVwIGZyb20gc2V0SW5pdGlhbFN0YXRlcy5cbmZ1bmN0aW9uIGluaXRCZWZvcmVFbnRlcihjb250YWluZXIpIHtcbiAgbm9ybWFsaXplU29jaWFsUHJvamVjdExpbmtzKGNvbnRhaW5lcik7XG4gIGluaXRJbWFnZUN5Y2xlcihcbiAgICBjb250YWluZXIucXVlcnlTZWxlY3RvcihcIi5oZXJvX2hvbWVfY29udGFpbl92aWRlb1wiKSxcbiAgICB7XG4gICAgICBpbWFnZVNlbGVjdG9yOiBcIi51LWhlcm8tY3ljbGVcIixcbiAgICAgIHN0YXJ0SW1tZWRpYXRlbHk6IHRydWUsXG4gICAgfVxuICApO1xuXG4gIGluaXRNYXJxdWVlU2Nyb2xsRGlyZWN0aW9uKGNvbnRhaW5lcik7XG59XG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuLy8gMS4gSU5JVElBTCBTVEFURVMg4oCUIGxpZ2h0d2VpZ2h0IHByZXBhcmF0aW9uIGJlZm9yZSB0aGUgcGFnZSBzbGlkZXMgaW5cbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG5mdW5jdGlvbiBzZXRJbml0aWFsU3RhdGVzKGNvbnRhaW5lciwgeyByZWR1Y2VkTW90aW9uLCBzdGF0ZSB9KSB7XG4gIC8vIHF1ZXJ5U2VsZWN0b3Igc2VsZWN0cyB0aGUgb3V0ZXIgd3JhcHBlcjsgdGhlIGxpdmUgbWFya3VwIGhhcyBhIG5lc3RlZCBjb3B5LlxuICBzdGF0ZS5oZXJvVmlzdWFsID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoXCIuaGVyb19ob21lX2NvbnRhaW5fdmlkZW9cIik7XG4gIHN0YXRlLmhlcm9Db250YWluID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoXCJbZGF0YS1pbWFnZS1pbm5lcl1cIilcbiAgc3RhdGUuc2VydmljZUxpc3RzID0gWy4uLmNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKFwiLmhlcm9faG9tZV9zZXJ2aWNlLWxpc3RcIildO1xuICBzdGF0ZS5zZXJ2aWNlcyA9IFsuLi5jb250YWluZXIucXVlcnlTZWxlY3RvckFsbChcIi5oZXJvX2hvbWVfc2VydmljZS1saXN0IC5nX2V5ZWJyb3dfc3BhblwiKV07XG4gIC8vIHN0YXRlLmJvdHRvbVRvcCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKFwiLmhlcm9faG9tZV9ib3R0b20tdG9wXCIpO1xuICBzdGF0ZS5jYXJvdXNlbCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKFwiLmhlcm9fYm90dG9tX2Nhcm91c2VsXCIpO1xuXG4gIGlmIChyZWR1Y2VkTW90aW9uKSByZXR1cm47XG5cbiAgaWYgKHN0YXRlLmhlcm9WaXN1YWwpIHtcbiAgICBnc2FwLnNldChzdGF0ZS5oZXJvVmlzdWFsLCB7IGNsaXBQYXRoOiBcImluc2V0KDUwJSAwJSA1MCUgMTAwJSByb3VuZCAwLjI1cmVtKVwiLCBzY2FsZTogMC43NywgeFBlcmNlbnQ6IDE1LCB0cmFuc2Zvcm1PcmlnaW46IFwiY2VudGVyIGNlbnRlclwiLCB9KTtcbiAgfVxuICBpZiAoc3RhdGUuaGVyb0NvbnRhaW4pIHtcbiAgICBnc2FwLnNldChzdGF0ZS5oZXJvQ29udGFpbiwge3NjYWxlOiAxLjR9KVxuICB9XG4gIGlmIChzdGF0ZS5zZXJ2aWNlcy5sZW5ndGgpIHtcbiAgICBnc2FwLnNldChzdGF0ZS5zZXJ2aWNlcywgeyBhdXRvQWxwaGE6IDAsIHg6IDU1IH0pO1xuICB9XG4gIC8vIGlmIChzdGF0ZS5ib3R0b21Ub3ApIGdzYXAuc2V0KHN0YXRlLmJvdHRvbVRvcCwgeyBhdXRvQWxwaGE6IDAsIHhQZXJjZW50OiAxNSB9KTtcbiAgaWYgKHN0YXRlLmNhcm91c2VsKSBnc2FwLnNldChzdGF0ZS5jYXJvdXNlbCwgeyBhdXRvQWxwaGE6IDAsIHhQZXJjZW50OiA4IH0pO1xufVxuXG4vLyBSdW5zIG9uIGZpcnN0IGxvYWQgYW5kIGV2ZXJ5IGluY29taW5nIEhvbWUgdHJhbnNpdGlvbiwgYWxvbmdzaWRlIHNoYXJlZCB0ZXh0LlxuZnVuY3Rpb24gZW50ZXIoY29udGFpbmVyLCB7IGlzRmlyc3RMb2FkLCByZWR1Y2VkTW90aW9uLCBzdGF0ZSB9KSB7XG4gIGNvbnN0IHRsID0gZ3NhcC50aW1lbGluZSh7IGRlZmF1bHRzOiB7IGVhc2U6IFwiZWFzZS10cmFuc2l0aW9uXCIgfSB9KTtcbiAgdGwuYWRkTGFiZWwoXCJ0ZXh0XCIsIGlzRmlyc3RMb2FkID8gMCA6IDAuNCk7XG5cbiAgaWYgKHJlZHVjZWRNb3Rpb24pIHtcbiAgICBpZiAoc3RhdGUuaGVyb1Zpc3VhbCkgZ3NhcC5zZXQoc3RhdGUuaGVyb1Zpc3VhbCwgeyBjbGVhclByb3BzOiBcImNsaXBQYXRoXCIgfSk7XG4gICAgaWYgKHN0YXRlLmhlcm9Db250YWluKSBnc2FwLnNldChzdGF0ZWEuaGVyb0NvbnRhaW4sIHsgY2xlYXJQcm9wczogXCJ0cmFuc2Zvcm1cIiB9KVxuICAgIGlmIChzdGF0ZS5zZXJ2aWNlcy5sZW5ndGgpIHtcbiAgICAgIGdzYXAuc2V0KHN0YXRlLnNlcnZpY2VzLCB7IGNsZWFyUHJvcHM6IFwib3BhY2l0eSx2aXNpYmlsaXR5LHRyYW5zZm9ybVwiIH0pO1xuICAgIH1cbiAgICAvLyBpZiAoc3RhdGUuYm90dG9tVG9wKSBnc2FwLnNldChzdGF0ZS5ib3R0b21Ub3AsIHsgY2xlYXJQcm9wczogXCJvcGFjaXR5LHZpc2liaWxpdHksdHJhbnNmb3JtXCIgfSk7XG4gICAgaWYgKHN0YXRlLmNhcm91c2VsKSBnc2FwLnNldChzdGF0ZS5jYXJvdXNlbCwgeyBjbGVhclByb3BzOiBcIm9wYWNpdHksdmlzaWJpbGl0eSx0cmFuc2Zvcm1cIiB9KTtcbiAgICByZXR1cm4gdGw7XG4gIH1cblxuICAvLyBSZXZlYWwgZnJvbSB0aGUgY2VudGVyIHdpdGhvdXQgbW92aW5nIHRoZSBzdXJyb3VuZGluZyB0ZXh0LlxuICBpZiAoc3RhdGUuaGVyb1Zpc3VhbCkge1xuICAgIHRsLnRvKHN0YXRlLmhlcm9WaXN1YWwsIHtcbiAgICAgIGNsaXBQYXRoOiBcImluc2V0KDAlIDAlIDAlIDAlIHJvdW5kIDAuMjVyZW0pXCIsXG4gICAgICBzY2FsZTogMSxcbiAgICAgIGR1cmF0aW9uOiAwLjg3NSxcbiAgICAgIHhQZXJjZW50OiAwLFxuICAgICAgY2xlYXJQcm9wczogXCJjbGlwUGF0aFwiLFxuICAgIH0sIFwidGV4dCs9MC4zMlwiKS50byhzdGF0ZS5oZXJvQ29udGFpbiwge1xuICAgICAgc2NhbGU6IDEsXG4gICAgICBkdXJhdGlvbjogMC44NzUsXG4gICAgfSwgXCI8XCIpXG4gIH1cblxuICAvLyBSZXN0YXJ0IHRoZSBzdGFnZ2VyIGZvciBlYWNoIGRlc2t0b3AvbW9iaWxlIGxpc3QuXG4gIHN0YXRlLnNlcnZpY2VMaXN0cy5mb3JFYWNoKChsaXN0KSA9PiB7XG4gICAgY29uc3QgbGFiZWxzID0gbGlzdC5xdWVyeVNlbGVjdG9yQWxsKFwiLmdfZXllYnJvd19zcGFuXCIpO1xuICAgIGlmICghbGFiZWxzLmxlbmd0aCkgcmV0dXJuO1xuXG4gICAgdGwudG8obGFiZWxzLCB7XG4gICAgICBhdXRvQWxwaGE6IDEsXG4gICAgICBkdXJhdGlvbjogMCxcbiAgICAgIHN0YWdnZXI6IDAuMDMsXG4gICAgICBpbW1lZGlhdGVSZW5kZXI6IGZhbHNlLFxuICAgIH0sIFwidGV4dCs9MC40XCIpLnRvKGxhYmVscywge1xuICAgICAgeDogMCxcbiAgICAgIGR1cmF0aW9uOiAwLjY1LFxuICAgICAgc3RhZ2dlcjogMC4wMyxcbiAgICAgIGNsZWFyUHJvcHM6IFwib3BhY2l0eSx2aXNpYmlsaXR5LHRyYW5zZm9ybVwiLFxuICAgIH0sIFwiPFwiKTtcbiAgfSk7XG5cbiAgLy8gaWYgKHN0YXRlLmJvdHRvbVRvcCkge1xuICAvLyAgIHRsLnRvKHN0YXRlLmJvdHRvbVRvcCwge1xuICAvLyAgICAgeFBlcmNlbnQ6IDAsXG4gIC8vICAgICBkdXJhdGlvbjogMSxcbiAgLy8gICAgIGVhc2U6IFwiZWFzZS10cmFuc2l0aW9uXCIsXG4gIC8vICAgICBjbGVhclByb3BzOiBcInRyYW5zZm9ybVwiLFxuICAvLyAgIH0sIFwidGV4dCs9MC41NVwiKS50byhzdGF0ZS5ib3R0b21Ub3AsIHtcbiAgLy8gICAgIGF1dG9BbHBoYTogMSxcbiAgLy8gICAgIGR1cmF0aW9uOiAwLFxuICAvLyAgICAgZWFzZTogXCJub25lXCIsXG4gIC8vICAgICBjbGVhclByb3BzOiBcIm9wYWNpdHksdmlzaWJpbGl0eVwiLFxuICAvLyAgIH0sIFwiPFwiKVxuICAvLyB9XG5cbiAgLy8gRmFkZSBvbmx5IHRoZSBjYXJvdXNlbCB3cmFwcGVyOyBpdHMgY2hpbGRyZW4gcmV0YWluIHRoZWlyIG1hcnF1ZWUgbW90aW9uLlxuICBpZiAoc3RhdGUuY2Fyb3VzZWwpIHtcbiAgICB0bC50byhzdGF0ZS5jYXJvdXNlbCwge1xuICAgICAgeFBlcmNlbnQ6IDAsXG4gICAgICBkdXJhdGlvbjogMSxcbiAgICAgIGVhc2U6IFwiZWFzZS10cmFuc2l0aW9uXCIsXG4gICAgICBjbGVhclByb3BzOiBcInRyYW5zZm9ybVwiLFxuICAgIH0sIFwidGV4dCs9MC42XCIpLnRvKHN0YXRlLmNhcm91c2VsLCB7XG4gICAgICBhdXRvQWxwaGE6IDEsXG4gICAgICBkdXJhdGlvbjogMCxcbiAgICAgIGVhc2U6IFwibm9uZVwiLFxuICAgICAgY2xlYXJQcm9wczogXCJvcGFjaXR5LHZpc2liaWxpdHlcIixcbiAgICB9LCBcIjxcIilcbiAgfVxuXG4gIHJldHVybiB0bDtcbn1cblxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbi8vIDMuIElOSVQg4oCUIGludGVyYWN0aXZlIHNldHVwIGFmdGVyIHRoZSBwYWdlIGlzIGluIG5vcm1hbCBmbG93XG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuZnVuY3Rpb24gaW5pdE1hcnF1ZWVTY3JvbGxEaXJlY3Rpb24oY29udGFpbmVyKSB7XG4gIGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1tYXJxdWVlLXNjcm9sbC1kaXJlY3Rpb24tdGFyZ2V0XScpLmZvckVhY2goKG1hcnF1ZWUpID0+IHtcbiAgICAvLyBRdWVyeSBtYXJxdWVlIGVsZW1lbnRzXG4gICAgY29uc3QgbWFycXVlZUNvbnRlbnQgPSBtYXJxdWVlLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLW1hcnF1ZWUtY29sbGVjdGlvbi10YXJnZXRdJyk7XG4gICAgY29uc3QgbWFycXVlZVNjcm9sbCA9IG1hcnF1ZWUucXVlcnlTZWxlY3RvcignW2RhdGEtbWFycXVlZS1zY3JvbGwtdGFyZ2V0XScpO1xuICAgIGlmICghbWFycXVlZUNvbnRlbnQgfHwgIW1hcnF1ZWVTY3JvbGwpIHJldHVybjtcblxuICAgIC8vIEdldCBkYXRhIGF0dHJpYnV0ZXNcbiAgICBjb25zdCB7IG1hcnF1ZWVTcGVlZDogc3BlZWQsIG1hcnF1ZWVEaXJlY3Rpb246IGRpcmVjdGlvbiwgbWFycXVlZUR1cGxpY2F0ZTogZHVwbGljYXRlLCBtYXJxdWVlU2Nyb2xsU3BlZWQ6IHNjcm9sbFNwZWVkIH0gPSBtYXJxdWVlLmRhdGFzZXQ7XG5cbiAgICAvLyBDb252ZXJ0IGRhdGEgYXR0cmlidXRlcyB0byB1c2FibGUgdHlwZXNcbiAgICBjb25zdCBtYXJxdWVlU3BlZWRBdHRyID0gcGFyc2VGbG9hdChzcGVlZCk7XG4gICAgY29uc3QgbWFycXVlZURpcmVjdGlvbkF0dHIgPSBkaXJlY3Rpb24gPT09ICdyaWdodCcgPyAxIDogLTE7IC8vIDEgZm9yIHJpZ2h0LCAtMSBmb3IgbGVmdFxuICAgIGNvbnN0IGR1cGxpY2F0ZUFtb3VudCA9IHBhcnNlSW50KGR1cGxpY2F0ZSB8fCAwKTtcbiAgICBjb25zdCBzY3JvbGxTcGVlZEF0dHIgPSBwYXJzZUZsb2F0KHNjcm9sbFNwZWVkKTtcbiAgICBjb25zdCBzcGVlZE11bHRpcGxpZXIgPSB3aW5kb3cuaW5uZXJXaWR0aCA8IDQ3OSA/IDAuMjUgOiB3aW5kb3cuaW5uZXJXaWR0aCA8IDk5MSA/IDAuNSA6IDE7XG5cbiAgICBsZXQgbWFycXVlZVNwZWVkID0gbWFycXVlZVNwZWVkQXR0ciAqIChtYXJxdWVlQ29udGVudC5vZmZzZXRXaWR0aCAvIHdpbmRvdy5pbm5lcldpZHRoKSAqIHNwZWVkTXVsdGlwbGllcjtcblxuICAgIC8vIFByZWNvbXB1dGUgc3R5bGVzIGZvciB0aGUgc2Nyb2xsIGNvbnRhaW5lclxuICAgIG1hcnF1ZWVTY3JvbGwuc3R5bGUubWFyZ2luTGVmdCA9IGAke3Njcm9sbFNwZWVkQXR0ciAqIC0xfSVgO1xuICAgIG1hcnF1ZWVTY3JvbGwuc3R5bGUud2lkdGggPSBgJHsoc2Nyb2xsU3BlZWRBdHRyICogMikgKyAxMDB9JWA7XG5cbiAgICAvLyBEdXBsaWNhdGUgbWFycXVlZSBjb250ZW50XG4gICAgaWYgKGR1cGxpY2F0ZUFtb3VudCA+IDApIHtcbiAgICAgIGNvbnN0IGZyYWdtZW50ID0gZG9jdW1lbnQuY3JlYXRlRG9jdW1lbnRGcmFnbWVudCgpO1xuICAgICAgZm9yIChsZXQgaSA9IDA7IGkgPCBkdXBsaWNhdGVBbW91bnQ7IGkrKykge1xuICAgICAgICBmcmFnbWVudC5hcHBlbmRDaGlsZChtYXJxdWVlQ29udGVudC5jbG9uZU5vZGUodHJ1ZSkpO1xuICAgICAgfVxuICAgICAgbWFycXVlZVNjcm9sbC5hcHBlbmRDaGlsZChmcmFnbWVudCk7XG4gICAgfVxuXG4gICAgLy8gR1NBUCBhbmltYXRpb24gZm9yIG1hcnF1ZWUgY29udGVudFxuICAgIGNvbnN0IG1hcnF1ZWVJdGVtcyA9IG1hcnF1ZWUucXVlcnlTZWxlY3RvckFsbCgnW2RhdGEtbWFycXVlZS1jb2xsZWN0aW9uLXRhcmdldF0nKTtcbiAgICBjb25zdCBhbmltYXRpb24gPSBnc2FwLnRvKG1hcnF1ZWVJdGVtcywge1xuICAgICAgeFBlcmNlbnQ6IC0xMDAsIC8vIE1vdmUgY29tcGxldGVseSBvdXQgb2Ygdmlld1xuICAgICAgcmVwZWF0OiAtMSxcbiAgICAgIGR1cmF0aW9uOiBtYXJxdWVlU3BlZWQsXG4gICAgICBlYXNlOiAnbGluZWFyJ1xuICAgIH0pLnRvdGFsUHJvZ3Jlc3MoMC41KTtcblxuICAgIC8vIEluaXRpYWxpemUgbWFycXVlZSBpbiB0aGUgY29ycmVjdCBkaXJlY3Rpb25cbiAgICBnc2FwLnNldChtYXJxdWVlSXRlbXMsIHsgeFBlcmNlbnQ6IG1hcnF1ZWVEaXJlY3Rpb25BdHRyID09PSAxID8gMTAwIDogLTEwMCB9KTtcbiAgICBhbmltYXRpb24udGltZVNjYWxlKG1hcnF1ZWVEaXJlY3Rpb25BdHRyKTsgLy8gU2V0IGNvcnJlY3QgZGlyZWN0aW9uXG4gICAgYW5pbWF0aW9uLnBsYXkoKTsgLy8gU3RhcnQgYW5pbWF0aW9uIGltbWVkaWF0ZWx5XG5cbiAgICAvLyBTZXQgaW5pdGlhbCBtYXJxdWVlIHN0YXR1c1xuICAgIG1hcnF1ZWUuc2V0QXR0cmlidXRlKCdkYXRhLW1hcnF1ZWUtc3RhdHVzJywgJ25vcm1hbCcpO1xuXG4gICAgLy8gU2Nyb2xsVHJpZ2dlciBsb2dpYyBmb3IgZGlyZWN0aW9uIGludmVyc2lvblxuICAgIFNjcm9sbFRyaWdnZXIuY3JlYXRlKHtcbiAgICAgIHRyaWdnZXI6IG1hcnF1ZWUsXG4gICAgICBzdGFydDogJ3RvcCBib3R0b20nLFxuICAgICAgZW5kOiAnYm90dG9tIHRvcCcsXG4gICAgICBvblVwZGF0ZTogKHNlbGYpID0+IHtcbiAgICAgICAgY29uc3QgaXNJbnZlcnRlZCA9IHNlbGYuZGlyZWN0aW9uID09PSAxOyAvLyBTY3JvbGxpbmcgZG93blxuICAgICAgICBjb25zdCBjdXJyZW50RGlyZWN0aW9uID0gaXNJbnZlcnRlZCA/IC1tYXJxdWVlRGlyZWN0aW9uQXR0ciA6IG1hcnF1ZWVEaXJlY3Rpb25BdHRyO1xuXG4gICAgICAgIC8vIFVwZGF0ZSBhbmltYXRpb24gZGlyZWN0aW9uIGFuZCBtYXJxdWVlIHN0YXR1c1xuICAgICAgICBhbmltYXRpb24udGltZVNjYWxlKGN1cnJlbnREaXJlY3Rpb24pO1xuICAgICAgICBtYXJxdWVlLnNldEF0dHJpYnV0ZSgnZGF0YS1tYXJxdWVlLXN0YXR1cycsIGlzSW52ZXJ0ZWQgPyAnbm9ybWFsJyA6ICdpbnZlcnRlZCcpO1xuICAgICAgfVxuICAgIH0pO1xuXG4gICAgLy8gRXh0cmEgc3BlZWQgZWZmZWN0IG9uIHNjcm9sbFxuICAgIGNvbnN0IHRsID0gZ3NhcC50aW1lbGluZSh7XG4gICAgICBzY3JvbGxUcmlnZ2VyOiB7XG4gICAgICAgIHRyaWdnZXI6IG1hcnF1ZWUsXG4gICAgICAgIHN0YXJ0OiAnMCUgMTAwJScsXG4gICAgICAgIGVuZDogJzEwMCUgMCUnLFxuICAgICAgICBzY3J1YjogMFxuICAgICAgfVxuICAgIH0pO1xuXG4gICAgY29uc3Qgc2Nyb2xsU3RhcnQgPSBtYXJxdWVlRGlyZWN0aW9uQXR0ciA9PT0gLTEgPyBzY3JvbGxTcGVlZEF0dHIgOiAtc2Nyb2xsU3BlZWRBdHRyO1xuICAgIGNvbnN0IHNjcm9sbEVuZCA9IC1zY3JvbGxTdGFydDtcblxuICAgIHRsLmZyb21UbyhtYXJxdWVlU2Nyb2xsLCB7IHg6IGAke3Njcm9sbFN0YXJ0fXZ3YCB9LCB7IHg6IGAke3Njcm9sbEVuZH12d2AsIGVhc2U6ICdub25lJyB9KTtcbiAgfSk7XG59XG5cbmZ1bmN0aW9uIGluaXRBY2NvcmRpb25DU1MoY29udGFpbmVyKSB7XG4gIGNvbnN0IGV2ZW50cyA9IGNyZWF0ZVBhZ2VFdmVudHMoKTtcbiAgY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWFjY29yZGlvbi1jc3MtaW5pdF0nKS5mb3JFYWNoKChhY2NvcmRpb24pID0+IHtcbiAgICBjb25zdCBjbG9zZVNpYmxpbmdzID0gYWNjb3JkaW9uLmdldEF0dHJpYnV0ZSgnZGF0YS1hY2NvcmRpb24tY2xvc2Utc2libGluZ3MnKSA9PT0gJ3RydWUnO1xuXG4gICAgLy8gTWFrZSB0aGUgZmlyc3QgaXRlbSBhY3RpdmUgb24gbG9hZFxuICAgIGNvbnN0IGZpcnN0SXRlbSA9IGFjY29yZGlvbi5xdWVyeVNlbGVjdG9yKCdbZGF0YS1hY2NvcmRpb24tc3RhdHVzXScpO1xuICAgIGlmIChmaXJzdEl0ZW0pIGZpcnN0SXRlbS5zZXRBdHRyaWJ1dGUoJ2RhdGEtYWNjb3JkaW9uLXN0YXR1cycsICdhY3RpdmUnKTtcblxuICAgIGV2ZW50cy5vbihhY2NvcmRpb24sICdjbGljaycsIChldmVudCkgPT4ge1xuICAgICAgY29uc3QgdG9nZ2xlID0gZXZlbnQudGFyZ2V0LmNsb3Nlc3QoJ1tkYXRhLWFjY29yZGlvbi10b2dnbGVdJyk7XG4gICAgICBpZiAoIXRvZ2dsZSkgcmV0dXJuOyAvLyBFeGl0IGlmIHRoZSBjbGlja2VkIGVsZW1lbnQgaXMgbm90IGEgdG9nZ2xlXG5cbiAgICAgIGNvbnN0IHNpbmdsZUFjY29yZGlvbiA9IHRvZ2dsZS5jbG9zZXN0KCdbZGF0YS1hY2NvcmRpb24tc3RhdHVzXScpO1xuICAgICAgaWYgKCFzaW5nbGVBY2NvcmRpb24pIHJldHVybjsgLy8gRXhpdCBpZiBubyBhY2NvcmRpb24gY29udGFpbmVyIGlzIGZvdW5kXG5cbiAgICAgIGNvbnN0IGlzQWN0aXZlID0gc2luZ2xlQWNjb3JkaW9uLmdldEF0dHJpYnV0ZSgnZGF0YS1hY2NvcmRpb24tc3RhdHVzJykgPT09ICdhY3RpdmUnO1xuICAgICAgc2luZ2xlQWNjb3JkaW9uLnNldEF0dHJpYnV0ZSgnZGF0YS1hY2NvcmRpb24tc3RhdHVzJywgaXNBY3RpdmUgPyAnbm90LWFjdGl2ZScgOiAnYWN0aXZlJyk7XG5cbiAgICAgIC8vIFdoZW4gW2RhdGEtYWNjb3JkaW9uLWNsb3NlLXNpYmxpbmdzPVwidHJ1ZVwiXVxuICAgICAgaWYgKGNsb3NlU2libGluZ3MgJiYgIWlzQWN0aXZlKSB7XG4gICAgICAgIGFjY29yZGlvbi5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1hY2NvcmRpb24tc3RhdHVzPVwiYWN0aXZlXCJdJykuZm9yRWFjaCgoc2libGluZykgPT4ge1xuICAgICAgICAgIGlmIChzaWJsaW5nICE9PSBzaW5nbGVBY2NvcmRpb24pIHNpYmxpbmcuc2V0QXR0cmlidXRlKCdkYXRhLWFjY29yZGlvbi1zdGF0dXMnLCAnbm90LWFjdGl2ZScpO1xuICAgICAgICB9KTtcbiAgICAgIH1cbiAgICB9KTtcbiAgfSk7XG59XG5mdW5jdGlvbiBpbml0U2VydmljZXNIb3Zlcihjb250YWluZXIpIHtcbiAgY29uc3QgZXZlbnRzID0gY3JlYXRlUGFnZUV2ZW50cygpO1xuICBkb2N1bWVudC5mb250cy5yZWFkeS50aGVuKCgpID0+IHtcbiAgICBpZiAoZXZlbnRzLmRpc3Bvc2VkKSByZXR1cm47XG4gICAgY29uc3QgY2FyZHMgPSBjb250YWluZXIucXVlcnlTZWxlY3RvckFsbCgnLnNlcnZpY2VzX2hvbWVfaXRlbScpO1xuXG5cblxuICAgIGNvbnN0IGhlYWRpbmdzID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoJy5zZXJ2aWNlc19ob21lX2hlYWRpbmcnKVxuXG4gICAgZnVuY3Rpb24gYWN0aXZhdGVIZWFkaW5nKGhlYWRpbmcpIHtcbiAgICAgIGNvbnN0IHRleHQgPSBoZWFkaW5nLnF1ZXJ5U2VsZWN0b3IoJy5zZXJ2aWNlc19ob21lX3RleHQnKVxuICAgICAgaWYgKCF0ZXh0KSByZXR1cm5cblxuICAgICAgaWYgKHRleHQuY2xhc3NMaXN0LmNvbnRhaW5zKCdob3ZlcmVkJykpIHtcbiAgICAgICAgaWYgKHRleHQuY2xhc3NMaXN0LmNvbnRhaW5zKCdvdXRybycpKSB7XG4gICAgICAgICAgdGV4dC5jbGFzc0xpc3QucmVtb3ZlKCdvdXRybycpXG4gICAgICAgICAgaWYgKHRleHQudGwpIHtcbiAgICAgICAgICAgIHRleHQudGwudGltZVNjYWxlKDEpXG4gICAgICAgICAgICB0ZXh0LnRsLnBsYXkoKVxuICAgICAgICAgIH1cbiAgICAgICAgfVxuICAgICAgICByZXR1cm5cbiAgICAgIH1cbiAgICAgIHRleHQuY2xhc3NMaXN0LmFkZCgnaG92ZXJlZCcpXG5cbiAgICAgIGNvbnN0IHdvcmRzID0gQXJyYXkuZnJvbSh0ZXh0LnF1ZXJ5U2VsZWN0b3JBbGwoJy53b3JkJykpXG4gICAgICBpZiAoIXdvcmRzLmxlbmd0aCkgcmV0dXJuXG5cbiAgICAgIGNvbnN0IHNwbGl0SW5kZXggPSB3b3Jkcy5sZW5ndGggJSAyID09PSAwID8gd29yZHMubGVuZ3RoIC8gMiAtIDEgOiAwXG4gICAgICBjb25zdCBsZWZ0V29yZHMgPSB3b3Jkcy5zbGljZSgwLCBzcGxpdEluZGV4ICsgMSlcbiAgICAgIGNvbnN0IHJpZ2h0V29yZHMgPSB3b3Jkcy5zbGljZShzcGxpdEluZGV4ICsgMSlcblxuICAgICAgY29uc3QgbWVkaWEgPSB0ZXh0LnBhcmVudEVsZW1lbnQucXVlcnlTZWxlY3RvcignLnNlcnZpY2VzX2hvbWVfdmlzdWFsJylcbiAgICAgIGNvbnN0IGluZGV4ID0gaGVhZGluZy5xdWVyeVNlbGVjdG9yKCcuc2VydmljZXNfaG9tZV9pbmRleCcpXG4gICAgICBjb25zdCB0ZXh0UmVjdCA9IHRleHQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KClcbiAgICAgIGNvbnN0IGxhc3RMZWZ0V29yZCA9IGxlZnRXb3Jkc1tsZWZ0V29yZHMubGVuZ3RoIC0gMV1cbiAgICAgIGNvbnN0IGZpcnN0UmlnaHRXb3JkID0gcmlnaHRXb3Jkc1swXVxuXG4gICAgICBjb25zdCBib3VuZGFyeUxlZnQgPSBsYXN0TGVmdFdvcmQgPyBsYXN0TGVmdFdvcmQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkucmlnaHQgOiB0ZXh0UmVjdC5sZWZ0XG4gICAgICBjb25zdCBib3VuZGFyeVJpZ2h0ID0gZmlyc3RSaWdodFdvcmQgPyBmaXJzdFJpZ2h0V29yZC5nZXRCb3VuZGluZ0NsaWVudFJlY3QoKS5sZWZ0IDogdGV4dFJlY3QucmlnaHRcbiAgICAgIGNvbnN0IGxlZnREaXN0YW5jZSA9IChib3VuZGFyeUxlZnQgKyBib3VuZGFyeVJpZ2h0KSAvIDIgLSB0ZXh0UmVjdC5sZWZ0XG5cbiAgICAgIGNvbnN0IEdBUF9QWCA9IDEyXG4gICAgICBjb25zdCBtZWRpYVdpZHRoID0gbWVkaWEuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCkud2lkdGhcbiAgICAgIGNvbnN0IHB1c2hEaXN0YW5jZSA9IG1lZGlhV2lkdGggLyAyICsgR0FQX1BYXG5cbiAgICAgIGNvbnN0IHRsID0gZ3NhcC50aW1lbGluZSh7XG4gICAgICAgIG9uUmV2ZXJzZUNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgICAgdGV4dC5jbGFzc0xpc3QucmVtb3ZlKCdob3ZlcmVkJylcbiAgICAgICAgICB0ZXh0LmNsYXNzTGlzdC5yZW1vdmUoJ291dHJvJylcbiAgICAgICAgfVxuICAgICAgfSlcbiAgICAgIHRleHQudGwgPSB0bFxuXG4gICAgICB0bC5mcm9tVG8obWVkaWEsIHsgeDogbGVmdERpc3RhbmNlLCB4UGVyY2VudDogLTUwIH0sIHtcbiAgICAgICAgY2xpcFBhdGg6ICdpbnNldCgwJSAwJSByb3VuZCAwLjI1cmVtKScsXG4gICAgICAgIGR1cmF0aW9uOiBUSU1JTkcubWVkaXVtLFxuICAgICAgICBlYXNlOiAnZWFzZS10cmFuc2l0aW9uJyxcbiAgICAgICAgZWFzZVJldmVyc2U6IHRydWUsXG4gICAgICB9LCAwKVxuXG4gICAgICBpZiAobGVmdFdvcmRzLmxlbmd0aCkgdGwudG8obGVmdFdvcmRzLCB7IHg6IC1wdXNoRGlzdGFuY2UsIGR1cmF0aW9uOiBUSU1JTkcubWVkaXVtLCBlYXNlOiAnZWFzZS10cmFuc2l0aW9uJywgZWFzZVJldmVyc2U6IHRydWUgfSwgMClcbiAgICAgIGlmIChyaWdodFdvcmRzLmxlbmd0aCkgdGwudG8ocmlnaHRXb3JkcywgeyB4OiBwdXNoRGlzdGFuY2UsIGR1cmF0aW9uOiBUSU1JTkcubWVkaXVtLCBlYXNlOiAnZWFzZS10cmFuc2l0aW9uJywgZWFzZVJldmVyc2U6IHRydWUgfSwgMClcbiAgICAgIGlmIChpbmRleCkgdGwudG8oaW5kZXgsIHsgeDogcHVzaERpc3RhbmNlLCBkdXJhdGlvbjogVElNSU5HLm1lZGl1bSwgZWFzZTogJ2Vhc2UtdHJhbnNpdGlvbicsIGVhc2VSZXZlcnNlOiB0cnVlIH0sIDApXG4gICAgfVxuXG4gICAgZnVuY3Rpb24gZGVhY3RpdmF0ZUhlYWRpbmcoaGVhZGluZykge1xuICAgICAgY29uc3QgdGV4dCA9IGhlYWRpbmcucXVlcnlTZWxlY3RvcignLnNlcnZpY2VzX2hvbWVfdGV4dCcpXG4gICAgICBpZiAoIXRleHQpIHJldHVyblxuICAgICAgY2xlYXJUaW1lb3V0KHRleHQuX2xlYXZlVGltZW91dClcbiAgICAgIHRleHQuX2xlYXZlVGltZW91dCA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgICBpZiAoIXRleHQuY2xhc3NMaXN0LmNvbnRhaW5zKCdvdXRybycpKSB7XG4gICAgICAgICAgdGV4dC5jbGFzc0xpc3QuYWRkKCdvdXRybycpXG4gICAgICAgICAgaWYgKHRleHQudGwpIHtcbiAgICAgICAgICAgIHRleHQudGwudGltZVNjYWxlKHRleHQudGwuZHVyYXRpb24oKSAvIFRJTUlORy5mYXN0KVxuICAgICAgICAgICAgdGV4dC50bC5yZXZlcnNlKClcbiAgICAgICAgICB9XG4gICAgICAgIH1cbiAgICAgIH0sIDYwKVxuICAgIH1cblxuICAgIGhlYWRpbmdzLmZvckVhY2goaGVhZGluZyA9PiB7XG4gICAgICBjb25zdCB0ZXh0ID0gaGVhZGluZy5xdWVyeVNlbGVjdG9yKCcuc2VydmljZXNfaG9tZV90ZXh0JylcbiAgICAgIGlmICghdGV4dCkgcmV0dXJuXG4gICAgICB3cmFwV29yZHNJblNwYW4odGV4dClcbiAgICAgIHdpbmRvdy5wYWdlQ2xlYW51cEZ1bmN0aW9ucy5hZGQoKCkgPT4geyBjbGVhclRpbWVvdXQodGV4dC5fbGVhdmVUaW1lb3V0KTsgdGV4dC50bD8ua2lsbCgpOyB9KTtcblxuICAgICAgY29uc3QgYWNjb3JkaW9uSXRlbSA9IGhlYWRpbmcuY2xvc2VzdCgnW2RhdGEtYWNjb3JkaW9uLXN0YXR1c10nKVxuXG4gICAgICBmdW5jdGlvbiBpc0FjY29yZGlvbkFjdGl2ZSgpIHtcbiAgICAgICAgcmV0dXJuIGFjY29yZGlvbkl0ZW0gJiYgYWNjb3JkaW9uSXRlbS5nZXRBdHRyaWJ1dGUoJ2RhdGEtYWNjb3JkaW9uLXN0YXR1cycpID09PSAnYWN0aXZlJ1xuICAgICAgfVxuXG4gICAgICBldmVudHMub24oaGVhZGluZywgJ21vdXNlZW50ZXInLCAoKSA9PiBhY3RpdmF0ZUhlYWRpbmcoaGVhZGluZykpXG4gICAgICBldmVudHMub24oaGVhZGluZywgJ21vdXNlbGVhdmUnLCAoKSA9PiB7XG4gICAgICAgIGlmIChpc0FjY29yZGlvbkFjdGl2ZSgpKSByZXR1cm5cbiAgICAgICAgZGVhY3RpdmF0ZUhlYWRpbmcoaGVhZGluZylcbiAgICAgIH0pXG5cbiAgICAgIGlmIChhY2NvcmRpb25JdGVtKSB7XG4gICAgICAgIGlmIChpc0FjY29yZGlvbkFjdGl2ZSgpKSBhY3RpdmF0ZUhlYWRpbmcoaGVhZGluZylcblxuICAgICAgICBjb25zdCBvYnNlcnZlciA9IG5ldyBNdXRhdGlvbk9ic2VydmVyKCgpID0+IHtcbiAgICAgICAgICBpZiAoaXNBY2NvcmRpb25BY3RpdmUoKSkge1xuICAgICAgICAgICAgYWN0aXZhdGVIZWFkaW5nKGhlYWRpbmcpXG4gICAgICAgICAgfSBlbHNlIGlmICghaGVhZGluZy5tYXRjaGVzKCc6aG92ZXInKSkge1xuICAgICAgICAgICAgLy8gQWNjb3JkaW9uIHR1cm5lZCBvZmYsIGJ1dCBpZiB0aGUgY3Vyc29yIGlzIHN0aWxsIG9uIHRoZSBoZWFkaW5nLFxuICAgICAgICAgICAgLy8gaG92ZXIgaXMgbm93IHRoZSByZWFzb24gaXQncyBvcGVuIOKAlCBkb24ndCBjb2xsYXBzZSB1bmRlciBpdC5cbiAgICAgICAgICAgIC8vIFRoZSBtb3VzZWxlYXZlIGhhbmRsZXIgYWJvdmUgd2lsbCBjb2xsYXBzZSBpdCBvbmNlIHRoZSBjdXJzb3IgYWN0dWFsbHkgbGVhdmVzLlxuICAgICAgICAgICAgZGVhY3RpdmF0ZUhlYWRpbmcoaGVhZGluZylcbiAgICAgICAgICB9XG4gICAgICAgIH0pXG4gICAgICAgIG9ic2VydmVyLm9ic2VydmUoYWNjb3JkaW9uSXRlbSwgeyBhdHRyaWJ1dGVzOiB0cnVlLCBhdHRyaWJ1dGVGaWx0ZXI6IFsnZGF0YS1hY2NvcmRpb24tc3RhdHVzJ10gfSlcbiAgICAgICAgd2luZG93LnBhZ2VDbGVhbnVwRnVuY3Rpb25zLmFkZCgoKSA9PiBvYnNlcnZlci5kaXNjb25uZWN0KCkpO1xuICAgICAgfVxuICAgIH0pXG4gIH0pXG5cbiAgZnVuY3Rpb24gd3JhcFdvcmRzSW5TcGFuKGVsZW1lbnQpIHtcbiAgICBjb25zdCB0ZXh0U3RyID0gZWxlbWVudC50ZXh0Q29udGVudFxuICAgIGNvbnN0IHdvcmRzID0gdGV4dFN0ci50cmltKCkuc3BsaXQoL1xccysvKVxuICAgIGVsZW1lbnQuaW5uZXJIVE1MID0gd29yZHNcbiAgICAgIC5tYXAoKHdvcmQsIGkpID0+IHtcbiAgICAgICAgY29uc3Qgc3BhbiA9ICc8c3BhbiBjbGFzcz1cIndvcmRcIj4nICsgd29yZCArICc8L3NwYW4+J1xuICAgICAgICByZXR1cm4gaSA8IHdvcmRzLmxlbmd0aCAtIDEgPyBzcGFuICsgJyAnIDogc3BhblxuICAgICAgfSlcbiAgICAgIC5qb2luKCcnKVxuICB9XG5cbiAgaW5pdEltYWdlQ3ljbGVyKGNvbnRhaW5lciwge1xuICAgIGl0ZW1TZWxlY3RvcjogJy5zZXJ2aWNlc19ob21lX2l0ZW0nLFxuICAgIGltYWdlU2VsZWN0b3I6ICcuc2VydmljZXNfaG9tZV92aXN1YWwtaXRlbScsXG4gIH0pO1xufVxuZnVuY3Rpb24gaW5pdFRlc3RpbW9uaWFsU2xpZGVyKGNvbnRhaW5lcikge1xuICBjb25zdCBzbGlkZXJXcmFwcGVyID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXNtb29vdGh5PVwiMVwiXScpXG4gIGNvbnN0IHByb2dyZXNzQmFyID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXRlc3RpbW9uaWFsLXByb2dyZXNzXScpXG4gIGNvbnN0IHByZXZCdG4gPSBjb250YWluZXIucXVlcnlTZWxlY3RvcignW2RhdGEtdGVzdGltb25pYWwtcHJldl0nKVxuICBjb25zdCBuZXh0QnRuID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXRlc3RpbW9uaWFsLW5leHRdJylcblxuICBpZiAoIXNsaWRlcldyYXBwZXIgfHwgdHlwZW9mIFNtb29vdGh5ID09PSBcInVuZGVmaW5lZFwiKSByZXR1cm47XG4gIGNvbnN0IGV2ZW50cyA9IGNyZWF0ZVBhZ2VFdmVudHMoKTtcbiAgY29uc3Qgc2xpZGVyID0gbmV3IFNtb29vdGh5KHNsaWRlcldyYXBwZXIsIHtcbiAgICBpbmZpbml0ZTogZmFsc2UsXG4gICAgc25hcDogdHJ1ZSxcbiAgICBkcmFnU2Vuc2l0aXZpdHk6IDAuMDA1LFxuICAgIGxlcnBGYWN0b3I6IDAuMjMsXG4gICAgc2Nyb2xsU2Vuc2l0aXZpdHk6IDEsXG4gICAgb25VcGRhdGU6IChjb3JlKSA9PiB7XG4gICAgICBpZiAocHJvZ3Jlc3NCYXIpIHByb2dyZXNzQmFyLnN0eWxlLnRyYW5zZm9ybSA9IGBzY2FsZVgoJHtjb3JlLnByb2dyZXNzfSlgXG4gICAgfSxcbiAgfSlcblxuICBpZiAocHJldkJ0bikgZXZlbnRzLm9uKHByZXZCdG4sICdjbGljaycsICgpID0+IHNsaWRlci5nb1RvUHJldigpKVxuICBpZiAobmV4dEJ0bikgZXZlbnRzLm9uKG5leHRCdG4sICdjbGljaycsICgpID0+IHNsaWRlci5nb1RvTmV4dCgpKVxuXG4gIGxldCBmcmFtZUlkO1xuICBsZXQgc3RvcHBlZCA9IGZhbHNlO1xuICBmdW5jdGlvbiBhbmltYXRlKCkge1xuICAgIGlmIChzdG9wcGVkKSByZXR1cm47XG4gICAgc2xpZGVyLnVwZGF0ZSgpO1xuICAgIGZyYW1lSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUoYW5pbWF0ZSk7XG4gIH1cbiAgY29uc3Qgc3RvcCA9ICgpID0+IHsgc3RvcHBlZCA9IHRydWU7IGNhbmNlbEFuaW1hdGlvbkZyYW1lKGZyYW1lSWQpOyB9O1xuICBvblBhZ2VTdXNwZW5kKHN0b3ApO1xuICB3aW5kb3cucGFnZUNsZWFudXBGdW5jdGlvbnMuYWRkKCgpID0+IHsgc3RvcCgpOyBzbGlkZXIuZGVzdHJveT8uKCk7IH0pO1xuICBhbmltYXRlKCk7XG59XG5cbmZ1bmN0aW9uIGluaXRDdGFIb3Zlcihjb250YWluZXIpIHtcbiAgY29uc3Qgcm9vdHMgPSBjb250YWluZXIucXVlcnlTZWxlY3RvckFsbCgnLnByb2plY3RzX2hvbWVfY3RhJyk7XG4gIGlmICghcm9vdHMubGVuZ3RoKSByZXR1cm47XG5cbiAgY29uc3QgQVRUUiA9ICdkYXRhLWN0YS1ob3Zlcic7XG4gIGNvbnN0IERFRkFVTFRfS0VZID0gJ2xhdW5jaCc7XG4gIGNvbnN0IFNDQUxFX0ZST00gPSAxLjI7XG5cbiAgcm9vdHMuZm9yRWFjaCgocm9vdCkgPT4ge1xuICAgIGNvbnN0IHZpc3VhbHMgPSBuZXcgTWFwKCk7XG4gICAgcm9vdC5xdWVyeVNlbGVjdG9yQWxsKCcucHJvamVjdHNfaG9tZV9iZy12aXN1YWwnKS5mb3JFYWNoKChlbCkgPT4ge1xuICAgICAgY29uc3Qga2V5ID0gZWwuZ2V0QXR0cmlidXRlKEFUVFIpO1xuICAgICAgaWYgKGtleSkgdmlzdWFscy5zZXQoa2V5LCBlbCk7XG4gICAgfSk7XG5cbiAgICBjb25zdCB0cmlnZ2VycyA9IFsuLi5yb290LnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWJ1dHRvbi0wOTddJyldLmZpbHRlcigoZWwpID0+XG4gICAgICBlbC5oYXNBdHRyaWJ1dGUoQVRUUilcbiAgICApO1xuXG4gICAgaWYgKHZpc3VhbHMuc2l6ZSA8IDIgfHwgIXRyaWdnZXJzLmxlbmd0aCkgcmV0dXJuO1xuXG4gICAgLy8gSlMgb3ducyB0aGUgc3RhY2ssIHNvIERPTSBvcmRlciBkb2Vzbid0IGRlY2lkZSB0aGUgcmVzdGluZyBpbWFnZS5cbiAgICBjb25zdCBzZXRCYXNlID0gKG1vdGlvbikgPT4ge1xuICAgICAgdmlzdWFscy5mb3JFYWNoKChlbCwga2V5KSA9PiB7XG4gICAgICAgIGNvbnN0IGlzRGVmYXVsdCA9IGtleSA9PT0gREVGQVVMVF9LRVk7XG4gICAgICAgIGdzYXAuc2V0KGVsLCB7XG4gICAgICAgICAgYXV0b0FscGhhOiBpc0RlZmF1bHQgPyAxIDogMCxcbiAgICAgICAgICBzY2FsZTogaXNEZWZhdWx0IHx8ICFtb3Rpb24gPyAxIDogU0NBTEVfRlJPTSxcbiAgICAgICAgICB6SW5kZXg6IGlzRGVmYXVsdCA/IDEgOiAyLFxuICAgICAgICAgIHRyYW5zZm9ybU9yaWdpbjogJ2NlbnRlciBjZW50ZXInLFxuICAgICAgICB9KTtcbiAgICAgIH0pO1xuICAgIH07XG5cbiAgICBjb25zdCBtbSA9IGdzYXAubWF0Y2hNZWRpYSgpO1xuXG4gICAgbW0uYWRkKFxuICAgICAge1xuICAgICAgICBtb3Rpb246ICcoaG92ZXI6IGhvdmVyKSBhbmQgKHBvaW50ZXI6IGZpbmUpIGFuZCAocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogbm8tcHJlZmVyZW5jZSknLFxuICAgICAgICByZWR1Y2VkOiAnKGhvdmVyOiBob3ZlcikgYW5kIChwb2ludGVyOiBmaW5lKSBhbmQgKHByZWZlcnMtcmVkdWNlZC1tb3Rpb246IHJlZHVjZSknLFxuICAgICAgfSxcbiAgICAgIChjdHgpID0+IHtcbiAgICAgICAgY29uc3QgeyBtb3Rpb24gfSA9IGN0eC5jb25kaXRpb25zO1xuICAgICAgICBzZXRCYXNlKG1vdGlvbik7XG5cbiAgICAgICAgbGV0IGFjdGl2ZUtleSA9IERFRkFVTFRfS0VZO1xuXG4gICAgICAgIGNvbnN0IHNob3cgPSAoa2V5KSA9PiB7XG4gICAgICAgICAgaWYgKGtleSA9PT0gYWN0aXZlS2V5IHx8ICF2aXN1YWxzLmhhcyhrZXkpKSByZXR1cm47XG5cbiAgICAgICAgICBjb25zdCBpbmNvbWluZyA9IHZpc3VhbHMuZ2V0KGtleSk7XG4gICAgICAgICAgY29uc3Qgb3V0Z29pbmcgPSB2aXN1YWxzLmdldChhY3RpdmVLZXkpO1xuICAgICAgICAgIGFjdGl2ZUtleSA9IGtleTtcblxuICAgICAgICAgIGdzYXAuc2V0KG91dGdvaW5nLCB7IHpJbmRleDogMSB9KTtcbiAgICAgICAgICBnc2FwLnNldChpbmNvbWluZywgeyB6SW5kZXg6IDIgfSk7XG5cbiAgICAgICAgICBpZiAoIW1vdGlvbikge1xuICAgICAgICAgICAgZ3NhcC5zZXQob3V0Z29pbmcsIHsgYXV0b0FscGhhOiAwIH0pO1xuICAgICAgICAgICAgZ3NhcC5zZXQoaW5jb21pbmcsIHsgYXV0b0FscGhhOiAxIH0pO1xuICAgICAgICAgICAgcmV0dXJuO1xuICAgICAgICAgIH1cblxuICAgICAgICAgIC8vIE9ubHkgc25hcCBiYWNrIHRvIHRoZSBzdGFydCBzY2FsZSBpZiBpdCdzIGZ1bGx5IGhpZGRlbi4gQ2F1Z2h0XG4gICAgICAgICAgLy8gbWlkLWZhZGUsIGl0IHJldGFyZ2V0cyBmcm9tIHdoZXJlIGl0IGlzIOKAlCBzbmFwcGluZyBhIHZpc2libGVcbiAgICAgICAgICAvLyBpbWFnZSB0byAxLjIgaXMgYSBqdW1wLlxuICAgICAgICAgIGlmIChnc2FwLmdldFByb3BlcnR5KGluY29taW5nLCAnb3BhY2l0eScpID09PSAwKSB7XG4gICAgICAgICAgICBnc2FwLnNldChpbmNvbWluZywgeyBzY2FsZTogU0NBTEVfRlJPTSB9KTtcbiAgICAgICAgICB9XG5cbiAgICAgICAgICBnc2FwLnRvKGluY29taW5nLCB7XG4gICAgICAgICAgICBzY2FsZTogMSxcbiAgICAgICAgICAgIGR1cmF0aW9uOiBUSU1JTkcubm9ybWFsLFxuICAgICAgICAgICAgZWFzZTogJ2Vhc2UtdHJhbnNpdGlvbicsXG4gICAgICAgICAgICBvdmVyd3JpdGU6ICdhdXRvJyxcbiAgICAgICAgICB9KTtcbiAgICAgICAgICBnc2FwLnRvKGluY29taW5nLCB7XG4gICAgICAgICAgICBhdXRvQWxwaGE6IDEsXG4gICAgICAgICAgICBkdXJhdGlvbjogVElNSU5HLmZhc3QsXG4gICAgICAgICAgICBlYXNlOiAnbm9uZScsXG4gICAgICAgICAgICBvdmVyd3JpdGU6ICdhdXRvJyxcbiAgICAgICAgICB9KTtcblxuICAgICAgICAgIGdzYXAudG8ob3V0Z29pbmcsIHtcbiAgICAgICAgICAgIGF1dG9BbHBoYTogMCxcbiAgICAgICAgICAgIGR1cmF0aW9uOiBUSU1JTkcuZmFzdCxcbiAgICAgICAgICAgIGVhc2U6ICdub25lJyxcbiAgICAgICAgICAgIG92ZXJ3cml0ZTogJ2F1dG8nLFxuICAgICAgICAgIH0pO1xuICAgICAgICB9O1xuXG4gICAgICAgIGNvbnN0IGJvdW5kID0gdHJpZ2dlcnMubWFwKChlbCkgPT4ge1xuICAgICAgICAgIGNvbnN0IGtleSA9IGVsLmdldEF0dHJpYnV0ZShBVFRSKTtcbiAgICAgICAgICBjb25zdCBvbkVudGVyID0gKCkgPT4gc2hvdyhrZXkpO1xuICAgICAgICAgIGNvbnN0IG9uRm9jdXMgPSAoKSA9PiBzaG93KGtleSk7XG4gICAgICAgICAgZWwuYWRkRXZlbnRMaXN0ZW5lcignbW91c2VlbnRlcicsIG9uRW50ZXIpO1xuICAgICAgICAgIGVsLmFkZEV2ZW50TGlzdGVuZXIoJ2ZvY3VzJywgb25Gb2N1cyk7XG4gICAgICAgICAgcmV0dXJuIHsgZWwsIG9uRW50ZXIsIG9uRm9jdXMgfTtcbiAgICAgICAgfSk7XG5cbiAgICAgICAgLy8gTGVhdmluZyB0aGUgd2hvbGUgYmxvY2sgcmV0dXJucyB0byB0aGUgZGVmYXVsdCBpbWFnZSDigJQgcGVyLWJ1dHRvblxuICAgICAgICAvLyBsZWF2ZSBoYW5kbGVycyB3b3VsZCBmbGFzaCB0aGUgZGVmYXVsdCB3aGlsZSBjcm9zc2luZyB0aGUgZ2FwLlxuICAgICAgICBjb25zdCBvblJvb3RMZWF2ZSA9ICgpID0+IHNob3coREVGQVVMVF9LRVkpO1xuICAgICAgICByb290LmFkZEV2ZW50TGlzdGVuZXIoJ21vdXNlbGVhdmUnLCBvblJvb3RMZWF2ZSk7XG5cbiAgICAgICAgcmV0dXJuICgpID0+IHtcbiAgICAgICAgICBib3VuZC5mb3JFYWNoKCh7IGVsLCBvbkVudGVyLCBvbkZvY3VzIH0pID0+IHtcbiAgICAgICAgICAgIGVsLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ21vdXNlZW50ZXInLCBvbkVudGVyKTtcbiAgICAgICAgICAgIGVsLnJlbW92ZUV2ZW50TGlzdGVuZXIoJ2ZvY3VzJywgb25Gb2N1cyk7XG4gICAgICAgICAgfSk7XG4gICAgICAgICAgcm9vdC5yZW1vdmVFdmVudExpc3RlbmVyKCdtb3VzZWxlYXZlJywgb25Sb290TGVhdmUpO1xuICAgICAgICAgIGdzYXAua2lsbFR3ZWVuc09mKFsuLi52aXN1YWxzLnZhbHVlcygpXSk7XG4gICAgICAgIH07XG4gICAgICB9XG4gICAgKTtcblxuICAgIC8vIFRvdWNoIGFuZCBjb2Fyc2UgcG9pbnRlcnMgbmV2ZXIgZW50ZXIgZWl0aGVyIGNvbnRleHQgYWJvdmUsXG4gICAgLy8gc28gdGhlIGRlZmF1bHQgaW1hZ2UgbmVlZHMgc2V0dGluZyB1bmNvbmRpdGlvbmFsbHkuXG4gICAgc2V0QmFzZShmYWxzZSk7XG5cbiAgICB3aW5kb3cucGFnZUNsZWFudXBGdW5jdGlvbnMuYWRkKCgpID0+IG1tLmtpbGwoKSk7XG4gIH0pO1xufVxuXG5cblxuZnVuY3Rpb24gaW5pdChjb250YWluZXIpIHtcbiAgaW5pdEhvbWVTY3JvbGwoY29udGFpbmVyKTtcbiAgaW5pdExpZ2h0Ym94UGxheWVyKGNvbnRhaW5lcik7XG4gIGluaXRTZXJ2aWNlc0hvdmVyKGNvbnRhaW5lcik7XG4gIGluaXRWaWRlb1RpbWVsaW5lKGNvbnRhaW5lcilcbiAgaW5pdEN0YUhvdmVyKGNvbnRhaW5lcik7XG4gIGluaXRUZXN0aW1vbmlhbFNsaWRlcihjb250YWluZXIpO1xuICBpbml0QWNjb3JkaW9uQ1NTKGNvbnRhaW5lcik7XG5cbiAgLy8gT3B0aW9uYWwgcGFnZS1zY29wZWQgdGVhcmRvd24gYmV5b25kIGFkZENsZWFudXAgY2FsbHMgYWJvdmUuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgLy8gQWRkIHBhZ2Utc3BlY2lmaWMgdGVhcmRvd24gaGVyZS5cbiAgfTtcbn1cblxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbi8vIFBBR0UgTU9EVUxFIEVYUE9SVFxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbmV4cG9ydCBkZWZhdWx0IHtcbiAgaW5pdEJlZm9yZUVudGVyLFxuICBzZXRJbml0aWFsU3RhdGVzLFxuICBlbnRlcixcbiAgaW5pdCxcbn07IiwiLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0gLy9cbi8vIEFCT1VUIFBBR0Vcbi8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09IC8vXG5cbmltcG9ydCB7IFRJTUlORyB9IGZyb20gXCIuLi91dGlscy9jb25maWcuanNcIjtcbmltcG9ydCB7IGluaXRMaWdodGJveFBsYXllciB9IGZyb20gXCIuLi9jb21wb25lbnRzL2luaXRWaWRlb1NldHVwLmpzXCJcbmltcG9ydCB7IGluaXRQcmV2aWV3Rm9sbG93ZXIgfSBmcm9tIFwiLi4vdXRpbHMvY3Vyc29yLmpzXCJcblxuLy8gU3RvcmUgcGVyLXZpc2l0IGludHJvIGRhdGEgaW4gb3B0aW9ucy5zdGF0ZTsgcmV0dXJuIGNsZWFudXAgZnJvbSBzZXRJbml0aWFsU3RhdGVzLlxuXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuLy8gMS4gSU5JVElBTCBTVEFURVMg4oCUIGxpZ2h0d2VpZ2h0IHByZXBhcmF0aW9uIGJlZm9yZSB0aGUgcGFnZSBzbGlkZXMgaW5cbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG5mdW5jdGlvbiBzZXRJbml0aWFsU3RhdGVzKGNvbnRhaW5lciwgeyByZWR1Y2VkTW90aW9uLCBzdGF0ZSB9KSB7XG4gIHN0YXRlLnRpdGxlVGV4dCA9IHN0YXRlLmVudGVyVGV4dC5maW5kKCh7IGVsZW1lbnQgfSkgPT4gZWxlbWVudC5tYXRjaGVzKFwiLmhlcm9fYWJvdXRfdGl0bGVcIikpO1xuICBzdGF0ZS52aWRlbyA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKFwiLmhlcm9fYWJvdXRfdmlkZW9cIik7XG4gIHN0YXRlLnRpdGxlSWNvbnMgPSBbXTtcbiAgY29uc3QgdGl0bGUgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcihcIi5oZXJvX2Fib3V0X3RpdGxlXCIpO1xuICBpZiAoIXRpdGxlKSByZXR1cm47XG5cbiAgLy8gU2hhcmVkIGVudHJ5IHByZXBhcmF0aW9uIGhhcyBhbHJlYWR5IHNldCBtYXJrZWQgaWNvbiBkb3RzIHRvIGdyZXkuXG4gIGlmIChyZWR1Y2VkTW90aW9uIHx8ICFzdGF0ZS50aXRsZVRleHQpIHJldHVybjtcblxuICBzdGF0ZS50aXRsZUljb25zID0gWy4uLnRpdGxlLnF1ZXJ5U2VsZWN0b3JBbGwoXCIuaGVyb19hYm91dF9pbmxpbmVcIildO1xuICBpZiAoc3RhdGUudGl0bGVJY29ucy5sZW5ndGgpIHtcbiAgICBjb25zdCBmaXJzdFdvcmQgPSBzdGF0ZS50aXRsZVRleHQuc3BsaXQud29yZHNbMF07XG4gICAgZ3NhcC5zZXQoc3RhdGUudGl0bGVJY29ucywge1xuICAgICAgdHJhbnNpdGlvbjogXCJub25lXCIsXG4gICAgICB4OiBmaXJzdFdvcmQgPyBnc2FwLmdldFByb3BlcnR5KGZpcnN0V29yZCwgXCJ4XCIpIDogMCxcbiAgICAgIHNjYWxlOiAwLjksXG4gICAgICBvcGFjaXR5OiAwLFxuICAgIH0pO1xuICB9XG4gIGlmIChzdGF0ZS52aWRlbyAmJiAhcmVkdWNlZE1vdGlvbikge1xuICAgIGdzYXAuc2V0KHN0YXRlLnZpZGVvLCB7XG4gICAgICBhdXRvQWxwaGE6IDAsXG4gICAgICB5UGVyY2VudDogMTAsXG4gICAgICBzY2FsZTogMC45NlxuICAgIH0pO1xuICB9XG59XG5cbi8vIFJ1bnMgaW5zaWRlIGV2ZXJ5IGluY29taW5nIHBhZ2UgdHJhbnNpdGlvbjsgdXNlcyBzaGFyZWQgdGV4dCBkZWZhdWx0cy5cbmZ1bmN0aW9uIGVudGVyKGNvbnRhaW5lciwgeyBpc0ZpcnN0TG9hZCwgcmVkdWNlZE1vdGlvbiwgc3RhdGUgfSkge1xuICBjb25zdCB0bCA9IGdzYXAudGltZWxpbmUoKTtcbiAgY29uc3Qgc3BsaXQgPSBzdGF0ZS50aXRsZVRleHQ/LnNwbGl0O1xuICBpZiAoIXNwbGl0KSByZXR1cm4gdGw7XG4gIGlmIChyZWR1Y2VkTW90aW9uKSB7XG4gICAgaWYgKHN0YXRlLnRpdGxlSWNvbnMubGVuZ3RoKSB7XG4gICAgICBnc2FwLnNldChzdGF0ZS50aXRsZUljb25zLCB7IHg6IDAsIHNjYWxlOiAxLCBvcGFjaXR5OiAxIH0pO1xuICAgIH1cbiAgICByZXR1cm4gdGw7XG4gIH1cblxuICB0bC5hZGRMYWJlbChcInRleHRcIiwgaXNGaXJzdExvYWQgPyAwIDogMC40KTtcblxuICBpZiAoc3RhdGUudmlkZW8pIHtcbiAgICBpZiAocmVkdWNlZE1vdGlvbikge1xuICAgICAgZ3NhcC5zZXQoc3RhdGUudmlkZW8sIHtcbiAgICAgICAgYXV0b0FscGhhOiAxLFxuICAgICAgICBzY2FsZTogMSxcbiAgICAgICAgeVBlcmNlbnQ6IDAsXG4gICAgICB9KTtcbiAgICB9IGVsc2Uge1xuICAgICAgdGwudG8oc3RhdGUudmlkZW8sIHtcbiAgICAgICAgYXV0b0FscGhhOiAxLFxuICAgICAgICBkdXJhdGlvbjogMCxcbiAgICAgICAgZWFzZTogXCJub25lXCIsXG4gICAgICB9LCAwLjYpLnRvKHN0YXRlLnZpZGVvLCB7XG4gICAgICAgIHlQZXJjZW50OiAwLFxuICAgICAgICBzY2FsZTogMSxcbiAgICAgICAgZHVyYXRpb246IFRJTUlORy5zbG93LFxuICAgICAgICBlYXNlOiBcImVhc2UtdHJhbnNpdGlvblwiLFxuICAgICAgfSwgXCI8XCIpO1xuICAgIH1cbiAgfVxuXG4gIGNvbnN0IHRleHRBbmltYXRpb24gPSBzdGF0ZS50aXRsZVRleHQuYW5pbWF0aW9uO1xuXG4gIHN0YXRlLnRpdGxlSWNvbnMuZm9yRWFjaCgoaWNvbikgPT4ge1xuICAgIGNvbnN0IG5leHRXb3JkID0gc3BsaXQud29yZHMuZmluZCgod29yZCkgPT5cbiAgICAgIGljb24uY29tcGFyZURvY3VtZW50UG9zaXRpb24od29yZCkgJiBOb2RlLkRPQ1VNRU5UX1BPU0lUSU9OX0ZPTExPV0lOR1xuICAgICk7XG4gICAgY29uc3QgYW5jaG9yID0gbmV4dFdvcmQgfHwgc3BsaXQud29yZHNbc3BsaXQud29yZHMubGVuZ3RoIC0gMV07XG4gICAgY29uc3Qgd29yZFR3ZWVuID0gYW5jaG9yICYmIHRleHRBbmltYXRpb24uZ2V0VHdlZW5zT2YoYW5jaG9yKVxuICAgICAgLmZpbmQoKHR3ZWVuKSA9PiB0d2Vlbi52YXJzLnggPT09IDApO1xuICAgIGNvbnN0IGF0ID0gYHRleHQrPSR7c3RhdGUudGl0bGVUZXh0LmRlbGF5ICsgKHdvcmRUd2Vlbj8uc3RhcnRUaW1lKCkgPz8gMCl9YDtcbiAgICB0bC5zZXQoaWNvbiwgeyBvcGFjaXR5OiAxLCBpbW1lZGlhdGVSZW5kZXI6IGZhbHNlIH0sIGF0KTtcbiAgICBjb25zdCBkb3RJY29uID0gaWNvbi5xdWVyeVNlbGVjdG9yKFwiW2RhdGEtaWNvbi1nZW5lcmF0ZV1cIik7XG4gICAgY29uc3QgaWNvbkVudHJ5ID0gc3RhdGUuZW50ZXJJY29ucy5maW5kKCh7IGVsZW1lbnQgfSkgPT4gZWxlbWVudCA9PT0gZG90SWNvbik7XG4gICAgaWYgKGljb25FbnRyeSAmJiAhZG90SWNvbi5oYXNBdHRyaWJ1dGUoXCJkYXRhLWVudGVyLWF0XCIpKSB7XG4gICAgICBpY29uRW50cnkuYXQgPSBhdDtcbiAgICB9XG4gICAgdGwudG8oaWNvbiwge1xuICAgICAgeDogMCxcbiAgICAgIHNjYWxlOiAxLFxuICAgICAgZHVyYXRpb246IHdvcmRUd2VlbiA/IHdvcmRUd2Vlbi5kdXJhdGlvbigpIDogVElNSU5HLnNsb3csXG4gICAgICBlYXNlOiB3b3JkVHdlZW4/LnZhcnMuZWFzZSB8fCBcImVhc2UtdHJhbnNpdGlvblwiLFxuICAgIH0sIGF0KTtcbiAgfSk7XG4gIHJldHVybiB0bDtcbn1cblxuXG5cbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4vLyAzLiBJTklUIOKAlCBpbnRlcmFjdGl2ZSBzZXR1cCBhZnRlciB0aGUgcGFnZSBpcyBpbiBub3JtYWwgZmxvd1xuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbmZ1bmN0aW9uIGluaXRDVEFNb3VzZShjb250YWluZXIpIHtcbiAgY29uc3Qgcm9vdCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCcuY3RhX2Fib3V0X21lZGlhcycpXG4gIGlmICghcm9vdCkgcmV0dXJuO1xuICBjb25zdCBpbWFnZXMgPSBbXVxuICByb290LnF1ZXJ5U2VsZWN0b3JBbGwoJy5jdGFfYWJvdXRfbWVkaWFzIC5jdGFfYWJvdXRfc3RpY2tlcnMnKS5mb3JFYWNoKGltYWdlID0+IHtcbiAgICBpbWFnZXMucHVzaChpbWFnZS5nZXRBdHRyaWJ1dGUoJ3NyYycpKVxuICB9KVxuXG4gIGxldCBpbmNyID0gMCxcbiAgICBvbGRJbmNyWCA9IDAsXG4gICAgb2xkSW5jclkgPSAwLFxuICAgIHJlc2V0RGlzdCA9IHdpbmRvdy5pbm5lcldpZHRoIC8gOCxcbiAgICBpbmRleEltZyA9IDBcblxuICByb290LmFkZEV2ZW50TGlzdGVuZXIoXCJtb3VzZW1vdmVcIiwgZSA9PiB7XG4gICAgb2xkSW5jclggPSBlLmNsaWVudFhcbiAgICBvbGRJbmNyWSA9IGUuY2xpZW50WVxuICB9LCB7IG9uY2U6IHRydWUgfSlcblxuICByb290LmFkZEV2ZW50TGlzdGVuZXIoXCJtb3VzZW1vdmVcIiwgZSA9PiB7XG4gICAgY29uc3QgdmFsWCA9IGUuY2xpZW50WFxuICAgIGNvbnN0IHZhbFkgPSBlLmNsaWVudFlcblxuICAgIC8vIEFkZCB0aGUgZGlzdGFuY2UgdHJhdmVsZWQgb24geCArIHlcbiAgICBpbmNyICs9IE1hdGguYWJzKHZhbFggLSBvbGRJbmNyWCkgKyBNYXRoLmFicyh2YWxZIC0gb2xkSW5jclkpXG5cbiAgICBpZiAoaW5jciA+IHJlc2V0RGlzdCkge1xuICAgICAgaW5jciA9IDAgLy8gUmVzZXQgdGhlIHZhcmlhYmxlIGluY3JcbiAgICAgIGNyZWF0ZU1lZGlhKHZhbFgsIHZhbFkgLSByb290LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpLnRvcCwgdmFsWCAtIG9sZEluY3JYLCB2YWxZIC0gb2xkSW5jclkpXG4gICAgfVxuXG4gICAgLy8gUmVzZXQgYWZ0ZXIgY2FsY3VsYXRpb24gdG8gYWRkIHRoZSBuZXcgZGVsdGEgb24gdGhlIG5leHQgY2FsbFxuICAgIC8vIEFsc28gcmVzZXQgYWZ0ZXIgdGhlIGNyZWF0ZU1lZGlhKCkgZnVuY3Rpb25cbiAgICBvbGRJbmNyWCA9IHZhbFhcbiAgICBvbGRJbmNyWSA9IHZhbFlcbiAgfSlcblxuXG4gIGZ1bmN0aW9uIGNyZWF0ZU1lZGlhKHgsIHksIGRlbHRhWCwgZGVsdGFZKSB7XG5cbiAgICAvLyBXZSBjcmVhdGUgYW4gaW1hZ2UgYW5kIHNldCBpdHMgdXJsIHdpdGggdGhlIGN1cnJlbnQgaXRlbSBvZiB0aGUgaW1hZ2VzIGFycmF5XG4gICAgY29uc3QgaW1hZ2UgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KFwiaW1nXCIpXG4gICAgaW1hZ2Uuc2V0QXR0cmlidXRlKCdzcmMnLCBpbWFnZXNbaW5kZXhJbWddKVxuXG4gICAgLy8gV2UgYWRkIHRoaXMgaW1hZ2UgdG8gdGhlIERPTVxuICAgIHJvb3QuYXBwZW5kQ2hpbGQoaW1hZ2UpXG5cbiAgICBjb25zdCB0bCA9IGdzYXAudGltZWxpbmUoe1xuICAgICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgICAvLyB3aGVuIG91ciB0aW1lbGluZSBpcyBmaW5pc2hlZCwgd2UgcmVtb3ZlIG91ciBpbWFnZSBmcm9tIHRoZSBET01cbiAgICAgICAgcm9vdC5yZW1vdmVDaGlsZChpbWFnZSk7XG4gICAgICAgIHRsICYmIHRsLmtpbGwoKVxuICAgICAgfVxuICAgIH0pXG5cbiAgICB0bC5mcm9tVG8oaW1hZ2UsIHtcbiAgICAgIC8vIEFkZCBzb21lIHJhbmRvbW5lc3NcbiAgICAgIHhQZXJjZW50OiAtNTAgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiA4MCxcbiAgICAgIHlQZXJjZW50OiAtNTAgKyAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAxMCxcbiAgICAgIHNjYWxlWDogMS4zLFxuICAgICAgc2NhbGVZOiAxLjNcbiAgICB9LCB7XG4gICAgICBzY2FsZVg6IDEsXG4gICAgICBzY2FsZVk6IDEsXG4gICAgICBlYXNlOiAnZWxhc3RpYy5vdXQoMiwgMC42KScsIC8vIEVhc2luZyBwcm9wZXJ0eSByZXNwb25zaWJsZSBvZiB0aGUgcmVib3VuZCBlZmZlY3RcbiAgICAgIGR1cmF0aW9uOiAwLjZcbiAgICB9KVxuXG4gICAgdGwuZnJvbVRvKGltYWdlLCB7XG4gICAgICB4LFxuICAgICAgeSxcbiAgICAgIHJvdGF0aW9uOiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyMCxcbiAgICB9LCB7XG4gICAgICAvLyBXZSBhZGQgZGVsdGFYIGFuZCBkZWx0YVkgKHRoZSB0aGlyZCBhbmQgZm91cnRoIHBhcmFtZXRlcnMgb2YgdGhlIGZ1bmN0aW9uKVxuICAgICAgeDogJys9JyArIGRlbHRhWCAqIDQsXG4gICAgICB5OiAnKz0nICsgZGVsdGFZICogNCxcbiAgICAgIHJvdGF0aW9uOiAoTWF0aC5yYW5kb20oKSAtIDAuNSkgKiAyMCxcbiAgICAgIGVhc2U6ICdlYXNlLXRyYW5zaXRpb24nLFxuICAgICAgZHVyYXRpb246IDEuNVxuICAgIH0sICc8JykgLy8gTWVhbnMgdGhhdCB0aGUgYW5pbWF0aW9uIHN0YXJ0cyBhdCB0aGUgc3RhcnQgb2YgdGhlIHByZXZpb3VzIHR3ZWVuXG5cbiAgICB0bC50byhpbWFnZSwge1xuICAgICAgZHVyYXRpb246IDAuMyxcbiAgICAgIHNjYWxlOiAwLjUsIC8vIFJlZHVjZSB0aGUgaW1hZ2UgbGF0ZXJcbiAgICAgIGRlbGF5OiAwLjA1LFxuICAgICAgZWFzZTogJ2Vhc2UtdHJhbnNpdGlvbidcbiAgICB9KS50byhpbWFnZSwge1xuICAgICAgZHVyYXRpb246IDAsXG4gICAgICBvcGFjaXR5OiAwLFxuICAgIH0sIFwiLT0wLjJcIilcblxuICAgIC8vIExvb3AgYmFjayB0byB0aGUgZmlyc3QgaXRlbSB3aGVuIHdlJ3JlIG91dCBvZiByYW5nZSBpbiBvdXIgaW1hZ2VzIGFycmF5XG4gICAgaW5kZXhJbWcgPSAoaW5kZXhJbWcgKyAxKSAlIGltYWdlcy5sZW5ndGhcbiAgfVxufVxuXG5cbmZ1bmN0aW9uIGluaXQoY29udGFpbmVyKSB7XG4gIGluaXRDVEFNb3VzZShjb250YWluZXIpO1xuICBpbml0TGlnaHRib3hQbGF5ZXIoY29udGFpbmVyKTtcbiAgaW5pdFByZXZpZXdGb2xsb3dlcihjb250YWluZXIpO1xuICAvLyBPcHRpb25hbCBwYWdlLXNjb3BlZCB0ZWFyZG93biBiZXlvbmQgYWRkQ2xlYW51cCBjYWxscyBhYm92ZS5cbiAgcmV0dXJuICgpID0+IHtcbiAgICAvLyBBZGQgcGFnZS1zcGVjaWZpYyB0ZWFyZG93biBoZXJlLlxuICB9O1xufVxuXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuLy8gUEFHRSBNT0RVTEUgRVhQT1JUXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuZXhwb3J0IGRlZmF1bHQge1xuICBzZXRJbml0aWFsU3RhdGVzLFxuICBlbnRlcixcbiAgaW5pdCxcbn07XG4iLCJleHBvcnQgZnVuY3Rpb24gaW5pdEJhc2ljRmlsdGVyU2V0dXBNdWx0aU1hdGNoKGNvbnRhaW5lcikge1xuICBjb25zdCB0cmFuc2l0aW9uRGVsYXkgPSAzMDA7XG4gIGNvbnN0IGdyb3VwcyA9IFsuLi5jb250YWluZXIucXVlcnlTZWxlY3RvckFsbChcIltkYXRhLWZpbHRlci1ncm91cF1cIildO1xuXG4gIGdyb3Vwcy5mb3JFYWNoKChncm91cCkgPT4ge1xuICAgIGNvbnN0IGJ1dHRvbnMgPSBbLi4uZ3JvdXAucXVlcnlTZWxlY3RvckFsbChcIltkYXRhLWZpbHRlci10YXJnZXRdXCIpXTtcbiAgICBjb25zdCBpdGVtcyA9IFsuLi5ncm91cC5xdWVyeVNlbGVjdG9yQWxsKFwiW2RhdGEtZmlsdGVyLW5hbWVdXCIpXTtcblxuICAgIC8vIGNvbGxlY3QgbmFtZXMgb25jZSAoaW5pdCBvbmx5KVxuICAgIGl0ZW1zLmZvckVhY2goKGl0ZW0pID0+IHtcbiAgICAgIGNvbnN0IGNzID0gaXRlbS5xdWVyeVNlbGVjdG9yQWxsKFwiW2RhdGEtZmlsdGVyLW5hbWUtY29sbGVjdF1cIik7XG4gICAgICBpZiAoIWNzLmxlbmd0aCkgcmV0dXJuO1xuICAgICAgY29uc3Qgc2VlbiA9IG5ldyBTZXQoKSwgb3V0ID0gW107XG4gICAgICBjcy5mb3JFYWNoKChjKSA9PiB7XG4gICAgICAgIGNvbnN0IHYgPSAoYy5nZXRBdHRyaWJ1dGUoXCJkYXRhLWZpbHRlci1uYW1lLWNvbGxlY3RcIikgfHwgXCJcIikudHJpbSgpLnRvTG93ZXJDYXNlKCk7XG4gICAgICAgIGlmICh2ICYmICFzZWVuLmhhcyh2KSkgeyBzZWVuLmFkZCh2KTsgb3V0LnB1c2godik7IH1cbiAgICAgIH0pO1xuICAgICAgaWYgKG91dC5sZW5ndGgpIGl0ZW0uc2V0QXR0cmlidXRlKFwiZGF0YS1maWx0ZXItbmFtZVwiLCBvdXQuam9pbihcIiBcIikpO1xuICAgIH0pO1xuXG4gICAgLy8gY2FjaGUgdG9rZW5zXG4gICAgY29uc3QgaXRlbVRva2VucyA9IG5ldyBNYXAoKTtcbiAgICBpdGVtcy5mb3JFYWNoKChlbCkgPT4ge1xuICAgICAgY29uc3QgdG9rZW5zID0gKChlbC5nZXRBdHRyaWJ1dGUoXCJkYXRhLWZpbHRlci1uYW1lXCIpIHx8IFwiXCIpLnRyaW0oKS50b0xvd2VyQ2FzZSgpLnNwbGl0KC9cXHMrLykpLmZpbHRlcihCb29sZWFuKTtcbiAgICAgIGl0ZW1Ub2tlbnMuc2V0KGVsLCBuZXcgU2V0KHRva2VucykpO1xuICAgIH0pO1xuXG4gICAgY29uc3Qgc2V0SXRlbVN0YXRlID0gKGVsLCBvbikgPT4ge1xuICAgICAgY29uc3QgbmV4dCA9IG9uID8gXCJhY3RpdmVcIiA6IFwibm90LWFjdGl2ZVwiO1xuICAgICAgaWYgKGVsLmdldEF0dHJpYnV0ZShcImRhdGEtZmlsdGVyLXN0YXR1c1wiKSAhPT0gbmV4dCkge1xuICAgICAgICBlbC5zZXRBdHRyaWJ1dGUoXCJkYXRhLWZpbHRlci1zdGF0dXNcIiwgbmV4dCk7XG4gICAgICAgIGVsLnNldEF0dHJpYnV0ZShcImFyaWEtaGlkZGVuXCIsIG9uID8gXCJmYWxzZVwiIDogXCJ0cnVlXCIpO1xuICAgICAgfVxuICAgIH07XG4gICAgY29uc3Qgc2V0QnV0dG9uU3RhdGUgPSAoYnRuLCBvbikgPT4ge1xuICAgICAgY29uc3QgbmV4dCA9IG9uID8gXCJhY3RpdmVcIiA6IFwibm90LWFjdGl2ZVwiO1xuICAgICAgaWYgKGJ0bi5nZXRBdHRyaWJ1dGUoXCJkYXRhLWZpbHRlci1zdGF0dXNcIikgIT09IG5leHQpIHtcbiAgICAgICAgYnRuLnNldEF0dHJpYnV0ZShcImRhdGEtZmlsdGVyLXN0YXR1c1wiLCBuZXh0KTtcbiAgICAgICAgYnRuLnNldEF0dHJpYnV0ZShcImFyaWEtcHJlc3NlZFwiLCBvbiA/IFwidHJ1ZVwiIDogXCJmYWxzZVwiKTtcbiAgICAgIH1cbiAgICB9O1xuXG4gICAgbGV0IGFjdGl2ZVRhcmdldCA9IG51bGw7XG4gICAgY29uc3QgaXRlbU1hdGNoZXMgPSAoZWwpID0+IHtcbiAgICAgIGlmICghYWN0aXZlVGFyZ2V0IHx8IGFjdGl2ZVRhcmdldCA9PT0gXCJhbGxcIikgcmV0dXJuIHRydWU7XG4gICAgICByZXR1cm4gaXRlbVRva2Vucy5nZXQoZWwpLmhhcyhhY3RpdmVUYXJnZXQpO1xuICAgIH07XG5cbiAgICBjb25zdCBwYWludCA9IChyYXdUYXJnZXQpID0+IHtcbiAgICAgIGNvbnN0IHRhcmdldCA9IChyYXdUYXJnZXQgfHwgXCJcIikudHJpbSgpLnRvTG93ZXJDYXNlKCk7XG4gICAgICBhY3RpdmVUYXJnZXQgPSAoIXRhcmdldCB8fCB0YXJnZXQgPT09IFwiYWxsXCIpID8gXCJhbGxcIiA6IHRhcmdldDtcblxuICAgICAgaXRlbXMuZm9yRWFjaCgoZWwpID0+IHtcbiAgICAgICAgaWYgKGVsLl9mdCkgY2xlYXJUaW1lb3V0KGVsLl9mdCk7XG4gICAgICAgIGNvbnN0IG5leHQgPSBpdGVtTWF0Y2hlcyhlbCk7XG4gICAgICAgIGNvbnN0IGN1ciA9IGVsLmdldEF0dHJpYnV0ZShcImRhdGEtZmlsdGVyLXN0YXR1c1wiKTtcbiAgICAgICAgaWYgKGN1ciA9PT0gXCJhY3RpdmVcIiAmJiB0cmFuc2l0aW9uRGVsYXkgPiAwKSB7XG4gICAgICAgICAgZWwuc2V0QXR0cmlidXRlKFwiZGF0YS1maWx0ZXItc3RhdHVzXCIsIFwidHJhbnNpdGlvbi1vdXRcIik7XG4gICAgICAgICAgZWwuX2Z0ID0gc2V0VGltZW91dCgoKSA9PiB7IHNldEl0ZW1TdGF0ZShlbCwgbmV4dCk7IGVsLl9mdCA9IG51bGw7IH0sIHRyYW5zaXRpb25EZWxheSk7XG4gICAgICAgIH0gZWxzZSBpZiAodHJhbnNpdGlvbkRlbGF5ID4gMCkge1xuICAgICAgICAgIGVsLl9mdCA9IHNldFRpbWVvdXQoKCkgPT4geyBzZXRJdGVtU3RhdGUoZWwsIG5leHQpOyBlbC5fZnQgPSBudWxsOyB9LCB0cmFuc2l0aW9uRGVsYXkpO1xuICAgICAgICB9IGVsc2Uge1xuICAgICAgICAgIHNldEl0ZW1TdGF0ZShlbCwgbmV4dCk7XG4gICAgICAgIH1cbiAgICAgIH0pO1xuXG4gICAgICBidXR0b25zLmZvckVhY2goKGJ0bikgPT4ge1xuICAgICAgICBjb25zdCB0ID0gKGJ0bi5nZXRBdHRyaWJ1dGUoXCJkYXRhLWZpbHRlci10YXJnZXRcIikgfHwgXCJcIikudHJpbSgpLnRvTG93ZXJDYXNlKCk7XG4gICAgICAgIHNldEJ1dHRvblN0YXRlKGJ0biwgKGFjdGl2ZVRhcmdldCA9PT0gXCJhbGxcIiAmJiB0ID09PSBcImFsbFwiKSB8fCAodCAmJiB0ID09PSBhY3RpdmVUYXJnZXQpKTtcbiAgICAgIH0pO1xuICAgIH07XG5cbiAgICBncm91cC5hZGRFdmVudExpc3RlbmVyKFwiY2xpY2tcIiwgKGUpID0+IHtcbiAgICAgIGNvbnN0IGJ0biA9IGUudGFyZ2V0LmNsb3Nlc3QoXCJbZGF0YS1maWx0ZXItdGFyZ2V0XVwiKTtcbiAgICAgIGlmIChidG4gJiYgZ3JvdXAuY29udGFpbnMoYnRuKSkgcGFpbnQoYnRuLmdldEF0dHJpYnV0ZShcImRhdGEtZmlsdGVyLXRhcmdldFwiKSk7XG4gICAgfSk7XG4gIH0pO1xufSIsImltcG9ydCB7IGNyZWF0ZVBhZ2VFdmVudHMsIG9uUGFnZVN1c3BlbmQgfSBmcm9tIFwiLi4vdXRpbHMvbGlmZWN5Y2xlLmpzXCI7XG4vLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PSAvL1xuLy8gU09DSUFMIE1PREFMXG4vLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PSAvL1xuXG5pbXBvcnQgeyBUSU1JTkcgfSBmcm9tIFwiLi4vdXRpbHMvY29uZmlnLmpzXCI7XG5pbXBvcnQgeyBtb2RhbExlbmlzLCBzZXRNb2RhbExlbmlzIH0gZnJvbSBcIi4uL3V0aWxzL2xlbmlzLmpzXCI7XG5pbXBvcnQgeyBjcmVhdGVTcGxpdFRleHQsIGhpZGVTcGxpdFRleHQgfSBmcm9tIFwiLi4vdXRpbHMvc3BsaXR0ZXh0LmpzXCI7XG5pbXBvcnQgeyBpbml0QnVubnlQbGF5ZXIgfSBmcm9tIFwiLi9pbml0VmlkZW9TZXR1cC5qc1wiOyAvLyDihpAgYWRqdXN0IHBhdGggaWYgdGhpcyBsaXZlcyBlbHNld2hlcmVcblxuY29uc3QgVVJMX1BBUkFNID0gXCJwcm9qZWN0XCI7IC8vID9wcm9qZWN0PWJ1bGRhayDigJQgcXVlcnkgc3RyaW5nLCBub3QgYSBwYXRoIHNlZ21lbnQgKHNlZSBub3RlIGJlbG93KVxuXG5sZXQgc29jaWFsVGltZWxpbmU7XG5sZXQgYWN0aXZlSWQgPSBudWxsOyAgICAgICAgICAgICAgICAgLy8gY3VycmVudGx5IG9wZW4gbW9kYWwncyBpZGVudGlmaWVyLCBvciBudWxsXG5jb25zdCBtb2RhbE1hcCA9IG5ldyBNYXAoKTsgICAgICAgICAgLy8gaWRlbnRpZmllciAtPiB7IGNvbnRhaW5lciwgbW9kYWxDb250ZW50LCBsZW5pcywgc3BsaXQsIHNsaWRlcldyYXBwZXIsIHNsaWRlciwgc2xpZGVyUmFmSWQsIHBsYXllcnNSZWFkeSB9XG5jb25zdCBzaGFyZWQgPSB7fTsgICAgICAgICAgICAgICAgICAgLy8gb3ZlcmxheSArIHBhZ2VXcmFwLCBzaGFyZWQgYWNyb3NzIGFsbCBtb2RhbHNcblxuZnVuY3Rpb24gZ2V0SWRlbnRpZmllcihlbCkge1xuICByZXR1cm4gZWw/LmRhdGFzZXQ/Lml0ZW1JZGVudGlmaWVyIHx8IG51bGw7XG59XG5cbi8vIC0tLSBVUkwgc3luYyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG5mdW5jdGlvbiBnZXRJZEZyb21VcmwoKSB7XG4gIHJldHVybiBuZXcgVVJMU2VhcmNoUGFyYW1zKHdpbmRvdy5sb2NhdGlvbi5zZWFyY2gpLmdldChVUkxfUEFSQU0pO1xufVxuXG5mdW5jdGlvbiBzZXRVcmxGb3JJZChpZCwgeyByZXBsYWNlID0gZmFsc2UgfSA9IHt9KSB7XG4gIGNvbnN0IHVybCA9IG5ldyBVUkwod2luZG93LmxvY2F0aW9uLmhyZWYpO1xuICBpZiAoaWQpIHtcbiAgICB1cmwuc2VhcmNoUGFyYW1zLnNldChVUkxfUEFSQU0sIGlkKTtcbiAgfSBlbHNlIHtcbiAgICB1cmwuc2VhcmNoUGFyYW1zLmRlbGV0ZShVUkxfUEFSQU0pO1xuICB9XG4gIGNvbnN0IG1ldGhvZCA9IHJlcGxhY2UgPyBcInJlcGxhY2VTdGF0ZVwiIDogXCJwdXNoU3RhdGVcIjtcbiAgaGlzdG9yeVttZXRob2RdKHsgc29jaWFsUHJvamVjdDogaWQgfHwgbnVsbCB9LCBcIlwiLCB1cmwpO1xufVxuXG5mdW5jdGlvbiBidWlsZE1vZGFsTWFwKCkge1xuICBjb25zdCB3cmFwcyA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3JBbGwoXCJbZGF0YS1tb2RhbC13cmFwXVwiKTtcblxuICB3cmFwcy5mb3JFYWNoKChjb250YWluZXIpID0+IHtcbiAgICBjb25zdCBpZCA9IGdldElkZW50aWZpZXIoY29udGFpbmVyKTtcbiAgICBpZiAoIWlkKSB7XG4gICAgICBjb25zb2xlLndhcm4oXCJbc29jaWFsLW1vZGFsXSBza2lwcGVkIGEgW2RhdGEtbW9kYWwtd3JhcF0gd2l0aCBubyBkYXRhLWl0ZW0taWRlbnRpZmllclwiLCBjb250YWluZXIpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IG1vZGFsQ29udGVudCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKFwiW2RhdGEtbW9kYWwtY29udGFpbl1cIik7XG4gICAgaWYgKCFtb2RhbENvbnRlbnQpIHtcbiAgICAgIGNvbnNvbGUud2FybihgW3NvY2lhbC1tb2RhbF0gbW9kYWwgXCIke2lkfVwiIGlzIG1pc3NpbmcgW2RhdGEtbW9kYWwtY29udGFpbl1gLCBjb250YWluZXIpO1xuICAgICAgcmV0dXJuO1xuICAgIH1cblxuICAgIGNvbnN0IGxlbmlzID0gbmV3IExlbmlzKHsgY29udGVudDogbW9kYWxDb250ZW50LCB3cmFwcGVyOiBjb250YWluZXIgfSk7XG5cbiAgICAvLyBzY29wZWQgdG8gdGhpcyBtb2RhbCBpbnN0YW5jZSDigJQgZWFjaCBtb2RhbCBnZXRzIGl0cyBvd24gc2xpZGVyIG1hdGNoLCBub3Qgb25lIGdsb2JhbCBvbmVcbiAgICBjb25zdCBzbGlkZXJXcmFwcGVyID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoXCJbZGF0YS1zbW9vb3RoeV1cIik7XG4gICAgaWYgKCFzbGlkZXJXcmFwcGVyKSB7XG4gICAgICBjb25zb2xlLndhcm4oYFtzb2NpYWwtbW9kYWxdIG1vZGFsIFwiJHtpZH1cIiBoYXMgbm8gW2RhdGEtc21vb290aHldIHNsaWRlciBlbGVtZW50YCk7XG4gICAgfVxuXG4gICAgbW9kYWxNYXAuc2V0KGlkLCB7XG4gICAgICBjb250YWluZXIsXG4gICAgICBtb2RhbENvbnRlbnQsXG4gICAgICBsZW5pcyxcbiAgICAgIHNwbGl0OiBudWxsLFxuICAgICAgc2xpZGVyV3JhcHBlcixcbiAgICAgIHNsaWRlcjogbnVsbCwgICAgICAgIC8vIGxhemlseSBjb25zdHJ1Y3RlZCBvbiBmaXJzdCBvcGVuIOKAlCBzZWUgZW5zdXJlU2xpZGVyKClcbiAgICAgIHNsaWRlclJhZklkOiBudWxsLFxuICAgICAgcGxheWVyc1JlYWR5OiBmYWxzZSwgLy8gd2hldGhlciBpbml0QnVubnlQbGF5ZXIgaGFzIHJ1biBmb3IgdGhpcyBtb2RhbCdzIHZpZGVvcyB5ZXRcbiAgICB9KTtcblxuICAgIC8vIHN0YXJ0IGV2ZXJ5IG1vZGFsIG9mZi1zY3JlZW5cbiAgICBnc2FwLnNldChjb250YWluZXIsIHsgeFBlcmNlbnQ6IDE0MCwgYXV0b0FscGhhOiAxIH0pO1xuICB9KTtcbn1cblxuZnVuY3Rpb24gZ2V0T3JDcmVhdGVTcGxpdChlbnRyeSkge1xuICBpZiAoZW50cnkuc3BsaXQpIHJldHVybiBlbnRyeS5zcGxpdDtcbiAgY29uc3QgaGVhZGluZyA9IGVudHJ5LmNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCdbZGF0YS1zcGxpdD1cImhlYWRpbmdcIl0nKTtcbiAgaWYgKCFoZWFkaW5nKSByZXR1cm4gbnVsbDtcbiAgY29uc3Qgc3BsaXQgPSBjcmVhdGVTcGxpdFRleHQoaGVhZGluZyk7XG4gIGVudHJ5LnNwbGl0ID0gc3BsaXQ7XG4gIHJldHVybiBzcGxpdDtcbn1cblxuZnVuY3Rpb24gZW5zdXJlU2xpZGVyKGVudHJ5KSB7XG4gIGlmIChlbnRyeS5zbGlkZXIgfHwgIWVudHJ5LnNsaWRlcldyYXBwZXIpIHJldHVybjtcblxuICBjb25zdCBwcm9ncmVzc0JhciA9IGVudHJ5LmNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCdbZGF0YS10ZXN0aW1vbmlhbC1wcm9ncmVzc10nKTtcbiAgY29uc3QgcHJldkJ0biA9IGVudHJ5LmNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKCdbZGF0YS10ZXN0aW1vbmlhbC1wcmV2XScpO1xuICBjb25zdCBuZXh0QnRuID0gZW50cnkuY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXRlc3RpbW9uaWFsLW5leHRdJyk7XG5cbiAgZW50cnkuc2xpZGVyID0gbmV3IFNtb29vdGh5KGVudHJ5LnNsaWRlcldyYXBwZXIsIHtcbiAgICBpbmZpbml0ZTogZmFsc2UsXG4gICAgc25hcDogdHJ1ZSxcbiAgICBkcmFnU2Vuc2l0aXZpdHk6IDAuMDA1LFxuICAgIGxlcnBGYWN0b3I6IDAuMjMsXG4gICAgc2Nyb2xsU2Vuc2l0aXZpdHk6IDEsXG4gICAgb25VcGRhdGU6IChjb3JlKSA9PiB7XG4gICAgICBpZiAocHJvZ3Jlc3NCYXIpIHByb2dyZXNzQmFyLnN0eWxlLnRyYW5zZm9ybSA9IGBzY2FsZVgoJHtjb3JlLnByb2dyZXNzfSlgO1xuICAgIH0sXG4gIH0pO1xuXG4gIHByZXZCdG4/LmFkZEV2ZW50TGlzdGVuZXIoJ2NsaWNrJywgKCkgPT4gZW50cnkuc2xpZGVyLmdvVG9QcmV2KCkpO1xuICBuZXh0QnRuPy5hZGRFdmVudExpc3RlbmVyKCdjbGljaycsICgpID0+IGVudHJ5LnNsaWRlci5nb1RvTmV4dCgpKTtcbn1cblxuLy8gT25seSB0aGUgY3VycmVudGx5LW9wZW4gbW9kYWwncyBzbGlkZXIgc2hvdWxkIGJlIHRpY2tpbmcuXG5mdW5jdGlvbiBzdGFydFNsaWRlckxvb3AoZW50cnkpIHtcbiAgaWYgKCFlbnRyeS5zbGlkZXIgfHwgZW50cnkuc2xpZGVyUmFmSWQpIHJldHVybjtcbiAgZnVuY3Rpb24gbG9vcCgpIHtcbiAgICBlbnRyeS5zbGlkZXIudXBkYXRlKCk7XG4gICAgZW50cnkuc2xpZGVyUmFmSWQgPSByZXF1ZXN0QW5pbWF0aW9uRnJhbWUobG9vcCk7XG4gIH1cbiAgbG9vcCgpO1xufVxuXG5mdW5jdGlvbiBzdG9wU2xpZGVyTG9vcChlbnRyeSkge1xuICBpZiAoZW50cnk/LnNsaWRlclJhZklkKSB7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUoZW50cnkuc2xpZGVyUmFmSWQpO1xuICAgIGVudHJ5LnNsaWRlclJhZklkID0gbnVsbDtcbiAgfVxufVxuXG4vLyBpbml0QnVubnlQbGF5ZXIgYWxyZWFkeSBoYW5kbGVzIG11bHRpcGxlIGVsZW1lbnRzIGludGVybmFsbHkgKHF1ZXJ5U2VsZWN0b3JBbGwpLCBidXQgaXRcbi8vIHdhcyBiZWluZyBjYWxsZWQgb25jZSwgZ2xvYmFsbHksIGZvciBldmVyeSBtb2RhbCdzIHZpZGVvcyBhdCBwYWdlIGxvYWQgaW5zdGVhZCBvZiBzY29wZWRcbi8vICsgbGF6eSBwZXIgbW9kYWwg4oCUIHNhbWUgZml4IGFzIHRoZSBzbGlkZXIsIGFwcGxpZWQgdG8gcGxheWVyIGluaXQuXG5mdW5jdGlvbiBlbnN1cmVQbGF5ZXJzKGVudHJ5KSB7XG4gIGlmIChlbnRyeS5wbGF5ZXJzUmVhZHkpIHJldHVybjtcbiAgZW50cnkucGxheWVyc1JlYWR5ID0gdHJ1ZTtcbiAgaW5pdEJ1bm55UGxheWVyKGVudHJ5LmNvbnRhaW5lcik7XG59XG5cbi8vIFBhdXNlcyBhbnkgcGxheWluZyB2aWRlbyBpbnNpZGUgYSBtb2RhbCDigJQgY2FsbGVkIG9uIGNsb3NlLCBhbmQgd2hlbiBzd2l0Y2hpbmcgdG8gYVxuLy8gZGlmZmVyZW50IG1vZGFsLCBzbyBhdWRpby92aWRlbyBkb2Vzbid0IGtlZXAgcnVubmluZyBiZWhpbmQgYSBwYW5lbCB0aGF0J3Mgbm8gbG9uZ2VyIHZpc2libGUuXG5mdW5jdGlvbiBwYXVzZVBsYXllcnMoZW50cnkpIHtcbiAgaWYgKCFlbnRyeT8uY29udGFpbmVyKSByZXR1cm47XG4gIGVudHJ5LmNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKCd2aWRlbycpLmZvckVhY2goKHZpZGVvKSA9PiB7XG4gICAgdHJ5IHtcbiAgICAgIGlmICghdmlkZW8ucGF1c2VkKSB2aWRlby5wYXVzZSgpO1xuICAgIH0gY2F0Y2ggKF8pIHsgfVxuICB9KTtcbn1cblxuLy8gdXBkYXRlVXJsIGlzIGZhbHNlIHdoZW4gY2FsbGVkIGZyb20gcG9wc3RhdGUgKHRoZSBVUkwgYWxyZWFkeSBjaGFuZ2VkIOKAlCB0aGUgYnJvd3NlclxuLy8gZGlkIHRoYXQsIHdlJ3JlIGp1c3Qgc3luY2luZyBVSSB0byBtYXRjaCkgb3IgZnJvbSB0aGUgaW5pdGlhbCBkZWVwLWxpbmsgY2hlY2sgb24gcGFnZVxuLy8gbG9hZCAodGhlIFVSTCBpcyBhbHJlYWR5IGNvcnJlY3QsIHNpbmNlIHRoYXQncyBsaXRlcmFsbHkgd2hlcmUgd2UgcmVhZCB0aGUgaWQgZnJvbSkuXG5leHBvcnQgZnVuY3Rpb24gYW5pbWF0ZVNvY2lhbENsb3NlKHsgdXBkYXRlVXJsID0gdHJ1ZSB9ID0ge30pIHtcbiAgaWYgKCFhY3RpdmVJZCkgcmV0dXJuO1xuICBjb25zdCBlbnRyeSA9IG1vZGFsTWFwLmdldChhY3RpdmVJZCk7XG4gIGlmICghZW50cnkpIHJldHVybjtcblxuICBpZiAoc29jaWFsVGltZWxpbmUpIHNvY2lhbFRpbWVsaW5lLmtpbGwoKTtcblxuICBzdG9wU2xpZGVyTG9vcChlbnRyeSk7XG4gIHBhdXNlUGxheWVycyhlbnRyeSk7XG5cbiAgZG9jdW1lbnQuYm9keS5yZW1vdmVBdHRyaWJ1dGUoXCJkYXRhLWxlbmlzLXByZXZlbnRcIik7XG4gIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LnJlbW92ZShcIm92ZXJmbG93LWhpZGRlblwiKTtcbiAgZG9jdW1lbnQuYm9keS5kYXRhc2V0LnNvY2lhbFN0YXR1cyA9IFwiaXMtY2xvc2VkXCI7XG5cbiAgc2hhcmVkLm92ZXJsYXkuc3R5bGUucG9pbnRlckV2ZW50cyA9IFwibm9uZVwiO1xuXG4gIHNvY2lhbFRpbWVsaW5lID0gZ3NhcC50aW1lbGluZSh7XG4gICAgb25Db21wbGV0ZTogKCkgPT4ge1xuICAgICAgaWYgKG1vZGFsTGVuaXMpIHtcbiAgICAgICAgbW9kYWxMZW5pcy5zY3JvbGxUbygwLCB7IGltbWVkaWF0ZTogdHJ1ZSwgbG9jazogdHJ1ZSwgZm9yY2U6IHRydWUgfSk7XG4gICAgICB9XG4gICAgfSxcbiAgfSk7XG5cbiAgc29jaWFsVGltZWxpbmVcbiAgICAudG8oZW50cnkuY29udGFpbmVyLCB7XG4gICAgICB4UGVyY2VudDogMTQwLFxuICAgICAgZHVyYXRpb246IFRJTUlORy5ub3JtYWwsXG4gICAgICBlYXNlOiBcImVhc2UtdHJhbnNpdGlvblwiLFxuICAgIH0pXG4gICAgLnRvKFxuICAgICAgc2hhcmVkLm92ZXJsYXksXG4gICAgICB7IGF1dG9BbHBoYTogMCwgZHVyYXRpb246IFRJTUlORy5ub3JtYWwsIGVhc2U6IFwiZWFzZS10cmFuc2l0aW9uXCIgfSxcbiAgICAgIFwiPFwiXG4gICAgKVxuXG4gIGlmICh1cGRhdGVVcmwpIHNldFVybEZvcklkKG51bGwsIHsgcmVwbGFjZTogdHJ1ZSB9KTsgLy8gY2xlYW4gcmV2ZXJ0LCBkb2Vzbid0IHN0YWNrIGEgaGlzdG9yeSBlbnRyeVxuXG4gIGFjdGl2ZUlkID0gbnVsbDtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGFuaW1hdGVTb2NpYWxPcGVuKGlkLCB7IHVwZGF0ZVVybCA9IHRydWUgfSA9IHt9KSB7XG4gIGNvbnN0IGVudHJ5ID0gbW9kYWxNYXAuZ2V0KGlkKTtcbiAgaWYgKCFlbnRyeSkge1xuICAgIGNvbnNvbGUud2FybihgW3NvY2lhbC1tb2RhbF0gbm8gbW9kYWwgZm91bmQgZm9yIGlkZW50aWZpZXIgXCIke2lkfVwiYCk7XG4gICAgcmV0dXJuO1xuICB9XG4gIGlmIChpZCA9PT0gYWN0aXZlSWQpIHJldHVybjsgLy8gYWxyZWFkeSBvcGVuXG5cbiAgY29uc3Qgd2FzQWxyZWFkeU9wZW4gPSAhIWFjdGl2ZUlkOyAvLyBjYXB0dXJlIGJlZm9yZSBhbnkgc3RhdGUgbXV0YXRpb24gYmVsb3dcblxuICBpZiAoc29jaWFsVGltZWxpbmUpIHNvY2lhbFRpbWVsaW5lLmtpbGwoKTtcblxuICAvLyBpZiBhIGRpZmZlcmVudCBtb2RhbCBpcyBvcGVuLCBzbmFwIGl0IGF3YXkgaW5zdGFudGx5IGFuZCBzdG9wIGl0cyBzbGlkZXIvcGxheWVyc1xuICAvLyBiZWZvcmUgb3BlbmluZyB0aGUgbmV3IG9uZVxuICBpZiAoYWN0aXZlSWQgJiYgYWN0aXZlSWQgIT09IGlkKSB7XG4gICAgY29uc3QgcHJldiA9IG1vZGFsTWFwLmdldChhY3RpdmVJZCk7XG4gICAgaWYgKHByZXYpIHtcbiAgICAgIGdzYXAuc2V0KHByZXYuY29udGFpbmVyLCB7IHhQZXJjZW50OiAxNDAgfSk7XG4gICAgICBzdG9wU2xpZGVyTG9vcChwcmV2KTtcbiAgICAgIHBhdXNlUGxheWVycyhwcmV2KTtcbiAgICB9XG4gIH1cblxuICBhY3RpdmVJZCA9IGlkO1xuICBzZXRNb2RhbExlbmlzKGVudHJ5LmxlbmlzKTtcblxuICBlbnN1cmVTbGlkZXIoZW50cnkpO1xuICBzdGFydFNsaWRlckxvb3AoZW50cnkpO1xuICBlbnN1cmVQbGF5ZXJzKGVudHJ5KTtcblxuICBkb2N1bWVudC5ib2R5LnNldEF0dHJpYnV0ZShcImRhdGEtbGVuaXMtcHJldmVudFwiLCBcInRydWVcIik7XG4gIGRvY3VtZW50LmJvZHkuY2xhc3NMaXN0LmFkZChcIm92ZXJmbG93LWhpZGRlblwiKTtcbiAgZG9jdW1lbnQuYm9keS5kYXRhc2V0LnNvY2lhbFN0YXR1cyA9IFwiaXMtb3BlblwiO1xuXG4gIHNoYXJlZC5vdmVybGF5LnN0eWxlLnBvaW50ZXJFdmVudHMgPSBcImF1dG9cIjtcblxuICBjb25zdCBzcGxpdCA9IGdldE9yQ3JlYXRlU3BsaXQoZW50cnkpO1xuICBpZiAoc3BsaXQpIGhpZGVTcGxpdFRleHQoc3BsaXQuaW5zdGFuY2UsIHNwbGl0LnR5cGUpO1xuXG4gIHNvY2lhbFRpbWVsaW5lID0gZ3NhcC50aW1lbGluZSgpO1xuXG4gIHNvY2lhbFRpbWVsaW5lXG4gICAgLnRvKGVudHJ5LmNvbnRhaW5lciwge1xuICAgICAgeFBlcmNlbnQ6IDAsXG4gICAgICBkdXJhdGlvbjogVElNSU5HLnNsb3dlcixcbiAgICAgIGVhc2U6IFwiZWFzZS10cmFuc2l0aW9uXCIsXG4gICAgfSlcbiAgICAudG8oXG4gICAgICBzaGFyZWQub3ZlcmxheSxcbiAgICAgIHsgYXV0b0FscGhhOiAxLCBkdXJhdGlvbjogVElNSU5HLnNsb3dlciwgZWFzZTogXCJlYXNlLXRyYW5zaXRpb25cIiB9LFxuICAgICAgXCI8XCJcbiAgICApXG4gICAgLmFkZChcbiAgICAgIHNwbGl0XG4gICAgICAgID8gZ3NhcC50byhzcGxpdC5pbnN0YW5jZVtzcGxpdC50eXBlXSwge1xuICAgICAgICAgIHlQZXJjZW50OiAwLFxuICAgICAgICAgIG9wYWNpdHk6IDEsXG4gICAgICAgICAgZHVyYXRpb246IFRJTUlORy5zbG93ZXIsXG4gICAgICAgICAgc3RhZ2dlcjogMC4wMyxcbiAgICAgICAgICBlYXNlOiBcImVhc2UtdHJhbnNpdGlvblwiLFxuICAgICAgICAgIGltbWVkaWF0ZVJlbmRlcjogZmFsc2UsXG4gICAgICAgIH0pXG4gICAgICAgIDogbnVsbCxcbiAgICAgIFwiLT0xLjJcIlxuICAgICk7XG5cbiAgLy8gZnJlc2ggb3BlbiBmcm9tIGNsb3NlZCBzdGF0ZSAtPiBwdXNoIChvbmUgaGlzdG9yeSBlbnRyeSwgYmFjayBidXR0b24gY2xvc2VzIGl0KVxuICAvLyBzd2l0Y2hpbmcgZGlyZWN0bHkgYmV0d2VlbiBtb2RhbHMgLT4gcmVwbGFjZSAoZG9lc24ndCBzdGFjayBhbiBlbnRyeSBwZXIgc3dpdGNoKVxuICBpZiAodXBkYXRlVXJsKSBzZXRVcmxGb3JJZChpZCwgeyByZXBsYWNlOiB3YXNBbHJlYWR5T3BlbiB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGluaXRTb2NpYWxNb2RhbCgpIHtcbiAgY29uc3QgZXZlbnRzID0gY3JlYXRlUGFnZUV2ZW50cygpO1xuICBzaGFyZWQub3ZlcmxheSA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoXCJbZGF0YS1vdmVybGF5LWNsb3NlXVwiKTtcbiAgc2hhcmVkLnBhZ2VXcmFwID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcihcIi5wYWdlX3dyYXBcIik7XG5cbiAgaWYgKCFzaGFyZWQub3ZlcmxheSB8fCAhc2hhcmVkLnBhZ2VXcmFwKSB7XG4gICAgY29uc29sZS53YXJuKFwiW3NvY2lhbC1tb2RhbF0gbWlzc2luZyBzaGFyZWQgb3ZlcmxheSBvciAucGFnZV93cmFwIOKAlCBhYm9ydGluZyBpbml0XCIpO1xuICAgIHJldHVybjtcbiAgfVxuXG4gIGJ1aWxkTW9kYWxNYXAoKTtcbiAgaWYgKCFtb2RhbE1hcC5zaXplKSB7XG4gICAgY29uc29sZS53YXJuKFwiW3NvY2lhbC1tb2RhbF0gbm8gdmFsaWQgbW9kYWxzIGZvdW5kIOKAlCBhYm9ydGluZyBpbml0XCIpO1xuICAgIHJldHVybjtcbiAgfVxuXG4gIC8vIG92ZXJsYXkgaXMgYSBzaWJsaW5nIOKAlCB3aXJlIGl0IGRpcmVjdGx5LCBub3QgdmlhIGEgcGFyZW50IGxpc3RlbmVyXG4gIGV2ZW50cy5vbihzaGFyZWQub3ZlcmxheSwgXCJjbGlja1wiLCAoKSA9PiBjbG9zZVNvY2lhbE1vZGFsKCkpO1xuXG4gIGNvbnN0IGNsb3NlU29jaWFsTW9kYWwgPSAoKSA9PiB7XG4gICAgaWYgKGRvY3VtZW50LmJvZHkuZGF0YXNldC5zb2NpYWxTdGF0dXMgPT09IFwiaXMtb3BlblwiKSB7XG4gICAgICBhbmltYXRlU29jaWFsQ2xvc2UoKTtcbiAgICB9XG4gIH07XG5cbiAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbChcIltkYXRhLW9wZW4tbW9kYWxdXCIpLmZvckVhY2goKGJ0bikgPT4ge1xuICAgIGV2ZW50cy5vbihidG4sIFwiY2xpY2tcIiwgKGUpID0+IHtcbiAgICAgIGUucHJldmVudERlZmF1bHQoKTsgLy8gc3RvcCB0aGUgd3JhcHBlZCA8YSBocmVmPVwiI1wiPiBmcm9tIGp1bXBpbmcgdG8gdG9wXG4gICAgICBjb25zdCBpZCA9IGdldElkZW50aWZpZXIoYnRuKTtcbiAgICAgIGlmICghaWQpIHJldHVybjtcbiAgICAgIGFuaW1hdGVTb2NpYWxPcGVuKGlkKTtcbiAgICB9KTtcbiAgfSk7XG5cbiAgZG9jdW1lbnRcbiAgICAucXVlcnlTZWxlY3RvckFsbChcIltkYXRhLWNsb3NlLW1vZGFsXVwiKVxuICAgIC5mb3JFYWNoKChidG4pID0+IGV2ZW50cy5vbihidG4sIFwiY2xpY2tcIiwgY2xvc2VTb2NpYWxNb2RhbCkpO1xuXG4gIGV2ZW50cy5vbihkb2N1bWVudCwgXCJrZXlkb3duXCIsIChlKSA9PiB7XG4gICAgaWYgKGUua2V5ID09PSBcIkVzY2FwZVwiKSBjbG9zZVNvY2lhbE1vZGFsKCk7XG4gIH0pO1xuXG4gIC8vIEJyb3dzZXIgYmFjay9mb3J3YXJkIOKAlCBzeW5jIG1vZGFsIHN0YXRlIHRvIHdoYXRldmVyIHRoZSBVUkwgbm93IHNheXMsIHdpdGhvdXRcbiAgLy8gd3JpdGluZyB0byBoaXN0b3J5IGFnYWluICh0aGF0J3Mgd2hhdCBqdXN0IGhhcHBlbmVkOyB3ZSdyZSBvbmx5IHJlYWN0aW5nIHRvIGl0KS5cbiAgZXZlbnRzLm9uKHdpbmRvdywgXCJwb3BzdGF0ZVwiLCAoKSA9PiB7XG4gICAgY29uc3QgaWQgPSBnZXRJZEZyb21VcmwoKTtcbiAgICBpZiAoaWQgJiYgbW9kYWxNYXAuaGFzKGlkKSkge1xuICAgICAgaWYgKGlkICE9PSBhY3RpdmVJZCkgYW5pbWF0ZVNvY2lhbE9wZW4oaWQsIHsgdXBkYXRlVXJsOiBmYWxzZSB9KTtcbiAgICB9IGVsc2UgaWYgKGFjdGl2ZUlkKSB7XG4gICAgICBhbmltYXRlU29jaWFsQ2xvc2UoeyB1cGRhdGVVcmw6IGZhbHNlIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgLy8gRGVlcCBsaW5rIG9uIGluaXRpYWwgbG9hZDogL3NvY2lhbC1jb250ZW50P3Byb2plY3Q9YnVsZGFrIG9wZW5zIHRoYXQgbW9kYWwgZGlyZWN0bHkuXG4gIC8vIFVua25vd24vc3RhbGUgc2x1Z3MgYXJlIGlnbm9yZWQg4oCUIHBhZ2UganVzdCBsb2FkcyBub3JtYWxseSwgbm8gZXJyb3IuXG4gIGNvbnN0IGluaXRpYWxJZCA9IGdldElkRnJvbVVybCgpO1xuICBpZiAoaW5pdGlhbElkICYmIG1vZGFsTWFwLmhhcyhpbml0aWFsSWQpKSB7XG4gICAgYW5pbWF0ZVNvY2lhbE9wZW4oaW5pdGlhbElkLCB7IHVwZGF0ZVVybDogZmFsc2UgfSk7IC8vIFVSTCBpcyBhbHJlYWR5IGNvcnJlY3Qg4oCUIHRoYXQncyB3aGVyZSB3ZSByZWFkIGl0IGZyb21cbiAgfVxuXG4gIG9uUGFnZVN1c3BlbmQoKCkgPT4gbW9kYWxNYXAuZm9yRWFjaChzdG9wU2xpZGVyTG9vcCkpO1xuXG4gIC8vIENsZWFudXBcbiAgd2luZG93LnBhZ2VDbGVhbnVwRnVuY3Rpb25zLmFkZCgoKSA9PiB7XG4gICAgaWYgKHNvY2lhbFRpbWVsaW5lKSB7XG4gICAgICBzb2NpYWxUaW1lbGluZS5raWxsKCk7XG4gICAgICBzb2NpYWxUaW1lbGluZSA9IG51bGw7XG4gICAgfVxuICAgIG1vZGFsTWFwLmZvckVhY2goKGVudHJ5KSA9PiB7XG4gICAgICBlbnRyeS5sZW5pcz8uZGVzdHJveSgpO1xuICAgICAgc3RvcFNsaWRlckxvb3AoZW50cnkpO1xuICAgICAgZW50cnkuc2xpZGVyPy5kZXN0cm95Py4oKTtcbiAgICB9KTtcbiAgICBtb2RhbE1hcC5jbGVhcigpO1xuICAgIHNldE1vZGFsTGVuaXMobnVsbCk7XG4gICAgYWN0aXZlSWQgPSBudWxsO1xuICAgIGRvY3VtZW50LmJvZHkuZGF0YXNldC5zb2NpYWxTdGF0dXMgPSBcImlzLWNsb3NlZFwiO1xuICB9KTtcbn0iLCIvLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PSAvL1xuLy8gU09DSUFMIFBBR0Vcbi8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09IC8vXG5cbmltcG9ydCB7IGluaXRCYXNpY0ZpbHRlclNldHVwTXVsdGlNYXRjaCB9IGZyb20gXCIuLi9jb21wb25lbnRzL2luaXRGaWx0ZXJNdWx0aU1hdGNoLmpzXCJcbmltcG9ydCB7IGluaXRCdW5ueVBsYXllciB9IGZyb20gXCIuLi9jb21wb25lbnRzL2luaXRWaWRlb1NldHVwLmpzXCJcbmltcG9ydCB7IGluaXRTb2NpYWxNb2RhbCB9IGZyb20gXCIuLi9jb21wb25lbnRzL2luaXRTb2NpYWxNb2RhbC5qc1wiXG5cbi8vIFN0b3JlIHBlci12aXNpdCBpbnRybyBkYXRhIGluIG9wdGlvbnMuc3RhdGU7IHJldHVybiBjbGVhbnVwIGZyb20gc2V0SW5pdGlhbFN0YXRlcy5cblxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbi8vIDEuIElOSVRJQUwgU1RBVEVTIOKAlCBsaWdodHdlaWdodCBwcmVwYXJhdGlvbiBiZWZvcmUgdGhlIHBhZ2Ugc2xpZGVzIGluXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuZnVuY3Rpb24gc2V0SW5pdGlhbFN0YXRlcyhjb250YWluZXIsIHsgcmVkdWNlZE1vdGlvbiwgc3RhdGUgfSkge1xuICBzdGF0ZS5maWx0ZXJzID0gWy4uLmNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKFwiLmZpbHRlcl9idXR0b25fbGlzdFwiKV07XG4gIHN0YXRlLml0ZW1zID0gWy4uLmNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKFwiLmhlcm9fc29jaWFsc19jb250YWluXCIpXTtcbiAgc3RhdGUuaW5kZXggPSBbLi4uY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoXCIuaGVyb19zb2NpYWxzX2luZGV4XCIpXTtcblxuICBpZiAocmVkdWNlZE1vdGlvbikgcmV0dXJuO1xuXG4gIGlmIChzdGF0ZS5pbmRleC5sZW5ndGgpIHtcbiAgICBnc2FwLnNldChzdGF0ZS5pbmRleCwgeyBhdXRvQWxwaGE6IDAsIHhQZXJjZW50OiAzMiB9KTtcbiAgfVxuXG4gIGlmIChzdGF0ZS5maWx0ZXJzLmxlbmd0aCkge1xuICAgIGdzYXAuc2V0KHN0YXRlLmZpbHRlcnMsIHsgYXV0b0FscGhhOiAwLCB4UGVyY2VudDogMTIgfSk7XG4gIH1cblxuICBpZiAoc3RhdGUuaXRlbXMubGVuZ3RoKSB7XG4gICAgZ3NhcC5zZXQoc3RhdGUuaXRlbXMsIHsgeVBlcmNlbnQ6IDc1LCBhdXRvQWxwaGE6IDB9KTtcbiAgfVxufVxuLy8gUnVucyBhbG9uZ3NpZGUgc2hhcmVkIGRhdGEtZW50ZXI9XCJ0ZXh0XCIgb24gZXZlcnkgaW5jb21pbmcgdmlzaXQuXG5mdW5jdGlvbiBlbnRlcihjb250YWluZXIsIHsgaXNGaXJzdExvYWQsIHJlZHVjZWRNb3Rpb24sIHN0YXRlIH0pIHtcbiAgY29uc3QgdGwgPSBnc2FwLnRpbWVsaW5lKHsgZGVmYXVsdHM6IHsgZWFzZTogXCJlYXNlLXRyYW5zaXRpb25cIiB9IH0pO1xuICB0bC5hZGRMYWJlbChcInRleHRcIiwgaXNGaXJzdExvYWQgPyAwIDogMC40KTtcbiAgaWYgKHN0YXRlLmluZGV4Lmxlbmd0aCkge1xuICAgIHRsLnRvKHN0YXRlLmluZGV4LCB7XG4gICAgICB4UGVyY2VudDogMCxcbiAgICAgIGR1cmF0aW9uOiAwLjgxLFxuICAgIH0sIFwidGV4dCs9MC42XCIpLnRvKHN0YXRlLmluZGV4LCB7XG4gICAgICBhdXRvQWxwaGE6IDEsXG4gICAgICBkdXJhdGlvbjogMCxcbiAgICAgIGVhc2U6IFwibm9uZVwiXG4gICAgfSwgXCI8XCIpXG4gIH1cblxuICBpZiAoc3RhdGUuZmlsdGVycy5sZW5ndGgpIHtcbiAgICB0bC50byhzdGF0ZS5maWx0ZXJzLCB7XG4gICAgICBhdXRvQWxwaGE6IDEsXG4gICAgICB4UGVyY2VudDogMCxcbiAgICAgIGR1cmF0aW9uOiAwLjUsXG4gICAgICBzdGFnZ2VyOiAwLjA2LFxuICAgICAgY2xlYXJQcm9wczogXCJvcGFjaXR5LHZpc2liaWxpdHksdHJhbnNmb3JtXCIsXG4gICAgfSwgXCJ0ZXh0Kz0wLjNcIik7XG4gIH1cblxuICBpZiAoc3RhdGUuaXRlbXMubGVuZ3RoKSB7XG4gICAgdGwudG8oc3RhdGUuaXRlbXMsIHtcbiAgICAgIHlQZXJjZW50OiAwLFxuICAgICAgZHVyYXRpb246IDAuODEsXG4gICAgICBzdGFnZ2VyOiAwLjA4LFxuICAgICAgYXV0b0FscGhhOiAxLFxuICAgIH0sIFwidGV4dCs9MC4yXCIpXG4gIH1cblxuICByZXR1cm4gdGw7XG59XG5cblxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbi8vIDMuIElOSVQg4oCUIGludGVyYWN0aXZlIHNldHVwXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuXG5mdW5jdGlvbiBpbml0KGNvbnRhaW5lcikge1xuICBpbml0QmFzaWNGaWx0ZXJTZXR1cE11bHRpTWF0Y2goY29udGFpbmVyKTtcbiAgaW5pdFNvY2lhbE1vZGFsKCk7XG4gIC8vIGluaXRCdW5ueVBsYXllcigpO1xuICAvLyBPcHRpb25hbCBwYWdlLXNjb3BlZCB0ZWFyZG93biBiZXlvbmQgYWRkQ2xlYW51cCBjYWxscyBhYm92ZS5cbiAgcmV0dXJuICgpID0+IHtcbiAgICAvLyBBZGQgcGFnZS1zcGVjaWZpYyB0ZWFyZG93biBoZXJlLlxuICB9O1xufVxuXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuLy8gUEFHRSBNT0RVTEUgRVhQT1JUXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuZXhwb3J0IGRlZmF1bHQge1xuICBzZXRJbml0aWFsU3RhdGVzLFxuICBlbnRlcixcbiAgaW5pdCxcbn07XG4iLCJpbXBvcnQgeyBjcmVhdGVTcGxpdFRleHQsIGhpZGVXb3JkQ2hhcnMsIGFuaW1hdGVXb3JkQ2hhcnMgfSBmcm9tIFwiLi4vdXRpbHMvc3BsaXR0ZXh0LmpzXCI7XG5pbXBvcnQgeyBpbml0QlRTU2Nyb2xsIH0gZnJvbSBcIi4uL2NvbXBvbmVudHMvc2Nyb2xsQW5pbWF0aW9ucy5qc1wiO1xuXG4vLyAxLiBQcmVwYXJlIGJlZm9yZSBldmVyeSBpbmNvbWluZyBwYWdlIGJlY29tZXMgdmlzaWJsZS5cbmZ1bmN0aW9uIHNldEluaXRpYWxTdGF0ZXMoY29udGFpbmVyLCB7IHJlZHVjZWRNb3Rpb24sIHN0YXRlIH0pIHtcbiAgc3RhdGUuZW50ZXJUZXh0ID0gW107XG4gIGlmIChyZWR1Y2VkTW90aW9uKSByZXR1cm47XG5cbiAgY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWVudGVyPVwidGV4dFwiXScpLmZvckVhY2goKGVsZW1lbnQpID0+IHtcbiAgICBjb25zdCBzcGxpdCA9IGNyZWF0ZVNwbGl0VGV4dChlbGVtZW50LCB7IHR5cGU6IFwid29yZHMsY2hhcnNcIiB9KTtcbiAgICBpZiAoIXNwbGl0KSByZXR1cm47XG4gICAgaGlkZVdvcmRDaGFycyhzcGxpdC5pbnN0YW5jZSk7XG4gICAgY29uc3QgZGVsYXkgPSBOdW1iZXIoZWxlbWVudC5nZXRBdHRyaWJ1dGUoXCJkYXRhLWVudGVyLWRlbGF5XCIpIHx8IDApO1xuICAgIHN0YXRlLmVudGVyVGV4dC5wdXNoKHtcbiAgICAgIHNwbGl0OiBzcGxpdC5pbnN0YW5jZSxcbiAgICAgIGRlbGF5OiBOdW1iZXIuaXNGaW5pdGUoZGVsYXkpID8gTWF0aC5tYXgoMCwgZGVsYXkpIDogMCxcbiAgICB9KTtcbiAgfSk7XG59XG5cbi8vIDIuIFJ1bnMgSU5TSURFIGV2ZXJ5IGluY29taW5nIHRyYW5zaXRpb24sIGluY2x1ZGluZyByZXR1cm4gdmlzaXRzLlxuLy8gT24gYSBkaXJlY3QgbG9hZCB0aGUgc2FtZSB0aW1lbGluZSBydW5zIHZpYSB0aGUgb25jZSBmYWxsYmFjay5cbmZ1bmN0aW9uIGVudGVyKGNvbnRhaW5lciwgeyBpc0ZpcnN0TG9hZCwgcmVkdWNlZE1vdGlvbiwgc3RhdGUgfSkge1xuICBjb25zdCB0bCA9IGdzYXAudGltZWxpbmUoeyBkZWZhdWx0czogeyBlYXNlOiBcImVhc2UtdHJhbnNpdGlvblwiIH0gfSk7XG4gIGlmIChyZWR1Y2VkTW90aW9uKSB7XG4gICAgLy8gQWxzbyBoYW5kbGUgYSBwcmVmZXJlbmNlIGNoYW5nZSBiZXR3ZWVuIHByZXBhcmF0aW9uIGFuZCBlbnRyeS5cbiAgICBzdGF0ZS5lbnRlclRleHQuZm9yRWFjaCgoeyBzcGxpdCB9KSA9PiB7XG4gICAgICBnc2FwLnNldChzcGxpdC53b3JkcywgeyB4OiAwLCBvcGFjaXR5OiAxIH0pO1xuICAgICAgZ3NhcC5zZXQoc3BsaXQuY2hhcnMsIHsgeDogMCB9KTtcbiAgICB9KTtcbiAgICByZXR1cm4gdGw7XG4gIH1cblxuICAvLyBBbGwgdGltaW5nIGxpdmVzIGhlcmUuIENoYW5nZSB0aGVzZSBsYWJlbHMgdG8gY2hvcmVvZ3JhcGggdGhpcyBwYWdlLlxuICB0bC5hZGRMYWJlbChcInRleHRcIiwgaXNGaXJzdExvYWQgPyAwIDogMC40KTtcblxuICBcbiAgc3RhdGUuZW50ZXJUZXh0LmZvckVhY2goKHsgc3BsaXQsIGRlbGF5IH0pID0+IHtcbiAgICB0bC5hZGQoXG4gICAgYW5pbWF0ZVdvcmRDaGFycyhzcGxpdCksXG4gICAgYHRleHQrPSR7ZGVsYXl9YFxuICAgICk7XG4gIH0pO1xuICBcbiAgcmV0dXJuIHRsO1xufVxuXG5cblxuLy8gNC4gV2lkZ2V0cy9zY3JvbGwgbWVhc3VyZW1lbnRzIGluaXRpYWxpemUgb25jZSB0aGUgcGFnZSBpcyBpbiBub3JtYWwgZmxvdy5cbmZ1bmN0aW9uIGluaXQoY29udGFpbmVyKSB7XG4gIGluaXRCVFNTY3JvbGwoY29udGFpbmVyKTtcbn1cblxuZXhwb3J0IGRlZmF1bHQgeyBzZXRJbml0aWFsU3RhdGVzLCBlbnRlciwgaW5pdCB9O1xuIiwiLy8gQSBjb250cm9sbGVyIGZvciB0aGUgZXhpc3RpbmcgQ01TIG1pbmltYXAsIG5vdCBhbm90aGVyIFNtb29vdGh5IGluc3RhbmNlLlxuZXhwb3J0IGZ1bmN0aW9uIGluaXRMYXVuY2hlc01pbmltYXAoY29udGFpbmVyLCB7IG5hdmlnYXRlIH0pIHtcbiAgY29uc3QgbGlzdCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKFwiW2RhdGEtbGF1bmNoZXMtbWluaW1hcF1cIik7XG4gIGlmICghbGlzdCkgcmV0dXJuIG51bGw7XG4gIGNvbnN0IHZpZXdwb3J0ID0gbGlzdC5wYXJlbnRFbGVtZW50O1xuICBjb25zdCBvcmlnaW5hbHMgPSBbLi4ubGlzdC5jaGlsZHJlbl07XG4gIGNvbnN0IHNhdmVkQXR0cmlidXRlcyA9IG5ldyBNYXAoKTtcbiAgY29uc3Qgb3JpZ2luYWxTY3JvbGxMZWZ0ID0gdmlld3BvcnQuc2Nyb2xsTGVmdDtcbiAgZnVuY3Rpb24gc2V0KGVsZW1lbnQsIG5hbWUsIHZhbHVlKSB7XG4gICAgaWYgKCFzYXZlZEF0dHJpYnV0ZXMuaGFzKGVsZW1lbnQpKSBzYXZlZEF0dHJpYnV0ZXMuc2V0KGVsZW1lbnQsIG5ldyBNYXAoKSk7XG4gICAgY29uc3Qgc2F2ZWQgPSBzYXZlZEF0dHJpYnV0ZXMuZ2V0KGVsZW1lbnQpO1xuICAgIGlmICghc2F2ZWQuaGFzKG5hbWUpKSBzYXZlZC5zZXQobmFtZSwgZWxlbWVudC5nZXRBdHRyaWJ1dGUobmFtZSkpO1xuICAgIGlmICh2YWx1ZSA9PT0gbnVsbCkgZWxlbWVudC5yZW1vdmVBdHRyaWJ1dGUobmFtZSk7XG4gICAgZWxzZSBlbGVtZW50LnNldEF0dHJpYnV0ZShuYW1lLCBTdHJpbmcodmFsdWUpKTtcbiAgfVxuICBjb25zdCBjb250cm9sbGVyID0gbmV3IEFib3J0Q29udHJvbGxlcigpO1xuICBjb25zdCBsaXN0ZW4gPSAodGFyZ2V0LCB0eXBlLCBjYWxsYmFjaywgb3B0aW9ucyA9IHt9KSA9PiB7XG4gICAgdGFyZ2V0LmFkZEV2ZW50TGlzdGVuZXIodHlwZSwgY2FsbGJhY2ssIHsgLi4ub3B0aW9ucywgc2lnbmFsOiBjb250cm9sbGVyLnNpZ25hbCB9KTtcbiAgfTtcbiAgY29uc3QgaWRGb3IgPSAoZWxlbWVudCkgPT4gZWxlbWVudC5nZXRBdHRyaWJ1dGUoXCJkYXRhLWxhdW5jaC1pZFwiKT8udHJpbSgpIHx8IFwiXCI7XG4gIGNvbnN0IHJlY29yZHMgPSBvcmlnaW5hbHMubWFwKChpdGVtKSA9PiAoe1xuICAgIGl0ZW0sXG4gICAgaWQ6IGlkRm9yKGl0ZW0pLFxuICAgIGNvbnRyb2w6IGl0ZW0ucXVlcnlTZWxlY3RvcihcIi5oZXJvX21pbmltYXBfaW5uZXJcIiksXG4gICAgaW5kZXg6IC0xLFxuICB9KSk7XG4gIGNvbnN0IGJ5SWQgPSBuZXcgTWFwKCk7XG4gIGNvbnN0IGR1cGxpY2F0ZXMgPSBuZXcgU2V0KCk7XG4gIGZvciAoY29uc3QgcmVjb3JkIG9mIHJlY29yZHMpIHtcbiAgICBpZiAoYnlJZC5oYXMocmVjb3JkLmlkKSkgZHVwbGljYXRlcy5hZGQocmVjb3JkLmlkKTtcbiAgICBieUlkLnNldChyZWNvcmQuaWQsIHJlY29yZCk7XG4gIH1cbiAgLy8gQW1iaWd1b3VzIElEcyBtdXN0IG5ldmVyIG5hdmlnYXRlIHRvIGEgZGlmZmVyZW50IHByb2plY3QgYnkgYWNjaWRlbnQuXG4gIGJ5SWQuZGVsZXRlKFwiXCIpO1xuICBkdXBsaWNhdGVzLmZvckVhY2goKGlkKSA9PiBieUlkLmRlbGV0ZShpZCkpO1xuICBjb25zdCBieUl0ZW0gPSBuZXcgTWFwKHJlY29yZHMubWFwKChyZWNvcmQpID0+IFtyZWNvcmQuaXRlbSwgcmVjb3JkXSkpO1xuICBsZXQgY3VycmVudCA9IFtdO1xuICBsZXQgc2VsZWN0ZWQgPSBudWxsO1xuICBsZXQgc3RvcHBlZCA9IGZhbHNlO1xuICBsZXQgZGVzdHJveWVkID0gZmFsc2U7XG4gIGxldCBwb2ludGVyID0gbnVsbDtcbiAgbGV0IGRyYWdnZWQgPSBmYWxzZTtcbiAgbGV0IHdhcm5lZCA9IGZhbHNlO1xuXG4gIHNldChsaXN0LCBcImRhdGEtbWluaW1hcC1yZWFkeVwiLCBcIlwiKTtcbiAgc2V0KGxpc3QsIFwiYXJpYS1sYWJlbFwiLCBcIkxhdW5jaCBwcm9qZWN0IG5hdmlnYXRpb25cIik7XG4gIHNldCh2aWV3cG9ydCwgXCJkYXRhLW1pbmltYXAtdmlld3BvcnRcIiwgXCJcIik7XG4gIHJlY29yZHMuZm9yRWFjaCgoeyBpdGVtLCBjb250cm9sIH0pID0+IHtcbiAgICBzZXQoaXRlbSwgXCJkYXRhLW1pbmltYXAtYWN0aXZlXCIsIFwiZmFsc2VcIik7XG4gICAgaWYgKCFjb250cm9sKSByZXR1cm47XG4gICAgc2V0KGNvbnRyb2wsIFwiZGF0YS1taW5pbWFwLXNlbGVjdFwiLCBcIlwiKTtcbiAgICBzZXQoY29udHJvbCwgXCJyb2xlXCIsIFwiYnV0dG9uXCIpO1xuICAgIHNldChjb250cm9sLCBcInRhYmluZGV4XCIsIFwiLTFcIik7XG4gICAgaWYgKGNvbnRyb2wudGFnTmFtZSA9PT0gXCJCVVRUT05cIikgc2V0KGNvbnRyb2wsIFwidHlwZVwiLCBcImJ1dHRvblwiKTtcbiAgfSk7XG5cbiAgZnVuY3Rpb24ga2VlcFZpc2libGUocmVjb3JkKSB7XG4gICAgaWYgKHN0b3BwZWQgfHwgcG9pbnRlciB8fCAhcmVjb3JkIHx8IHZpZXdwb3J0LnNjcm9sbFdpZHRoIDw9IHZpZXdwb3J0LmNsaWVudFdpZHRoKSByZXR1cm47XG4gICAgY29uc3QgYm91bmRzID0gdmlld3BvcnQuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgY29uc3QgdGFyZ2V0ID0gcmVjb3JkLmNvbnRyb2wuZ2V0Qm91bmRpbmdDbGllbnRSZWN0KCk7XG4gICAgbGV0IGxlZnQgPSB2aWV3cG9ydC5zY3JvbGxMZWZ0O1xuICAgIGlmICh0YXJnZXQubGVmdCA8IGJvdW5kcy5sZWZ0KSBsZWZ0ICs9IHRhcmdldC5sZWZ0IC0gYm91bmRzLmxlZnQ7XG4gICAgZWxzZSBpZiAodGFyZ2V0LnJpZ2h0ID4gYm91bmRzLnJpZ2h0KSBsZWZ0ICs9IHRhcmdldC5yaWdodCAtIGJvdW5kcy5yaWdodDtcbiAgICAvLyBOZXZlciBjYWxsIHNjcm9sbEludG9WaWV3OiB0aGF0IGNvdWxkIG1vdmUgdGhlIHdob2xlIGxhdW5jaGVzIHBhZ2UuXG4gICAgdmlld3BvcnQuc2Nyb2xsTGVmdCA9IE1hdGgubWF4KDAsIE1hdGgubWluKHZpZXdwb3J0LnNjcm9sbFdpZHRoIC0gdmlld3BvcnQuY2xpZW50V2lkdGgsIGxlZnQpKTtcbiAgfVxuICBmdW5jdGlvbiBwYWludChyZWNvcmQsIGFjdGl2ZSkge1xuICAgIGlmICghcmVjb3JkPy5jb250cm9sKSByZXR1cm47XG4gICAgc2V0KHJlY29yZC5pdGVtLCBcImRhdGEtbWluaW1hcC1hY3RpdmVcIiwgYWN0aXZlKTtcbiAgICBzZXQocmVjb3JkLmNvbnRyb2wsIFwiYXJpYS1jdXJyZW50XCIsIGFjdGl2ZSA/IFwidHJ1ZVwiIDogbnVsbCk7XG4gICAgc2V0KHJlY29yZC5jb250cm9sLCBcInRhYmluZGV4XCIsIGFjdGl2ZSA/IFwiMFwiIDogXCItMVwiKTtcbiAgfVxuICBmdW5jdGlvbiBzZWxlY3QoaW5kZXgpIHtcbiAgICBpZiAoc3RvcHBlZCkgcmV0dXJuO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGN1cnJlbnQuZmluZCgocmVjb3JkKSA9PiByZWNvcmQuaW5kZXggPT09IGluZGV4KSB8fCBudWxsO1xuICAgIGlmIChhY3RpdmUgPT09IHNlbGVjdGVkKSByZXR1cm47XG4gICAgcGFpbnQoc2VsZWN0ZWQsIGZhbHNlKTtcbiAgICBzZWxlY3RlZCA9IGFjdGl2ZTtcbiAgICBwYWludChzZWxlY3RlZCwgdHJ1ZSk7XG4gICAgLy8gTWlzc2luZyBDTVMgZGF0YSBzaG91bGQgc3RpbGwgbGVhdmUgdGhlIHZhbGlkIGNvbnRyb2xzIGtleWJvYXJkIHJlYWNoYWJsZS5cbiAgICBpZiAoIXNlbGVjdGVkICYmIGN1cnJlbnRbMF0pIHNldChjdXJyZW50WzBdLmNvbnRyb2wsIFwidGFiaW5kZXhcIiwgXCIwXCIpO1xuICAgIGVsc2UgaWYgKGN1cnJlbnRbMF0gJiYgY3VycmVudFswXSAhPT0gc2VsZWN0ZWQpIHNldChjdXJyZW50WzBdLmNvbnRyb2wsIFwidGFiaW5kZXhcIiwgXCItMVwiKTtcbiAgICBrZWVwVmlzaWJsZShzZWxlY3RlZCk7XG4gIH1cbiAgZnVuY3Rpb24gcmVuZGVyKHNsaWRlcykge1xuICAgIGlmIChzdG9wcGVkKSByZXR1cm47XG4gICAgc2VsZWN0ZWQgPSBudWxsO1xuICAgIHJlY29yZHMuZm9yRWFjaCgocmVjb3JkKSA9PiB7XG4gICAgICByZWNvcmQuaW5kZXggPSAtMTtcbiAgICAgIHBhaW50KHJlY29yZCwgZmFsc2UpO1xuICAgICAgc2V0KHJlY29yZC5pdGVtLCBcImRhdGEtZmlsdGVyLXN0YXR1c1wiLCBcIm5vdC1hY3RpdmVcIik7XG4gICAgICBzZXQocmVjb3JkLml0ZW0sIFwiYXJpYS1oaWRkZW5cIiwgXCJ0cnVlXCIpO1xuICAgIH0pO1xuICAgIGNvbnN0IGNvdW50cyA9IG5ldyBNYXAoKTtcbiAgICBzbGlkZXMuZm9yRWFjaCgoc2xpZGUpID0+IHtcbiAgICAgIGNvbnN0IGlkID0gaWRGb3Ioc2xpZGUpO1xuICAgICAgY291bnRzLnNldChpZCwgKGNvdW50cy5nZXQoaWQpIHx8IDApICsgMSk7XG4gICAgfSk7XG4gICAgY3VycmVudCA9IHNsaWRlcy5mbGF0TWFwKChzbGlkZSwgaW5kZXgpID0+IHtcbiAgICAgIGNvbnN0IGlkID0gaWRGb3Ioc2xpZGUpO1xuICAgICAgY29uc3QgcmVjb3JkID0gYnlJZC5nZXQoaWQpO1xuICAgICAgaWYgKCFyZWNvcmQ/LmNvbnRyb2wgfHwgY291bnRzLmdldChpZCkgIT09IDEpIHJldHVybiBbXTtcbiAgICAgIHJlY29yZC5pbmRleCA9IGluZGV4O1xuICAgICAgY29uc3QgbmFtZSA9IHNsaWRlLmdldEF0dHJpYnV0ZShcImRhdGEtbGF1bmNoLXRpdGxlXCIpPy50cmltKClcbiAgICAgICAgfHwgc2xpZGUucXVlcnlTZWxlY3RvcihcIi5oZXJvX2xhdW5jaGVzX3RpdGxlXCIpPy50ZXh0Q29udGVudC50cmltKClcbiAgICAgICAgfHwgaWQucmVwbGFjZSgvLS9nLCBcIiBcIik7XG4gICAgICBzZXQocmVjb3JkLmNvbnRyb2wsIFwiYXJpYS1sYWJlbFwiLCBgU2hvdyAke25hbWV9LCBwcm9qZWN0ICR7aW5kZXggKyAxfSBvZiAke3NsaWRlcy5sZW5ndGh9YCk7XG4gICAgICBzZXQocmVjb3JkLml0ZW0sIFwiZGF0YS1maWx0ZXItc3RhdHVzXCIsIFwiYWN0aXZlXCIpO1xuICAgICAgc2V0KHJlY29yZC5pdGVtLCBcImFyaWEtaGlkZGVuXCIsIFwiZmFsc2VcIik7XG4gICAgICByZXR1cm4gW3JlY29yZF07XG4gICAgfSk7XG4gICAgaWYgKCF3YXJuZWQgJiYgY3VycmVudC5sZW5ndGggIT09IHNsaWRlcy5sZW5ndGgpIHtcbiAgICAgIHdhcm5lZCA9IHRydWU7XG4gICAgICBjb25zb2xlLndhcm4oXCJbbGF1bmNoZXMtbWluaW1hcF0gU29tZSBzbGlkZXMgaGF2ZSBubyB1bmlxdWUgbWF0Y2hpbmcgdGh1bWJuYWlsLiBCaW5kIGRhdGEtbGF1bmNoLWlkIHRvIHRoZSBwcm9qZWN0IFNsdWcgb24gYm90aCBDb2xsZWN0aW9uIEl0ZW1zLCBhbmQga2VlcCAuaGVyb19taW5pbWFwX2lubmVyIGluc2lkZSBldmVyeSB0aHVtYm5haWwuXCIpO1xuICAgIH1cbiAgICBsaXN0LnJlcGxhY2VDaGlsZHJlbiguLi5jdXJyZW50Lm1hcCgocmVjb3JkKSA9PiByZWNvcmQuaXRlbSkpO1xuICAgIHNldCh2aWV3cG9ydCwgXCJoaWRkZW5cIiwgY3VycmVudC5sZW5ndGggPyBudWxsIDogXCJcIik7XG4gICAgdmlld3BvcnQuc2Nyb2xsTGVmdCA9IDA7XG4gICAgaWYgKGN1cnJlbnRbMF0pIHNldChjdXJyZW50WzBdLmNvbnRyb2wsIFwidGFiaW5kZXhcIiwgXCIwXCIpO1xuICAgIHNlbGVjdCgwKTtcbiAgfVxuICBmdW5jdGlvbiByZWNvcmRGb3IodGFyZ2V0KSB7XG4gICAgY29uc3QgaXRlbSA9IHRhcmdldC5jbG9zZXN0Py4oXCIuaGVyb19taW5pbWFwX2l0ZW1cIik7XG4gICAgY29uc3QgcmVjb3JkID0gYnlJdGVtLmdldChpdGVtKTtcbiAgICByZXR1cm4gcmVjb3JkPy5pbmRleCA+PSAwID8gcmVjb3JkIDogbnVsbDtcbiAgfVxuICBsaXN0ZW4obGlzdCwgXCJjbGlja1wiLCAoZXZlbnQpID0+IHtcbiAgICBjb25zdCByZWNvcmQgPSByZWNvcmRGb3IoZXZlbnQudGFyZ2V0KTtcbiAgICBpZiAoIXJlY29yZCkgcmV0dXJuO1xuICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgZXZlbnQuc3RvcFByb3BhZ2F0aW9uKCk7XG4gICAgaWYgKGRyYWdnZWQgJiYgZXZlbnQuZGV0YWlsICE9PSAwKSByZXR1cm47XG4gICAgbmF2aWdhdGUocmVjb3JkLmluZGV4KTtcbiAgfSk7XG4gIGxpc3RlbihsaXN0LCBcImtleWRvd25cIiwgKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgcmVjb3JkID0gcmVjb3JkRm9yKGV2ZW50LnRhcmdldCk7XG4gICAgaWYgKCFyZWNvcmQgfHwgZXZlbnQuYWx0S2V5IHx8IGV2ZW50LmN0cmxLZXkgfHwgZXZlbnQubWV0YUtleSkgcmV0dXJuO1xuICAgIGxldCBwb3NpdGlvbiA9IGN1cnJlbnQuaW5kZXhPZihyZWNvcmQpO1xuICAgIGlmIChldmVudC5rZXkgPT09IFwiQXJyb3dSaWdodFwiKSBwb3NpdGlvbiA9IE1hdGgubWluKGN1cnJlbnQubGVuZ3RoIC0gMSwgcG9zaXRpb24gKyAxKTtcbiAgICBlbHNlIGlmIChldmVudC5rZXkgPT09IFwiQXJyb3dMZWZ0XCIpIHBvc2l0aW9uID0gTWF0aC5tYXgoMCwgcG9zaXRpb24gLSAxKTtcbiAgICBlbHNlIGlmIChldmVudC5rZXkgPT09IFwiSG9tZVwiKSBwb3NpdGlvbiA9IDA7XG4gICAgZWxzZSBpZiAoZXZlbnQua2V5ID09PSBcIkVuZFwiKSBwb3NpdGlvbiA9IGN1cnJlbnQubGVuZ3RoIC0gMTtcbiAgICBlbHNlIGlmIChldmVudC5rZXkgIT09IFwiRW50ZXJcIiAmJiBldmVudC5rZXkgIT09IFwiIFwiKSByZXR1cm47XG4gICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICBldmVudC5zdG9wUHJvcGFnYXRpb24oKTtcbiAgICBjb25zdCB0YXJnZXQgPSBjdXJyZW50W3Bvc2l0aW9uXTtcbiAgICB0YXJnZXQuY29udHJvbC5mb2N1cyh7IHByZXZlbnRTY3JvbGw6IHRydWUgfSk7XG4gICAga2VlcFZpc2libGUodGFyZ2V0KTtcbiAgICBuYXZpZ2F0ZSh0YXJnZXQuaW5kZXgpO1xuICB9KTtcbiAgLy8gUmVjaGVjayB2aXNpYmlsaXR5IG9uY2UgZXhwYW5zaW9uIGVuZHMsIG5vdCBvbiBldmVyeSBhbmltYXRpb24gZnJhbWUuXG4gIGxpc3RlbihsaXN0LCBcInRyYW5zaXRpb25lbmRcIiwgKGV2ZW50KSA9PiB7XG4gICAgaWYgKGV2ZW50LnByb3BlcnR5TmFtZSA9PT0gXCJ3aWR0aFwiICYmIGV2ZW50LnRhcmdldC5tYXRjaGVzKFwiLmhlcm9fbWluaW1hcF9pbm5lclwiKSkga2VlcFZpc2libGUoc2VsZWN0ZWQpO1xuICB9KTtcbiAgbGlzdGVuKHdpbmRvdywgXCJyZXNpemVcIiwgKCkgPT4ga2VlcFZpc2libGUoc2VsZWN0ZWQpKTtcbiAgbGlzdGVuKGxpc3QsIFwiZHJhZ3N0YXJ0XCIsIChldmVudCkgPT4gZXZlbnQucHJldmVudERlZmF1bHQoKSk7XG4gIGxpc3Rlbih2aWV3cG9ydCwgXCJwb2ludGVyZG93blwiLCAoZXZlbnQpID0+IHtcbiAgICBpZiAoZXZlbnQuaXNQcmltYXJ5ID09PSBmYWxzZSB8fCBldmVudC5idXR0b24gPiAwKSByZXR1cm47XG4gICAgcG9pbnRlciA9IHsgaWQ6IGV2ZW50LnBvaW50ZXJJZCwgeDogZXZlbnQuY2xpZW50WCwgeTogZXZlbnQuY2xpZW50WSB9O1xuICAgIGRyYWdnZWQgPSBmYWxzZTtcbiAgfSk7XG4gIGxpc3Rlbih3aW5kb3csIFwicG9pbnRlcm1vdmVcIiwgKGV2ZW50KSA9PiB7XG4gICAgaWYgKHBvaW50ZXI/LmlkID09PSBldmVudC5wb2ludGVySWQgJiYgTWF0aC5oeXBvdChldmVudC5jbGllbnRYIC0gcG9pbnRlci54LCBldmVudC5jbGllbnRZIC0gcG9pbnRlci55KSA+IDUpIGRyYWdnZWQgPSB0cnVlO1xuICB9KTtcbiAgbGlzdGVuKHdpbmRvdywgXCJwb2ludGVydXBcIiwgKGV2ZW50KSA9PiB7IGlmIChwb2ludGVyPy5pZCA9PT0gZXZlbnQucG9pbnRlcklkKSBwb2ludGVyID0gbnVsbDsgfSk7XG4gIGxpc3Rlbih3aW5kb3csIFwicG9pbnRlcmNhbmNlbFwiLCAoZXZlbnQpID0+IHtcbiAgICBpZiAocG9pbnRlcj8uaWQgPT09IGV2ZW50LnBvaW50ZXJJZCkgeyBwb2ludGVyID0gbnVsbDsgZHJhZ2dlZCA9IHRydWU7IH1cbiAgfSk7XG4gIGxpc3Rlbih3aW5kb3csIFwiYmx1clwiLCAoKSA9PiB7IHBvaW50ZXIgPSBudWxsOyBkcmFnZ2VkID0gZmFsc2U7IH0pO1xuXG4gIGZ1bmN0aW9uIHN1c3BlbmQoKSB7XG4gICAgc3RvcHBlZCA9IHRydWU7XG4gICAgY29udHJvbGxlci5hYm9ydCgpO1xuICB9XG4gIGZ1bmN0aW9uIGRlc3Ryb3koKSB7XG4gICAgaWYgKGRlc3Ryb3llZCkgcmV0dXJuO1xuICAgIGRlc3Ryb3llZCA9IHRydWU7XG4gICAgc3VzcGVuZCgpO1xuICAgIGxpc3QucmVwbGFjZUNoaWxkcmVuKC4uLm9yaWdpbmFscyk7XG4gICAgc2F2ZWRBdHRyaWJ1dGVzLmZvckVhY2goKGF0dHJpYnV0ZXMsIGVsZW1lbnQpID0+IGF0dHJpYnV0ZXMuZm9yRWFjaCgodmFsdWUsIG5hbWUpID0+IHtcbiAgICAgIGlmICh2YWx1ZSA9PT0gbnVsbCkgZWxlbWVudC5yZW1vdmVBdHRyaWJ1dGUobmFtZSk7XG4gICAgICBlbHNlIGVsZW1lbnQuc2V0QXR0cmlidXRlKG5hbWUsIHZhbHVlKTtcbiAgICB9KSk7XG4gICAgdmlld3BvcnQuc2Nyb2xsTGVmdCA9IG9yaWdpbmFsU2Nyb2xsTGVmdDtcbiAgfVxuICByZXR1cm4geyByZW5kZXIsIHNlbGVjdCwgc3VzcGVuZCwgZGVzdHJveSB9O1xufVxuIiwiaW1wb3J0IHsgb25QYWdlU3VzcGVuZCB9IGZyb20gXCIuLi91dGlscy9saWZlY3ljbGUuanNcIjtcbmltcG9ydCB7IGNyZWF0ZVNwbGl0VGV4dCwgaGlkZVdvcmRDaGFycywgYW5pbWF0ZVdvcmRDaGFycyB9IGZyb20gXCIuLi91dGlscy9zcGxpdHRleHQuanNcIjtcbmltcG9ydCB7IGluaXRMYXVuY2hlc01pbmltYXAgfSBmcm9tIFwiLi9pbml0TGF1bmNoZXNNaW5pbWFwLmpzXCI7XG5cbi8vIFNtb29vdGh5IGFkYXB0ZXI6IHRlc3RlZCBhZ2FpbnN0IHRoZSBDRE4gYnVpbGQgY2FwdHVyZWQgZnJvbSB0aGlzIHNpdGUuXG4vLyBgaXRlbXNgLCBgY29uZmlnYCwgYW5kIGByZXNpemUoKWAgYXJlIGV4cG9zZWQgaW4gdGhhdCBidWlsZCwgYnV0IHRoZXJlIGlzIG5vXG4vLyBkb2N1bWVudGVkIGZpbHRlciBBUEkuIFJlY2hlY2sgdGhpcyBhZGFwdGVyIHdoZW4gdXBncmFkaW5nIFNtb29vdGh5LlxuZXhwb3J0IGZ1bmN0aW9uIGluaXRGaWx0ZXJlZExhdW5jaGVzU2xpZGVyKGNvbnRhaW5lciwgeyBkZWZlclRleHQgPSBmYWxzZSB9ID0ge30pIHtcbiAgY29uc3QgQ0FSRF9URVhUX09GRlNFVFMgPSB7XG4gICAgY2hhclg6IFwiMC4yNXZ3XCIsXG4gICAgd29yZFg6IFwiMXZ3XCIsIC8vIE9wdGlvbmFsIHdvcmQgb2Zmc2V0XG4gIH07XG4gIFxuICBjb25zdCB3cmFwcGVyID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLXNtb29vdGh5PVwiMlwiXScpO1xuICBpZiAoIXdyYXBwZXIgfHwgdHlwZW9mIFNtb29vdGh5ID09PSBcInVuZGVmaW5lZFwiKSByZXR1cm47XG5cbiAgY29uc3QgZ3JvdXAgPSB3cmFwcGVyLmNsb3Nlc3QoXCJbZGF0YS1maWx0ZXItZ3JvdXBdXCIpIHx8IGNvbnRhaW5lcjtcbiAgY29uc3QgYnV0dG9ucyA9IFsuLi5ncm91cC5xdWVyeVNlbGVjdG9yQWxsKFwiW2RhdGEtZmlsdGVyLXRhcmdldF1cIildO1xuICBjb25zdCBvcmlnaW5hbHMgPSBbLi4ud3JhcHBlci5jaGlsZHJlbl07XG4gIGlmICghb3JpZ2luYWxzLmxlbmd0aCkgcmV0dXJuO1xuXG4gIGNvbnN0IGVtcHR5ID0gZ3JvdXAucXVlcnlTZWxlY3RvcihcIltkYXRhLWZpbHRlci1lbXB0eV1cIik7XG4gIGNvbnN0IHByb2dyZXNzID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoXCJbZGF0YS10ZXN0aW1vbmlhbC1wcm9ncmVzc11cIik7XG4gIGNvbnN0IHByZXZpb3VzID0gY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3IoXCJbZGF0YS1zbGlkZXItcHJldl1cIik7XG4gIGNvbnN0IG5leHQgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcihcIltkYXRhLXNsaWRlci1uZXh0XVwiKTtcbiAgY29uc3QgY291bnRlcnMgPSBbLi4uY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoJ1tkYXRhLWNvdW50LWRpc3BsYXk9XCJsYXVuY2hlc1wiXScpXTtcbiAgY29uc3Qgbm9ybWFsaXplID0gKHZhbHVlKSA9PiAodmFsdWUgfHwgXCJcIikudHJpbSgpLnRvTG93ZXJDYXNlKCk7XG5cbiAgZnVuY3Rpb24gdG9rZW5zRm9yKGl0ZW0pIHtcbiAgICBjb25zdCBjb2xsZWN0ZWQgPSBbLi4uaXRlbS5xdWVyeVNlbGVjdG9yQWxsKFwiW2RhdGEtZmlsdGVyLW5hbWUtY29sbGVjdF1cIildXG4gICAgICAubWFwKChub2RlKSA9PiBub3JtYWxpemUobm9kZS5nZXRBdHRyaWJ1dGUoXCJkYXRhLWZpbHRlci1uYW1lLWNvbGxlY3RcIikpKVxuICAgICAgLmZpbHRlcihCb29sZWFuKTtcbiAgICBjb25zdCB2YWx1ZXMgPSBjb2xsZWN0ZWQubGVuZ3RoXG4gICAgICA/IGNvbGxlY3RlZFxuICAgICAgOiBub3JtYWxpemUoaXRlbS5nZXRBdHRyaWJ1dGUoXCJkYXRhLWZpbHRlci1uYW1lXCIpKS5zcGxpdCgvXFxzKy8pO1xuICAgIHJldHVybiBuZXcgU2V0KHZhbHVlcy5mbGF0TWFwKCh2YWx1ZSkgPT4gdmFsdWUuc3BsaXQoL1xccysvKSkuZmlsdGVyKEJvb2xlYW4pKTtcbiAgfVxuXG4gIGNvbnN0IGFsbEl0ZW1zID0gb3JpZ2luYWxzO1xuICBjb25zdCB0b2tlbnMgPSBuZXcgTWFwKGFsbEl0ZW1zLm1hcCgoaXRlbSkgPT4gW2l0ZW0sIHRva2Vuc0ZvcihpdGVtKV0pKTtcbiAgY29uc3Qgb3JpZ2luYWxBdHRyaWJ1dGVzID0gbmV3IE1hcChhbGxJdGVtcy5tYXAoKGl0ZW0pID0+IFtpdGVtLCB7XG4gICAgc3R5bGU6IGl0ZW0uZ2V0QXR0cmlidXRlKFwic3R5bGVcIiksXG4gICAgc3RhdHVzOiBpdGVtLmdldEF0dHJpYnV0ZShcImRhdGEtZmlsdGVyLXN0YXR1c1wiKSxcbiAgICBhcmlhOiBpdGVtLmdldEF0dHJpYnV0ZShcImFyaWEtaGlkZGVuXCIpLFxuICAgIGFjdGl2ZTogaXRlbS5nZXRBdHRyaWJ1dGUoXCJkYXRhLWxhdW5jaC1hY3RpdmVcIiksXG4gIH1dKSk7XG4gIGNvbnN0IHJlYWR5QmVmb3JlID0gd3JhcHBlci5nZXRBdHRyaWJ1dGUoXCJkYXRhLWxhdW5jaC1hY3RpdmUtcmVhZHlcIik7XG4gIGNvbnN0IG9yaWdpbmFsQ3Vyc29yID0gd3JhcHBlci5zdHlsZS5jdXJzb3I7XG4gIGNvbnN0IGRyYWdFbGVtZW50cyA9IFsuLi53cmFwcGVyLnF1ZXJ5U2VsZWN0b3JBbGwoXCJhLCBpbWdcIildO1xuICBjb25zdCBvcmlnaW5hbERyYWdnYWJsZSA9IG5ldyBNYXAoZHJhZ0VsZW1lbnRzLm1hcCgoZWxlbWVudCkgPT4gW2VsZW1lbnQsIGVsZW1lbnQuZ2V0QXR0cmlidXRlKFwiZHJhZ2dhYmxlXCIpXSkpO1xuICBkcmFnRWxlbWVudHMuZm9yRWFjaCgoZWxlbWVudCkgPT4gZWxlbWVudC5zZXRBdHRyaWJ1dGUoXCJkcmFnZ2FibGVcIiwgXCJmYWxzZVwiKSk7XG4gIGNvbnN0IGNvbnRyb2xsZXIgPSBuZXcgQWJvcnRDb250cm9sbGVyKCk7XG4gIGNvbnN0IGxpc3RlbiA9ICh0YXJnZXQsIHR5cGUsIGNhbGxiYWNrLCBvcHRpb25zID0ge30pID0+IHtcbiAgICB0YXJnZXQ/LmFkZEV2ZW50TGlzdGVuZXIodHlwZSwgY2FsbGJhY2ssIHsgLi4ub3B0aW9ucywgc2lnbmFsOiBjb250cm9sbGVyLnNpZ25hbCB9KTtcbiAgfTtcblxuICBsZXQgc3RvcHBlZCA9IGZhbHNlO1xuICBsZXQgZGlzcG9zZWQgPSBmYWxzZTtcbiAgbGV0IGZyYW1lO1xuICBsZXQgY291bnQgPSBvcmlnaW5hbHMubGVuZ3RoO1xuICBsZXQgYWN0aXZlRmlsdGVyID0gbnVsbDtcbiAgbGV0IG1pbmltYXAgPSBudWxsO1xuICBsZXQgY3VycmVudEl0ZW1zID0gb3JpZ2luYWxzO1xuICBsZXQgZmlsdGVyaW5nID0gZmFsc2U7XG4gIGxldCBhY3RpdmVDYXJkID0gbnVsbDtcbiAgbGV0IHRleHRSZXZlYWxlZCA9ICFkZWZlclRleHQ7XG5cbiAgLy8gQ2FyZCB0ZXh0IGJlbG9uZ3MgdG8gdGhpcyBzbGlkZXIncyBzZWxlY3Rpb24gYW5kIGxpZmVjeWNsZS5cbiAgY29uc3QgbW90aW9uID0gd2luZG93Lm1hdGNoTWVkaWEoXCIocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogcmVkdWNlKVwiKTtcbiAgY29uc3QgdGV4dENvbnRleHQgPSBnc2FwLmNvbnRleHQoKCkgPT4geyB9LCBjb250YWluZXIpO1xuICBjb25zdCBjYXJkcyA9IG5ldyBNYXAob3JpZ2luYWxzLm1hcCgoaXRlbSkgPT4gW2l0ZW0sIHtcbiAgICBpdGVtLFxuICAgIHRleHQ6IFsuLi5pdGVtLnF1ZXJ5U2VsZWN0b3JBbGwoXCJbZGF0YS1sYXVuY2gtdGV4dF1cIildLmZpbHRlcigoZWxlbWVudCkgPT5cbiAgICAgICFlbGVtZW50LnBhcmVudEVsZW1lbnQ/LmNsb3Nlc3QoXCJbZGF0YS1sYXVuY2gtdGV4dF1cIilcbiAgICApLFxuICAgIGVudHJpZXM6IG51bGwsXG4gICAgYW5pbWF0aW9uOiBudWxsLFxuICB9XSkpO1xuXG4gIGZ1bmN0aW9uIHByZXBhcmVDYXJkVGV4dChjYXJkKSB7XG4gICAgaWYgKGNhcmQuZW50cmllcyB8fCBtb3Rpb24ubWF0Y2hlcyB8fCAhY2FyZC50ZXh0Lmxlbmd0aCkgcmV0dXJuO1xuICAgIGNhcmQuZW50cmllcyA9IGNhcmQudGV4dC5mbGF0TWFwKChlbGVtZW50KSA9PiB7XG4gICAgICBjb25zdCByZXN1bHQgPSBjcmVhdGVTcGxpdFRleHQoZWxlbWVudCwgeyB0eXBlOiBcIndvcmRzLGNoYXJzXCIgfSk7XG4gICAgICByZXR1cm4gcmVzdWx0ID8gW3sgc3BsaXQ6IHJlc3VsdC5pbnN0YW5jZSB9XSA6IFtdO1xuICAgIH0pO1xuICAgIGNhcmQuZW50cmllcy5mb3JFYWNoKCh7IHNwbGl0IH0pID0+IGhpZGVXb3JkQ2hhcnMoc3BsaXQsIENBUkRfVEVYVF9PRkZTRVRTKSk7XG4gICAgY2FyZC5hbmltYXRpb24gPSBnc2FwLnRpbWVsaW5lKHsgcGF1c2VkOiB0cnVlIH0pO1xuICAgIGNhcmQuZW50cmllcy5mb3JFYWNoKCh7IHNwbGl0IH0sIGluZGV4KSA9PiB7XG4gICAgICBjYXJkLmFuaW1hdGlvbi5hZGQoYW5pbWF0ZVdvcmRDaGFycyhzcGxpdCksIGluZGV4ICogMC4wOCk7XG4gICAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBoaWRlQ2FyZFRleHQoY2FyZCkge1xuICAgIGlmICghY2FyZCkgcmV0dXJuO1xuICAgIGNhcmQuYW5pbWF0aW9uPy5wYXVzZSgwLCB0cnVlKTtcbiAgICBjYXJkLmVudHJpZXM/LmZvckVhY2goKHsgc3BsaXQgfSkgPT4gaGlkZVdvcmRDaGFycyhzcGxpdCwgQ0FSRF9URVhUX09GRlNFVFMpKTtcbiAgICBpZiAoY2FyZC50ZXh0Lmxlbmd0aCkgZ3NhcC5zZXQoY2FyZC50ZXh0LCB7IG9wYWNpdHk6IDAgfSk7XG4gIH1cblxuICBmdW5jdGlvbiBzaG93Q2FyZFRleHQoY2FyZCkge1xuICAgIGlmICghY2FyZCkgcmV0dXJuO1xuICAgIHByZXBhcmVDYXJkVGV4dChjYXJkKTtcbiAgICBpZiAoY2FyZC50ZXh0Lmxlbmd0aCkgZ3NhcC5zZXQoY2FyZC50ZXh0LCB7IG9wYWNpdHk6IDEgfSk7XG4gICAgaWYgKG1vdGlvbi5tYXRjaGVzKSB7XG4gICAgICBjYXJkLmFuaW1hdGlvbj8udG90YWxQcm9ncmVzcygxKS5wYXVzZSgpO1xuICAgICAgY2FyZC5lbnRyaWVzPy5mb3JFYWNoKCh7IHNwbGl0IH0pID0+IHtcbiAgICAgICAgZ3NhcC5zZXQoc3BsaXQud29yZHMsIHsgeDogMCwgb3BhY2l0eTogMSB9KTtcbiAgICAgICAgZ3NhcC5zZXQoc3BsaXQuY2hhcnMsIHsgeDogMCB9KTtcbiAgICAgIH0pO1xuICAgICAgcmV0dXJuO1xuICAgIH1cbiAgICBjYXJkLmVudHJpZXM/LmZvckVhY2goKHsgc3BsaXQgfSkgPT4gaGlkZVdvcmRDaGFycyhzcGxpdCwgQ0FSRF9URVhUX09GRlNFVFMpKTtcbiAgICBjYXJkLmFuaW1hdGlvbj8uaW52YWxpZGF0ZSgpLnJlc3RhcnQoKTtcbiAgfVxuXG4gIC8vIENhcHR1cmUgZXZlcnkgY2FyZCBiZWZvcmUgZmlsdGVyaW5nIGRldGFjaGVzIGFueSBvZiB0aGUgb3JpZ2luYWwgbm9kZXMuXG4gIHRleHRDb250ZXh0LmFkZCgoKSA9PiB7XG4gICAgY2FyZHMuZm9yRWFjaCgoY2FyZCkgPT4ge1xuICAgICAgcHJlcGFyZUNhcmRUZXh0KGNhcmQpO1xuICAgICAgaGlkZUNhcmRUZXh0KGNhcmQpO1xuICAgICAgY2FyZC5pdGVtLnNldEF0dHJpYnV0ZShcImRhdGEtbGF1bmNoLWFjdGl2ZVwiLCBcImZhbHNlXCIpO1xuICAgIH0pO1xuICAgIHdyYXBwZXIuc2V0QXR0cmlidXRlKFwiZGF0YS1sYXVuY2gtYWN0aXZlLXJlYWR5XCIsIFwiXCIpO1xuICB9KTtcblxuICBmdW5jdGlvbiBzZWxlY3RBY3RpdmUoaW5kZXgpIHtcbiAgICBpZiAoc3RvcHBlZCB8fCBmaWx0ZXJpbmcpIHJldHVybjtcbiAgICBjb25zdCBzZWxlY3RlZCA9IGNvdW50ID8gTWF0aC5tYXgoMCwgTWF0aC5taW4oY291bnQgLSAxLCBpbmRleCkpIDogLTE7XG4gICAgbWluaW1hcD8uc2VsZWN0KHNlbGVjdGVkKTtcbiAgICBjb25zdCBuZXh0Q2FyZCA9IGNhcmRzLmdldChjdXJyZW50SXRlbXNbc2VsZWN0ZWRdKSB8fCBudWxsO1xuICAgIGlmIChuZXh0Q2FyZCA9PT0gYWN0aXZlQ2FyZCkgcmV0dXJuO1xuICAgIHRleHRDb250ZXh0LmFkZCgoKSA9PiB7XG4gICAgICBpZiAoYWN0aXZlQ2FyZCkgYWN0aXZlQ2FyZC5pdGVtLnNldEF0dHJpYnV0ZShcImRhdGEtbGF1bmNoLWFjdGl2ZVwiLCBcImZhbHNlXCIpO1xuICAgICAgaGlkZUNhcmRUZXh0KGFjdGl2ZUNhcmQpO1xuICAgICAgYWN0aXZlQ2FyZCA9IG5leHRDYXJkO1xuICAgICAgaWYgKGFjdGl2ZUNhcmQpIGFjdGl2ZUNhcmQuaXRlbS5zZXRBdHRyaWJ1dGUoXCJkYXRhLWxhdW5jaC1hY3RpdmVcIiwgXCJ0cnVlXCIpO1xuICAgICAgaWYgKHRleHRSZXZlYWxlZCkgc2hvd0NhcmRUZXh0KGFjdGl2ZUNhcmQpO1xuICAgIH0pO1xuICB9XG5cbiAgLy8gT3B0aW9uYWwgZmlyc3QgcmV2ZWFsIGN1ZSBmb3IgcGFnZXMgdGhhdCBzZXF1ZW5jZSB0ZXh0IGluIGVudGVyKCkuXG4gIGZ1bmN0aW9uIHJldmVhbEFjdGl2ZVRleHQoKSB7XG4gICAgaWYgKHN0b3BwZWQgfHwgdGV4dFJldmVhbGVkKSByZXR1cm47XG4gICAgdGV4dFJldmVhbGVkID0gdHJ1ZTtcbiAgICB0ZXh0Q29udGV4dC5hZGQoKCkgPT4gc2hvd0NhcmRUZXh0KGFjdGl2ZUNhcmQpKTtcbiAgfVxuICBpZiAobW90aW9uLmFkZEV2ZW50TGlzdGVuZXIpIGxpc3Rlbihtb3Rpb24sIFwiY2hhbmdlXCIsICgpID0+IHtcbiAgICBpZiAoIXN0b3BwZWQgJiYgbW90aW9uLm1hdGNoZXMgJiYgdGV4dFJldmVhbGVkKSB7XG4gICAgICB0ZXh0Q29udGV4dC5hZGQoKCkgPT4gc2hvd0NhcmRUZXh0KGFjdGl2ZUNhcmQpKTtcbiAgICB9XG4gIH0pO1xuXG4gIGZ1bmN0aW9uIHBhaW50UHJvZ3Jlc3MoY29yZSkge1xuICAgIGlmICghcHJvZ3Jlc3MgfHwgc3RvcHBlZCkgcmV0dXJuO1xuICAgIGNvbnN0IHZhbHVlID0gY291bnQgPT09IDAgPyAwIDogY291bnQgPT09IDEgPyAxIDogY29yZS5wcm9ncmVzcztcbiAgICBwcm9ncmVzcy5zdHlsZS50cmFuc2Zvcm0gPSBgc2NhbGVYKCR7TnVtYmVyLmlzRmluaXRlKHZhbHVlKSA/IHZhbHVlIDogMH0pYDtcbiAgfVxuXG4gIGNvbnN0IHNsaWRlciA9IG5ldyBTbW9vb3RoeSh3cmFwcGVyLCB7XG4gICAgaW5maW5pdGU6IGNvdW50ID49IDYsXG4gICAgc25hcDogdHJ1ZSxcbiAgICBkcmFnU2Vuc2l0aXZpdHk6IDAuMDA1LFxuICAgIGxlcnBGYWN0b3I6IDAuMjMsXG4gICAgc2Nyb2xsSW5wdXQ6IGZhbHNlLFxuICAgIG9uVXBkYXRlOiBwYWludFByb2dyZXNzLFxuICAgIG9uU2xpZGVDaGFuZ2U6IHNlbGVjdEFjdGl2ZSxcbiAgfSk7XG4gIC8vIFRoaXMgY2FwdHVyZWQgYnVpbGQgY3JlYXRlcyBWaXJ0dWFsU2Nyb2xsIGV2ZW4gd2hlbiBzY3JvbGxJbnB1dCBpcyBmYWxzZS5cbiAgLy8gUmVtb3ZlIHRoYXQgd2hlZWwvdG91Y2ggaW5wdXQgc291cmNlOyBTbW9vb3RoeSdzIG93biBkcmFnIGhhbmRsZXJzIHJlbWFpbi5cbiAgLy8gT3VyIHNpbmdsZSBkb2N1bWVudCBsaXN0ZW5lciBiZWxvdyBvd25zIHdoZWVsIGlucHV0LCBhdm9pZGluZyBkb3VibGUgbW92ZXMuXG4gIHNsaWRlci52aXJ0dWFsU2Nyb2xsPy5kZXN0cm95KCk7XG5cbiAgLy8gU21vb290aHkncyBSZXNpemVPYnNlcnZlciBjYW4gZmlyZSBhZnRlciBzdXNwZW5zaW9uIG9yIGRlc3RydWN0aW9uLlxuICAvLyBwYXVzZWQgb25seSBkaXNhYmxlcyBpbnB1dDsgcmVzaXplKCkgd291bGQgc3RpbGwgbWVhc3VyZSBhbmQgcmVwYWludC5cbiAgLy8gUHJlc2VydmUgdGhlIG91dGdvaW5nIHNsaWRlIHBvc2l0aW9ucyB1bnRpbCBCYXJiYSByZW1vdmVzIHRoZWlyIGNvbnRhaW5lci5cbiAgY29uc3QgcmVzaXplU2xpZGVyID0gc2xpZGVyLnJlc2l6ZS5iaW5kKHNsaWRlcik7XG4gIHNsaWRlci5yZXNpemUgPSAoKSA9PiB7XG4gICAgaWYgKHN0b3BwZWQgfHwgZGlzcG9zZWQpIHJldHVybjtcbiAgICByZXNpemVTbGlkZXIoKTtcbiAgfTtcblxuICBtaW5pbWFwID0gaW5pdExhdW5jaGVzTWluaW1hcChncm91cCwge1xuICAgIG5hdmlnYXRlKGluZGV4KSB7XG4gICAgICBpZiAoc3RvcHBlZCB8fCAhTnVtYmVyLmlzSW50ZWdlcihpbmRleCkgfHwgaW5kZXggPCAwIHx8IGluZGV4ID49IGNvdW50KSByZXR1cm47XG4gICAgICBpZiAoZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50LmNsYXNzTGlzdC5jb250YWlucyhcImlzLXRyYW5zaXRpb25pbmdcIikpIHJldHVybjtcbiAgICAgIHNsaWRlci5nb1RvSW5kZXgoaW5kZXgpO1xuICAgICAgLy8gVGhpcyBsYXVuY2hlcyBzbGlkZXIgdXNlcyBlcXVhbC13aWR0aCBzbGlkZXMuIENob29zZSB0aGUgY2xvc2VzdCBsb29wXG4gICAgICAvLyBvY2N1cnJlbmNlIGluc3RlYWQgb2YgdHJhdmVsbGluZyBhbGwgdGhlIHdheSBiYWNrIHRvIHRoZSBmaXJzdCBjeWNsZS5cbiAgICAgIGlmIChzbGlkZXIuY29uZmlnLmluZmluaXRlKSB7XG4gICAgICAgIHNsaWRlci50YXJnZXQgKz0gTWF0aC5yb3VuZCgoc2xpZGVyLmN1cnJlbnQgLSBzbGlkZXIudGFyZ2V0KSAvIGNvdW50KSAqIGNvdW50O1xuICAgICAgfVxuICAgICAgaWYgKHdpbmRvdy5tYXRjaE1lZGlhKFwiKHByZWZlcnMtcmVkdWNlZC1tb3Rpb246IHJlZHVjZSlcIikubWF0Y2hlcyB8fCBjb3VudCA9PT0gMSkge1xuICAgICAgICBzbGlkZXIuY3VycmVudCA9IHNsaWRlci50YXJnZXQ7XG4gICAgICAgIHNsaWRlci5zcGVlZCA9IDA7XG4gICAgICAgIHNsaWRlci51cGRhdGUoKTtcbiAgICAgICAgc2VsZWN0QWN0aXZlKGluZGV4KTtcbiAgICAgIH1cbiAgICB9LFxuICB9KTtcblxuICBmdW5jdGlvbiBzZXRDb250cm9sRW5hYmxlZChjb250cm9sLCBlbmFibGVkKSB7XG4gICAgaWYgKCFjb250cm9sKSByZXR1cm47XG4gICAgY29udHJvbC5zZXRBdHRyaWJ1dGUoXCJhcmlhLWRpc2FibGVkXCIsIFN0cmluZyghZW5hYmxlZCkpO1xuICAgIGlmIChcImRpc2FibGVkXCIgaW4gY29udHJvbCkgY29udHJvbC5kaXNhYmxlZCA9ICFlbmFibGVkO1xuICB9XG5cbiAgZnVuY3Rpb24gYXBwbHlGaWx0ZXIodmFsdWUpIHtcbiAgICBpZiAoc3RvcHBlZCkgcmV0dXJuO1xuICAgIGNvbnN0IHRhcmdldCA9IG5vcm1hbGl6ZSh2YWx1ZSkgfHwgXCJhbGxcIjtcbiAgICBpZiAodGFyZ2V0ID09PSBhY3RpdmVGaWx0ZXIpIHJldHVybjtcbiAgICBhY3RpdmVGaWx0ZXIgPSB0YXJnZXQ7XG4gICAgY29uc3QgbWF0Y2hlcyA9IChpdGVtKSA9PiB0YXJnZXQgPT09IFwiYWxsXCIgfHwgdG9rZW5zLmdldChpdGVtKS5oYXModGFyZ2V0KTtcbiAgICBjb25zdCB2aXNpYmxlID0gb3JpZ2luYWxzLmZpbHRlcihtYXRjaGVzKTtcbiAgICBjb3VudCA9IHZpc2libGUubGVuZ3RoO1xuXG4gICAgZmlsdGVyaW5nID0gdHJ1ZTtcbiAgICBzbGlkZXIucGF1c2VkID0gdHJ1ZTtcbiAgICBzbGlkZXIua2lsbCgpOyAvLyBSZXNldCBtb21lbnR1bSBhbmQgY2xlYXIgb2xkIHNsaWRlIHRyYW5zZm9ybXMuXG4gICAgc2xpZGVyLmlzRHJhZ2dpbmcgPSBmYWxzZTtcblxuICAgIGZvciAoY29uc3QgaXRlbSBvZiBhbGxJdGVtcykge1xuICAgICAgY29uc3QgaW5jbHVkZWQgPSBtYXRjaGVzKGl0ZW0pO1xuICAgICAgaXRlbS5zZXRBdHRyaWJ1dGUoXCJkYXRhLWZpbHRlci1zdGF0dXNcIiwgaW5jbHVkZWQgPyBcImFjdGl2ZVwiIDogXCJub3QtYWN0aXZlXCIpO1xuICAgICAgaXRlbS5zZXRBdHRyaWJ1dGUoXCJhcmlhLWhpZGRlblwiLCBTdHJpbmcoIWluY2x1ZGVkKSk7XG4gICAgICBpZiAoIWluY2x1ZGVkKSBpdGVtLnF1ZXJ5U2VsZWN0b3JBbGwoXCJ2aWRlb1wiKS5mb3JFYWNoKCh2aWRlbykgPT4gdmlkZW8ucGF1c2UoKSk7XG4gICAgfVxuXG4gICAgLy8gTW92ZSBvcmlnaW5hbCBub2RlcywgcmV0YWluaW5nIHRoZWlyIHBsYXllciBpbnN0YW5jZXMgYW5kIGV2ZW50IGhhbmRsZXJzLlxuICAgIHdyYXBwZXIucmVwbGFjZUNoaWxkcmVuKC4uLnZpc2libGUpO1xuICAgIG1pbmltYXA/LnJlbmRlcih2aXNpYmxlKTtcblxuICAgIC8vIHJlc2l6ZSgpIGFsb25lIHdvdWxkIGtlZXAgdGhlIG9sZCBpdGVtcyBhcnJheS4gUmVwbGFjZSBpdCBmaXJzdC5cbiAgICBjdXJyZW50SXRlbXMgPSB2aXNpYmxlO1xuICAgIHNsaWRlci5pdGVtcyA9IHZpc2libGU7XG4gICAgc2xpZGVyLmNvbmZpZy5pbmZpbml0ZSA9IGNvdW50ID49IDY7XG4gICAgc2xpZGVyLnJlc2l6ZSgpO1xuICAgIGZpbHRlcmluZyA9IGZhbHNlO1xuICAgIHNlbGVjdEFjdGl2ZShjb3VudCA/IDAgOiAtMSk7XG4gICAgaWYgKGNvdW50ID4gMSkge1xuICAgICAgc2xpZGVyLmluaXQoKTtcbiAgICAgIHNsaWRlci5wYXVzZWQgPSBmYWxzZTtcbiAgICB9XG4gICAgd3JhcHBlci5zdHlsZS5jdXJzb3IgPSBcImRlZmF1bHRcIjtcblxuICAgIGJ1dHRvbnMuZm9yRWFjaCgoYnV0dG9uKSA9PiB7XG4gICAgICBjb25zdCBzZWxlY3RlZCA9IChub3JtYWxpemUoYnV0dG9uLmdldEF0dHJpYnV0ZShcImRhdGEtZmlsdGVyLXRhcmdldFwiKSkgfHwgXCJhbGxcIikgPT09IHRhcmdldDtcbiAgICAgIGJ1dHRvbi5zZXRBdHRyaWJ1dGUoXCJkYXRhLWZpbHRlci1zdGF0dXNcIiwgc2VsZWN0ZWQgPyBcImFjdGl2ZVwiIDogXCJub3QtYWN0aXZlXCIpO1xuICAgICAgYnV0dG9uLnNldEF0dHJpYnV0ZShcImFyaWEtcHJlc3NlZFwiLCBTdHJpbmcoc2VsZWN0ZWQpKTtcbiAgICB9KTtcbiAgICBzZXRDb250cm9sRW5hYmxlZChwcmV2aW91cywgY291bnQgPiAxKTtcbiAgICBzZXRDb250cm9sRW5hYmxlZChuZXh0LCBjb3VudCA+IDEpO1xuICAgIGNvdW50ZXJzLmZvckVhY2goKGNvdW50ZXIpID0+IHsgY291bnRlci50ZXh0Q29udGVudCA9IFN0cmluZyhjb3VudCkucGFkU3RhcnQoMiwgXCIwXCIpOyB9KTtcbiAgICBpZiAoZW1wdHkpIGVtcHR5LmhpZGRlbiA9IGNvdW50ICE9PSAwO1xuICAgIHBhaW50UHJvZ3Jlc3Moc2xpZGVyKTtcbiAgfVxuXG4gIGxpc3Rlbihncm91cCwgXCJjbGlja1wiLCAoZXZlbnQpID0+IHtcbiAgICBjb25zdCBidXR0b24gPSBldmVudC50YXJnZXQuY2xvc2VzdChcIltkYXRhLWZpbHRlci10YXJnZXRdXCIpO1xuICAgIGlmICghYnV0dG9uIHx8ICFidXR0b25zLmluY2x1ZGVzKGJ1dHRvbikpIHJldHVybjtcbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIGFwcGx5RmlsdGVyKGJ1dHRvbi5nZXRBdHRyaWJ1dGUoXCJkYXRhLWZpbHRlci10YXJnZXRcIikpO1xuICB9KTtcbiAgbGlzdGVuKHByZXZpb3VzLCBcImNsaWNrXCIsIChldmVudCkgPT4ge1xuICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgaWYgKGNvdW50ID4gMSkgc2xpZGVyLmdvVG9QcmV2KCk7XG4gIH0pO1xuICBsaXN0ZW4obmV4dCwgXCJjbGlja1wiLCAoZXZlbnQpID0+IHtcbiAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgIGlmIChjb3VudCA+IDEpIHNsaWRlci5nb1RvTmV4dCgpO1xuICB9KTtcbiAgLy8gV2hlZWwgaW5wdXQgYW55d2hlcmUgaW4gdGhlIGxhdW5jaGVzIGRvY3VtZW50LCBpbmNsdWRpbmcgb3V0c2lkZSB0aGUgbGlzdC5cbiAgLy8gU3RvcHMgYXV0b21hdGljYWxseSB3aGVuIHRoZSBvdXRnb2luZyBwYWdlIGlzIHN1c3BlbmRlZCBieSBCYXJiYS5cbiAgY29uc3Qgd2hlZWxTZW5zaXRpdml0eSA9IDAuMDA1O1xuICBsaXN0ZW4oZG9jdW1lbnQsIFwid2hlZWxcIiwgKGV2ZW50KSA9PiB7XG4gICAgaWYgKHN0b3BwZWQgfHwgIXdyYXBwZXIuaXNDb25uZWN0ZWQgfHwgY291bnQgPCAyIHx8IHNsaWRlci5pc0RyYWdnaW5nKSByZXR1cm47XG4gICAgaWYgKGV2ZW50LmRlZmF1bHRQcmV2ZW50ZWQgfHwgZXZlbnQuY3RybEtleSB8fCBldmVudC5tZXRhS2V5KSByZXR1cm47XG4gICAgaWYgKGRvY3VtZW50LmRvY3VtZW50RWxlbWVudC5jbGFzc0xpc3QuY29udGFpbnMoXCJpcy10cmFuc2l0aW9uaW5nXCIpKSByZXR1cm47XG4gICAgaWYgKFtcImlzLWFjdGl2ZVwiLCBcImlzLW9wZW5cIl0uaW5jbHVkZXMoZG9jdW1lbnQuYm9keS5kYXRhc2V0Lm5hdmlnYXRpb25TdGF0dXMpKSByZXR1cm47XG4gICAgaWYgKGRvY3VtZW50LmJvZHkuZGF0YXNldC5zb2NpYWxTdGF0dXMgPT09IFwiaXMtb3BlblwiKSByZXR1cm47XG4gICAgaWYgKGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoJ1tkYXRhLWJ1bm55LWxpZ2h0Ym94LXN0YXR1cz1cImFjdGl2ZVwiXSwgZGlhbG9nW29wZW5dLCBbYXJpYS1tb2RhbD1cInRydWVcIl1bYXJpYS1oaWRkZW49XCJmYWxzZVwiXScpKSByZXR1cm47XG4gICAgY29uc3QgdGFyZ2V0ID0gZXZlbnQudGFyZ2V0IGluc3RhbmNlb2YgRWxlbWVudCA/IGV2ZW50LnRhcmdldCA6IG51bGw7XG4gICAgaWYgKHRhcmdldD8uY2xvc2VzdCgnW2RhdGEtc2xpZGVyLXdoZWVsLWlnbm9yZV0sIGlucHV0LCB0ZXh0YXJlYSwgc2VsZWN0LCBbY29udGVudGVkaXRhYmxlXTpub3QoW2NvbnRlbnRlZGl0YWJsZT1cImZhbHNlXCJdKSwgW2RhdGEtbGVuaXMtcHJldmVudF0sIFtkYXRhLWxlbmlzLXByZXZlbnQtd2hlZWxdJykpIHJldHVybjtcblxuICAgIGxldCBkZWx0YSA9IE1hdGguYWJzKGV2ZW50LmRlbHRhWCkgPiBNYXRoLmFicyhldmVudC5kZWx0YVkpID8gZXZlbnQuZGVsdGFYIDogZXZlbnQuZGVsdGFZO1xuICAgIGlmIChldmVudC5kZWx0YU1vZGUgPT09IDEpIGRlbHRhICo9IDE2OyAvLyBMaW5lLWJhc2VkIG1vdXNlIHdoZWVsLlxuICAgIGVsc2UgaWYgKGV2ZW50LmRlbHRhTW9kZSA9PT0gMikgZGVsdGEgKj0gd2luZG93LmlubmVySGVpZ2h0O1xuICAgIGlmICghTnVtYmVyLmlzRmluaXRlKGRlbHRhKSB8fCBkZWx0YSA9PT0gMCkgcmV0dXJuO1xuICAgIGxldCBuZXh0VGFyZ2V0ID0gc2xpZGVyLnRhcmdldCAtIGRlbHRhICogd2hlZWxTZW5zaXRpdml0eTtcbiAgICBpZiAoIXNsaWRlci5jb25maWcuaW5maW5pdGUpIHtcbiAgICAgIG5leHRUYXJnZXQgPSBNYXRoLm1heChNYXRoLm1pbigwLCBzbGlkZXIubWF4U2Nyb2xsKSwgTWF0aC5taW4oMCwgbmV4dFRhcmdldCkpO1xuICAgIH1cbiAgICBpZiAobmV4dFRhcmdldCA9PT0gc2xpZGVyLnRhcmdldCkgcmV0dXJuOyAvLyBBbGxvdyBwYWdlIHNjcm9sbGluZyBhdCBhbiBlbmQuXG4gICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICBldmVudC5zdG9wUHJvcGFnYXRpb24oKTsgLy8gRG9uJ3QgbGV0IExlbmlzIHNjcm9sbCB0aGUgcGFnZSBhdCB0aGUgc2FtZSB0aW1lLlxuICAgIHNsaWRlci50YXJnZXQgPSBuZXh0VGFyZ2V0O1xuICB9LCB7IHBhc3NpdmU6IGZhbHNlIH0pO1xuXG4gIC8vIENhbmNlbCBIVE1MIGRyYWctYW5kLWRyb3Agd2l0aG91dCBjYW5jZWxsaW5nIG5vcm1hbCBsaW5rIGFjdGl2YXRpb24uXG4gIGxpc3Rlbih3cmFwcGVyLCBcImRyYWdzdGFydFwiLCAoZXZlbnQpID0+IGV2ZW50LnByZXZlbnREZWZhdWx0KCksIHsgY2FwdHVyZTogdHJ1ZSB9KTtcbiAgbGlzdGVuKHdyYXBwZXIsIFwic2VsZWN0c3RhcnRcIiwgKGV2ZW50KSA9PiB7XG4gICAgY29uc3QgdGFyZ2V0ID0gZXZlbnQudGFyZ2V0IGluc3RhbmNlb2YgRWxlbWVudCA/IGV2ZW50LnRhcmdldCA6IG51bGw7XG4gICAgaWYgKCF0YXJnZXQ/LmNsb3Nlc3QoJ2lucHV0LCB0ZXh0YXJlYSwgc2VsZWN0LCBbY29udGVudGVkaXRhYmxlXTpub3QoW2NvbnRlbnRlZGl0YWJsZT1cImZhbHNlXCJdKScpKSBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICB9KTtcblxuICAvLyBQcmVzZXJ2ZSBub3JtYWwgbGlua3MsIGtleWJvYXJkIGFjdGl2YXRpb24sIG1vZGlmaWVyLWNsaWNrcyBhbmQgdG91Y2ggdGFwcy5cbiAgLy8gU3VwcHJlc3Mgb25seSBhIGxpbmsgY2xpY2sgdGhhdCBmb2xsb3dzIGFuIGFjdHVhbCBkcmFnLlxuICBsZXQgcG9pbnRlciA9IG51bGw7XG4gIGxldCBkcmFnZ2VkID0gZmFsc2U7XG4gIGxpc3Rlbih3cmFwcGVyLCBcInBvaW50ZXJkb3duXCIsIChldmVudCkgPT4ge1xuICAgIGlmIChldmVudC5pc1ByaW1hcnkgPT09IGZhbHNlIHx8IChldmVudC5idXR0b24gIT09IHVuZGVmaW5lZCAmJiBldmVudC5idXR0b24gIT09IDApKSByZXR1cm47XG4gICAgcG9pbnRlciA9IG51bGw7XG4gICAgZHJhZ2dlZCA9IGZhbHNlO1xuICAgIGlmIChjb3VudCA8IDIpIHJldHVybjtcbiAgICBwb2ludGVyID0geyBpZDogZXZlbnQucG9pbnRlcklkLCB4OiBldmVudC5jbGllbnRYLCB5OiBldmVudC5jbGllbnRZIH07XG4gIH0pO1xuICBsaXN0ZW4od2luZG93LCBcInBvaW50ZXJtb3ZlXCIsIChldmVudCkgPT4ge1xuICAgIGlmICghcG9pbnRlciB8fCBldmVudC5wb2ludGVySWQgIT09IHBvaW50ZXIuaWQpIHJldHVybjtcbiAgICBpZiAoTWF0aC5oeXBvdChldmVudC5jbGllbnRYIC0gcG9pbnRlci54LCBldmVudC5jbGllbnRZIC0gcG9pbnRlci55KSA+IDUpIGRyYWdnZWQgPSB0cnVlO1xuICB9KTtcbiAgbGlzdGVuKHdpbmRvdywgXCJwb2ludGVydXBcIiwgKGV2ZW50KSA9PiB7XG4gICAgaWYgKHBvaW50ZXI/LmlkID09PSBldmVudC5wb2ludGVySWQpIHBvaW50ZXIgPSBudWxsO1xuICB9KTtcbiAgbGlzdGVuKHdpbmRvdywgXCJwb2ludGVyY2FuY2VsXCIsIChldmVudCkgPT4ge1xuICAgIGlmIChwb2ludGVyPy5pZCA9PT0gZXZlbnQucG9pbnRlcklkKSB7IHBvaW50ZXIgPSBudWxsOyBkcmFnZ2VkID0gdHJ1ZTsgfVxuICB9KTtcbiAgbGlzdGVuKHdpbmRvdywgXCJibHVyXCIsICgpID0+IHtcbiAgICBwb2ludGVyID0gbnVsbDtcbiAgICBkcmFnZ2VkID0gZmFsc2U7XG4gICAgc2xpZGVyLmlzRHJhZ2dpbmcgPSBmYWxzZTtcbiAgICBzbGlkZXIuaXNUb3VjaGluZyA9IGZhbHNlO1xuICB9KTtcbiAgbGlzdGVuKHdyYXBwZXIsIFwiY2xpY2tcIiwgKGV2ZW50KSA9PiB7XG4gICAgaWYgKGRyYWdnZWQgJiYgZXZlbnQuZGV0YWlsICE9PSAwICYmIGV2ZW50LnRhcmdldC5jbG9zZXN0KFwiYVwiKSkge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGV2ZW50LnN0b3BJbW1lZGlhdGVQcm9wYWdhdGlvbigpO1xuICAgIH1cbiAgfSwgeyBjYXB0dXJlOiB0cnVlIH0pO1xuXG4gIGNvbnN0IGluaXRpYWwgPSBidXR0b25zLmZpbmQoKGJ1dHRvbikgPT4gYnV0dG9uLmdldEF0dHJpYnV0ZShcImRhdGEtZmlsdGVyLXN0YXR1c1wiKSA9PT0gXCJhY3RpdmVcIik7XG4gIGFwcGx5RmlsdGVyKGluaXRpYWw/LmdldEF0dHJpYnV0ZShcImRhdGEtZmlsdGVyLXRhcmdldFwiKSB8fCBcImFsbFwiKTtcblxuICBmdW5jdGlvbiB0aWNrKCkge1xuICAgIGlmIChzdG9wcGVkKSByZXR1cm47XG4gICAgaWYgKGNvdW50ID4gMSkgc2xpZGVyLnVwZGF0ZSgpO1xuICAgIGZyYW1lID0gcmVxdWVzdEFuaW1hdGlvbkZyYW1lKHRpY2spO1xuICB9XG4gIHRpY2soKTtcblxuICBmdW5jdGlvbiBzdG9wKCkge1xuICAgIGlmIChzdG9wcGVkKSByZXR1cm47XG4gICAgc3RvcHBlZCA9IHRydWU7XG4gICAgY2FuY2VsQW5pbWF0aW9uRnJhbWUoZnJhbWUpO1xuICAgIGNsZWFyVGltZW91dChzbGlkZXIucmVzaXplVGltZW91dCk7XG4gICAgY29udHJvbGxlci5hYm9ydCgpO1xuICAgIHNsaWRlci5wYXVzZWQgPSB0cnVlO1xuICAgIG1pbmltYXA/LnN1c3BlbmQoKTtcbiAgICAvLyBGcmVlemUgdGV4dCBhcy1pcyB3aGlsZSB0aGUgb3V0Z29pbmcgcGFnZSBpcyBzdGlsbCB2aXNpYmxlLlxuICAgIGNhcmRzLmZvckVhY2goKGNhcmQpID0+IGNhcmQuYW5pbWF0aW9uPy5wYXVzZSgpKTtcbiAgfVxuICBvblBhZ2VTdXNwZW5kKHN0b3ApO1xuXG4gIGZ1bmN0aW9uIGRpc3Bvc2UoKSB7XG4gICAgaWYgKGRpc3Bvc2VkKSByZXR1cm47XG4gICAgZGlzcG9zZWQgPSB0cnVlO1xuICAgIHN0b3AoKTtcbiAgICB3aW5kb3cucGFnZVN1c3BlbmRGdW5jdGlvbnM/LmRlbGV0ZShzdG9wKTtcbiAgICBzbGlkZXIuZGVzdHJveSgpO1xuICAgIG1pbmltYXA/LmRlc3Ryb3koKTtcbiAgICB0ZXh0Q29udGV4dC5yZXZlcnQoKTtcbiAgICAvLyBWaXJ0dWFsU2Nyb2xsIHdhcyBhbHJlYWR5IGRlc3Ryb3llZCB3aGVuIGRvY3VtZW50IHdoZWVsIGlucHV0IHRvb2sgb3Zlci5cbiAgICB3cmFwcGVyLnJlcGxhY2VDaGlsZHJlbiguLi5vcmlnaW5hbHMpO1xuICAgIGFsbEl0ZW1zLmZvckVhY2goKGl0ZW0pID0+IHtcbiAgICAgIGNvbnN0IHNhdmVkID0gb3JpZ2luYWxBdHRyaWJ1dGVzLmdldChpdGVtKTtcbiAgICAgIGZvciAoY29uc3QgW2F0dHJpYnV0ZSwgdmFsdWVdIG9mIFtbXCJzdHlsZVwiLCBzYXZlZC5zdHlsZV0sIFtcImRhdGEtZmlsdGVyLXN0YXR1c1wiLCBzYXZlZC5zdGF0dXNdLCBbXCJhcmlhLWhpZGRlblwiLCBzYXZlZC5hcmlhXSwgW1wiZGF0YS1sYXVuY2gtYWN0aXZlXCIsIHNhdmVkLmFjdGl2ZV1dKSB7XG4gICAgICAgIGlmICh2YWx1ZSA9PT0gbnVsbCkgaXRlbS5yZW1vdmVBdHRyaWJ1dGUoYXR0cmlidXRlKTtcbiAgICAgICAgZWxzZSBpdGVtLnNldEF0dHJpYnV0ZShhdHRyaWJ1dGUsIHZhbHVlKTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICBpZiAocmVhZHlCZWZvcmUgPT09IG51bGwpIHdyYXBwZXIucmVtb3ZlQXR0cmlidXRlKFwiZGF0YS1sYXVuY2gtYWN0aXZlLXJlYWR5XCIpO1xuICAgIGVsc2Ugd3JhcHBlci5zZXRBdHRyaWJ1dGUoXCJkYXRhLWxhdW5jaC1hY3RpdmUtcmVhZHlcIiwgcmVhZHlCZWZvcmUpO1xuICAgIHdyYXBwZXIuc3R5bGUuY3Vyc29yID0gb3JpZ2luYWxDdXJzb3I7XG4gICAgZHJhZ0VsZW1lbnRzLmZvckVhY2goKGVsZW1lbnQpID0+IHtcbiAgICAgIGNvbnN0IHZhbHVlID0gb3JpZ2luYWxEcmFnZ2FibGUuZ2V0KGVsZW1lbnQpO1xuICAgICAgaWYgKHZhbHVlID09PSBudWxsKSBlbGVtZW50LnJlbW92ZUF0dHJpYnV0ZShcImRyYWdnYWJsZVwiKTtcbiAgICAgIGVsc2UgZWxlbWVudC5zZXRBdHRyaWJ1dGUoXCJkcmFnZ2FibGVcIiwgdmFsdWUpO1xuICAgIH0pO1xuICB9XG4gIC8vIFByZXNlcnZlIHRoZSBleGlzdGluZyBjYWxsYWJsZSBjbGVhbnVwIHJldHVybiB2YWx1ZSwgd2l0aCBvbmUgZW50cnkgY3VlLlxuICBkaXNwb3NlLnJldmVhbFRleHQgPSByZXZlYWxBY3RpdmVUZXh0O1xuICByZXR1cm4gZGlzcG9zZTtcbn1cbiIsImltcG9ydCB7IG9uUGFnZVN1c3BlbmQgfSBmcm9tIFwiLi4vdXRpbHMvbGlmZWN5Y2xlLmpzXCI7XG4vLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PSAvL1xuLy8gTEFVTkNIRVMgUEFHRVxuLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0gLy9cblxuaW1wb3J0IHsgVElNSU5HIH0gZnJvbSBcIi4uL3V0aWxzL2NvbmZpZy5qc1wiO1xuaW1wb3J0IHsgaW5pdEZpbHRlcmVkTGF1bmNoZXNTbGlkZXIgfSBmcm9tIFwiLi4vY29tcG9uZW50cy9pbml0RmlsdGVyZWRMYXVuY2hlc1NsaWRlci5qc1wiO1xuXG4vLyAxLiBFQVJMWSBJTklUIOKAlCBidWlsZCB0aGUgc2xpZGVyIGJlZm9yZSBtZWFzdXJpbmcgdGhlIHZpc2libGUgY2FyZHMuXG5mdW5jdGlvbiBpbml0QmVmb3JlRW50ZXIoY29udGFpbmVyLCB7c3RhdGV9KSB7XG4gIGNvbnN0IGhlYWRpbmcgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcihcIi5oZXJvX2xhdW5jaGVzX2hlYWRpbmdcIik7XG4gIGNvbnN0IGFkZGVkVGV4dEVudHJ5ID0gaGVhZGluZyAmJiAhaGVhZGluZy5jbG9zZXN0KFwiW2RhdGEtZW50ZXJdXCIpO1xuICBpZiAoYWRkZWRUZXh0RW50cnkpIGhlYWRpbmcuc2V0QXR0cmlidXRlKFwiZGF0YS1lbnRlclwiLCBcInRleHRcIik7XG5cbiAgY29uc3QgZGlzcG9zZVNsaWRlciA9IGluaXRGaWx0ZXJlZExhdW5jaGVzU2xpZGVyKGNvbnRhaW5lciwge1xuICAgIGRlZmVyVGV4dDogdHJ1ZSxcbiAgfSk7XG4gIHN0YXRlLnJldmVhbExhdW5jaGVzVGV4dCA9IGRpc3Bvc2VTbGlkZXI/LnJldmVhbFRleHQ7XG4gIHJldHVybiAoKSA9PiB7XG4gICAgZGlzcG9zZVNsaWRlcj8uKCk7XG4gICAgaWYgKGFkZGVkVGV4dEVudHJ5KSBoZWFkaW5nLnJlbW92ZUF0dHJpYnV0ZShcImRhdGEtZW50ZXJcIik7XG4gIH07XG59XG5cbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4vLyAxLiBJTklUSUFMIFNUQVRFUyDigJQgbGlnaHR3ZWlnaHQgcHJlcGFyYXRpb24gYmVmb3JlIHRoZSBwYWdlIHNsaWRlcyBpblxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbmZ1bmN0aW9uIHNldEluaXRpYWxTdGF0ZXMoY29udGFpbmVyLCB7IHJlZHVjZWRNb3Rpb24sIHN0YXRlIH0pIHtcbiAgc3RhdGUuZmlsdGVycyA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKFwiLmhlcm9fbGF1bmNoZXNfZmlsdGVyc1wiKVxuICBzdGF0ZS5pbmRleCA9IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yKFwiLmhlcm9fbGF1bmNoZXNfaW5kZXhcIik7XG4gIHN0YXRlLm1pbmltYXAgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcihcIi5oZXJvX21pbmltYXBfY29udGFpblwiKVxuICBzdGF0ZS5jYXJkcyA9IFtdO1xuICBpZiAocmVkdWNlZE1vdGlvbikgcmV0dXJuO1xuXG4gIGNvbnN0IHZpZXdwb3J0V2lkdGggPSBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQuY2xpZW50V2lkdGggfHwgd2luZG93LmlubmVyV2lkdGg7XG4gIHN0YXRlLmNhcmRzID0gWy4uLmNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKCdbZGF0YS1zbW9vb3RoeT1cIjJcIl0gLmhlcm9fbGF1bmNoZXNfdmlkZW8nKV1cbiAgICAubWFwKChlbGVtZW50KSA9PiAoeyBlbGVtZW50LCByZWN0OiBlbGVtZW50LmdldEJvdW5kaW5nQ2xpZW50UmVjdCgpIH0pKVxuICAgIC5maWx0ZXIoKHsgcmVjdCB9KSA9PiByZWN0LndpZHRoID4gMCAmJiByZWN0LmhlaWdodCA+IDAgJiYgcmVjdC5yaWdodCA+IDAgJiYgcmVjdC5sZWZ0IDwgdmlld3BvcnRXaWR0aClcbiAgICAuc29ydCgoYSwgYikgPT4gYS5yZWN0LmxlZnQgLSBiLnJlY3QubGVmdClcbiAgICAubWFwKCh7IGVsZW1lbnQgfSkgPT4gZWxlbWVudCk7XG5cbiAgaWYgKHN0YXRlLmNhcmRzLmxlbmd0aCkge1xuICAgIGdzYXAuc2V0KHN0YXRlLmNhcmRzLCB7XG4gICAgICBjbGlwUGF0aDogXCJpbnNldCgxMDAlIDAlIDAlIDAlKVwiLFxuICAgIH0pO1xuXG4gICAgc3RhdGUuY2FyZHMuZm9yRWFjaCgoY2FyZCkgPT4ge1xuICAgICAgY29uc3QgbWVkaWEgPSBjYXJkLnF1ZXJ5U2VsZWN0b3IoXCIuY292ZXItbWVkaWFcIik7XG5cbiAgICAgIGlmIChtZWRpYSkge1xuICAgICAgICBnc2FwLnNldChtZWRpYSwgeyBzY2FsZTogMS40IH0pO1xuICAgICAgfVxuICAgIH0pO1xuICB9XG4gIGlmIChzdGF0ZS5pbmRleCkgZ3NhcC5zZXQoc3RhdGUuaW5kZXgsIHsgYXV0b0FscGhhOiAwLCB4OiBcIjAuNnZ3XCIgfSk7XG4gIGlmIChzdGF0ZS5maWx0ZXJzLmxlbmd0aCkgZ3NhcC5zZXQoc3RhdGUuZmlsdGVycywgeyBhdXRvQWxwaGE6IDAgfSk7XG4gIGlmIChzdGF0ZS5taW5pbWFwKSBnc2FwLnNldChzdGF0ZS5taW5pbWFwLCB7IGF1dG9BbHBoYTogMCB9KTtcbn1cblxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbi8vIDMuIElOSVQg4oCUIGludGVyYWN0aXZlIHNldHVwXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuXG4vLyAzLiBFTlRFUiDigJQgcnVucyBvbiBmaXJzdCBsb2FkIGFuZCBldmVyeSBpbmNvbWluZyBMYXVuY2hlcyB2aXNpdC5cbmZ1bmN0aW9uIGVudGVyKGNvbnRhaW5lciwgeyBpc0ZpcnN0TG9hZCwgcmVkdWNlZE1vdGlvbiwgc3RhdGUgfSkge1xuICBjb25zdCB0bCA9IGdzYXAudGltZWxpbmUoeyBkZWZhdWx0czogeyBlYXNlOiBcImVhc2UtdHJhbnNpdGlvblwiIH0gfSk7XG4gIHRsLmFkZExhYmVsKFwidGV4dFwiLCBpc0ZpcnN0TG9hZCA/IDAgOiAwLjQpO1xuICB0bC5jYWxsKFxuICAgICgpID0+IHN0YXRlLnJldmVhbExhdW5jaGVzVGV4dD8uKCksXG4gICAgW10sXG4gICAgcmVkdWNlZE1vdGlvbiA/IDAgOiBcInRleHQrPTAuMDVcIlxuICApO1xuICBpZiAocmVkdWNlZE1vdGlvbikge1xuICAgIHN0YXRlLmNhcmRzLmZvckVhY2goKGNhcmQpID0+IHtcbiAgICAgIGNvbnN0IG1lZGlhID0gY2FyZC5xdWVyeVNlbGVjdG9yKFwiLmNvdmVyLW1lZGlhXCIpO1xuXG4gICAgICBpZiAobWVkaWEpIHtcbiAgICAgICAgZ3NhcC5zZXQobWVkaWEsIHsgY2xlYXJQcm9wczogXCJ0cmFuc2Zvcm1cIiB9KTtcbiAgICAgIH1cbiAgICB9KTtcbiAgICBpZiAoc3RhdGUuaW5kZXgpIGdzYXAuc2V0KHN0YXRlLmluZGV4LCB7IGNsZWFyUHJvcHM6IFwib3BhY2l0eSx2aXNpYmlsaXR5LHRyYW5zZm9ybVwiIH0pO1xuICAgIGlmIChzdGF0ZS5maWx0ZXJzLmxlbmd0aCkgZ3NhcC5zZXQoc3RhdGUuZmlsdGVycywgeyBjbGVhclByb3BzOiBcIm9wYWNpdHksdmlzaWJpbGl0eSx0cmFuc2Zvcm1cIiB9KTtcbiAgICByZXR1cm4gdGw7XG4gIH1cblxuICAvLyBUaGUgc2hhcmVkIGhlYWRpbmcgYW5pbWF0aW9uIGlzIGluc2VydGVkIGF0IFwidGV4dFwiIGJ5IHRyYW5zaXRpb25zLmpzLlxuICBzdGF0ZS5jYXJkcy5mb3JFYWNoKChjYXJkLCBpbmRleCkgPT4ge1xuICAgIGNvbnN0IGF0ID0gYHRleHQrPTAuMTVgO1xuICAgIGNvbnN0IG1lZGlhID0gY2FyZC5xdWVyeVNlbGVjdG9yKFwiLmNvdmVyLW1lZGlhXCIpO1xuXG4gICAgdGwudG8oY2FyZCwge1xuICAgICAgY2xpcFBhdGg6IFwiaW5zZXQoMCUgMCUgMCUgMCUpXCIsXG4gICAgICBkdXJhdGlvbjogMC44MSxcbiAgICAgIGNsZWFyUHJvcHM6IFwiY2xpcFBhdGhcIixcbiAgICB9LCBhdCk7XG5cbiAgICBpZiAobWVkaWEpIHtcbiAgICAgIHRsLnRvKG1lZGlhLCB7XG4gICAgICAgIHNjYWxlOiAxLFxuICAgICAgICBkdXJhdGlvbjogMC45LFxuICAgICAgICBjbGVhclByb3BzOiBcInRyYW5zZm9ybVwiLFxuICAgICAgfSwgYXQpO1xuICAgIH1cbiAgfSk7XG5cbiAgaWYgKHN0YXRlLmluZGV4KSB7XG4gICAgdGwuc2V0KHN0YXRlLmluZGV4LCB7IGF1dG9BbHBoYTogMSwgaW1tZWRpYXRlUmVuZGVyOiBmYWxzZSB9LCBcInRleHQrPTAuNVwiKS50byhzdGF0ZS5pbmRleCwge1xuICAgICAgeDogMCxcbiAgICAgIGR1cmF0aW9uOiAwLjQ1LFxuICAgICAgY2xlYXJQcm9wczogXCJvcGFjaXR5LHZpc2liaWxpdHksdHJhbnNmb3JtXCIsXG4gICAgfSwgXCI8XCIpO1xuICB9XG5cbiAgaWYgKFtzdGF0ZS5taW5pbWFwLCBzdGF0ZS5maWx0ZXJzXSkge1xuICAgIHRsLnRvKFtzdGF0ZS5taW5pbWFwLCBzdGF0ZS5maWx0ZXJzXSwge1xuICAgICAgYXV0b0FscGhhOiAxLFxuICAgICAgZHVyYXRpb246IDAuNCxcbiAgICAgIGVhc2U6IFwiZWFzZS1mYWRlXCIsXG4gICAgICBjbGVhclByb3BzOiBcIm9wYWNpdHksdmlzaWJpbGl0eVwiLFxuICAgIH0sIFwidGV4dCs9MC4yNVwiKTtcbiAgfVxuXG4gIHJldHVybiB0bDtcbn1cbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4vLyBQQUdFIE1PRFVMRSBFWFBPUlRcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG5leHBvcnQgZGVmYXVsdCB7XG4gIHNldEluaXRpYWxTdGF0ZXMsXG4gIGluaXRCZWZvcmVFbnRlcixcbiAgZW50ZXIsXG59OyIsIi8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09IC8vXG4vLyBMQVVOQ0hFUyBDQVNFIFNUVURZIFBBR0Vcbi8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09IC8vXG5cbmltcG9ydCB7IFRJTUlORyB9IGZyb20gXCIuLi91dGlscy9jb25maWcuanNcIjtcbmltcG9ydCB7IGluaXRCdW5ueVBsYXllciB9IGZyb20gXCIuLi9jb21wb25lbnRzL2luaXRWaWRlb1NldHVwLmpzXCJcbmltcG9ydCB7IGNvbnN1bWVTb3VuZEludGVudCB9IGZyb20gXCIuLi91dGlscy9zb3VuZEludGVudC5qc1wiO1xuaW1wb3J0IHsgY3JlYXRlUGFnZUV2ZW50cywgb25QYWdlU3VzcGVuZCB9IGZyb20gXCIuLi91dGlscy9saWZlY3ljbGUuanNcIjtcbmltcG9ydCB7IGxlbmlzIH0gZnJvbSBcIi4uL3V0aWxzL2xlbmlzLmpzXCI7XG5cblxuLy8gU3RvcmUgcGVyLXZpc2l0IGludHJvIGRhdGEgaW4gb3B0aW9ucy5zdGF0ZTsgcmV0dXJuIGNsZWFudXAgZnJvbSBzZXRJbml0aWFsU3RhdGVzLlxuXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuLy8gMS4gSU5JVElBTCBTVEFURVMg4oCUIGxpZ2h0d2VpZ2h0IHByZXBhcmF0aW9uIGJlZm9yZSB0aGUgcGFnZSBzbGlkZXMgaW5cbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG5mdW5jdGlvbiBzZXRJbml0aWFsU3RhdGVzKGNvbnRhaW5lciwgeyBpc0ZpcnN0TG9hZCwgcmVkdWNlZE1vdGlvbiwgc3RhdGUgfSkge1xuXG59XG5cbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4vLyAyLiBJTlRSTyDigJQgcGxheXMgYWZ0ZXIgdGhlIHBhZ2Ugc2xpZGU7IHJldHVybiB0aGUgdGltZWxpbmUgb3IgcHJvbWlzZVxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbmZ1bmN0aW9uIGludHJvKGNvbnRhaW5lciwgeyBpc0ZpcnN0TG9hZCwgcmVkdWNlZE1vdGlvbiwgc3RhdGUgfSkge1xuICBjb25zdCBxID0gKHMpID0+IGNvbnRhaW5lci5xdWVyeVNlbGVjdG9yQWxsKHMpO1xuXG4gIGNvbnN0IHRsID0gZ3NhcC50aW1lbGluZSh7IGRlZmF1bHRzOiB7IGVhc2U6IFwiZWFzZS10cmFuc2l0aW9uXCIgfSB9KTtcblxuICByZXR1cm4gdGw7XG59XG5cbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4vLyBJTkZPIE1PREFMIOKAlCBzYW1lIHBhbmVsL292ZXJsYXkgbW90aW9uIGFzIHRoZSBTb2NpYWwgbW9kYWwuXG4vLyBLZXB0IGluIHRoaXMgcGFnZSBtb2R1bGU7IG5vIHNlcGFyYXRlIGNvbnRyb2xsZXIgaXMgbmVlZGVkLlxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cblxuZnVuY3Rpb24gaW5pdEluZm9Nb2RhbChjb250YWluZXIpIHtcbiAgY29uc3QgbW9kYWwgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcihcIi5tb2RhbF92aWRlb193cmFwXCIpO1xuICBjb25zdCBwYW5lbCA9IG1vZGFsPy5xdWVyeVNlbGVjdG9yKFwiLm1vZGFsX3ZpZGVvX2NvbnRhaW5cIik7XG4gIGNvbnN0IG92ZXJsYXkgPSBtb2RhbD8ucXVlcnlTZWxlY3RvcihcIltkYXRhLW92ZXJsYXktY2xvc2VdXCIpO1xuICBpZiAoIW1vZGFsIHx8ICFwYW5lbCB8fCAhb3ZlcmxheSkgcmV0dXJuO1xuXG4gIGNvbnN0IGV2ZW50cyA9IGNyZWF0ZVBhZ2VFdmVudHMoKTtcbiAgY29uc3Qgb3BlbkJ1dHRvbnMgPSBbLi4uY29udGFpbmVyLnF1ZXJ5U2VsZWN0b3JBbGwoXCJbZGF0YS1vcGVuLWluZm9dXCIpXTtcbiAgY29uc3QgbW90aW9uID0gd2luZG93Lm1hdGNoTWVkaWEoXCIocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogcmVkdWNlKVwiKTtcblxuICBsZXQgdGltZWxpbmU7XG4gIGxldCBpc09wZW4gPSBmYWxzZTtcbiAgbGV0IGlzVmlzaWJsZSA9IGZhbHNlO1xuICBsZXQgc3RvcHBlZCA9IGZhbHNlO1xuICBsZXQgb3BlbmVyO1xuICBsZXQgc2Nyb2xsTG9jayA9IG51bGw7XG5cbiAgbW9kYWwuc2V0QXR0cmlidXRlKFwicm9sZVwiLCBcImRpYWxvZ1wiKTtcbiAgbW9kYWwuc2V0QXR0cmlidXRlKFwiYXJpYS1tb2RhbFwiLCBcInRydWVcIik7XG5cbiAgaWYgKFxuICAgICFtb2RhbC5oYXNBdHRyaWJ1dGUoXCJhcmlhLWxhYmVsXCIpICYmXG4gICAgIW1vZGFsLmhhc0F0dHJpYnV0ZShcImFyaWEtbGFiZWxsZWRieVwiKVxuICApIHtcbiAgICBtb2RhbC5zZXRBdHRyaWJ1dGUoXCJhcmlhLWxhYmVsXCIsIFwiUHJvamVjdCBpbmZvcm1hdGlvblwiKTtcbiAgfVxuXG4gIG1vZGFsLnNldEF0dHJpYnV0ZShcImFyaWEtaGlkZGVuXCIsIFwidHJ1ZVwiKTtcbiAgbW9kYWwuaW5lcnQgPSB0cnVlO1xuXG4gIHBhbmVsLnNldEF0dHJpYnV0ZShcInRhYmluZGV4XCIsIFwiLTFcIik7XG4gIHBhbmVsLnNldEF0dHJpYnV0ZShcImRhdGEtbGVuaXMtcHJldmVudFwiLCBcIlwiKTtcblxuICBvdmVybGF5LnNldEF0dHJpYnV0ZShcInR5cGVcIiwgXCJidXR0b25cIik7XG4gIG92ZXJsYXkuc2V0QXR0cmlidXRlKFwiYXJpYS1sYWJlbFwiLCBcIkNsb3NlIHByb2plY3QgaW5mb3JtYXRpb25cIik7XG5cbiAgb3BlbkJ1dHRvbnMuZm9yRWFjaCgoYnV0dG9uKSA9PiB7XG4gICAgYnV0dG9uLnNldEF0dHJpYnV0ZShcImFyaWEtZXhwYW5kZWRcIiwgXCJmYWxzZVwiKTtcbiAgfSk7XG5cbiAgLy8gSW5pdGlhbCBoaWRkZW4gc3RhdGVzLlxuICBnc2FwLnNldChtb2RhbCwgeyBhdXRvQWxwaGE6IDAgfSk7XG4gIGdzYXAuc2V0KHBhbmVsLCB7XG4gICAgeFBlcmNlbnQ6IG1vdGlvbi5tYXRjaGVzID8gMCA6IDE0MCxcbiAgICBhdXRvQWxwaGE6IDAsXG4gIH0pO1xuICBnc2FwLnNldChvdmVybGF5LCB7IGF1dG9BbHBoYTogMCB9KTtcblxuICBmdW5jdGlvbiBsb2NrU2Nyb2xsKCkge1xuICAgIGlmIChzY3JvbGxMb2NrKSByZXR1cm47XG5cbiAgICBzY3JvbGxMb2NrID0ge1xuICAgICAgb3ZlcmZsb3c6IGRvY3VtZW50LmJvZHkuc3R5bGUub3ZlcmZsb3csXG4gICAgICBwcmlvcml0eTogZG9jdW1lbnQuYm9keS5zdHlsZS5nZXRQcm9wZXJ0eVByaW9yaXR5KFwib3ZlcmZsb3dcIiksXG4gICAgICB3YXNTdG9wcGVkOiBsZW5pcz8uaXNTdG9wcGVkLFxuICAgIH07XG5cbiAgICBkb2N1bWVudC5ib2R5LnN0eWxlLm92ZXJmbG93ID0gXCJoaWRkZW5cIjtcbiAgICBsZW5pcz8uc3RvcCgpO1xuICB9XG5cbiAgZnVuY3Rpb24gdW5sb2NrU2Nyb2xsKHJlc3VtZSA9IHRydWUpIHtcbiAgICBpZiAoIXNjcm9sbExvY2spIHJldHVybjtcblxuICAgIGRvY3VtZW50LmJvZHkuc3R5bGUuc2V0UHJvcGVydHkoXG4gICAgICBcIm92ZXJmbG93XCIsXG4gICAgICBzY3JvbGxMb2NrLm92ZXJmbG93LFxuICAgICAgc2Nyb2xsTG9jay5wcmlvcml0eVxuICAgICk7XG5cbiAgICBpZiAocmVzdW1lICYmICFzY3JvbGxMb2NrLndhc1N0b3BwZWQpIGxlbmlzPy5zdGFydCgpO1xuICAgIHNjcm9sbExvY2sgPSBudWxsO1xuICB9XG5cbiAgZnVuY3Rpb24gYW5pbWF0ZU1vZGFsT3BlbihidXR0b24pIHtcbiAgICBpZiAoc3RvcHBlZCB8fCBpc09wZW4pIHJldHVybjtcblxuICAgIG92ZXJsYXkuc3R5bGUucG9pbnRlckV2ZW50cyA9IFwiYXV0b1wiO1xuXG4gICAgY29udGFpbmVyXG4gICAgICAucXVlcnlTZWxlY3RvckFsbChcIltkYXRhLWJ1bm55LXBsYXllci1pbml0XSAuYnVubnktcGxheWVyX192aWRlb1wiKVxuICAgICAgLmZvckVhY2goKHZpZGVvKSA9PiB2aWRlby5wYXVzZSgpKTtcblxuICAgIHRpbWVsaW5lPy5raWxsKCk7XG5cbiAgICBpZiAoIWlzVmlzaWJsZSkge1xuICAgICAgZ3NhcC5zZXQocGFuZWwsIHtcbiAgICAgICAgeFBlcmNlbnQ6IG1vdGlvbi5tYXRjaGVzID8gMCA6IDE0MCxcbiAgICAgICAgYXV0b0FscGhhOiAwLFxuICAgICAgfSk7XG4gICAgfVxuXG4gICAgaXNPcGVuID0gdHJ1ZTtcbiAgICBpc1Zpc2libGUgPSB0cnVlO1xuICAgIG9wZW5lciA9IGJ1dHRvbjtcblxuICAgIGxvY2tTY3JvbGwoKTtcblxuICAgIG1vZGFsLmluZXJ0ID0gZmFsc2U7XG4gICAgbW9kYWwuc2V0QXR0cmlidXRlKFwiYXJpYS1oaWRkZW5cIiwgXCJmYWxzZVwiKTtcblxuICAgIG9wZW5CdXR0b25zLmZvckVhY2goKGVsZW1lbnQpID0+IHtcbiAgICAgIGVsZW1lbnQuc2V0QXR0cmlidXRlKFwiYXJpYS1leHBhbmRlZFwiLCBcInRydWVcIik7XG4gICAgfSk7XG5cbiAgICBnc2FwLnNldChtb2RhbCwgeyBhdXRvQWxwaGE6IDEgfSk7XG5cbiAgICAvLyBBbGxvdyBpbW1lZGlhdGUgZm9jdXMgd2hpbGUgdGhlIHRyYW5zcGFyZW50IHBhbmVsIGJlZ2lucyBmYWRpbmcgaW4uXG4gICAgZ3NhcC5zZXQocGFuZWwsIHsgdmlzaWJpbGl0eTogXCJpbmhlcml0XCIgfSk7XG5cbiAgICBjb25zdCBkdXJhdGlvbiA9IG1vdGlvbi5tYXRjaGVzID8gMC4xNSA6IFRJTUlORy5zbG93O1xuXG4gICAgaWYgKG1vdGlvbi5tYXRjaGVzKSB7XG4gICAgICBnc2FwLnNldChwYW5lbCwgeyB4UGVyY2VudDogMCB9KTtcbiAgICB9XG5cbiAgICB0aW1lbGluZSA9IGdzYXAudGltZWxpbmUoKTtcblxuICAgIHRpbWVsaW5lXG4gICAgICAudG8ocGFuZWwsIHtcbiAgICAgICAgeFBlcmNlbnQ6IDAsXG4gICAgICAgIGF1dG9BbHBoYTogMSxcbiAgICAgICAgZHVyYXRpb24sXG4gICAgICAgIGVhc2U6IFwiZWFzZS10cmFuc2l0aW9uXCIsXG4gICAgICB9LCAwKVxuICAgICAgLnRvKG92ZXJsYXksIHtcbiAgICAgICAgYXV0b0FscGhhOiAxLFxuICAgICAgICBkdXJhdGlvbixcbiAgICAgICAgZWFzZTogXCJlYXNlLXRyYW5zaXRpb25cIixcbiAgICAgIH0sIDApO1xuXG4gICAgcGFuZWwuZm9jdXMoeyBwcmV2ZW50U2Nyb2xsOiB0cnVlIH0pO1xuICB9XG5cbiAgZnVuY3Rpb24gYW5pbWF0ZU1vZGFsQ2xvc2UoKSB7XG4gICAgaWYgKHN0b3BwZWQgfHwgIWlzT3BlbikgcmV0dXJuO1xuXG4gICAgb3ZlcmxheS5zdHlsZS5wb2ludGVyRXZlbnRzID0gXCJub25lXCI7XG5cbiAgICB0aW1lbGluZT8ua2lsbCgpO1xuICAgIGlzT3BlbiA9IGZhbHNlO1xuXG4gICAgb3BlbkJ1dHRvbnMuZm9yRWFjaCgoZWxlbWVudCkgPT4ge1xuICAgICAgZWxlbWVudC5zZXRBdHRyaWJ1dGUoXCJhcmlhLWV4cGFuZGVkXCIsIFwiZmFsc2VcIik7XG4gICAgfSk7XG5cbiAgICBjb25zdCBkdXJhdGlvbiA9IG1vdGlvbi5tYXRjaGVzID8gMC4xNSA6IFRJTUlORy5ub3JtYWw7XG5cbiAgICBpZiAobW90aW9uLm1hdGNoZXMpIHtcbiAgICAgIGdzYXAuc2V0KHBhbmVsLCB7IHhQZXJjZW50OiAwIH0pO1xuICAgIH1cblxuICAgIHRpbWVsaW5lID0gZ3NhcC50aW1lbGluZSh7XG4gICAgICBvbkNvbXBsZXRlOiAoKSA9PiB7XG4gICAgICAgIGlzVmlzaWJsZSA9IGZhbHNlO1xuXG4gICAgICAgIGlmIChvcGVuZXI/LmlzQ29ubmVjdGVkKSB7XG4gICAgICAgICAgb3BlbmVyLmZvY3VzKHsgcHJldmVudFNjcm9sbDogdHJ1ZSB9KTtcbiAgICAgICAgfVxuXG4gICAgICAgIG1vZGFsLmluZXJ0ID0gdHJ1ZTtcbiAgICAgICAgbW9kYWwuc2V0QXR0cmlidXRlKFwiYXJpYS1oaWRkZW5cIiwgXCJ0cnVlXCIpO1xuXG4gICAgICAgIGdzYXAuc2V0KG1vZGFsLCB7IGF1dG9BbHBoYTogMCB9KTtcblxuICAgICAgICBwYW5lbC5zY3JvbGxUb3AgPSAwO1xuICAgICAgICB1bmxvY2tTY3JvbGwoKTtcbiAgICAgIH0sXG4gICAgfSk7XG5cbiAgICB0aW1lbGluZVxuICAgICAgLnRvKHBhbmVsLCB7XG4gICAgICAgIHhQZXJjZW50OiBtb3Rpb24ubWF0Y2hlcyA/IDAgOiAxNDAsXG4gICAgICAgIGF1dG9BbHBoYTogMCxcbiAgICAgICAgZHVyYXRpb24sXG4gICAgICAgIGVhc2U6IFwiZWFzZS10cmFuc2l0aW9uXCIsXG4gICAgICB9LCAwKVxuICAgICAgLnRvKG92ZXJsYXksIHtcbiAgICAgICAgYXV0b0FscGhhOiAwLFxuICAgICAgICBkdXJhdGlvbixcbiAgICAgICAgZWFzZTogXCJlYXNlLXRyYW5zaXRpb25cIixcbiAgICAgIH0sIDApO1xuICB9XG5cbiAgb3BlbkJ1dHRvbnMuZm9yRWFjaCgoYnV0dG9uKSA9PiB7XG4gICAgZXZlbnRzLm9uKGJ1dHRvbiwgXCJjbGlja1wiLCAoZXZlbnQpID0+IHtcbiAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBhbmltYXRlTW9kYWxPcGVuKGJ1dHRvbik7XG4gICAgfSk7XG4gIH0pO1xuXG4gIG1vZGFsXG4gICAgLnF1ZXJ5U2VsZWN0b3JBbGwoXCJbZGF0YS1vdmVybGF5LWNsb3NlXSwgW2RhdGEtY2xvc2UtaW5mb11cIilcbiAgICAuZm9yRWFjaCgoYnV0dG9uKSA9PiB7XG4gICAgICBldmVudHMub24oYnV0dG9uLCBcImNsaWNrXCIsIChldmVudCkgPT4ge1xuICAgICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgICBhbmltYXRlTW9kYWxDbG9zZSgpO1xuICAgICAgfSk7XG4gICAgfSk7XG5cbiAgZXZlbnRzLm9uKGRvY3VtZW50LCBcImtleWRvd25cIiwgKGV2ZW50KSA9PiB7XG4gICAgaWYgKCFpc1Zpc2libGUgfHwgc3RvcHBlZCkgcmV0dXJuO1xuXG4gICAgaWYgKGV2ZW50LmtleSA9PT0gXCJFc2NhcGVcIikge1xuICAgICAgZXZlbnQucHJldmVudERlZmF1bHQoKTtcbiAgICAgIGFuaW1hdGVNb2RhbENsb3NlKCk7XG4gICAgfVxuXG4gICAgaWYgKGV2ZW50LmtleSAhPT0gXCJUYWJcIikgcmV0dXJuO1xuXG4gICAgY29uc3QgdGFyZ2V0cyA9IFtcbiAgICAgIC4uLm1vZGFsLnF1ZXJ5U2VsZWN0b3JBbGwoXG4gICAgICAgICdhW2hyZWZdLCBidXR0b246bm90KFtkaXNhYmxlZF0pLCBpbnB1dDpub3QoW2Rpc2FibGVkXSksIHNlbGVjdDpub3QoW2Rpc2FibGVkXSksIHRleHRhcmVhOm5vdChbZGlzYWJsZWRdKSwgW3RhYmluZGV4XSdcbiAgICAgICksXG4gICAgXS5maWx0ZXIoKGVsZW1lbnQpID0+XG4gICAgICBlbGVtZW50LnRhYkluZGV4ID49IDAgJiZcbiAgICAgICFlbGVtZW50LmNsb3Nlc3QoXCJbaW5lcnRdXCIpICYmXG4gICAgICBlbGVtZW50LmdldENsaWVudFJlY3RzKCkubGVuZ3RoXG4gICAgKTtcblxuICAgIGNvbnN0IGZpcnN0ID0gdGFyZ2V0c1swXSB8fCBwYW5lbDtcbiAgICBjb25zdCBsYXN0ID0gdGFyZ2V0c1t0YXJnZXRzLmxlbmd0aCAtIDFdIHx8IHBhbmVsO1xuICAgIGNvbnN0IGFjdGl2ZSA9IGRvY3VtZW50LmFjdGl2ZUVsZW1lbnQ7XG5cbiAgICBpZiAoXG4gICAgICBldmVudC5zaGlmdEtleSAmJlxuICAgICAgKGFjdGl2ZSA9PT0gZmlyc3QgfHwgIXRhcmdldHMuaW5jbHVkZXMoYWN0aXZlKSlcbiAgICApIHtcbiAgICAgIGV2ZW50LnByZXZlbnREZWZhdWx0KCk7XG4gICAgICBsYXN0LmZvY3VzKHsgcHJldmVudFNjcm9sbDogdHJ1ZSB9KTtcbiAgICB9IGVsc2UgaWYgKFxuICAgICAgIWV2ZW50LnNoaWZ0S2V5ICYmXG4gICAgICAoYWN0aXZlID09PSBsYXN0IHx8ICF0YXJnZXRzLmluY2x1ZGVzKGFjdGl2ZSkpXG4gICAgKSB7XG4gICAgICBldmVudC5wcmV2ZW50RGVmYXVsdCgpO1xuICAgICAgZmlyc3QuZm9jdXMoeyBwcmV2ZW50U2Nyb2xsOiB0cnVlIH0pO1xuICAgIH1cbiAgfSk7XG5cbiAgaWYgKG1vdGlvbi5hZGRFdmVudExpc3RlbmVyKSB7XG4gICAgZXZlbnRzLm9uKG1vdGlvbiwgXCJjaGFuZ2VcIiwgKCkgPT4ge1xuICAgICAgaWYgKCFzdG9wcGVkICYmIG1vdGlvbi5tYXRjaGVzICYmIHRpbWVsaW5lPy5pc0FjdGl2ZSgpKSB7XG4gICAgICAgIHRpbWVsaW5lLnRvdGFsUHJvZ3Jlc3MoMSk7XG4gICAgICB9XG4gICAgfSk7XG4gIH1cblxuICBjb25zdCBzdG9wTW9kYWwgPSAoKSA9PiB7XG4gICAgaWYgKHN0b3BwZWQpIHJldHVybjtcblxuICAgIHN0b3BwZWQgPSB0cnVlO1xuICAgIHRpbWVsaW5lPy5raWxsKCk7XG5cbiAgICAvLyBSZWxlYXNlIG91ciBib2R5IGxvY2sgd2l0aG91dCByZXN0YXJ0aW5nIExlbmlzIGR1cmluZyBuYXZpZ2F0aW9uLlxuICAgIHVubG9ja1Njcm9sbChmYWxzZSk7XG4gIH07XG5cbiAgb25QYWdlU3VzcGVuZChzdG9wTW9kYWwpO1xuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgc3RvcE1vZGFsKCk7XG4gICAgd2luZG93LnBhZ2VTdXNwZW5kRnVuY3Rpb25zPy5kZWxldGUoc3RvcE1vZGFsKTtcbiAgfTtcbn1cbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4vLyAzLiBJTklUIOKAlCBpbnRlcmFjdGl2ZSBzZXR1cFxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cblxuZnVuY3Rpb24gaW5pdChjb250YWluZXIpIHtcbiAgY29uc3Qgc291bmRJbnRlbnQgPSBjb25zdW1lU291bmRJbnRlbnQoKTtcbiAgaW5pdEJ1bm55UGxheWVyKGNvbnRhaW5lciwgeyBzb3VuZEludGVudCB9KTtcbiAgY29uc3QgZGlzcG9zZUluZm9Nb2RhbCA9IGluaXRJbmZvTW9kYWwoY29udGFpbmVyKTtcblxuICBjb25zdCBjdXJzb3IgPSBjb250YWluZXIucXVlcnlTZWxlY3RvcihcIltkYXRhLXZpZGVvLWN1cnNvcl1cIik7XG4gIGlmICghY3Vyc29yIHx8ICF3aW5kb3cubWF0Y2hNZWRpYShcIihob3ZlcjogaG92ZXIpIGFuZCAocG9pbnRlcjogZmluZSlcIikubWF0Y2hlcykgcmV0dXJuIGRpc3Bvc2VJbmZvTW9kYWw7XG5cbiAgY29uc3QgZXZlbnRzID0gY3JlYXRlUGFnZUV2ZW50cygpO1xuICBnc2FwLnNldChjdXJzb3IsIHsgeFBlcmNlbnQ6IC0xMDAsIHlQZXJjZW50OiAtMTAwLCBhdXRvQWxwaGE6IDAgfSk7XG5cbiAgLy8gTWF0Y2ggdGhlIGV4aXN0aW5nIGluaXRDdXJzb3IgZm9sbG93IGVhc2luZy5cbiAgY29uc3QgeFRvID0gZ3NhcC5xdWlja1RvKGN1cnNvciwgXCJ4XCIsIHsgZHVyYXRpb246IDAuMywgZWFzZTogXCJlYXNlLXRyYW5zaXRpb25cIiB9KTtcbiAgY29uc3QgeVRvID0gZ3NhcC5xdWlja1RvKGN1cnNvciwgXCJ5XCIsIHsgZHVyYXRpb246IDAuMywgZWFzZTogXCJlYXNlLXRyYW5zaXRpb25cIiB9KTtcbiAgY29uc3QgY3Vyc29yR2FwID0gMTY7XG4gIGxldCB2aXNpYmxlID0gZmFsc2U7XG5cbiAgY29uc3QgaGlkZUN1cnNvciA9ICgpID0+IHtcbiAgICBnc2FwLnNldChjdXJzb3IsIHsgYXV0b0FscGhhOiAwIH0pO1xuICAgIHZpc2libGUgPSBmYWxzZTtcbiAgfTtcblxuICBldmVudHMub24od2luZG93LCBcIm1vdXNlbW92ZVwiLCAoZXZlbnQpID0+IHtcbiAgICBjb25zdCB4ID0gZXZlbnQuY2xpZW50WCAtIGN1cnNvckdhcDtcbiAgICBjb25zdCB5ID0gZXZlbnQuY2xpZW50WSAtIGN1cnNvckdhcDtcbiAgICAvLyBTdGFydCBhdCB0aGUgcG9pbnRlciBvbiBmaXJzdCBhcHBlYXJhbmNlOyBlYXNlIHN1YnNlcXVlbnQgbW92ZW1lbnRzLlxuICAgIHhUbyh4LCB2aXNpYmxlID8gdW5kZWZpbmVkIDogeCk7XG4gICAgeVRvKHksIHZpc2libGUgPyB1bmRlZmluZWQgOiB5KTtcbiAgICBpZiAoIXZpc2libGUpIHtcbiAgICAgIGdzYXAuc2V0KGN1cnNvciwgeyBhdXRvQWxwaGE6IDEgfSk7XG4gICAgICB2aXNpYmxlID0gdHJ1ZTtcbiAgICB9XG4gIH0sIHsgcGFzc2l2ZTogdHJ1ZSB9KTtcblxuICBldmVudHMub24oZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50LCBcIm1vdXNlbGVhdmVcIiwgaGlkZUN1cnNvcik7XG4gIGV2ZW50cy5vbih3aW5kb3csIFwiYmx1clwiLCBoaWRlQ3Vyc29yKTtcblxuICBjb25zdCBzdG9wQ3Vyc29yID0gKCkgPT4ge1xuICAgIGhpZGVDdXJzb3IoKTtcbiAgICB4VG8udHdlZW4ua2lsbCgpO1xuICAgIHlUby50d2Vlbi5raWxsKCk7XG4gIH07XG4gIG9uUGFnZVN1c3BlbmQoc3RvcEN1cnNvcik7XG5cbiAgcmV0dXJuICgpID0+IHtcbiAgICBkaXNwb3NlSW5mb01vZGFsPy4oKTtcbiAgICBzdG9wQ3Vyc29yKCk7XG4gICAgd2luZG93LnBhZ2VTdXNwZW5kRnVuY3Rpb25zPy5kZWxldGUoc3RvcEN1cnNvcik7XG4gICAgLy8gY3JlYXRlUGFnZUV2ZW50cygpIHJlbW92ZXMgdGhlIGxpc3RlbmVycyB0aHJvdWdoIHRoZSBwYWdlIGxpZmVjeWNsZS5cbiAgfTtcbn1cblxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbi8vIFBBR0UgTU9EVUxFIEVYUE9SVFxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cbmV4cG9ydCBkZWZhdWx0IHtcbiAgc2V0SW5pdGlhbFN0YXRlcyxcbiAgaW50cm8sXG4gIGluaXQsXG59O1xuIiwiLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0gLy9cbi8vIFNPQ0lBTCBQQUdFXG4vLyA9PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PSAvL1xuXG5pbXBvcnQgeyBUSU1JTkcgfSBmcm9tIFwiLi4vdXRpbHMvY29uZmlnLmpzXCI7XG5pbXBvcnQgeyBpbml0VmlkZW9UaW1lbGluZSB9IGZyb20gXCIuLi9jb21wb25lbnRzL3ZpZGVvVGltZWxpbmUuanNcIlxuXG5cbi8vIFNoYXJlZCBiZXR3ZWVuIHNldEluaXRpYWxTdGF0ZXMoKSBhbmQgaW50cm8oKSB3aXRoaW4gb25lIHBhZ2UgbGlmZS5cbmxldCBoZXJvU3BsaXQgPSBudWxsO1xuXG4vLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLVxuLy8gMS4gSU5JVElBTCBTVEFURVMg4oCUIHJ1bnMgd2hpbGUgdGhlIHNjcmVlbiBzdGlsbCBjb3ZlcnNcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG5mdW5jdGlvbiBzZXRJbml0aWFsU3RhdGVzKGNvbnRhaW5lcikge1xuXG59XG5cbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4vLyAzLiBJTklUIOKAlCBpbnRlcmFjdGl2ZSBzZXR1cFxuLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS1cblxuZnVuY3Rpb24gaW5pdChjb250YWluZXIpIHtcbiAgaW5pdFZpZGVvVGltZWxpbmUoY29udGFpbmVyKTtcbiAgLy8gT3B0aW9uYWwgcGFnZS1zY29wZWQgdGVhcmRvd24gYmV5b25kIGFkZENsZWFudXAgY2FsbHMgYWJvdmUuXG4gIHJldHVybiAoKSA9PiB7XG4gICAgaGVyb1NwbGl0Py5yZXZlcnQ/LigpO1xuICAgIGhlcm9TcGxpdCA9IG51bGw7XG4gIH07XG59XG5cbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG4vLyBQQUdFIE1PRFVMRSBFWFBPUlRcbi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tXG5leHBvcnQgZGVmYXVsdCB7XG4gIHNldEluaXRpYWxTdGF0ZXMsXG4gIGluaXQsXG59OyIsIi8vIE9TTU8gT1ZFUkxBUFBJTkcgUEFSQUxMQVggKyBTSE9SVFNDVVQgUEFHRSBSRUdJU1RSWVxuaW1wb3J0IHsgVElNSU5HIH0gZnJvbSBcIi4uL3V0aWxzL2NvbmZpZy5qc1wiO1xuaW1wb3J0IHsgbGVuaXMsIGluaXRMZW5pcyB9IGZyb20gXCIuLi91dGlscy9sZW5pcy5qc1wiO1xuaW1wb3J0IHsgaW5pdFNwbGl0VGV4dCwgaW5pdFNwbGl0VGV4dFNjcm9sbFJldmVhbCwgcHJlcGFyZUVudGVyVGV4dCwgYW5pbWF0ZVdvcmRDaGFycyB9IGZyb20gXCIuLi91dGlscy9zcGxpdHRleHQuanNcIjtcbmltcG9ydCB7IHByZXBhcmVFbnRlckljb25zLCBhZGRFbnRlckljb25BbmltYXRpb25zIH0gZnJvbSBcIi4vaWNvblN5c3RlbS5qc1wiO1xuaW1wb3J0IHtcbiAgaW5pdEJhc2ljRnVuY3Rpb25zLFxuICBpbml0RGlzcGxheUNvdW50LFxufSBmcm9tIFwiLi4vdXRpbHMvdXRpbGl0aWVzLmpzXCI7XG5pbXBvcnQgeyByZXF1ZXN0U291bmRPbk5leHRMb2FkIH0gZnJvbSBcIi4uL3V0aWxzL3NvdW5kSW50ZW50LmpzXCI7XG5pbXBvcnQgeyBpbml0U2Nyb2xsVHJpZ2dlckFuaW1hdGlvbnMgfSBmcm9tIFwiLi9zY3JvbGxBbmltYXRpb25zLmpzXCI7XG5pbXBvcnQgeyBpbml0TWVudSwgcmVzZXRNZW51Rm9yTmF2aWdhdGlvbiB9IGZyb20gXCIuL21lbnUuanNcIjtcblxuaW1wb3J0IGhvbWUgZnJvbSBcIi4uL3BhZ2VzL2hvbWUuanNcIjtcbmltcG9ydCBhYm91dCBmcm9tIFwiLi4vcGFnZXMvYWJvdXQuanNcIjtcbmltcG9ydCBzb2NpYWwgZnJvbSBcIi4uL3BhZ2VzL3NvY2lhbC5qc1wiO1xuaW1wb3J0IGJ0cyBmcm9tIFwiLi4vcGFnZXMvYnRzLmpzXCI7XG5pbXBvcnQgbGF1bmNoZXMgZnJvbSBcIi4uL3BhZ2VzL2xhdW5jaGVzLmpzXCI7XG5pbXBvcnQgbGF1bmNoQ2FzZSBmcm9tIFwiLi4vcGFnZXMvbGF1bmNoQ2FzZS5qc1wiO1xuaW1wb3J0IGVycm9yIGZyb20gXCIuLi9wYWdlcy9lcnJvci5qc1wiO1xuXG5jb25zdCBQQUdFUyA9IHsgaG9tZSwgYWJvdXQsIHNvY2lhbCwgYnRzLCBsYXVuY2hlcywgXCJsYXVuY2gtdmlkZW9cIjogbGF1bmNoQ2FzZSwgZXJyb3IgfTtcbmNvbnN0IFRSQU5TSVRJT04gPSB7IGR1cmF0aW9uOiAxLjEsIGVhc2U6IFwiZWFzZS1wYXJhbGxheFwiIH07XG5jb25zdCBQUkVMT0FERVIgPSB7XG4gIGR1cmF0aW9uOiAwLjQ1LCAvLyBIb3cgbG9uZyB0aGUgYmxhY2sgb3ZlcmxheSB0YWtlcyB0byBmYWRlIG91dFxuICBlbnRlckF0OiAwLjE1LCAvLyBXaGVuIHRoZSBwYWdlJ3MgZW50ZXIgdGltZWxpbmUgc3RhcnRzIGR1cmluZyB0aGF0IGZhZGVcbn07XG5jb25zdCBybU1RID0gd2luZG93Lm1hdGNoTWVkaWEoXCIocHJlZmVycy1yZWR1Y2VkLW1vdGlvbjogcmVkdWNlKVwiKTtcbmxldCByZWR1Y2VkTW90aW9uID0gcm1NUS5tYXRjaGVzO1xubGV0IGluaXRpYWxpemVkID0gZmFsc2U7XG5sZXQgb25jZUZ1bmN0aW9uc0luaXRpYWxpemVkID0gZmFsc2U7XG5sZXQgaXNUcmFuc2l0aW9uaW5nID0gZmFsc2U7XG5sZXQgaW5jb21pbmdQYWdlID0gbnVsbDtcbmxldCBhY3RpdmVQYWdlID0gbnVsbDtcbmxldCBvdXRnb2luZ1dvcmsgPSBudWxsO1xuXG4vLyBDdXJzb3IgZmVlZGJhY2sgY2FuIGVuZCBiZWZvcmUgdGhlIHBhZ2UncyByZW1haW5pbmcgYW5pbWF0aW9ucyBmaW5pc2guXG5mdW5jdGlvbiBzZXRUcmFuc2l0aW9uQ3Vyc29yKGFjdGl2ZSkge1xuICBkb2N1bWVudC5kb2N1bWVudEVsZW1lbnQuY2xhc3NMaXN0LnRvZ2dsZShcImlzLXRyYW5zaXRpb25pbmdcIiwgYWN0aXZlKTtcbn1cblxuZnVuY3Rpb24gc2V0VHJhbnNpdGlvbmluZyhhY3RpdmUpIHtcbiAgaXNUcmFuc2l0aW9uaW5nID0gYWN0aXZlO1xuICBzZXRUcmFuc2l0aW9uQ3Vyc29yKGFjdGl2ZSk7XG59XG5cbmNvbnN0IHVwZGF0ZU1vdGlvbiA9IChldmVudCkgPT4geyByZWR1Y2VkTW90aW9uID0gZXZlbnQubWF0Y2hlczsgfTtcbmlmIChybU1RLmFkZEV2ZW50TGlzdGVuZXIpIHJtTVEuYWRkRXZlbnRMaXN0ZW5lcihcImNoYW5nZVwiLCB1cGRhdGVNb3Rpb24pO1xuZWxzZSBybU1RLmFkZExpc3RlbmVyPy4odXBkYXRlTW90aW9uKTtcblxud2luZG93LnBhZ2VDbGVhbnVwRnVuY3Rpb25zID0gd2luZG93LnBhZ2VDbGVhbnVwRnVuY3Rpb25zIHx8IG5ldyBTZXQoKTtcbndpbmRvdy5wYWdlU3VzcGVuZEZ1bmN0aW9ucyA9IHdpbmRvdy5wYWdlU3VzcGVuZEZ1bmN0aW9ucyB8fCBuZXcgU2V0KCk7XG5jb25zdCBnZXRUcmlnZ2VycyA9ICgpID0+IHR5cGVvZiBTY3JvbGxUcmlnZ2VyID09PSBcInVuZGVmaW5lZFwiID8gW10gOiBTY3JvbGxUcmlnZ2VyLmdldEFsbCgpO1xuY29uc3QgcmVmcmVzaFNjcm9sbCA9ICgpID0+IHtcbiAgbGVuaXM/LnJlc2l6ZSgpO1xuICBpZiAodHlwZW9mIFNjcm9sbFRyaWdnZXIgIT09IFwidW5kZWZpbmVkXCIpIFNjcm9sbFRyaWdnZXIucmVmcmVzaCgpO1xufTtcbmNvbnN0IHJlZ2lzdGVyQ2xlYW51cCA9IChjbGVhbnVwKSA9PiB7XG4gIGlmICh0eXBlb2YgY2xlYW51cCA9PT0gXCJmdW5jdGlvblwiKSB3aW5kb3cucGFnZUNsZWFudXBGdW5jdGlvbnMuYWRkKGNsZWFudXApO1xufTtcbmNvbnN0IHNhZmVseVJ1biA9IChjYWxsYmFja3MpID0+IGNhbGxiYWNrcy5mb3JFYWNoKChmbikgPT4ge1xuICB0cnkgeyBmbigpOyB9IGNhdGNoIChlcnJvcikgeyBjb25zb2xlLndhcm4oXCJQYWdlIGNsZWFudXAgZmFpbGVkOlwiLCBlcnJvcik7IH1cbn0pO1xuXG4vLyBGVU5DVElPTiBSRUdJU1RSWSDigJQgdGhlIHNhbWUgdGhyZWUgc3RhZ2VzIGFzIHRoZSBPc21vIGJvaWxlcnBsYXRlLlxuZnVuY3Rpb24gaW5pdE9uY2VGdW5jdGlvbnMoKSB7XG4gIGluaXRMZW5pcygpO1xuICBpZiAob25jZUZ1bmN0aW9uc0luaXRpYWxpemVkKSByZXR1cm47XG4gIG9uY2VGdW5jdGlvbnNJbml0aWFsaXplZCA9IHRydWU7XG5cbiAgLy8gRG9jdW1lbnQtbGV2ZWwgbGlzdGVuZXJzIGJlbG9uZyBoZXJlLCBvbmNlIGZvciB0aGUgd2hvbGUgdmlzaXQuXG4gIGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoXCJjbGlja1wiLCAoZXZlbnQpID0+IHtcbiAgICBpZiAoZXZlbnQudGFyZ2V0LmNsb3Nlc3Q/LihcIltkYXRhLWxhdW5jaC1jYXJkXVwiKSkgcmVxdWVzdFNvdW5kT25OZXh0TG9hZCgpO1xuICB9KTtcbn1cbmZ1bmN0aW9uIGluaXRCZWZvcmVFbnRlckZ1bmN0aW9ucyhkYXRhLCBpc0ZpcnN0TG9hZCA9IGZhbHNlKSB7XG4gIGNvbnN0IGNvbnRhaW5lciA9IGRhdGEubmV4dC5jb250YWluZXI7XG4gIGNvbnN0IHBhZ2UgPSBQQUdFU1tkYXRhLm5leHQubmFtZXNwYWNlXSB8fCBudWxsO1xuICBjb25zdCBvcHRpb25zID0geyBpc0ZpcnN0TG9hZCwgcmVkdWNlZE1vdGlvbiwgc3RhdGU6IHt9IH07XG4gIGNvbnN0IGNvbnRleHQgPSBnc2FwLmNvbnRleHQoKCkgPT4geyB9LCBjb250YWluZXIpO1xuXG4gIGluY29taW5nUGFnZSA9IHsgY29udGFpbmVyLCBwYWdlLCBvcHRpb25zLCBjb250ZXh0IH07XG5cbiAgY29udGV4dC5hZGQoKCkgPT4ge1xuICAgIGluaXREaXNwbGF5Q291bnQoY29udGFpbmVyKTtcbiAgICByZWdpc3RlckNsZWFudXAoXG4gICAgICBwYWdlPy5pbml0QmVmb3JlRW50ZXI/Lihjb250YWluZXIsIG9wdGlvbnMpXG4gICAgKTtcbiAgICBvcHRpb25zLnN0YXRlLmVudGVyVGV4dCA9IHByZXBhcmVFbnRlclRleHQoY29udGFpbmVyLCBvcHRpb25zKTtcbiAgICBvcHRpb25zLnN0YXRlLmVudGVySWNvbnMgPSBwcmVwYXJlRW50ZXJJY29ucyhjb250YWluZXIsIG9wdGlvbnMpO1xuICAgIHJlZ2lzdGVyQ2xlYW51cChcbiAgICAgIHBhZ2U/LnNldEluaXRpYWxTdGF0ZXM/Lihjb250YWluZXIsIG9wdGlvbnMpXG4gICAgKTtcbiAgfSk7XG5cbiAgYXBwbHlUaGVtZUZyb20oY29udGFpbmVyKTtcbn1cblxuZnVuY3Rpb24gaW5pdEFmdGVyRW50ZXJGdW5jdGlvbnMoc3RhdGUpIHtcbiAgY29uc3QgeyBjb250YWluZXIsIHBhZ2UsIG9wdGlvbnMsIGNvbnRleHQgfSA9IHN0YXRlO1xuICBjb250ZXh0LmFkZCgoKSA9PiB7XG4gICAgaW5pdFNwbGl0VGV4dChjb250YWluZXIpO1xuICAgIGluaXRTcGxpdFRleHRTY3JvbGxSZXZlYWwoY29udGFpbmVyKTtcbiAgICAvLyBkb2N1bWVudCBpbmNsdWRlcyB0aGUgcGVyc2lzdGVudCBuYXYvZm9vdGVyL2N1cnNvci4gVGhlIG9sZCBjb250YWluZXIgaGFzXG4gICAgLy8gYWxyZWFkeSBiZWVuIHJlbW92ZWQgYW5kIGNsZWFuZWQgdXAsIHNvIGl0IGNhbm5vdCBiZSBpbml0aWFsaXplZCB0d2ljZS5cbiAgICBpbml0QmFzaWNGdW5jdGlvbnMoZG9jdW1lbnQpO1xuICAgIGluaXRTY3JvbGxUcmlnZ2VyQW5pbWF0aW9ucyhkb2N1bWVudCk7XG4gICAgaW5pdE1lbnUoZG9jdW1lbnQpO1xuICAgIHJlZ2lzdGVyQ2xlYW51cChwYWdlPy5pbml0Py4oY29udGFpbmVyLCBvcHRpb25zKSk7XG4gICAgb2JzZXJ2ZVBhZ2VTaXplKGNvbnRhaW5lcik7XG4gIH0pO1xufVxuXG4vLyBQQUdFIFRSQU5TSVRJT05TIOKAlCBPc21vJ3Mgb3ZlcmxhcCB3aXRoIGEgMC45NyBzY2FsZSBvbiB0aGUgb3V0Z29pbmcgcGFnZS5cbmZ1bmN0aW9uIHJ1blBhZ2VPbmNlQW5pbWF0aW9uKG5leHQpIHtcbiAgcmV0dXJuIGdzYXAudGltZWxpbmUoKS5jYWxsKHJlc2V0UGFnZSwgW25leHRdLCAwKTtcbn1cblxuZnVuY3Rpb24gcnVuUGFnZUxlYXZlQW5pbWF0aW9uKGN1cnJlbnQpIHtcbiAgY29uc3Qgd3JhcCA9IGRvY3VtZW50LnF1ZXJ5U2VsZWN0b3IoXCJbZGF0YS10cmFuc2l0aW9uLXdyYXBdXCIpO1xuICBjb25zdCBkYXJrID0gd3JhcD8ucXVlcnlTZWxlY3RvcihcIltkYXRhLXRyYW5zaXRpb24tZGFya11cIik7XG4gIGNvbnN0IHRsID0gZ3NhcC50aW1lbGluZSh7IG9uQ29tcGxldGU6ICgpID0+IGN1cnJlbnQucmVtb3ZlKCkgfSk7XG4gIGlmIChyZWR1Y2VkTW90aW9uKSByZXR1cm4gdGwuc2V0KGN1cnJlbnQsIHsgYXV0b0FscGhhOiAwIH0pO1xuXG4gIGlmICh3cmFwKSB0bC5zZXQod3JhcCwgeyB6SW5kZXg6IDIgfSwgMCk7XG4gIGlmIChkYXJrKSB0bC5mcm9tVG8oZGFyaywgeyBhdXRvQWxwaGE6IDAgfSwge1xuICAgIGF1dG9BbHBoYTogMC44LCBkdXJhdGlvbjogVFJBTlNJVElPTi5kdXJhdGlvbiwgZWFzZTogVFJBTlNJVElPTi5lYXNlLFxuICB9LCAwKTtcbiAgdGwuZnJvbVRvKGN1cnJlbnQsIHsgeTogXCIwdmhcIiwgc2NhbGU6IDEgfSwge1xuICAgIHk6IFwiLTI1dmhcIiwgc2NhbGU6IDAuOTcsIGR1cmF0aW9uOiBUUkFOU0lUSU9OLmR1cmF0aW9uLCBlYXNlOiBUUkFOU0lUSU9OLmVhc2UsXG4gIH0sIDApO1xuICBpZiAoZGFyaykgdGwuc2V0KGRhcmssIHsgYXV0b0FscGhhOiAwIH0pO1xuICByZXR1cm4gdGw7XG59XG5cbi8vIFBhZ2Utb3duZWQgY2hvcmVvZ3JhcGh5LiBCdWlsZCBvbmNlIHBlciB2aXNpdCwgaW4gdGhlIHBhZ2UncyBHU0FQIGNvbnRleHQuXG4vLyBBIG5ldyBjb250YWluZXIgZ2V0cyBhIG5ldyBzdGF0ZSwgc28gcmV0dXJuaW5nIHRvIGEgcGFnZSBwbGF5cyBpdCBhZ2Fpbi5cbmZ1bmN0aW9uIGNyZWF0ZVBhZ2VFbnRlckFuaW1hdGlvbihzdGF0ZSkge1xuICBpZiAoIXN0YXRlIHx8IHN0YXRlLmVudGVyU3RhcnRlZCkgcmV0dXJuIG51bGw7XG4gIHN0YXRlLmVudGVyU3RhcnRlZCA9IHRydWU7XG4gIHN0YXRlLm9wdGlvbnMucmVkdWNlZE1vdGlvbiA9IHJlZHVjZWRNb3Rpb247XG4gIGxldCBhbmltYXRpb247XG4gIHN0YXRlLmNvbnRleHQuYWRkKCgpID0+IHtcbiAgICBjb25zdCBlbnRyaWVzID0gc3RhdGUub3B0aW9ucy5zdGF0ZS5lbnRlclRleHQ7XG4gICAgLy8gQnVpbGQgb25jZSBiZWZvcmUgZW50ZXIoKSwgc28gcGFnZSBjaG9yZW9ncmFwaHkgY2FuIHJlYWQgd29yZCB0aW1pbmdzLlxuICAgIGVudHJpZXMuZm9yRWFjaCgoZW50cnkpID0+IHtcbiAgICAgIGVudHJ5LmFuaW1hdGlvbiA9IGFuaW1hdGVXb3JkQ2hhcnMoZW50cnkuc3BsaXQsIGVudHJ5LmFuaW1hdGlvbk9wdGlvbnMpO1xuICAgIH0pO1xuICAgIGFuaW1hdGlvbiA9IHN0YXRlLnBhZ2U/LmVudGVyPy4oc3RhdGUuY29udGFpbmVyLCBzdGF0ZS5vcHRpb25zKSB8fCBnc2FwLnRpbWVsaW5lKCk7XG4gICAgLy8gQSBwYWdlIGNhbiByZXBvc2l0aW9uIFwidGV4dFwiIGluIGl0cyBvd24gdGltZWxpbmUuIEFsbCBvdGhlciBwYWdlcyB1c2UgdGhpcyBkZWZhdWx0LlxuICAgIGlmICghKFwidGV4dFwiIGluIGFuaW1hdGlvbi5sYWJlbHMpKSB7XG4gICAgICBhbmltYXRpb24uYWRkTGFiZWwoXCJ0ZXh0XCIsIHN0YXRlLm9wdGlvbnMuaXNGaXJzdExvYWQgPyAwIDogMC40KTtcbiAgICB9XG4gICAgZW50cmllcy5mb3JFYWNoKCh7IGFuaW1hdGlvbjogdGV4dEFuaW1hdGlvbiwgZGVsYXkgfSkgPT4ge1xuICAgICAgYW5pbWF0aW9uLmFkZCh0ZXh0QW5pbWF0aW9uLCBgdGV4dCs9JHtkZWxheX1gKTtcbiAgICB9KTtcbiAgICBhZGRFbnRlckljb25BbmltYXRpb25zKGFuaW1hdGlvbiwgc3RhdGUub3B0aW9ucy5zdGF0ZS5lbnRlckljb25zLCBzdGF0ZS5vcHRpb25zKTtcbiAgfSk7XG4gIGlmIChyZWR1Y2VkTW90aW9uKSBhbmltYXRpb24/LnRvdGFsUHJvZ3Jlc3M/LigxKTtcbiAgcmV0dXJuIGFuaW1hdGlvbjtcbn1cblxuZnVuY3Rpb24gcnVuUGFnZUVudGVyQW5pbWF0aW9uKG5leHQpIHtcbiAgY29uc3QgdGwgPSBnc2FwLnRpbWVsaW5lKCk7XG4gIGlmIChyZWR1Y2VkTW90aW9uKSByZXR1cm4gdGwuc2V0KG5leHQsIHtcbiAgICBhdXRvQWxwaGE6IDEsXG4gICAgb25Db21wbGV0ZTogKCkgPT4gc2V0VHJhbnNpdGlvbkN1cnNvcihmYWxzZSksXG4gIH0pO1xuICB0bC5zZXQobmV4dCwgeyB6SW5kZXg6IDMgfSwgMCk7XG4gIHRsLmZyb21UbyhuZXh0LCB7IHk6IFwiMTAwdmhcIiB9LCB7XG4gICAgeTogXCIwdmhcIiwgZHVyYXRpb246IFRSQU5TSVRJT04uZHVyYXRpb24sIGVhc2U6IFRSQU5TSVRJT04uZWFzZSxcbiAgICBvbkNvbXBsZXRlOiAoKSA9PiBzZXRUcmFuc2l0aW9uQ3Vyc29yKGZhbHNlKSxcbiAgfSwgMCk7XG4gIGNvbnN0IHBhZ2VBbmltYXRpb24gPSBjcmVhdGVQYWdlRW50ZXJBbmltYXRpb24oaW5jb21pbmdQYWdlKTtcbiAgaWYgKHBhZ2VBbmltYXRpb24pIHRsLmFkZChwYWdlQW5pbWF0aW9uLCAwKTtcbiAgcmV0dXJuIHRsO1xufVxuXG5mdW5jdGlvbiBkZWZhdWx0SW50cm8oY29udGFpbmVyKSB7XG4gIGNvbnN0IHRsID0gZ3NhcC50aW1lbGluZSh7IGRlZmF1bHRzOiB7IGVhc2U6IFwiZWFzZS10cmFuc2l0aW9uXCIgfSB9KTtcbiAgY29uc3QgaXRlbXMgPSBjb250YWluZXIucXVlcnlTZWxlY3RvckFsbChcIltkYXRhLWFuaW1hdGVdOm5vdChbZGF0YS1lbnRlcl0pXCIpO1xuICBpZiAoaXRlbXMubGVuZ3RoKSB0bC5mcm9tVG8oaXRlbXMsIHsgYXV0b0FscGhhOiAwLCB5OiAyNCB9LCB7XG4gICAgYXV0b0FscGhhOiAxLCB5OiAwLCBkdXJhdGlvbjogVElNSU5HLnNsb3csIHN0YWdnZXI6IDAuMDYsXG4gICAgY2xlYXJQcm9wczogXCJ0cmFuc2Zvcm1cIixcbiAgfSk7XG4gIHJldHVybiB0bDtcbn1cblxuZnVuY3Rpb24gcGxheUludHJvKHN0YXRlKSB7XG4gIGxldCBhbmltYXRpb247XG4gIHN0YXRlLmNvbnRleHQuYWRkKCgpID0+IHtcbiAgICBhbmltYXRpb24gPSBzdGF0ZS5wYWdlPy5pbnRybz8uKHN0YXRlLmNvbnRhaW5lciwgc3RhdGUub3B0aW9ucyk7XG4gIH0pO1xuICBpZiAoc3RhdGUub3B0aW9ucy5yZWR1Y2VkTW90aW9uKSBhbmltYXRpb24/LnByb2dyZXNzPy4oMSk7XG4gIHJldHVybiBhbmltYXRpb247XG59XG5cbi8vIFN1c3BlbmQgd2l0aG91dCByZXZlcnRpbmcgdmlzaWJsZSBzdHlsZXM7IGRlc3Ryb3kgb25seSBhZnRlciBpdCBpcyBjb3ZlcmVkLlxuZnVuY3Rpb24gcGFya091dGdvaW5nV29yayhjb250YWluZXIpIHtcbiAgb3V0Z29pbmdXb3JrID0ge1xuICAgIGNsZWFudXBzOiBbLi4ud2luZG93LnBhZ2VDbGVhbnVwRnVuY3Rpb25zXSxcbiAgICB0cmlnZ2VyczogZ2V0VHJpZ2dlcnMoKSxcbiAgICBjb250ZXh0OiBhY3RpdmVQYWdlPy5jb250ZXh0LFxuICB9O1xuICB3aW5kb3cucGFnZUNsZWFudXBGdW5jdGlvbnMuY2xlYXIoKTtcbiAgY29uc3Qgc3VzcGVuZCA9IFsuLi53aW5kb3cucGFnZVN1c3BlbmRGdW5jdGlvbnNdO1xuICB3aW5kb3cucGFnZVN1c3BlbmRGdW5jdGlvbnMuY2xlYXIoKTtcbiAgb3V0Z29pbmdXb3JrLnRyaWdnZXJzLmZvckVhY2goKHRyaWdnZXIpID0+IHRyaWdnZXIuZGlzYWJsZShmYWxzZSkpO1xuICBhY3RpdmVQYWdlPy5jb250ZXh0LmdldFR3ZWVucygpLmZvckVhY2goKHR3ZWVuKSA9PiB0d2Vlbi5wYXVzZSgpKTtcbiAgc2FmZWx5UnVuKHN1c3BlbmQpO1xuICBjb250YWluZXIucXVlcnlTZWxlY3RvckFsbChcInZpZGVvXCIpLmZvckVhY2goKHZpZGVvKSA9PiB2aWRlby5wYXVzZSgpKTtcbn1cblxuZnVuY3Rpb24gZGVzdHJveU91dGdvaW5nV29yaygpIHtcbiAgaWYgKCFvdXRnb2luZ1dvcmspIHJldHVybjtcbiAgY29uc3Qgd29yayA9IG91dGdvaW5nV29yaztcbiAgb3V0Z29pbmdXb3JrID0gbnVsbDtcbiAgc2FmZWx5UnVuKHdvcmsuY2xlYW51cHMpO1xuICB3b3JrLnRyaWdnZXJzLmZvckVhY2goKHRyaWdnZXIpID0+IHRyaWdnZXIua2lsbCgpKTtcbiAgd29yay5jb250ZXh0Py5yZXZlcnQoKTtcbn1cblxuZnVuY3Rpb24gcmVzZXRQYWdlKGNvbnRhaW5lcikge1xuICAvLyBDbGVhciBvbmx5IHRyYW5zaXRpb24tb3duZWQgcHJvcGVydGllczsgcHJlc2VydmUgcGFnZS1zcGVjaWZpYyBzdHlsZXMuXG4gIGdzYXAuc2V0KGNvbnRhaW5lciwgeyBjbGVhclByb3BzOiBcInBvc2l0aW9uLHRvcCxsZWZ0LHJpZ2h0LHpJbmRleCx0cmFuc2Zvcm1cIiB9KTtcbiAgd2luZG93LnNjcm9sbFRvKDAsIDApO1xuICBsZW5pcz8uc2Nyb2xsVG8oMCwgeyBpbW1lZGlhdGU6IHRydWUsIGZvcmNlOiB0cnVlIH0pO1xufVxuXG5mdW5jdGlvbiBydW5QcmVsb2FkZXJBbmltYXRpb24oc3RhdGUpIHtcbiAgY29uc3QgcHJlbG9hZGVyID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcihcIltkYXRhLXByZWxvYWRlcl1cIik7XG5cbiAgY29uc3QgcmV2ZWFsUGFnZSA9ICgpID0+IHtcbiAgICBwcmVsb2FkZXI/LnJlbW92ZSgpO1xuICAgIGxlbmlzPy5zdGFydCgpO1xuICAgIHNldFRyYW5zaXRpb25DdXJzb3IoZmFsc2UpO1xuICB9O1xuXG4gIC8vIFNob3cgdGhlIHBhZ2UgaW1tZWRpYXRlbHkgaWYgbW90aW9uIGlzIHJlZHVjZWQgb3IgdGhlIG92ZXJsYXkgaXMgYWJzZW50LlxuICBpZiAoIXByZWxvYWRlciB8fCByZWR1Y2VkTW90aW9uKSB7XG4gICAgcmV2ZWFsUGFnZSgpO1xuICAgIHJldHVybiBjcmVhdGVQYWdlRW50ZXJBbmltYXRpb24oc3RhdGUpO1xuICB9XG5cbiAgY29uc3QgdGwgPSBnc2FwLnRpbWVsaW5lKCk7XG5cbiAgdGwudG8ocHJlbG9hZGVyLCB7XG4gICAgYXV0b0FscGhhOiAwLFxuICAgIGR1cmF0aW9uOiBQUkVMT0FERVIuZHVyYXRpb24sXG4gICAgZWFzZTogXCJlYXNlLWZhZGVcIixcbiAgICBvbkNvbXBsZXRlOiByZXZlYWxQYWdlLFxuICB9LCAwKTtcblxuICBjb25zdCBwYWdlQW5pbWF0aW9uID0gY3JlYXRlUGFnZUVudGVyQW5pbWF0aW9uKHN0YXRlKTtcblxuICBpZiAocGFnZUFuaW1hdGlvbikge1xuICAgIHRsLmFkZChwYWdlQW5pbWF0aW9uLCBQUkVMT0FERVIuZW50ZXJBdCk7XG4gIH1cblxuICByZXR1cm4gdGw7XG59XG5cbmFzeW5jIGZ1bmN0aW9uIGZpbmlzaFBhZ2UoZGF0YSwgeyBmaXJzdExvYWQgPSBmYWxzZSB9ID0ge30pIHtcbiAgY29uc3Qgc3RhdGUgPSBpbmNvbWluZ1BhZ2U7XG4gIHJlc2V0UGFnZShzdGF0ZS5jb250YWluZXIpO1xuICBpZiAoIWZpcnN0TG9hZCkgcmVzZXRXZWJmbG93KGRhdGEpO1xuICBpbml0QWZ0ZXJFbnRlckZ1bmN0aW9ucyhzdGF0ZSk7XG4gIGFjdGl2ZVBhZ2UgPSBzdGF0ZTtcbiAgLy8gTWVhc3VyZSBvbmx5IGFmdGVyIHRoZSBvbGQgcGFnZSBpcyBnb25lIGFuZCB0aGUgbmV3IG9uZSBpcyBpbiBub3JtYWwgZmxvdy5cbiAgcmVmcmVzaFNjcm9sbCgpO1xuICBpZiAoZmlyc3RMb2FkKSB7XG4gICAgYXdhaXQgcnVuUHJlbG9hZGVyQW5pbWF0aW9uKHN0YXRlKTtcbiAgfSBlbHNlIHtcbiAgICBsZW5pcz8uc3RhcnQoKTtcbiAgICBzZXRUcmFuc2l0aW9uQ3Vyc29yKGZhbHNlKTtcbiAgICBhd2FpdCBjcmVhdGVQYWdlRW50ZXJBbmltYXRpb24oc3RhdGUpO1xuICB9XG4gIGF3YWl0IHBsYXlJbnRybyhzdGF0ZSk7XG4gIHNldFRyYW5zaXRpb25pbmcoZmFsc2UpO1xufVxuXG5mdW5jdGlvbiBvYnNlcnZlUGFnZVNpemUoY29udGFpbmVyKSB7XG4gIGlmICh0eXBlb2YgUmVzaXplT2JzZXJ2ZXIgPT09IFwidW5kZWZpbmVkXCIpIHJldHVybjtcbiAgbGV0IHRpbWVyO1xuICBsZXQgbGFzdFdpZHRoO1xuICBsZXQgbGFzdEhlaWdodDtcbiAgY29uc3Qgb2JzZXJ2ZXIgPSBuZXcgUmVzaXplT2JzZXJ2ZXIoKFtlbnRyeV0pID0+IHtcbiAgICBjb25zdCB7IHdpZHRoLCBoZWlnaHQgfSA9IGVudHJ5LmNvbnRlbnRSZWN0O1xuICAgIGNvbnN0IGNoYW5nZWQgPSBsYXN0V2lkdGggIT09IHVuZGVmaW5lZCAmJiAod2lkdGggIT09IGxhc3RXaWR0aCB8fCBoZWlnaHQgIT09IGxhc3RIZWlnaHQpO1xuICAgIGxhc3RXaWR0aCA9IHdpZHRoO1xuICAgIGxhc3RIZWlnaHQgPSBoZWlnaHQ7XG4gICAgaWYgKCFjaGFuZ2VkKSByZXR1cm47XG4gICAgY2xlYXJUaW1lb3V0KHRpbWVyKTtcbiAgICB0aW1lciA9IHNldFRpbWVvdXQoKCkgPT4ge1xuICAgICAgaWYgKCFpc1RyYW5zaXRpb25pbmcgJiYgY29udGFpbmVyLmlzQ29ubmVjdGVkKSByZWZyZXNoU2Nyb2xsKCk7XG4gICAgfSwgMTUwKTtcbiAgfSk7XG4gIG9ic2VydmVyLm9ic2VydmUoY29udGFpbmVyKTtcbiAgY29uc3Qgc3RvcCA9ICgpID0+IHsgY2xlYXJUaW1lb3V0KHRpbWVyKTsgb2JzZXJ2ZXIuZGlzY29ubmVjdCgpOyB9O1xuICB3aW5kb3cucGFnZVN1c3BlbmRGdW5jdGlvbnMuYWRkKHN0b3ApO1xuICByZWdpc3RlckNsZWFudXAoc3RvcCk7XG59XG5cbmNvbnN0IHRoZW1lQ29uZmlnID0ge1xuICBsaWdodDogeyBuYXY6IFwiZGFya1wiLCB0cmFuc2l0aW9uOiBcImxpZ2h0XCIgfSxcbiAgZGFyazogeyBuYXY6IFwibGlnaHRcIiwgdHJhbnNpdGlvbjogXCJkYXJrXCIgfSxcbn07XG5mdW5jdGlvbiBhcHBseVRoZW1lRnJvbShjb250YWluZXIpIHtcbiAgLy8gRXhpc3RpbmcgU2hvcnRzY3V0IHBhZ2VzIHdpdGhvdXQgdGhpcyBvcHRpb25hbCBPc21vIGF0dHJpYnV0ZSBrZWVwIHRoZWlyIHRoZW1lLlxuICBjb25zdCB0aGVtZSA9IGNvbnRhaW5lci5kYXRhc2V0LnBhZ2VUaGVtZTtcbiAgaWYgKCF0aGVtZSkgcmV0dXJuO1xuICBjb25zdCBjb25maWcgPSB0aGVtZUNvbmZpZ1t0aGVtZV0gfHwgdGhlbWVDb25maWcubGlnaHQ7XG4gIGRvY3VtZW50LmJvZHkuZGF0YXNldC5wYWdlVGhlbWUgPSB0aGVtZTtcbiAgY29uc3QgbmF2ID0gZG9jdW1lbnQucXVlcnlTZWxlY3RvcihcIltkYXRhLXRoZW1lLW5hdl1cIik7XG4gIGNvbnN0IHRyYW5zaXRpb24gPSBkb2N1bWVudC5xdWVyeVNlbGVjdG9yKFwiW2RhdGEtdGhlbWUtdHJhbnNpdGlvbl1cIik7XG4gIGlmIChuYXYpIG5hdi5kYXRhc2V0LnRoZW1lTmF2ID0gY29uZmlnLm5hdjtcbiAgaWYgKHRyYW5zaXRpb24pIHRyYW5zaXRpb24uZGF0YXNldC50aGVtZVRyYW5zaXRpb24gPSBjb25maWcudHJhbnNpdGlvbjtcbn1cblxuZnVuY3Rpb24gcmVzZXRXZWJmbG93KGRhdGEpIHtcbiAgY29uc3QgZG9tID0gbmV3IERPTVBhcnNlcigpLnBhcnNlRnJvbVN0cmluZyhkYXRhLm5leHQuaHRtbCwgXCJ0ZXh0L2h0bWxcIik7XG4gIGZvciAoY29uc3QgW3RhcmdldCwgc291cmNlLCBhdHRyaWJ1dGVdIG9mIFtcbiAgICBbZG9jdW1lbnQuZG9jdW1lbnRFbGVtZW50LCBkb20uZG9jdW1lbnRFbGVtZW50LCBcImRhdGEtd2YtcGFnZVwiXSxcbiAgICBbZG9jdW1lbnQuYm9keSwgZG9tLmJvZHksIFwiZGF0YS1wYWdlLXR5cGVcIl0sXG4gIF0pIHtcbiAgICBjb25zdCB2YWx1ZSA9IHNvdXJjZS5nZXRBdHRyaWJ1dGUoYXR0cmlidXRlKTtcbiAgICBpZiAodmFsdWUgPT09IG51bGwpIHRhcmdldC5yZW1vdmVBdHRyaWJ1dGUoYXR0cmlidXRlKTtcbiAgICBlbHNlIHRhcmdldC5zZXRBdHRyaWJ1dGUoYXR0cmlidXRlLCB2YWx1ZSk7XG4gIH1cbiAgd2luZG93LldlYmZsb3c/LmRlc3Ryb3k/LigpO1xuICB3aW5kb3cuV2ViZmxvdz8ucmVhZHk/LigpO1xuICB3aW5kb3cuV2ViZmxvdz8ucmVxdWlyZT8uKFwiaXgyXCIpPy5pbml0Py4oKTtcblxuICAvLyBQcmVzZXJ2ZSBPc21vJ3MgbmF2IHVwZGF0ZSBob29rIGZvciBwZXJzaXN0ZW50IG5hdmlnYXRpb24uXG4gIGNvbnN0IG5leHROb2RlcyA9IGRvbS5xdWVyeVNlbGVjdG9yQWxsKFwiW2RhdGEtbmF2XSBbZGF0YS1iYXJiYS11cGRhdGVdLCBuYXYgW2RhdGEtYmFyYmEtdXBkYXRlXVwiKTtcbiAgZG9jdW1lbnQucXVlcnlTZWxlY3RvckFsbChcIltkYXRhLW5hdl0gW2RhdGEtYmFyYmEtdXBkYXRlXSwgbmF2IFtkYXRhLWJhcmJhLXVwZGF0ZV1cIikuZm9yRWFjaCgoY3VycmVudCwgaW5kZXgpID0+IHtcbiAgICBjb25zdCBuZXh0ID0gbmV4dE5vZGVzW2luZGV4XTtcbiAgICBpZiAoIW5leHQpIHJldHVybjtcbiAgICBmb3IgKGNvbnN0IGF0dHJpYnV0ZSBvZiBbXCJjbGFzc1wiLCBcImFyaWEtY3VycmVudFwiXSkge1xuICAgICAgY29uc3QgdmFsdWUgPSBuZXh0LmdldEF0dHJpYnV0ZShhdHRyaWJ1dGUpO1xuICAgICAgaWYgKHZhbHVlID09PSBudWxsKSBjdXJyZW50LnJlbW92ZUF0dHJpYnV0ZShhdHRyaWJ1dGUpO1xuICAgICAgZWxzZSBjdXJyZW50LnNldEF0dHJpYnV0ZShhdHRyaWJ1dGUsIHZhbHVlKTtcbiAgICB9XG4gIH0pO1xuICBkb2N1bWVudC5xdWVyeVNlbGVjdG9yQWxsKFwiYVtocmVmXVwiKS5mb3JFYWNoKChsaW5rKSA9PiB7XG4gICAgY29uc3QgdXJsID0gbmV3IFVSTChsaW5rLmhyZWYsIGxvY2F0aW9uLmhyZWYpO1xuICAgIGNvbnN0IGN1cnJlbnQgPSB1cmwub3JpZ2luID09PSBsb2NhdGlvbi5vcmlnaW4gJiYgdXJsLnBhdGhuYW1lID09PSBsb2NhdGlvbi5wYXRobmFtZTtcbiAgICBsaW5rLmNsYXNzTGlzdC50b2dnbGUoXCJ3LS1jdXJyZW50XCIsIGN1cnJlbnQpO1xuICB9KTtcbn1cblxuZXhwb3J0IGZ1bmN0aW9uIGluaXRQYWdlVHJhbnNpdGlvbnMoKSB7XG4gIGlmIChpbml0aWFsaXplZCkgcmV0dXJuO1xuICBpbml0aWFsaXplZCA9IHRydWU7XG4gIGhpc3Rvcnkuc2Nyb2xsUmVzdG9yYXRpb24gPSBcIm1hbnVhbFwiO1xuXG4gIGJhcmJhLmluaXQoe1xuICAgIGRlYnVnOiBmYWxzZSxcbiAgICB0aW1lb3V0OiA3MDAwLFxuICAgIHByZXZlbnRSdW5uaW5nOiB0cnVlLFxuICAgIHRyYW5zaXRpb25zOiBbe1xuICAgICAgbmFtZTogXCJkZWZhdWx0XCIsXG4gICAgICBzeW5jOiB0cnVlLFxuICAgICAgYXN5bmMgb25jZShkYXRhKSB7XG4gICAgICAgIHNldFRyYW5zaXRpb25pbmcodHJ1ZSk7XG4gICAgICAgIGluaXRPbmNlRnVuY3Rpb25zKCk7XG4gICAgICAgIGxlbmlzPy5zdG9wKCk7XG4gICAgICAgIGluaXRCZWZvcmVFbnRlckZ1bmN0aW9ucyhkYXRhLCB0cnVlKTtcbiAgICAgICAgYXdhaXQgcnVuUGFnZU9uY2VBbmltYXRpb24oZGF0YS5uZXh0LmNvbnRhaW5lcik7XG4gICAgICAgIGF3YWl0IGZpbmlzaFBhZ2UoZGF0YSwgeyBmaXJzdExvYWQ6IHRydWUgfSk7XG4gICAgICB9LFxuICAgICAgYmVmb3JlTGVhdmUoZGF0YSkge1xuICAgICAgICBzZXRUcmFuc2l0aW9uaW5nKHRydWUpO1xuICAgICAgICBsZW5pcz8uc3RvcCgpO1xuICAgICAgICByZXNldE1lbnVGb3JOYXZpZ2F0aW9uKCk7XG4gICAgICAgIHBhcmtPdXRnb2luZ1dvcmsoZGF0YS5jdXJyZW50LmNvbnRhaW5lcik7XG4gICAgICB9LFxuICAgICAgYmVmb3JlRW50ZXIoZGF0YSkge1xuICAgICAgICBnc2FwLnNldChkYXRhLm5leHQuY29udGFpbmVyLCB7IHBvc2l0aW9uOiBcImZpeGVkXCIsIHRvcDogMCwgbGVmdDogMCwgcmlnaHQ6IDAsIHpJbmRleDogMyB9KTtcbiAgICAgICAgaW5pdEJlZm9yZUVudGVyRnVuY3Rpb25zKGRhdGEpO1xuICAgICAgfSxcbiAgICAgIGxlYXZlOiAoZGF0YSkgPT4gcnVuUGFnZUxlYXZlQW5pbWF0aW9uKGRhdGEuY3VycmVudC5jb250YWluZXIpLFxuICAgICAgZW50ZXI6IChkYXRhKSA9PiBydW5QYWdlRW50ZXJBbmltYXRpb24oZGF0YS5uZXh0LmNvbnRhaW5lciksXG4gICAgICBhZnRlckxlYXZlOiBkZXN0cm95T3V0Z29pbmdXb3JrLFxuICAgICAgLy8gV2l0aCBzeW5jOnRydWUsIGJvdGggYW5pbWF0aW9ucyBmaW5pc2ggYmVmb3JlIGFmdGVyTGVhdmUvYWZ0ZXJFbnRlci5cbiAgICAgIGFmdGVyRW50ZXI6IChkYXRhKSA9PiBmaW5pc2hQYWdlKGRhdGEpLFxuICAgIH1dLFxuICB9KTtcbn1cbiIsIi8vID09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09IC8vXG4vLyBNQUlOLkpTIOKAlCBFbnRyeSBQb2ludFxuLy8gPT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0gLy9cblxuaW1wb3J0IFwiLi91dGlscy9jb25maWdcIjtcbmltcG9ydCB7IGluaXRQYWdlVHJhbnNpdGlvbnMgfSBmcm9tIFwiLi9jb21wb25lbnRzL3RyYW5zaXRpb25zLmpzXCI7XG4vLyBBdCB0aGUgdmVyeSB0b3Agb2YgbWFpbi5qcywgYmVmb3JlIGFueXRoaW5nIGVsc2VcbmlmICgnc2Nyb2xsUmVzdG9yYXRpb24nIGluIGhpc3RvcnkpIHtcbiAgaGlzdG9yeS5zY3JvbGxSZXN0b3JhdGlvbiA9IFwibWFudWFsXCI7XG59XG53aW5kb3cuc2Nyb2xsVG8oMCwgMCk7XG5pbml0UGFnZVRyYW5zaXRpb25zKCk7XG4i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LFlBQVksTUFBTTtBQUNoQixlQUFLLElBQUksS0FBSyxLQUFLLFdBQVcsRUFBRSxVQUFVLFNBQVMsS0FBSyxHQUFHLE1BQU0sR0FBRyxPQUFPLEdBQUcsUUFBUSxFQUFFLENBQUM7QUFDekYsbUNBQXlCLElBQUk7QUFBQSxRQUMvQjtBQUFBLFFBQ0EsT0FBTyxDQUFDLFNBQVMsc0JBQXNCLEtBQUssUUFBUSxTQUFTO0FBQUEsUUFDN0QsT0FBTyxDQUFDLFNBQVMsc0JBQXNCLEtBQUssS0FBSyxTQUFTO0FBQUEsUUFDMUQsWUFBWTtBQUFBO0FBQUEsUUFFWixZQUFZLENBQUMsU0FBUyxXQUFXLElBQUk7QUFBQSxNQUN2QyxDQUFDO0FBQUEsSUFDSCxDQUFDO0FBQUEsRUFDSDs7O0FDN1hBLE1BQUksdUJBQXVCLFNBQVM7QUFDbEMsWUFBUSxvQkFBb0I7QUFBQSxFQUM5QjtBQUNBLFNBQU8sU0FBUyxHQUFHLENBQUM7QUFDcEIsc0JBQW9COyIsIm5hbWVzIjpbInJlZHVjZWRNb3Rpb24iLCJkZWxheSIsInByZWZlcnNSZWR1Y2VkTW90aW9uIiwicmVkdWNlZE1vdGlvbiIsImRlbGF5IiwibW0iLCJwbGF5ZXIiLCJ3cmFwcGVyIiwidmlkZW8iLCJ1cGRhdGVTaXplIiwicGVuZGluZ1BsYXkiLCJhZGRDbGVhbnVwIiwiZGVsYXkiLCJwcmVmZXJzUmVkdWNlZE1vdGlvbiIsImhpZGRlbiIsIm1tIiwibW0iLCJwcmVmZXJzUmVkdWNlZE1vdGlvbiIsInByZWZlcnNSZWR1Y2VkTW90aW9uIiwibW0iLCJpbml0IiwicmVkdWNlZE1vdGlvbiIsIm1tIiwic2V0SW5pdGlhbFN0YXRlcyIsInJlZHVjZWRNb3Rpb24iLCJlbnRlciIsImluaXQiLCJsZW5pcyIsInNldEluaXRpYWxTdGF0ZXMiLCJyZWR1Y2VkTW90aW9uIiwiZW50ZXIiLCJpbml0Iiwic2V0SW5pdGlhbFN0YXRlcyIsInJlZHVjZWRNb3Rpb24iLCJkZWxheSIsImVudGVyIiwiaW5pdCIsImluaXRCZWZvcmVFbnRlciIsInNldEluaXRpYWxTdGF0ZXMiLCJyZWR1Y2VkTW90aW9uIiwiZW50ZXIiLCJzZXRJbml0aWFsU3RhdGVzIiwicmVkdWNlZE1vdGlvbiIsImluaXQiLCJzZXRJbml0aWFsU3RhdGVzIiwiaW5pdCIsImRlbGF5Il19
