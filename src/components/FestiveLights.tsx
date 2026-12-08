/*
 * Holiday Special decoration: a string of tiny lights along an element's
 * border plus a few small ornaments hanging from its top edge.
 *
 * Purely decorative. It is absolutely positioned inside its parent (which
 * must be `relative`), ignores the pointer, is hidden from screen readers,
 * and never changes the parent's size. Ornaments must be placed in the
 * parent's padding so they never sit over its text. Animation stops under
 * prefers-reduced-motion (see globals.css).
 */

type Variant = "onLight" | "onBlue";

export interface Ornament {
  /** Horizontal position of the hook, e.g. "10px" from the left. */
  left?: string;
  /** Horizontal position of the hook, e.g. "10px" from the right. */
  right?: string;
  /** Length of the hanging string in px. */
  drop: number;
}

interface FestiveLightsProps {
  /** Lights along the top edge (the bottom edge gets the same count). */
  perEdge: number;
  ornaments: Ornament[];
  variant: Variant;
}

const BALL = 6;

export function FestiveLights({ perEdge, ornaments, variant }: FestiveLightsProps) {
  const tones =
    variant === "onBlue"
      ? ["festive-light-warm", "festive-light-white"]
      : ["festive-light-warm", "festive-light-blue"];

  // Keep lights off the rounded corners: spread them across 8%–92%.
  const xs = Array.from({ length: perEdge }, (_, i) =>
    perEdge === 1 ? 50 : 8 + (84 * i) / (perEdge - 1)
  );

  const lights = [
    ...xs.map((x) => ({ left: `${x}%`, top: "0%" })),
    ...xs.map((x) => ({ left: `${x}%`, top: "100%" })),
    { left: "0%", top: "50%" },
    { left: "100%", top: "50%" },
  ];

  const string = variant === "onBlue" ? "rgb(255 255 255 / 0.75)" : "var(--color-hydra-300)";
  const balls =
    variant === "onBlue"
      ? ["#ffffff", "#fff4cc", "var(--color-hydra-100)"]
      : ["var(--color-hydra-400)", "var(--color-hydra-200)", "var(--color-hydra-500)"];

  return (
    <span aria-hidden="true" className="pointer-events-none absolute inset-0">
      {lights.map((pos, i) => (
        <span
          key={i}
          className={`festive-light ${tones[i % tones.length]}`}
          style={{ ...pos, animationDelay: `${(i * 0.37) % 2.6}s` }}
        />
      ))}

      {ornaments.map((o, i) => {
        const height = o.drop + 1 + BALL;
        return (
          <svg
            key={`o${i}`}
            className="festive-ornament"
            width="8"
            height={height}
            viewBox={`0 0 8 ${height}`}
            style={{
              left: o.left,
              right: o.right,
              animationDelay: `${i * -1.1}s`,
            }}
          >
            <line x1="4" y1="0" x2="4" y2={o.drop} stroke={string} strokeWidth="0.8" />
            <rect x="3" y={o.drop} width="2" height="1.2" rx="0.3" fill={string} />
            <circle cx="4" cy={o.drop + 1 + BALL / 2} r={BALL / 2} fill={balls[i % balls.length]} />
            <circle cx="3" cy={o.drop + 0.2 + BALL / 2} r="0.9" fill="#ffffff" opacity="0.85" />
          </svg>
        );
      })}
    </span>
  );
}
