export const DOT_PATTERNS: Record<string, string> = {
  arrow: "0000000,0000100,0000110,1111111,0000110,0000100,0000000",
  heart: "0110110,1111111,1111111,1111111,0111110,0011100,0001000",
  play: "0000000,0011000,0011100,0011110,0011100,0011000,0000000",
  saved: "0111110,0111110,0111110,0111110,0111110,0110110,0100010",
  person: "0011100,0011100,0011100,0111110,1011101,0010100,0010100",
  grow: "0000001,0000011,0000111,0001111,0011111,0111111,1111111",
  diamond: "0001000,0011100,0111110,1111111,0111110,0011100,0001000",
  sparkle: "1001001,0101010,0011100,1110111,0011100,0101010,1001001",
  send: "0000010,0000110,0001110,0011110,0111110,1100110,0000010",
  wave: "0001000,1001000,1001000,1011100,1011110,1111110,1111111",
  cross: "0011100,0100010,1010101,1001001,1010101,0100010,0011100",
  circle: "0111110,1000001,1011101,1010101,1011101,1000001,0111110",
  search: "0111000,1000100,1000100,1000100,0111100,0000010,0000001",
};

export const DOT_CONFIG = {
  noiseDuration: 0.77, // seconds
  noiseTick: 0.07, // interval in seconds
  noiseDensity: 0.5,
  colors: {
    base: "#EAE9E5",
    inlineBase: "#F3DDD3",
    lock: "#161716",
    accent: "#FF4500",
  },
  accentRamp: ["#FFE3D6", "#FFC3A8", "#FF9466", "#FF6A33", "#FF4500", "#D63A00"],
};

export interface DotIconAnimatorOptions {
  baseColor?: string;
}

/**
 * Animates a 7x7 `.g_brand_icon` dot-matrix grid from noise flicker through
 * a dark lock flash into its final `#FF4500` glyph pattern.
 */
export class DotIconAnimator {
  private noiseTimer: number | null = null;
  private settleTimers: number[] = [];
  public isAnimating = false;
  private dots: HTMLElement[];
  private baseColor: string;

  constructor(private icon: HTMLElement, options: DotIconAnimatorOptions = {}) {
    this.dots = Array.from(this.icon.querySelectorAll<HTMLElement>(".g_brand_dot"));
    this.baseColor = options.baseColor ?? DOT_CONFIG.colors.base;
  }

  public stop() {
    if (this.noiseTimer !== null) {
      window.clearInterval(this.noiseTimer);
      this.noiseTimer = null;
    }
    this.settleTimers.forEach((t) => window.clearTimeout(t));
    this.settleTimers = [];
    this.isAnimating = false;
  }

  public clearToBase() {
    this.stop();
    this.dots.forEach((dot) => {
      dot.style.transition = "none";
      dot.style.backgroundColor = this.baseColor;
    });
  }

  public play(key: string, { guardWhilePlaying = false }: { guardWhilePlaying?: boolean } = {}) {
    if (guardWhilePlaying && this.isAnimating) return;

    const pattern = DOT_PATTERNS[key];
    if (!pattern) return;
    const bits = pattern.replace(/,/g, "");
    if (bits.length !== this.dots.length) return;

    this.stop();
    this.isAnimating = true;
    this.icon.dataset.iconGenerate = key;

    const C = DOT_CONFIG;
    const totalFrames = Math.round(C.noiseDuration / C.noiseTick);
    let frame = 0;

    this.noiseTimer = window.setInterval(() => {
      frame++;
      const ramp = 0.5 + (frame / totalFrames) * 0.5;

      this.dots.forEach((dot) => {
        dot.style.transition = `background-color ${C.noiseTick * 0.9}s ease`;
        if (Math.random() < C.noiseDensity * ramp) {
          const randomColor = C.accentRamp[Math.floor(Math.random() * C.accentRamp.length)];
          dot.style.backgroundColor = randomColor;
        } else {
          dot.style.backgroundColor = this.baseColor;
        }
      });

      if (frame >= totalFrames) {
        if (this.noiseTimer !== null) {
          window.clearInterval(this.noiseTimer);
          this.noiseTimer = null;
        }
        this.resolve(bits);
      }
    }, C.noiseTick * 1000);
  }

  private resolve(bits: string) {
    const C = DOT_CONFIG;
    this.dots.forEach((dot, index) => {
      const active = bits[index] === "1";
      const randomDelay = Math.random() * 250;

      if (active) {
        const t1 = window.setTimeout(() => {
          dot.style.transition = "background-color 0.08s ease";
          dot.style.backgroundColor = C.colors.lock;

          const t2 = window.setTimeout(() => {
            dot.style.transition = "background-color 0.15s ease-out";
            dot.style.backgroundColor = C.colors.accent;
          }, 80 + Math.random() * 80);
          this.settleTimers.push(t2);
        }, randomDelay);
        this.settleTimers.push(t1);
      } else {
        const t = window.setTimeout(() => {
          dot.style.transition = "background-color 0.15s ease-out";
          dot.style.backgroundColor = this.baseColor;
        }, Math.random() * 150);
        this.settleTimers.push(t);
      }
    });

    const completionTimer = window.setTimeout(() => {
      this.isAnimating = false;
    }, 450);
    this.settleTimers.push(completionTimer);
  }

  public setDirect(key: string) {
    const pattern = DOT_PATTERNS[key];
    if (!pattern) return;
    const bits = pattern.replace(/,/g, "");
    if (bits.length !== this.dots.length) return;
    this.stop();
    this.dots.forEach((dot, index) => {
      dot.style.transition = "none";
      dot.style.backgroundColor = bits[index] === "1" ? DOT_CONFIG.colors.accent : this.baseColor;
    });
    this.icon.dataset.iconGenerate = key;
  }
}
