import { useId, useState } from "react";
import { ArtSprite } from "./StoryArt";
import type { ContextNode, ContextLink, LessonContext } from "./contextTypes";
import "./lessonOverview.css";

function textLines(text: string, units: number): string[] {
  const lines: string[] = [];
  let line = "",
    width = 0;
  for (const char of text) {
    const size = /[\u0000-\u00ff]/.test(char) ? 1 : 2;
    if (width + size > units && line) {
      lines.push(line);
      line = "";
      width = 0;
    }
    line += char;
    width += size;
  }
  if (line) lines.push(line);
  return lines;
}
function connection(from: ContextNode, to: ContextNode, bend = 0) {
  const dx = to.x - from.x,
    dy = to.y - from.y,
    length = Math.hypot(dx, dy) || 1;
  const offset = Math.min(40, length * 0.23);
  const ax = from.x + (dx / length) * offset,
    ay = from.y + (dy / length) * offset;
  const bx = to.x - (dx / length) * offset,
    by = to.y - (dy / length) * offset;
  return bend
    ? `M${ax} ${ay}Q${(ax + bx) / 2} ${(ay + by) / 2 + bend} ${bx} ${by}`
    : `M${ax} ${ay}L${bx} ${by}`;
}
function matches(link: ContextLink, a: string, b: string) {
  return (
    (link.from === a && link.to === b) || (link.from === b && link.to === a)
  );
}
export default function LessonOverview({
  context,
  index,
  p,
  onJump,
}: {
  context: LessonContext;
  index: number;
  p: number;
  onJump: (index: number) => void;
}) {
  const arrow = useId().replaceAll(":", "");
  const [zoom, setZoom] = useState(false);
  const moment = context.moments[index];
  const links = moment.links ?? context.links;
  const routes = moment.routes ?? (moment.route ? [moment.route] : []);
  const byId = new Map(context.nodes.map((n) => [n.id, n]));
  const active = routes.flatMap((route) =>
    route.slice(1).map((to, i) => [route[i], to] as const),
  );
  const phaseIndex = context.phases.reduce(
    (found, phase, i) => (phase.start <= index ? i : found),
    0,
  );
  const completed = p >= 0.999;
  const focusLabels = moment.focus
    .map((id) => byId.get(id)?.label)
    .filter(Boolean);
  return (
    <section className="lesson-overview" aria-label="全局场景与完整过程">
      <h2 className="overview-mission">{context.mission}</h2>
      <nav className="overview-phases" aria-label="完整过程阶段">
        {context.phases.map((phase, i) => (
          <button
            key={phase.label}
            aria-current={i === phaseIndex ? "step" : undefined}
            onClick={() => onJump(phase.start)}
          >
            {phase.label}
          </button>
        ))}
      </nav>
      {routes.length > 0 && (
        <p className="overview-route-caption">
          <i aria-hidden="true" />
          {moment.packet
            ? "本步涉及的通信 · " + moment.packet
            : "绿色箭头标出本步涉及的通信方向"}
        </p>
      )}
      <div className={zoom ? "overview-map overview-zoom" : "overview-map"}>
        <svg
          viewBox="0 0 1000 280"
          role="img"
          aria-label={
            context.mission +
            (moment.packet ? "。本步绿色路径表示 " + moment.packet : "")
          }
          data-overview-map
        >
          <title>{context.mission}</title>
          <defs>
            <marker
              id={arrow}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M0 1L9 5 0 9Z" fill="#0f7c68" />
            </marker>
          </defs>
          {links.map((link, i) => {
            const from = byId.get(link.from)!,
              to = byId.get(link.to)!;
            const disabled = moment.disabledLinks?.some(([a, b]) =>
              matches(link, a, b),
            );
            const x = (from.x + to.x) / 2,
              y = (from.y + to.y) / 2 + (link.bend ?? 0) / 2;
            return (
              <g key={i} data-connection={`${link.from}-${link.to}`}>
                <path
                  d={connection(from, to, link.bend)}
                  fill="none"
                  stroke={disabled ? "#b17665" : "#bdcfc2"}
                  strokeWidth="3"
                  strokeDasharray={disabled || link.dashed ? "7 7" : undefined}
                />
                {link.label && (
                  <text
                    x={x}
                    y={y - 10}
                    textAnchor="middle"
                    fontSize="14"
                    fill="#627769"
                  >
                    {link.label}
                  </text>
                )}
                {disabled && (
                  <path
                    d={`M${x - 7} ${y - 7}l14 14m0 -14l-14 14`}
                    stroke="#ad534a"
                    strokeWidth="3"
                  />
                )}
              </g>
            );
          })}
          {active.map(([a, b], i) => {
            const link = links.find((edge) => matches(edge, a, b));
            if (
              !link ||
              moment.disabledLinks?.some(([x, y]) => matches(link, x, y))
            )
              return null;
            return (
              <path
                key={i}
                data-involved-route={`${a}-${b}`}
                d={connection(byId.get(a)!, byId.get(b)!, link.bend)}
                fill="none"
                stroke="#0f7c68"
                strokeWidth="4"
                markerEnd={`url(#${arrow})`}
              />
            );
          })}
          {context.nodes.map((n) => {
            const focused = moment.focus.includes(n.id);
            const neighbors = context.nodes.filter(
              (other) => other.id !== n.id && Math.abs(other.y - n.y) < 62,
            );
            const gap = Math.min(
              180,
              ...neighbors.map((other) => Math.abs(other.x - n.x)),
            );
            const width = Math.max(
              80,
              Math.min(175, gap - 20, n.x * 2 - 18, (1000 - n.x) * 2 - 18),
            );
            const lines = textLines(
              n.label,
              Math.max(10, Math.floor(width / 8.5)),
            );
            const labelY = n.y + 52;
            const detailLines = n.detail
              ? textLines(n.detail, Math.max(12, Math.floor(width / 7)))
              : [];
            return (
              <g
                key={n.id}
                data-context-node={n.id}
                data-context-focus={focused}
              >
                <title>
                  {n.label}
                  {n.detail ? " · " + n.detail : ""}
                </title>
                {focused && (
                  <rect
                    x={n.x - Math.min(88, Math.max(60, gap - 8)) / 2}
                    y={n.y - 42}
                    width={Math.min(88, Math.max(60, gap - 8))}
                    height="84"
                    rx="15"
                    fill={completed ? "#d7ece0" : "#f5e6c7"}
                    stroke={completed ? "#4e9c80" : "#b1914e"}
                    strokeWidth="2"
                  />
                )}
                <ArtSprite
                  art={n.art}
                  x={n.x - 36}
                  y={n.y - 34}
                  w={72}
                  h={68}
                />
                <text
                  x={n.x}
                  y={labelY}
                  textAnchor="middle"
                  fontSize="17"
                  fill={focused ? "#134d46" : "#3a5651"}
                  fontWeight="650"
                >
                  {lines.map((line, i) => (
                    <tspan key={i} x={n.x} dy={i ? 20 : 0}>
                      {line}
                    </tspan>
                  ))}
                </text>
                {detailLines.length > 0 && (
                  <text
                    x={n.x}
                    y={labelY + lines.length * 20}
                    textAnchor="middle"
                    fontSize="13"
                    fill="#64786e"
                  >
                    {detailLines.map((line, i) => (
                      <tspan key={i} x={n.x} dy={i ? 16 : 0}>
                        {line}
                      </tspan>
                    ))}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <button
        className="overview-zoom-button"
        aria-pressed={zoom}
        onClick={() => setZoom((value) => !value)}
      >
        {zoom ? "还原完整场景" : "放大全局图，可左右滑动"}
      </button>
      <div className="overview-state" aria-live="polite">
        <strong>{completed ? "本步完成后" : "本步开始前"}</strong>
        <span>{completed ? moment.after : moment.before}</span>
      </div>
      <div className="overview-connection">
        <span>下方展开</span>
        <strong>{focusLabels.join("、")}</strong>
        <p>{moment.why}</p>
      </div>
    </section>
  );
}
