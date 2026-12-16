import type { ReactNode } from "react";
import { ArtSprite } from "./StoryArt";
import type { ArtId } from "./storyArtData";
import type { ActionSceneProps } from "./actionTypes";

type Pt = [number, number];
const G = "#117c68",
  A = "#aa7429",
  R = "#b75245",
  I = "#264d46";
const cl = (p: number) => Math.max(0, Math.min(1, p));
const mix = (a: number, b: number, p: number) => a + (b - a) * cl(p);
function T({
  x,
  y,
  children,
  size = 21,
  color = I,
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
      fontSize={size}
      fill={color}
      fontWeight="600"
    >
      {children}
    </text>
  );
}
function Box({
  x,
  y,
  w,
  h,
  children,
  fill = "#eef4e7",
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  children?: ReactNode;
  fill?: string;
}) {
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx="17"
        fill={fill}
        stroke="#c8d9c3"
        strokeWidth="2"
      />
      {children}
    </g>
  );
}
function Actor({
  id,
  art,
  x,
  y,
  label,
  detail,
  size = 110,
}: {
  id: string;
  art: ArtId;
  x: number;
  y: number;
  label: string;
  detail?: string;
  size?: number;
}) {
  return (
    <g data-unified-node={id}>
      <ArtSprite
        art={art}
        x={x - size / 2}
        y={y - size / 2}
        w={size}
        h={size}
      />
      <T x={x} y={y + size / 2 + 23}>
        {label}
      </T>
      {detail && (
        <T x={x} y={y + size / 2 + 48} size={16} color="#6e8171">
          {detail}
        </T>
      )}
    </g>
  );
}
function Line({
  a,
  b,
  color = "#aac8b8",
  dashed = false,
  bend = 0,
}: {
  a: Pt;
  b: Pt;
  color?: string;
  dashed?: boolean;
  bend?: number;
}) {
  return (
    <path
      d={
        bend
          ? `M${a[0]} ${a[1]}Q${(a[0] + b[0]) / 2} ${(a[1] + b[1]) / 2 + bend} ${b[0]} ${b[1]}`
          : `M${a}L${b}`
      }
      fill="none"
      stroke={color}
      strokeWidth="4"
      strokeDasharray={dashed ? "8 7" : undefined}
    />
  );
}
function Chip({
  x,
  y,
  text,
  w = 120,
  color = G,
}: {
  x: number;
  y: number;
  text: string;
  w?: number;
  color?: string;
}) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <rect
        x={-w / 2}
        y="-19"
        width={w}
        height="38"
        rx="8"
        fill="#fffdf3"
        stroke={color}
        strokeWidth="2"
      />
      <T x={0} y={7} size={19} color={color}>
        {text}
      </T>
    </g>
  );
}
function at(points: Pt[], p: number) {
  const t = cl(p) * (points.length - 1),
    i = Math.min(points.length - 2, Math.floor(t));
  return [
    mix(points[i][0], points[i + 1][0], t - i),
    mix(points[i][1], points[i + 1][1], t - i),
  ] as Pt;
}
function Packet({
  points,
  p,
  label,
  color = G,
}: {
  points: Pt[];
  p: number;
  label: string;
  color?: string;
}) {
  const [x, y] = at(points, p);
  const w = Math.max(
    100,
    [...label].reduce((n, ch) => n + (ch.charCodeAt(0) > 255 ? 17 : 10), 24),
  );
  const labelX = Math.max(w / 2 + 5, Math.min(1095 - w / 2, x)) - x;
  return (
    <g data-world-packet={label} transform={`translate(${x} ${y})`}>
      <ArtSprite art="envelope" x={-25} y={-22} w={50} h={45} />
      <rect
        x={labelX - w / 2}
        y="-57"
        width={w}
        height="31"
        rx="7"
        fill="#fffdf3"
        stroke={color}
        strokeWidth="2"
      />
      <T x={labelX} y={-35} size={17} color={color}>
        {label}
      </T>
    </g>
  );
}
function ProgressRing({ x, y, p }: { x: number; y: number; p: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r="25" fill="#fff0d4" stroke="#cfb17b" />
      <path
        d={`M${x} ${y}V${y - 18}`}
        stroke={A}
        strokeWidth="4"
        transform={`rotate(${p * 300} ${x} ${y})`}
      />
    </g>
  );
}

function Frame({ index: i, p }: ActionSceneProps) {
  const sourceFilled = i < 4,
    received = i > 4 || (i === 4 && p === 1);
  const fields = [
    { x: 104, w: 100, n: "目的 MAC", v: "B", b: "6 B" },
    { x: 212, w: 100, n: "源 MAC", v: "A", b: "6 B" },
    { x: 306, w: 72, n: "类型", v: "0800", b: "2 B" },
    { x: 430, w: 166, n: "数据 + 填充", v: "IPv4", b: "至少 46 B" },
    { x: 556, w: 70, n: "FCS", v: "校验", b: "4 B" },
  ];
  return (
    <>
      <Box x={20} y={45} w={600} h={553} />
      <Box x={849} y={65} w={231} h={533} />
      <T x={320} y={79}>
        主机 A · 发送网卡
      </T>
      <T x={964} y={99}>
        主机 B · 收到再拆
      </T>
      <Actor
        id="A"
        art="studentA"
        x={121}
        y={157}
        label="发送电脑 A"
        size={112}
      />
      <Actor
        id="S"
        art="switch"
        x={742}
        y={280}
        label="交换机"
        detail="本例已学到 B 的出口"
        size={101}
      />
      <Actor
        id="B"
        art="studentB"
        x={965}
        y={226}
        label="接收电脑 B"
        size={112}
      />
      <Line a={[620, 280]} b={[699, 280]} />
      <Line a={[792, 280]} b={[907, 280]} />
      <T x={748} y={411} size={17}>
        同一个局域网
      </T>
      <T x={320} y={302} size={17}>
        A 的网卡内部 · 普通无 VLAN 标签帧
      </T>
      {fields.map((f) => (
        <g key={f.n}>
          <rect
            x={f.x - f.w / 2}
            y="337"
            width={f.w}
            height="93"
            rx="9"
            fill={sourceFilled ? "#e2eee0" : "#f3f4e9"}
            stroke="#aec8b3"
            strokeDasharray={sourceFilled ? undefined : "5 4"}
          />
          <T x={f.x} y={458} size={16}>
            {f.n}
          </T>
          <T x={f.x} y={484} size={15} color="#6e8171">
            {f.b}
          </T>
        </g>
      ))}
      {sourceFilled && (
        <>
          {i > 0 &&
            fields
              .slice(0, 2)
              .map((f, n) => (
                <Chip
                  key={f.n}
                  x={mix(n ? 270 : 140, f.x, i === 1 ? p : 1)}
                  y={mix(250, 382, i === 1 ? p : 1)}
                  text={f.v}
                  w={81}
                />
              ))}
          {i >= 2 && (
            <Chip
              x={306}
              y={mix(249, 382, i === 2 ? cl(p / 0.45) : 1)}
              text="0800"
              w={68}
            />
          )}
          <Chip
            x={mix(330, 408, i === 0 ? p : 1)}
            y={mix(175, 382, i === 0 ? p : 1)}
            text="IP 28 B"
            w={108}
          />
          {i >= 2 && (
            <g opacity={i === 2 ? cl((p - 0.5) * 3) : 1}>
              <rect
                x="465"
                y="359"
                width={i === 2 ? mix(0, 42, (p - 0.5) / 0.5) : 42}
                height="47"
                rx="5"
                fill="#d8b775"
              />
              <T x={486} y={423} size={13} color={A}>
                补 18 B
              </T>
            </g>
          )}
          {i === 3 && (
            <Chip x={556} y={mix(245, 382, p)} text="FCS" w={66} color={A} />
          )}
        </>
      )}
      {i >= 4 && (
        <T x={320} y={386} size={18} color="#859783">
          组装好的帧已经离开 A 的网卡
        </T>
      )}
      <T x={320} y={550} size={18}>
        {i === 0
          ? "上层交来数据，先放进帧的数据区"
          : i === 1
            ? "先写本链路的收件人，再写寄件人"
            : i === 2
              ? p <= 0.5
                ? "类型告诉 B：里面装的是 IPv4"
                : "28 B 数据 + 18 B 填充 = 46 B"
              : i === 3
                ? "检错字段随整帧一起发送"
                : "数据需要沿链路走到接收电脑"}
      </T>
      {i === 4 && (
        <Packet
          points={[
            [620, 280],
            [742, 280],
            [965, 280],
          ]}
          p={p}
          label="MAC B · IP · FCS"
        />
      )}
      <Box x={870} y={451} w={190} h={106} fill="#e1eee6">
        <T x={965} y={481} size={18}>
          B 的 IPv4
        </T>
        <T x={965} y={537} size={16}>
          {i === 5 && p === 1 ? "接手原数据报" : "等待网卡交付"}
        </T>
      </Box>
      {received && (
        <>
          {i === 4 || p < 0.45 ? (
            <Chip x={965} y={375} text="收到完整帧" w={180} />
          ) : null}
          {i === 5 && (
            <>
              <g opacity={cl(p * 3)}>
                <Chip
                  x={965}
                  y={418}
                  text={p < 0.3 ? "FCS 核验中" : "FCS 通过"}
                  w={154}
                  color={p < 0.3 ? A : G}
                />
              </g>
              {p >= 0.45 && (
                <Chip
                  x={965}
                  y={mix(375, 511, (p - 0.45) / 0.55)}
                  text="原 IP 数据报"
                  w={148}
                />
              )}
            </>
          )}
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
function Crc({ index: i, p }: ActionSceneProps) {
  const row = xorRows[Math.max(0, Math.min(3, i - 1))],
    checking = i >= 6,
    damaged = i === 7;
  return (
    <>
      <Box x={20} y={45} w={700} h={550} />
      <T x={370} y={81}>
        发送端 A · 发出之前先算校验位
      </T>
      <Actor
        id="A"
        art="laptop"
        x={105}
        y={172}
        label="原数据 1101"
        size={104}
      />
      <Actor
        id="B"
        art="laptop"
        x={991}
        y={299}
        label="接收端 B"
        detail="同样使用 1011 核验"
        size={116}
      />
      <Line a={[720, 316]} b={[933, 316]} />
      <T x={817} y={366} size={17}>
        传输链路
      </T>
      <T x={420} y={139} size={18}>
        双方事先约定生成多项式的表示：1011
      </T>
      {i === 0 ? (
        <>
          <Chip x={345} y={242} text="1 1 0 1" w={150} />
          <Chip
            x={mix(600, 512, p)}
            y={mix(162, 242, p)}
            text="0 0 0"
            w={141}
            color={A}
          />
          <T x={430} y={319}>
            三个 0 只是计算草稿的占位
          </T>
          <T x={430} y={357} size={18}>
            算出余数后，才知道要附上什么
          </T>
        </>
      ) : i <= 4 ? (
        <>
          <T x={165} y={288} size={18}>
            第 {i} 轮当前四位
          </T>
          <T x={165} y={344} size={18}>
            逐位异或 1011
          </T>
          <T x={165} y={410} size={18}>
            相同为 0，不同为 1
          </T>
          {[...row[0]].map((v, n) => (
            <g key={n}>
              <rect
                x={280 + n * 48}
                y="258"
                width="41"
                height="43"
                rx="6"
                fill={
                  Math.min(3, Math.floor(p * 8)) === n ? "#f2d39b" : "#e0ecde"
                }
              />
              <T x={300 + n * 48} y={289} size={30}>
                {v}
              </T>
              <T x={300 + n * 48} y={346} size={30}>
                {"1011"[n]}
              </T>
              <g opacity={cl(p * 8 - n)}>
                <rect
                  x={280 + n * 48}
                  y="378"
                  width="41"
                  height="43"
                  rx="6"
                  fill="#d9e9d7"
                />
                <T x={300 + n * 48} y={410} size={30} color={G}>
                  {row[1][n]}
                </T>
              </g>
            </g>
          ))}
          <Line a={[278, 363]} b={[465, 363]} />
          <T x={583} y={192} size={16}>
            {i === 4 ? "草稿位已用完" : "继续从草稿落下一位"}
          </T>
          {[..."1101000"].map((v, n) => (
            <g key={n}>
              {n === i + 3 && i < 4 && (
                <rect
                  x={503 + n * 23}
                  y="210"
                  width="23"
                  height="31"
                  fill="#ead19b"
                  rx="4"
                />
              )}
              <T x={515 + n * 23} y={233} size={20}>
                {v}
              </T>
            </g>
          ))}
          <g opacity={cl((p - 0.5) * 4)}>
            <Chip
              x={565}
              y={340}
              text={i === 4 ? "001" : row[1].slice(1)}
              w={92}
            />
            {i < 4 && (
              <Chip
                x={mix(515 + (i + 3) * 23, 633, (p - 0.5) / 0.5)}
                y={mix(229, 340, (p - 0.5) / 0.5)}
                text="0"
                w={34}
                color={A}
              />
            )}
            <T x={592} y={396} size={18}>
              {i === 4 ? "最终三位余数" : "保留三位，再落 0"}
            </T>
          </g>
          <T x={365} y={518} size={24} color={G}>
            {p === 1
              ? i === 4
                ? "余数 = 001"
                : `下一轮用 ${row[2]}`
              : "还没有向链路发出数据"}
          </T>
        </>
      ) : (
        <>
          <T x={350} y={239}>
            原数据 1101 + 算出的余数 001
          </T>
          <Chip x={305} y={327} text="1101" w={115} />
          <Chip
            x={i === 5 ? mix(540, 418, p / 0.28) : 418}
            y={i === 5 ? mix(193, 327, p / 0.28) : 327}
            text="001"
            w={94}
            color={A}
          />
          <T x={361} y={402} size={23}>
            实际发送：1101001
          </T>
          <T x={366} y={495} size={18}>
            接收端必须同时拿到数据和校验位
          </T>
        </>
      )}
      {i === 5 && p >= 0.3 && (
        <Packet
          points={[
            [537, 316],
            [720, 316],
            [823, 316],
          ]}
          p={(p - 0.3) / 0.7}
          label="1101001"
        />
      )}
      {checking && (
        <Packet
          points={
            damaged
              ? [
                  [720, 316],
                  [823, 316],
                  [989, 316],
                ]
              : [
                  [823, 316],
                  [989, 316],
                ]
          }
          p={p / 0.72}
          label={damaged && p > 0.38 ? "1101000" : "1101001"}
          color={damaged && p > 0.38 ? R : G}
        />
      )}
      {damaged && p > 0.38 && (
        <Chip x={820} y={249} text="末位 1 → 0" w={143} color={R} />
      )}
      <Box x={837} y={432} w={243} h={153}>
        <T x={959} y={465} size={18}>
          B 的检错器
        </T>
        <T x={959} y={507} size={20}>
          {checking && p >= 0.98
            ? damaged
              ? "余数 001"
              : "余数 000"
            : checking && p >= 0.72
              ? "整串码字 ÷ 1011"
              : "等待完整码字"}
        </T>
        {checking && p >= 0.72 && p < 0.98 && (
          <g>
            <rect
              x="856"
              y="536"
              width="205"
              height="12"
              rx="6"
              fill="#dedfcf"
            />
            <rect
              x="856"
              y="536"
              width={205 * cl((p - 0.72) / 0.26)}
              height="12"
              rx="6"
              fill={G}
            />
            <T x={959} y={575} size={15}>
              逐位异或求余，不再补 0
            </T>
          </g>
        )}
        {checking && p >= 0.98 && (
          <g>
            <rect
              x="856"
              y="525"
              width="205"
              height="36"
              rx="7"
              fill={damaged ? "#f0c6b6" : "#c8e3cc"}
            />
            <T x={959} y={550} size={18}>
              {damaged ? "检出差错" : "本次未检出差错"}
            </T>
          </g>
        )}
      </Box>
    </>
  );
}
function Switching({ index: i, p }: ActionSceneProps) {
  const a: Pt = [160, 309],
    s: Pt = [505, 273],
    b: Pt = [935, 160],
    c: Pt = [935, 460];
  const knowsA = i > 1 || (i === 1 && p === 1),
    knowsB = i > 3 || (i === 3 && p >= 0.97);
  return (
    <>
      <Box x={330} y={65} w={355} h={538} />
      <T x={507} y={99}>
        交换机内部：边收信，边记来处
      </T>
      <Line a={a} b={s} />
      <Line a={s} b={b} />
      <Line a={s} b={c} />
      <Actor
        id="A"
        art="studentA"
        x={108}
        y={295}
        label="小安 A"
        detail="同一 VLAN"
      />
      <Actor id="S" art="switch" x={505} y={265} label="交换机 S1" size={136} />
      <Actor
        id="B"
        art="studentB"
        x={981}
        y={150}
        label="小白 B"
        detail="收到给 B 的信才收下"
      />
      <Actor
        id="C"
        art="studentC"
        x={981}
        y={452}
        label="小陈 C"
        detail="目的不是 C 就丢弃"
      />
      <Chip x={380} y={294} text="口 1" w={65} />
      <path
        d="M622 165V228"
        stroke="#aac8b8"
        strokeWidth="2"
        strokeDasharray="4 4"
      />
      <Chip x={622} y={145} text="口 2" w={65} />
      <Chip x={621} y={337} text="口 5" w={65} />
      <Box x={354} y={405} w={309} h={173} fill="#fffaf0">
        <T x={508} y={436} size={19}>
          MAC 地址表
        </T>
        <T x={508} y={470} size={17} color="#6d8273">
          源 MAC → 从哪个端口来
        </T>
        {knowsA && <Chip x={440} y={515} text="A → 1" w={116} />}{" "}
        {knowsB && <Chip x={578} y={515} text="B → 2" w={116} />}{" "}
        {!knowsA && i !== 1 && (
          <T x={508} y={519} size={18}>
            暂时为空
          </T>
        )}
      </Box>
      {i === 0 && <Packet points={[a, s]} p={p} label="A → B" />}
      {i === 1 && (
        <Chip x={mix(380, 440, p)} y={mix(294, 515, p)} text="A → 1" w={116} />
      )}
      {i === 2 && (
        <>
          <Packet points={[s, b]} p={p / 0.82} label="目的仍是 B" />
          <g opacity={p > 0.82 ? 1 - cl((p - 0.82) / 0.18) : 1}>
            <Packet points={[s, c]} p={p / 0.82} label="目的仍是 B" color={A} />
          </g>
          {p >= 0.82 && (
            <Chip x={887} y={549} text="C 丢弃副本" w={155} color={R} />
          )}
        </>
      )}
      {i === 3 && (
        <>
          {p <= 0.65 ? (
            <Packet points={[b, s]} p={p / 0.65} label="B → A" />
          ) : (
            <Chip
              x={mix(622, 578, (p - 0.65) / 0.32)}
              y={mix(216, 515, (p - 0.65) / 0.32)}
              text="B → 2"
              w={116}
            />
          )}
        </>
      )}
      {i === 4 && <Packet points={[s, a]} p={p} label="B → A" />}
      {i === 5 && <Packet points={[a, s, b]} p={p} label="A 再发给 B" />}
    </>
  );
}
function Wifi({ index: i, p }: ActionSceneProps) {
  const phone: Pt = [158, 300],
    ap: Pt = [437, 291],
    gw: Pt = [657, 291],
    dns: Pt = [972, 152],
    web: Pt = [972, 465];
  const secured = i > 2 || (i === 2 && p === 1),
    configured = i > 3 || (i === 3 && p === 1),
    gotMac = i > 4 || (i === 4 && p === 1),
    gotIp = i > 5 || (i === 5 && p === 1);
  let route: Pt[] = [],
    label = "",
    t = p;
  if (i === 0) {
    route = [ap, phone];
    label = "Classroom-WiFi";
  }
  if (i === 1) {
    route = p <= 0.5 ? [phone, ap] : [ap, phone];
    label = p <= 0.5 ? "关联请求" : "关联响应";
    t = p <= 0.5 ? p * 2 : p * 2 - 1;
  }
  if (i === 2 || i === 3) {
    const stage = p === 0 ? 0 : Math.min(3, Math.ceil(p * 4) - 1),
      out = stage % 2 === 0;
    t = p === 1 ? 1 : p * 4 - stage;
    route =
      i === 2
        ? out
          ? [ap, phone]
          : [phone, ap]
        : out
          ? [phone, ap, gw]
          : [gw, ap, phone];
    label =
      i === 2
        ? `密钥消息 ${stage + 1}`
        : ["Discover", "Offer", "Request", "ACK"][stage];
  }
  if (i >= 4 && i <= 6) {
    const peer = i === 4 ? gw : i === 5 ? dns : web;
    route =
      p <= 0.5
        ? [phone, ap, gw, ...(i === 4 ? [] : [peer])]
        : [peer, ...(i === 4 ? [] : [gw]), ap, phone];
    label =
      i === 4
        ? p <= 0.5
          ? "ARP 询问"
          : "网关 MAC"
        : i === 5
          ? p <= 0.5
            ? "网站域名"
            : "网站 IP"
          : p <= 0.5
            ? "网页请求"
            : "网页内容";
    t = p <= 0.5 ? p * 2 : p * 2 - 1;
  }
  if (i === 7) {
    route = [phone, ap, gw];
    label = "新的访问请求";
    t = p / 0.7;
  }
  return (
    <>
      <Box x={335} y={99} w={415} h={433} />
      <T x={543} y={135}>
        同一台无线路由器里的两项工作
      </T>
      <Line a={phone} b={ap} dashed />
      <Line a={ap} b={gw} />
      <Line a={gw} b={dns} color={i === 7 ? R : undefined} dashed={i === 7} />
      <Line a={gw} b={web} color={i === 7 ? R : undefined} dashed={i === 7} />
      <Actor id="P" art="phone" x={104} y={285} label="手机" size={156} />
      <Actor
        id="AP"
        art="router"
        x={437}
        y={282}
        label="AP 无线接入"
        detail="让手机加入无线网络"
        size={123}
      />
      <Actor
        id="G"
        art="networkRouter"
        x={657}
        y={282}
        label="网关 + DHCP"
        detail="提供配置、转交上游"
        size={112}
      />
      <Actor
        id="DNS"
        art="server"
        x={991}
        y={140}
        label="DNS 解析器"
        size={108}
      />
      <Actor
        id="WEB"
        art="dataCenter"
        x={991}
        y={456}
        label="网站服务器"
        size={116}
      />
      <Box x={27} y={436} w={251} h={163} fill="#fffaf0">
        <T x={152} y={468} size={19}>
          手机逐步准备好
        </T>
        <T x={152} y={502} size={17}>
          {secured ? "✓ 无线加密链路" : "无线链路：尚未就绪"}
        </T>
        <T x={152} y={532} size={17}>
          {configured ? "✓ IP、网关、DNS" : "IP 配置：还没有"}
        </T>
        <T x={152} y={562} size={17}>
          {gotMac ? "✓ 已知网关 MAC" : "下一站 MAC：待查询"}
        </T>
        <T x={152} y={588} size={16}>
          {gotIp ? "✓ 已知网站 IP" : "网站 IP：待解析"}
        </T>
      </Box>
      <T x={543} y={460} size={18}>
        {i === 7
          ? "Wi-Fi 仍连接；WAN 外部链路中断"
          : i === 6
            ? "网页要从远端网站一路返回手机"
            : i === 5
              ? "DNS 请求和回答也必须经过网关"
              : i < 3
                ? "先把无线这一段连好"
                : "无线连好之后，再完成地址配置"}
      </T>
      {i === 0 && (
        <g opacity={cl(p)}>
          <path
            d={`M260 ${270 - p * 25}q-35 30 0 60`}
            fill="none"
            stroke="#76a997"
            strokeWidth="4"
          />
        </g>
      )}
      {route.length > 1 && (
        <Packet points={route} p={t} label={label} color={i === 7 ? A : G} />
      )}
      {i === 2 && (
        <g transform="translate(281 203)">
          <path
            d={
              secured
                ? "M-14 0v-15a14 14 0 0 1 28 0v15"
                : "M-14 0v-15a14 14 0 0 1 28 0"
            }
            fill="none"
            stroke={secured ? G : A}
            strokeWidth="5"
          />
          <rect x="-20" width="40" height="28" rx="5" fill={secured ? G : A} />
        </g>
      )}
      {i === 6 && p === 1 && <Chip x={111} y={203} text="页面已显示" w={135} />}
      {i === 7 && (
        <>
          <path
            d="M812 204l23 23m0-23l-23 23M812 372l23 23m0-23l-23 23"
            stroke={R}
            strokeWidth="5"
          />
          {p >= 0.7 && (
            <Chip x={650} y={400} text="等待外网响应" w={183} color={R} />
          )}
        </>
      )}
    </>
  );
}
function Vlan({ index: i, p }: ActionSceneProps) {
  const a: Pt = [153, 150],
    c: Pt = [153, 461],
    s1: Pt = [364, 301],
    s2: Pt = [709, 301],
    b: Pt = [940, 150],
    d: Pt = [940, 461];
  const moved = i > 2 || (i === 2 && p >= 0.4),
    connected = i >= 3;
  let points: Pt[] | null = null,
    local = p,
    label = "广播",
    color = G;
  if (i === 1) {
    if (p < 0.3) {
      points = [a, s1];
      local = p / 0.3;
    } else {
      const control: Pt = [(s1[0] + b[0]) / 2, (s1[1] + b[1]) / 2 - 182];
      points = Array.from({ length: 25 }, (_, n) => {
        const t = n / 24;
        return [
          (1 - t) ** 2 * s1[0] + 2 * (1 - t) * t * control[0] + t ** 2 * b[0],
          (1 - t) ** 2 * s1[1] + 2 * (1 - t) * t * control[1] + t ** 2 * b[1],
        ] as Pt;
      });
      local = (p - 0.3) / 0.7;
    }
  }
  if (i === 2 && p > 0.4) {
    points = [a, s1];
    local = (p - 0.4) / 0.6;
  }
  if (i === 3 || i === 4) {
    const from = i === 3 ? a : c,
      to = i === 3 ? b : d;
    color = i === 3 ? G : A;
    if (p <= 0.28) {
      points = [from, s1];
      local = p / 0.28;
    } else if (p <= 0.72) {
      points = [s1, s2];
      local = (p - 0.28) / 0.44;
      label = i === 3 ? "VID 10" : "VID 20";
    } else {
      points = [s2, to];
      local = (p - 0.72) / 0.28;
    }
  }
  if (i === 5) {
    points = [c, s1];
    local = p / 0.7;
    color = A;
    label = "VLAN 20";
  }
  return (
    <>
      <T x={550} y={46}>
        同一条 Trunk，分别承载两个广播域
      </T>
      <Line a={a} b={s1} color="#81b9a4" />
      <Line a={c} b={s1} color="#ceb17c" />
      {!moved && <Line a={s1} b={b} bend={-182} />}
      <Line a={s2} b={d} color="#ceb17c" />
      {moved && <Line a={s2} b={b} color="#81b9a4" />}
      <Line
        a={s1}
        b={s2}
        dashed={!connected}
        color={connected ? "#82a99b" : "#d4d9ca"}
      />
      <Actor id="A" art="studentA" x={101} y={137} label="A · VLAN 10" />
      <Actor id="C" art="studentC" x={101} y={455} label="C · VLAN 20" />
      <Actor
        id="S1"
        art="switch"
        x={364}
        y={296}
        label="交换机 S1"
        size={126}
      />
      <Actor
        id="S2"
        art="switch"
        x={709}
        y={296}
        label="交换机 S2"
        size={126}
      />
      <Actor
        id="B"
        art="studentB"
        x={991}
        y={137}
        label="B · VLAN 10"
        detail={moved ? "已接到 S2" : "开始接在 S1"}
      />
      <Actor id="D" art="server" x={991} y={455} label="D · VLAN 20" />
      <Box x={262} y={429} w={205} h={122}>
        <T x={365} y={461} size={18}>
          S1 的接入口分班
        </T>
        <T x={365} y={495} size={18} color={G}>
          A → VLAN 10
        </T>
        <T x={365} y={526} size={18} color={A}>
          C → VLAN 20
        </T>
      </Box>
      <Box x={605} y={429} w={205} h={122}>
        <T x={708} y={461} size={18}>
          S2 的接入口分班
        </T>
        <T x={708} y={495} size={18} color={G}>
          B → VLAN 10
        </T>
        <T x={708} y={526} size={18} color={A}>
          D → VLAN 20
        </T>
      </Box>
      <T x={542} y={connected ? 185 : 360} size={18}>
        {connected ? "Trunk 允许列表" : "两交换机之间尚未接通"}
      </T>
      {connected && (
        <Chip
          x={541}
          y={218}
          text={i === 5 ? "只允许 10" : "允许 10、20"}
          w={177}
          color={i === 5 ? R : G}
        />
      )}
      {i === 0 && (
        <>
          <Chip x={mix(130, 345, p)} y={mix(166, 235, p)} text="VLAN 10" />
          <Chip
            x={mix(130, 345, p)}
            y={mix(455, 358, p)}
            text="VLAN 20"
            color={A}
          />
        </>
      )}
      {i === 2 && p <= 0.4 && (
        <g
          transform={`translate(${mix(s1[0], s2[0], p / 0.4)},${mix(s1[1], s2[1], p / 0.4)})`}
        >
          <ArtSprite art="plug" x={-30} y={-35} w={60} h={60} />
          <Chip x={0} y={44} text="把 B 的线改接 S2" w={190} color={A} />
        </g>
      )}
      {points && (
        <Packet points={points} p={local} label={label} color={color} />
      )}
      {i === 2 && p > 0.8 && (
        <Chip x={538} y={353} text="断在两交换机之间" w={213} color={R} />
      )}
      {i === 5 && p >= 0.7 && (
        <>
          <path
            d="M432 278V324"
            stroke={R}
            strokeWidth={4 + 6 * cl((p - 0.7) / 0.3)}
          />
          <Chip x={534} y={353} text="VLAN 20 被挡住" w={207} color={R} />
        </>
      )}
      <T x={550} y={600} size={19}>
        {i <= 1
          ? "广播只在所属 VLAN 内传播"
          : i === 2
            ? "同一个 VLAN 号，还需要真正连通"
            : i === 5
              ? "允许列表可以只影响某个 VLAN"
              : "标签出现在 Trunk 上，普通接入口交付时去掉"}
      </T>
    </>
  );
}
function Stp({ index: i, p }: ActionSceneProps) {
  const a: Pt = [132, 352],
    s2: Pt = [294, 352],
    s1: Pt = [550, 143],
    s3: Pt = [806, 352],
    b: Pt = [968, 352];
  const cut = i > 4 || (i === 4 && p >= 0.15),
    blocked = (i === 2 && p >= 0.8) || i === 3 || (i === 4 && p < 0.86);
  return (
    <>
      <T x={550} y={38}>
        有备用连接，也要让普通帧沿无环路径前进
      </T>
      <Line a={a} b={s2} />
      <Line a={s2} b={s1} />
      <Line a={s1} b={s3} dashed={cut} color={cut ? R : undefined} />
      <Line a={s3} b={b} />
      <Line
        a={s2}
        b={s3}
        dashed={i === 0 || blocked}
        color={i === 0 ? "#e0e2d6" : blocked ? "#bbae8b" : undefined}
      />
      <Actor id="A" art="studentA" x={81} y={342} label="电脑 A" size={95} />
      <Actor id="S2" art="switch" x={294} y={348} label="S2" size={110} />
      <Actor
        id="S1"
        art="switch"
        x={550}
        y={137}
        label={i > 2 || (i === 2 && p >= 0.22) ? "S1 · 根桥" : "S1"}
        detail="本例桥 ID 最小"
        size={116}
      />
      <Actor id="S3" art="switch" x={806} y={348} label="S3" size={110} />
      <Actor id="B" art="studentB" x={1019} y={342} label="电脑 B" size={95} />
      <T x={550} y={448} size={17}>
        {i === 0
          ? "备用连接尚未接入"
          : blocked
            ? "网线还在，S3 的端口阻塞普通帧"
            : "两交换机之间的备用连接"}
      </T>
      {blocked && <Chip x={748} y={388} text="阻塞" color={A} w={85} />}
      <Box x={365} y={479} w={371} h={118}>
        <T x={551} y={514} size={20}>
          当前网络状态
        </T>
        <T x={551} y={554} size={18}>
          {i === 0
            ? "唯一通路"
            : i === 1
              ? "STP 关闭，广播又回到了原处"
              : i === 2
                ? p < 0.8
                  ? p <= 0.22
                    ? "比较桥 ID，S1 最小所以当根桥"
                    : p <= 0.5
                      ? "S2、S3 到根各走 1 条链路"
                      : "到根开销相同，再比较桥 ID"
                  : "选好树，备用口等候"
                : i === 3
                  ? "沿树转发，备用线不搬普通帧"
                  : i === 4
                    ? p < 0.15
                      ? "正常链路即将发生故障"
                      : p < 0.86
                        ? "先检测，再等待收敛"
                        : "收敛完成，备用口开始转发"
                    : "新数据改走 S2 → S3"}
        </T>
      </Box>
      {(i === 0 || i === 3) && (
        <Packet points={[a, s2, s1, s3, b]} p={p} label="A → B" />
      )}
      {i === 1 && (
        <>
          {p < 0.12 ? (
            <Packet points={[a, s2]} p={p / 0.12} label="广播" />
          ) : (
            <>
              <Packet
                points={[s2, s1, s3, s2]}
                p={(p - 0.12) / 0.88}
                label="广播副本 1"
              />
              <Packet
                points={[s2, s3, s1, s2]}
                p={(p - 0.12) / 0.88}
                label="广播副本 2"
                color={A}
              />
              {p >= 0.43 && p <= 0.7 && (
                <Packet
                  points={[s3, b]}
                  p={(p - 0.43) / 0.27}
                  label="又一份广播"
                  color={A}
                />
              )}
            </>
          )}
        </>
      )}
      {i === 2 && p <= 0.8 && (
        <>
          {p <= 0.22 ? (
            <>
              <Packet points={[s2, s1]} p={p / 0.22} label="BPDU" />
              <Packet points={[s3, s1]} p={p / 0.22} label="BPDU" color={A} />
            </>
          ) : p <= 0.5 ? (
            <>
              <Packet
                points={[s1, s2]}
                p={(p - 0.22) / 0.28}
                label="根的信息"
              />
              <Packet
                points={[s1, s3]}
                p={(p - 0.22) / 0.28}
                label="根的信息"
                color={A}
              />
            </>
          ) : (
            <Packet
              points={p <= 0.65 ? [s2, s3] : [s3, s2]}
              p={p <= 0.65 ? (p - 0.5) / 0.15 : (p - 0.65) / 0.15}
              label="BPDU · 比较根路径"
              color={A}
            />
          )}
        </>
      )}
      {i === 2 && p >= 0.8 && (
        <circle
          cx="748"
          cy="352"
          r={mix(7, 25, (p - 0.8) / 0.2)}
          fill="none"
          stroke={A}
          strokeWidth="4"
        />
      )}
      {cut && (
        <path d="M671 230l25 26m0-26l-25 26" stroke={R} strokeWidth="5" />
      )}
      {i === 4 && p >= 0.15 && p < 0.86 && (
        <ProgressRing x={551} y={401} p={(p - 0.15) / 0.71} />
      )}
      {i === 4 && p >= 0.86 && (
        <circle
          cx="748"
          cy="352"
          r={mix(25, 8, (p - 0.86) / 0.14)}
          fill="none"
          stroke={G}
          strokeWidth="5"
        />
      )}
      {i === 5 && <Packet points={[a, s2, s3, b]} p={p} label="新数据 A → B" />}
      <T x={550} y={631} size={17}>
        本例每条链路 Cost = 1；桥 ID：S1 &lt; S2 &lt; S3
      </T>
    </>
  );
}
function Channel({ index: i, p }: ActionSceneProps) {
  const a: Pt = [154, 167],
    b: Pt = [154, 459],
    s1: Pt = [350, 312],
    s2: Pt = [808, 312],
    d: Pt = [980, 312];
  const route = (who: "A" | "B", member: number): Pt[] => [
    who === "A" ? a : b,
    s1,
    [426, member === 1 ? 230 : 386],
    [731, member === 1 ? 230 : 386],
    s2,
    d,
  ];
  const failed = i === 5 && p >= 0.14;
  return (
    <>
      <T x={553} y={45}>
        同一组成员组成 Po1，让多组通信分担线路
      </T>
      <Line a={a} b={s1} />
      <Line a={b} b={s1} />
      <Line a={s2} b={d} />
      {[230, 386].map((y, n) => (
        <g key={y}>
          <Line a={s1} b={[426, y]} />
          <Line
            a={[426, y]}
            b={[731, y]}
            dashed={n === 0 ? failed : i === 0}
            color={n === 0 && failed ? R : undefined}
          />
          <Line a={[731, y]} b={s2} />
          <T x={579} y={y + 30} size={17}>
            成员 {n + 1} · 100 Mbit/s
          </T>
        </g>
      ))}
      <Actor id="A" art="studentA" x={102} y={152} label="电脑 A" />
      <Actor id="B" art="studentB" x={102} y={447} label="电脑 B" />
      <Actor
        id="S1"
        art="switch"
        x={350}
        y={306}
        label="交换机 S1"
        size={109}
      />
      <Actor
        id="S2"
        art="switch"
        x={808}
        y={306}
        label="交换机 S2"
        size={109}
      />
      <Actor
        id="D"
        art="server"
        x={1022}
        y={303}
        label="共同的服务器 D"
        size={103}
      />
      {i >= 1 && (
        <rect
          x="409"
          y="179"
          width="341"
          height="258"
          rx="24"
          fill="none"
          stroke={G}
          strokeWidth="3"
          strokeDasharray="10 6"
          opacity={i === 1 ? cl(p * 2) : 1}
        />
      )}
      <T x={579} y={150} size={22}>
        {i === 0
          ? "两条独立链路"
          : i === 1 && p < 1
            ? "两端协商，正在编队"
            : "Po1 · 一个逻辑接口"}
      </T>
      <Box x={266} y={488} w={612} h={113}>
        <T x={572} y={522} size={19}>
          {i <= 1
            ? "成员配置必须匹配，两端才能组成通道"
            : i === 4
              ? "改为只看目的 MAC，A 和 B 本例都选成员 1"
              : "本例按源 MAC 分配：A 用成员 1，B 用成员 2"}
        </T>
        <T x={572} y={562} size={19} color={failed ? R : G}>
          {failed
            ? "成员 1 退出：检测后重选，总可用容量降为 100 Mbit/s"
            : i === 0
              ? "STP 阻塞一条，普通数据只走另一条"
              : "总容量可供多组流量分享；单组通常只占一条成员"}
        </T>
      </Box>
      {i === 0 && <Packet points={route("A", 1)} p={p} label="A1" />}
      {i === 1 && p < 1 && (
        <>
          {[230, 386].map((y, n) => (
            <Packet
              key={y}
              points={
                p <= 0.5
                  ? [s1, [426, y], [731, y], s2]
                  : [s2, [731, y], [426, y], s1]
              }
              p={p <= 0.5 ? p * 2 : p * 2 - 1}
              label="LACP · 协商"
              color={n ? A : G}
            />
          ))}
        </>
      )}
      {i === 2 && (
        <>
          <Packet points={route("A", 1)} p={p / 0.86} label="A1" />
          {p >= 0.14 && (
            <Packet
              points={route("B", 2)}
              p={(p - 0.14) / 0.86}
              label="B1"
              color={A}
            />
          )}
        </>
      )}
      {i === 3 && (
        <>
          {p <= 0.62 && (
            <Packet points={route("A", 1)} p={p / 0.62} label="A2" />
          )}
          {p >= 0.38 && (
            <Packet points={route("A", 1)} p={(p - 0.38) / 0.62} label="A3" />
          )}
          <T x={953} y={453} size={16}>
            A1 已到，A2、A3 依次来
          </T>
        </>
      )}
      {i === 4 && (
        <>
          <Packet points={route("A", 1)} p={p / 0.86} label="A → D" />
          {p >= 0.14 && (
            <Packet
              points={route("B", 1)}
              p={(p - 0.14) / 0.86}
              label="B → D"
              color={A}
            />
          )}
        </>
      )}
      {failed && (
        <path d="M562 216l25 26m0-26l-25 26" stroke={R} strokeWidth="5" />
      )}
      {i === 5 &&
        (p < 0.45 ? (
          <ProgressRing x={578} y={309} p={p / 0.45} />
        ) : (
          <Packet
            points={route("A", 2)}
            p={(p - 0.45) / 0.55}
            label="新的 A4"
          />
        ))}
    </>
  );
}
const scenes: Record<string, (props: ActionSceneProps) => ReactNode> = {
  "ethernet/frame": Frame,
  "ethernet/crc": Crc,
  "switching/learning": Switching,
  "wifi/connect": Wifi,
  "vlan/isolation": Vlan,
  "stp/tree": Stp,
  "etherchannel/bundle": Channel,
};
export default function LinkUnifiedScene(props: ActionSceneProps) {
  const Scene = scenes[props.lessonKey];
  return (
    <svg
      viewBox="0 0 1100 650"
      data-unified-scene={props.lessonKey}
      role="img"
      aria-label="完整链路场景中的逐步演示"
    >
      <rect width="1100" height="650" rx="16" fill="#fbf9ee" />
      <Scene {...props} />
    </svg>
  );
}
