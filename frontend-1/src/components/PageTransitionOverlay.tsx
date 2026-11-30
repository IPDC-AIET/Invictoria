import React, { createContext, useContext, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";

type PageTransitionContextType = {
  transitionTo: (to: string) => void;
};

const PageTransitionContext = createContext<PageTransitionContextType>({
  transitionTo: () => {},
});

export const usePageTransition = () => useContext(PageTransitionContext);

export function PageTransitionOverlay({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();

  // Phase states for Orange (Layer 1) and Black (Layer 2)
  // "idle" | "covering" | "covered" | "uncovering"
  const [orangePhase, setOrangePhase] = useState<"idle" | "covering" | "uncovering">("idle");
  const [blackPhase, setBlackPhase] = useState<"idle" | "covering" | "uncovering">("idle");

  const transitionTo = useCallback(
    (to: string) => {
      if (orangePhase !== "idle" || blackPhase !== "idle") return;

      // 1. Orange curtain slides in from the left (translateX: -101% -> 0%)
      setOrangePhase("covering");

      // 2. Just after orange covers (~450ms), black curtain starts sliding in from the left over orange
      setTimeout(() => {
        setBlackPhase("covering");
      }, 400);

      // 3. Once black is fully covering the screen (~1000ms from start)
      setTimeout(() => {
        navigate(to);
        window.scrollTo(0, 0);

        // 4. First, orange begins sliding out to the right underneath
        setOrangePhase("uncovering");

        // 5. Short pause, then black curtain slides out to the right revealing the new page
        setTimeout(() => {
          setBlackPhase("uncovering");

          // Reset orange to idle
          setTimeout(() => {
            setOrangePhase("idle");
          }, 600);

          // Reset black to idle
          setTimeout(() => {
            setBlackPhase("idle");
          }, 650);
        }, 150);
      }, 1050);
    },
    [orangePhase, blackPhase, navigate]
  );

  const isBusy = orangePhase !== "idle" || blackPhase !== "idle";

  return (
    <PageTransitionContext.Provider value={{ transitionTo }}>
      {children}

      {/* Layer 1: Orange Curtain */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          backgroundColor: "#FF4500", // Invictoria Orange
          zIndex: 99998,
          pointerEvents: isBusy ? "all" : "none",
          transform:
            orangePhase === "idle"
              ? "translateX(-101%)"
              : orangePhase === "covering"
              ? "translateX(0%)"
              : "translateX(101%)",
          transition:
            orangePhase === "idle"
              ? "none"
              : "transform 0.65s cubic-bezier(0.76, 0, 0.24, 1)",
          willChange: "transform",
        }}
      />

      {/* Layer 2: Black Curtain (Starts just after orange covers, slides over it) */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          backgroundColor: "#161716", // Deep Black/Dark Charcoal
          zIndex: 99999,
          pointerEvents: isBusy ? "all" : "none",
          transform:
            blackPhase === "idle"
              ? "translateX(-101%)"
              : blackPhase === "covering"
              ? "translateX(0%)"
              : "translateX(101%)",
          transition:
            blackPhase === "idle"
              ? "none"
              : "transform 0.65s cubic-bezier(0.76, 0, 0.24, 1)",
          willChange: "transform",
          boxShadow: "0 0 50px rgba(0,0,0,0.5)",
        }}
      >
        {/* Subtle Brand Logo / Watermark on Black Curtain */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: blackPhase === "covering" ? 1 : 0,
            transition: "opacity 0.25s ease",
            color: "#ffffff",
            fontFamily: "sans-serif",
            fontWeight: 800,
            fontSize: "clamp(2rem, 5vw, 4rem)",
            letterSpacing: "-0.04em",
          }}
        >
          INVICTORIA
        </div>
      </div>
    </PageTransitionContext.Provider>
  );
}
