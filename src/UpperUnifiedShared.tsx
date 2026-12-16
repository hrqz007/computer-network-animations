import type { ReactNode } from "react";
import { ArtSprite } from "./StoryArt";
import type { ArtId } from "./storyArtData";

export type UProps = { lessonKey: string; index: number; p: number };
export type XY = [number, number];
export const C = {
  ink: "#193f42",
  green: "#147965",
  blue: "#307da5",
  gold: "#aa752a",
  red: "#ba503d",
  muted: "#7b8e87",
  pale: "#e4f1e7",
  cream: "#fff0cd",
  line: "#c4d2c4",
  paper: "#fffef8",
};
export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export const part = (p: number, a = 0, b = 1) => clamp((p - a) / (b - a));
export const mix = (a: number, b: number, t: number) => a + (b - a) * clamp(t);
export const done = (index: number, p: number, step: number, at = 0.88) =>
  index > step || (index === step && p >= at);
export function T({
  x,
  y,
  children,
  size = 18,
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
      textAnchor={anchor}
      fontSize={size}
      fontWeight={600}
      fill={color}
    >
      {children}
    </text>
  );
}
export function Box({
  x,
  y,
  w,
  h,
  title,
  children,
  color = C.line,
  fill = C.paper,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  title?: string;
  children?: ReactNode;
  color?: string;
  fill?: string;
}) {
  const units = title
    ? [...title].reduce((n, c) => n + (/[\u0000-\u00ff]/.test(c) ? 0.53 : 1), 0)
    : 0;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={17}
        fill={fill}
        stroke={color}
        strokeWidth={1.5}
      />
      {title && (
        <T
          x={x + 17}
          y={y + 26}
          anchor="start"
          size={Math.min(18, (w - 34) / Math.max(1, units))}
          color={C.muted}
        >
          {title}
        </T>
      )}
      {children}
    </g>
  );
}
export function Stage({
  label,
  children,
  sceneKey = label,
}: {
  label: string;
  children: ReactNode;
  sceneKey?: string;
}) {
  return (
    <svg
      viewBox="0 0 1100 650"
      width="100%"
      role="img"
      aria-label={label}
      data-upper-unified
      data-unified-scene={sceneKey}
      style={{
        display: "block",
        fontFamily: "Microsoft YaHei, system-ui, sans-serif",
      }}
    >
      <title>{label}</title>
      <rect width={1100} height={650} rx={24} fill="#f6f6ec" />
      {children}
    </svg>
  );
}
export function Actor({
  id,
  x,
  y,
  art,
  label,
  status,
  active = false,
  w = 100,
}: {
  id: string;
  x: number;
  y: number;
  art: ArtId;
  label: string;
  status?: string;
  active?: boolean;
  w?: number;
}) {
  return (
    <g
      data-unified-node={id}
      data-upper-node={id}
      data-node-x={x}
      data-node-y={y}
    >
      <ellipse
        cx={x}
        cy={y + 36}
        rx={w * 0.52}
        ry={10}
        fill={active ? "#d5e9d6" : "#e5eadf"}
      />
      {active && (
        <rect
          x={x - w * 0.6}
          y={y - w * 0.56}
          width={w * 1.2}
          height={w + 13}
          rx={18}
          fill="#f6e8c7"
          stroke="#c3a36b"
        />
      )}
      <ArtSprite art={art} x={x - w / 2} y={y - w / 2} w={w} h={w} />
      <T x={x} y={y + w / 2 + 24} size={19}>
        {label}
      </T>
      {status && (
        <T x={x} y={y + w / 2 + 47} size={15} color={C.green}>
          {status}
        </T>
      )}
    </g>
  );
}
export function Wire({
  points,
  color = C.line,
  dash = false,
  width = 3,
  label,
}: {
  points: XY[];
  color?: string;
  dash?: boolean;
  width?: number;
  label?: string;
}) {
  const m = points[Math.floor(points.length / 2)];
  return (
    <g>
      <polyline
        points={points.map((q) => q.join(",")).join(" ")}
        fill="none"
        stroke={color}
        strokeWidth={width}
        strokeLinejoin="round"
        strokeDasharray={dash ? "7 7" : undefined}
      />
      {label && (
        <T x={m[0]} y={m[1] - 12} size={14} color={C.muted}>
          {label}
        </T>
      )}
    </g>
  );
}
export function position(points: XY[], t: number): XY {
  const lens = points
    .slice(1)
    .map((q, i) => Math.hypot(q[0] - points[i][0], q[1] - points[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  let remaining = clamp(t) * total;
  for (let i = 0; i < lens.length; i++) {
    if (remaining <= lens[i] || i === lens.length - 1)
      return [
        mix(points[i][0], points[i + 1][0], remaining / (lens[i] || 1)),
        mix(points[i][1], points[i + 1][1], remaining / (lens[i] || 1)),
      ];
    remaining -= lens[i];
  }
  return points[0];
}
export type Flight = {
  points: XY[];
  label: string;
  start?: number;
  end?: number;
  color?: string;
  drop?: boolean;
  hold?: boolean;
};
export const F = (
  points: XY[],
  label: string,
  start = 0.08,
  end = 0.88,
  color = C.gold,
  drop = false,
): Flight => ({ points, label, start, end, color, drop });
export function Chip({
  x,
  y,
  text,
  color = C.gold,
  w,
}: {
  x: number;
  y: number;
  text: string;
  color?: string;
  w?: number;
}) {
  const width =
    w ??
    Math.max(
      70,
      [...text].reduce(
        (a, c) => a + (/[\u0000-\u00ff]/.test(c) ? 8.5 : 16),
        20,
      ),
    );
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x={-width / 2}
        y={-17}
        width={width}
        height={34}
        rx={9}
        fill={C.paper}
        stroke={color}
        strokeWidth={2}
      />
      <T x={0} y={6} size={16} color={color}>
        {text}
      </T>
    </g>
  );
}
export function Flights({ items, p }: { items: Flight[]; p: number }) {
  return (
    <g>
      {items.map((f, i) => {
        const start = f.start ?? 0.08,
          end = f.end ?? 0.88;
        if (p < start || (p >= end && !f.hold)) return null;
        const t = part(p, start, end),
          pos = position(f.points, t),
          color = f.color ?? C.gold;
        const visible = f.drop ? p < end - 0.035 : true;
        const width = Math.max(
          70,
          [...f.label].reduce(
            (a, c) => a + (/[\u0000-\u00ff]/.test(c) ? 8.5 : 16),
            20,
          ),
        );
        return (
          <g key={i} data-upper-flight={f.label} data-flight-progress={t}>
            <Wire points={f.points} color={color} width={3} />
            {visible ? (
              <g>
                <circle
                  cx={pos[0]}
                  cy={pos[1]}
                  r={12}
                  fill={color}
                  opacity={0.24}
                />
                {/比特流|信号/.test(f.label) ? (
                  <circle cx={pos[0]} cy={pos[1]} r={6} fill={color} />
                ) : (
                  <ArtSprite
                    art={
                      /字节|DATA|AB|CD|EF|pdf|txt|正文|文件|HIJKL|重传/.test(
                        f.label,
                      )
                        ? "parcel"
                        : "envelope"
                    }
                    x={pos[0] - 20}
                    y={pos[1] - 16}
                    w={40}
                    h={32}
                  />
                )}
                <Chip
                  x={Math.max(
                    width / 2 + 12,
                    Math.min(1100 - width / 2 - 12, pos[0]),
                  )}
                  y={Math.max(25, pos[1] - 26)}
                  text={f.label}
                  color={color}
                />
              </g>
            ) : (
              <path
                d={`M${pos[0] - 14} ${pos[1] - 14}l28 28m0 -28l-28 28`}
                stroke={C.red}
                strokeWidth={5}
              />
            )}
          </g>
        );
      })}
    </g>
  );
}
export function Meter({
  x,
  y,
  w,
  value,
  max = 1,
  label,
  color = C.green,
}: {
  x: number;
  y: number;
  w: number;
  value: number;
  max?: number;
  label?: string;
  color?: string;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={13} rx={6} fill="#e1e7dc" />
      <rect
        x={x}
        y={y}
        width={w * clamp(value / max)}
        height={13}
        rx={6}
        fill={color}
      />
      {label && (
        <T x={x + w / 2} y={y + 34} size={16} color={color}>
          {label}
        </T>
      )}
    </g>
  );
}
export function Scan({
  x,
  y,
  w,
  h,
  p,
  color = C.green,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  p: number;
  color?: string;
}) {
  return (
    <rect
      x={x + Math.max(0, w - 15) * clamp(p)}
      y={y}
      width={15}
      height={h}
      rx={5}
      fill={color}
      opacity={0.35}
    />
  );
}
export function Bytes({
  x,
  y,
  text,
  filled,
  read = 0,
  w = 24,
  start = 1001,
  numbered = false,
  color = C.green,
}: {
  x: number;
  y: number;
  text: string;
  filled: number;
  read?: number;
  w?: number;
  start?: number;
  numbered?: boolean;
  color?: string;
}) {
  return (
    <g>
      {[...text].map((c, i) => (
        <g key={i}>
          <rect
            x={x + i * w}
            y={y}
            width={w - 3}
            height={31}
            rx={5}
            fill={i < read ? "#edf0e7" : i < filled ? "#d6ebdc" : C.paper}
            stroke={i < filled && i >= read ? color : C.line}
            strokeWidth={1.5}
          />
          {i >= read && i < filled && (
            <T x={x + i * w + (w - 3) / 2} y={y + 22} size={16}>
              {c === " " ? "␣" : c}
            </T>
          )}
          {numbered && (
            <T
              x={x + i * w + (w - 3) / 2}
              y={y + 46 + (i % 2) * 13}
              size={11}
              color={C.muted}
            >
              {start + i}
            </T>
          )}
        </g>
      ))}
    </g>
  );
}
export function Clock({
  x,
  y,
  p,
  label = "等待",
}: {
  x: number;
  y: number;
  p: number;
  label?: string;
}) {
  return (
    <g>
      <circle
        cx={x}
        cy={y}
        r={27}
        fill={C.cream}
        stroke={C.gold}
        strokeWidth={3}
      />
      <path
        d={`M${x} ${y}v-20`}
        stroke={C.gold}
        strokeWidth={3}
        transform={`rotate(${clamp(p) * 360} ${x} ${y})`}
      />
      <circle cx={x} cy={y} r={4} fill={C.gold} />
      <T x={x} y={y + 48} size={15} color={C.gold}>
        {label}
      </T>
    </g>
  );
}
export function Footer({ children }: { children: ReactNode }) {
  return (
    <g>
      <rect x={24} y={607} width={1052} height={30} rx={10} fill="#e7ecdf" />
      <T x={550} y={628} size={16}>
        {children}
      </T>
    </g>
  );
}
