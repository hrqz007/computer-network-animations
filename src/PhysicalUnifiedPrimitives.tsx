import type { ReactNode } from "react";
import { ArtSprite } from "./StoryArt";
import type { ArtId } from "./storyArtData";

export type PhysicalFrame = { id: string; index: number; p: number };
export type Point = [number, number];
export const ink = "#24463e",
  teal = "#168477",
  blue = "#3b75ad",
  gold = "#bb7e22",
  red = "#bc5264";
export const clamp = (p: number) => Math.max(0, Math.min(1, p));
export const lerp = (a: number, b: number, p: number) => a + (b - a) * clamp(p);
export const phase = (p: number, start: number, end: number) =>
  clamp((p - start) / (end - start));

/** At an exact teaching pause, keep the just-completed item at its destination. */
export function sequence(p: number, count: number) {
  const scaled = clamp(p) * count;
  const index = Math.min(count - 1, Math.max(0, Math.ceil(scaled) - 1));
  return { index, progress: scaled - index };
}
export function T({
  x,
  y,
  children,
  size = 22,
  color = ink,
  anchor = "middle",
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: "middle" | "start" | "end";
}) {
  return (
    <text
      x={x}
      y={y}
      fill={color}
      textAnchor={anchor}
      fontSize={size}
      fontFamily="Arial, Microsoft YaHei, sans-serif"
    >
      {children}
    </text>
  );
}
export function Actor({
  id,
  art,
  x,
  y,
  label,
  w = 150,
  h = 120,
  opacity = 1,
}: {
  id: string;
  art: ArtId;
  x: number;
  y: number;
  label: string;
  w?: number;
  h?: number;
  opacity?: number;
}) {
  return (
    <g data-unified-node={id} opacity={opacity}>
      <ArtSprite art={art} x={x - w / 2} y={y - h / 2} w={w} h={h} />
      <T x={x} y={y + h / 2 + 29}>
        {label}
      </T>
    </g>
  );
}
export function position(points: Point[], p: number): Point {
  const lengths = points
    .slice(1)
    .map((b, i) => Math.hypot(b[0] - points[i][0], b[1] - points[i][1]));
  let distance = clamp(p) * lengths.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lengths.length; i++) {
    if (distance <= lengths[i] || i === lengths.length - 1) {
      const q = lengths[i] ? distance / lengths[i] : 1;
      return [
        lerp(points[i][0], points[i + 1][0], q),
        lerp(points[i][1], points[i + 1][1], q),
      ];
    }
    distance -= lengths[i];
  }
  return points[0];
}
export const line = (points: Point[]) =>
  points.map((v, i) => `${i ? "L" : "M"}${v[0]},${v[1]}`).join(" ");
export const distance = (points: Point[]) =>
  points
    .slice(1)
    .reduce(
      (total, v, i) =>
        total + Math.hypot(v[0] - points[i][0], v[1] - points[i][1]),
      0,
    );
export function Wire({
  points,
  color = "#b2c9c1",
  width = 5,
  dashed = false,
}: {
  points: Point[];
  color?: string;
  width?: number;
  dashed?: boolean;
}) {
  return (
    <path
      d={line(points)}
      fill="none"
      stroke={color}
      strokeWidth={width}
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeDasharray={dashed ? "8 8" : undefined}
    />
  );
}
export function Spark({
  x,
  y,
  color = gold,
  label,
}: {
  x: number;
  y: number;
  color?: string;
  label?: string;
}) {
  return (
    <g data-moving="signal" transform={`translate(${x} ${y})`}>
      <circle r="15" fill={color} opacity=".15" />
      <circle r="8" fill={color} stroke="white" strokeWidth="2" />
      {label && (
        <T x={0} y={-24} size={19} color={color}>
          {label}
        </T>
      )}
    </g>
  );
}
export function Flow({
  points,
  p,
  color = teal,
  label,
}: {
  points: Point[];
  p: number;
  color?: string;
  label?: string;
}) {
  const [x, y] = position(points, p);
  return (
    <>
      <Wire points={points} color={color} width={3} />
      <Spark x={x} y={y} color={color} label={label} />
    </>
  );
}
export function Footer({ children }: { children: ReactNode }) {
  return (
    <T x={550} y={620} size={21}>
      {children}
    </T>
  );
}
export function PulseTrace({
  x,
  y,
  w = 185,
  h = 65,
  width = 15,
  height = 1,
  reveal = 1,
  color = teal,
  dashed = false,
  pulses = 2,
}: {
  x: number;
  y: number;
  w?: number;
  h?: number;
  width?: number;
  height?: number;
  reveal?: number;
  color?: string;
  dashed?: boolean;
  pulses?: 1 | 2;
}) {
  const count = Math.max(2, Math.round(180 * clamp(reveal)));
  const d = Array.from({ length: count }, (_, i) => {
    const dx = (w * i) / 179;
    const value =
      pulses === 1
        ? Math.exp(-(((dx - w * 0.5) / width) ** 2))
        : Math.exp(-(((dx - w * 0.35) / width) ** 2)) +
          Math.exp(-(((dx - w * 0.67) / width) ** 2));
    return `${i ? "L" : "M"}${x + dx} ${y - h * height * value}`;
  }).join(" ");
  return (
    <g>
      <path d={`M${x} ${y}h${w}`} stroke="#b6c9c1" strokeWidth="2" />
      <path
        d={d}
        stroke={color}
        strokeWidth="4"
        strokeDasharray={dashed ? "5 5" : undefined}
        fill="none"
      />
    </g>
  );
}
export function BitBox({
  x,
  y,
  value,
  on = false,
  color = teal,
}: {
  x: number;
  y: number;
  value: string;
  on?: boolean;
  color?: string;
}) {
  return (
    <g>
      <rect
        x={x - 20}
        y={y - 23}
        width="40"
        height="46"
        rx="7"
        fill={on ? color : "#fffef6"}
        stroke={color}
        strokeWidth="2"
      />
      <T x={x} y={y + 8} size={23} color={on ? "white" : color}>
        {value}
      </T>
    </g>
  );
}
