import { forwardRef, useId, type MutableRefObject } from "react";

export interface OrcaSVGRefs {
  bodyGroup: SVGGElement | null;
  leftFin: SVGGElement | null;
  rightFin: SVGGElement | null;
  tailPeduncle: SVGGElement | null;
  tailFluke: SVGGElement | null;
  dorsalFin: SVGGElement | null;
}

interface OrcaSVGProps {
  className?: string;
  partsRef?: MutableRefObject<OrcaSVGRefs>;
}

/**
 * Top-down vector illustration of an Orca (killer whale) oriented facing +X
 * with its rostrum (snout tip) anchored at SVG coordinate (0, 0).
 *
 * The tail is split into two nested articulation groups (`tailPeduncle` ->
 * `tailFluke`) with overlapping circular joint sockets so bending produces a
 * continuous S-curve swimming wave without gaps.
 */
export const OrcaSVG = forwardRef<SVGSVGElement, OrcaSVGProps>(function OrcaSVG(
  { className, partsRef },
  ref
) {
  const rawId = useId();
  const uid = rawId.replace(/:/g, "");

  const bindPart =
    <K extends keyof OrcaSVGRefs>(key: K) =>
    (node: SVGGElement | null) => {
      if (partsRef) {
        partsRef.current[key] = node;
      }
    };

  return (
    <svg
      ref={ref}
      className={className}
      viewBox="-92 -38 100 76"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* Main glossy dorsal skin gradient */}
        <linearGradient
          id={`${uid}-body`}
          x1="-58"
          y1="-12"
          x2="0"
          y2="12"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#14181d" />
          <stop offset="48%" stopColor="#1c2128" />
          <stop offset="78%" stopColor="#121519" />
          <stop offset="100%" stopColor="#0c0e11" />
        </linearGradient>

        {/* Subtle wet sheen along the spine */}
        <linearGradient
          id={`${uid}-sheen`}
          x1="-50"
          y1="0"
          x2="-4"
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#4c5c6e" stopOpacity="0.1" />
          <stop offset="50%" stopColor="#8fa8be" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#c7dce8" stopOpacity="0.12" />
        </linearGradient>

        {/* Misty slate saddle patch behind dorsal fin */}
        <linearGradient
          id={`${uid}-saddle`}
          x1="-45"
          y1="0"
          x2="-31"
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#9aa4ae" stopOpacity="0.18" />
          <stop offset="55%" stopColor="#cfd6dc" stopOpacity="0.78" />
          <stop offset="100%" stopColor="#aeb7bf" stopOpacity="0.24" />
        </linearGradient>

        {/* Pectoral fin depth gradient */}
        <linearGradient
          id={`${uid}-fin`}
          x1="-22"
          y1="0"
          x2="-34"
          y2="-24"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#13161a" />
          <stop offset="100%" stopColor="#20262e" />
        </linearGradient>

        {/* Tail fluke subtle edge sheen */}
        <linearGradient
          id={`${uid}-fluke`}
          x1="-68"
          y1="0"
          x2="-88"
          y2="0"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#14181d" />
          <stop offset="75%" stopColor="#1c222a" />
          <stop offset="100%" stopColor="#2c3540" />
        </linearGradient>

        {/* Soft underwater ambient shadow */}
        <filter id={`${uid}-shadow`} x="-30%" y="-40%" width="160%" height="180%">
          <feDropShadow
            dx="-2"
            dy="3.5"
            stdDeviation="2.6"
            floodColor="#091822"
            floodOpacity="0.22"
          />
        </filter>
      </defs>

      <g ref={bindPart("bodyGroup")} filter={`url(#${uid}-shadow)`}>
        {/* Left & Right broad paddle-shaped pectoral flippers */}
        <g ref={bindPart("leftFin")}>
          <path
            d="M -18.5 -8.5 C -20.5 -14.5, -24.5 -21.5, -30.5 -24.2 C -34.5 -25.8, -36.8 -22.8, -35.2 -18.5 C -33.4 -13.6, -29.8 -10.5, -26.5 -8.8 Z"
            fill={`url(#${uid}-fin)`}
            stroke="rgba(254, 252, 246, 0.35)"
            strokeWidth="0.65"
            strokeLinejoin="round"
          />
        </g>

        <g ref={bindPart("rightFin")}>
          <path
            d="M -18.5 8.5 C -20.5 14.5, -24.5 21.5, -30.5 24.2 C -34.5 25.8, -36.8 22.8, -35.2 18.5 C -33.4 13.6, -29.8 10.5, -26.5 8.8 Z"
            fill={`url(#${uid}-fin)`}
            stroke="rgba(254, 252, 246, 0.35)"
            strokeWidth="0.65"
            strokeLinejoin="round"
          />
        </g>

        {/* Articulated Tail Assembly: Stage 1 (Peduncle) -> Stage 2 (Notched Flukes) */}
        <g ref={bindPart("tailPeduncle")}>
          {/* Peduncle body with circular socket cap at (-51, 0) for seamless rotation */}
          <path
            d="M -47.5 -4.8 C -49.5 -5.1, -53.5 -4.4, -58.5 -3.4 C -63.5 -2.4, -67.8 -1.9, -71.2 -1.6 C -72.2 -1.5, -72.2 1.5, -71.2 1.6 C -67.8 1.9, -63.5 2.4, -58.5 3.4 C -53.5 4.4, -49.5 5.1, -47.5 4.8 C -45.6 4.4, -45.6 -4.4, -47.5 -4.8 Z"
            fill={`url(#${uid}-body)`}
            stroke="rgba(254, 252, 246, 0.34)"
            strokeWidth="0.65"
            strokeLinejoin="round"
          />

          {/* Subtle dorsal ridge on peduncle */}
          <path
            d="M -50 0 Q -60 0 -69 0"
            stroke="rgba(165, 190, 210, 0.22)"
            strokeWidth="1.2"
            strokeLinecap="round"
          />

          {/* Stage 2: Broad, notched Orca tail flukes */}
          <g ref={bindPart("tailFluke")}>
            <path
              d="M -68.2 -1.8 C -71.5 -3.6, -75.8 -8.8, -80.4 -14.6 C -82.5 -17.2, -85.8 -17.8, -87.4 -16.2 C -88.4 -15.1, -86.6 -11.4, -84.2 -7.4 C -82.2 -4.0, -79.8 -1.2, -76.2 0 C -79.8 1.2, -82.2 4.0, -84.2 7.4 C -86.6 11.4, -88.4 15.1, -87.4 16.2 C -85.8 17.8, -82.5 17.2, -80.4 14.6 C -75.8 8.8, -71.5 3.6, -68.2 1.8 C -66.8 1.0, -66.8 -1.0, -68.2 -1.8 Z"
              fill={`url(#${uid}-fluke)`}
              stroke="rgba(254, 252, 246, 0.4)"
              strokeWidth="0.65"
              strokeLinejoin="round"
            />
            {/* Delicate water-glint along trailing edge of flukes */}
            <path
              d="M -86.2 -15.3 C -83.8 -10.5, -80.6 -4.6, -76.5 0 C -80.6 4.6, -83.8 10.5, -86.2 15.3"
              stroke="rgba(218, 236, 248, 0.25)"
              strokeWidth="0.65"
              strokeLinecap="round"
              fill="none"
            />
          </g>
        </g>

        {/* Main Fusiform Body (Snout tip at exact 0, 0) */}
        <path
          d="M 0 0 C -0.4 -3.8, -4.8 -8.2, -12.5 -10.4 C -20.5 -12.6, -30.5 -11.8, -39.5 -8.8 C -45.2 -6.9, -49.2 -5.3, -52.5 -4.4 C -54.2 -3.9, -54.2 3.9, -52.5 4.4 C -49.2 5.3, -45.2 6.9, -39.5 8.8 C -30.5 11.8, -20.5 12.6, -12.5 10.4 C -4.8 8.2, -0.4 3.8, 0 0 Z"
          fill={`url(#${uid}-body)`}
          stroke="rgba(254, 252, 246, 0.44)"
          strokeWidth="0.7"
          strokeLinejoin="round"
        />

        {/* Subtle ivory ventral flank peeks along mid-lower body */}
        <path
          d="M -29.5 -10.3 C -34.2 -10.1, -38.8 -8.8, -42.5 -7.2 C -38.8 -7.8, -34.2 -8.6, -29.5 -9.3 Z"
          fill="#f4f2eb"
          fillOpacity="0.82"
        />
        <path
          d="M -29.5 10.3 C -34.2 10.1, -38.8 8.8, -42.5 7.2 C -38.8 7.8, -34.2 8.6, -29.5 9.3 Z"
          fill="#f4f2eb"
          fillOpacity="0.82"
        />

        {/* Iconic white post-ocular eye patches */}
        <ellipse
          cx="-13.6"
          cy="-6.1"
          rx="4.6"
          ry="1.85"
          transform="rotate(-14 -13.6 -6.1)"
          fill="#faf8f2"
        />
        <ellipse
          cx="-13.6"
          cy="6.1"
          rx="4.6"
          ry="1.85"
          transform="rotate(14 -13.6 6.1)"
          fill="#faf8f2"
        />

        {/* Subtle rostrum & melon highlight */}
        <path
          d="M -3.5 0 C -9.5 -2.4, -22 -3.2, -37 -1.6 C -42 -1.0, -47 -0.4, -50 0 C -47 0.4, -42 1.0, -37 1.6 C -22 3.2, -9.5 2.4, -3.5 0 Z"
          fill={`url(#${uid}-sheen)`}
        />

        {/* Misty grey-silver saddle patch behind dorsal fin */}
        <path
          d="M -32.2 -5.2 C -36.5 -4.8, -41.2 -3.5, -45.2 -1.6 C -42.2 -1.1, -40.8 0, -45.2 1.6 C -41.2 3.5, -36.5 4.8, -32.2 5.2 C -34.4 2.4, -34.4 -2.4, -32.2 -5.2 Z"
          fill={`url(#${uid}-saddle)`}
        />

        {/* Dorsal fin ridge (top-down swept fin profile) */}
        <g ref={bindPart("dorsalFin")}>
          <path
            d="M -23.5 0 C -25.2 -1.4, -31.8 -1.3, -36.6 -0.3 C -37.6 -0.1, -37.6 0.1, -36.6 0.3 C -31.8 1.3, -25.2 1.4, -23.5 0 Z"
            fill="#0a0c0f"
            stroke="rgba(210, 224, 236, 0.32)"
            strokeWidth="0.5"
          />
        </g>
      </g>
    </svg>
  );
});
