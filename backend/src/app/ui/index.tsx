import type { CSSProperties, ReactNode } from "react";
import { ICON_PATHS, type IconName } from "./icons";
import { SHAPE_PATHS, type ShapeName } from "./shapes";

export type { IconName, ShapeName };

/** Material Symbols icon. */
export function Icon({ name, size = 24, style }: { name: IconName; size?: number; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 960 960" fill="currentColor" aria-hidden style={{ flex: "none", ...style }}>
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

/** A Material 3 Expressive shape (stock MaterialShapes geometry) holding an icon or text. */
export function Shape({ shape, size = 56, bg = "var(--primary-container)", color = "var(--on-primary-container)", children, style }: {
  shape: ShapeName; size?: number; bg?: string; color?: string; children?: ReactNode; style?: CSSProperties;
}) {
  return (
    <span style={{ position: "relative", display: "inline-grid", placeItems: "center", width: size, height: size, color, flex: "none", ...style }}>
      <svg viewBox="0 0 100 100" width={size} height={size} style={{ position: "absolute", inset: 0 }} aria-hidden>
        <path d={SHAPE_PATHS[shape]} fill={bg} />
      </svg>
      <span style={{ position: "relative", display: "grid", placeItems: "center" }}>{children}</span>
    </span>
  );
}
