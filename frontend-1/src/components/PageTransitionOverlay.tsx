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
  // Status: "idle" | "covering" | "covered" | "uncovering"
  const [phase, setPhase] = useState<"idle" | "covering" | "uncovering">("idle");

  const transitionTo = useCallback(
    (to: string) => {
      if (phase !== "idle") return;

      // 1. Start sliding orange cover from left (transform: translateX(-100%) -> 0%)
      setPhase("covering");

      // 2. Once covered (~650ms), navigate to the new page
      setTimeout(() => {
        navigate(to);
        window.scrollTo(0, 0);

        // 3. Slide orange cover out to the right (translateX(0%) -> 100%)
        setTimeout(() => {
          setPhase("uncovering");

          // 4. Reset back to idle
          setTimeout(() => {
            setPhase("idle");
          }, 650);
        }, 80);
      }, 650);
    },
    [phase, navigate]
  );

  return (
    <PageTransitionContext.Provider value={{ transitionTo }}>
      {children}

      {/* Full-screen Orange Curtain */}
      <div
        style={{
          position: "fixed",
          top: 0,
          left: 0,
          width: "100vw",
          height: "100vh",
          backgroundColor: "#FF4500", // Authentic Invictoria Orange
          zIndex: 99999,
          pointerEvents: phase === "idle" ? "none" : "all",
          transform:
            phase === "idle"
              ? "translateX(-101%)"
              : phase === "covering"
              ? "translateX(0%)"
              : "translateX(101%)",
          transition:
            phase === "idle"
              ? "none"
              : "transform 0.65s cubic-bezier(0.76, 0, 0.24, 1)",
          willChange: "transform",
          boxShadow: "0 0 50px rgba(0,0,0,0.2)",
        }}
      >
        {/* Subtle Brand Watermark inside the sliding orange curtain */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            opacity: phase === "covering" ? 1 : 0,
            transition: "opacity 0.3s ease",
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
