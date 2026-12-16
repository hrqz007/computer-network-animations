import type { ReactNode } from "react";
import type { ActionSceneProps } from "./actionTypes";
import { ArtSprite } from "./StoryArt";
import type { ArtId } from "./storyArtData";
import { linkActions } from "./linkActions";

const ink = "#193f43",
  green = "#087b70",
  amber = "#a65d21",
  red = "#b54241";
const clamp = (p: number) => Math.min(1, Math.max(0, p));
const lerp = (a: number, b: number, p: number) => a + (b - a) * clamp(p);
type Point = [number, number];
function Caption({
  x,
  y,
  children,
  size = 19,
  color = ink,
}: {
  x: number;
  y: number;
  children: ReactNode;
  size?: number;
  color?: string;
}) {
  return (
    <text
      x={x}
      y={y}
      textAnchor="middle"
      fill={color}
      fontSize={size}
      fontWeight="650"
    >
      {children}
    </text>
  );
}
function Actor({
  art,
  x,
  y,
  name,
  size = 94,
}: {
  art: ArtId;
  x: number;
  y: number;
  name: string;
  size?: number;
}) {
  return (
    <g>
      <ArtSprite
        art={art}
        x={x - size / 2}
        y={y - size / 2}
        w={size}
        h={size}
      />
      <Caption x={x} y={y + size / 2 + 17} size={17}>
        {name}
      </Caption>
    </g>
  );
}
function Line({
  a,
  b,
  dashed = false,
  color = "#80b2a4",
}: {
  a: Point;
  b: Point;
  dashed?: boolean;
  color?: string;
}) {
  return (
    <path
      d={`M${a[0]} ${a[1]}L${b[0]} ${b[1]}`}
      stroke={color}
      fill="none"
      strokeWidth="5"
      strokeDasharray={dashed ? "8 10" : undefined}
      strokeLinecap="round"
    />
  );
}
function Chip({
  x,
  y,
  label,
  color = green,
  width = 105,
}: {
  x: number;
  y: number;
  label: string;
  color?: string;
  width?: number;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x={-width / 2}
        y="-16"
        width={width}
        height="32"
        rx="8"
        fill={color}
      />
      <Caption x={0} y={7} color="white" size={17}>
        {label}
      </Caption>
    </g>
  );
}
function Packet({
  from,
  to,
  p,
  label,
  color = green,
}: {
  from: Point;
  to: Point;
  p: number;
  label: string;
  color?: string;
}) {
  const x = lerp(from[0], to[0], p),
    y = lerp(from[1], to[1], p);
  return (
    <g data-packet={label} transform={`translate(${x} ${y})`}>
      <ArtSprite art="envelope" x={-23} y={-24} w={46} h={46} />
      <Chip
        x={0}
        y={-32}
        label={label}
        color={color}
        width={Math.max(48, label.length * 16 + 18)}
      />
    </g>
  );
}
function Duplex({
  p,
  a,
  b,
  request,
  reply,
}: {
  p: number;
  a: Point;
  b: Point;
  request: string;
  reply: string;
}) {
  return p < 0.5 ? (
    <Packet from={a} to={b} p={p * 2} label={request} />
  ) : (
    <Packet from={b} to={a} p={p * 2 - 1} label={reply} color={amber} />
  );
}
function Frame({ index, p }: ActionSceneProps) {
  if (index === 4) {
    const location =
      p < 0.5 ? lerp(133, 372, p * 2) : lerp(372, 615, (p - 0.5) * 2);
    return (
      <>
        <Actor art="laptop" x={76} y={136} name="电脑 A" />
        <Actor art="switch" x={372} y={136} name="交换机" />
        <Actor art="laptop" x={674} y={136} name="电脑 B" />
        <Line a={[124, 139]} b={[326, 139]} />
        <Line a={[420, 139]} b={[626, 139]} />
        <g transform={`translate(${location} 96)`}>
          <rect
            x="-62"
            y="-22"
            width="124"
            height="43"
            rx="7"
            fill="#def0e5"
            stroke={green}
            strokeWidth="2"
          />
          <Caption x={0} y={-3} size={16}>
            A → B
          </Caption>
          <Caption x={0} y={15} size={13}>
            首部 · IP · FCS
          </Caption>
        </g>
        <Caption x={375} y={244}>
          本例交换机已学到 B 的出口，整帧沿链路送达
        </Caption>
      </>
    );
  }
  const payloadX =
    index === 0
      ? lerp(155, 498, p)
      : index === 5
        ? lerp(498, 370, clamp((p - 0.3) / 0.7))
        : 498;
  const payloadY =
    index === 0
      ? lerp(67, 143, p)
      : index === 5
        ? lerp(143, 65, clamp((p - 0.3) / 0.7))
        : 143;
  const fields = [
    { x: 32, w: 129, s: "目的 MAC" },
    { x: 165, w: 129, s: "源 MAC" },
    { x: 298, w: 85, s: "类型" },
    { x: 387, w: 220, s: "数据 + 填充" },
    { x: 611, w: 98, s: "FCS" },
  ];
  return (
    <>
      {fields.map((f, i) => (
        <g
          key={f.s}
          opacity={
            (index === 0 && i !== 3) || (index < 3 && i === 4) ? 0.25 : 1
          }
        >
          <rect
            x={f.x}
            y="121"
            width={f.w}
            height="80"
            rx="8"
            fill={i === 3 ? "#e1f2e8" : "#eef2e9"}
            stroke="#88ada0"
          />
          <Caption x={f.x + f.w / 2} y={229} size={17}>
            {f.s}
          </Caption>
        </g>
      ))}
      {index < 2 && (
        <Chip x={payloadX} y={payloadY} label="IP 数据报" width={144} />
      )}
      {index >= 1 && (
        <>
          {["下一站", "本机"].map((s, n) => (
            <Chip
              key={s}
              x={96 + n * 133}
              y={index === 1 ? lerp(51, 161, p) : 161}
              label={s}
              color={n ? green : amber}
            />
          ))}
        </>
      )}
      {index === 2 && (
        <>
          <Chip x={340} y={lerp(50, 161, p)} label="0800" width={72} />
          <Chip x={459} y={153} label="IP 28 B" width={129} />
          <g opacity={clamp((p - 0.3) * 2)}>
            <rect
              x={lerp(686, 536, p)}
              y="130"
              width="65"
              height="64"
              rx="6"
              fill="#f0d1a0"
            />
            <Caption x={lerp(718, 569, p)} y={163} size={16}>
              18 B
            </Caption>
          </g>
        </>
      )}
      {index === 3 && (
        <>
          <Chip x={340} y={161} label="0800" width={72} />
          <Chip x={493} y={155} label="数据 + 填充" width={188} />
          <Chip
            x={660}
            y={lerp(52, 161, p)}
            label="FCS"
            color={amber}
            width={79}
          />
        </>
      )}
      {index === 5 && (
        <>
          <Chip x={340} y={161} label="0800" width={72} />
          <Chip x={660} y={161} label="FCS" color={amber} width={79} />
          <Chip
            x={660}
            y={100}
            label={p < 0.3 ? "核验中" : "通过"}
            color={p < 0.3 ? amber : green}
            width={79}
          />
          <Chip x={payloadX} y={payloadY} label="IP 数据报" width={144} />
          <Caption x={370} y={30}>
            交给 IPv4
          </Caption>
        </>
      )}
    </>
  );
}
const xorRows = [
  ["1101", "0110", "1100"],
  ["1100", "0111", "1110"],
  ["1110", "0101", "1010"],
  ["1010", "0001", "001"],
];
function Crc({ index, p }: ActionSceneProps) {
  if (index === 0)
    return (
      <>
        <Actor art="laptop" x={85} y={126} name="发送端" />
        <Caption x={400} y={40}>
          双方约好检错规则 1011
        </Caption>
        <Chip x={300} y={137} label="1 1 0 1" width={140} />
        <Chip
          x={lerp(610, 454, p)}
          y={lerp(63, 137, p)}
          label="0 0 0"
          color={amber}
          width={135}
        />
        <Caption x={300} y={208}>
          原始数据
        </Caption>
        <Caption x={454} y={208}>
          计算占位
        </Caption>
      </>
    );
  if (index <= 4) {
    const r = index - 1,
      [top, out, next] = xorRows[r],
      moving = clamp((p - 0.48) / 0.52);
    return (
      <>
        <Caption x={123} y={51}>
          第 {index} 轮
        </Caption>
        <Caption x={121} y={109}>
          当前四位
        </Caption>
        <Caption x={121} y={153}>
          异或 1011
        </Caption>
        {[...top].map((digit, n) => (
          <g key={n}>
            <rect
              x={207 + n * 42}
              y="82"
              width="35"
              height="32"
              rx="4"
              fill={
                n === Math.min(3, Math.floor(p * 8)) ? "#f2d4a4" : "#e8eee4"
              }
            />
            <Caption x={225 + n * 42} y={107} size={27}>
              {digit}
            </Caption>
            <Caption x={225 + n * 42} y={152} size={27}>
              {"1011"[n]}
            </Caption>
            <g opacity={clamp(p * 8 - n)}>
              <Caption x={225 + n * 42} y={207} size={27} color={green}>
                {out[n]}
              </Caption>
            </g>
          </g>
        ))}
        <Line a={[203, 169]} b={[373, 169]} />
        <Caption x={547} y={37} size={17}>
          {r === 3 ? "草稿已用完" : "草稿的下一位"}
        </Caption>
        {[..."1101000"].map((digit, n) => (
          <g key={n}>
            {n === r + 4 && (
              <rect
                x={450 + n * 24}
                y="47"
                width="23"
                height="30"
                fill="#f2d4a4"
                rx="3"
              />
            )}
            <Caption x={462 + n * 24} y={70} size={20}>
              {digit}
            </Caption>
          </g>
        ))}
        <g opacity={clamp((p - 0.42) * 5)}>
          <path d="M213 202l25 -8" stroke={amber} strokeWidth="3" />
          <Chip
            x={522}
            y={150}
            label={r === 3 ? next : out.slice(1)}
            width={95}
          />
          {r < 3 && (
            <Chip
              x={lerp(462 + (4 + r) * 24, 597, moving)}
              y={lerp(65, 150, moving)}
              label="0"
              color={amber}
              width={32}
            />
          )}
          <Caption x={552} y={214} size={18}>
            {r === 3 ? "最终余数 001" : `下一轮 ${next}`}
          </Caption>
        </g>
      </>
    );
  }
  if (index === 5)
    return (
      <>
        <Actor art="laptop" x={80} y={128} name="发送端" />
        <Actor art="laptop" x={662} y={128} name="接收端" />
        <Line a={[128, 139]} b={[614, 139]} />
        {p < 0.35 ? (
          <>
            <Chip x={190} y={136} label="1101" width={104} />
            <Chip
              x={lerp(340, 285, p / 0.35)}
              y={lerp(54, 136, p / 0.35)}
              label="001"
              color={amber}
              width={80}
            />
          </>
        ) : (
          <Packet
            from={[232, 136]}
            to={[375, 135]}
            p={(p - 0.35) / 0.65}
            label="1101001"
          />
        )}
        <Caption x={369} y={223}>
          用 001 替换计算时的 000
        </Caption>
      </>
    );
  const damaged = index === 7;
  return (
    <>
      <Actor art="laptop" x={75} y={132} name="发送端" />
      <Actor art="laptop" x={651} y={132} name="接收端" />
      <Line a={[125, 143]} b={[603, 143]} />
      <Packet
        from={damaged ? [145, 135] : [375, 135]}
        to={[596, 135]}
        p={p / 0.7}
        label={damaged && p > 0.32 ? "1101000" : "1101001"}
        color={damaged && p > 0.32 ? red : green}
      />
      {damaged && p > 0.32 && (
        <Chip x={370} y={66} label="末位 1 → 0" color={red} width={140} />
      )}
      <g opacity={clamp((p - 0.7) / 0.3)}>
        <Chip
          x={568}
          y={228}
          label={damaged ? "余数 001 · 检出差错" : "余数 000 · 未检出"}
          color={damaged ? red : green}
          width={260}
        />
      </g>
    </>
  );
}
function Switching({ index, p }: ActionSceneProps) {
  const a: Point = [102, 151],
    s: Point = [353, 141],
    b: Point = [646, 85],
    c: Point = [646, 218];
  return (
    <>
      <Line a={a} b={s} />
      <Line a={s} b={b} />
      <Line a={s} b={c} />
      <Actor art="studentA" x={79} y={142} name="小安 A · 1 号口" />
      <Actor art="switch" x={353} y={146} name="交换机" />
      <Actor art="studentB" x={671} y={72} name="小白 B · 2 号口" size={73} />
      <Actor art="studentC" x={671} y={207} name="小陈 C · 5 号口" size={73} />
      <rect
        x="199"
        y="234"
        width="321"
        height="59"
        rx="8"
        fill="#edf3e7"
        stroke="#a2bbab"
      />
      <Caption x={357} y={255} size={16}>
        交换机的地址表
      </Caption>
      {index > 0 && (
        <g
          transform={`translate(${index === 1 ? lerp(-145, 0, p) : 0} ${index === 1 ? lerp(-95, 0, p) : 0})`}
        >
          <Caption x={index >= 3 ? 284 : 357} y={281} size={19}>
            A → 1
          </Caption>
        </g>
      )}
      {index >= 3 && (
        <g opacity={index === 3 ? clamp((p - 0.6) * 3) : 1}>
          <Caption x={431} y={281}>
            B → 2
          </Caption>
        </g>
      )}
      {index === 0 && <Packet from={a} to={s} p={p} label="A → B" />}
      {index === 1 && (
        <path
          d={`M105 205H${lerp(105, 302, p)}`}
          fill="none"
          stroke={amber}
          strokeWidth="4"
        />
      )}
      {index === 2 && (
        <>
          <Packet from={s} to={b} p={p / 0.8} label="给 B" />
          <g opacity={p < 0.8 ? 1 : 1 - clamp((p - 0.8) / 0.2)}>
            <Packet from={s} to={c} p={p / 0.8} label="给 B" color={amber} />
          </g>
          {p > 0.8 && (
            <Caption x={560} y={225} color={red}>
              丢弃
            </Caption>
          )}
        </>
      )}
      {index === 3 && <Packet from={b} to={s} p={p / 0.65} label="B → A" />}
      {index === 4 && <Packet from={s} to={a} p={p} label="B → A" />}
      {index === 5 &&
        (p < 0.5 ? (
          <Packet from={a} to={s} p={p * 2} label="A → B" />
        ) : (
          <Packet from={s} to={b} p={p * 2 - 1} label="A → B" />
        ))}
    </>
  );
}
function Wifi({ index, p }: ActionSceneProps) {
  const mobile: Point = [151, 139],
    ap: Point = [382, 139],
    remote: Point = [638, 139];
  const connected = index >= 3,
    local = index <= 4 || index === 7;
  const packets =
    index === 2
      ? ["消息 1", "消息 2", "消息 3", "消息 4"]
      : ["Discover", "Offer", "Request", "ACK"];
  const phase = Math.min(3, Math.floor(p * 4)),
    localP = p === 1 ? 1 : (p * 4) % 1;
  return (
    <>
      <Actor art="phone" x={88} y={130} name="手机" size={126} />
      <Actor art="router" x={382} y={134} name="无线路由器" size={115} />
      <Actor
        art="server"
        x={672}
        y={135}
        name={index === 5 ? "DNS 解析器" : "远端网站"}
      />
      <Line a={mobile} b={ap} dashed />
      <Line
        a={ap}
        b={remote}
        dashed={index === 7}
        color={index === 7 ? red : "#8bb3a7"}
      />
      <rect x="25" y="244" width="685" height="49" rx="10" fill="#e9f0e3" />
      <Caption x={370} y={275} size={18}>
        {index === 0
          ? p > 0.85
            ? "手机列表出现 Classroom-WiFi"
            : "正在扫描附近热点"
          : index === 1
            ? p > 0.9
              ? "已关联，等待验证密钥"
              : "申请加入 Classroom-WiFi"
            : index === 2
              ? p > 0.98
                ? "无线链路已加密"
                : "WPA2 个人网络的四次密钥握手"
              : index === 3
                ? p > 0.95
                  ? "取得 IP、网关和 DNS"
                  : "等待 DHCP 配置"
                : index === 4
                  ? "网关 IP → 网关 MAC"
                  : index === 5
                    ? "域名 → 网站 IP"
                    : index === 6
                      ? p > 0.9
                        ? "手机显示网页内容"
                        : "准备连接后，请求网页"
                      : "无线仍已连接，WAN 上联断开"}
      </Caption>
      {connected && <Chip x={246} y={216} label="已连 Wi-Fi" width={128} />}
      {index === 0 && (
        <Packet from={ap} to={mobile} p={p} label="Classroom-WiFi" />
      )}
      {index === 1 && (
        <Duplex p={p} a={mobile} b={ap} request="关联请求" reply="关联响应" />
      )}
      {(index === 2 || index === 3) && (
        <Packet
          from={(phase % 2 === 0) === (index === 2) ? ap : mobile}
          to={(phase % 2 === 0) === (index === 2) ? mobile : ap}
          p={localP}
          label={packets[phase]}
        />
      )}
      {index === 2 && (
        <g transform="translate(244 69)">
          <path
            d={
              p > 0.98
                ? "M-12 0v-12a12 12 0 0 1 24 0v12"
                : "M-12 0v-12a12 12 0 0 1 24 0"
            }
            fill="none"
            stroke={p > 0.98 ? green : amber}
            strokeWidth="5"
          />
          <rect
            x="-19"
            width="38"
            height="25"
            rx="5"
            fill={p > 0.98 ? green : amber}
          />
        </g>
      )}
      {index === 4 && (
        <Duplex p={p} a={mobile} b={ap} request="谁是网关？" reply="网关 MAC" />
      )}
      {index === 5 && (
        <Duplex
          p={p}
          a={mobile}
          b={remote}
          request="网站的域名"
          reply="网站的 IP"
        />
      )}
      {index === 6 && (
        <>
          <Duplex
            p={p}
            a={mobile}
            b={remote}
            request="HTTP 请求"
            reply="网页内容"
          />
          {p > 0.9 && (
            <g opacity={clamp((p - 0.9) * 10)}>
              <rect
                x="49"
                y="91"
                width="77"
                height="59"
                rx="4"
                fill="#f8f5df"
              />
              <rect x="57" y="101" width="60" height="7" fill={green} />
              <rect x="57" y="116" width="42" height="25" fill="#b5d3c2" />
            </g>
          )}
        </>
      )}
      {index === 7 && (
        <>
          <Packet from={mobile} to={ap} p={p / 0.7} label="新的请求" />
          <path
            d={`M${lerp(480, 500, p)} 115l26 28m0 -28l-26 28`}
            stroke={red}
            strokeWidth="5"
          />
          {p > 0.7 && (
            <Chip x={526} y={214} label="等待超时" color={red} width={115} />
          )}
        </>
      )}
      {!local && (
        <Caption x={529} y={188} size={16}>
          经网关转交上游
        </Caption>
      )}
    </>
  );
}
function Vlan({ index, p }: ActionSceneProps) {
  const split = index >= 2,
    first: Point = [288, 132],
    second: Point = [493, 132];
  return (
    <>
      <Actor art="studentA" x={63} y={65} name="A · VLAN 10" size={72} />
      <Actor art="studentC" x={63} y={221} name="C · VLAN 20" size={72} />
      <Actor art="switch" x={288} y={138} name="S1" />
      <Actor
        art={split ? "switch" : "studentB"}
        x={493}
        y={138}
        name={split ? "S2" : "B · VLAN 10"}
      />
      {split && (
        <>
          <Actor art="studentB" x={687} y={65} name="B · VLAN 10" size={72} />
          <Actor art="server" x={687} y={221} name="D · VLAN 20" size={72} />
          <Line a={second} b={[654, 76]} />
          <Line a={second} b={[654, 216]} />
        </>
      )}
      <Line a={[102, 76]} b={first} />
      <Line a={[102, 213]} b={first} />
      <Line a={first} b={second} dashed={index === 2} />
      {index === 0 && (
        <>
          {[green, amber].map((color, n) => (
            <Chip
              key={color}
              x={lerp(93, 238, p)}
              y={n ? 206 : 81}
              label={n ? "VLAN 20" : "VLAN 10"}
              color={color}
              width={100}
            />
          ))}
        </>
      )}
      {index === 1 &&
        (p < 0.4 ? (
          <Packet from={[105, 77]} to={first} p={p / 0.4} label="广播" />
        ) : (
          <Packet from={first} to={second} p={(p - 0.4) / 0.6} label="广播" />
        ))}
      {index === 2 && (
        <>
          <Packet from={[105, 77]} to={first} p={p / 0.65} label="广播" />
          {p > 0.65 && (
            <Chip x={392} y={205} label="两端未连通" color={red} width={150} />
          )}
        </>
      )}
      {(index === 3 || index === 4) && (
        <>
          {p < 0.28 ? (
            <Packet
              from={[105, index === 4 ? 213 : 77]}
              to={first}
              p={p / 0.28}
              label="广播"
            />
          ) : p < 0.7 ? (
            <Packet
              from={first}
              to={second}
              p={(p - 0.28) / 0.42}
              label={index === 4 ? "VID 20" : "VID 10"}
              color={index === 4 ? amber : green}
            />
          ) : (
            <Packet
              from={second}
              to={[651, index === 4 ? 213 : 77]}
              p={(p - 0.7) / 0.3}
              label="广播"
              color={index === 4 ? amber : green}
            />
          )}
          <Caption x={393} y={236}>
            Trunk
          </Caption>
        </>
      )}
      {index === 5 && (
        <>
          <Packet
            from={[105, 213]}
            to={first}
            p={p / 0.6}
            label="VLAN 20"
            color={amber}
          />
          {p > 0.6 && (
            <Chip
              x={389}
              y={205}
              label="允许列表拒绝"
              color={red}
              width={162}
            />
          )}
          <g opacity={clamp((p - 0.6) * 3)}>
            <path d="M340 115v38" stroke={red} strokeWidth="6" />
          </g>
        </>
      )}
    </>
  );
}
function Stp({ index, p }: ActionSceneProps) {
  const a: Point = [139, 199],
    top: Point = [372, 69],
    b: Point = [606, 199];
  const bottom = index >= 1,
    closed = index === 2 ? p > 0.65 : index === 3 || (index === 4 && p < 0.85),
    broken = index >= 4;
  return (
    <>
      <Line a={a} b={top} />
      <Line a={top} b={b} color={broken ? red : undefined} dashed={broken} />
      {bottom && (
        <Line
          a={a}
          b={b}
          dashed={closed}
          color={closed ? "#babbaa" : undefined}
        />
      )}
      <Actor art="switch" x={139} y={201} name="S2" />
      <Actor
        art="switch"
        x={372}
        y={65}
        name={index > 2 || (index === 2 && p > 0.7) ? "S1 · 根桥" : "S1"}
      />
      <Actor art="switch" x={606} y={201} name="S3" />
      {index === 0 || index === 3 ? (
        p < 0.5 ? (
          <Packet from={a} to={top} p={p * 2} label="给 B" />
        ) : (
          <Packet from={top} to={b} p={p * 2 - 1} label="给 B" />
        )
      ) : null}
      {index === 1 &&
        [0, 1].map((dir) => {
          const t = dir ? 1 - p : p,
            pts = [a, top, b, a],
            i = Math.min(2, Math.floor(t * 3));
          return (
            <Packet
              key={dir}
              from={pts[i]}
              to={pts[i + 1]}
              p={t * 3 - i}
              label="广播"
              color={dir ? amber : green}
            />
          );
        })}
      {index === 2 && (
        <>
          <Packet from={a} to={top} p={p / 0.7} label="BPDU" />
          <Packet from={b} to={top} p={p / 0.7} label="BPDU" color={amber} />
          <g opacity={clamp((p - 0.65) * 3)}>
            <Chip x={529} y={206} label="阻塞" color={amber} width={62} />
          </g>
        </>
      )}
      {index === 3 && (
        <Chip x={529} y={206} label="阻塞" color={amber} width={62} />
      )}
      {index === 4 && (
        <>
          <path d="M474 106l26 28m0 -28l-26 28" stroke={red} strokeWidth="5" />
          <g opacity={1 - clamp((p - 0.65) * 3)}>
            <Chip x={529} y={206} label="等候" color={amber} width={62} />
          </g>
          <circle
            cx={529}
            cy={206}
            r={8 + 13 * p}
            fill="none"
            stroke={p > 0.85 ? green : amber}
            strokeWidth="4"
          />
          {p > 0.85 && (
            <Caption x={365} y={280} color={green}>
              重新收敛，备用口放行
            </Caption>
          )}
        </>
      )}
      {index === 5 && <Packet from={a} to={b} p={p} label="新数据" />}
    </>
  );
}
function Channel({ index, p }: ActionSceneProps) {
  const a: Point = [143, 106],
    b: Point = [604, 106],
    a2: Point = [143, 178],
    b2: Point = [604, 178];
  return (
    <>
      <Actor art="switch" x={80} y={143} name="S1" />
      <Actor art="switch" x={672} y={143} name="S2" />
      <Line
        a={a}
        b={b}
        color={index === 5 ? red : undefined}
        dashed={index === 5}
      />
      <Line a={a2} b={b2} dashed={index === 0} />
      {index >= 1 && (
        <rect
          x="132"
          y="64"
          width="488"
          height="162"
          rx="28"
          fill="none"
          stroke={green}
          strokeWidth="3"
          strokeDasharray="7 5"
          opacity={index === 1 ? clamp(p * 2) : 1}
        />
      )}
      <Caption x={373} y={47}>
        {index === 0
          ? "独立线路"
          : index === 1 && p < 0.85
            ? "两端协商"
            : "Po1 · 一个逻辑通道"}
      </Caption>
      <Caption x={370} y={269} size={18}>
        上方成员 1　下方成员 2
      </Caption>
      {index === 0 && <Packet from={a} to={b} p={p} label="A1" />}
      {index === 1 && <Duplex p={p} a={a} b={b} request="LACP" reply="LACP" />}
      {index === 2 && (
        <>
          <Packet from={a} to={b} p={p} label="A1" />
          <Packet from={a2} to={b2} p={p} label="B1" color={amber} />
        </>
      )}
      {index === 3 && (
        <>
          {[0, 1, 2].map((n) => {
            const local = (p - n * 0.22) / 0.55;
            return local >= 0 && local < 1 ? (
              <Packet key={n} from={a} to={b} p={local} label={`A${n + 1}`} />
            ) : null;
          })}
          <Caption x={657} y={243} size={15}>
            收到 {Math.max(0, Math.min(3, Math.floor((p - 0.55) / 0.22) + 1))}{" "}
            帧
          </Caption>
        </>
      )}
      {index === 4 && (
        <>
          <Packet from={a} to={b} p={p / 0.8} label="A → D" />
          {p > 0.3 && (
            <Packet
              from={a}
              to={b}
              p={(p - 0.3) / 0.8}
              label="B → D"
              color={amber}
            />
          )}
          <Caption x={373} y={204} size={17}>
            同一目的地址，本例选中同一成员
          </Caption>
        </>
      )}
      {index === 5 && (
        <>
          <path d="M360 93l25 25m0 -25l-25 25" stroke={red} strokeWidth="5" />
          {p < 0.4 ? (
            <Chip x={370} y={175} label="等待检测" color={amber} width={128} />
          ) : (
            <Packet from={a2} to={b2} p={(p - 0.4) / 0.6} label="A4" />
          )}
        </>
      )}
    </>
  );
}
export function LinkActionScene(props: ActionSceneProps) {
  const scenes: Record<string, (p: ActionSceneProps) => ReactNode> = {
    "ethernet/frame": Frame,
    "ethernet/crc": Crc,
    "switching/learning": Switching,
    "wifi/connect": Wifi,
    "vlan/isolation": Vlan,
    "stp/tree": Stp,
    "etherchannel/bundle": Channel,
  };
  const Scene = scenes[props.lessonKey];
  return (
    <svg
      viewBox="0 0 750 315"
      role="img"
      aria-label={linkActions[props.lessonKey].steps[props.index].cue}
    >
      <Scene {...props} />
    </svg>
  );
}
