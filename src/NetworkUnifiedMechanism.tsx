import type { ActionSceneProps } from "./actionTypes";
import type { NetworkPositions } from "./NetworkUnifiedScene";
import {
  Attach,
  BitRow,
  C,
  Label,
  Panel,
  portion,
} from "./NetworkUnifiedPrimitives";

type Props = ActionSceneProps & { positions: NetworkPositions };
type Rows = [string, string, string];
const fields = (a: string, b: string, c: string): Rows => [a, b, c];
function Memory({
  owner,
  positions,
  x,
  y,
  w,
  title,
  rows,
  p,
  active = 0,
  reveal = false,
  color = C.teal,
}: {
  owner: string;
  positions: NetworkPositions;
  x: number;
  y: number;
  w: number;
  title: string;
  rows: string[];
  p: number;
  active?: number;
  reveal?: boolean;
  color?: string;
}) {
  const at = positions[owner];
  return (
    <g>
      {at && (
        <Attach
          from={{ x: at.x, y: at.y + 44 }}
          x={Math.max(x + 25, Math.min(x + w - 25, at.x))}
          y={y}
        />
      )}
      <Panel
        x={x}
        y={y}
        w={w}
        title={title}
        rows={rows}
        p={p}
        active={active}
        reveal={reveal}
        color={color}
      />
    </g>
  );
}
export function NetworkUnifiedMechanism(props: Props) {
  const { lessonKey: key, index: i, p, positions } = props;
  if (key.startsWith("nat/")) return <Nat {...props} />;
  if (key === "routing/ospf") return <Ospf {...props} />;
  if (key === "routing/aggregate") return <Aggregate {...props} />;
  if (key === "acl/filter") return <Acl {...props} />;
  if (key === "vpn/tunnel") return <Vpn {...props} />;
  if (key === "datagram/fragment") return <Fragment {...props} />;
  if (key === "hsrp/failover") return <Hsrp {...props} />;
  if (key === "intervlan/svi") return <Svi {...props} />;
  if (key === "arp/resolution" || key === "arp/spoofing")
    return <Arp {...props} />;
  if (key === "routing/lookup") {
    const selected =
      i === 1 ? Math.min(1, Math.floor(p * 2)) : i === 4 ? 0 : i >= 2 ? 2 : -1;
    return (
      <>
        <Memory
          owner="R1"
          positions={positions}
          x={300}
          y={405}
          w={540}
          title="R1 的路由表 · 都匹配时选前缀最长"
          rows={[
            "0.0.0.0/0       → R3 / G0/2",
            "192.168.0.0/16  → R3 / G0/2",
            "192.168.10.0/24 → R2 / G0/1",
          ]}
          active={selected}
          p={p}
          reveal={i === 0}
        />
        <Label x={470} y={130} size={24}>
          目的 IP：{i === 4 ? "198.51.100.8" : "192.168.10.42"}
        </Label>
        {i === 2 && (
          <rect
            x="316"
            y="507"
            width={510 * portion(p, 0.1, 0.85)}
            height="5"
            fill={C.teal}
          />
        )}
      </>
    );
  }
  if (key === "routing/static") {
    const rows = [
      fields(
        "目的 192.168.30.0/24",
        "下一跳 10.0.12.2（R2）",
        "这里只写好 R1；沿途还要各有记录",
      ),
      fields("R1：B 网段 → R2", "R2：B 网段 → R3", "R3：B 网段直连，收到请求"),
      fields(
        p < 0.5 ? "回复尚在 B → R3 的链路上" : "R3 收到目的为 A 的回复",
        "查 192.168.10.0/24：缺少记录",
        "没有回程路由，回复在 R3 停下",
      ),
      fields(
        "R3：A 网段 → 10.0.23.1 / R2",
        "R2：A 网段 → R1",
        "分别补全两台路由器的回程表",
      ),
      fields(
        "重新发起一次请求 A → B",
        "B 收到后，生成对应回复 B → A",
        "去程、回程各自按目的 IP 查表",
      ),
    ][i];
    return (
      <Memory
        owner={i === 2 || i === 3 ? "R3" : "R1"}
        positions={positions}
        x={i === 2 || i === 3 ? 530 : 170}
        y={410}
        w={480}
        title={
          i === 2
            ? "R3 的查表现场"
            : i === 3
              ? "补写回程记录"
              : "沿途各自的路由记录"
        }
        rows={rows}
        active={Math.min(2, Math.floor(p * 3))}
        p={p}
        reveal={[0, 3].includes(i)}
        color={i === 2 ? C.red : C.teal}
      />
    );
  }
  if (key === "routing/rip") {
    const rows = [
      fields(
        "各台先知道自己直接连接的网段",
        "开启 RIPv2，与相邻路由器交换信息",
        "控制消息还不是 A 的用户请求",
      ),
      fields(
        "R3 告诉 R2：B 网段经我可达",
        p < 0.65 ? "先等待 R3 的更新到达" : "R2 写入：B 网段，下一跳 R3",
        "跨到直连 B 的 R3，表中距离为 1",
      ),
      fields(
        "R2 根据自己的知识生成更新",
        p < 0.65 ? "先等待 R2 的更新到达" : "R1 写入：B 网段，下一跳 R2",
        "表视角：R2 距离 1 + 一跳 = 2",
      ),
      fields(
        "A 网段从 R1 逐轮介绍给 R2、R3",
        "R3：到 A 经 R2，距离为 2",
        "回程记录也要学到",
      ),
      fields(
        "现在才发送 A 的用户请求",
        "R1、R2、R3 各查自己的表",
        "最终目的 IP 始终是 B",
      ),
      fields(
        "B 收到请求后才生成回复",
        "R3、R2、R1 查目的 A 的记录",
        "A 收到回复，完整往返成功",
      ),
    ][i];
    return (
      <>
        <Memory
          owner={i === 1 ? "R2" : i === 3 || i === 5 ? "R3" : "R1"}
          positions={positions}
          x={300}
          y={425}
          w={510}
          title={
            i < 4
              ? "邻居介绍一条路，自己写进路由表"
              : "学习完成后，检查真正的数据交付"
          }
          rows={rows}
          p={p}
          active={Math.min(2, Math.floor(p * 3))}
        />
        {[1, 2].includes(i) && p >= 0.65 && (
          <g data-local-operation="RIP 写入本机路由表">
            <rect
              x="317"
              y="500"
              width={476 * portion(p, 0.65, 1)}
              height="30"
              rx="6"
              fill={C.teal}
              opacity=".17"
            />
            <path
              d={`M${positions[i === 1 ? "R2" : "R1"].x} 370L${480 + 230 * portion(p, 0.65, 1)} 405`}
              stroke={C.teal}
              strokeWidth="3"
              strokeDasharray="5 4"
            />
            <Label x={550} y={385} size={20} color={C.teal}>
              {i === 1 ? "经 R3 │ 距离 1" : "经 R2 │ 1 + 1 = 2"}
            </Label>
          </g>
        )}
      </>
    );
  }
  if (key === "routing/rip-campus") {
    const rows = [
      ["R5：服务器网段直连", "向相邻 R2、R4 介绍"],
      ["经 R2：2 跳 ✓", "经 R3、R4：3 跳"],
      ["R1 到 B：下一跳 R2", "按当前表完成新请求与回复"],
      ["R2–R5 断开", "R1 暂时还持有旧记录"],
      ["坏消息和替代路径逐轮传来", "R1 更新为经 R3，3 跳"],
      ["新包走 R1→R3→R4→R5", "旧的失败报文不会自动复活"],
      ["先通告恢复，再选择 2 跳方向", "之后才验证新的一次往返"],
    ][i];
    return (
      <>
        <Memory
          owner="R1"
          positions={positions}
          x={35}
          y={70}
          w={315}
          title="R1 的认路本 · 去 B 网段"
          rows={rows}
          p={p}
          active={i === 1 ? (p < 0.5 ? 1 : 0) : Math.min(1, Math.floor(p * 2))}
          reveal={i === 4}
          color={i === 3 ? C.red : C.teal}
        />
        {i === 1 && (
          <g>
            <rect
              x="395"
              y="220"
              width={120 * portion(p, 0.6, 1)}
              height="8"
              fill={C.teal}
            />
            <Label x={455} y={253} size={18}>
              2 跳
            </Label>
            <rect
              x="400"
              y="395"
              width={180 * portion(p, 0.6, 1)}
              height="8"
              fill={C.gold}
            />
            <Label x={490} y={385} size={18}>
              3 跳
            </Label>
          </g>
        )}
        {i === 4 && p >= 0.6 && (
          <g>
            <rect
              x="52"
              y="140"
              width={282 * portion(p, 0.6, 1)}
              height="31"
              rx="5"
              fill={C.teal}
              opacity=".18"
            />
            <Label x={620} y={355} size={20} color={C.teal}>
              R1：改写下一跳为 R3，距离 3
            </Label>
          </g>
        )}
      </>
    );
  }
  if (key === "icmp/trace") {
    const row = Math.min(3, Math.max(0, i - 1));
    return (
      <>
        <Memory
          owner="A"
          positions={positions}
          x={50}
          y={420}
          w={455}
          title="A 的探测记录 · 回应到达后才登记"
          rows={[
            i > 1 || (i === 1 && p >= 0.98)
              ? "1  R1：收到新 ICMP 超时消息"
              : "1  等待第一跳回应",
            i > 2 || (i === 2 && p >= 0.98)
              ? i === 5
                ? "2  *：这一轮没有收到 R2 回应"
                : "2  R2：收到新 ICMP 超时消息"
              : "2  尚未收到回应",
            i > 3 || (i === 3 && p >= 0.98)
              ? "3  R3：收到第三跳回应"
              : "3  尚未收到回应",
            i > 4 || (i === 4 && p >= 0.98)
              ? "4  B：收到终点 Echo Reply"
              : "4  尚未收到回应",
          ]}
          active={row}
          p={p}
        />
        <Panel
          x={620}
          y={420}
          w={425}
          title="沿途减少的是原探针的 TTL"
          rows={
            i === 0
              ? ["TTL 1 → R1 减为 0", "原探针被丢弃，不能继续走"]
              : i === 1
                ? [
                    "R1 单独生成一个新的 ICMP 包",
                    "新的消息有自己的 IP 首部与 TTL",
                  ]
                : i === 5
                  ? ["没有应答，不等于不能转发", "更大 TTL 的新探针仍经过 R2"]
                  : [
                      `新探针初始 TTL=${Math.min(4, i)}`,
                      "请求走向终点；应答反向返回",
                    ]
          }
          active={Math.floor(p * 2) % 2}
          p={p}
        />
        {i >= 2 && (
          <g>
            <rect
              x="265"
              y="140"
              width={Math.max(10, 320 * (1 - p))}
              height="19"
              rx="6"
              fill={C.gold}
            />
            <Label x={425} y={130} size={19}>
              每转发一跳，TTL 减 1
            </Label>
          </g>
        )}
      </>
    );
  }
  if (key === "ipv4/gateway") {
    const rows = [
      fields(
        "目的 B .20/25 与 A .10/25 同网",
        "下一跳就是 B，不必先交网关",
        "帧的目的 MAC = B",
      ),
      fields(
        "目的 D .200/25 属于另一子网",
        "下一跳 = 本地网关 .126",
        "网关必须先在 A 所在网络可达",
      ),
      fields(
        "帧目的 MAC：G 的左接口",
        "包目的 IP：192.168.1.200（D）",
        "拆掉旧帧，再按 D 的 IP 查下一跳",
      ),
      fields(
        "D 收到请求，产生回 A 的回复",
        "D 的网关是右接口 .254",
        "回包的最终目的 IP 是 A",
      ),
      fields(
        "删除 A 的默认网关后",
        "给本地 B 的数据仍可直接交付",
        "给远端 D 的新访问找不到下一跳",
      ),
    ][i];
    return (
      <>
        <Memory
          owner={i === 2 || i === 3 ? "G" : "A"}
          positions={positions}
          x={380}
          y={425}
          w={610}
          title={
            i === 2 ? "网关拆帧处 · 每一层看不同地址" : "当前发送方的下一跳判断"
          }
          rows={rows}
          p={p}
          active={Math.min(2, Math.floor(p * 3))}
          reveal={i === 2}
        />
        {i === 2 && (
          <g data-local-operation="网关拆帧后保留IP目的">
            <Attach from={{ x: positions.G.x, y: 235 }} x={660} y={190} />
            <rect
              x="440"
              y="90"
              width="430"
              height="112"
              rx="14"
              fill="#eee0c0"
              stroke={C.gold}
              opacity={1 - portion(p, 0.05, 0.45)}
            />
            <Label x={655} y={120} size={18} color={C.gold}>
              本段帧：目的 MAC = G
            </Label>
            <g
              transform={`translate(${490 + 100 * portion(p, 0.45, 1)} ${145 + 35 * portion(p, 0.45, 1)})`}
            >
              <rect width="300" height="38" rx="8" fill={C.teal} />
              <Label x={150} y={26} color="white" size={18}>
                IP 目的 = 192.168.1.200
              </Label>
            </g>
          </g>
        )}
      </>
    );
  }
  return null;
}

function Arp({ lessonKey: key, index: i, p, positions }: Props) {
  const attack = key === "arp/spoofing",
    bad = attack && i > 0 && i < 4;
  const rows = attack
    ? [
        `网关 IP 始终为 .254，配置没有变`,
        `.254 → MAC ${bad ? (p < 0.98 && i === 1 ? "FE（原记录）" : "66（被误写）") : "FE（真正网关）"}`,
        [
          "帧走向真正网关 G",
          "假应答到达后，错误记录覆盖原记录",
          "只改帧的下一跳，最终 IP 仍是远端 W",
          "本图假设网关侧也中毒，回程才绕过 M",
          "防护对照先校正旧表，DAI 拦新假声明",
        ][i],
      ]
    : [
        "查找目的 192.168.1.3 的下一跳 MAC",
        i < 2 || (i === 2 && p < 0.98)
          ? i === 2 && p >= 0.65
            ? ".3 → 03（应答已到，写入中）"
            : ".3 → ？（尚未得到有效应答）"
          : ".3 → MAC 03（已缓存）",
        [
          "IP 知道了，帧还缺一张本地收件标签",
          "同一广播域都听到；只有 B 回答",
          "B 以单播告诉 A：.3 是我的地址",
          "原来的用户数据，现在装进单播帧",
          "有效缓存直接命中，不必再问一遍",
        ][i],
      ];
  return (
    <>
      <Memory
        owner="A"
        positions={positions}
        x={35}
        y={attack ? 360 : 420}
        w={attack ? 390 : 530}
        title="A 的 ARP 缓存 · 在这里决定帧往哪走"
        rows={rows}
        p={p}
        active={1}
        color={bad ? C.red : C.teal}
      />
      {i === 0 && (
        <g transform={`translate(${80 + p * 250} ${attack ? 465 : 525})`}>
          <rect width="18" height="27" rx="4" fill={attack ? C.red : C.gold} />
        </g>
      )}
      {((attack && i === 1) || (!attack && i === 2)) && p >= 0.65 && (
        <g
          data-local-operation="应答写入ARP缓存"
          transform={`translate(${185 + 105 * portion(p, 0.65, 1)} ${attack ? 300 + 155 * portion(p, 0.65, 1) : 365 + 151 * portion(p, 0.65, 1)})`}
        >
          <rect
            x="-122"
            y="-17"
            width="244"
            height="34"
            rx="7"
            fill={attack ? C.red : C.teal}
          />
          <Label x={0} y={7} size={18} color="white">
            {attack ? ".254 → MAC 66（假）" : ".3 → MAC 03"}
          </Label>
        </g>
      )}
      {attack && i === 4 && (
        <g>
          <path
            d={`M320 ${170 + 100 * p}L380 ${170 + 100 * p}`}
            stroke={C.teal}
            strokeWidth="7"
          />
          <Label x={750} y={440} size={20}>
            加密内容仍受端到端保护
          </Label>
          <Label x={750} y={472} size={18} color={C.muted}>
            ARP 欺骗本身不等于解密成功
          </Label>
        </g>
      )}
    </>
  );
}

function Svi({ index: i, p, positions }: Props) {
  const rows = [
    fields(
      "A 寻找网关 .10.1，广播只到 VLAN 10",
      "VLAN 20 的 B、D 不收到这次 ARP",
      "尚无 SVI 网关应答，跨网通信停在起点",
    ),
    fields(
      "SVI 10：192.168.10.1 /24，up/up",
      "SVI 20：192.168.20.1 /24，up/up",
      "A、B 各使用本 VLAN 的 SVI 作为网关",
    ),
    fields(
      "启用 ip routing",
      "C 192.168.10.0/24 → VLAN 10",
      "C 192.168.20.0/24 → VLAN 20",
    ),
    fields(
      "先 ARP 得到 SVI 10 的 MAC",
      "A 的帧目的 = SVI 10",
      "帧内 IP 目的仍是 B：192.168.20.20",
    ),
    fields(
      "取出 IP 包，按目的 .20.20 查表",
      "命中直连 VLAN 20",
      `TTL 64 → ${p < 0.6 ? "64（待转发）" : "63（已减 1）"}`,
    ),
    fields(
      "SVI 20 在 VLAN 20 内发起新的 ARP",
      "B 回答 .20.20 对应的 MAC",
      "ARP 不穿过路由去广播给 VLAN 10",
    ),
    fields(
      "新的以太网帧：SVI 20 MAC → B MAC",
      "IP 仍为 A .10.10 → B .20.20",
      "从 Fa0/3 送给 B",
    ),
    fields(
      "B 产生回复，先交本地 SVI 20",
      "交换机查目的 A，路由到 SVI 10",
      "封装新的二层帧后，回复送到 A",
    ),
  ][i];
  return (
    <>
      <Memory
        owner="M"
        positions={positions}
        x={305}
        y={396}
        w={490}
        title={
          i < 3
            ? "三层交换机的接口与路由功能"
            : i === 4
              ? "交换机内的三层转发工位"
              : "同一台三层交换机内的处理"
        }
        rows={rows}
        p={p}
        active={Math.min(2, Math.floor(p * 3))}
        reveal={[1, 2].includes(i)}
      />
      {i >= 1 && (
        <g>
          <rect
            x="385"
            y="178"
            width="145"
            height="44"
            rx="9"
            fill="#dcebdd"
            stroke={C.teal}
          />
          <Label x={457} y={206} size={18}>
            SVI 10 · .10.1
          </Label>
          <rect
            x="570"
            y="178"
            width="145"
            height="44"
            rx="9"
            fill="#e2eaf1"
            stroke={C.blue}
          />
          <Label x={642} y={206} size={18}>
            SVI 20 · .20.1
          </Label>
        </g>
      )}
      {i === 4 && (
        <g transform={`translate(${410 + portion(p, 0.1, 0.85) * 280} 375)`}>
          <rect
            x="-50"
            y="-21"
            width="100"
            height="42"
            rx="9"
            fill="none"
            stroke={C.gold}
            strokeWidth="5"
            opacity={1 - portion(p, 0, 0.55)}
          />
          <rect x="-45" y="-17" width="90" height="34" rx="7" fill={C.teal} />
          <Label x={0} y={6} size={16} color="white">
            目的 .20.20
          </Label>
        </g>
      )}
    </>
  );
}

function Nat({ lessonKey: key, index: i, p, positions }: Props) {
  const pat = key === "nat/pat",
    dynamic = key === "nat/dynamic";
  let rows: string[], title: string, active: number;
  if (pat) {
    rows = [
      "内侧地址:端口             公网地址:端口",
      i === 0 && p < 0.6
        ? "A：请求尚未到达 R1，尚未分配"
        : "A .10.10:51000  ↔  198.51.100.2:51000",
      i === 0 || (i === 1 && p < 0.6)
        ? "B：尚未建立映射"
        : i === 4
          ? p < 0.4
            ? "B .10.20:51000  ↔  198.51.100.2:51001"
            : "B：记录已删除，回包没有匹配项 ×"
          : "B .10.20:51000  ↔  198.51.100.2:51001",
    ];
    title = "R1 的 PAT 转换表 · 靠端口区分两台电脑";
    active = i === 0 ? 1 : 2;
  } else if (dynamic) {
    rows = [
      "私有地址                  地址池占用",
      (i === 0 && p < 0.6) || (i === 4 && p >= 0.3 && p < 0.82)
        ? "192.0.2.100：空闲，等待新分配"
        : `${(i === 4 && p >= 0.82) || i === 5 ? "C .10.30" : "A .10.10"}  ↔  192.0.2.100`,
      i === 0 || (i === 1 && p < 0.5)
        ? "192.0.2.101：空闲"
        : "B .10.20  ↔  192.0.2.101",
    ];
    title = "R1 的动态 NAT 表 · 两个公网名额";
    active = i === 1 ? 2 : 1;
  } else {
    rows = [
      "私有服务器          永久公开地址",
      "192.168.10.100  ↔  192.0.2.100",
      "R1 接口 198.51.100.2 ≠ 公开地址",
    ];
    title = "R1 的静态映射 · 收到请求以前就已存在";
    active = 1;
  }
  const detail = pat
    ? [
        "出站时记下 A 的地址与端口",
        "B 也用 51000，公网侧另分 51001",
        "回包目标 51001，匹配到 B 这行",
        "目的还原为 .10.20:51000，再交给 B",
        "没有映射，不能凭空猜测私有接收方",
      ][i]
    : dynamic
      ? [
          "A 占用 .100，端口仍为 52000",
          "B 占用 .101；地址池已满",
          "C 首次访问：没有可分配地址，在 R1 停止",
          "回复给 .100，当前仍对应 A",
          "A 满足释放条件后，C 的新请求获得 .100",
          "现在 .100 对应 C，回包必须送 C",
        ][i]
      : [
          "先建立固定的双向对应关系",
          "ISP 须把公开地址的流量送到 R1",
          "入站改目的：公开 .100 → 私有 .100",
          "服务器产生新回复，源仍是私有地址",
          "出站改源：私有地址 → 固定公开地址",
        ][i];
  return (
    <>
      <Memory
        owner="R"
        positions={positions}
        x={365}
        y={420}
        w={700}
        title={title}
        rows={rows}
        p={pat && i === 2 ? portion(p, 0.6, 1) : p}
        active={active}
        reveal={!dynamic && !pat && i === 0}
        color={(pat && i === 4) || (dynamic && i === 2) ? C.red : C.teal}
      />
      <Label x={590} y={610} size={18} color={C.muted}>
        {detail}
      </Label>
      <Attach
        from={{ x: positions.R.x, y: positions.R.y - 45 }}
        x={600}
        y={190}
      />
      <rect
        x="408"
        y="120"
        width="355"
        height="76"
        rx="13"
        fill={C.paper}
        stroke={C.gold}
      />
      <Label x={585} y={148} size={17} color={C.gold}>
        {pat
          ? "一个公网 IP，端口可以不同"
          : dynamic
            ? "地址池：.100　.101"
            : "固定映射，不抢临时名额"}
      </Label>
      <Label x={585} y={178} size={18}>
        {pat
          ? i === 0
            ? "A：51000 → 51000"
            : i === 1
              ? "B：51000 → 51001"
              : "回包目标：51001 → B:51000"
          : dynamic
            ? "源端口 52000 保持不变"
            : "192.168.10.100 ↔ 192.0.2.100"}
      </Label>
      {((pat && i < 2) || (dynamic && i === 0)) && p >= 0.4 && p <= 0.65 && (
        <g data-local-operation="边界分配并改写源字段">
          <rect
            x="430"
            y="377"
            width={290 * portion(p, 0.4, 0.65)}
            height="24"
            rx="5"
            fill={C.gold}
          />
          <Label x={575} y={365} size={18} color={C.gold}>
            分配公网身份 → 写入转换表
          </Label>
        </g>
      )}
      {!pat && !dynamic && [2, 4].includes(i) && (
        <g data-local-operation="静态NAT改写字段">
          <rect x="396" y="365" width="540" height="37" rx="7" fill="#ede1c8" />
          <rect
            x="396"
            y="365"
            width={540 * portion(p, 0, 0.45)}
            height="37"
            rx="7"
            fill="#d5e8d7"
          />
          <Label x={666} y={390} size={18}>
            {i === 2
              ? "目的：192.0.2.100 → 192.168.10.100"
              : "源：192.168.10.100 → 192.0.2.100"}
          </Label>
        </g>
      )}
      {dynamic && i === 4 && (
        <g data-local-operation="地址池释放后重新分配">
          <rect
            x="430"
            y="377"
            width={
              p < 0.3
                ? 290 * (1 - portion(p, 0, 0.3))
                : 290 * portion(p, 0.7, 0.85)
            }
            height="24"
            rx="5"
            fill={p < 0.3 ? C.gold : C.teal}
          />
          <Label x={580} y={365} size={18}>
            {p < 0.3
              ? "释放 A 占用的 .100"
              : p < 0.7
                ? ".100 空闲，等待 C 的新请求"
                : "为 C 建立新的 .100 对应"}
          </Label>
        </g>
      )}
    </>
  );
}

function Ospf({ index: i, p, positions }: Props) {
  const rows = [
    ["同 Area，先和直接邻居打招呼", "双向发现 → 同步 → Full"],
    ["作者 R3：连接 R1(2)、R4(2)", "转交 LSA 时保留作者与版本"],
    ["依次查看已同步的连接描述", "共同地图 ≠ 相同下一跳"],
    ["R1=0 → R3=2 → R4=4", "再确定 R5=6：自己本地计算"],
    ["下路 2+2+2+末段1 = 7 ✓", "上路 10+10+1 = 21"],
    ["去 B 网段下一跳 R3", "安装好路由后才发用户请求"],
    ["R3–R4 断开，端点产生新 LSA", "逐邻居传播，不能全网瞬间知道"],
    ["重算后：下一跳 R2，Cost 21", "发送新请求，检查对应回复"],
    ["恢复链路，邻接与地图先更新", "重算 Cost 7，再做新的往返"],
  ][i];
  const q = i === 7 ? portion(p, 0, 0.35) : portion(p),
    route = i === 7 ? ["R1", "R2", "R5"] : ["R1", "R3", "R4", "R5"];
  return (
    <>
      <Memory
        owner="R1"
        positions={positions}
        x={25}
        y={70}
        w={325}
        title={i < 3 ? "R1 本地地图本（LSDB）" : "R1 本地选路工位"}
        rows={rows}
        p={p}
        active={Math.min(1, Math.floor(p * 2))}
        reveal={i === 2}
      />
      {[3, 4, 7].includes(i) &&
        route.slice(1).map((id, j) => {
          const a = positions[route[j]],
            b = positions[id],
            part = portion(
              q,
              j / (route.length - 1),
              (j + 1) / (route.length - 1),
            );
          return (
            <path
              key={id}
              d={`M${a.x} ${a.y}L${a.x + (b.x - a.x) * part} ${a.y + (b.y - a.y) * part}`}
              stroke={C.teal}
              strokeWidth="7"
              opacity=".55"
              fill="none"
            />
          );
        })}
      {i === 2 &&
        Object.entries(positions)
          .filter(([id]) => id.startsWith("R"))
          .map(([id, at], n) => (
            <g key={id} opacity={portion(p, n / 11, n / 11 + 0.2)}>
              <rect
                x={at.x + 24}
                y={at.y - 35}
                width="18"
                height="25"
                rx="3"
                fill={C.blue}
              />
              <path
                d={`M${at.x + 27} ${at.y - 27}h12m-12 6h12m-12 6h8`}
                stroke="white"
                strokeWidth="2"
              />
            </g>
          ))}
      {i === 4 && (
        <Label x={660} y={205} size={18} color={C.muted}>
          桥接支路：10+4+4+4+4+2+1 = 29
        </Label>
      )}
      <Label x={600} y={616} size={17} color={C.muted}>
        {[3, 4].includes(i) || (i === 7 && p <= 0.35)
          ? "绿色逐段描线是本机 SPF 计算，不是网络中发送的报文"
          : "八台三层路由器 · 每台都有自己的 LSDB 和路由表"}
      </Label>
    </>
  );
}

function Aggregate({ index: i, p, positions }: Props) {
  const rows = [
    [
      "192.168.16.0/24 → R2",
      "192.168.17.0/24 → R2",
      "192.168.18.0/24 → R2",
      "192.168.19.0/24 → R2",
    ],
    ["16：00010000", "17：00010001", "18：00010010", "19：00010011"],
    ["192.168.16.0/22 → R2", "掩码 255.255.252.0", "覆盖 .16.0 ～ .19.255"],
    [
      "目的 .18.10 匹配 /22",
      "交给 R2 后，继续查 /24 明细",
      "汇总不替代下游的详细路线",
    ],
    [
      "只剩 16、18 学院有实际去路",
      "粗汇总仍覆盖 17、19",
      "去 17 的包到 R2 后没有出口",
    ],
    [
      "17 与 18 不在同一对齐 /23 中",
      "扩大成 /21 又会覆盖 16～23",
      "范围连续还不够，边界也要对齐",
    ],
    [
      "19 学院已迁移到 R3",
      "原 /22 仍把它送向 R2",
      "同一汇总中的下一跳条件改变",
    ],
    [
      "192.168.19.0/24 → R3 ✓",
      "192.168.16.0/22 → R2",
      "命中更具体 /24，先走例外",
    ],
    [
      "上游：/22 → R2",
      "下游：缺 .18 明细，默认回 R1",
      "报文来回兜圈，TTL 持续减少",
    ],
    [
      "R2：汇总空洞 → Null0 丢弃",
      "存在的 /24 仍优先转发",
      "阻止空洞沿默认路由回上游",
    ],
  ][i];
  return (
    <>
      <Memory
        owner="R1"
        positions={positions}
        x={25}
        y={245}
        w={410}
        title={
          i === 1
            ? "R1：第三组的共同前缀"
            : i >= 8
              ? "检查上游与下游如何配合"
              : i === 5
                ? "R1 验算候选范围与边界"
                : "R1 的上游路由记录"
        }
        rows={rows}
        p={p}
        active={Math.min(rows.length - 1, Math.floor(p * rows.length))}
        reveal={[0, 2, 7].includes(i)}
        color={[4, 6, 8].includes(i) ? C.red : C.teal}
      />
      {i === 1 && (
        <rect
          x="102"
          y="291"
          width={150 * portion(p)}
          height="130"
          rx="6"
          fill={C.teal}
          opacity=".14"
        />
      )}
      {i === 2 && (
        <g>
          {[0, 1, 2, 3].map((n) => (
            <rect
              key={n}
              x={470 + n * 95 * (1 - p)}
              y={125 + n * 18 * (1 - p)}
              width={100 + p * 200}
              height={30}
              rx="6"
              fill={C.teal}
              opacity=".35"
            />
          ))}
          <Label x={620} y={185} size={20}>
            四条合成一条 /22
          </Label>
        </g>
      )}
      {[3, 4, 8, 9].includes(i) && (
        <Memory
          owner="R2"
          positions={positions}
          x={640}
          y={345}
          w={420}
          title="R2 继续查自己的明细"
          rows={
            i === 9
              ? [".16/24 → 16 学院 ✓", ".18 明细缺失 → /22 Null0 ×"]
              : i === 8
                ? [".18 明细已撤销", "默认路由 → R1（形成环路）"]
                : i === 4
                  ? [".17/24 不存在", "汇总并没有创造真实去路"]
                  : [".18/24 → 18 学院", "把数据交到真实目的网段"]
          }
          active={Math.floor(p * 2) % 2}
          p={p}
          color={i === 4 || i === 8 ? C.red : C.teal}
        />
      )}
    </>
  );
}

function Acl({ index: i, p, positions }: Props) {
  const reordered = i === 7,
    denied = [4, 6, 7, 8, 10].includes(i);
  const rows = reordered
    ? [
        "20 deny 学生网 TCP 目的 80",
        "10 permit A TCP 目的 80",
        "30 permit 学生网 UDP 目的 53",
        "隐含 deny：剩余全部拒绝",
      ]
    : [
        "10 permit A TCP 目的 80",
        "20 deny 学生网 TCP 目的 80",
        "30 permit 学生网 UDP 目的 53",
        "隐含 deny：剩余全部拒绝",
      ];
  const hit = i === 3 || i === 7 ? 0 : i === 4 ? 1 : i === 5 ? 2 : 3;
  const scan =
    i < 3
      ? Math.min(3, Math.floor(p * 4))
      : p < 0.36
        ? -1
        : Math.min(hit, Math.floor(portion(p, 0.36, 0.78) * (hit + 1)));
  const mount = i === 8 ? "G0/2 out" : i >= 9 ? "G0/0 out" : "G0/0 in";
  return (
    <>
      <Memory
        owner="R"
        positions={positions}
        x={380}
        y={408}
        w={650}
        title={`R1 的检查门 · ${i < 2 ? "尚未绑定" : mount}`}
        rows={rows}
        p={p}
        active={i === 9 ? -1 : scan}
        color={denied ? C.red : C.teal}
      />
      {i >= 3 && i !== 9 && scan >= 0 && (
        <g data-local-operation="逐条核对ACL字段">
          <rect
            x="838"
            y={453 + scan * 33}
            width="172"
            height="27"
            rx="6"
            fill="#eee3cd"
          />
          <rect
            x="838"
            y={453 + scan * 33}
            width={
              172 *
              (p >= 0.78
                ? 1
                : portion(
                    p,
                    0.36 + (scan * 0.42) / (hit + 1),
                    0.36 + ((scan + 1) * 0.42) / (hit + 1),
                  ))
            }
            height="27"
            rx="6"
            fill={scan === hit ? (denied ? "#e8beb1" : "#c5e2ce") : "#dce1d2"}
          />
          <Label x={924} y={473 + scan * 33} size={16}>
            {scan === hit
              ? p >= 0.78
                ? denied
                  ? "命中：拒绝并停止"
                  : "命中：允许并停止"
                : "逐项核对条件"
              : scan === 0 || [8, 10].includes(i)
                ? "源地址不符，继续"
                : "协议/端口不符"}
          </Label>
        </g>
      )}
      <rect
        x="415"
        y="105"
        width="340"
        height="85"
        rx="12"
        fill={C.paper}
        stroke={C.gold}
      />
      <Label x={585} y={133} size={17}>
        本次报文的字段名片
      </Label>
      <Label x={585} y={167} size={18}>
        {i === 5
          ? "B → .30.2 / UDP / 目的 53"
          : i === 6
            ? "B → .30.2 / ICMP"
            : i === 8
              ? "教师 → .30.2 / TCP 80"
              : i === 10
                ? ".30.2 → A / TCP 回复"
                : i === 4
                  ? "B → .30.2 / TCP / 目的 80"
                  : "A → .30.2 / TCP / 目的 80"}
      </Label>
      {i >= 2 && (
        <g transform={`translate(${i === 8 ? 680 : 460} 300)`}>
          <rect
            x="-8"
            y="-50"
            width="16"
            height={100 * (i === 9 ? 0.2 : 0.4 + 0.6 * portion(p))}
            fill={denied ? C.red : C.gold}
            rx="4"
          />
          <Label x={0} y={-66} size={17} color={C.gold}>
            {mount}
          </Label>
        </g>
      )}
      <Label x={220} y={610} size={17} color={C.muted}>
        {i === 9
          ? "请求从 in 进入，不经过同接口 out"
          : i === 10
            ? "普通 ACL 不自动记住已放行的会话"
            : "第一条命中即停止，不继续找后面的允许"}
      </Label>
    </>
  );
}

function Vpn({ index: i, p, positions }: Props) {
  const encrypted = i >= 3 && i !== 7 && (i !== 3 || p >= 0.45),
    q =
      i === 5
        ? portion(p, 0, 0.45)
        : i === 3
          ? portion(p, 0.45, 1)
          : portion(p, 0.15, 0.85);
  const rows = [
    fields(
      "内层源：192.168.10.10",
      "内层目的：192.168.20.20",
      "A 把远端目的交给本地网关 GA",
    ),
    fields(
      "GA 查去乙校的路由与保护策略",
      "两端公网地址须先能互相到达",
      "匹配策略的流量才进入这条隧道",
    ),
    fields(
      "GA 与 GB 验证彼此身份",
      "协商加密、完整性保护与密钥",
      "建立两个方向各自使用的 SA",
    ),
    fields(
      "GA 保护整个原 IP 包",
      "外层源 198.51.100.1，目的 203.0.113.2",
      "外层负责公网运输，内层目的仍是 B",
    ),
    fields(
      "P1、P2 根据外层目的向 GB 转发",
      "公网设备不靠受保护的内层地址选路",
      "本例中的加密隧道跨过多段真实链路",
    ),
    fields(
      "GB 先验证完整性，再解密与解封装",
      "恢复内层 A → B 的原 IP 包",
      "继续按内层目的送到乙校 B",
    ),
    fields(
      "B 产生回复：内层 B → A",
      "GB 使用反向 SA，外层 GB → GA",
      "GA 解封装后，再交回 A",
    ),
    fields(
      "GRE 可以增加外层，把包套起来",
      "GRE 自身没有加密与完整性保护",
      "封装 ≠ 加密，安全需另加机制",
    ),
    fields(
      "GB 的完整性验证失败",
      "受损包在 GB 被丢弃，不交给 B",
      "隧道成功还依赖匹配策略与回程路由",
    ),
  ][i];
  return (
    <>
      <Memory
        owner={i === 5 || i === 8 ? "GB" : "GA"}
        positions={positions}
        x={230}
        y={430}
        w={760}
        title={i === 7 ? "网关上的 GRE 对照" : "网关上的 IPsec 隧道处理"}
        rows={rows}
        p={p}
        active={Math.min(2, Math.floor(p * 3))}
        reveal={[1, 2].includes(i)}
        color={i === 8 ? C.red : C.teal}
      />
      <Attach
        from={{ x: positions[i === 5 ? "GB" : "GA"].x, y: 215 }}
        x={i === 5 ? 755 : 345}
        y={182}
      />
      <g transform="translate(345 96)">
        <rect
          x={i === 5 ? q * 180 : 0}
          y="0"
          width={410 - (i === 5 ? q * 180 : 0)}
          height="86"
          rx="13"
          fill={encrypted ? "#e4d8bd" : "#d9e7dd"}
          stroke={C.gold}
          strokeWidth="2"
          opacity={i === 5 ? 1 - q * 0.7 : i === 3 ? portion(p, 0.45, 1) : 1}
        />
        <Label x={205} y={27} size={17}>
          {i < 3 || (i === 3 && p < 0.45)
            ? "待保护的原始 IP 包"
            : i === 7
              ? "GRE 外层（可封装，不等于加密）"
              : "公网外层：GA → GB"}
        </Label>
        <rect
          x={30 + (i === 3 ? (1 - portion(p, 0, 0.45)) * 80 : 0)}
          y="40"
          width="350"
          height="33"
          rx="6"
          fill={encrypted && i !== 5 ? C.gold : C.teal}
        />
        <Label x={205} y={64} size={18} color="white">
          {encrypted && i !== 5
            ? "已保护的内层 A → B"
            : "原始目的 IP：192.168.20.20"}
        </Label>
      </g>
      {i === 3 && p <= 0.45 && (
        <g data-local-operation="保护内层数据">
          <rect
            x="375"
            y="136"
            width={350 * portion(p, 0, 0.45)}
            height="33"
            rx="6"
            fill={C.gold}
          />
          <Label x={550} y={160} size={18} color="white">
            正在保护原始 A → B 包
          </Label>
        </g>
      )}
      {i === 3 && p > 0.45 && (
        <path d={`M560 197v${q * 36}`} stroke={C.gold} strokeWidth="8" />
      )}
    </>
  );
}

function Hsrp({ index: i, p, positions }: Props) {
  const r2 =
      [3, 4, 6].includes(i) || (i === 8 && p >= 0.6) || (i === 5 && p < 0.5),
    target = positions[r2 ? "R2" : "R1"];
  const rows = [
    ["共享一个虚拟网关 192.168.1.254", "R1 Active；R2 Standby"],
    ["ARP 得到虚拟 MAC 0000.0c07.ac01", "R1 代管这个身份并转发数据"],
    ["R1 断电，新的 Hello 不再到达", "R2 等待 Hold 超时，期间可能丢包"],
    ["R2 接管同一个 VIP 与虚拟 MAC", "交换机更新虚拟 MAC 所在端口"],
    ["R1 恢复，但没有抢占", "当前仍由 R2 提供虚拟网关服务"],
    ["高优先级 R1 开启 preempt", "满足抢占条件后重新成为 Active"],
    ["错误设置真实 .1 作电脑网关", "R1 停机后，.1 不会跟随 R2"],
    ["只坏上联，内侧 Hello 仍正常", "未配置跟踪时，不保证自动接替"],
    ["跟踪上联，故障使 R1 优先级下降", "结合抢占条件，R2 接替后新包改道"],
  ][i];
  return (
    <>
      <Memory
        owner="A"
        positions={positions}
        x={32}
        y={425}
        w={390}
        title="电脑保持的网关设置"
        rows={[
          i === 6 ? "默认网关 = 192.168.1.1 ×" : "默认网关 = 192.168.1.254",
          i === 6 ? "真实接口地址，不会漂移" : "主备切换时不用改电脑设置",
        ]}
        active={0}
        p={p}
        color={i === 6 ? C.red : C.teal}
      />
      <Memory
        owner={r2 ? "R2" : "R1"}
        positions={positions}
        x={720}
        y={455}
        w={345}
        title="主备状态与接替条件"
        rows={rows}
        active={Math.min(1, Math.floor(p * 2))}
        p={p}
      />
      {i !== 2 && (
        <g
          transform={`translate(${target.x - 108} ${i === 3 ? 225 + portion(p, 0, 0.4) * 130 : i === 8 ? 225 + portion(p, 0.25, 0.6) * 130 : i === 5 ? 355 - portion(p, 0, 0.5) * 130 : target.y + (r2 ? -120 : 80)})`}
        >
          <rect width="216" height="42" rx="12" fill={C.gold} />
          <Label x={108} y={28} size={18} color="white">
            代管虚拟身份 .254
          </Label>
        </g>
      )}
      {i === 2 && (
        <g>
          <circle
            cx="565"
            cy="315"
            r="42"
            fill={C.paper}
            stroke={C.gold}
            strokeWidth="5"
          />
          <path
            d={`M565 315L${565 + Math.sin(p * Math.PI * 2) * 30} ${315 - Math.cos(p * Math.PI * 2) * 30}`}
            stroke={C.gold}
            strokeWidth="5"
          />
          <Label x={565} y={382} size={18}>
            等待 Hold 超时
          </Label>
        </g>
      )}
      {i === 0 && (
        <path
          d={`M${positions.R1.x} ${positions.R1.y + 75}L${positions.R1.x + p * 100} ${positions.R1.y + 75}`}
          stroke={C.gold}
          strokeWidth="6"
        />
      )}
    </>
  );
}

function Fragment({ index: i, p, positions }: Props) {
  const at = positions[i >= 4 ? "B" : "R1"],
    x = 260,
    y = 405;
  const rows = [
    ["原包 1400 = 首部 20 + 数据 1380", "R1 下一出口 MTU 只有 620"],
    ["DF=0，允许分片", "每片还要留 20 字节首部，最多放 600"],
    ["数据拆为 600 + 600 + 180", "每片加首部：总长 620、620、200"],
    ["ID 都为 4242；偏移单位是 8 字节", "偏移 0、75、150；MF 依次 1、1、0"],
    ["每片独立转发，可以先后不同", "目的端按偏移找位置，不按到达顺序"],
    ["B 等所有区间到齐，才交给上层", "缺一片就等待；超时后放弃这组重组"],
  ][i];
  return (
    <>
      <Attach from={{ x: at.x, y: at.y + 40 }} x={i >= 4 ? 985 : 400} y={y} />
      <Attach from={{ x: at.x, y: at.y - 44 }} x={i >= 4 ? 830 : 450} y={180} />
      <Panel
        x={x}
        y={y}
        w={780}
        title={i >= 4 ? "B 的重组缓冲区" : "R1 的分片工作台"}
        rows={rows}
        active={Math.min(1, Math.floor(p * 2))}
        p={p}
      />
      {[0, 1, 2].map((n) => {
        const gap =
          i >= 2 && i < 5 ? 15 * portion(p) : i === 5 ? 15 * (1 - p) : 0;
        const bx = 220 + n * (220 + gap),
          w = n === 2 ? 95 : 220;
        return (
          <g
            key={n}
            transform={`translate(${bx} 116)`}
            opacity={
              i === 4
                ? p >= [0.78, 1, 0.55][n]
                  ? 1
                  : 0.18
                : i === 2 && n === 2
                  ? 0.18 + 0.82 * portion(p, 0.5, 1)
                  : 1
            }
          >
            <rect
              width={w}
              height="63"
              rx="7"
              fill={n === 2 ? "#dcc8a0" : "#b7d8c8"}
              stroke={C.teal}
            />
            {i >= 2 && (
              <rect
                width={
                  20 *
                  (i === 2
                    ? n === 2
                      ? portion(p, 0.5, 1)
                      : portion(p, 0, 0.5)
                    : 1)
                }
                height="63"
                rx="4"
                fill={C.blue}
              />
            )}
            <Label x={w / 2 + 4} y={26} size={18}>
              {n === 2 ? "180" : "600"} B
            </Label>
            <Label x={w / 2 + 4} y={51} size={16}>
              {i >= 3 ? `偏移 ${[0, 75, 150][n]}` : "原始数据"}
            </Label>
            {i === 3 && (
              <g data-local-operation="填写分片定位字段">
                <rect
                  x="0"
                  y="70"
                  width={n === 2 ? 190 : 215}
                  height="32"
                  rx="6"
                  fill="#e9dbbd"
                />
                <rect
                  x="0"
                  y="70"
                  width={
                    (n === 2 ? 190 : 215) *
                    (p <= 0.5 ? portion(p, 0, 0.5) : portion(p, 0.5, 1))
                  }
                  height="32"
                  rx="6"
                  fill={p <= 0.5 ? "#c9e0cf" : "#cbdde7"}
                />
                <Label x={n === 2 ? 95 : 107} y={92} size={17}>
                  {p <= 0.5
                    ? `${[0, 600, 1200][n]} ÷ 8 = ${[0, 75, 150][n]}`
                    : `ID 4242 │ MF ${n === 2 ? 0 : 1}`}
                </Label>
              </g>
            )}
          </g>
        );
      })}
      {i === 1 && (
        <BitRow
          x={380}
          y={565}
          bits="600÷8=75"
          p={p}
          cell={48}
          heading="每个非末片的数据长度按 8 字节对齐"
        />
      )}
    </>
  );
}
