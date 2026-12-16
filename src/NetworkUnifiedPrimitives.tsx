import type { ReactNode } from "react";
import { ArtSprite } from "./StoryArt";
import type { ArtId } from "./storyArtData";

export const C = {
  ink: "#24464b",
  teal: "#138575",
  blue: "#377fa5",
  gold: "#b5782e",
  red: "#b84d45",
  paper: "#fffdf4",
  line: "#bacbc3",
  muted: "#71847e",
};
export const clip = (v: number) => Math.max(0, Math.min(1, v));
export const portion = (p: number, a = 0, b = 1) => clip((p - a) / (b - a));
export type XY = { x: number; y: number };
export function Label({
  x,
  y,
  children,
  size = 19,
  color = C.ink,
  anchor = "middle",
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text
      x={x}
      y={y}
      fontSize={size}
      fontWeight="600"
      fill={color}
      textAnchor={anchor}
    >
      {children}
    </text>
  );
}
export function Actor({
  id,
  x,
  y,
  art,
  name,
  detail,
  active = false,
  size = 84,
  off = false,
}: XY & {
  id: string;
  art: ArtId;
  name: string;
  detail?: string;
  active?: boolean;
  size?: number;
  off?: boolean;
}) {
  return (
    <g data-unified-node={id} opacity={off ? 0.4 : 1}>
      <ellipse
        cx={x}
        cy={y + size / 2 - 8}
        rx={size * 0.64}
        ry={10}
        fill={active ? "#dcebd6" : "#e5ebe1"}
      />
      {active && (
        <rect
          x={x - size / 2 - 8}
          y={y - size / 2 - 6}
          width={size + 16}
          height={size + 10}
          rx="20"
          fill="#f4ebd4"
          stroke="#c8af73"
        />
      )}
      <ArtSprite
        art={art}
        x={x - size / 2}
        y={y - size / 2}
        w={size}
        h={size}
      />
      <Label x={x} y={y + size / 2 + 21} size={18}>
        {name}
      </Label>
      {detail && (
        <Label x={x} y={y + size / 2 + 44} size={15} color={C.muted}>
          {detail}
        </Label>
      )}
    </g>
  );
}
export function Panel({
  x,
  y,
  w,
  title,
  rows,
  active = -1,
  p = 1,
  color = C.teal,
  reveal = false,
  compact = false,
}: {
  x: number;
  y: number;
  w: number;
  title: string;
  rows: string[];
  active?: number;
  p?: number;
  color?: string;
  reveal?: boolean;
  compact?: boolean;
}) {
  const rowH = compact ? 28 : 33;
  return (
    <g data-network-memory={title}>
      <rect
        x={x}
        y={y}
        width={w}
        height={48 + rows.length * rowH}
        rx="15"
        fill={C.paper}
        stroke={color}
        strokeWidth="2"
      />
      <Label x={x + 17} y={y + 29} size={18} color={color} anchor="start">
        {title}
      </Label>
      {rows.map((row, i) => (
        <g
          key={i}
          opacity={
            reveal
              ? 0.22 +
                0.78 *
                  portion(p, i / (rows.length + 1), (i + 1) / (rows.length + 1))
              : 1
          }
        >
          {active === i && (
            <rect
              x={x + 8}
              y={y + 42 + i * rowH}
              width={(w - 16) * portion(p, 0.08, 0.9)}
              height={rowH - 3}
              rx="6"
              fill={color}
              opacity=".14"
            />
          )}
          <Label
            x={x + 17}
            y={y + 63 + i * rowH}
            size={compact ? 16 : 17}
            anchor="start"
            color={active === i ? color : C.ink}
          >
            {row}
          </Label>
        </g>
      ))}
    </g>
  );
}
export function Attach({ from, x, y }: { from: XY; x: number; y: number }) {
  return (
    <path
      d={`M${from.x} ${from.y} L${x} ${y}`}
      stroke="#9cae9b"
      strokeWidth="2"
      strokeDasharray="4 5"
      fill="none"
    />
  );
}
export function Envelope({
  x,
  y,
  label,
  color = C.teal,
  broken = false,
  compact = false,
}: XY & {
  label: string;
  color?: string;
  broken?: boolean;
  compact?: boolean;
}) {
  const w = Math.min(
    260,
    Math.max(
      92,
      [...label].reduce((n, c) => n + (/[\u0000-\u00ff]/.test(c) ? 9 : 17), 26),
    ),
  );
  const labelX = Math.max(w / 2 + 14, Math.min(1086 - w / 2, x)) - x;
  return (
    <g transform={`translate(${x} ${y})`} data-network-message={label}>
      <circle r="24" fill={color} opacity=".13" />
      <rect
        x="-18"
        y="-13"
        width="36"
        height="26"
        rx="5"
        fill={color}
        stroke="white"
        strokeWidth="2"
      />
      <path d="M-14 -8L0 3L14 -8" fill="none" stroke="white" strokeWidth="2" />
      {broken && (
        <path d="M-19 -19L19 19M19 -19L-19 19" stroke={C.red} strokeWidth="5" />
      )}
      {!compact && (
        <>
          <rect
            x={labelX - w / 2}
            y="-49"
            width={w}
            height="29"
            rx="7"
            fill={C.paper}
            stroke={color}
          />
          <Label x={labelX} y={-29} size={16} color={color}>
            {label}
          </Label>
        </>
      )}
    </g>
  );
}
export function BitRow({
  x,
  y,
  bits,
  p = 1,
  network = 0,
  selected = -1,
  cell = 47,
  heading,
}: {
  x: number;
  y: number;
  bits: string;
  p?: number;
  network?: number;
  selected?: number;
  cell?: number;
  heading?: string;
}) {
  return (
    <g>
      {heading && (
        <Label x={x} y={y - 16} size={18} anchor="start">
          {heading}
        </Label>
      )}
      {[...bits].map((bit, i) => (
        <g
          key={i}
          opacity={
            0.2 +
            0.8 *
              portion(
                p,
                (i / bits.length) * 0.7,
                ((i + 1) / bits.length) * 0.7 + 0.15,
              )
          }
        >
          <rect
            x={x + i * cell}
            y={y}
            width={cell - 5}
            height="43"
            rx="6"
            fill={i < network ? "#dfecdf" : "#efe4ca"}
            stroke={i === selected ? C.red : i < network ? C.teal : C.gold}
            strokeWidth={i === selected ? 3 : 1}
          />
          <Label x={x + i * cell + (cell - 5) / 2} y={y + 29} size={23}>
            {bit}
          </Label>
        </g>
      ))}
    </g>
  );
}
