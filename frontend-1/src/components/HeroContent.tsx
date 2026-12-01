import { useSyncExternalStore, type CSSProperties } from "react";

export type HeroVariant = "dark" | "orange";

interface HeroContentProps {
  variant: HeroVariant;
  style?: CSSProperties;
  className?: string;
  ariaHidden?: boolean;
}

interface HeroCopy {
  topLeft: string;
  topRight: string;
  bottomLeft: string;
  bottomRight: string;
}

const COPY: Record<HeroVariant, HeroCopy> = {
  dark: {
    topLeft: "The Blindside",
    topRight: "Listening room · W1",
    bottomLeft: "Thu – Sat · dusk till 3am",
    bottomRight: "Vinyl only ↗",
  },
  orange: {
    topLeft: "The Blindside",
    topRight: "Listening room · W1",
    bottomLeft: "Late bar · Low lights · Loud Magnets",
    bottomRight: "Vinyl only ↗",
  },
};

const ORANGE_LINES: [string, string] = ["REGISTER", "NOW"];

// 4 December 2026, 09:00 in the visitor's local time.
const COUNTDOWN_TARGET = new Date(2026, 11, 4, 9, 0, 0).getTime();

/*
 * BlindHero renders many copies of this component (one per slat face), so the
 * countdown uses a single shared interval instead of one timer per copy.
 */
let countdownSnapshot = Math.max(0, COUNTDOWN_TARGET - Date.now());
const countdownListeners = new Set<() => void>();
let countdownTimer: ReturnType<typeof setInterval> | null = null;

function refreshCountdown() {
  const next = Math.max(0, COUNTDOWN_TARGET - Date.now());
  if (next === countdownSnapshot) return;

  countdownSnapshot = next;
  countdownListeners.forEach((listener) => listener());

  if (next === 0 && countdownTimer) {
    clearInterval(countdownTimer);
    countdownTimer = null;
  }
}

function subscribeCountdown(listener: () => void) {
  countdownListeners.add(listener);

  if (!countdownTimer && countdownSnapshot > 0) {
    countdownTimer = setInterval(refreshCountdown, 1000);
  }

  return () => {
    countdownListeners.delete(listener);
    if (countdownListeners.size === 0 && countdownTimer) {
      clearInterval(countdownTimer);
      countdownTimer = null;
    }
  };
}

function getCountdownSnapshot() {
  return countdownSnapshot;
}

function getServerCountdownSnapshot() {
  return Math.max(0, COUNTDOWN_TARGET - Date.now());
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

function formatCountdown(remainingMs: number) {
  const totalSeconds = Math.ceil(remainingMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${pad(days)} D :${pad(hours)} H: ${pad(minutes)} M : ${pad(seconds)} S`;
}

/** Keeps the exact countdown string while giving the numeric digits more weight. */
function CountdownText({ value }: { value: string }) {
  return (
    <>
      {value.split(/(\d{2})/).map((part, index) =>
        /^\d{2}$/.test(part) ? (
          <span className="blind-copy__countdown-value" key={index}>
            {part}
          </span>
        ) : (
          <span key={index}>{part}</span>
        )
      )}
    </>
  );
}

/**
 * One full-size face of the venetian blind. It always renders at the size of
 * the whole hero; `BlindHero` offsets a copy of it inside every slat so the
 * slats line up into a single continuous image.
 */
export function HeroContent({
  variant,
  style,
  className,
  ariaHidden,
}: HeroContentProps) {
  const copy = COPY[variant];
  const isCountdown = variant === "dark";
  const remainingMs = useSyncExternalStore(
    subscribeCountdown,
    getCountdownSnapshot,
    getServerCountdownSnapshot
  );
  const countdownText = formatCountdown(remainingMs);

  return (
    <div
      className={[
        "blind-copy",
        `blind-copy--${variant}`,
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
      style={style}
      aria-hidden={ariaHidden ? true : undefined}
    >
      <div className="blind-copy__vignette" aria-hidden="true" />

      <div className="blind-copy__top">
        <span className="blind-copy__label">{copy.topLeft}</span>
        <span className="blind-copy__label">{copy.topRight}</span>
      </div>

      <div
        className={[
          "blind-copy__headline",
          variant === "dark" ? "blind-copy__headline--countdown" : "",
        ]
          .filter(Boolean)
          .join(" ")}
        role="heading"
        aria-level={2}
        aria-label={
          isCountdown
            ? `Countdown to 4 December, 9:00 AM: ${countdownText}`
            : undefined
        }
      >
        {isCountdown ? (
          <span className="blind-copy__countdown">
            <CountdownText value={countdownText} />
          </span>
        ) : (
          <>
            <span>{ORANGE_LINES[0]}</span>{" "}
            <span>{ORANGE_LINES[1]}</span>
          </>
        )}
      </div>

      <div className="blind-copy__bottom">
        <span className="blind-copy__label">{copy.bottomLeft}</span>
        <span className="blind-copy__label">{copy.bottomRight}</span>
      </div>
    </div>
  );
}

export default HeroContent;
