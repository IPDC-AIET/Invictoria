import { useEffect } from "react";
import { useLocation } from "react-router-dom";

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

/**
 * Drives autoplay cover videos (`[data-media-init]`) and the full-screen
 * `.bunny-lightbox` video player triggered by `[data-bunny-lightbox-control="open"]`.
 */
export function useBunnyLightbox() {
  const { pathname } = useLocation();

  useEffect(() => {
    // Ensure autoplay inline videos inside [data-media-init] start cleanly.
    const autoplayVideos = Array.from(
      document.querySelectorAll<HTMLVideoElement>('[data-media-init][data-media-mode="autoplay"] video')
    );

    const playAutoplay = () => {
      autoplayVideos.forEach((video) => {
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        void video.play().catch(() => undefined);
      });
    };

    playAutoplay();
    const onVisibility = () => {
      if (!document.hidden) playAutoplay();
    };
    document.addEventListener("visibilitychange", onVisibility);

    const lightbox = document.querySelector<HTMLElement>(".bunny-lightbox[data-bunny-lightbox-status]");
    const player = lightbox?.querySelector<HTMLElement>("[data-bunny-lightbox-init]");
    const video = player?.querySelector<HTMLVideoElement>("video");

    if (!lightbox || !player || !video) {
      return () => {
        document.removeEventListener("visibilitychange", onVisibility);
      };
    }

    const openButtons = Array.from(
      document.querySelectorAll<HTMLElement>('[data-bunny-lightbox-control="open"]')
    );
    const closeButtons = Array.from(
      lightbox.querySelectorAll<HTMLElement>('[data-bunny-lightbox-control="close"]')
    );
    const playPauseButtons = Array.from(
      player.querySelectorAll<HTMLElement>('[data-player-control="playpause"]')
    );
    const muteButtons = Array.from(
      player.querySelectorAll<HTMLElement>('[data-player-control="mute"]')
    );
    const fullscreenButtons = Array.from(
      player.querySelectorAll<HTMLElement>('[data-player-control="fullscreen"]')
    );
    const timeline = player.querySelector<HTMLElement>("[data-player-timeline]");
    const progressEl = player.querySelector<HTMLElement>("[data-player-progress]");
    const bufferedEl = player.querySelector<HTMLElement>("[data-player-buffered]");
    const handleEl = player.querySelector<HTMLElement>("[data-player-timeline-handle]");
    const timeText = player.querySelector<HTMLElement>("[data-player-time-progress]");

    let hoverTimer: number | null = null;
    let isDraggingTimeline = false;

    const clearHoverTimer = () => {
      if (hoverTimer !== null) {
        window.clearTimeout(hoverTimer);
        hoverTimer = null;
      }
    };

    const showControlsTemporarily = () => {
      player.dataset.playerHover = "active";
      clearHoverTimer();
      hoverTimer = window.setTimeout(() => {
        if (!video.paused && !isDraggingTimeline) {
          player.dataset.playerHover = "idle";
        }
      }, 2200);
    };

    const updateProgress = () => {
      const duration = video.duration;
      const current = video.currentTime;
      const pct = Number.isFinite(duration) && duration > 0 ? Math.min(100, Math.max(0, (current / duration) * 100)) : 0;

      if (progressEl) progressEl.style.width = `${pct}%`;
      if (handleEl) handleEl.style.left = `${pct}%`;
      if (timeText) timeText.textContent = formatTime(current);

      if (bufferedEl && Number.isFinite(duration) && duration > 0 && video.buffered.length > 0) {
        const end = video.buffered.end(video.buffered.length - 1);
        const bufPct = Math.min(100, Math.max(0, (end / duration) * 100));
        bufferedEl.style.width = `${bufPct}%`;
      }
    };

    const closeLightbox = () => {
      clearHoverTimer();
      video.pause();
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined);
      }
      lightbox.dataset.bunnyLightboxStatus = "not-active";
      player.dataset.playerStatus = "idle";
      player.dataset.playerActivated = "false";
      player.dataset.playerHover = "idle";
      player.dataset.playerFullscreen = "false";
      document.body.removeAttribute("data-lenis-prevent");
    };

    const openLightbox = (src: string) => {
      if (!src) return;
      if (player.dataset.playerSrc !== src) {
        player.dataset.playerSrc = src;
        video.src = src;
      }
      video.currentTime = 0;
      video.muted = false;
      player.dataset.playerMuted = "false";
      player.dataset.playerActivated = "true";
      player.dataset.playerStatus = "loading";
      lightbox.dataset.bunnyLightboxStatus = "active";
      document.body.setAttribute("data-lenis-prevent", "true");
      showControlsTemporarily();

      void video.play().catch(() => {
        // Fallback if browser requires muted autoplay first
        video.muted = true;
        player.dataset.playerMuted = "true";
        void video.play().catch(() => {
          player.dataset.playerStatus = "paused";
        });
      });
    };

    const togglePlayPause = () => {
      if (video.paused || video.ended) {
        void video.play().catch(() => undefined);
      } else {
        video.pause();
      }
      showControlsTemporarily();
    };

    const toggleMute = () => {
      video.muted = !video.muted;
      player.dataset.playerMuted = video.muted ? "true" : "false";
      showControlsTemporarily();
    };

    const toggleFullscreen = () => {
      if (document.fullscreenElement) {
        void document.exitFullscreen().catch(() => undefined);
      } else {
        void player.requestFullscreen?.().catch(() => undefined);
      }
      showControlsTemporarily();
    };

    const seekAtClientX = (clientX: number) => {
      if (!timeline || !Number.isFinite(video.duration) || video.duration <= 0) return;
      const rect = timeline.getBoundingClientRect();
      if (rect.width <= 0) return;
      const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
      video.currentTime = ratio * video.duration;
      updateProgress();
    };

    const onOpenClick = (event: Event) => {
      event.preventDefault();
      const target = event.currentTarget as HTMLElement;
      const src = target.dataset.bunnyLightboxSrc || "";
      openLightbox(src);
    };

    const onCloseClick = (event: Event) => {
      event.preventDefault();
      closeLightbox();
    };

    const onKeyDown = (event: KeyboardEvent) => {
      if (lightbox.dataset.bunnyLightboxStatus !== "active") return;
      if (event.key === "Escape") {
        closeLightbox();
      } else if (event.key === " " || event.key === "k") {
        event.preventDefault();
        togglePlayPause();
      } else if (event.key === "m") {
        toggleMute();
      }
    };

    const onPlay = () => {
      player.dataset.playerStatus = "playing";
      showControlsTemporarily();
    };
    const onPlaying = () => {
      player.dataset.playerStatus = "playing";
    };
    const onPause = () => {
      if (lightbox.dataset.bunnyLightboxStatus === "active") {
        player.dataset.playerStatus = "paused";
        player.dataset.playerHover = "active";
        clearHoverTimer();
      }
    };
    const onWaiting = () => {
      if (lightbox.dataset.bunnyLightboxStatus === "active") {
        player.dataset.playerStatus = "loading";
      }
    };
    const onEnded = () => {
      player.dataset.playerStatus = "paused";
      player.dataset.playerHover = "active";
      clearHoverTimer();
    };
    const onFullscreenChange = () => {
      player.dataset.playerFullscreen = document.fullscreenElement === player ? "true" : "false";
    };

    const onTimelinePointerDown = (event: PointerEvent) => {
      isDraggingTimeline = true;
      player.dataset.timelineDrag = "true";
      seekAtClientX(event.clientX);
    };
    const onWindowPointerMove = (event: PointerEvent) => {
      if (isDraggingTimeline) {
        seekAtClientX(event.clientX);
      }
    };
    const onWindowPointerUp = () => {
      if (!isDraggingTimeline) return;
      isDraggingTimeline = false;
      delete player.dataset.timelineDrag;
      showControlsTemporarily();
    };

    openButtons.forEach((btn) => btn.addEventListener("click", onOpenClick));
    closeButtons.forEach((btn) => btn.addEventListener("click", onCloseClick));
    playPauseButtons.forEach((btn) => btn.addEventListener("click", togglePlayPause));
    muteButtons.forEach((btn) => btn.addEventListener("click", toggleMute));
    fullscreenButtons.forEach((btn) => btn.addEventListener("click", toggleFullscreen));
    player.addEventListener("mousemove", showControlsTemporarily, { passive: true });
    timeline?.addEventListener("pointerdown", onTimelinePointerDown);
    window.addEventListener("pointermove", onWindowPointerMove, { passive: true });
    window.addEventListener("pointerup", onWindowPointerUp);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("fullscreenchange", onFullscreenChange);

    video.addEventListener("play", onPlay);
    video.addEventListener("playing", onPlaying);
    video.addEventListener("pause", onPause);
    video.addEventListener("waiting", onWaiting);
    video.addEventListener("ended", onEnded);
    video.addEventListener("timeupdate", updateProgress);
    video.addEventListener("progress", updateProgress);
    video.addEventListener("loadedmetadata", updateProgress);

    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      openButtons.forEach((btn) => btn.removeEventListener("click", onOpenClick));
      closeButtons.forEach((btn) => btn.removeEventListener("click", onCloseClick));
      playPauseButtons.forEach((btn) => btn.removeEventListener("click", togglePlayPause));
      muteButtons.forEach((btn) => btn.removeEventListener("click", toggleMute));
      fullscreenButtons.forEach((btn) => btn.removeEventListener("click", toggleFullscreen));
      player.removeEventListener("mousemove", showControlsTemporarily);
      timeline?.removeEventListener("pointerdown", onTimelinePointerDown);
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("fullscreenchange", onFullscreenChange);

      video.removeEventListener("play", onPlay);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("pause", onPause);
      video.removeEventListener("waiting", onWaiting);
      video.removeEventListener("ended", onEnded);
      video.removeEventListener("timeupdate", updateProgress);
      video.removeEventListener("progress", updateProgress);
      video.removeEventListener("loadedmetadata", updateProgress);
      closeLightbox();
    };
  }, [pathname]);
}
