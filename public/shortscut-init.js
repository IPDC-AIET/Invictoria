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
          item.style.display = "flex";
          item.style.opacity = "1";
          item.style.visibility = "visible";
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
          item.style.display = "none";
          item.style.opacity = "0";
          item.style.visibility = "hidden";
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

  // Standalone continuous infinite loop for the 3 hero headline images
  function initHeroCycle() {
    const inner = document.querySelector(".hero_home_contain_video [data-image-inner]") || document.querySelector(".hero_home_contain_video");
    if (!inner) return;

    const images = Array.from(inner.querySelectorAll(".u-hero-cycle"));
    if (images.length < 2) return;

    if (inner.dataset.cycleRunning === "true") return;
    inner.dataset.cycleRunning = "true";

    // Setup base styles for smooth transitions
    images.forEach((img, idx) => {
      img.style.position = "absolute";
      img.style.inset = "0";
      img.style.width = "100%";
      img.style.height = "100%";
      img.style.aspectRatio = "16 / 9";
      img.style.objectFit = "cover";
      img.style.objectPosition = "center";
      img.style.borderRadius = "inherit";
      img.style.transition = "opacity 0.85s ease-in-out";
      img.style.willChange = "opacity";
      img.style.transform = "none";

      if (idx === 0) {
        img.style.opacity = "1";
        img.style.zIndex = "2";
      } else {
        img.style.opacity = "0";
        img.style.zIndex = "1";
      }
    });

    let activeIdx = 0;
    const intervalMs = 2500;

    function step() {
      const prevIdx = activeIdx;
      activeIdx = (activeIdx + 1) % images.length;

      const prev = images[prevIdx];
      const next = images[activeIdx];

      next.style.zIndex = "2";
      next.style.opacity = "1";

      prev.style.zIndex = "1";
      prev.style.opacity = "0";
    }

    let cycleTimer = setInterval(step, intervalMs);

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) {
        clearInterval(cycleTimer);
      } else {
        clearInterval(cycleTimer);
        cycleTimer = setInterval(step, intervalMs);
      }
    });
  }

  function initActiveNav() {
    function updateCurrentLink() {
      const currentPath = window.location.pathname.replace(/\/$/, "") || "/";
      const navLinks = document.querySelectorAll(".navbar_links_li a.button-032");
      navLinks.forEach((link) => {
        const linkPath = link.getAttribute("href")?.replace(/\/$/, "") || "/";
        const isActive = (linkPath === currentPath) || (linkPath !== "/" && currentPath.startsWith(linkPath));
        if (isActive) {
          link.classList.add("w--current");
          link.setAttribute("aria-current", "page");
        } else {
          link.classList.remove("w--current");
          link.removeAttribute("aria-current");
        }
      });
    }
    updateCurrentLink();
    window.addEventListener("popstate", updateCurrentLink);
  }


  // Real-time IST Clock & Date Synchronizer
  function initISTLiveClock() {
    const TZ = "Asia/Kolkata";
    function updateClock() {
      const now = new Date();
      // Digital time
      const timeStr = now.toLocaleTimeString("en-US", {
        timeZone: TZ,
        hour12: true,
        hour: "2-digit",
        minute: "2-digit"
      });
      const period = timeStr.match(/AM|PM/i)?.[0] || "";
      const timeNum = timeStr.replace(/[\s\u202f]*(AM|PM)/i, "").trim();
      const [hh, mm] = timeNum.split(":");

      document.querySelectorAll("[data-footer-time]").forEach(el => {
        el.innerHTML = ${hh}<span class="blinking-colon">:</span><span class="footer_time_period"></span>;
      });

      // Digital date
      const dayName = now.toLocaleDateString("en-US", { weekday: "long", timeZone: TZ });
      const monthName = now.toLocaleDateString("en-US", { month: "short", timeZone: TZ });
      const dayNum = now.toLocaleDateString("en-US", { day: "numeric", timeZone: TZ });
      const dateStr = ${dayName},   (GMT+05:30);

      document.querySelectorAll("[data-footer-date]").forEach(el => {
        el.textContent = dateStr;
      });

      // Analog clock hands
      const parts = new Intl.DateTimeFormat("en-US", {
        timeZone: TZ,
        hour: "numeric",
        minute: "numeric",
        second: "numeric",
        hour12: false
      }).formatToParts(now);

      const pObj = Object.fromEntries(parts.map(p => [p.type, p.value]));
      const h = Number(pObj.hour) % 12;
      const m = Number(pObj.minute);
      const s = Number(pObj.second);

      const sDeg = s * 6;
      const mDeg = m * 6 + s * 0.1;
      const hDeg = h * 30 + m * 0.5;

      document.querySelectorAll("[data-analog-clock-second]").forEach(el => {
        el.style.transform = otate(deg);
      });
      document.querySelectorAll("[data-analog-clock-minute]").forEach(el => {
        el.style.transform = otate(deg);
      });
      document.querySelectorAll("[data-analog-clock-hour]").forEach(el => {
        el.style.transform = otate(deg);
      });
    }

    updateClock();
    setInterval(updateClock, 1000);
  }

  initISTLiveClock();

  function start() {
    initActiveNav();
    initSync();
    initHeroCycle();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
