import { ArtSprite } from "./StoryArt";
import {
  Actor,
  Box,
  Chip,
  Clock,
  C,
  done,
  F,
  Flights,
  Footer,
  Meter,
  mix,
  part,
  Scan,
  Stage,
  T,
  Wire,
} from "./UpperUnifiedShared";
import type { Flight, UProps, XY } from "./UpperUnifiedShared";

function Config({
  x,
  y,
  active,
  candidate = "",
  vlan = 10,
  expired = false,
}: {
  x: number;
  y: number;
  active: boolean;
  candidate?: string;
  vlan?: number;
  expired?: boolean;
}) {
  return (
    <Box
      x={x}
      y={y}
      w={264}
      h={142}
      title={
        active
          ? "已启用的网络配置"
          : expired
            ? "租约到期，旧地址停用"
            : "尚未启用地址"
      }
      color={active ? C.green : C.line}
    >
      <T x={x + 132} y={y + 56} size={18} color={active ? C.green : C.muted}>
        {active
          ? `192.168.${vlan}.100`
          : candidate
            ? `候选 ${candidate}`
            : "IP：尚未获得"}
      </T>
      <T x={x + 132} y={y + 84} size={16}>
        {active
          ? "掩码 255.255.255.0"
          : expired
            ? "重新申请，等待新提议"
            : "Offer 不能当作正式配置"}
      </T>
      <T x={x + 132} y={y + 108} size={15}>
        {active ? `网关 192.168.${vlan}.1` : "收到 ACK 并检查后启用"}
      </T>
      {active && (
        <T x={x + 132} y={y + 130} size={14} color={C.muted}>
          DNS 配置也一并取得
        </T>
      )}
    </Box>
  );
}
const leasePath: XY[] = [
    [300, 236],
    [535, 236],
    [800, 177],
  ],
  leaseAlt: XY[] = [
    [535, 236],
    [800, 400],
  ];
const rev = (p: XY[]) => [...p].reverse();
export function leaseFrame(index: number, p: number) {
  const initial = done(index, p, 3, 0.95);
  const expired = index === 8 && p >= 0.48;
  let elapsed = 0;
  if (index === 4) elapsed = 60 * part(p, 0.03, 0.36);
  if (index === 5) elapsed = p >= 0.88 ? 0 : 60;
  if (index === 6) elapsed = 60 * part(p, 0.03, 0.36) + 20 * part(p, 0.4, 0.88);
  if (index === 7) elapsed = 80 + 25 * part(p, 0.03, 0.36);
  if (index === 8) elapsed = 105 + 15 * part(p, 0.03, 0.48);
  return {
    active: initial && !expired,
    elapsed,
    remaining: Math.max(0, 120 - elapsed),
    offline: index >= 6,
  };
}
function Lease(props: UProps) {
  const { index, p, lessonKey } = props,
    s = leaseFrame(index, p);
  const bcast = (label: string, a = 0.08, b = 0.88): Flight[] => {
    const fork = a + (b - a) * 0.36;
    return [
      F(
        [
          [300, 236],
          [535, 236],
        ],
        label,
        a,
        fork,
      ),
      F(
        [
          [535, 236],
          [800, 177],
        ],
        label,
        fork + 0.02,
        b,
      ),
      F(leaseAlt, label, fork + 0.02, b),
    ];
  };
  let fs: Flight[] = [];
  if (index === 0) fs = bcast("Discover · 本地广播");
  if (index === 1)
    fs = [F(rev(leasePath), "Offer · .100", 0.08, 0.88, C.green)];
  if (index === 2) fs = bcast("Request · 选择服务器 A");
  if (index === 3)
    fs = [F(rev(leasePath), "ACK · 租期 120 秒", 0.08, 0.72, C.green)];
  if (index === 4) fs = [F(leasePath, "单播 Request · 续租", 0.4, 0.9)];
  if (index === 5) fs = [F(rev(leasePath), "续租 ACK", 0.08, 0.88, C.green)];
  if (index === 6)
    fs = [F(leasePath, "单播 Request · 无应答", 0.4, 0.84, C.red)];
  if (index === 7) fs = bcast("广播 Request · 再绑定", 0.42, 0.92);
  if (index === 8) fs = bcast("重新 Discover", 0.58, 0.95);
  return (
    <Stage sceneKey={lessonKey} label="DHCP 地址领取与租约">
      <g data-unified-scene={lessonKey}>
        <Box
          x={30}
          y={60}
          w={310}
          h={520}
          title="同一台电脑：从无地址到租约到期"
        />
        <Box x={745} y={60} w={320} h={265} title="地址管理员 A · 本例选中它" />
        <Box x={745} y={348} w={320} h={230} title="同一局域网中的其他管理员" />
        <Wire points={leasePath} />
        <Wire points={leaseAlt} />
        <Actor
          id="client"
          x={185}
          y={173}
          art="laptop"
          label="新接入的电脑"
          status={s.active ? "使用 .100" : "还没有可用 IPv4 地址"}
        />
        <Actor
          id="lan"
          x={535}
          y={236}
          art="switch"
          label="同一个 LAN"
          status="广播只在本地范围传播"
        />
        <Actor
          id="serverA"
          x={905}
          y={154}
          art="server"
          label="DHCP 服务器 A"
          status={s.offline ? "本分支：无法联系" : "地址池 192.168.10.0/24"}
        />
        <Actor
          id="serverB"
          x={905}
          y={426}
          art="server"
          label="其他 DHCP 服务器"
          status="本例未返回可用租约"
        />
        <Config
          x={53}
          y={325}
          active={s.active}
          expired={index === 8 && p >= 0.48}
          candidate={
            done(index, p, 1, 0.88) && !(index === 8 && p >= 0.48)
              ? "192.168.10.100"
              : ""
          }
        />
        <Meter
          x={65}
          y={497}
          w={240}
          value={s.active ? s.remaining : 0}
          max={120}
          label={
            s.active
              ? `租约剩余 ${Math.ceil(s.remaining)} / 120 秒`
              : "等待有效确认"
          }
          color={s.remaining < 20 ? C.red : C.green}
        />
        <T x={905} y={292} size={16}>
          {done(index, p, 2, 0.88)
            ? "服务器登记租约不等于电脑已启用"
            : "可提供候选号码 .100"}
        </T>
        {index === 3 && p >= 0.72 && p < 0.95 && (
          <Scan x={62} y={366} w={242} h={42} p={part(p, 0.72, 0.95)} />
        )}
        {index >= 4 && (
          <Clock
            x={535}
            y={465}
            p={s.elapsed / 120}
            label={
              index === 5 && p >= 0.88
                ? "收到续租 ACK，重新计时"
                : `本轮已用 ${Math.floor(s.elapsed)} 秒`
            }
          />
        )}
        {s.offline && (
          <path d="M965 102l30 30m0-30l-30 30" stroke={C.red} strokeWidth={5} />
        )}
        <Flights items={fs} p={p} />
        <Footer>
          {index === 3
            ? "ACK 抵达后还有地址检查；完成后电脑才启用配置"
            : index === 5
              ? "发送续租请求不会延长租约；收到有效 ACK 才重新计时"
              : index === 8
                ? "租期用尽必须停用旧地址；重新申请不能沿用过期配置"
                : "Discover → Offer → Request → ACK：提议、选择与正式启用分开看"}
        </Footer>
      </g>
    </Stage>
  );
}

const relayA: XY[] = [
    [275, 185],
    [450, 185],
    [530, 245],
  ],
  relayB: XY[] = [
    [275, 455],
    [450, 455],
    [530, 355],
  ],
  relayServer: XY[] = [
    [610, 300],
    [795, 300],
  ];
const aUp: XY[] = [...relayA, [610, 300], [795, 300]],
  bUp: XY[] = [...relayB, [610, 300], [795, 300]];
function Relay(props: UProps) {
  const { index, p, lessonKey } = props;
  let fs: Flight[] = [];
  if (index === 0)
    fs = [F(relayA, "Discover · 本班广播", 0.08, 0.75, C.gold, true)];
  if (index === 1)
    fs = [
      F(
        [
          [555, 510],
          [495, 243],
        ],
        "helper → .30.2",
        0.08,
        0.5,
        C.blue,
      ),
      F(
        [
          [555, 510],
          [605, 354],
        ],
        "helper → .30.2",
        0.53,
        0.92,
        C.blue,
      ),
    ];
  if (index === 2)
    fs = [
      F(relayA, "Discover", 0.04, 0.36),
      F(relayServer, "giaddr = 192.168.10.1", 0.43, 0.9),
    ];
  if (index === 3)
    fs = [
      F(rev(relayServer), "Offer · .10.100", 0.04, 0.42, C.green),
      F(rev(relayA), "交付 VLAN 10", 0.49, 0.92, C.green),
    ];
  if (index === 4)
    fs = [
      F(relayA, "Request", 0.04, 0.36),
      F(relayServer, "Request · giaddr 10.1", 0.43, 0.92),
    ];
  if (index === 5)
    fs = [
      F(rev(relayServer), "ACK · 一班租约", 0.04, 0.4, C.green),
      F(rev(relayA), "ACK 到原申请人", 0.47, 0.85, C.green),
    ];
  if (index === 6)
    fs = [
      F(relayB, "二班 Discover", 0.02, 0.2),
      F(relayServer, "giaddr = 192.168.20.1", 0.25, 0.45),
      F(rev(relayServer), "Offer · .20.100", 0.5, 0.7, C.green),
      F(rev(relayB), "交付 VLAN 20", 0.74, 0.95, C.green),
    ];
  if (index === 7)
    fs = [
      F(bUp, "二班 Request · 经中继", 0.03, 0.4),
      F(rev(bUp), "ACK · 二班租约", 0.48, 0.88, C.green),
    ];
  const aActive = done(index, p, 5, 0.95),
    bActive = done(index, p, 7, 0.97),
    helper = done(index, p, 1, 0.92);
  return (
    <Stage sceneKey={lessonKey} label="两个 VLAN 共用一台 DHCP 服务器">
      <g data-unified-scene={lessonKey}>
        <Box
          x={25}
          y={45}
          w={295}
          h={257}
          title="VLAN 10 · 一班"
          fill="#edf4e9"
        />
        <Box
          x={25}
          y={326}
          w={295}
          h={265}
          title="VLAN 20 · 二班"
          fill="#edf3f6"
        />
        <Box
          x={405}
          y={100}
          w={270}
          h={465}
          title="三层交换机 MLS1 · DHCP 中继"
        />
        <Box
          x={755}
          y={95}
          w={320}
          h={470}
          title="VLAN 30 · 同一台地址服务器"
        />
        <Wire points={relayA} />
        <Wire points={relayB} />
        <Wire points={relayServer} />
        <Wire
          points={[
            [655, 70],
            [700, 70],
            [700, 198],
            [530, 245],
          ]}
          dash
          width={1}
          color="#9bb7a6"
        />
        <Wire
          points={[
            [655, 548],
            [700, 548],
            [700, 393],
            [530, 355],
          ]}
          dash
          width={1}
          color="#a0b7c2"
        />
        <Actor
          id="vlan10"
          x={170}
          y={130}
          art="laptop"
          label="一班电脑"
          status={
            aActive
              ? "IP 192.168.10.100"
              : done(index, p, 3, 0.92)
                ? "候选 192.168.10.100"
                : "尚无地址"
          }
          w={85}
        />
        <Actor
          id="vlan20"
          x={170}
          y={411}
          art="laptop"
          label="二班电脑"
          status={
            bActive
              ? "IP 192.168.20.100"
              : done(index, p, 6, 0.95)
                ? "候选 192.168.20.100"
                : "尚无地址"
          }
          w={85}
        />
        <Actor
          id="relay"
          x={540}
          y={280}
          art="switch"
          label="L3 · 两个 SVI"
          status={helper ? "helper → 192.168.30.2" : "普通路由不转发这种广播"}
          w={100}
        />
        <Chip x={540} y={70} text="SVI 10 · 192.168.10.1" color={C.green} />
        <Chip x={540} y={548} text="SVI 20 · 192.168.20.1" color={C.blue} />
        <Actor
          id="server"
          x={915}
          y={230}
          art="server"
          label="DHCP 服务器"
          status="192.168.30.2"
        />
        <Box x={780} y={378} w={270} h={145} title="按 giaddr 选择来源子网">
          <Chip
            x={915}
            y={432}
            text="池一：192.168.10.0/24"
            color={
              done(index, p, 2, 0.9) &&
              !(index > 6 || (index === 6 && p >= 0.45))
                ? C.green
                : C.muted
            }
          />
          <Chip
            x={915}
            y={481}
            text="池二：192.168.20.0/24"
            color={done(index, p, 6, 0.45) ? C.blue : C.muted}
          />
        </Box>
        <T x={170} y={267} size={16} color={aActive ? C.green : C.muted}>
          {aActive ? "网关 192.168.10.1 · 已启用" : "等待确认与地址检查"}
        </T>
        <T x={170} y={548} size={16} color={bActive ? C.green : C.muted}>
          {bActive ? "网关 192.168.20.1 · 已启用" : "等待确认与地址检查"}
        </T>
        {((index === 5 && p >= 0.85 && p < 0.95) ||
          (index === 7 && p >= 0.88 && p < 0.97)) && (
          <Scan
            x={65}
            y={index === 5 ? 240 : 520}
            w={210}
            h={35}
            p={index === 5 ? part(p, 0.85, 0.95) : part(p, 0.88, 0.97)}
          />
        )}
        {index === 1 && helper && (
          <Chip x={540} y={505} text="两个入口均已配置" color={C.green} />
        )}
        <Flights items={fs} p={p} />
        <Footer>
          本地广播到对应 SVI；中继携带 giaddr 单播到同一服务器，再把回复交回原
          VLAN
        </Footer>
      </g>
    </Stage>
  );
}

const httpDns: XY[] = [
    [330, 158],
    [510, 125],
    [660, 125],
  ],
  httpNet: XY[] = [
    [440, 303],
    [590, 303],
    [810, 303],
  ],
  httpBack: XY[] = [...httpNet].reverse();
export function httpFrame(index: number, p: number) {
  return {
    ip: done(index, p, 0, 0.92),
    connected: done(index, p, 1, 0.94),
    html: done(index, p, 3, 0.83),
    css: done(index, p, 4, 0.93),
    js: done(index, p, 5, 0.94),
    bytes: index < 7 ? 0 : index === 7 ? (p < 0.36 ? 0 : p < 0.7 ? 0.5 : 1) : 1,
    decoded: done(index, p, 7, 0.94),
    paint: index === 8 ? part(p, 0.1, 0.93) : 0,
  };
}
function Http(props: UProps) {
  const { index, p, lessonKey } = props,
    s = httpFrame(index, p);
  const fs: Flight[][] = [
    [
      F(httpDns, "www.example.com", 0.04, 0.42, C.blue),
      F(rev(httpDns), "192.0.2.80", 0.49, 0.92, C.green),
    ],
    [
      F(httpNet, "SYN", 0.03, 0.3),
      F(httpBack, "SYN+ACK", 0.35, 0.62, C.green),
      F(httpNet, "ACK", 0.67, 0.94),
    ],
    [F(httpNet, "GET /index.html?from=class", 0.08, 0.88)],
    [F(httpBack, "200 OK · HTML", 0.08, 0.83, C.green)],
    [
      F(httpNet, "GET /style.css", 0.04, 0.4),
      F(httpBack, "200 OK · CSS", 0.47, 0.83, C.green),
    ],
    [
      F(httpNet, "GET /app.js", 0.04, 0.4),
      F(httpBack, "200 OK · JavaScript", 0.47, 0.79, C.green),
    ],
    [F(httpNet, "GET /ship.png", 0.08, 0.88)],
    [
      F(httpBack, "图片正文 · 第 1 批", 0.04, 0.36, C.green),
      F(httpBack, "图片正文 · 收齐", 0.38, 0.7, C.green),
    ],
    [],
  ];
  return (
    <Stage sceneKey={lessonKey} label="浏览器怎样把资源组成网页">
      <g data-unified-scene={lessonKey}>
        <Box x={25} y={65} w={450} h={520} title="小安的电脑 · 浏览器内部" />
        <Box x={765} y={200} w={310} h={380} title="网站服务器 · 192.0.2.80" />
        <Wire points={httpDns} />
        <Wire points={httpNet} color={s.connected ? C.green : C.line} />
        <Actor
          id="browser"
          x={165}
          y={154}
          art="laptop"
          label="浏览器"
          status={s.ip ? "已知网站 IP" : "先把主机名交给 DNS"}
          w={90}
        />
        <Actor
          id="dns"
          x={710}
          y={110}
          art="server"
          label="DNS 解析器"
          status="查名字，返回地址"
          w={85}
        />
        <Actor
          id="network"
          x={590}
          y={303}
          art="networkRouter"
          label="已有 IP 网络"
          w={83}
        />
        <Actor
          id="website"
          x={915}
          y={300}
          art="server"
          label="网站服务"
          status={s.connected ? "TCP 通道已建立" : "等待连接"}
          w={100}
        />
        <Chip
          x={252}
          y={35}
          text="http://www.example.com/index.html?from=class"
          w={440}
          color={C.blue}
        />
        <Box
          x={57}
          y={280}
          w={383}
          h={278}
          title={s.html ? "HTML → 样式 → 脚本 → 图像" : "网页区域等待 HTML"}
        >
          {s.html && (
            <>
              <rect
                x={74}
                y={326}
                width={346}
                height={42}
                rx={s.css ? 8 : 0}
                fill={s.css ? "#d9eddf" : "#f3f3eb"}
              />
              <T
                x={247}
                y={355}
                size={s.css ? 25 : 18}
                color={s.css ? C.green : C.ink}
              >
                网络小站
              </T>
              <rect
                x={87}
                y={386}
                width={100}
                height={34}
                rx={s.css ? 9 : 0}
                fill={s.js ? "#d6e9db" : "#eeeede"}
                stroke={s.js ? C.green : C.line}
              />
              <T x={137} y={409} size={16}>
                {s.js ? "按钮已绑定" : "按钮"}
              </T>
              <rect
                x={213}
                y={386}
                width={195}
                height={146}
                rx={10}
                fill="#f0f1e9"
                stroke={C.line}
                strokeDasharray={s.paint >= 1 ? undefined : "7 5"}
              />
              {s.paint > 0 ? (
                <g opacity={s.paint}>
                  <ArtSprite art="ship" x={218} y={391} w={185} h={133} />
                </g>
              ) : (
                <T x={310} y={456} size={16}>
                  {s.decoded ? "图像已解码，待绘制" : "图片尚未显示"}
                </T>
              )}
            </>
          )}
          {index === 3 && p >= 0.83 && (
            <Scan x={74} y={326} w={346} h={42} p={part(p, 0.83, 1)} />
          )}
          {index === 4 && p >= 0.83 && !s.css && (
            <Scan x={74} y={326} w={346} h={42} p={part(p, 0.83, 0.93)} />
          )}
          {index === 5 && p >= 0.79 && !s.js && (
            <Scan x={87} y={386} w={100} h={34} p={part(p, 0.79, 0.94)} />
          )}
        </Box>
        <Box x={798} y={424} w={244} h={125} title="服务器上的独立资源">
          {["index.html", "style.css", "app.js", "ship.png"].map((v, j) => (
            <T
              key={v}
              x={920}
              y={467 + j * 21}
              size={16}
              color={index === [2, 4, 5, 6][j] ? C.gold : C.muted}
            >
              {v}
            </T>
          ))}
        </Box>
        {index >= 7 && (
          <Meter
            x={492}
            y={477}
            w={230}
            value={s.bytes}
            label={
              s.decoded
                ? "接收完成 → 解码完成"
                : `图片接收 ${Math.floor(s.bytes * 100)}%`
            }
          />
        )}
        {index === 7 && p >= 0.7 && p < 0.94 && (
          <Scan x={492} y={509} w={230} h={35} p={part(p, 0.7, 0.94)} />
        )}
        {index === 8 && <Scan x={213} y={386} w={195} h={146} p={s.paint} />}
        <Flights items={fs[index]} p={p} />
        <Footer>
          本例采用 HTTP/1.1
          明文教学流程；每项资源独立请求，接收、执行/解码与绘制分别发生
        </Footer>
      </g>
    </Stage>
  );
}

const ftpCtl: XY[] = [
    [345, 196],
    [550, 196],
    [755, 196],
  ],
  ftpData: XY[] = [
    [345, 352],
    [550, 352],
    [755, 352],
  ];
export function ftpFrame(index: number, p: number) {
  const control = index < 8 ? done(index, p, 0, 0.28) : p < 0.94,
    loggedIn = index < 8 ? done(index, p, 0, 0.94) : p < 0.86;
  let data = false;
  if (index === 1) data = p >= 0.94;
  if (index === 2) data = true;
  if (index === 3) data = p < 0.62;
  if (index === 4) data = p >= 0.43;
  if (index === 5) data = p < 0.62;
  if (index === 6) data = p >= 0.94;
  if (index === 7) data = true;
  const download =
    index < 2
      ? 0
      : index === 2
        ? p >= 0.95
          ? 0.5
          : 0
        : index === 3
          ? p >= 0.45
            ? 1
            : 0.5
          : 1;
  const upload =
    index < 4
      ? 0
      : index === 4
        ? p >= 0.95
          ? 0.5
          : 0
        : index === 5
          ? p >= 0.45
            ? 1
            : 0.5
          : 1;
  return { control, loggedIn, data, download, upload };
}
function Ftp(props: UProps) {
  const { index, p, lessonKey } = props,
    s = ftpFrame(index, p);
  const ct = (l: string, a: number, b: number) => F(ftpCtl, l, a, b, C.blue),
    cr = (l: string, a: number, b: number) => F(rev(ftpCtl), l, a, b, C.blue),
    dt = (l: string, a: number, b: number) => F(ftpData, l, a, b),
    dr = (l: string, a: number, b: number) => F(rev(ftpData), l, a, b);
  const fs: Flight[][] = [
    [
      ct("TCP 建连至端口 21", 0.03, 0.28),
      ct("USER / PASS", 0.34, 0.62),
      cr("230 登录成功", 0.68, 0.94),
    ],
    [
      ct("PASV", 0.03, 0.25),
      cr("227 · 数据端口 51000", 0.3, 0.55),
      dt("SYN · 客户端发起", 0.6, 0.7),
      dr("SYN+ACK", 0.73, 0.82),
      dt("ACK · 数据连接建立", 0.85, 0.94),
    ],
    [
      ct("RETR lesson.pdf", 0.03, 0.25),
      cr("150 · 准备发送", 0.3, 0.48),
      dr("lesson.pdf · 前半", 0.55, 0.95),
    ],
    [dr("lesson.pdf · 收齐", 0.04, 0.45), cr("226 · 传输完成", 0.69, 0.94)],
    [
      ct("PASV", 0.02, 0.1),
      cr("227 · 数据端口 51000", 0.12, 0.2),
      dt("SYN", 0.22, 0.29),
      dr("SYN+ACK", 0.31, 0.36),
      dt("ACK", 0.38, 0.43),
      ct("STOR homework.txt", 0.48, 0.62),
      cr("150 · 准备接收", 0.64, 0.72),
      dt("homework.txt · 前半", 0.74, 0.95),
    ],
    [dt("homework.txt · 收齐", 0.04, 0.45), cr("226 · 保存完成", 0.69, 0.94)],
    [
      ct("PORT · 客户端监听端口", 0.04, 0.4),
      dr("SYN · 服务器发起", 0.48, 0.64),
      dt("SYN+ACK", 0.68, 0.8),
      dr("ACK · 数据连接建立", 0.84, 0.94),
    ],
    [
      dr("下载：服务器 → 客户端", 0.03, 0.46),
      dt("上传：客户端 → 服务器", 0.53, 0.96),
    ],
    [ct("QUIT", 0.05, 0.42), cr("221 · 再见", 0.5, 0.86)],
  ];
  return (
    <Stage sceneKey={lessonKey} label="FTP 同一对设备上的控制与数据连接">
      <g data-unified-scene={lessonKey}>
        <Box x={25} y={55} w={355} h={530} title="客户端 · 本地文件夹" />
        <Box x={720} y={55} w={355} h={530} title="FTP 服务器 · 远端文件夹" />
        <Wire points={ftpCtl} dash />
        <Wire points={ftpData} dash />
        <Wire
          points={[
            [550, 196],
            [550, 352],
          ]}
          dash
        />
        {s.control && (
          <Wire
            points={
              index === 8
                ? [
                    [mix(345, 550, part(p, 0.86, 0.94)), 196],
                    [mix(755, 550, part(p, 0.86, 0.94)), 196],
                  ]
                : ftpCtl
            }
            color={C.blue}
            width={5}
          />
        )}
        {s.data && (
          <Wire
            points={
              [3, 5].includes(index)
                ? [
                    [mix(345, 550, part(p, 0.45, 0.62)), 352],
                    [mix(755, 550, part(p, 0.45, 0.62)), 352],
                  ]
                : ftpData
            }
            color={C.gold}
            width={5}
          />
        )}
        <Actor
          id="client"
          x={200}
          y={125}
          art="laptop"
          label="小安的 FTP 客户端"
          w={86}
        />
        <Actor
          id="server"
          x={900}
          y={125}
          art="server"
          label="文件服务器"
          w={86}
        />
        <Actor
          id="network"
          x={550}
          y={275}
          art="networkRouter"
          label="中间网络"
          w={70}
        />
        <T x={550} y={153} size={20} color={C.blue}>
          控制 TCP · 命令与回复
        </T>
        <T x={550} y={407} size={20} color={C.gold}>
          数据 TCP · 文件字节
        </T>
        <Chip
          x={212}
          y={233}
          text={
            s.loggedIn
              ? "登录状态保留"
              : s.control
                ? "控制已连接，等待登录"
                : "等待控制连接"
          }
          color={C.blue}
        />
        <Chip x={890} y={233} text="控制端口 21" color={C.blue} />
        <Chip
          x={203}
          y={345}
          text={index >= 6 ? "主动：客户端监听" : "被动：客户端来建线"}
          color={C.gold}
        />
        <Chip
          x={900}
          y={345}
          text={index >= 6 ? "主动：服务器来建线" : "被动：本例端口 51000"}
          color={C.gold}
        />
        <Box x={52} y={435} w={300} h={125} title="下载是复制，源文件仍保留">
          <T x={202} y={486} size={17}>
            lesson.pdf · {Math.floor(s.download * 100)}%
          </T>
          <Meter x={74} y={502} w={255} value={s.download} />
          <T x={202} y={548} size={16}>
            本地作业：homework.txt
          </T>
        </Box>
        <Box x={748} y={435} w={300} h={125} title="服务器保存接收字节">
          <T x={897} y={486} size={17}>
            homework.txt · {Math.floor(s.upload * 100)}%
          </T>
          <Meter x={769} y={502} w={255} value={s.upload} />
          <T x={897} y={548} size={16}>
            原有文件：lesson.pdf
          </T>
        </Box>
        {[3, 5].includes(index) && p >= 0.45 && p < 0.62 && (
          <Wire
            points={[
              [mix(345, 550, part(p, 0.45, 0.62)), 352],
              [mix(755, 550, part(p, 0.45, 0.62)), 352],
            ]}
            width={7}
            color={C.gold}
          />
        )}
        {index === 8 && p >= 0.86 && (
          <Wire
            points={[
              [mix(345, 550, part(p, 0.86, 0.94)), 196],
              [mix(755, 550, part(p, 0.86, 0.94)), 196],
            ]}
            width={7}
            color={C.blue}
          />
        )}
        <Flights items={fs[index]} p={p} />
        <Footer>
          {index >= 6 && index <= 7
            ? "主动/被动决定谁发起数据连接；上传/下载决定文件字节的方向"
            : "先完成文件接收，再收起本次数据连接；控制连接可以继续用于下一次传输"}
        </Footer>
      </g>
    </Stage>
  );
}

const mailSubmit: XY[] = [
    [170, 225],
    [330, 225],
  ],
  mailSmtp: XY[] = [
    [440, 225],
    [590, 225],
    [730, 225],
  ],
  mailDns: XY[] = [
    [385, 158],
    [545, 90],
  ],
  mailPhone: XY[] = [
    [820, 280],
    [940, 410],
  ],
  mailPc: XY[] = [
    [775, 286],
    [715, 481],
  ];
export function emailFrame(index: number, p: number) {
  let server = done(index, p, 3, 0.84),
    phone = done(index, p, 5, 0.94),
    pc = false,
    read = false,
    archive = false,
    phoneRead = false,
    pcArchive = false;
  if (index === 6) {
    read = p >= 0.25;
    pc = p >= 0.45;
    archive = p >= 0.68;
    pcArchive = p >= 0.94;
    phoneRead = p >= 0.02;
  }
  if (index === 7) {
    server = true;
    phone = p >= 0.94;
    read = false;
    archive = false;
    pc = false;
  }
  if (index === 8) {
    server = true;
    phone = true;
    phoneRead = p >= 0.18;
    pc = p >= 0.94;
    read = false;
    archive = false;
  }
  return { server, phone, pc, read, archive, phoneRead, pcArchive };
}
function Mailbox({
  x,
  y,
  label,
  has,
  read = false,
  archive = false,
}: {
  x: number;
  y: number;
  label: string;
  has: boolean;
  read?: boolean;
  archive?: boolean;
}) {
  return (
    <Box x={x} y={y} w={235} h={91} title={label}>
      <rect
        x={x + 17}
        y={y + 42}
        width={33}
        height={28}
        rx={4}
        fill={has ? C.cream : "#e9ece2"}
        stroke={has ? C.gold : C.line}
      />
      {has && (
        <path
          d={`M${x + 17} ${y + 43}l16 13 17-13`}
          fill="none"
          stroke={C.gold}
          strokeWidth={2}
        />
      )}
      <T x={x + 143} y={y + 62} size={16}>
        {has
          ? archive
            ? "Archive · 归档"
            : read
              ? "收件箱 · 已读"
              : "收件箱 · 未读"
          : "没有这封邮件"}
      </T>
    </Box>
  );
}
function Email(props: UProps) {
  const { index, p, lessonKey } = props,
    s = emailFrame(index, p);
  const fs: Flight[][] = [
    [
      F(
        [
          [80, 420],
          [135, 305],
          [135, 225],
        ],
        "正文 + 附件",
        0.06,
        0.88,
      ),
    ],
    [
      F(mailSubmit, "SMTP 提交邮件", 0.06, 0.72),
      F(rev(mailSubmit), "接受投递责任", 0.77, 0.95, C.green),
    ],
    [
      F(mailDns, "查 studio.example 的 MX", 0.02, 0.22, C.blue),
      F(rev(mailDns), "mail.studio.example", 0.27, 0.47, C.green),
      F(mailDns, "查该邮件主机地址", 0.52, 0.72, C.blue),
      F(rev(mailDns), "邮件服务器 IP", 0.77, 0.96, C.green),
    ],
    [
      F(mailSmtp, "SMTP · 信封与邮件内容", 0.06, 0.7),
      F(
        [
          [790, 275],
          [858, 334],
        ],
        "存入邮箱",
        0.74,
        0.84,
        C.green,
      ),
      F(rev(mailSmtp), "250 · 服务器接受", 0.86, 0.97, C.green),
    ],
    [],
    [
      F(rev(mailPhone), "IMAP · 查看列表", 0.02, 0.24, C.blue),
      F(mailPhone, "列表 · 1 封未读", 0.28, 0.48, C.green),
      F(rev(mailPhone), "BODY.PEEK 请求正文", 0.52, 0.72, C.blue),
      F(mailPhone, "邮件内容", 0.77, 0.94, C.green),
    ],
    [
      F(rev(mailPhone), "IMAP · 设置已读", 0.02, 0.25, C.blue),
      F(mailPc, "电脑同步已读", 0.29, 0.45, C.green),
      F(rev(mailPhone), "IMAP · 移到 Archive", 0.49, 0.68, C.blue),
      F(mailPc, "电脑同步归档", 0.74, 0.94, C.green),
    ],
    [
      F(rev(mailPhone), "POP3 · LIST", 0.02, 0.24, C.blue),
      F(mailPhone, "服务器邮件列表", 0.28, 0.48, C.green),
      F(rev(mailPhone), "RETR · 取一份副本", 0.52, 0.72, C.blue),
      F(mailPhone, "邮件副本", 0.77, 0.94, C.green),
    ],
    [
      F(
        [
          [950, 495],
          [950, 410],
        ],
        "手机本地阅读",
        0.02,
        0.18,
        C.blue,
      ),
      F(rev(mailPc), "另一台电脑 POP3 RETR", 0.35, 0.64, C.blue),
      F(mailPc, "另一份邮件副本", 0.7, 0.94, C.green),
    ],
  ];
  return (
    <Stage sceneKey={lessonKey} label="一封邮件在客户端与两台服务器之间旅行">
      <g data-unified-scene={lessonKey}>
        <Box x={25} y={105} w={210} h={475} title="发件人 · 小安" />
        <Box x={275} y={125} w={215} h={390} title="小安的发件服务" />
        <Box
          x={695}
          y={125}
          w={375}
          h={255}
          title="小白的收件服务 · studio.example"
        />
        <Wire points={mailSubmit} />
        <Wire points={mailSmtp} />
        <Wire points={mailDns} />
        <Wire points={mailPhone} />
        <Wire points={mailPc} />
        <Actor
          id="sender"
          x={130}
          y={220}
          art="laptop"
          label="邮件客户端"
          w={88}
        />
        <Actor
          id="outgoing"
          x={385}
          y={220}
          art="server"
          label="发件服务器"
          w={88}
        />
        <Actor
          id="dns"
          x={545}
          y={76}
          art="server"
          label="DNS · MX 与地址"
          w={65}
        />
        <Actor
          id="incoming"
          x={790}
          y={212}
          art="server"
          label="收件服务器"
          w={75}
        />
        <Actor
          id="phone"
          x={965}
          y={450}
          art="phone"
          label="小白的手机"
          status={index === 4 ? "此时离线" : "本地副本与视图"}
          w={78}
        />
        <Actor id="pc" x={715} y={495} art="laptop" label="小白的电脑" w={78} />
        <T x={130} y={356} size={16}>
          bo@studio.example
        </T>
        <T x={130} y={383} size={16}>
          {index === 0 && p < 0.88 ? "正在装入正文、附件" : "给小白的实验邀请"}
        </T>
        <Mailbox
          x={810}
          y={282}
          label="服务端邮箱"
          has={s.server}
          read={s.read}
          archive={s.archive}
        />
        <T x={385} y={365} size={16}>
          {done(index, p, 1, 0.72) ? "发件队列已接手" : "等待客户端提交"}
        </T>
        <T x={385} y={394} size={16}>
          {done(index, p, 2, 0.96)
            ? "已知收件邮件主机 IP"
            : "需要找到收件服务器"}
        </T>
        <Chip
          x={958}
          y={565}
          text={
            s.phone
              ? s.phoneRead
                ? "本地：已读"
                : "已下载内容"
              : "尚无邮件内容"
          }
          color={s.phone ? C.green : C.muted}
        />
        <Chip
          x={715}
          y={586}
          text={
            s.pc
              ? s.pcArchive
                ? "同步：Archive"
                : s.read
                  ? "同步：已读"
                  : "取得独立副本"
              : "等待自己同步"
          }
          color={s.pc ? C.green : C.muted}
        />
        {index === 4 && (
          <g>
            <Clock x={570} y={440} p={p} label="人不在线，服务器照常保管" />
            <rect
              x={948}
              y={425}
              width={32}
              height={49}
              rx={4}
              fill="#354947"
              opacity={0.7}
            />
          </g>
        )}
        <Flights items={fs[index]} p={p} />
        <Footer>
          {index >= 7
            ? "POP3 对照从刚投递时开始：本例保留服务器原件；手机本地已读不会同步成服务器已读"
            : "SMTP 负责交接投递；IMAP 的状态变化先到服务器，再由其他设备同步"}
        </Footer>
      </g>
    </Stage>
  );
}

export default function UpperUnifiedApps(props: UProps) {
  if (props.lessonKey === "dhcp/lease") return <Lease {...props} />;
  if (props.lessonKey === "dhcp/relay") return <Relay {...props} />;
  if (props.lessonKey === "http/page") return <Http {...props} />;
  if (props.lessonKey === "ftp/transfer") return <Ftp {...props} />;
  return <Email {...props} />;
}
