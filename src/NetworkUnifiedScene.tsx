import type { ActionSceneProps } from "./actionTypes";
import type { ContextLink, ContextMoment, ContextNode } from "./contextTypes";
import { networkContexts } from "./networkContexts";
import { networkActions } from "./networkActions";
import {
  Actor,
  C,
  Envelope,
  Label,
  clip,
  portion,
  type XY,
} from "./NetworkUnifiedPrimitives";
import { NetworkUnifiedWorkbench } from "./NetworkUnifiedWorkbench";
import { NetworkUnifiedMechanism } from "./NetworkUnifiedMechanism";

export type NetworkPositions = Record<string, XY>;
const fixed: Record<string, Record<string, [number, number]>> = {
  "routing/ospf": {
    A: [65, 315],
    R1: [210, 315],
    R2: [430, 145],
    R3: [365, 485],
    R4: [815, 485],
    R5: [930, 315],
    R6: [530, 280],
    R7: [660, 305],
    R8: [795, 325],
    B: [1040, 315],
  },
  "routing/rip-campus": {
    A: [65, 305],
    R1: [230, 305],
    R2: [460, 145],
    R3: [430, 475],
    R4: [690, 475],
    R5: [870, 305],
    B: [1030, 305],
  },
  "routing/aggregate": {
    A: [85, 135],
    R1: [310, 135],
    R2: [560, 290],
    R3: [310, 490],
    N16: [800, 135],
    N17: [1010, 255],
    N18: [800, 490],
    N19: [1010, 490],
  },
  "acl/filter": {
    A: [75, 155],
    B: [75, 460],
    S: [260, 300],
    T: [850, 115],
    R: [570, 300],
    W: [1000, 300],
  },
  "arp/resolution": {
    A: [105, 290],
    S: [400, 290],
    B: [780, 130],
    C: [780, 480],
    G: [1010, 290],
  },
  "arp/spoofing": {
    A: [100, 220],
    S: [350, 220],
    M: [500, 485],
    G: [700, 220],
    W: [1010, 220],
  },
  "intervlan/svi": {
    A: [95, 160],
    C: [95, 470],
    M: [550, 260],
    B: [1005, 160],
    D: [1005, 470],
  },
  "ipv4/gateway": {
    A: [90, 150],
    B: [90, 450],
    S: [320, 280],
    G: [660, 280],
    D: [1010, 280],
  },
  "hsrp/failover": {
    A: [80, 300],
    S: [285, 300],
    R1: [565, 145],
    R2: [565, 475],
    ISP: [825, 300],
    W: [1020, 300],
  },
  "routing/lookup": {
    A: [90, 280],
    R1: [420, 280],
    R2: [940, 150],
    R3: [940, 475],
  },
  "nat/pat": {
    A: [85, 145],
    B: [85, 440],
    S: [300, 280],
    R: [555, 280],
    ISP: [800, 280],
    W: [1010, 280],
  },
  "nat/dynamic": {
    A: [75, 145],
    B: [275, 145],
    C: [75, 440],
    S: [300, 280],
    R: [555, 280],
    ISP: [800, 280],
    W: [1010, 280],
  },
};
export function networkPositions(
  key: string,
  nodes: ContextNode[],
): NetworkPositions {
  return Object.fromEntries(
    nodes.map((n) => [
      n.id,
      fixed[key]?.[n.id]
        ? { x: fixed[key][n.id][0], y: fixed[key][n.id][1] }
        : { x: 32 + n.x * 1.07, y: 265 },
    ]),
  );
}
function connection(a: XY, b: XY, bend = 0) {
  const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + bend };
  return {
    d: `M${a.x} ${a.y}Q${c.x} ${c.y} ${b.x} ${b.y}`,
    point: (p: number) => ({
      x: (1 - p) ** 2 * a.x + 2 * (1 - p) * p * c.x + p ** 2 * b.x,
      y: (1 - p) ** 2 * a.y + 2 * (1 - p) * p * c.y + p ** 2 * b.y,
    }),
  };
}
function edge(links: ContextLink[], a: string, b: string) {
  return links.find(
    (l) => (l.from === a && l.to === b) || (l.to === a && l.from === b),
  );
}
function wireBend(key: string, l: ContextLink) {
  if (key === "routing/ospf") return l.from === "R3" && l.to === "R4" ? 0 : 0;
  if (key === "routing/aggregate" && l.from === "R3" && l.to === "N19")
    return 135;
  return (l.bend || 0) * 0.8;
}
function geometry(
  key: string,
  l: ContextLink,
  from: string,
  to: string,
  positions: NetworkPositions,
) {
  if (
    key === "routing/aggregate" &&
    [l.from, l.to].includes("R1") &&
    [l.from, l.to].includes("R3")
  ) {
    const forward = from === "R1",
      points = [
        positions.R1,
        { x: 463, y: positions.R1.y },
        { x: 463, y: positions.R3.y },
        positions.R3,
      ];
    if (!forward) points.reverse();
    return {
      d: `M${points.map((n) => `${n.x} ${n.y}`).join("L")}`,
      point: (p: number) => {
        const q = clip(p) * 3,
          s = Math.min(2, Math.floor(q)),
          f = q - s;
        return {
          x: points[s].x + (points[s + 1].x - points[s].x) * f,
          y: points[s].y + (points[s + 1].y - points[s].y) * f,
        };
      },
    };
  }
  return connection(positions[from], positions[to], wireBend(key, l));
}
function Traveling({
  route,
  t,
  label,
  color,
  positions,
  links,
  lessonKey,
  broken = false,
  compact = false,
}: {
  route: string[];
  t: number;
  label: string;
  color: string;
  positions: NetworkPositions;
  links: ContextLink[];
  lessonKey: string;
  broken?: boolean;
  compact?: boolean;
}) {
  if (route.length < 2) return null;
  const q = clip(t) * (route.length - 1),
    part = Math.min(route.length - 2, Math.floor(q)),
    local = q - part;
  const a = route[part],
    b = route[part + 1],
    l = edge(links, a, b);
  if (!l || !positions[a] || !positions[b]) return null;
  const path = geometry(lessonKey, l, a, b, positions);
  const at = path.point(local);
  // This marker represents the actual message on this link, never a calculation cursor.
  return (
    <g data-network-flight={route.join(">")}>
      <path
        d={path.d}
        fill="none"
        stroke={color}
        strokeWidth="6"
        opacity=".24"
      />
      <Envelope
        x={at.x}
        y={at.y}
        label={label}
        color={color}
        broken={broken && t > 0.91}
        compact={compact}
      />
    </g>
  );
}
function flows(
  key: string,
  i: number,
  moment: ContextMoment,
): {
  routes: string[][];
  parallel: boolean;
  labels: string[];
  broken: boolean;
} {
  let routes = moment.routes || (moment.route ? [moment.route] : []);
  if (key === "routing/ospf" && i === 0) {
    const peers = [
      ["R1", "R2"],
      ["R1", "R3"],
      ["R2", "R5"],
      ["R3", "R4"],
      ["R4", "R5"],
      ["R2", "R6"],
      ["R6", "R7"],
      ["R7", "R8"],
      ["R8", "R4"],
    ];
    routes = [...peers, ...peers.map(([a, b]) => [b, a])];
  }
  if (key === "routing/ospf" && i === 1)
    routes = [
      ["R3", "R1"],
      ["R3", "R4"],
      ["R1", "R2"],
      ["R4", "R5"],
      ["R4", "R8"],
      ["R2", "R6"],
      ["R8", "R7"],
      ["R6", "R7"],
    ];
  if (key === "datagram/fragment" && i === 4)
    routes = [
      ["R1", "R2", "B"],
      ["R1", "R2", "B"],
      ["R1", "R2", "B"],
    ];
  const parallel =
    (key === "arp/resolution" && i === 1) ||
    (key === "routing/rip" && i === 0) ||
    (key === "routing/rip-campus" && [0, 1, 4].includes(i)) ||
    (key === "routing/ospf" && [0, 1, 6].includes(i)) ||
    (key === "datagram/fragment" && i === 4);
  let labels = routes.map(() => moment.packet || "报文");
  if (key === "datagram/fragment" && i === 4)
    labels = ["片 3：偏移 150", "片 1：偏移 0", "片 2：偏移 75"];
  if (
    [
      "routing/static",
      "routing/rip-campus",
      "routing/ospf",
      "icmp/trace",
    ].includes(key) &&
    !parallel &&
    routes.length > 1
  )
    labels = routes.map((_, n) =>
      n % 2
        ? key === "icmp/trace" && i < 4
          ? "新 ICMP 超时消息"
          : "对应回复"
        : "新请求",
    );
  if (key === "intervlan/svi" && i === 3)
    labels = ["谁是 .10.1？", "SVI 10 的 MAC", "原 IP 数据报"];
  if (key === "intervlan/svi" && i === 5)
    labels = ["谁是 .20.20？", "谁是 .20.20？", "B 的 MAC 应答"];
  if (key === "routing/ospf" && i === 8)
    labels = ["重新建立邻居", "新版本 LSA", "新的用户请求", "对应回复"];
  if (key === "routing/rip-campus" && i === 6)
    labels = ["恢复后的更新", "新的用户请求", "对应回复"];
  if (key === "routing/aggregate" && i === 9)
    labels = ["空洞：交给 Null0", "有明细：送到 16 学院"];
  const broken =
    (key === "acl/filter" && [4, 6, 7, 8, 10].includes(i)) ||
    (key === "nat/dynamic" && i === 2) ||
    (key === "nat/pat" && i === 4) ||
    (key === "routing/static" && i === 2) ||
    (key === "routing/rip-campus" && i === 3) ||
    (key === "vpn/tunnel" && i === 8) ||
    (key === "arp/spoofing" && i === 4) ||
    (key === "hsrp/failover" && i === 6);
  return { routes, parallel, labels, broken };
}
function nodeStatus(
  key: string,
  i: number,
  p: number,
  id: string,
): string | undefined {
  if (key === "routing/ospf" && /^R/.test(id)) {
    if (i === 0) return p >= 0.98 ? "邻居已同步" : "Hello / 同步中";
    if (i === 2) return "LSDB 已同步 ✓";
    if (i === 3) {
      const ids = ["R1", "R3", "R4", "R5"],
        n = ids.indexOf(id);
      if (n >= 0 && p >= n / 3) return `距 R1 Cost ${[0, 2, 4, 6][n]}`;
    }
  }
  if (key === "routing/rip" && /^R/.test(id)) {
    if (id === "R3")
      return i > 3 || (i === 3 && p >= 0.98)
        ? "B 直连 · A 经 R2"
        : "B 网段直连";
    if (id === "R2")
      return i >= 1 && (i > 1 || p >= 0.98)
        ? "B 距离 1 · 经 R3"
        : i === 1 && p >= 0.65
          ? "更新已到，正在记表"
          : "尚未学到 B";
    if (id === "R1")
      return i >= 2 && (i > 2 || p >= 0.98)
        ? "B 距离 2 · 经 R2"
        : i === 2 && p >= 0.65
          ? "更新已到，正在记表"
          : "尚未学到 B";
  }
  if (key === "hsrp/failover" && /^R/.test(id)) {
    if ([2, 3, 6].includes(i) && id === "R1") return "断电 · 不能转发";
    if (i === 3 && id === "R2" && p < 0.4) return "接管虚拟身份中";
    const active =
      [3, 4, 6].includes(i) || (i === 8 && p >= 0.6) || (i === 5 && p < 0.5)
        ? "R2"
        : "R1";
    return id === active
      ? i === 7
        ? "Active · 上联已断"
        : "Active：代管 .254"
      : "Standby";
  }
  return undefined;
}
export default function NetworkUnifiedScene(props: ActionSceneProps) {
  const { lessonKey: key, index: i } = props,
    p = clip(props.p),
    context = networkContexts[key];
  if (!context) return null;
  const moment = context.moments[Math.min(i, context.moments.length - 1)],
    action = networkActions[key]?.steps[i];
  const workbench =
    (key.startsWith("ipv4/") && key !== "ipv4/gateway") ||
    key === "ipv6/address";
  const positions = networkPositions(key, context.nodes),
    links = moment.links || context.links,
    flow = flows(key, i, moment);
  const phase = context.phases.filter((s) => s.start <= i).at(-1)?.label;
  return (
    <svg
      viewBox="0 0 1100 650"
      width="100%"
      role="img"
      aria-label={`${action?.title || key} · 一个完整网络现场`}
      data-unified-scene={key}
      style={{
        fontFamily: '"Microsoft YaHei", sans-serif',
        overflow: "hidden",
      }}
    >
      <title>{action?.title}</title>
      <rect
        x="2"
        y="2"
        width="1096"
        height="646"
        rx="25"
        fill="#f6f4e8"
        stroke="#d7ddca"
        strokeWidth="2"
      />
      <Label x={28} y={40} size={20} anchor="start" color={C.teal}>
        {phase}
      </Label>
      <Label x={1070} y={40} size={18} anchor="end" color={C.muted}>
        {workbench
          ? "同一台电脑 · 同一个计算过程"
          : "同一张网络 · 沿着设备看完整过程"}
      </Label>
      {workbench ? (
        <NetworkUnifiedWorkbench {...props} p={p} />
      ) : (
        <>
          {key.startsWith("nat/") && (
            <>
              <rect
                x="25"
                y="80"
                width="470"
                height="520"
                rx="25"
                fill="#e9eee0"
              />
              <rect
                x="625"
                y="80"
                width="450"
                height="520"
                rx="25"
                fill="#e9eee9"
              />
              <Label x={210} y={112} size={18}>
                内网 / inside
              </Label>
              <Label x={880} y={112} size={18}>
                外网 / outside
              </Label>
            </>
          )}
          {key === "intervlan/svi" && (
            <>
              <rect
                x="25"
                y="86"
                width="240"
                height="495"
                rx="20"
                fill="#e4eee0"
              />
              <rect
                x="835"
                y="86"
                width="240"
                height="495"
                rx="20"
                fill="#e5edf0"
              />
              <Label x={145} y={110}>
                VLAN 10
              </Label>
              <Label x={955} y={110}>
                VLAN 20
              </Label>
            </>
          )}
          {links.map((l, n) => {
            const a = positions[l.from],
              b = positions[l.to];
            if (!a || !b) return null;
            const cut = moment.disabledLinks?.some(
              ([u, v]) =>
                (u === l.from && v === l.to) || (u === l.to && v === l.from),
            );
            const line = geometry(key, l, l.from, l.to, positions),
              mid = line.point(0.5);
            return (
              <g key={n} data-network-link={`${l.from}-${l.to}`}>
                <path
                  d={line.d}
                  fill="none"
                  stroke={cut ? C.red : C.line}
                  strokeWidth="5"
                  strokeDasharray={cut || l.dashed ? "9 8" : undefined}
                />
                {cut && (
                  <Label x={mid.x} y={mid.y + 8} size={35} color={C.red}>
                    ×
                  </Label>
                )}
                {l.label && (
                  <Label x={mid.x} y={mid.y - 15} size={15} color={C.muted}>
                    {l.label}
                  </Label>
                )}
                {key === "routing/ospf" &&
                  l.from.startsWith("R") &&
                  l.to.startsWith("R") && (
                    <Label x={mid.x} y={mid.y - 12} size={17} color={C.gold}>
                      {["R1-R2", "R2-R5"].includes(l.from + "-" + l.to)
                        ? 10
                        : ["R1-R3", "R3-R4", "R4-R5"].includes(
                              l.from + "-" + l.to,
                            )
                          ? 2
                          : 4}
                    </Label>
                  )}
              </g>
            );
          })}
          {context.nodes.map((n) => (
            <g key={n.id}>
              <Actor
                id={n.id}
                {...positions[n.id]}
                name={n.label}
                art={n.art}
                detail={
                  key === "hsrp/failover" && i === 6 && n.id === "A"
                    ? "误设真实网关 .1"
                    : n.detail
                }
                active={moment.focus.includes(n.id)}
                size={key === "routing/ospf" ? 62 : 80}
                off={
                  key === "hsrp/failover" &&
                  [2, 3, 6].includes(i) &&
                  n.id === "R1"
                }
              />
              {nodeStatus(key, i, p, n.id) && (
                <g>
                  <rect
                    x={positions[n.id].x - (key === "routing/ospf" ? 70 : 91)}
                    y={positions[n.id].y - 79}
                    width={key === "routing/ospf" ? 140 : 182}
                    height="29"
                    rx="8"
                    fill={C.paper}
                    stroke={C.teal}
                  />
                  <Label
                    x={positions[n.id].x}
                    y={positions[n.id].y - 59}
                    size={key === "routing/ospf" ? 14 : 15}
                    color={C.teal}
                  >
                    {nodeStatus(key, i, p, n.id)}
                  </Label>
                </g>
              )}
            </g>
          ))}
          <NetworkUnifiedMechanism {...props} p={p} positions={positions} />
          {flow.routes.map((route, n) => {
            const staggeredFragment = key === "datagram/fragment" && i === 4;
            const ospfHello = key === "routing/ospf" && i === 0,
              ospfFlood = key === "routing/ospf" && i === 1;
            const floodStage = [0, 0, 0.25, 0.25, 0.25, 0.5, 0.5, 0.75][n] || 0;
            const handoffStart =
              key === "hsrp/failover"
                ? i === 3
                  ? 0.4
                  : i === 5
                    ? 0.5
                    : i === 8
                      ? 0.6
                      : 0
                : 0;
            let start =
              handoffStart ||
              (ospfHello
                ? n < 9
                  ? 0
                  : 0.5
                : ospfFlood
                  ? floodStage
                  : staggeredFragment
                    ? n * 0.19
                    : flow.parallel
                      ? 0
                      : n / flow.routes.length);
            let end = ospfHello
              ? n < 9
                ? 0.5
                : 1
              : ospfFlood
                ? floodStage + 0.25
                : flow.parallel
                  ? 1
                  : (n + 1) / flow.routes.length;
            if (staggeredFragment) {
              start = [0, 0.12, 0.24][n];
              end = [0.55, 0.78, 1][n];
            }
            if (key === "routing/ospf" && i === 7) {
              start = 0.35 + n * 0.325;
              end = 0.35 + (n + 1) * 0.325;
            }
            if (
              (key === "nat/static" && [2, 4].includes(i)) ||
              (key === "vpn/tunnel" && i === 5)
            )
              start = 0.45;
            if (key === "nat/dynamic" && i === 4) start = 0.3;
            if (p < start || (p > end && n !== flow.routes.length - 1))
              return null;
            let t = portion(p, start, end);
            const cacheReception =
              (key === "arp/resolution" && i === 2) ||
              (key === "arp/spoofing" && i === 1);
            if (cacheReception) {
              if (p > 0.65) return null;
              t = portion(p, 0, 0.65);
            }
            if (key === "routing/rip" && [1, 2].includes(i)) {
              if (p > 0.65) return null;
              t = portion(p, 0, 0.65);
            }
            if (key === "routing/rip-campus" && [1, 4].includes(i))
              t = portion(p, 0, 0.6);
            if (key === "routing/static" && i === 2) t = portion(p, 0, 0.5);
            if (
              (key === "nat/pat" && i < 2) ||
              (key === "nat/dynamic" && i === 0)
            )
              t =
                p < 0.4
                  ? 0.5 * portion(p, 0, 0.4)
                  : p < 0.65
                    ? 0.5
                    : 0.5 + 0.5 * portion(p, 0.65, 1);
            if (key === "nat/pat" && i === 2) t = portion(p, 0, 0.6);
            if (key === "nat/dynamic" && i === 4)
              t =
                p < 0.7
                  ? 0.5 * portion(p, 0.3, 0.7)
                  : p < 0.85
                    ? 0.5
                    : 0.5 + 0.5 * portion(p, 0.85, 1);
            if (key === "routing/aggregate" && i === 7)
              t =
                p < 0.3
                  ? portion(p, 0, 0.3) / 3
                  : p < 0.6
                    ? 1 / 3
                    : 1 / 3 + (2 / 3) * portion(p, 0.6, 1);
            if (key === "acl/filter" && i >= 3 && i !== 9) {
              const checkpoint = route.indexOf("R") / (route.length - 1);
              t =
                p < 0.36
                  ? (p / 0.36) * checkpoint
                  : p < 0.78
                    ? checkpoint
                    : checkpoint + (1 - checkpoint) * portion(p, 0.78, 1);
            }
            let label = flow.labels[n];
            // A broadcast is one frame until the switch, then copies leave different ports.
            if (flow.parallel && key === "arp/resolution" && n > 0 && t < 0.5)
              return null;
            if (key === "nat/pat" && i < 2)
              label =
                p < 0.6
                  ? `源 .10.${i ? "20" : "10"}:51000`
                  : `源 198.51.100.2:${i ? 51001 : 51000}`;
            if (key === "nat/dynamic" && [0, 1, 4].includes(i))
              label =
                p < (i === 0 ? 0.6 : i === 4 ? 0.82 : 0.5)
                  ? `源 .10.${i === 0 ? 10 : i === 1 ? 20 : 30}:52000`
                  : `源 192.0.2.${i === 1 ? 101 : 100}:52000`;
            if (key === "vpn/tunnel" && i === 4) label = "外层目的 203.0.113.2";
            if (key === "routing/rip" && i === 3)
              label = p < 0.5 ? "R1 介绍 A 网段" : "R2 新生成 A 网段介绍";
            const failed =
              flow.broken &&
              (key !== "acl/filter" || p > 0.84) &&
              (key !== "routing/static" || i !== 2 || p > 0.92);
            return (
              <Traveling
                key={n}
                route={route}
                t={t}
                label={label}
                positions={positions}
                links={links}
                lessonKey={key}
                color={
                  failed
                    ? C.red
                    : /回复|回应|应答/.test(label)
                      ? C.gold
                      : /LSA|Hello|通告|更新|介绍|同步|ARP/.test(label)
                        ? C.blue
                        : C.teal
                }
                broken={failed}
                compact={ospfHello && n % 9 > 1}
              />
            );
          })}
        </>
      )}
    </svg>
  );
}
