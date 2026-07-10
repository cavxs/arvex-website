"use client";
import { useState } from "react";
import SmoothScroll from "@/components/SmoothScroll";
import Loader from "@/components/Loader";
import Canvas3D from "@/components/Canvas3D";

export default function Home() {
  const [loading, setLoading] = useState(true);

  return (
    <SmoothScroll>
      {loading && <Loader onComplete={() => setLoading(false)} />}

      {/* 3D Canvas Background */}
      {/* <Canvas3D /> */}

      {/* Static branding logo on the white background */}
      <h1
        style={{
          position: "fixed",
          right: "8vw",
          top: "50%",
          transform: "translateY(-50%)",
          margin: 0,
          padding: 0,
          color: "#0a0a0c",
          fontFamily: "'Inter Custom', sans-serif",
          fontWeight: 900,
          fontSize: "13vw",
          letterSpacing: "0.05em",
          textTransform: "uppercase",
          lineHeight: 1.05,
          pointerEvents: "none",
          whiteSpace: "nowrap",
          fontOpticalSizing: "auto",
          zIndex: 0,
        }}
      >
        ARVEX
      </h1>
    </SmoothScroll>
  );
}
