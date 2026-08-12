"use client";

import React, { useState, useEffect } from "react";

export default function FluidDevMenu() {
  return null;
  const [params, setParams] = useState({
    targetDensity: 2.4,
    pressureMultiplier: 0.1,
    picSpring: 19.0,
    gravity: 22.0,
    floorY: -5.0,
    containerWidth: 9.0,
    mouseRadius: 0.9,
    mouseForce: 8.2,
    maxSpeed: 40.0,
  });

  const [isOpen, setIsOpen] = useState(true);

  // Send event immediately when params change
  useEffect(() => {
    window.dispatchEvent(
      new CustomEvent("update-fluid-params", { detail: params }),
    );
  }, [params]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setParams((prev) => ({ ...prev, [name]: parseFloat(value) }));
  };

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        style={{
          position: "fixed",
          top: "10px",
          left: "10px",
          zIndex: 999999,
          padding: "8px 12px",
          background: "#111",
          color: "#fff",
          border: "1px solid #333",
          borderRadius: "4px",
          cursor: "pointer",
          fontFamily: "monospace",
          fontSize: "12px",
        }}
      >
        Open Fluid Dev Menu
      </button>
    );
  }

  return (
    <div
      style={{
        position: "fixed",
        top: "10px",
        left: "10px",
        zIndex: 999999,
        background: "rgba(10, 10, 15, 0.95)",
        backdropFilter: "blur(10px)",
        border: "1px solid rgba(255, 255, 255, 0.1)",
        padding: "16px",
        borderRadius: "8px",
        width: "300px",
        color: "white",
        fontFamily: "monospace",
        fontSize: "12px",
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginBottom: "16px",
          borderBottom: "1px solid rgba(255,255,255,0.1)",
          paddingBottom: "8px",
        }}
      >
        <h3 style={{ margin: 0, fontSize: "14px", fontWeight: "bold" }}>
          Fluid Physics Dev
        </h3>
        <button
          onClick={() => setIsOpen(false)}
          style={{
            background: "none",
            border: "none",
            color: "white",
            cursor: "pointer",
            opacity: 0.5,
          }}
        >
          ✕
        </button>
      </div>

      <div style={{ marginBottom: "12px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "4px",
          }}
        >
          <span>Target Density (Volume)</span>
          <span>{params.targetDensity.toFixed(2)}</span>
        </div>
        <input
          type="range"
          name="targetDensity"
          min="0.1"
          max="5.0"
          step="0.1"
          value={params.targetDensity}
          onChange={handleChange}
          style={{ width: "100%" }}
        />
      </div>

      <div style={{ marginBottom: "12px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "4px",
          }}
        >
          <span>Pressure Expansion Multiplier</span>
          <span>{params.pressureMultiplier.toFixed(2)}</span>
        </div>
        <input
          type="range"
          name="pressureMultiplier"
          min="0.1"
          max="10.0"
          step="0.1"
          value={params.pressureMultiplier}
          onChange={handleChange}
          style={{ width: "100%" }}
        />
      </div>

      <div style={{ marginBottom: "12px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "4px",
          }}
        >
          <span>PIC Spring (Follow Grid)</span>
          <span>{params.picSpring.toFixed(0)}</span>
        </div>
        <input
          type="range"
          name="picSpring"
          min="10"
          max="200"
          step="1"
          value={params.picSpring}
          onChange={handleChange}
          style={{ width: "100%" }}
        />
      </div>

      <div style={{ marginBottom: "12px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "4px",
          }}
        >
          <span>Gravity (y)</span>
          <span>{params.gravity.toFixed(1)}</span>
        </div>
        <input
          type="range"
          name="gravity"
          min="0"
          max="50"
          step="1"
          value={params.gravity}
          onChange={handleChange}
          style={{ width: "100%" }}
        />
      </div>

      <div style={{ marginBottom: "12px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "4px",
          }}
        >
          <span>Floor Y Level</span>
          <span>{params.floorY.toFixed(1)}</span>
        </div>
        <input
          type="range"
          name="floorY"
          min="-5.0"
          max="0.0"
          step="0.1"
          value={params.floorY}
          onChange={handleChange}
          style={{ width: "100%" }}
        />
      </div>

      <div style={{ marginBottom: "12px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "4px",
          }}
        >
          <span>Container Width</span>
          <span>{params.containerWidth.toFixed(1)}</span>
        </div>
        <input
          type="range"
          name="containerWidth"
          min="2.0"
          max="20.0"
          step="0.5"
          value={params.containerWidth}
          onChange={handleChange}
          style={{ width: "100%" }}
        />
      </div>

      <div style={{ marginBottom: "12px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "4px",
          }}
        >
          <span>Mouse Splash Radius</span>
          <span>{params.mouseRadius.toFixed(2)}</span>
        </div>
        <input
          type="range"
          name="mouseRadius"
          min="0.1"
          max="2.0"
          step="0.1"
          value={params.mouseRadius}
          onChange={handleChange}
          style={{ width: "100%" }}
        />
      </div>

      <div style={{ marginBottom: "12px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "4px",
          }}
        >
          <span>Mouse Splash Force</span>
          <span>{params.mouseForce.toFixed(1)}</span>
        </div>
        <input
          type="range"
          name="mouseForce"
          min="0.1"
          max="10.0"
          step="0.1"
          value={params.mouseForce}
          onChange={handleChange}
          style={{ width: "100%" }}
        />
      </div>

      <div style={{ marginBottom: "12px" }}>
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "4px",
          }}
        >
          <span>Max Fluid Speed</span>
          <span>{params.maxSpeed.toFixed(0)}</span>
        </div>
        <input
          type="range"
          name="maxSpeed"
          min="5.0"
          max="50.0"
          step="1.0"
          value={params.maxSpeed}
          onChange={handleChange}
          style={{ width: "100%" }}
        />
      </div>

      <div
        style={{
          marginTop: "16px",
          opacity: 0.6,
          fontSize: "10px",
          lineHeight: 1.4,
        }}
      >
        Note: The fluid activates dynamically in the footer when scrolling down.
      </div>
    </div>
  );
}
