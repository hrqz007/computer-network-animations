import type { ReactNode } from "react";
import type { ActionSceneProps } from "./actionTypes";
import { ArtSprite } from "./StoryArt";
import type { ArtId } from "./storyArtData";
import { networkActions } from "./networkActions";
import { NetworkFocus } from "./NetworkFocus";
import IpStoryScene, {
  MaskVisual,
  AndVisual,
  OctetVisual,
  GatewayVisual,
} from "./IpScene";
import RipStoryScene from "./RipScene";
import IcmpStoryScene from "./IcmpScene";
import FragmentStoryScene from "./FragmentScene";
import StaticNatStoryScene from "./StaticNatScene";

const teal = "#087365",
  amber = "#a86213",
  blue = "#315f8c",
  red = "#ad4437",
  ink = "#173e43",
  paper = "#fffdf5";
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const phase = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
type Point = readonly [number, number];

function Text({
  x,
  y,
  children,
  size = 21,
  color = ink,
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
      fontFamily="inherit"
      fontWeight={600}
      textAnchor={anchor}
      fill={color}
    >
      {children}
    </text>
  );
}
function Board({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg viewBox="0 0 900 370" role="img" aria-label={label} width="100%">
      <title>{label}</title>
      <rect
        x={4}
        y={4}
        width={892}
        height={362}
        rx={22}
        fill="#f8f7ec"
        stroke="#d6e1d1"
      />
      {children}
    </svg>
  );
}
function Card({
  x,
  y,
  w = 300,
  label,
  value,
  color = teal,
}: {
  x: number;
  y: number;
  w?: number;
  label: string;
  value: string;
  color?: string;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={61}
        rx={9}
        fill={paper}
        stroke={color}
      />
      <Text x={x + 14} y={y + 22} size={15} anchor="start" color={color}>
        {label}
      </Text>
      <Text x={x + w / 2} y={y + 47} size={18}>
        {value}
      </Text>
    </g>
  );
}
function Device({
  id,
  at,
  art = "networkRouter",
  label = id,
  dim = false,
}: {
  id: string;
  at: Point;
  art?: ArtId;
  label?: string;
  dim?: boolean;
}) {
  return (
    <g opacity={dim ? 0.35 : 1}>
      <ArtSprite art={art} x={at[0] - 37} y={at[1] - 33} w={74} h={66} />
      <Text x={at[0]} y={at[1] + 47} size={19}>
        {label}
      </Text>
    </g>
  );
}
function Wire({
  a,
  b,
  color = "#b4c5b9",
  cut = false,
}: {
  a: Point;
  b: Point;
  color?: string;
  cut?: boolean;
}) {
  return (
    <g>
      <line
        x1={a[0]}
        y1={a[1]}
        x2={b[0]}
        y2={b[1]}
        stroke={cut ? red : color}
        strokeWidth={4}
        strokeDasharray={cut ? "7 6" : undefined}
      />
      {cut && (
        <Text
          x={(a[0] + b[0]) / 2}
          y={(a[1] + b[1]) / 2 + 8}
          size={30}
          color={red}
        >
          ×
        </Text>
      )}
    </g>
  );
}
function Packet({
  path,
  p,
  label = "数据",
  color = teal,
}: {
  path: Point[];
  p: number;
  label?: string;
  color?: string;
}) {
  const time = clamp(p) * (path.length - 1),
    i = Math.min(Math.floor(time), path.length - 2);
  const a = path[i],
    b = path[i + 1],
    t = time - i;
  const x = a[0] + (b[0] - a[0]) * t,
    y = a[1] + (b[1] - a[1]) * t;
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x={-19}
        y={-14}
        width={38}
        height={26}
        rx={5}
        fill={color}
        stroke="white"
        strokeWidth={2}
      />
      <path d="M-14 -8L0 2L14 -8" stroke="white" fill="none" strokeWidth={2} />
      <rect
        x={-50}
        y={-40}
        width={100}
        height={22}
        rx={7}
        fill={paper}
        opacity={0.96}
      />
      <Text x={0} y={-24} size={15} color={color}>
        {label}
      </Text>
    </g>
  );
}
function MovingList({
  rows,
  p,
  selected,
}: {
  rows: string[];
  p: number;
  selected?: number;
}) {
  const active =
    selected ?? Math.min(rows.length - 1, Math.floor(p * rows.length));
  return (
    <g>
      {rows.map((row, i) => (
        <g key={i}>
          <rect
            x={300}
            y={63 + i * 54}
            width={557}
            height={42}
            rx={7}
            fill={i === active ? "#d9efe3" : paper}
            stroke={i === active ? teal : "#c2d1c6"}
            strokeWidth={i === active ? 2 : 1}
          />
          <Text
            x={325}
            y={90 + i * 54}
            anchor="start"
            size={19}
            color={i === active ? teal : ink}
          >
            {row}
          </Text>
          {i === active && (
            <path d={`M282 ${74 + i * 54}l13 10-13 10z`} fill={teal} />
          )}
        </g>
      ))}
    </g>
  );
}

function SviAction({ index, p }: ActionSceneProps) {
  const A: Point = [92, 135],
    C: Point = [92, 245],
    V10: Point = [340, 169],
    V20: Point = [560, 169],
    B: Point = [808, 135];
  const configured = index > 1 || (index === 1 && p > 0.25);
  const routed = index > 2 || (index === 2 && p > 0.45);
  let path: Point[] = [A, C],
    label = "ARP 广播",
    color = teal;
  if (index === 3) {
    path = [A, V10, A, V10];
    label = p < 0.34 ? "询问网关" : p < 0.67 ? "ARP 应答" : "给 B 的包";
  }
  if (index === 4) {
    path = [V10, [450, 169], V20];
    label = "查目的 IP";
  }
  if (index === 5) {
    path = [V20, B, V20];
    label = p < 0.5 ? "新 ARP" : "B 的应答";
    color = amber;
  }
  if (index === 6) {
    path = [V20, B];
    label = "新以太网帧";
    color = amber;
  }
  if (index === 7) {
    path = [B, V20, V10, A];
    label = "Echo Reply";
    color = blue;
  }
  return (
    <Board label="跟一封信跨过两个 VLAN">
      <rect x={20} y={54} width={240} height={249} rx={18} fill="#e2f0e7" />
      <rect x={640} y={54} width={240} height={249} rx={18} fill="#f5e9d3" />
      <Text x={140} y={36} color={teal}>
        VLAN 10
      </Text>
      <Text x={760} y={36} color={amber}>
        VLAN 20
      </Text>
      <Wire a={A} b={V10} />
      <Wire a={C} b={V10} />
      <Wire a={V20} b={B} />
      <rect
        x={283}
        y={81}
        width={334}
        height={211}
        rx={16}
        fill={paper}
        stroke="#9eafa5"
      />
      <ArtSprite art="switch" x={398} y={87} w={104} h={65} />
      <Text x={450} y={269} size={17}>
        {routed ? "三层交换机 · ip routing 已启用" : "三层交换机"}
      </Text>
      <Device id="A" at={A} art="laptop" label="A · .10.10" />
      <Device id="C" at={C} art="studentC" label="同班 C" />
      <Device id="B" at={B} art="server" label="B · .20.20" />
      {routed && <Wire a={V10} b={V20} color={teal} />}
      {[V10, V20].map((v, i) => (
        <g key={i} opacity={configured ? 1 : 0.25}>
          <rect
            x={v[0] - 45}
            y={v[1] - 22}
            width={90}
            height={44}
            rx={10}
            fill={i === 0 ? "#d8eddf" : "#f5e5c4"}
            stroke={i === 0 ? teal : amber}
          />
          <Text x={v[0]} y={v[1] + 6} size={17}>
            {"SVI " + (i === 0 ? "10" : "20")}
          </Text>
          <Text x={v[0]} y={v[1] + 49} size={16}>
            {i === 0 ? ".10.1" : ".20.1"}
          </Text>
        </g>
      ))}
      {index === 1 ? (
        <g opacity={clamp(p * 2)}>
          <Text x={450} y={322} color={teal}>
            两个 SVI 就绪，主机分别填写自己的网关
          </Text>
        </g>
      ) : index === 2 ? (
        <g>
          <rect
            x={357}
            y={224}
            width={186 * p}
            height={12}
            rx={6}
            fill={teal}
          />
          <Text x={450} y={324} color={teal}>
            {p < 0.45
              ? "准备打开路由功能"
              : "路由表加入 .10.0/24 和 .20.0/24 两条直连记录"}
          </Text>
        </g>
      ) : (
        <>
          <Packet path={path} p={p} label={label} color={color} />
          <Text x={450} y={336} size={20}>
            {index === 0
              ? p > 0.7
                ? "广播仅在 VLAN 10，尚无 SVI 回答"
                : "寻找自己的网关 .10.1"
              : index === 4
                ? p > 0.45
                  ? "TTL 64 → 63，选择 VLAN 20 出口"
                  : "拆掉本程以太网包装，读取 IP 目的"
                : index === 6
                  ? "新帧的 MAC 指向 B，IP 目的仍为 192.168.20.20"
                  : index === 7
                    ? "目的 IP 换成 A，按回程重新查路与封帧"
                    : "只追踪当前这一份报文"}
          </Text>
        </>
      )}
    </Board>
  );
}

function VpnAction({ index, p }: ActionSceneProps) {
  const names = ["A", "GA", "P1", "P2", "GB", "B"];
  const pts: Point[] = [
    [67, 145],
    [217, 145],
    [367, 145],
    [517, 145],
    [667, 145],
    [817, 145],
  ];
  const wrapped = [3, 4, 6, 7, 8].includes(index) && (index !== 3 || p > 0.4);
  const encrypted = wrapped && index !== 7;
  const destination = index === 6 ? "198.51.100.1" : "203.0.113.2";
  const path =
    index === 0
      ? [pts[0], pts[1]]
      : index === 5
        ? [pts[4], pts[5]]
        : index === 6
          ? [pts[5], pts[4], pts[3], pts[2], pts[1], pts[0]]
          : [pts[1], pts[2], pts[3], pts[4]];
  return (
    <Board label="原 IP 包穿过两校隧道">
      <Text x={142} y={46}>
        甲校
      </Text>
      <Text x={442} y={46} color={blue}>
        公网
      </Text>
      <Text x={742} y={46}>
        乙校
      </Text>
      {pts.slice(1).map((v, i) => (
        <Wire key={i} a={pts[i]} b={v} />
      ))}
      {pts.map((at, i) => (
        <Device
          key={i}
          id={names[i]}
          at={at}
          art={i === 0 ? "laptop" : i === 5 ? "server" : "networkRouter"}
        />
      ))}
      {index === 2 ? (
        <>
          <Packet
            path={[pts[1], pts[4], pts[1]]}
            p={p}
            label="验证与协商"
            color={blue}
          />
          <Card
            x={187}
            y={226}
            w={526}
            label="安全关联"
            value={
              p < 0.5 ? "准备 GA → GB 的保护记录" : "两个方向分别具有保护记录"
            }
          />
        </>
      ) : index === 3 ? (
        <g>
          <rect
            x={190 + 120 * (1 - p)}
            y={218}
            width={520 - 240 * (1 - p)}
            height={84}
            rx={13}
            fill={encrypted ? "#dce9f3" : "#d9efe3"}
            stroke={encrypted ? blue : teal}
            strokeWidth={3}
          />
          <Text x={450} y={247} size={18}>
            {wrapped ? "外层目的 " + destination : "原始 IP 包"}
          </Text>
          <Text x={450} y={280} size={20}>
            {encrypted ? "受保护的原 IP 包" : ".10.10 → .20.20"}
          </Text>
        </g>
      ) : (
        <>
          <Packet
            path={path}
            p={index === 8 ? Math.min(p, 0.95) : p}
            label={
              index === 8
                ? "验证失败"
                : encrypted
                  ? "隧道包"
                  : index === 7
                    ? "GRE 包"
                    : "原 IP 包"
            }
            color={index === 8 && p > 0.7 ? red : wrapped ? blue : teal}
          />
          <Card
            x={140}
            y={232}
            w={620}
            label={wrapped ? "公网搬运时按外层目的选路" : "两端主机的原始地址"}
            value={
              index === 8 && p > 0.7
                ? "GB 丢弃验证失败的数据"
                : wrapped
                  ? "外层目的 " +
                    destination +
                    "　｜　" +
                    (encrypted ? "正文被保护" : "GRE 正文可读")
                  : "192.168.10.10 → 192.168.20.20"
            }
          />
        </>
      )}
      <Text x={450} y={339} size={19} color={index === 8 ? red : ink}>
        {
          [
            "电脑先把去异网的原包交给本地网关",
            p < 0.5
              ? "路由与保护范围选中乙校网段"
              : "到公网对端 GB 的底层路径必须先可达",
            "身份验证失败就不能建立本例的有效保护关系",
            "原 IP 包进入保护层，再加公网认识的外层 IP",
            "沿途只依据外层地址继续送到 GB",
            p < 0.5 ? "GB 检查保护信息并解密" : "GB 恢复原包，按内层目的交给 B",
            "回复使用反向安全关联，两端内外地址都交换方向",
            "GRE 提供隧道封装，本身没有为正文加密",
            p < 0.7
              ? "被修改的保护数据到达 GB"
              : "校验不通过，停止交付；选流与回程也需正确配置",
          ][index]
        }
      </Text>
    </Board>
  );
}

function HsrpAction({ index, p }: ActionSceneProps) {
  const pc: Point = [90, 183],
    sw: Point = [262, 183],
    r1: Point = [490, 100],
    r2: Point = [490, 263],
    net: Point = [797, 183];
  const failed = index === 2 || index === 3 || (index === 6 && p > 0.4);
  const upperFailure = index === 7 || index === 8;
  const activeR2 =
    (index === 3 && p > 0.38) ||
    index === 4 ||
    (index === 5 && p < 0.55) ||
    (index === 8 && p > 0.55);
  const gateway = index === 6 ? "192.168.1.1" : "192.168.1.254";
  const chosen = activeR2 ? r2 : r1;
  const stop = index === 2 || (index === 6 && p > 0.4) || index === 7;
  return (
    <Board label="虚拟网关身份随主备交接">
      <Text x={450} y={37}>
        电脑填写的网关　{gateway}
      </Text>
      <Wire a={pc} b={sw} />
      <Wire a={sw} b={r1} cut={failed} />
      <Wire a={sw} b={r2} />
      <Wire a={r1} b={net} cut={upperFailure} />
      <Wire a={r2} b={net} />
      <Device id="PC" at={pc} art="laptop" label="小安" />
      <Device id="S" at={sw} art="switch" label="交换机" />
      <Device
        id="R1"
        at={r1}
        dim={failed}
        label={"R1 · " + (failed ? "停机" : activeR2 ? "备用" : "主用")}
      />
      <Device id="R2" at={r2} label={"R2 · " + (activeR2 ? "主用" : "备用")} />
      <Device id="服务器" at={net} art="server" />
      {index === 0 ? (
        <Packet path={[pc, sw, r1]} p={p} label="设虚拟网关" />
      ) : index === 2 ? (
        <>
          <Packet
            path={[r1, r2]}
            p={Math.min(0.3, p)}
            label="Hello 中断"
            color={red}
          />
          <rect x={359} y={176} width={247} height={17} rx={8} fill="#e9e5d5" />
          <rect
            x={359}
            y={176}
            width={247 * p}
            height={17}
            rx={8}
            fill={amber}
          />
          <Text x={483} y={223} size={17} color={amber}>
            等待 Hold 到期
          </Text>
        </>
      ) : index === 3 || index === 5 || index === 8 ? (
        <>
          <Packet
            path={[sw, chosen, net]}
            p={phase(p, 0.58, 1)}
            label="新数据"
          />
          <Text x={450} y={189} size={17} color={teal}>
            {p < 0.55 ? "角色与出口正在更新" : "虚拟 MAC 的出口已更新"}
          </Text>
        </>
      ) : (
        <Packet
          path={stop ? [pc, sw, r1] : [pc, sw, chosen, net]}
          p={p}
          label={index === 1 ? "ARP 后发帧" : "新数据"}
          color={stop && p > 0.8 ? red : teal}
        />
      )}
      <Text x={450} y={347} size={19}>
        {
          [
            "R1 的真实地址 .1，R2 的真实地址 .2，共用虚拟窗口 .254",
            "电脑获知虚拟 MAC，交换机把帧交给当前主用 R1",
            "在检测与切换期间，数据可能暂时丢失",
            p < 0.38
              ? "Hold 到期，准备接手"
              : "R2 使用同一虚拟 IP 与虚拟 MAC 接收新帧",
            "R1 恢复但未启用抢占，R2 继续主用",
            p < 0.55
              ? "恢复后的 R1 具备较高优先级并启用抢占"
              : "R1 取回虚拟窗口，再验证新包",
            "使用真实 .1 的电脑，无法自动获得虚拟 .254 的接替",
            "内侧 Hello 还在，单靠心跳看不见上联故障",
            p < 0.55
              ? "跟踪发现上联故障，R1 优先级下降"
              : "满足抢占条件后 R2 接替，再验证新上联",
          ][index]
        }
      </Text>
    </Board>
  );
}

function AclAction({ index, p }: ActionSceneProps) {
  const rows =
    index === 7
      ? [
          "10　拒绝学生网 → 网站 TCP 80",
          "20　允许小安 → 网站 TCP 80",
          "30　允许学生网 → DNS UDP 53",
          "表尾　隐含拒绝其他流量",
        ]
      : [
          "10　允许小安 → 网站 TCP 80",
          "20　拒绝学生网 → 网站 TCP 80",
          "30　允许学生网 → DNS UDP 53",
          "表尾　隐含拒绝其他流量",
        ];
  const targets: Record<number, number> = {
    3: 0,
    4: 1,
    5: 2,
    6: 3,
    7: 0,
    8: 3,
    10: 3,
  };
  const last = targets[index] ?? 2;
  const cursor = Math.min(last, Math.floor(p * (last + 1)));
  const hit = p > 0.85 && index >= 3 && index !== 9;
  const denied = [4, 6, 7, 8, 10].includes(index);
  const person =
    index <= 3 || index === 7 || index === 9
      ? "小安"
      : index === 8
        ? "教师"
        : index === 10
          ? "服务器"
          : "小白";
  const service =
    index === 5
      ? "UDP 53"
      : index === 6
        ? "ICMP"
        : index === 10
          ? "TCP 源 80"
          : "TCP 80";
  const bind = index === 8 ? "G0/2 out" : index >= 9 ? "G0/0 out" : "G0/0 in";
  const bypass = index === 9;
  return (
    <Board label="从上往下匹配，命中后停止">
      <ArtSprite
        art={
          person === "小安"
            ? "studentA"
            : person === "服务器"
              ? "server"
              : "studentB"
        }
        x={52}
        y={70}
        w={162}
        h={153}
      />
      <Text x={132} y={251}>
        {index < 3 ? "报文通行单" : person}
      </Text>
      <Text x={132} y={281} size={18} color={blue}>
        {service}
      </Text>
      <Text x={450} y={36}>
        规则安装位置　{bind}
      </Text>
      {index === 0 ? (
        <g>
          {[
            "源 IP　192.168.10.10",
            "目的 IP　192.168.30.2",
            "协议 TCP　目的端口 80",
          ].map((label, i) => (
            <g key={label} opacity={p >= i * 0.25 ? 1 : 0.12}>
              <Card
                x={300}
                y={65 + i * 73}
                w={547}
                label={"核对字段 " + (i + 1)}
                value={label}
              />
            </g>
          ))}
        </g>
      ) : (
        <>
          <MovingList
            rows={rows}
            p={p}
            selected={
              index === 1 ? undefined : index === 2 ? 0 : bypass ? -1 : cursor
            }
          />
          {bypass ? (
            <Packet
              path={[
                [230, 302],
                [842, 302],
              ]}
              p={p}
              label="请求绕过本表"
              color={blue}
            />
          ) : index === 2 ? (
            <Packet
              path={[
                [230, 105],
                [320, 105],
              ]}
              p={p}
              label="进入 G0/0"
            />
          ) : (
            index >= 3 && (
              <Text
                x={590}
                y={319}
                size={24}
                color={hit ? (denied ? red : teal) : blue}
              >
                {hit
                  ? denied
                    ? "本次拒绝，包在这里停止"
                    : "本次允许，继续按路由转发"
                  : "逐行核对字段…"}
              </Text>
            )
          )}
          {index >= 3 && !bypass && (
            <g>
              <Packet
                path={[
                  [229, 84],
                  [283, 84 + 54 * cursor],
                ]}
                p={Math.min(1, p * 4)}
                label="待检查"
                color={hit && denied ? red : teal}
              />
              <path
                d={`M809 ${84 + 54 * last}l${24 * phase(p, 0.82, 1)} ${denied ? 0 : -19 * phase(p, 0.82, 1)}`}
                stroke={hit && denied ? red : teal}
                strokeWidth={6}
              />
            </g>
          )}
        </>
      )}
      <Text x={450} y={349} size={18} color={index === 7 ? red : ink}>
        {
          [
            "同一个人的不同报文，也可能匹配不同规则",
            "通配符 0.0.0.255 使末段不参与地址核对",
            "进入路由器接口是 in，从接口离开是 out",
            "第一条已允许，后面的拒绝不会再处理这个包",
            "第一条不匹配小白，第二条命中并拒绝",
            "前两条检查 TCP 80，第三条允许 UDP 53",
            "三条都不匹配，最后隐含拒绝",
            "相同的小安请求先撞上大范围拒绝，例外失效",
            "教师流量也经过服务器侧出口，进入本表检查",
            "请求由 G0/0 入、G0/2 出，没有经过 G0/0 out",
            "回复源目的互换，原有规则不会自动允许回程",
          ][index]
        }
      </Text>
    </Board>
  );
}

function V6Action({ index, p }: ActionSceneProps) {
  const raw = ["2001", "0db8", "0010", "0001", "0000", "0000", "0000", "000a"];
  const short = ["2001", "db8", "10", "1", "0", "0", "0", "a"];
  const pfx = index === 7 ? 60 : 64;
  const invalid = ["2001:db8::1::a", "2001:db8:10:1:0:0:a", "2001:db8:10:1::G"];
  const invalidIndex = Math.min(2, Math.floor(p * 3));
  const sample = invalid[invalidIndex];
  const collapse = (index === 2 && p > 0.45) || (index === 3 && p < 0.5);
  return (
    <Board label="把 IPv6 门牌展开、压缩和划分前缀">
      <ArtSprite art="laptop" x={32} y={15} w={100} h={82} />
      <Text x={485} y={61}>
        {index === 4
          ? "检查三种不合法写法"
          : index === 5
            ? "只压缩一段连续全零组"
            : index === 8
              ? "读回短写法，辨别特殊地址"
              : "每组 16 位，八组合成 128 位"}
      </Text>
      {index === 4 ? (
        <>
          <Card
            x={115}
            y={130}
            w={670}
            label="当前待检查的写法"
            value={sample}
            color={red}
          />
          <path
            d="M-10 -10L10 10 M10 -10L-10 10"
            transform={`translate(450 215) scale(${clamp(p * 3 - invalidIndex)})`}
            stroke={red}
            strokeWidth={5}
          />
          <Text x={450} y={248} size={23} color={red}>
            {
              [
                "出现两处 ::，零组无法唯一分配",
                "只有七组，缺少表示省略位置的 ::",
                "G 超出十六进制数字范围",
              ][Math.min(2, Math.floor(p * 3))]
            }
          </Text>
        </>
      ) : index === 5 ? (
        <>
          <Card
            x={88}
            y={109}
            w={724}
            label="最长的三个零组被折起"
            value={p < 0.5 ? "2001:db8:0:1:0:0:0:8" : "2001:db8:0:1::8"}
          />
          <path
            d={`M${490 + 110 * phase(p, 0, 0.5)} 175h${160 - 110 * phase(p, 0, 0.5)}`}
            stroke={teal}
            strokeWidth={6}
          />
          <Card
            x={88}
            y={200}
            w={724}
            label="同长时，推荐压缩最左的一段"
            value={p < 0.5 ? "2001:db8:0:0:1:0:0:1" : "2001:db8::1:0:0:1"}
          />
        </>
      ) : index === 8 ? (
        <>
          <Card
            x={137}
            y={122}
            w={626}
            label="设备输出中的短地址"
            value={
              p < 0.5
                ? "2001:db8:10:1::a"
                : "2001:0db8:0010:0001:0000:0000:0000:000a"
            }
          />
          <rect
            x={235}
            y={198}
            width={430 * p}
            height={10}
            rx={5}
            fill={teal}
          />
          <Text x={450} y={251} color={blue}>
            {p < 0.7 ? "::　未指定地址" : "::1　环回地址"}
          </Text>
        </>
      ) : (
        <>
          {raw.map((val, i) => {
            const zero = i >= 4 && i <= 6;
            if (collapse && zero && i !== 4) return null;
            const x = 31 + i * 106,
              width = collapse && zero ? 310 : 98;
            let display = index === 0 ? val : short[i];
            if (index === 0 && i > Math.floor(p * 8)) display = "·";
            if (index === 1 && p < i / 8) display = val;
            if (collapse && zero) display = "::";
            if (index >= 6 && p > 0.5 && i >= 4) display = "0";
            if (index === 7 && p > 0.5 && i === 3) display = "0";
            return (
              <g
                key={i}
                opacity={index === 0 && i > Math.floor(p * 8) ? 0.15 : 1}
              >
                <rect
                  x={x}
                  y={128}
                  width={width}
                  height={65}
                  rx={10}
                  fill={zero ? "#d9efe2" : paper}
                  stroke={zero ? teal : "#aebfaf"}
                />
                {index === 1 && (
                  <rect
                    x={x + 7}
                    y={180}
                    width={80 * clamp(p * 8 - i)}
                    height={5}
                    fill={amber}
                  />
                )}
                <Text x={x + width / 2} y={170} size={24}>
                  {display}
                </Text>
                <Text x={x + width / 2} y={220} size={16}>
                  {collapse && zero ? "三组零" : "第 " + (i + 1) + " 组"}
                </Text>
              </g>
            );
          })}
          {index >= 6 && (
            <>
              <path
                d={`M${31 + (pfx / 16) * 106 * phase(p, 0, 0.5)} 110V239`}
                stroke={amber}
                strokeWidth={4}
              />
              <Text x={450} y={282} size={21}>
                {index === 6
                  ? "前四组为 /64 前缀，右边清零得到网络前缀"
                  : "/60 还要把第四组末四位清零"}
              </Text>
            </>
          )}
        </>
      )}
      <Text x={450} y={338} size={19}>
        {
          [
            "四个十六进制数字表示一组，A 对应十进制的 10",
            p < 0.6 ? "逐组去掉前导零" : "0800 → 800，尾部的两个零仍须保留",
            "三个连续全零组，可用一个双冒号代表",
            "可见五组，双冒号展开时补回三组",
            "输入合法，才能唯一还原完整地址",
            "只压缩一段，最长优先，同长时最左优先",
            "A 与 B 尾号不同，但 /64 前缀相同",
            "前缀按位计数，可以落在一组内部",
            "缩写既要能还原，也要结合其地址用途",
          ][index]
        }
      </Text>
    </Board>
  );
}

const routePoints: Record<string, Point> = {
  R1: [89, 176],
  R2: [281, 81],
  R3: [281, 253],
  R4: [602, 253],
  R5: [804, 176],
  R6: [422, 71],
  R7: [506, 135],
  R8: [625, 135],
};
const campusLinks = ["12", "25", "13", "34", "45"];
const allLinks = [...campusLinks, "26", "67", "78", "84"];
function RouteAction({ lessonKey, index, p }: ActionSceneProps) {
  const ospf = lessonKey === "routing/ospf";
  if (ospf && index === 4) return <OspfChoice p={p} />;
  const ids = ospf ? Object.keys(routePoints) : ["R1", "R2", "R3", "R4", "R5"];
  const links = ospf ? allLinks : campusLinks;
  const cut = ospf
    ? index === 6 || index === 7
      ? "34"
      : ""
    : index >= 3 && index <= 5
      ? "25"
      : "";
  const msg = ospf
    ? [0, 1, 2, 6].includes(index)
    : [0, 1, 4, 6].includes(index);
  let path: string[] = ospf ? ["R1", "R3", "R4", "R5"] : ["R1", "R2", "R5"];
  if (ospf && index <= 2) path = ["R3", "R1", "R2"];
  if (ospf && index === 6) path = ["R3", "R1", "R2", "R5", "R4"];
  if (ospf && index === 7) path = ["R1", "R2", "R5"];
  if (!ospf && index === 0) path = ["R5", "R2"];
  if (!ospf && index === 1) path = ["R5", "R2", "R1"];
  if (!ospf && index === 3) path = ["R1", "R2"];
  if (!ospf && (index === 4 || index === 5))
    path = index === 4 ? ["R5", "R4", "R3", "R1"] : ["R1", "R3", "R4", "R5"];
  const roundTrip = ospf
    ? [5, 7, 8].includes(index)
    : [2, 5, 6].includes(index);
  if (roundTrip) path = [...path, ...path.slice(0, -1).reverse()];
  const activeEdges = new Set(
    path.slice(1).map((n, i) => [path[i], n].sort().join("")),
  );
  const color = msg ? amber : teal;
  const title = ospf
    ? [
        "Hello 找邻居",
        "LSA 告诉邻居身边有哪些路",
        "逐台补齐区域地图",
        "从 R1 累加最小代价",
        "比较到服务器网段的完整代价",
        "数据与回复按各自路由表行进",
        "链路中断，新版本向外传播",
        "更新后改走 R2 方向",
        "恢复邻接和更新，再验证新包",
      ][index]
    : [
        "R5 向两边报出服务器方向",
        "两条候选，比较跳数",
        "先验证上方短路径",
        "R2—R5 中断，旧路受阻",
        "更新逐轮到达 R1",
        "新包沿 R3、R4 下路往返",
        "线路恢复，较短路重新学回来",
      ][index];
  return (
    <Board label={title}>
      <Text x={450} y={34} size={23}>
        {title}
      </Text>
      {links.map((l) => (
        <Wire
          key={l}
          a={routePoints["R" + l[0]]}
          b={routePoints["R" + l[1]]}
          cut={l === cut}
          color={
            activeEdges.has(["R" + l[0], "R" + l[1]].sort().join(""))
              ? color
              : "#c1cbbd"
          }
        />
      ))}
      {ids.map((id, i) => (
        <g key={id}>
          {ospf && index === 2 && p > i / ids.length && (
            <circle
              cx={routePoints[id][0]}
              cy={routePoints[id][1]}
              r={42}
              fill="#d1eadc"
            />
          )}
          <Device id={id} at={routePoints[id]} />
        </g>
      ))}
      {ospf && index === 3 ? (
        <g>
          {["R1", "R3", "R4", "R5"].map(
            (id, i) =>
              p >= i / 4 && (
                <g key={id}>
                  <circle
                    cx={routePoints[id][0]}
                    cy={routePoints[id][1]}
                    r={43}
                    fill="none"
                    stroke={teal}
                    strokeWidth={4}
                  />
                  <Text
                    x={routePoints[id][0]}
                    y={routePoints[id][1] - 49}
                    color={teal}
                  >
                    {[0, 2, 4, 6][i]}
                  </Text>
                </g>
              ),
          )}
        </g>
      ) : (
        <>
          <Packet
            path={path.map((id) => routePoints[id])}
            p={p}
            label={msg ? (ospf ? "链路状态" : "路由信息") : "用户数据"}
            color={color}
          />
          {!ospf && index === 0 && (
            <Packet
              path={[routePoints.R5, routePoints.R4]}
              p={p}
              label="路由信息"
              color={amber}
            />
          )}
          {ospf && index === 0 && (
            <Packet
              path={[routePoints.R2, routePoints.R1, routePoints.R3]}
              p={p}
              label="Hello"
              color={blue}
            />
          )}
        </>
      )}
      <Text x={450} y={347} size={19}>
        {ospf
          ? index === 3
            ? "先确定 R3，再延伸到 R4、R5；服务器 LAN 另计 1"
            : index === 7
              ? "当前路径 R1 → R2 → R5，服务器网段 Cost 为 21"
              : index === 2
                ? "地图一致后，各台以自己为起点分别计算"
                : index === 4
                  ? "OSPF 比较总代价，LAN 最后一段也在总和里"
                  : index === 6
                    ? "故障首先由两端发现，再让新版本传开"
                    : "用户数据使用当前计算出的路由表"
          : index === 1
            ? "R1 经 R2 为 2 跳，经 R3、R4 为 3 跳"
            : index === 3
              ? "立即寄出的包仍可能使用旧记录，到 R2 后受阻"
              : index === 4
                ? "变化传到后重新选择，稳定后再验证新包"
                : "消息逐邻居交换，数据逐下一跳交付"}
      </Text>
    </Board>
  );
}

function OspfChoice({ p }: { p: number }) {
  const low = new Set(["13", "34", "45"]);
  return (
    <Board label="对照三条候选路径的完整代价">
      <Text x={450} y={41}>
        OSPF 比较到同一服务器网段的累计代价
      </Text>
      <g transform="translate(12 70) scale(.71)">
        {allLinks.map((link) => (
          <Wire
            key={link}
            a={routePoints["R" + link[0]]}
            b={routePoints["R" + link[1]]}
            color={low.has(link) && p > 0.4 ? teal : "#b5c5b9"}
          />
        ))}
        {Object.entries(routePoints).map(([id, at]) => (
          <Device key={id} id={id} at={at} />
        ))}
        {p > 0.6 && (
          <Packet
            path={["R1", "R3", "R4", "R5"].map((id) => routePoints[id])}
            p={phase(p, 0.6, 1)}
            label="选中下路"
          />
        )}
      </g>
      <Card
        x={644}
        y={84}
        w={233}
        label="上路"
        value="10＋10＋1＝21"
        color={blue}
      />
      <rect
        x={656}
        y={153}
        width={204 * phase(p, 0, 0.3)}
        height={7}
        rx={3}
        fill={blue}
      />
      <Card x={644} y={176} w={233} label="下路" value="2＋2＋2＋1＝7" />
      <rect
        x={656}
        y={245}
        width={68 * phase(p, 0.3, 0.6)}
        height={7}
        rx={3}
        fill={teal}
      />
      <Text x={760} y={287} size={17} color={amber}>
        中间备用支路合计 29
      </Text>
      <Text x={450} y={345} size={20}>
        下路总和最小，末尾的 1 是 R5 接入服务器网段的代价
      </Text>
    </Board>
  );
}

function AggregateAction({ index, p }: ActionSceneProps) {
  const starts = [16, 17, 18, 19],
    x = (i: number) => 243 + i * 155;
  const R1: Point = [108, 227],
    R2: Point = [460, 226],
    R3: Point = [785, 226];
  const hole = index === 4,
    other = index === 6 || index === 7,
    loop = index === 8,
    discard = index === 9;
  const destination = other ? 19 : hole ? 17 : 18;
  const target: Point = [x(destination - 16) + 60, 119];
  const route =
    index === 7
      ? [R1, R3, target]
      : loop
        ? [R1, R2, R1, R2, R1]
        : discard
          ? [R1, R2]
          : [R1, R2, target];
  return (
    <Board label="四条同方向路由如何汇总，以及什么时候需要例外">
      <Text x={450} y={37}>
        {index === 1
          ? "只看第三段的共同二进制前缀"
          : index === 5
            ? "把候选汇总展开，检查是否对齐"
            : "四个学院的地址范围"}
      </Text>
      {starts.map((n, i) => (
        <g key={n} opacity={hole && (n === 17 || n === 19) ? 0.25 : 1}>
          <rect
            x={x(i)}
            y={58}
            width={141}
            height={76}
            rx={10}
            fill={other && n === 19 ? "#e6ecf7" : "#dfefe3"}
            stroke={other && n === 19 ? blue : teal}
          />
          <Text x={x(i) + 70} y={87} size={20}>
            {index === 1 ? n.toString(2).padStart(8, "0") : "." + n + ".0/24"}
          </Text>
          <Text x={x(i) + 70} y={115} size={17}>
            {other && n === 19 ? "经 R3" : "经 R2"}
          </Text>
          {index === 1 && (
            <line
              x1={x(i) + 20}
              y1={93}
              x2={x(i) + 20 + Math.min(p * 6, 6) * 12}
              y2={93}
              stroke={amber}
              strokeWidth={4}
            />
          )}
        </g>
      ))}
      {index === 0 || index === 1 || index === 2 ? (
        <g>
          <ArtSprite art="notebook" x={20} y={66} w={165} h={151} />
          <path
            d={`M243 148v22h${606 * p}v-22`}
            fill="none"
            stroke={teal}
            strokeWidth={4}
          />
          <Text x={520} y={219} size={26} color={teal}>
            {p > 0.6 ? "192.168.16.0/22" : "把共同前缀圈起来"}
          </Text>
          <Text x={450} y={280} size={20}>
            {index === 1
              ? "前两段 16 位 ＋ 第三段共同 6 位 ＝ 22 位"
              : "范围是 192.168.16.0 ～ 192.168.19.255"}
          </Text>
        </g>
      ) : index === 5 ? (
        <g>
          <rect
            x={x(0)}
            y={145}
            width={Math.min(606, 303 + 303 * p)}
            height={12}
            rx={4}
            fill={amber}
          />
          <Card
            x={128}
            y={178}
            w={644}
            label="检验相邻的 17 与 18"
            value={
              p < 0.5
                ? "两块相邻，却跨过 /23 的对齐边界"
                : "/23 从偶数第三段起，无法只覆盖 17 与 18"
            }
            color={amber}
          />
          <Text x={450} y={291} size={21}>
            {p > 0.65
              ? "/21 范围 16～23，会额外包含四个 /24"
              : "接着扩大到 /21，再核对覆盖范围"}
          </Text>
        </g>
      ) : (
        <>
          <Wire a={R1} b={R2} />
          <Wire a={R1} b={R3} color={index === 7 ? blue : "#b6c4b8"} />
          <Wire
            a={index === 7 ? R3 : R2}
            b={target}
            color={hole || loop || discard ? red : teal}
          />
          <Device id="R1" at={R1} />
          <Device id="R2" at={R2} />
          <Device id="R3" at={R3} />
          <Packet
            path={route}
            p={p}
            label={"." + destination + ".10"}
            color={hole || loop || discard ? red : teal}
          />
          <Text x={450} y={309} size={18} color={index === 7 ? blue : ink}>
            {index === 7
              ? "192.168.19.0/24 经 R3 比 /22 更具体"
              : discard
                ? p > 0.7
                  ? "无更具体明细，Null0 丢弃，停止回送"
                  : "完整明细存在时，优先于粗汇总的 Null0"
                : loop
                  ? "R1 的汇总指 R2，R2 的默认又送回 R1"
                  : hole
                    ? "汇总把 .17 吸引过来，R2 却没有它的明细出口"
                    : "R1 先看汇总，R2 再查学院明细"}
          </Text>
        </>
      )}
      <Text x={450} y={347} size={18} color={index === 6 || loop ? red : ink}>
        {
          [
            "先核对四块的下一跳相同，再考虑合并",
            "第三段的最低两位遍历 00、01、10、11",
            "确认范围刚好覆盖后，上游四条记录可合成一条",
            "送到 R2 后，还需要更具体的内部路由",
            "被汇总覆盖的范围中可能存在不可达空洞",
            "相邻不一定能够按所希望的前缀整齐合并",
            "学院换了方向，只看旧汇总就会错送",
            "同一个目的，最长匹配的例外记录获胜",
            "真实包会持续消耗 TTL，这里放慢显示回送过程",
            "空洞在汇总设备停止，有效明细仍正常转发",
          ][index]
        }
      </Text>
    </Board>
  );
}

export function NetworkActionScene(props: ActionSceneProps) {
  const { lessonKey } = props;
  if (lessonKey === "intervlan/svi") return <SviAction {...props} />;
  if (lessonKey === "vpn/tunnel") return <VpnAction {...props} />;
  if (lessonKey === "hsrp/failover") return <HsrpAction {...props} />;
  if (lessonKey === "ipv6/address") return <V6Action {...props} />;
  if (lessonKey === "acl/filter") return <AclAction {...props} />;
  if (lessonKey === "routing/rip-campus" || lessonKey === "routing/ospf")
    return <RouteAction {...props} />;
  if (lessonKey === "routing/aggregate") return <AggregateAction {...props} />;
  if (lessonKey.startsWith("ipv4/")) return <IpAction {...props} />;
  if (lessonKey === "routing/rip") return <RipAction {...props} />;
  if (lessonKey === "icmp/trace") return <TraceAction {...props} />;
  if (lessonKey === "datagram/fragment") return <FragmentAction {...props} />;
  if (lessonKey === "nat/static") return <StaticNatAction {...props} />;
  return null;
}

function Original({ lessonKey, index, p }: ActionSceneProps) {
  const parts = networkActions[lessonKey].steps[index].parts;
  const total = parts.reduce((sum, part) => sum + (part.weight ?? 1), 0);
  let remaining = clamp(p) * total,
    part = parts[parts.length - 1];
  for (const candidate of parts) {
    part = candidate;
    if (remaining <= (candidate.weight ?? 1)) break;
    remaining -= candidate.weight ?? 1;
  }
  const local = clamp(remaining / (part.weight ?? 1));
  const progress =
    (part.from ?? 0) + ((part.to ?? 1) - (part.from ?? 0)) * local;
  const id = lessonKey.split("/")[1];
  const Scene = lessonKey.startsWith("ipv4/")
    ? IpStoryScene
    : lessonKey === "routing/rip"
      ? RipStoryScene
      : lessonKey === "icmp/trace"
        ? IcmpStoryScene
        : lessonKey === "datagram/fragment"
          ? FragmentStoryScene
          : StaticNatStoryScene;
  return (
    <svg
      viewBox={
        lessonKey === "datagram/fragment" ? "0 0 1080 620" : "0 0 1080 407"
      }
      role="img"
      aria-label={networkActions[lessonKey].steps[index].title}
    >
      <Scene id={id} step={part.scene} p={progress} />
    </svg>
  );
}

function IpAction(props: ActionSceneProps) {
  const { lessonKey, index, p } = props;
  if (lessonKey === "ipv4/mask") {
    const prefix = index < 2 ? 24 : index === 2 ? 25 : 26;
    const line =
      index === 0 ? 24 * p : index === 2 ? 24 + p : index === 3 ? 25 + p : 24;
    return (
      <svg
        viewBox="0 0 1080 407"
        role="img"
        aria-label="移动前缀线并填充连续掩码"
      >
        <MaskVisual prefix={prefix} line={line} showMask={index !== 0} />
        {index === 1 &&
          Array.from(
            { length: 32 },
            (_, i) =>
              i >= Math.floor(p * 32) && (
                <rect
                  key={i}
                  x={153 + i * 27}
                  y={198}
                  width={20}
                  height={36}
                  rx={4}
                  fill={i < 24 ? "#dbece1" : "#f7e8ce"}
                />
              ),
          )}
        {index === 1 && (
          <rect
            x={151 + 27 * Math.floor(p * 32)}
            y={193}
            width={27}
            height={51}
            fill="none"
            stroke={amber}
            strokeWidth={3}
          />
        )}
      </svg>
    );
  }
  if (lessonKey === "ipv4/and") {
    if (index === 3)
      return (
        <svg
          viewBox="0 0 1080 407"
          role="img"
          aria-label="将 64 与 32 对应的位权计入"
        >
          <OctetVisual value={96} revealed={Math.min(8, Math.ceil(p * 8))} />
        </svg>
      );
    if (index === 4)
      return (
        <Board label="把三段保留值与新计算的第四段组装">
          <ArtSprite art="notebook" x={37} y={49} w={134} h={124} />
          <Text x={503} y={70}>
            192.168.10.108 AND 255.255.255.224
          </Text>
          {["192", "168", "10", "96"].map((value, i) => (
            <g
              key={i}
              transform={`translate(0 ${-80 * (1 - phase(p, i * 0.16, i * 0.16 + 0.35))})`}
              opacity={phase(p, i * 0.16, i * 0.16 + 0.35)}
            >
              <rect
                x={180 + i * 162}
                y={170}
                width={145}
                height={74}
                rx={12}
                fill={i === 3 ? "#d6ecde" : paper}
                stroke={teal}
              />
              <Text x={252 + i * 162} y={218} size={35}>
                {value}
              </Text>
            </g>
          ))}
          <Text x={450} y={310} color={teal}>
            前三段原值保留，第四段用刚算出的 96
          </Text>
        </Board>
      );
    const revealed =
      index === 0
        ? Math.ceil(p)
        : index === 1
          ? 1 + Math.ceil(p * 2)
          : 3 + Math.ceil(p * 5);
    return (
      <svg
        viewBox="0 0 1080 407"
        role="img"
        aria-label="按列做 AND，结果逐列落下"
      >
        <AndVisual revealed={revealed} />
      </svg>
    );
  }
  if (lessonKey === "ipv4/same-network") {
    if (index === 4)
      return (
        <Board label="同一对地址，按 A 的掩码完成两种交付类别判断">
          <Text x={450} y={47}>
            A 为 .10，D 为 .200，前三段都是 192.168.1
          </Text>
          <ArtSprite art="studentA" x={28} y={108} w={145} h={140} />
          <Card
            x={215}
            y={88}
            w={580}
            label="A 使用 /24"
            value="A 的网络号 .0　＝　D 的网络号 .0"
          />
          <rect
            x={231}
            y={161}
            width={548 * phase(p, 0, 0.45)}
            height={8}
            rx={4}
            fill={teal}
          />
          <Card
            x={215}
            y={207}
            w={580}
            label="A 改用 /25"
            value="A 的网络号 .0　≠　D 的网络号 .128"
            color={amber}
          />
          <rect
            x={231}
            y={280}
            width={548 * phase(p, 0.45, 1)}
            height={8}
            rx={4}
            fill={amber}
          />
          <Text x={450} y={338} size={19}>
            {p < 0.45
              ? "相同网络号：A 将 D 视为本地"
              : "不同网络号：A 将 D 视为远端，下一课检查如何交给网关"}
          </Text>
        </Board>
      );
    const split = index === 3;
    return (
      <Board label="发送方使用同一掩码计算两遍再比较">
        <Text x={450} y={43}>
          {"A 使用自己的掩码 /" + (split ? "25" : "24") + "，处理两个 IP"}
        </Text>
        <ArtSprite art="studentA" x={35} y={105} w={135} h={135} />
        <ArtSprite art="server" x={735} y={105} w={135} h={135} />
        {[0, 1].map((i) => {
          const progress =
            index === 0
              ? i === 0
                ? p
                : 0
              : index === 1
                ? i === 0
                  ? 1
                  : p
                : p;
          const shift = index === 2 ? (i === 0 ? 1 : -1) * 40 * p : 0;
          return (
            <g key={i} transform={`translate(${shift} 0)`}>
              <Card
                x={i === 0 ? 175 : 500}
                y={85}
                w={220}
                label={i === 0 ? "A 的 IP" : "D 的 IP"}
                value={i === 0 ? "192.168.1.10" : "192.168.1.200"}
              />
              <path
                d={`M${i === 0 ? 285 : 610} 153v${57 * progress}`}
                stroke={teal}
                strokeWidth={4}
              />
              <g opacity={progress}>
                <Card
                  x={i === 0 ? 175 : 500}
                  y={216}
                  w={220}
                  label="AND 后的网络号"
                  value={split && i === 1 ? "192.168.1.128" : "192.168.1.0"}
                />
              </g>
            </g>
          );
        })}
        <Text x={450} y={332} color={split ? amber : teal}>
          {index < 2
            ? "两次都使用 A 的掩码"
            : split
              ? "结果分开，A 将 D 判为远端；发送还需有效路由与下一跳"
              : "两张卡相同，A 将 D 视为本地邻居"}
        </Text>
      </Board>
    );
  }
  if (lessonKey === "ipv4/range") {
    if (index < 3)
      return <NetworkFocus lessonKey="ipv4/range" index={index} p={p} />;
    if (index === 3)
      return (
        <Board label="越过本子网末端，前三个网络位发生变化">
          <Text x={450} y={49}>
            192.168.10.127/27　再加 1
          </Text>
          {["0", "1", "1", "1", "1", "1", "1", "1"].map((bit, i) => (
            <g key={i}>
              <rect
                x={65 + i * 97}
                y={127}
                width={83}
                height={72}
                rx={9}
                fill={i < 3 ? "#d7ecdd" : "#f6e4c3"}
                stroke={i < 3 ? teal : amber}
              />
              <Text x={106 + i * 97} y={175} size={35}>
                {p > 0.5 ? (i === 0 ? "1" : "0") : bit}
              </Text>
              {p > i / 8 && (
                <path
                  d={`M${85 + i * 97} 209h43`}
                  stroke={p > 0.5 ? amber : teal}
                  strokeWidth={6}
                />
              )}
            </g>
          ))}
          <Text x={450} y={285} size={26} color={p > 0.5 ? amber : teal}>
            {p > 0.5
              ? "10000000 = 128，新前缀为 100"
              : "01111111 = 127，原前缀为 011"}
          </Text>
        </Board>
      );
    return (
      <Board label="同一个 .127 在两种前缀下的身份">
        <Text x={450} y={47}>
          固定地址 192.168.1.127，只改变掩码
        </Text>
        {[128, 256].map((n, i) => (
          <g key={n}>
            <Text x={115} y={126 + i * 116}>
              /{i === 0 ? "25" : "24"}
            </Text>
            <rect
              x={205}
              y={90 + i * 116}
              width={600}
              height={52}
              rx={9}
              fill="#dcece0"
              stroke={teal}
            />
            <rect
              x={205}
              y={90 + i * 116}
              width={Math.max(8, (127 / n) * 600 * p)}
              height={52}
              rx={9}
              fill="#eed4a3"
            />
            <Text x={505} y={126 + i * 116}>
              {i === 0 ? ".127 是该 /25 的最后地址" : ".127 在 .0～.255 的中间"}
            </Text>
          </g>
        ))}
        <Text x={450} y={335}>
          同一地址的网络、广播或主机身份取决于前缀
        </Text>
      </Board>
    );
  }
  if (lessonKey === "ipv4/division" && index >= 3) {
    if (index === 4)
      return <NetworkFocus lessonKey="ipv4/division" index={2} p={p} />;
    return (
      <Board label="每个子网分别预留首尾">
        <Text x={450} y={47}>
          四个 /26，每块的首尾有专门用途
        </Text>
        {[0, 64, 128, 192].map((n, i) => (
          <g key={n}>
            <rect
              x={39 + i * 216}
              y={135}
              width={176}
              height={89}
              rx={12}
              fill="#dcece0"
              stroke={teal}
            />
            <Text x={127 + i * 216} y={186} size={21}>
              {"." + (n + 1) + "～." + (n + 62)}
            </Text>
            <g transform={`translate(0 ${-58 * p})`}>
              <Text x={70 + i * 216} y={143} size={18} color={amber}>
                {"." + n}
              </Text>
            </g>
            <g transform={`translate(0 ${58 * p})`}>
              <Text x={180 + i * 216} y={223} size={18} color={amber}>
                {"." + (n + 63)}
              </Text>
            </g>
          </g>
        ))}
        <Text x={450} y={332}>
          首地址为网络地址，末地址为广播，中间 62 个可分给主机
        </Text>
      </Board>
    );
  }
  if (lessonKey === "ipv4/gateway" && index === 4)
    return (
      <svg
        viewBox="0 0 1080 407"
        role="img"
        aria-label="缺网关时比较本地与远端"
      >
        <GatewayVisual
          mode={p < 0.5 ? "local" : "missing"}
          p={p < 0.5 ? p * 2 : 0}
          send={p < 0.5}
        />
        {p >= 0.5 && (
          <path
            d={`M180 200H${180 + 270 * phase(p, 0.5, 1)}`}
            stroke={red}
            strokeWidth={5}
            strokeDasharray="8 6"
          />
        )}
      </svg>
    );
  return <Original {...props} />;
}

function RipAction(props: ActionSceneProps) {
  if (props.index !== 0) return <Original {...props} />;
  const nodes: Point[] = [
    [200, 163],
    [450, 163],
    [700, 163],
  ];
  return (
    <Board label="启用 RIP 后，相邻路由器开始交换信息">
      <Text x={450} y={48}>
        刚启动，各自先认识直接连接的网络
      </Text>
      <Wire a={nodes[0]} b={nodes[1]} />
      <Wire a={nodes[1]} b={nodes[2]} />
      {nodes.map((at, i) => (
        <Device key={i} id={"R" + (i + 1)} at={at} />
      ))}
      <Packet
        path={[nodes[0], nodes[1]]}
        p={props.p}
        label="RIP 信息"
        color={amber}
      />
      <Packet
        path={[nodes[2], nodes[1]]}
        p={props.p}
        label="RIP 信息"
        color={amber}
      />
      <Text x={450} y={297}>
        相邻设备交换路由信息，用户数据稍后再出发
      </Text>
    </Board>
  );
}

function TraceAction({ index, p }: ActionSceneProps) {
  const at: Point[] = [
    [78, 173],
    [264, 173],
    [450, 173],
    [636, 173],
    [822, 173],
  ];
  const ttl = index <= 1 ? 1 : index === 2 ? 2 : index === 3 ? 3 : 4;
  const silent = index === 5;
  const turn = ttl;
  const outward = at.slice(0, turn + 1);
  const path =
    index === 1
      ? [at[1], at[0]]
      : index === 0
        ? outward
        : [...outward, ...outward.slice(0, -1).reverse()];
  const returning = index === 1 || (index >= 2 && p > 0.5);
  return (
    <Board label="每次从 A 发新的 TTL 探针，再接收独立回应">
      <Text x={450} y={43}>
        {index === 1
          ? "R1 新生成 ICMP 超时消息返回 A"
          : "A 新发一份 TTL=" + ttl + " 的探针，目的为 B"}
      </Text>
      {at.slice(1).map((v, i) => (
        <Wire key={i} a={at[i]} b={v} />
      ))}
      {at.map((point, i) => (
        <Device
          key={i}
          id={["A", "R1", "R2", "R3", "B"][i]}
          at={point}
          art={i === 0 ? "laptop" : i === 4 ? "server" : "networkRouter"}
        />
      ))}
      <Packet
        path={path}
        p={p}
        label={
          returning ? (ttl === 4 ? "Echo Reply" : "ICMP 超时") : "TTL 探针"
        }
        color={returning ? amber : teal}
      />
      {silent && (
        <Text x={450} y={278} size={34} color={red}>
          第二跳　＊
        </Text>
      )}
      <Text x={450} y={334} size={20}>
        {silent
          ? "R2 未回复本轮探测，后续探针仍能到达更远节点"
          : index === 0
            ? "TTL 在 R1 减为 0，原探针被丢弃"
            : returning
              ? "回来的 ICMP 报文是新生成的消息"
              : "在下一路由器转发时，TTL 再减少一"}
      </Text>
    </Board>
  );
}

function FragmentAction(props: ActionSceneProps) {
  const { index, p } = props;
  if (index !== 1 && index !== 3) return <Original {...props} />;
  return (
    <Board
      label={
        index === 1
          ? "先检查 DF，再留出每片首部空间"
          : "把共同标识、片偏移和末片标记装到各片"
      }
    >
      <Text x={450} y={46}>
        {index === 1
          ? "本例 DF=0，可以分片；出口 MTU 为 620 字节"
          : "三片对应原数据中不同位置"}
      </Text>
      {[600, 600, 180].map((n, i) => (
        <g key={i} transform={`translate(${48 + i * 290} 100)`}>
          <rect
            x={0}
            y={0}
            width={260}
            height={100}
            rx={12}
            fill="#daebdd"
            stroke={teal}
          />
          <rect
            x={0}
            y={0}
            width={46 * phase(p, i * 0.16, i * 0.16 + 0.35)}
            height={100}
            rx={12}
            fill="#efd6a5"
          />
          <Text x={151} y={39} size={21}>
            {n + " 字节数据"}
          </Text>
          <Text x={151} y={75} size={19}>
            {"总长 " + (n + 20)}
          </Text>
          {index === 3 && (
            <g transform={`translate(0 ${38 * (1 - p)})`} opacity={p}>
              <Card
                x={0}
                y={126}
                w={260}
                label="标识 4242"
                value={"偏移 " + [0, 75, 150][i] + "　MF " + [1, 1, 0][i]}
              />
            </g>
          )}
        </g>
      ))}
      <Text x={450} y={337} size={20}>
        {index === 1
          ? "每片 620 − 20 = 600，非末片数据长度按 8 字节对齐"
          : "偏移是数据起点除以 8；MF=0 指出原数据终点"}
      </Text>
    </Board>
  );
}

function StaticNatAction(props: ActionSceneProps) {
  if (props.index !== 0) return <Original {...props} />;
  const a: Point = [200, 155],
    b: Point = [700, 155];
  return (
    <Board label="访问前，管理员先建立固定的一对一对应">
      <Device id="内网服务器" at={a} art="server" />
      <Device id="公开门牌" at={b} art="notebook" />
      <Wire a={a} b={b} />
      <Packet path={[a, b]} p={props.p} label="固定登记" />
      <Card x={88} y={247} w={300} label="私有地址" value="192.168.10.100" />
      <Card x={512} y={247} w={300} label="公开地址" value="192.0.2.100" />
      <Text x={450} y={343}>
        记录在访问前就存在，同一服务器获得对外使用的另一地址
      </Text>
    </Board>
  );
}
