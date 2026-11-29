// shortscut-init.js - 100% Reliable Sync and Smooth Text Animation for all 6 Projects
(function () {
  function initSync() {
    if (typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
      setTimeout(initSync, 60);
      return;
    }
    gsap.registerPlugin(ScrollTrigger);

    const wrap = document.querySelector(".projects_home_contain");
    if (!wrap) return;

    const list = wrap.querySelector(".projects_home_list");
    const items = Array.from(wrap.querySelectorAll(".projects_home_item"));
    const videos = Array.from(wrap.querySelectorAll(".projects_home_video"));
    if (!items.length || !videos.length) return;

    // Ensure list is fully visible and sticky
    if (list) {
      list.style.opacity = "1";
      list.style.visibility = "visible";
      list.style.display = "flex";
    }

    function getParts(item) {
      return {
        logo: item.querySelector(".projects_home_logo-visual"),
        title: item.querySelector(".projects_home_title"),
        desc: item.querySelector(".projects_home_description"),
        results: Array.from(item.querySelectorAll(".projects_home_results-contain")),
      };
    }

    function getAllTargets(item) {
      const p = getParts(item);
      return [p.logo, p.title, p.desc, ...p.results].filter(Boolean);
    }

    let currentIndex = -1;

    function renderActiveProject(index, dir = 1) {
      if (index === currentIndex || !items[index]) return;

      currentIndex = index;

      items.forEach((item, i) => {
        const isCurrent = i === index;
        const targets = getAllTargets(item);

        if (isCurrent) {
          item.setAttribute("aria-hidden", "false");
          item.style.pointerEvents = "auto";

          gsap.killTweensOf(targets);
          const p = getParts(item);
          const tl = gsap.timeline();
          
          if (p.logo) {
            tl.fromTo(p.logo, { y: dir > 0 ? 24 : -24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: "power3.out" }, 0);
          }
          if (p.title) {
            tl.fromTo(p.title, { y: dir > 0 ? 24 : -24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: "power3.out" }, 0.04);
          }
          if (p.desc) {
            tl.fromTo(p.desc, { y: dir > 0 ? 24 : -24, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, ease: "power3.out" }, 0.08);
          }
          if (p.results.length) {
            tl.fromTo(p.results, { y: dir > 0 ? 20 : -20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.35, stagger: 0.04, ease: "power3.out" }, 0.12);
          }
        } else {
          item.setAttribute("aria-hidden", "true");
          item.style.pointerEvents = "none";
          gsap.killTweensOf(targets);
          gsap.set(targets, { opacity: 0, y: 0 });
        }
      });

      // Synchronize video highlights and playback
      videos.forEach((v, i) => {
        const isCurrent = i === index;
        const vEl = v.querySelector("video");
        if (isCurrent) {
          v.classList.add("is-active");
          if (vEl && vEl.paused) vEl.play().catch(() => {});
          gsap.to(v, { opacity: 1, scale: 1, duration: 0.35, ease: "power2.out" });
        } else {
          v.classList.remove("is-active");
          gsap.to(v, { opacity: 0.55, scale: 0.985, duration: 0.35, ease: "power2.out" });
        }
      });
    }

    // Initialize item 0 (Replit) immediately
    renderActiveProject(0, 1);

    // Continuous scroll check: tracks which video is in view
    let lastY = window.scrollY;
    function onScrollCheck() {
      const vhTarget = window.innerHeight * 0.45;
      let targetIndex = 0;
      let minDistance = Infinity;

      videos.forEach((video, i) => {
        const rect = video.getBoundingClientRect();
        const center = rect.top + rect.height / 2;
        const dist = Math.abs(center - vhTarget);
        if (dist < minDistance) {
          minDistance = dist;
          targetIndex = i;
        }
      });

      const currentY = window.scrollY;
      const dir = currentY >= lastY ? 1 : -1;
      lastY = currentY;

      if (targetIndex !== currentIndex) {
        renderActiveProject(targetIndex, dir);
      }
    }

    window.addEventListener("scroll", onScrollCheck, { passive: true });
    window.addEventListener("resize", onScrollCheck, { passive: true });
    ScrollTrigger.addEventListener("refresh", onScrollCheck);

    // Register ScrollTrigger trigger bands on each video card for extra precision
    videos.forEach((video, i) => {
      ScrollTrigger.create({
        trigger: video,
        start: "top center+=25%",
        end: "bottom center-=25%",
        onEnter: (self) => renderActiveProject(i, self.direction),
        onEnterBack: (self) => renderActiveProject(i, self.direction),
      });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initSync);
  } else {
    initSync();
  }
})();
