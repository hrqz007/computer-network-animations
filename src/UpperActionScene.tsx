import type { ReactNode } from "react";
import type { ActionSceneProps } from "./actionTypes";
import type { ArtId } from "./storyArtData";
import { ArtSprite } from "./StoryArt";

const ink = "#173f42",
  teal = "#116f63",
  gold = "#a46b22",
  red = "#bd4f3b";
const pale = "#e0f1e7",
  cream = "#fff0ca";
const limit = (p: number) => Math.max(0, Math.min(1, p));
const phase = (p: number, a = 0, b = 1) => limit((p - a) / (b - a));
const lerp = (a: number, b: number, p: number) => a + (b - a) * limit(p);
type Progress = { index: number; p: number };

function Text({
  x,
  y,
  children,
  size = 23,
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
      fill={color}
      textAnchor={anchor}
      fontSize={size}
      fontWeight={600}
    >
      {children}
    </text>
  );
}
function Card({
  x,
  y,
  w = 210,
  text,
  color = teal,
  fill = pale,
}: {
  x: number;
  y: number;
  w?: number;
  text: string;
  color?: string;
  fill?: string;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={43} rx={12} fill={fill} />
      <Text x={x + w / 2} y={y + 29} size={20} color={color}>
        {text}
      </Text>
    </g>
  );
}
function Stage({ label, children }: { label: string; children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 1080 410"
      width="100%"
      role="img"
      aria-label={label}
      data-upper-action
    >
      <title>{label}</title>
      <rect width={1080} height={410} rx={24} fill="#f7f6ec" />
      {children}
    </svg>
  );
}
function Parcel({
  x,
  y,
  text,
  kind = "data",
  opacity = 1,
}: {
  x: number;
  y: number;
  text: string;
  kind?: "data" | "ack" | "loss";
  opacity?: number;
}) {
  return (
    <g
      transform={`translate(${x} ${y})`}
      opacity={opacity}
      data-action-moving="parcel"
    >
      <rect
        x={-47}
        y={-23}
        width={94}
        height={46}
        rx={10}
        fill={kind === "loss" ? "#f8dcd1" : kind === "ack" ? pale : cream}
        stroke={kind === "loss" ? red : kind === "ack" ? teal : gold}
        strokeWidth={2}
      />
      <Text x={0} y={7} size={19} color={kind === "loss" ? red : ink}>
        {text}
      </Text>
    </g>
  );
}
function Arrow({
  x1,
  x2,
  y,
  color = teal,
}: {
  x1: number;
  x2: number;
  y: number;
  color?: string;
}) {
  const dir = Math.sign(x2 - x1) || 1;
  return (
    <g>
      <line
        x1={x1}
        x2={x2}
        y1={y}
        y2={y}
        stroke={color}
        strokeWidth={4}
        opacity={0.5}
      />
      <path
        d={`M ${x2 - dir * 12} ${y - 7} L ${x2} ${y} L ${x2 - dir * 12} ${y + 7}`}
        fill="none"
        stroke={color}
        strokeWidth={3}
      />
    </g>
  );
}
type Actor = [ArtId, string];
type Flight = {
  from: number;
  to: number;
  tag: string;
  note: string;
  arrive?: string;
  drop?: boolean;
  wait?: number;
  lane?: "control" | "data";
};
type Route = {
  actors: Actor[];
  flights: Flight[];
  before?: string;
  after?: string;
  clock?: number;
  split?: boolean;
  dataClose?: boolean;
  controlClose?: boolean;
  dimActor?: number;
};
const send = (
  from: number,
  to: number,
  tag: string,
  note: string,
  arrive?: string,
): Flight => ({ from, to, tag, note, arrive });
const peers: Actor[] = [
  ["studentA", "小安 A"],
  ["server", "服务器 B"],
];
const dhcp: Actor[] = [
  ["laptop", "电脑"],
  ["server", "DHCP 服务器"],
];
const emailServers: Actor[] = [
  ["server", "发件服务器"],
  ["server", "收件服务器"],
  ["notebook", "小白的邮箱"],
];
const routes: Record<string, Route[]> = {
  "endpoints/ports": [
    {
      actors: [
        ["laptop", "小安的电脑"],
        ["notebook", "窗口①"],
        ["notebook", "窗口②"],
      ],
      flights: [
        send(0, 1, "51001", "第一条连接记录在窗口①", "本地端口 51001"),
        send(0, 2, "51002", "第二条连接记录在窗口②", "本地端口 51002"),
      ],
    },
    {
      actors: [
        ["laptop", "小安的电脑"],
        ["envelope", "窗口①的请求"],
        ["envelope", "窗口②的请求"],
      ],
      flights: [
        send(0, 1, "源 51001", "在本机给第一封请求写上两端端口", "51001 → 80"),
        send(0, 2, "源 51002", "在本机给第二封请求写上两端端口", "51002 → 80"),
      ],
      after: "两封请求已准备好，下一步进入 IP 网络",
    },
    {
      actors: [
        ["laptop", "小安的电脑"],
        ["networkRouter", "路由器"],
        ["server", "192.168.20.20"],
      ],
      flights: [
        send(0, 1, "IP 包", "目的 IP 写着服务器地址"),
        send(1, 2, "IP 包", "路由器按目的 IP 转发", "到达目标主机"),
      ],
    },
    {
      actors: [
        ["server", "收到 IP 包"],
        ["notebook", "TCP 处理"],
        ["notebook", "Web 服务"],
      ],
      flights: [
        send(0, 1, "协议 6", "Protocol=6 交给 TCP"),
        send(1, 2, "端口 80", "目的端口 80 找到服务", "Web 收到请求"),
      ],
    },
    {
      actors: [
        ["laptop", "A · .10.10"],
        ["server", "Web · 80"],
        ["laptop", "B · .10.11"],
      ],
      flights: [
        send(0, 1, "51001", "A 的本地端口是 51001", "登记 A 的连接"),
        send(
          2,
          1,
          "51001",
          "B 也能用 51001，源 IP 区分它们",
          "同时保留两条连接",
        ),
      ],
    },
    {
      actors: [
        ["notebook", "收到的请求"],
        ["envelope", "准备的响应"],
      ],
      flights: [
        send(
          0,
          1,
          "两端交换",
          "请求源 51001 → 目的 80",
          "响应源 80 → 目的 51001",
        ),
      ],
      before: "响应只回给原来信者",
      after: "第二条连接同理回到 51002",
    },
    {
      actors: [
        ["laptop", "窗口① · 51001"],
        ["server", "Web · 80"],
        ["laptop", "窗口② · 51002"],
      ],
      flights: [
        send(1, 0, "响应①", "目的端口 51001，回到窗口①", "显示第一个网页"),
        send(1, 2, "响应②", "目的端口 51002，回到窗口②", "显示第二个网页"),
      ],
    },
  ],
  "tcp/handshake": [
    {
      actors: [
        ["studentA", "小安"],
        ["server", "服务器"],
        ["notebook", "起点卡"],
      ],
      flights: [
        send(1, 1, "监听", "服务器准备接收连接请求", "LISTEN"),
        send(2, 0, "1000", "小安选好本方向的起始序号", "准备发送 SYN"),
      ],
    },
    {
      actors: peers,
      flights: [send(0, 1, "SYN", "Seq 1000 · 小安报自己的起点", "期待 1001")],
      before: "服务器尚未收到 SYN",
      after: "服务器收到后记下客户端起点",
    },
    {
      actors: peers,
      flights: [
        send(1, 0, "SYN+ACK", "Seq 8000 · Ack 1001", "小安 ESTABLISHED"),
      ],
      before: "服务器仍等自己的 SYN 被确认",
      after: "小安知道两个方向起点，服务器仍等最后确认",
    },
    {
      actors: peers,
      flights: [send(0, 1, "ACK", "Seq 1001 · Ack 8001", "服务器 ESTABLISHED")],
      before: "最后确认尚未抵达服务器",
      after: "两个端点都已建立连接",
    },
    {
      actors: [
        ["notebook", "小安方向"],
        ["notebook", "服务器方向"],
      ],
      flights: [
        send(
          0,
          0,
          "SYN +1",
          "1000 → 1001，SYN 用掉一个位置",
          "下一数据 Seq 1001",
        ),
        send(1, 1, "SYN +1", "8000 → 8001，各自有序号尺", "下一数据 Seq 8001"),
      ],
      after: "纯 ACK 不额外占用序号",
    },
    {
      actors: peers,
      flights: [
        send(0, 1, "ABCD", "四字节占 1001、1002、1003、1004", "下一期待 1005"),
      ],
      after: "接收端可将这四字节交给应用",
    },
  ],
  "tcp/teardown": [
    {
      actors: peers,
      flights: [
        send(0, 0, "收话筒", "A 的应用决定结束自己的发送", "A 停止新数据"),
      ],
      before: "A 与 B 各有一个发送方向",
      after: "B 的发送方向仍然开放",
      split: true,
    },
    {
      actors: peers,
      flights: [send(0, 1, "FIN", "第一次 · A 的发送结束通知", "B 收到 FIN")],
      before: "A 等自己的 FIN 被确认",
      after: "B 进入 CLOSE_WAIT，应用仍可发送",
      split: true,
    },
    {
      actors: peers,
      flights: [send(1, 0, "ACK", "第二次 · 确认 A 的 FIN", "A 等 B 的 FIN")],
      after: "A 接收方向仍然开放",
      split: true,
    },
    {
      actors: peers,
      flights: [
        send(1, 0, "DATA", "B 继续发完剩余四字节", "A 收到四字节"),
        send(0, 1, "ACK", "A 仍可确认对方的数据"),
      ],
      split: true,
    },
    {
      actors: peers,
      flights: [send(1, 0, "FIN", "第三次 · B 也结束发送", "A 进入 TIME_WAIT")],
      after: "B 等待自己的 FIN 被确认",
      split: true,
    },
    {
      actors: peers,
      flights: [send(0, 1, "ACK", "第四次 · A 确认 B 的结束", "B 关闭连接")],
      after: "A 仍留在 TIME_WAIT",
    },
    {
      actors: peers,
      flights: [
        { ...send(0, 1, "ACK", "另一次实验 · 最后 ACK 丢失"), drop: true },
        send(1, 0, "重复 FIN", "B 没收到确认，等待超时后重发 FIN"),
        send(0, 1, "再 ACK", "TIME_WAIT 中的 A 仍能确认", "B 这次关闭"),
      ],
    },
    {
      actors: peers,
      clock: 2,
      flights: [send(0, 0, "2MSL", "重新计时，等待满 2MSL", "A 也关闭")],
      before: "保留应答状态，旧副本有时间退出网络",
      after: "本条连接两端都已关闭",
    },
    {
      actors: [
        ["envelope", "确认 A 结束"],
        ["envelope", "结束 B 发送"],
        ["envelope", "一封合并信"],
      ],
      flights: [
        send(0, 2, "ACK", "B 的应用已经说完时，可以合并这两项"),
        send(1, 2, "FIN", "同一个报文同时确认和告别", "ACK + FIN"),
      ],
    },
  ],
  "dns/resolve": [
    {
      actors: [
        ["laptop", "网址"],
        ["notebook", "DNS 问题"],
      ],
      flights: [
        send(
          0,
          1,
          "主机名",
          "从 https://www.example.com/course 取出名字",
          "www.example.com",
        ),
      ],
      after: "本例本机缓存为空，继续问解析器",
    },
    {
      actors: [
        ["studentA", "小安"],
        ["server", "递归解析器"],
      ],
      flights: [send(0, 1, "代查请求", "请查好后把最终答案给我", "解析器接手")],
      after: "解析器无可用缓存，准备从根提示开始",
    },
    {
      actors: [
        ["laptop", "递归解析器"],
        ["server", "根服务器"],
      ],
      flights: [
        send(0, 1, "查名字", "解析器问 www.example.com"),
        send(1, 0, ".com 路标", "下一站去找 .com 服务器", "获得 .com 指引"),
      ],
    },
    {
      actors: [
        ["laptop", "递归解析器"],
        ["server", ".com 服务器"],
      ],
      flights: [
        send(0, 1, "查名字", "继续问同一个主机名"),
        send(
          1,
          0,
          "权威路标",
          "example.com 由这些权威服务器负责",
          "获得权威指引",
        ),
      ],
    },
    {
      actors: [
        ["laptop", "递归解析器"],
        ["server", "权威服务器"],
      ],
      flights: [
        send(0, 1, "查名字", "向真正负责记录的服务器查询"),
        send(1, 0, "A 记录", "www.example.com → 192.0.2.80", "获得 .80 答案"),
      ],
    },
    {
      actors: [
        ["server", "递归解析器"],
        ["notebook", "30 秒缓存"],
        ["studentA", "小安"],
      ],
      flights: [
        send(0, 1, ".80", "按 TTL 保存这次答案"),
        send(0, 2, ".80", "把最终地址回给请求者", "可联系目标网站"),
      ],
    },
    {
      actors: [
        ["studentB", "第二位访客"],
        ["notebook", "解析器缓存"],
      ],
      clock: 10,
      flights: [
        send(0, 1, "同一问题", "10 秒后，访客再次询问"),
        send(1, 0, ".80", "缓存还有效 20 秒", "直接获得答案"),
      ],
      after: "本次读取不会重置 TTL",
    },
    {
      actors: [
        ["server", "权威地址簿"],
        ["notebook", "解析器旧缓存"],
      ],
      flights: [
        send(0, 0, "换成 .81", "网站的新地址先登记在权威记录", "权威记录 .81"),
      ],
      before: "缓存中的 .80 还在有效期内",
      after: "权威 .81 与缓存 .80 暂时不同",
    },
    {
      actors: [
        ["notebook", "解析器缓存"],
        ["server", "权威服务器"],
        ["studentB", "新访客"],
      ],
      clock: 30,
      flights: [
        send(0, 1, "重新查询", "A 记录已到期，有效委派仍指向权威服务器"),
        send(1, 0, ".81", "取得新答案并更新缓存"),
        send(0, 2, ".81", "把新 IP 回给这一位访客", "使用新地址"),
      ],
    },
  ],
  "dhcp/lease": [
    {
      actors: dhcp,
      flights: [
        send(0, 1, "Discover", "本地广播寻找 DHCP 服务", "发现新客户端"),
      ],
    },
    {
      actors: dhcp,
      flights: [send(1, 0, "Offer", "可以提供 192.168.10.100", "候选 .100")],
      after: "候选放桌边，正式 IP 仍为空",
    },
    {
      actors: dhcp,
      flights: [
        send(0, 1, "Request", "广播说明选中 A 的 .100", "准备登记租约"),
      ],
    },
    {
      actors: dhcp,
      flights: [
        send(1, 0, "ACK", "租约确认，客户端再完成冲突检查", "启用 .100"),
      ],
      after: "地址、掩码、网关、DNS 配置就绪",
    },
    {
      actors: dhcp,
      clock: 60,
      flights: [
        send(0, 1, "Request", "120 秒租约用到第 60 秒，向原服务器单播续租"),
      ],
      after: "请求已发出，旧截止时间仍在",
    },
    {
      actors: dhcp,
      flights: [
        send(1, 0, "ACK", "有效确认到达，继续租用相同地址", "新租期 120 秒"),
      ],
      after: "号码不变，租约重新起算",
    },
    {
      actors: dhcp,
      clock: 60,
      flights: [
        {
          ...send(0, 1, "Request", "另一次续租 · 原服务器失联，尚未得到回答"),
          drop: true,
        },
      ],
      after: "在旧租约有效期内继续尝试",
    },
    {
      actors: [
        ["laptop", "电脑"],
        ["server", "原服务器"],
        ["server", "其他可响应服务器"],
      ],
      clock: 105,
      flights: [
        send(0, 1, "Request", "到 T2，广播尝试再绑定"),
        send(0, 2, "Request", "广播也能被本地其他服务器听见"),
      ],
      after: "本例仍未收到有效确认",
    },
    {
      actors: dhcp,
      clock: 120,
      flights: [
        send(0, 0, "到期", "停用旧地址，配置卡失效", "IP 回到未配置"),
        send(0, 1, "Discover", "重新开始下一次申请"),
      ],
      after: "租约到期后停止使用旧地址",
    },
  ],
  "dhcp/relay": [
    {
      actors: [
        ["studentA", "一班 VLAN 10"],
        ["switch", "SVI 10"],
        ["server", "服务器 VLAN 30"],
      ],
      flights: [send(0, 1, "广播", "发现广播在一班内传播", "广播到此为止")],
      after: "服务器所在 VLAN 没收到本地广播",
    },
    {
      actors: [
        ["notebook", "helper 地址卡"],
        ["switch", "SVI 10"],
        ["switch", "SVI 20"],
      ],
      flights: [
        send(0, 1, ".30.2", "ip helper-address 192.168.30.2", "入口一已设置"),
        send(0, 2, ".30.2", "每个客户端 VLAN 的入口分别设置", "入口二已设置"),
      ],
    },
    {
      actors: [
        ["studentA", "一班"],
        ["switch", "SVI 10"],
        ["server", "DHCP 服务器"],
      ],
      flights: [
        send(0, 1, "Discover", "本地广播抵达入口 SVI"),
        send(
          1,
          2,
          "单播代送",
          "giaddr=192.168.10.1，服务器选一班池",
          "192.168.10.0/24 池",
        ),
      ],
    },
    {
      actors: [
        ["studentA", "一班"],
        ["switch", "SVI 10"],
        ["server", "DHCP 服务器"],
      ],
      flights: [
        send(2, 1, "Offer", "192.168.10.100 提议先回中继"),
        send(1, 0, "Offer", "回到原来的 VLAN 10", "候选 10.100"),
      ],
    },
    {
      actors: [
        ["studentA", "一班"],
        ["switch", "SVI 10"],
        ["server", "DHCP 服务器"],
      ],
      flights: [
        send(0, 1, "Request", "一班选择刚才的地址"),
        send(1, 2, "单播代送", "仍以 giaddr 10.1 标识来处", "登记一班租约"),
      ],
    },
    {
      actors: [
        ["studentA", "一班"],
        ["switch", "SVI 10"],
        ["server", "DHCP 服务器"],
      ],
      flights: [
        send(2, 1, "ACK", "服务器确认一班租约"),
        send(1, 0, "ACK", "检查后启用 IP 10.100 与网关 10.1", "一班配置完成"),
      ],
    },
    {
      actors: [
        ["studentB", "二班"],
        ["switch", "SVI 20"],
        ["server", "DHCP 服务器"],
      ],
      flights: [
        send(0, 1, "Discover", "二班在自己的 VLAN 广播"),
        send(1, 2, "单播代送", "giaddr=192.168.20.1，选二班池"),
        send(2, 1, "Offer", "候选地址 192.168.20.100"),
        send(1, 0, "Offer", "中继回到二班", "候选 20.100"),
      ],
    },
    {
      actors: [
        ["studentB", "二班"],
        ["switch", "SVI 20"],
        ["server", "DHCP 服务器"],
      ],
      flights: [
        send(0, 1, "Request", "二班选择地址"),
        send(1, 2, "单播代送", "请求服务器确认"),
        send(2, 1, "ACK", "登记二班租约"),
        send(1, 0, "ACK", "启用 IP 20.100 与网关 20.1", "二班配置完成"),
      ],
      after: "一班 10.100 / 网关 10.1；二班 20.100 / 网关 20.1",
    },
  ],
  "ftp/transfer": [
    {
      actors: [
        ["laptop", "客户端"],
        ["server", "文件服务器"],
      ],
      flights: [
        {
          ...send(0, 1, "USER/PASS", "TCP 21 控制连接建立后登录"),
          lane: "control",
        },
        { ...send(1, 0, "230", "身份验证通过", "已登录"), lane: "control" },
      ],
      after: "控制连接留着继续使用",
    },
    {
      actors: [
        ["laptop", "客户端"],
        ["server", "文件服务器"],
      ],
      flights: [
        { ...send(0, 1, "PASV", "请服务器准备数据端口"), lane: "control" },
        { ...send(1, 0, "227", "本例服务器监听 51000"), lane: "control" },
        {
          ...send(0, 1, "SYN", "客户端发起数据 TCP 连接", "数据线接通"),
          lane: "data",
        },
      ],
    },
    {
      actors: [
        ["laptop", "客户端"],
        ["server", "文件服务器"],
      ],
      flights: [
        { ...send(0, 1, "RETR", "控制线请求 lesson.pdf"), lane: "control" },
        {
          ...send(1, 0, "文件字节", "数据线传回讲义的第一批内容"),
          lane: "data",
        },
      ],
    },
    {
      actors: [
        ["laptop", "客户端"],
        ["server", "文件服务器"],
      ],
      flights: [
        {
          ...send(
            1,
            0,
            "最后一批",
            "讲义全部到齐，关闭这次数据连接",
            "lesson.pdf 已保存",
          ),
          lane: "data",
        },
        { ...send(1, 0, "226", "完成回执走控制线"), lane: "control" },
      ],
      after: "数据线收起，控制线保持",
    },
    {
      actors: [
        ["laptop", "客户端"],
        ["server", "文件服务器"],
      ],
      flights: [
        {
          ...send(0, 1, "SYN", "重新协商后，客户端建立新的数据连接"),
          lane: "data",
        },
        {
          ...send(0, 1, "STOR", "控制线请求上传 homework.txt"),
          lane: "control",
        },
        { ...send(0, 1, "文件字节", "数据线传送本地作业"), lane: "data" },
      ],
    },
    {
      actors: [
        ["laptop", "客户端"],
        ["server", "文件服务器"],
      ],
      flights: [
        {
          ...send(
            0,
            1,
            "最后一批",
            "服务器收齐上传文件",
            "homework.txt 已保存",
          ),
          lane: "data",
        },
        { ...send(1, 0, "226", "关闭数据线，回报完成"), lane: "control" },
      ],
    },
    {
      actors: [
        ["laptop", "客户端"],
        ["server", "文件服务器"],
      ],
      flights: [
        {
          ...send(0, 1, "PORT", "客户端先告诉服务器自己的数据端口"),
          lane: "control",
        },
        {
          ...send(1, 0, "SYN", "主动模式由服务器发起数据连接", "数据线接通"),
          lane: "data",
        },
      ],
    },
    {
      actors: [
        ["laptop", "客户端"],
        ["server", "文件服务器"],
      ],
      flights: [
        {
          ...send(1, 0, "下载", "同一条已连接的数据线，先看下载方向"),
          lane: "data",
        },
        {
          ...send(0, 1, "上传", "再对照上传方向，与谁发 SYN 分别判断"),
          lane: "data",
        },
      ],
    },
    {
      actors: [
        ["laptop", "客户端"],
        ["server", "文件服务器"],
      ],
      flights: [
        { ...send(0, 1, "QUIT", "客户端要求结束会话"), lane: "control" },
        {
          ...send(1, 0, "221", "服务器告别，控制连接关闭", "会话结束"),
          lane: "control",
        },
      ],
    },
  ],
  "email/journey": [
    {
      actors: [
        ["studentA", "小安的正文"],
        ["notebook", "实验附件"],
        ["envelope", "给小白的邮件"],
      ],
      flights: [
        send(0, 2, "正文", "收件人 bo@studio.example"),
        send(1, 2, "附件", "附件也装入这次邮件内容", "准备提交"),
      ],
    },
    {
      actors: [
        ["studentA", "小安的客户端"],
        ["server", "发件服务"],
      ],
      flights: [
        send(0, 1, "信封地址", "SMTP 说明发件人和收件人"),
        send(0, 1, "DATA", "提交正文与附件"),
        send(1, 0, "250", "发件服务接受投递任务", "等待服务器继续投递"),
      ],
    },
    {
      actors: [
        ["server", "发件服务器"],
        ["server", "DNS"],
      ],
      flights: [
        send(0, 1, "查 MX", "先问 studio.example 的邮件主机"),
        send(1, 0, "MX 主机名", "取得 mx.studio.example"),
        send(0, 1, "查主机 IP", "再解析这个邮件主机的地址"),
        send(1, 0, "IP 地址", "知道向哪台主机连接"),
      ],
    },
    {
      actors: emailServers,
      flights: [
        send(0, 1, "SMTP", "两家服务器交换信封与内容"),
        send(1, 2, "入邮箱", "收件服务接受后存入小白邮箱", "等待小白读取"),
      ],
    },
    {
      actors: [
        ["notebook", "服务端邮箱"],
        ["phone", "小白手机离线"],
      ],
      flights: [
        send(0, 0, "邮件留存", "服务器保留邮件，等待小白上线", "尚未阅读"),
      ],
      after: "收妥与阅读是两个不同事件",
    },
    {
      actors: [
        ["phone", "小白手机"],
        ["server", "服务端邮箱"],
      ],
      flights: [
        send(0, 1, "IMAP", "先请求邮件列表"),
        send(1, 0, "邮件列表", "拿到列表，再决定读取哪封"),
        send(0, 1, "取正文", "BODY.PEEK 请求内容"),
        send(1, 0, "邮件正文", "正文到手机，原件仍在服务器"),
      ],
    },
    {
      actors: [
        ["phone", "小白手机"],
        ["server", "服务端邮箱"],
        ["laptop", "小白电脑"],
      ],
      flights: [
        send(0, 1, "标已读", "手机阅读后提交已读状态"),
        send(1, 2, "同步", "电脑也知道已读"),
        send(0, 1, "归档", "手机把邮件移入 Archive"),
        send(1, 2, "同步", "电脑也在 Archive 中看到邮件", "已读并归档"),
      ],
    },
    {
      actors: [
        ["phone", "POP3 客户端"],
        ["server", "服务端邮箱"],
      ],
      flights: [
        send(0, 1, "RETR 1", "换一个取信例子，下载同一封邮件"),
        send(1, 0, "邮件副本", "邮件正文下载到本地", "已有本地副本"),
      ],
      after: "本例选择保留服务器邮件",
    },
    {
      actors: [
        ["phone", "手机本地已读"],
        ["server", "仍保留邮件"],
        ["laptop", "另一台电脑"],
      ],
      flights: [
        send(0, 0, "本地阅读", "本地阅读状态留在这台设备"),
        send(2, 1, "POP3 取信", "电脑另行获取服务器保留的邮件"),
        send(1, 2, "新副本", "POP3 不同步手机的已读标志", "电脑取得副本"),
      ],
    },
  ],
};

function RouteScene({ route, p }: { route: Route; p: number }) {
  const n = route.actors.length,
    x = (i: number) => (n === 2 ? 170 + i * 740 : 120 + i * (840 / (n - 1)));
  const intro = route.clock ? 0.32 : 0;
  const q = phase(p, intro, 1);
  const selected = Math.min(
    route.flights.length - 1,
    Math.floor(q * route.flights.length),
  );
  const flight = route.flights[selected];
  const raw = q * route.flights.length - selected;
  const probeWait = !!flight.wait && raw < 0.36;
  const local = phase(raw, flight.wait ? 0.36 : 0.12, 0.85);
  const from = x(flight.from),
    to = x(flight.to),
    same = flight.from === flight.to;
  const loss = flight.drop && local >= 0.5;
  const travel = flight.drop ? Math.min(local, 0.5) : local;
  const baseline =
    flight.lane === "control" ? 170 : flight.lane === "data" ? 270 : 220;
  const px = same
    ? from + 120 * Math.sin(travel * Math.PI)
    : lerp(from, to, travel);
  const py = same
    ? baseline - 120 * Math.sin(travel * Math.PI)
    : baseline - 65 * Math.sin(travel * Math.PI);
  const timing = (!!route.clock && p < intro) || probeWait;
  const clockProgress = probeWait ? phase(raw, 0, 0.36) : phase(p, 0, intro);
  const clockValue = probeWait ? flight.wait! : route.clock!;
  const dataPresent = route.flights.some((item) => item.lane === "data");
  const dataLength = route.dataClose ? 1 - phase(p, 0.44, 0.6) : 1;
  const controlLength = route.controlClose ? 1 - phase(p, 0.93, 1) : 1;
  const arriving = local >= 0.98 && !loss && !timing;
  return (
    <Stage label={flight.note}>
      <Text x={540} y={38} size={25}>
        {timing ? "让教学时钟前进" : flight.note}
      </Text>
      {flight.lane ? (
        <g>
          <line
            x1={276}
            x2={276 + 528 * controlLength}
            y1={170}
            y2={170}
            stroke={teal}
            strokeWidth={4}
            opacity={controlLength}
          />
          <line
            x1={276}
            x2={276 + 528 * dataLength}
            y1={270}
            y2={270}
            stroke={dataPresent ? gold : "#bfc9b7"}
            strokeWidth={4}
            strokeDasharray={dataPresent ? undefined : "6 6"}
            opacity={dataLength}
          />
          <Text x={540} y={149} size={17} color={teal}>
            控制连接 · 服务器 TCP 21
          </Text>
          <Text x={540} y={306} size={17} color={gold}>
            {dataPresent ? "独立的数据连接" : "数据连接待用"}
          </Text>
        </g>
      ) : (
        <path
          d={
            same
              ? `M ${from} 220 C ${from + 180} 80 ${from + 180} 80 ${from} 220`
              : `M ${from} 220 Q ${(from + to) / 2} 90 ${to} 220`
          }
          fill="none"
          stroke="#b1c4b0"
          strokeWidth={4}
          strokeDasharray="7 7"
        />
      )}
      {route.actors.map(([art, name], i) => (
        <g key={i}>
          <ellipse cx={x(i)} cy={258} rx={73} ry={12} fill="#e2e6d7" />
          <g opacity={route.dimActor === i ? 1 - 0.75 * p : 1}>
            <ArtSprite art={art} x={x(i) - 78} y={108} w={156} h={151} />
          </g>
          <Text x={x(i)} y={291} size={23}>
            {name}
          </Text>
          {arriving && flight.to === i && flight.arrive && (
            <Card x={x(i) - 116} y={308} w={232} text={flight.arrive} />
          )}
        </g>
      ))}
      {route.split && (
        <g>
          <Arrow x1={320} x2={760} y={92} color="#b7c1ad" />
          <Arrow x1={760} x2={320} y={319} color={teal} />
          <Text x={540} y={113} size={15}>
            A 的发送方向已结束或正在结束
          </Text>
        </g>
      )}
      {timing ? (
        <g>
          <circle
            cx={540}
            cy={200}
            r={62}
            fill={cream}
            stroke={gold}
            strokeWidth={7}
          />
          <path
            d="M 540 200 V 151"
            stroke={gold}
            strokeWidth={5}
            transform={`rotate(${clockProgress * 360} 540 200)`}
          />
          <Text x={540} y={287} color={gold}>
            {probeWait
              ? "等待探测计时到点"
              : route.clock === 2
                ? "等待 2MSL"
                : `到第 ${Math.round(clockValue * clockProgress)} 秒`}
          </Text>
        </g>
      ) : (
        <Parcel
          x={px}
          y={py}
          text={loss ? "丢失 ×" : flight.tag}
          kind={loss ? "loss" : flight.from > flight.to ? "ack" : "data"}
        />
      )}
      <Card
        x={85}
        y={360}
        w={910}
        text={
          p >= 0.99
            ? (route.after ?? flight.arrive ?? "这一步的交付已经完成")
            : timing
              ? (route.before ?? "时间仅在本动作中前进")
              : (route.before ?? "看信件先出发，再让对端更新状态")
        }
      />
    </Stage>
  );
}

function ByteRow({
  x,
  y,
  text,
  received = 0,
  pending = [],
  read = 0,
  numbered = false,
  w = 54,
}: {
  x: number;
  y: number;
  text: string;
  received?: number;
  pending?: number[];
  read?: number;
  numbered?: boolean;
  w?: number;
}) {
  return (
    <g>
      {Array.from(text).map((char, i) => {
        const has = i < received,
          buffer = pending.includes(i),
          removed = i < read;
        return (
          <g key={i}>
            <rect
              x={x + i * w}
              y={y}
              width={w - 5}
              height={49}
              rx={8}
              fill={
                removed ? "#fffdf6" : buffer ? cream : has ? pale : "#fffdf6"
              }
              stroke={buffer ? gold : has ? teal : "#bdcabb"}
              strokeDasharray={removed || !(has || buffer) ? "4 4" : undefined}
            />
            <Text
              x={x + i * w + (w - 5) / 2}
              y={y + 32}
              size={23}
              color={
                removed ? "#9aa59a" : buffer ? gold : has ? ink : "#aab6a9"
              }
            >
              {!removed && (has || buffer) ? (char === " " ? "␣" : char) : "·"}
            </Text>
            {numbered && (
              <Text x={x + i * w + (w - 5) / 2} y={y + 70} size={15}>
                {1001 + i}
              </Text>
            )}
          </g>
        );
      })}
    </g>
  );
}
function ReliableAction({ index, p }: Progress) {
  const atEnd = p >= 0.86,
    arrival = p >= 0.86;
  const before = [0, 0, 4, 4, 4, 4, 7, 7, 12][index];
  let count = before;
  if (index === 0) count = Math.floor(phase(p, 0.05, 0.85) * 12);
  if (index === 1 && arrival) count = 4;
  if (index === 5 && arrival) count = 7;
  if (index === 7 && p >= 0.67) count = 12;
  const ack = index === 2 || index === 6 || (index === 7 && p > 0.67);
  const clock = index === 4;
  const loss = index === 3 && p > 0.49;
  const token = index < 3 ? "ABCD" : index < 7 ? "EFG" : "HIJKL";
  const label = ack
    ? index === 2
      ? "1005"
      : index === 6
        ? "1008"
        : "1013"
    : token;
  const moveP =
    index === 7
      ? p < 0.67
        ? phase(p, 0, 0.67)
        : phase(p, 0.67, 1)
      : phase(p, 0.1, 0.85);
  const x = lerp(
    ack ? 945 : 135,
    ack ? 135 : 945,
    loss ? Math.min(0.5, moveP) : moveP,
  );
  const retained =
    index === 1
      ? "ABCD"
      : index === 2
        ? atEnd
          ? "已清除"
          : "ABCD"
        : index === 3 || index === 4 || index === 5
          ? "EFG"
          : index === 6
            ? atEnd
              ? "已清除"
              : "EFG"
            : index === 7
              ? p >= 1
                ? "已清除"
                : "HIJKL"
              : "全部已确认";
  return (
    <Stage label="沿同一条字节流观察编号、确认与重传">
      <Text x={540} y={37}>
        {index === 0
          ? "每个字母各占一个序号"
          : clock
            ? "没有有效确认，原副本继续保留"
            : index === 8
              ? "把连续字节交给应用"
              : "等信件抵达，再更新本地记录"}
      </Text>
      <ArtSprite
        art={index === 8 ? "notebook" : "studentA"}
        x={28}
        y={133}
        w={147}
        h={141}
      />
      <Text x={104} y={302} size={19}>
        {index === 8 ? "接收应用" : "小安"}
      </Text>
      <Text x={620} y={153} size={20}>
        {index === 0 ? "先编号，再分成 4、3、5 字节三段" : "接收端连续字节区"}
      </Text>
      <ByteRow
        x={282}
        y={174}
        text="ABCDEFGHIJKL"
        received={count}
        read={index === 8 ? Math.floor(p * 12) : 0}
        numbered
        w={58}
      />
      {index === 0 ? (
        <g>
          {[4, 7, 12].map((end, i) => (
            <path
              key={end}
              d={`M ${282 + (i === 0 ? 0 : i === 1 ? 4 : 7) * 58} 264 v 12 H ${282 + end * 58 - 7} v -12`}
              fill="none"
              stroke={p > (i + 1) / 4 ? gold : "#d4d8ca"}
              strokeWidth={4}
            />
          ))}
        </g>
      ) : index === 4 ? (
        <g>
          <circle
            cx={540}
            cy={89}
            r={32}
            fill={cream}
            stroke={gold}
            strokeWidth={4}
          />
          <path
            d="M 540 89 V 62"
            transform={`rotate(${p * 360} 540 89)`}
            stroke={gold}
            strokeWidth={3}
          />
          <Text x={690} y={97} color={gold}>
            {p < 1 ? "等待 RTO" : "RTO 到期，开始重传"}
          </Text>
        </g>
      ) : index === 8 ? (
        <Parcel x={lerp(880, 220, p)} y={308} text="字节流" />
      ) : (
        <g>
          <Arrow x1={ack ? 945 : 135} x2={ack ? 135 : 945} y={96} />
          <Parcel
            x={x}
            y={96}
            text={loss ? "EFG ×" : ack ? "ACK " + label : label}
            kind={loss ? "loss" : ack ? "ack" : "data"}
          />
        </g>
      )}
      {index > 0 && index < 8 && (
        <Card
          x={273}
          y={291}
          w={420}
          text={"发送方未确认副本 · " + retained}
          fill={cream}
          color={gold}
        />
      )}
      <Card
        x={86}
        y={360}
        w={908}
        text={
          index === 0
            ? "ABCD 的 Seq=1001，EFG 的 Seq=1005，HIJKL 的 Seq=1008"
            : index === 8
              ? "读到 ABCDEFGHIJKL，发送分段边界由应用协议另外安排"
              : loss
                ? "接收端仍期待 1005，发送方保留 EFG"
                : ack
                  ? atEnd
                    ? "确认抵达发送方，已确认副本可以释放"
                    : "确认信还在路上，发送端继续保留副本"
                  : `接收端下一期待 ${1001 + count}`
        }
      />
    </Stage>
  );
}
function FlowAction({ index, p }: Progress) {
  let held = 0,
    read = 0,
    una = 0,
    next = 0,
    right = 0;
  const received = p >= 0.86;
  if (index === 0) right = received ? 6 : 0;
  if (index === 1) {
    right = 6;
    next = Math.min(6, 2 * Math.floor(phase(p, 0.05, 0.9) * 3));
  }
  if (index === 2) {
    right = 6;
    next = 6;
    held = p > 0.3 ? 2 : 0;
    una = received ? 2 : 0;
  }
  if (index === 3) {
    right = 6;
    next = 6;
    held = p < 0.28 ? 2 : p < 0.56 ? 4 : 6;
    una = received ? 6 : p > 0.4 ? 4 : 2;
  }
  if (index === 4) {
    una = 6;
    next = 6;
    right = 6;
    held = 6;
    read = Math.floor(phase(p, 0.08, 0.8) * 6);
  }
  if (index === 5) {
    una = 6;
    next = 6;
    right = received ? 12 : 6;
  }
  if (index === 6) {
    una = 6;
    right = 12;
    next = 6 + 2 * Math.floor(phase(p, 0, 0.36) * 3);
    held = 2 * Math.floor(phase(p, 0.3, 0.7) * 3);
    if (received) una = 12;
  }
  if (index === 7) {
    una = 12;
    next = 12;
    right = received ? 18 : 12;
    held = 6;
    read = Math.floor(phase(p, 0.05, 0.45) * 6);
  }
  const letters = index >= 6 ? "GHIJKL" : "ABCDEF";
  const ackValue =
    index === 0
      ? 1001
      : index === 2
        ? 1003
        : index === 3
          ? 1007
          : index >= 6
            ? 1013
            : 1007;
  const rwnd =
    index === 2
      ? 4
      : index === 3
        ? 0
        : index === 0 || index === 5 || index === 7
          ? 6
          : 0;
  const flight =
    index === 1 || index === 6
      ? "data"
      : index === 4 || (index === 7 && p < 0.46)
        ? "read"
        : "ack";
  const q = index === 7 ? phase(p, 0.46, 0.9) : phase(p, 0.08, 0.86);
  return (
    <Stage label="按字节对齐发送窗口与接收架">
      <Text x={540} y={36}>
        同一组字节，分别看发送方、接收 TCP 和应用
      </Text>
      <Text x={32} y={111} anchor="start" size={20}>
        发送端窗口
      </Text>
      {Array.from("ABCDEFGHIJKL").map((char, i) => {
        const available = i >= una && i < right,
          sent = i < next,
          confirmed = i < una;
        return (
          <g key={char}>
            <rect
              x={295 + i * 55}
              y={77}
              width={50}
              height={47}
              rx={8}
              fill={
                confirmed
                  ? "#e9ece0"
                  : available
                    ? sent
                      ? cream
                      : pale
                    : "#fafaf1"
              }
              stroke={available ? teal : "#bfcbb8"}
            />
            <Text
              x={320 + i * 55}
              y={108}
              size={21}
              color={confirmed ? "#89998c" : ink}
            >
              {char}
            </Text>
          </g>
        );
      })}
      <rect
        x={295 + Math.min(una, 12) * 55 - 3}
        y={72}
        width={Math.max(4, (Math.min(right, 12) - Math.min(una, 12)) * 55)}
        height={57}
        rx={8}
        fill="none"
        stroke={right === una ? red : teal}
        strokeWidth={4}
      />
      <path
        d={`M ${295 + Math.min(next, 12) * 55} 133 l -7 10 h 14 Z`}
        fill={gold}
      />
      <Text x={32} y={266} anchor="start" size={20}>
        接收端六格架
      </Text>
      <ByteRow
        x={295}
        y={233}
        text={letters}
        received={held}
        read={read}
        w={68}
      />
      <Text x={853} y={266} color={held - read === 6 ? red : teal}>
        空 {6 - held + read} 格
      </Text>
      {flight === "read" ? (
        <g>
          <ArtSprite art="notebook" x={863} y={290} w={84} h={64} />
          <Parcel x={lerp(635, 859, q)} y={318} text="应用取走" />
        </g>
      ) : (
        <g>
          <Arrow
            x1={flight === "data" ? 245 : 933}
            x2={flight === "data" ? 933 : 245}
            y={184}
          />
          <Parcel
            x={flight === "data" ? lerp(245, 933, q) : lerp(933, 245, q)}
            y={184}
            text={
              flight === "data"
                ? index === 1
                  ? "AB CD EF"
                  : "GH IJ KL"
                : "窗口 " + rwnd
            }
            kind={flight === "data" ? "data" : "ack"}
          />
        </g>
      )}
      <Card
        x={77}
        y={360}
        w={926}
        text={
          index === 1
            ? "框内包含已发未确认的字节；箭头标记下一发送位置"
            : index === 4
              ? "接收架已经腾空，也要等通知送到小安"
              : index === 6
                ? "第二批六字节收到，最后一封回信报告窗口 0"
                : right === 18
                  ? "这批十二字节已取走，后续字节可继续发送"
                  : `通知 ACK ${ackValue}、窗口 ${rwnd} B · ${received ? "发送方已收到" : "通知仍在途中或尚待发出"}`
        }
      />
    </Stage>
  );
}
function CompareAction({ index, p }: Progress) {
  const arrived = index === 2 ? p >= 0.6 : p > 0.7;
  let tcp = 0,
    udp = 0,
    pending: number[] = [];
  if (index >= 2) {
    tcp = index === 2 ? (arrived ? 2 : 0) : 2;
    udp = tcp;
  }
  if (index >= 4) {
    pending = [4, 5];
    udp = 6;
  }
  if ((index >= 5 && arrived) || index > 5) {
    tcp = 6;
    pending = [];
  }
  if (index >= 7 && arrived) {
    udp = 6;
  }
  if (index === 8) {
    tcp = 0;
    udp = 0;
    pending = [];
  }
  const udpFill =
    index === 8
      ? []
      : index >= 7 && arrived
        ? [0, 1, 2, 3, 4, 5]
        : index >= 4
          ? [0, 1, 4, 5]
          : udp > 0
            ? [0, 1]
            : [];
  const token =
    index < 3 ? "AB" : index === 3 || index === 5 || index === 7 ? "CD" : "EF";
  const loss = (index === 3 && p > 0.45) || (index === 8 && p > 0.45);
  const position = lerp(209, 905, loss ? Math.min(p, 0.5) : p);
  const handshakeIndex = Math.min(2, Math.floor(p * 3));
  return (
    <Stage label="用同一份资料比较 TCP 与 UDP">
      <Text x={540} y={36}>
        {index === 6
          ? "应用读取边界，看两条线路的结果"
          : index === 7
            ? "UDP 应用自己决定增加恢复机制"
            : index === 8
              ? "持续断路时，等待和重试有终点"
              : "两边发送相同的 AB、CD、EF"}
      </Text>
      {[0, 1].map((row) => (
        <g key={row}>
          <ArtSprite
            art={row === 0 ? "studentA" : "studentB"}
            x={28}
            y={69 + row * 135}
            w={100}
            h={91}
          />
          <Text x={170} y={113 + row * 135}>
            {row === 0 ? "TCP" : "UDP"}
          </Text>
          <Arrow
            x1={
              row === 0 &&
              ((index === 1 && handshakeIndex === 1) ||
                (index === 2 && p > 0.6))
                ? 560
                : 230
            }
            x2={
              row === 0 &&
              ((index === 1 && handshakeIndex === 1) ||
                (index === 2 && p > 0.6))
                ? 230
                : 560
            }
            y={108 + row * 135}
            color={row === 0 ? teal : gold}
          />
          {row === 0 ? (
            <ByteRow
              x={621}
              y={82}
              text="ABCDEF"
              received={tcp}
              pending={pending}
              w={59}
            />
          ) : (
            <g>
              {Array.from("ABCDEF").map((c, i) => (
                <g key={i}>
                  <rect
                    x={621 + i * 59}
                    y={217}
                    width={54}
                    height={49}
                    rx={8}
                    fill={udpFill.includes(i) ? pale : "#fffdf5"}
                    stroke={udpFill.includes(i) ? teal : "#bacbb8"}
                    strokeDasharray={udpFill.includes(i) ? undefined : "4 4"}
                  />
                  <Text x={648 + i * 59} y={249}>
                    {udpFill.includes(i) ? c : "·"}
                  </Text>
                </g>
              ))}
            </g>
          )}
          {index === 0 ? (
            <Parcel
              x={lerp(240, 530, p)}
              y={108 + row * 135}
              text={p < 0.33 ? "AB" : p < 0.66 ? "CD" : "EF"}
            />
          ) : index === 1 ? (
            row === 0 ? (
              <Parcel
                x={
                  handshakeIndex === 1
                    ? lerp(540, 230, (p * 3) % 1)
                    : lerp(230, 540, p >= 1 ? 1 : (p * 3) % 1)
                }
                y={108}
                text={["SYN", "SYN+ACK", "ACK"][handshakeIndex]}
                kind="ack"
              />
            ) : (
              <Card x={289} y={224} w={240} text="可直接发数据报" />
            )
          ) : index === 6 ? (
            <Parcel
              x={lerp(680, 970, p)}
              y={162 + row * 135}
              text={
                row === 0 ? (p < 0.5 ? "ABC" : "DEF") : p < 0.5 ? "AB" : "EF"
              }
            />
          ) : (index === 7 && row === 0) ||
            ((index === 5 || index === 8) && row === 1) ? null : index === 2 ? (
            <Parcel
              x={
                row === 0 && p > 0.6
                  ? lerp(560, 230, phase(p, 0.6, 1))
                  : lerp(230, 560, phase(p, 0, 0.6))
              }
              y={108 + row * 135}
              text={row === 0 && p > 0.6 ? "ACK 1003" : "AB"}
              kind={row === 0 && p > 0.6 ? "ack" : "data"}
            />
          ) : (
            <Parcel
              x={position}
              y={108 + row * 135}
              text={loss ? token + " ×" : token}
              kind={loss ? "loss" : "data"}
            />
          )}
        </g>
      ))}
      <Card
        x={82}
        y={360}
        w={916}
        text={
          index === 0
            ? "UDP 三份独立数据报；TCP 一条连续字节流"
            : index === 1
              ? "本例 TCP 先完成三次握手"
              : index === 2
                ? "TCP 收到 AB，回 ACK 1003"
                : index === 3
                  ? "两边的 CD 都丢失"
                  : index === 4
                    ? "TCP 暂存黄色 EF，累计确认仍为 1003"
                    : index === 5
                      ? "TCP 超时重传 CD，补齐后确认 1007"
                      : index === 6
                        ? "TCP 可按 3 + 3 字节读；UDP 本例交付 AB 与 EF"
                        : index === 7
                          ? "有编号的应用发起补发，UDP 承载新的 CD 数据报"
                          : p < 1
                            ? "这次网络持续不通，重试仍丢失"
                            : "TCP 最终向应用报告连接失败"
        }
      />
    </Stage>
  );
}
function CongestionAction({ index, p }: Progress) {
  const current = [1, 1, 2, 4, 8, 8, 7, 7, 11, 4, 5][index];
  let cwnd = current;
  if (index === 1 && p >= 1) cwnd = 2;
  if (index === 2 && p >= 1) cwnd = 4;
  if (index === 3) cwnd = 4 + Math.floor(p * 4);
  if (index === 8 && p >= 1) cwnd = 4;
  if (index === 9 && p >= 1) cwnd = 5;
  const threshold = index >= 5 ? 4 : 4;
  const repeated = index === 5 || index === 7;
  const repeatCount = index === 5 ? 3 : 4;
  const repeatIndex = Math.min(repeatCount - 1, Math.floor(p * repeatCount));
  const repeatP = phase(p * repeatCount - repeatIndex, 0.08, 0.85);
  const receivedRepeats = repeatIndex + (repeatP >= 1 ? 1 : 0);
  const duplicate =
    index === 5 ? receivedRepeats : index === 7 ? 3 + receivedRepeats : 0;
  if (index === 5 && duplicate === 3) cwnd = 7;
  if (index === 7) cwnd = 7 + receivedRepeats;
  const receiving = index === 1 || index === 2 || index === 9 || index === 8;
  const ackPhase = receiving && p > 0.5;
  const flight = repeated
    ? repeatP
    : ackPhase
      ? phase(p, 0.5, 1)
      : phase(p, 0, receiving ? 0.5 : 1);
  const lost = index === 4 && p > 0.46;
  const reverseFlight = ackPhase || repeated;
  const flightStart = reverseFlight ? 916 : index === 8 ? 540 : 165;
  const flightEnd = reverseFlight ? 165 : index === 6 ? 540 : 916;
  return (
    <Stage label="发送方按反馈改变拥塞窗口">
      <Text x={540} y={36}>
        {index === 0
          ? "两种限制都可能阻止继续发送"
          : index === 10
            ? "本例接收窗口 3，比拥塞窗口 5 更紧"
            : "本例经典 Reno · 一格代表一个满长段"}
      </Text>
      <ArtSprite art="laptop" x={22} y={83} w={134} h={126} />
      <ArtSprite art="networkRouter" x={467} y={119} w={125} h={105} />
      <ArtSprite art="server" x={916} y={77} w={127} h={137} />
      <Arrow x1={flightStart} x2={flightEnd} y={158} />
      <Parcel
        x={lerp(flightStart, flightEnd, lost ? Math.min(0.5, flight) : flight)}
        y={158}
        text={
          lost
            ? "首段 ×"
            : repeated
              ? "同号 ACK"
              : ackPhase
                ? "新 ACK"
                : index === 6 || index === 8
                  ? "重传段"
                  : "数据段"
        }
        kind={lost ? "loss" : ackPhase || repeated ? "ack" : "data"}
      />
      {index === 7 && (
        <g>
          <Parcel x={540} y={210} text="重传在途" />
        </g>
      )}
      <Text x={88} y={236} size={20}>
        发送方
      </Text>
      <Text x={529} y={245} size={19}>
        共享出口
      </Text>
      <Text x={982} y={236} size={20}>
        接收方
      </Text>
      <Text x={42} y={290} anchor="start" size={19}>
        cwnd
      </Text>
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i}>
          <rect
            x={157 + i * 59}
            y={263}
            width={50}
            height={44}
            rx={7}
            fill={i < cwnd ? (i >= 4 && index >= 6 ? cream : pale) : "#eeeee3"}
            stroke={i < cwnd ? teal : "#d0d8c9"}
          />
          {i < cwnd && (
            <Text x={182 + i * 59} y={293} size={20}>
              {i + 1}
            </Text>
          )}
        </g>
      ))}
      <Text x={946} y={292} size={23} color={teal}>
        {cwnd} 段
      </Text>
      {index === 10 && (
        <g>
          <rect x={157 + 3 * 59} y={252} width={5} height={67} fill={red} />
          <Text x={350} y={342} size={18} color={red}>
            rwnd 只允许 3 段在途
          </Text>
        </g>
      )}
      <Card
        x={80}
        y={360}
        w={920}
        text={
          index === 0
            ? "rwnd 由接收方通告；cwnd 由发送方根据网络反馈维护"
            : index === 3
              ? "到门限 4 后，每轮约增加 1 段"
              : index === 4
                ? "8 段在途，第一段在拥塞出口丢失"
                : index === 5
                  ? `ACK 26001 · 已收到 ${duplicate} 个重复 ACK`
                  : index === 6
                    ? "立即补发，仍在网络中；门限 4，临时窗口 7"
                    : index === 7
                      ? `第 ${duplicate} 个重复 ACK · 临时窗口 ${cwnd}，门限仍为 4`
                      : index === 8
                        ? p >= 1
                          ? "整批确认到达，退出快恢复，cwnd 回到 4"
                          : p <= 0.5
                            ? "重传继续穿过网络，抵达后才能补齐缺口"
                            : "缺口补齐，新的累计确认正在返回"
                        : index === 10
                          ? "允许在途量取 min(cwnd, rwnd)，还要扣除已有在途字节"
                          : `新确认抵达后才增额 · 门限 ${threshold}`
        }
      />
    </Stage>
  );
}

function HttpAction({ index, p }: Progress) {
  const labels = [
    "DNS 查询与回答",
    "三次握手建立 TCP 连接",
    "GET /index.html?from=class",
    "200 OK + HTML",
    "GET /style.css → CSS 返回",
    "GET /app.js → 下载后执行",
    "GET /ship.png → 图片响应",
    "图片数据收齐，再解码",
    "把船图绘制到预留区域",
  ];
  const html = index > 3 || (index === 3 && p >= 0.86);
  const styled = index > 4 || (index === 4 && p >= 0.94);
  const ready = index > 5 || (index === 5 && p >= 0.96);
  const showImage = index === 8;
  const twoWay = [0, 4, 5, 6].includes(index);
  const hops = index === 1 ? 3 : twoWay ? 2 : 1;
  const hop = Math.min(hops - 1, Math.floor(p * hops));
  const leg = phase(p * hops - hop, 0.08, 0.86);
  const backward =
    index === 3 || (twoWay && hop === 1) || (index === 1 && hop === 1);
  const x = lerp(backward ? 865 : 555, backward ? 555 : 865, leg);
  const tags =
    index === 1
      ? ["SYN", "SYN+ACK", "ACK"]
      : index === 0
        ? ["查主机名", "IP 地址"]
        : index === 2
          ? ["GET"]
          : index === 3
            ? ["HTML"]
            : index === 4
              ? ["GET CSS", "CSS"]
              : index === 5
                ? ["GET JS", "脚本"]
                : ["GET 图片", "图片字节"];
  return (
    <Stage label="浏览器里的网页由多次请求逐步组成">
      <Text x={540} y={36}>
        {labels[index]}
      </Text>
      <rect
        x={40}
        y={66}
        width={484}
        height={257}
        rx={16}
        fill="#fffdf8"
        stroke="#9eb5a6"
        strokeWidth={3}
      />
      <path d="M 41 102 H 523" stroke="#bac6b6" />
      <Text x={282} y={91} size={17}>
        www.example.com
      </Text>
      {html ? (
        <g>
          <Text
            x={282}
            y={142}
            size={styled ? 29 : 23}
            color={styled ? teal : ink}
          >
            海底光缆课堂
          </Text>
          <rect
            x={125}
            y={161}
            width={314}
            height={104}
            rx={10}
            fill={showImage ? "#e7f1e8" : "#f1f1e8"}
            stroke="#bcc9b7"
            strokeDasharray={showImage ? undefined : "7 6"}
          />
          {showImage ? (
            <g opacity={phase(p, 0.1, 0.9)}>
              <ArtSprite art="ship" x={175} y={159} w={211} h={105} />
            </g>
          ) : index === 7 ? (
            <g>
              {Array.from({ length: 20 }, (_, i) => (
                <rect
                  key={i}
                  x={138 + (i % 10) * 28}
                  y={174 + Math.floor(i / 10) * 35}
                  width={24}
                  height={28}
                  rx={4}
                  fill={i < p * 20 ? teal : "#e0e4d6"}
                />
              ))}
              <Text x={282} y={255} size={17}>
                {p < 0.7 ? "接收图片字节" : "字节收齐，正在解码"}
              </Text>
            </g>
          ) : (
            <Text x={282} y={218} size={19}>
              船图待加载
            </Text>
          )}
          <rect
            x={201}
            y={279}
            width={162}
            height={30}
            rx={8}
            fill={ready ? teal : "#e8ecdf"}
          />
          <Text x={282} y={300} size={17} color={ready ? "white" : ink}>
            {ready ? "按钮已可响应" : "按钮等待脚本"}
          </Text>
        </g>
      ) : (
        <g>
          <Text x={282} y={201} size={22}>
            等待 HTML 文档
          </Text>
          <rect
            x={112}
            y={233}
            width={340 * p}
            height={12}
            rx={6}
            fill="#dbe9df"
          />
        </g>
      )}
      <ArtSprite
        art={index === 0 ? "server" : "server"}
        x={877}
        y={102}
        w={151}
        h={151}
      />
      <Text x={950} y={292} size={22}>
        {index === 0 ? "DNS 解析器" : "网站服务器"}
      </Text>
      {index < 7 ? (
        <g>
          <Arrow x1={backward ? 862 : 550} x2={backward ? 550 : 862} y={188} />
          <Parcel
            x={x}
            y={188}
            text={tags[hop]}
            kind={backward ? "ack" : "data"}
          />
        </g>
      ) : index === 7 ? (
        <g>
          {Array.from({ length: 6 }, (_, i) => (
            <rect
              key={i}
              x={lerp(832, 542, phase(p, i * 0.08, 0.52 + i * 0.08))}
              y={143 + i * 17}
              width={27}
              height={11}
              rx={3}
              fill={teal}
            />
          ))}
        </g>
      ) : (
        <g>
          <ArtSprite
            art="ship"
            x={lerp(763, 490, p)}
            y={157}
            w={130 * (1 - p)}
            h={94 * (1 - p)}
          />
          <Text x={724} y={276} color={teal}>
            {p < 1 ? "解码后的图像进入页面" : "页面显示完成"}
          </Text>
        </g>
      )}
      <Card
        x={69}
        y={360}
        w={942}
        text={
          index === 0
            ? "DNS 查询主机名，HTTP 请求保留具体路径"
            : index === 1
              ? "本例明文 HTTP/1.1，TLS 与 HTTP/2、HTTP/3 在此不展开"
              : index === 2
                ? "请求实际抵达后，服务器才处理资源"
                : index === 3
                  ? "HTML 告诉浏览器还要找 CSS、脚本与图片"
                  : index === 4
                    ? "结构 + 样式 → 排版 → 首次绘制文字"
                    : index === 5
                      ? "下载脚本与执行脚本有先后顺序"
                      : index === 6
                        ? "图片有独立请求，已有标题继续显示"
                        : index === 7
                          ? "收到字节后还要解码，才能成为可绘制图像"
                          : "HTML、CSS、脚本和图片一起组成这次网页"
        }
      />
    </Stage>
  );
}
function PacketLayers({
  tcp = 1,
  ip = 1,
  ether = 1,
  mac = "R1",
  ttl = 64,
  offset = 0,
}: {
  tcp?: number;
  ip?: number;
  ether?: number;
  mac?: string;
  ttl?: number;
  offset?: number;
}) {
  return (
    <g transform={`translate(${offset} 0)`}>
      <g
        opacity={ether}
        transform={`translate(${(1 - ether) * 90} ${(1 - ether) * -45})`}
      >
        <rect
          x={291}
          y={77}
          width={730}
          height={225}
          rx={16}
          fill="#f5e1bd"
          stroke="#bd9050"
          strokeWidth={3}
        />
        <Text x={315} y={111} anchor="start" size={22} color={gold}>
          本跳帧 · 目的 MAC 为 {mac}
        </Text>
        <Text x={982} y={281} anchor="end" size={16} color={gold}>
          FCS
        </Text>
      </g>
      <g
        opacity={ip}
        transform={`translate(${(1 - ip) * 70} ${(1 - ip) * -25})`}
      >
        <rect
          x={316}
          y={125}
          width={681}
          height={142}
          rx={12}
          fill={pale}
          stroke="#84b19e"
          strokeWidth={2}
        />
        <Text x={336} y={158} anchor="start" size={21}>
          IP · 去 192.168.20.80　TTL {ttl}
        </Text>
      </g>
      <g opacity={tcp} transform={`translate(${(1 - tcp) * 50} 0)`}>
        <rect
          x={343}
          y={177}
          width={625}
          height={66}
          rx={10}
          fill="#dcebf0"
          stroke="#8caeb2"
          strokeWidth={2}
        />
        <Text x={359} y={216} anchor="start" size={18}>
          TCP · 5000
        </Text>
      </g>
      <rect
        x={523}
        y={188}
        width={421}
        height={44}
        rx={8}
        fill="#fffdf8"
        stroke="#c3c9b6"
      />
      <Text x={732} y={217} size={27}>
        HELLO CAMPUS
      </Text>
    </g>
  );
}
function JourneyAction({
  part,
  index,
  p,
}: {
  part: string;
  index: number;
  p: number;
}) {
  if (part === "send" && index === 0)
    return (
      <Stage label="应用文字逐个变成字节">
        <ArtSprite art="studentA" x={32} y={115} w={146} h={133} />
        <Text x={610} y={105}>
          一句话变成 12 个字节
        </Text>
        <ByteRow
          x={260}
          y={160}
          text="HELLO CAMPUS"
          received={Math.floor(phase(p, 0.05, 0.9) * 12)}
          w={61}
        />
        <Parcel
          x={lerp(160, 939, p)}
          y={273}
          text={p < 0.42 ? "HELLO" : p < 0.5 ? "空格" : "CAMPUS"}
        />
        <Card
          x={90}
          y={360}
          w={900}
          text="每个英文字母和这里的空格各占一字节"
        />
      </Stage>
    );
  if (part === "send" && index === 3)
    return (
      <RouteScene
        route={{
          actors: [
            ["laptop", "192.168.10.10"],
            ["networkRouter", "默认网关 R1"],
            ["server", "192.168.20.80"],
          ],
          flights: [
            send(0, 1, "本跳去向", "跨网段，先选择默认网关", "下一跳是 R1"),
          ],
          after: "外层本跳目的地 R1；内层最终 IP 192.168.20.80",
        }}
        p={p}
      />
    );
  if (part === "send" && index === 6)
    return (
      <RouteScene
        route={{
          actors: [
            ["laptop", "小安的电脑"],
            ["switch", "交换机 S1"],
            ["networkRouter", "路由器 R1"],
          ],
          flights: [
            send(
              0,
              1,
              "本跳帧",
              "比特组成的帧先沿第一段网线到 S1",
              "准备继续转发",
            ),
          ],
          after: "帧的目的 MAC 是 R1，这一段先经过 S1",
        }}
        p={p}
      />
    );
  if (part === "receive" && index >= 5) {
    const first = index === 5;
    const read = first ? Math.floor(p * 5) : 5 + Math.floor(p * 7);
    return (
      <Stage label="应用按自己的读取大小取走字节">
        <ArtSprite art="studentB" x={31} y={119} w={143} h={137} />
        <Text x={608} y={92}>
          TCP 接收缓冲区
        </Text>
        <ByteRow
          x={256}
          y={126}
          text="HELLO CAMPUS"
          received={12}
          read={read}
          w={61}
        />
        <Parcel
          x={lerp(first ? 450 : 874, 165, p)}
          y={254}
          text={first ? "HELLO" : "␣CAMPUS"}
        />
        <Text x={607} y={287} color={teal}>
          {first ? "第一次读 5 字节" : "第二次读 7 字节，空格也算一格"}
        </Text>
        <Card
          x={90}
          y={360}
          w={900}
          text={
            first
              ? p >= 1
                ? "应用手里有 HELLO，缓冲区剩七字节"
                : "先把前五格移交应用"
              : p >= 1
                ? "屏幕显示 HELLO CAMPUS"
                : "把第二次内容接到 HELLO 后面"
          }
        />
      </Stage>
    );
  }
  if (part === "forward" && (index === 0 || index === 6)) {
    const first = index === 0;
    return (
      <RouteScene
        route={{
          actors: first
            ? [
                ["laptop", "小安"],
                ["switch", "交换机 S1"],
                ["networkRouter", "路由器 R1"],
              ]
            : [
                ["networkRouter", "路由器 R2"],
                ["switch", "交换机 S2"],
                ["server", "目的服务器"],
              ],
          flights: [
            send(0, 1, "以太网帧", "帧到达交换机，查目的 MAC"),
            send(1, 2, "原帧转发", "经选定端口送出，端点地址保持"),
          ],
          after: first ? "本跳收件人一直是 R1" : "本跳收件人一直是服务器",
        }}
        p={p}
      />
    );
  }
  const q = phase(p, 0.12, 0.87);
  let tcp = 1,
    ip = 1,
    ether = 1,
    mac = "R1",
    ttl = 64,
    note = "逐层看清谁负责哪一个目的地";
  let art: ArtId =
    part === "send"
      ? "studentA"
      : part === "receive"
        ? "server"
        : "networkRouter";
  if (part === "send") {
    tcp = index === 1 ? q : 1;
    ip = index === 1 ? 0 : index === 2 ? q : 1;
    ether = index < 4 ? 0 : index === 4 ? q : 1;
    note =
      index === 1
        ? "源端口 49152 → 目的端口 5000，首字节 Seq 1001"
        : index === 2
          ? "整个 TCP 段装进 IP 数据报"
          : index === 4
            ? "IP 数据报 52 B；本例以太网帧含 FCS 共 70 B"
            : "首部、数据与 FCS 都要变成链路上的信号";
  } else if (part === "forward") {
    if (index === 1) ether = 1 - q;
    if (index === 2) {
      ether = 0;
      ttl = p > 0.65 ? 63 : 64;
    }
    if (index === 3) {
      mac = "R2";
      ttl = 63;
      ether = q;
    }
    if (index === 4) {
      mac = "R2";
      ttl = p > 0.65 ? 62 : 63;
      ether = 1 - q;
    }
    if (index === 5) {
      mac = "服务器";
      ttl = 62;
      ether = q;
    }
    if (index === 7) {
      const hop = Math.min(2, Math.floor(p * 3));
      mac = ["R1", "R2", "服务器"][hop];
      ttl = 64 - hop;
      ether = phase((p * 3) % 1, 0, 0.45);
      if (p >= 1) ether = 1;
    }
    note =
      index === 1
        ? "只拆掉本跳帧，IP 数据报继续交给路由处理"
        : index === 2
          ? "查目的 IP，TTL 64 → 63，同时更新首部校验和"
          : index === 3
            ? "新源 MAC 为 R1 出口，新目的 MAC 为 R2 入口"
            : index === 4
              ? "R2 查直连目的网段，TTL 63 → 62"
              : index === 5
                ? "新帧送向服务器，重新计算 FCS"
                : "MAC 随跳更换，IP 在本例保持目的服务器";
  } else {
    ttl = 62;
    mac = "服务器";
    if (index === 0) {
      ether = q;
      ip = q;
      tcp = q;
    }
    if (index === 2) ether = 1 - q;
    if (index === 3) {
      ether = 0;
      ip = 1 - q;
    }
    if (index === 4) {
      ether = 0;
      ip = 0;
      tcp = 1 - q;
    }
    note =
      index === 0
        ? "网卡先恢复比特和完整帧"
        : index === 1
          ? p > 0.5
            ? "目的 MAC 匹配，FCS 检查通过"
            : "先核对目的 MAC，再计算 FCS"
          : index === 2
            ? "EtherType 0x0800 把内部内容交给 IPv4"
            : index === 3
              ? "目的 IP 属于本机，Protocol=6 交给 TCP"
              : "匹配已建立连接后，十二字节按序进入缓冲区";
  }
  return (
    <Stage label={note}>
      <Text x={540} y={37}>
        {part === "send"
          ? "逐层加上所需信息"
          : part === "forward"
            ? "换本跳帧，继续运送里面的 IP 包"
            : "逐层交付，最后才轮到应用读取"}
      </Text>
      <ArtSprite art={art} x={30} y={123} w={159} h={148} />
      <PacketLayers tcp={tcp} ip={ip} ether={ether} mac={mac} ttl={ttl} />
      {(part === "send" && index === 5) ||
      (part === "receive" && index === 0) ? (
        <g>
          {Array.from({ length: 14 }, (_, i) => (
            <rect
              key={i}
              x={lerp(
                part === "send" ? 350 : 190,
                part === "send" ? 990 : 950,
                phase(p, i * 0.03, 0.5 + i * 0.03),
              )}
              y={324}
              width={15}
              height={17}
              rx={3}
              fill={i % 2 ? teal : gold}
            />
          ))}
        </g>
      ) : part === "receive" && index === 1 ? (
        <g>
          <rect
            x={lerp(300, 970, p)}
            y={74}
            width={21}
            height={232}
            fill="#77b99a"
            opacity={0.4}
          />
        </g>
      ) : part === "forward" && index === 2 ? (
        <Parcel x={lerp(960, 185, p)} y={322} text="查路由" />
      ) : null}
      <Card x={50} y={360} w={980} text={note} />
    </Stage>
  );
}

export function UpperActionScene({ lessonKey, index, p }: ActionSceneProps) {
  const progress = limit(p);
  if (routes[lessonKey]?.[index]) {
    const route = {
      ...routes[lessonKey][index],
      dataClose: lessonKey === "ftp/transfer" && [3, 5].includes(index),
      controlClose: lessonKey === "ftp/transfer" && index === 8,
      dimActor: lessonKey === "email/journey" && index === 4 ? 1 : undefined,
    };
    return <RouteScene route={route} p={progress} />;
  }
  const props = { index, p: progress };
  if (lessonKey === "tcp/reliable") return <ReliableAction {...props} />;
  if (lessonKey === "tcp/flow") {
    if (index === 8)
      return (
        <RouteScene
          route={{
            actors: [
              ["laptop", "发送方"],
              ["server", "接收方"],
            ],
            flights: [
              {
                ...send(1, 0, "窗口更新", "另一次实验 · 更新通知丢失"),
                drop: true,
              },
              {
                ...send(0, 1, "旧字节探测", "探测计时到点后，发送一个旧字节"),
                wait: 5,
              },
              send(1, 0, "窗口 6", "接收方回复最新空位", "恢复发送"),
            ],
            after: "零窗口等待可以通过受控探测获知新额度",
          }}
          p={progress}
        />
      );
    return <FlowAction {...props} />;
  }
  if (lessonKey === "tcp/congestion") {
    if (index === 11)
      return (
        <RouteScene
          route={{
            actors: [
              ["laptop", "cwnd 8，实际在途 1"],
              ["server", "接收方"],
            ],
            clock: 5,
            flights: [
              send(
                0,
                0,
                "RTO 到期",
                "按实际在途量设置门限 2，cwnd 降到 1",
                "从一段重新试探",
              ),
              send(0, 1, "重传", "使用原序号补发唯一未确认段"),
            ],
            after: "超时重传的收缩幅度和快恢复不同",
          }}
          p={progress}
        />
      );
    return <CongestionAction {...props} />;
  }
  if (lessonKey === "comparison/udp-tcp") return <CompareAction {...props} />;
  if (lessonKey === "http/page") return <HttpAction {...props} />;
  if (lessonKey.startsWith("journey/"))
    return <JourneyAction part={lessonKey.split("/")[1]} {...props} />;
  return null;
}
