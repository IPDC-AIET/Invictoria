import type { CSSProperties } from "react";

export type HeroVariant = "dark" | "orange";

interface HeroContentProps {
  variant: HeroVariant;
  style?: CSSProperties;
  className?: string;
  ariaHidden?: boolean;
}

const COPY: Record<
  HeroVariant,
  {
    topLeft: string;
    topRight: string;
    lines: [string, string];
    bottomLeft: string;
    bottomRight: string;
  }
> = {
  dark: {
    topLeft: "The Blindside",
    topRight: "Listening room · W1",
    lines: ["AFTER", "HOURS"],
    bottomLeft: "Thu – Sat · dusk till 3am",
    bottomRight: "Vinyl only ↗",
  },
  orange: {
    topLeft: "The Blindside",
    topRight: "Listening room · W1",
    lines: ["LIGHT", "GETS IN."],
    bottomLeft: "Late bar · Low lights · Loud Magnets",
    bottomRight: "Vinyl only ↗",
  },
};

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
        className="blind-copy__headline"
        role="heading"
        aria-level={2}
      >
        <span>{copy.lines[0]}</span>
        <span>{copy.lines[1]}</span>
      </div>

      <div className="blind-copy__bottom">
        <span className="blind-copy__label">{copy.bottomLeft}</span>
        <span className="blind-copy__label">{copy.bottomRight}</span>
      </div>
    </div>
  );
}

export default HeroContent;
