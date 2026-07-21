export interface Point3D {
  x: number;
  y: number;
  z: number;
}

export interface TimelineSegment {
  from: string;
  to: string;
  progress: number; // 0.0 to 1.0
  applyCurves?: boolean; // Whether to apply landing-specific curved deflection paths
}

export type ParticleShapeConfig =
  | {
      type: "text";
      text: string;
      fontSize?: string;
      font?: string;
      canvasWidth?: number;
      canvasHeight?: number;
      spacing: number;
      scale: number;
    }
  | {
      type: "frames";
      cardWidth: number;
      cardHeight: number;
      spacingX: number;
      numCards: number;
      centerY: number;
    }
  | {
      type: "random-line";
      rangeX: [number, number];
      rangeY: [number, number];
      rangeZ: [number, number];
    }
  | {
      type: "random-box";
      sizeX: number;
      sizeY: number;
      sizeZ: number;
      centerX?: number;
      centerY?: number;
      centerZ?: number;
    }
  | {
      type: "sphere";
      radius: number;
      centerX?: number;
      centerY?: number;
      centerZ?: number;
    }
  | {
      type: "svg";
      svgPath: string | string[];
      scale?: number;
      offsetX?: number;
      offsetY?: number;
      rasterize?: boolean;
    }
  | {
      type: "custom";
      generator: (count: number) => Point3D[];
    };
