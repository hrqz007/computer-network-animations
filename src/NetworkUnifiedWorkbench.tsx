import {
  Actor,
  Attach,
  BitRow,
  C,
  Label,
  Panel,
  portion,
} from "./NetworkUnifiedPrimitives";
import type { ActionSceneProps } from "./actionTypes";

export function NetworkUnifiedWorkbench({
  lessonKey,
  index: i,
  p,
}: ActionSceneProps) {
  if (lessonKey === "ipv4/same-network") return <SameNetwork index={i} p={p} />;
  if (lessonKey === "ipv4/division") return <Division index={i} p={p} />;
  if (lessonKey === "ipv6/address") return <V6 index={i} p={p} />;
  const ip =
    lessonKey === "ipv4/address" || lessonKey === "ipv4/mask"
      ? "192.168.1.10"
      : "192.168.10.108/27";
  return (
    <g>
      <rect x="36" y="138" width="1028" height="440" rx="30" fill="#f1efdf" />
      <Actor
        id="A"
        x={160}
        y={298}
        art="laptop"
        name="小安的网卡设置"
        detail={ip}
        size={145}
        active
      />
      <Attach from={{ x: 235, y: 295 }} x={330} y={295} />
      <rect
        x="330"
        y="115"
        width="700"
        height="465"
        rx="21"
        fill={C.paper}
        stroke="#b9c9b4"
        strokeWidth="2"
      />
      <Label x={680} y={153} size={22}>
        把网卡里的数字，展开来看
      </Label>
      {lessonKey === "ipv4/address" && <Address index={i} p={p} />}
      {lessonKey === "ipv4/mask" && <Mask index={i} p={p} />}
      {lessonKey === "ipv4/and" && <And index={i} p={p} />}
      {lessonKey === "ipv4/range" && <Range index={i} p={p} />}
      <Label x={160} y={450} size={18} color={C.muted}>
        这是本机计算
      </Label>
      <Label x={160} y={478} size={18} color={C.muted}>
        还没有发送报文
      </Label>
    </g>
  );
}
function Address({ index: i, p }: { index: number; p: number }) {
  const bits = i === 4 ? "11000000" : i === 3 ? "11111111" : "00001010";
  const reveal = i === 1 ? [4] : i === 2 ? [4, 6] : [...Array(8).keys()];
  return (
    <g>
      {["192", "168", "1", "10"].map((s, j) => (
        <g
          key={s}
          transform={`translate(${402 + j * 150} ${205 + (i === 0 ? 25 * (1 - portion(p, j * 0.15, j * 0.15 + 0.4)) : 0)})`}
        >
          <rect
            x="-42"
            y="-28"
            width="84"
            height="54"
            rx="11"
            fill={j === (i === 4 ? 0 : 3) ? "#d9e9dd" : "#eeeada"}
            stroke={C.teal}
          />
          <Label x={0} y={8} size={26}>
            {s}
          </Label>
          <Label x={0} y={57} size={16}>
            8 位
          </Label>
        </g>
      ))}
      <path
        d={`M${i === 4 ? 402 : 852} 270L${i === 4 ? 465 : 770} 303`}
        stroke={C.teal}
        strokeWidth="3"
      />
      {[128, 64, 32, 16, 8, 4, 2, 1].map((v, j) => {
        const on =
          bits[j] === "1" &&
          reveal.includes(j) &&
          p > (i === 1 || i === 2 ? 0.25 : j * 0.075);
        return (
          <g key={j}>
            <Label x={395 + j * 77} y={330} size={18} color={C.muted}>
              {v}
            </Label>
            <rect
              x={365 + j * 77}
              y="345"
              width="60"
              height="65"
              rx="10"
              fill={on ? C.teal : "#e9e8dc"}
              stroke={C.teal}
            />
            <Label
              x={395 + j * 77}
              y={389}
              size={29}
              color={on ? "white" : C.muted}
            >
              {on ? 1 : 0}
            </Label>
            <circle
              cx={395 + j * 77}
              cy={428}
              r={on ? 8 : 4}
              fill={on ? C.gold : "#c4cabe"}
            />
          </g>
        );
      })}
      <Label x={680} y={490} size={26}>
        {i === 4
          ? "128 + 64 = 192"
          : i === 3
            ? "128 + 64 + … + 2 + 1 = 255"
            : i === 1
              ? "先找 8：10 − 8 = 2"
              : "8 + 2 = 10"}
      </Label>
      <Label x={680} y={535} size={18} color={C.muted}>
        四个十进制数，是同一串 32 位的易读写法
      </Label>
    </g>
  );
}
function Mask({ index: i, p }: { index: number; p: number }) {
  const count = i < 2 ? 24 : i === 2 ? 25 : 26,
    prev = i < 2 ? 0 : count - 1;
  const boundary = prev + (count - prev) * portion(p, 0.05, 0.85);
  return (
    <g>
      <Label x={680} y={210} size={26}>
        /{count}：前 {count} 位固定为网络部分
      </Label>
      {[...Array(32).keys()].map((j) => (
        <g key={j}>
          <rect
            x={362 + j * 20}
            y="260"
            width="17"
            height="63"
            rx="3"
            fill={j < boundary ? C.teal : "#e3d8ba"}
          />
          <Label
            x={370 + j * 20}
            y={300}
            size={15}
            color={j < boundary ? "white" : C.ink}
          >
            {j < boundary ? 1 : 0}
          </Label>
        </g>
      ))}
      <path
        d={`M${362 + boundary * 20} 245V340`}
        stroke={C.red}
        strokeWidth="4"
      />
      {["255", "255", "255", i < 2 ? "0" : i === 2 ? "128" : "192"].map(
        (n, j) => (
          <Label key={j} x={440 + 160 * j} y={380} size={26}>
            {n}
          </Label>
        ),
      )}
      <BitRow
        x={490}
        y={442}
        bits={i < 2 ? "00000000" : i === 2 ? "10000000" : "11000000"}
        network={count - 24}
        p={p}
        cell={55}
        heading="只放大第四组：边界往右移动一位"
      />
      <Label x={680} y={541} size={20}>
        网络 {count} 位　│　主机 {32 - count} 位
      </Label>
    </g>
  );
}
function And({ index: i, p }: { index: number; p: number }) {
  const selected =
    i === 0
      ? 0
      : i === 1
        ? 1 + Math.min(1, Math.floor(p * 2))
        : i === 2
          ? 3 + Math.min(4, Math.floor(p * 5))
          : -1;
  return (
    <g>
      <Label x={680} y={199} size={22}>
        前 24 位不变，只计算最后 8 位
      </Label>
      <BitRow
        x={530}
        y={250}
        bits="01101100"
        network={3}
        selected={selected}
        heading="IP 的 .108"
        cell={55}
      />
      <BitRow
        x={530}
        y={340}
        bits="11100000"
        network={3}
        selected={selected}
        heading="掩码的 .224（/27）"
        cell={55}
      />
      {[...Array(8).keys()].map((j) => (
        <path
          key={j}
          d={`M${555 + j * 55} 390V${405 + portion(p) * 24}`}
          stroke={j < 3 ? C.teal : C.gold}
          strokeWidth="3"
        />
      ))}
      <Label x={435} y={371} size={28}>
        AND
      </Label>
      <BitRow
        x={530}
        y={445}
        bits={
          i === 0
            ? "0·······"
            : i === 1
              ? "011·····"
              : i === 2
                ? "011" +
                  "0".repeat(Math.min(5, Math.floor(p * 5) + 1)) +
                  "·".repeat(Math.max(0, 4 - Math.floor(p * 5)))
                : "01100000"
        }
        network={3}
        selected={selected}
        p={1}
        cell={55}
      />
      <Label x={680} y={539} size={23}>
        {i >= 4
          ? "网络地址 = 192.168.10.96"
          : i >= 3
            ? "64 + 32 = 96"
            : "掩码为 1 就保留，为 0 就清零"}
      </Label>
    </g>
  );
}
function Range({ index: i, p }: { index: number; p: number }) {
  const end =
    i === 0
      ? Math.round(12 * (1 - p))
      : i === 1
        ? Math.floor(31 * p)
        : i === 2
          ? Math.floor(30 * p)
          : i === 3
            ? 31
            : Math.floor(31 * p);
  return (
    <g>
      <Label x={680} y={202} size={23}>
        {i === 4
          ? "同一个 .127，角色取决于掩码"
          : "192.168.10.108/27 所在的 32 个地址"}
      </Label>
      {[...Array(32).keys()].map((j) => {
        const x = 370 + (j % 8) * 79,
          y = 253 + Math.floor(j / 8) * 55;
        return (
          <g key={j}>
            <rect
              x={x}
              y={y}
              width="70"
              height="43"
              rx="6"
              fill={
                j === 0 || j === 31
                  ? "#ead8bb"
                  : j <= end
                    ? "#d6eadc"
                    : "#f2f1e9"
              }
              stroke={j === end ? C.red : C.line}
              strokeWidth={j === end ? 3 : 1}
            />
            <Label x={x + 35} y={y + 28} size={18}>
              .{96 + j}
            </Label>
          </g>
        );
      })}
      <rect
        x={370 + (Math.min(end, 31) % 8) * 79}
        y={243 + Math.floor(Math.min(end, 31) / 8) * 55}
        width="70"
        height="5"
        fill={C.teal}
      />
      {i === 3 && (
        <g transform={`translate(${900 - portion(p) * 310} 471)`}>
          <rect width="190" height="27" rx="6" fill={C.teal} />
          <Label x={95} y={20} size={17} color="white">
            011|11111 → 100|00000
          </Label>
        </g>
      )}
      <Label x={680} y={520} size={22}>
        {
          [
            "主机位全 0：.96 是网络号",
            "主机位全 1：.127 是广播地址",
            ".97 ～ .126：30 个可用主机地址",
            "下一块从 .128 开始，已经换了网络前缀",
            "/25 中是广播；/24 中可以分给主机",
          ][i]
        }
      </Label>
    </g>
  );
}
function SameNetwork({ index: i, p }: { index: number; p: number }) {
  const changed = i >= 3,
    q = portion(p, 0.15, 0.8);
  return (
    <g>
      <path d="M155 245H540H945" stroke={C.line} strokeWidth="5" />
      <Actor
        id="A"
        x={155}
        y={245}
        art="laptop"
        name="发送方 A"
        detail="192.168.1.10"
        active
        size={110}
      />
      <Actor
        id="S"
        x={540}
        y={245}
        art="switch"
        name="同一台交换机"
        size={100}
      />
      <Actor
        id="D"
        x={945}
        y={245}
        art="server"
        name="目的主机 D"
        detail="192.168.1.200"
        size={110}
      />
      <Attach from={{ x: 155, y: 320 }} x={190} y={380} />
      <Panel
        x={55}
        y={380}
        w={990}
        title={`A 的本地判断台 · 统一使用 A 自己的 /${changed ? 25 : 24} 掩码`}
        rows={[
          `自己的 IP　192.168.1.10　AND 掩码 → 192.168.1.0`,
          `目的 IP　192.168.1.200　AND 同一掩码 → 192.168.1.${changed ? 128 : 0}`,
          changed
            ? "结果不同：必须寻找可用网关，物理接在一起也不够"
            : "结果相同：下一跳就是 D，下一步应查询 D 的 MAC",
        ]}
        active={i === 0 ? 0 : i === 1 ? 1 : 2}
        p={p}
      />
      <path
        d={`M${changed ? 680 : 680 - 140 * q} 489L${changed ? 680 + 140 * q : 680} 489`}
        stroke={changed ? C.red : C.teal}
        strokeWidth="6"
      />
      <Label x={540} y={150} size={25}>
        {changed ? "线没动，A 的掩码变了" : "先判断目的地址是否和自己同网"}
      </Label>
    </g>
  );
}
function Division({ index: i, p }: { index: number; p: number }) {
  const count = i === 0 ? 2 : 4;
  return (
    <g>
      <Actor
        id="planner"
        x={115}
        y={185}
        art="notebook"
        name="地址规划工作台"
        size={110}
      />
      <Label x={650} y={160} size={28}>
        192.168.1.0/24 · 共 256 个地址
      </Label>
      <rect
        x="280"
        y="200"
        width="750"
        height="70"
        rx="9"
        fill="#dce9dc"
        stroke={C.teal}
      />
      {[...Array(count - 1).keys()].map((j) => (
        <path
          key={j}
          d={`M${280 + ((j + 1) * 750) / count} 190V${190 + 92 * portion(p, j * 0.15, j * 0.15 + 0.5)}`}
          stroke={C.red}
          strokeWidth="4"
        />
      ))}
      {[...Array(4).keys()].map((j) => {
        const x = 170 + j * 250,
          reveal = i > 0 ? portion(p, j * 0.12, j * 0.12 + 0.45) : 0;
        return (
          <g key={j}>
            <path
              d={`M${374 + j * 187.5} 273L${x} ${305 + reveal * 55}`}
              stroke={C.teal}
              strokeWidth="2"
              opacity={reveal}
            />
            <rect
              x={x - 106}
              y={360 - 20 * (1 - reveal)}
              width="212"
              height="95"
              rx="13"
              fill={C.paper}
              stroke={C.teal}
              opacity={i > 0 ? 0.35 + 0.65 * reveal : 0.3}
            />
            <Label x={x} y={394} size={21}>
              .{j * 64} /26
            </Label>
            <Label x={x} y={425} size={17}>
              {i >= 3 ? `.${j * 64 + 1} ～ .${j * 64 + 62}` : "每块 64 个地址"}
            </Label>
            <Actor
              id={`L${j + 1}`}
              x={x}
              y={520}
              art="laptop"
              name={`实验室 ${j + 1}`}
              detail={i === 4 ? "需要 60，可用 62 ✓" : "规划配额，尚未通信"}
              size={70}
            />
          </g>
        );
      })}
    </g>
  );
}
function V6({ index: i, p }: { index: number; p: number }) {
  const groups =
    i === 0
      ? ["2001", "0db8", "0010", "0001", "0000", "0000", "0000", "000a"]
      : ["2001", "db8", "10", "1", "0", "0", "0", "a"];
  const compressed = i === 2 || i === 3,
    q = compressed ? (i === 2 ? portion(p) : 1 - portion(p)) : 0;
  return (
    <g>
      <Actor
        id="A"
        x={120}
        y={290}
        art="laptop"
        name="接口 A"
        detail="只改写法，不改地址"
        size={130}
        active
      />
      <Attach from={{ x: 185, y: 290 }} x={260} y={290} />
      <rect
        x="260"
        y="125"
        width="805"
        height="445"
        rx="24"
        fill={C.paper}
        stroke={C.teal}
      />
      <Label x={660} y={168} size={24}>
        IPv6 地址书写工作台
      </Label>
      {groups.map((g, j) => (
        <g
          key={j}
          opacity={j >= 4 && j < 7 ? 1 - q * 0.9 : 1}
          transform={`translate(${302 + j * 94 - (j >= 4 ? q * (j - 4) * 57 : 0)} 247)`}
        >
          <rect
            x="-30"
            y="-30"
            width={
              i === 1
                ? 84 -
                  (4 - g.length) * 12 * portion(p, j * 0.06, j * 0.06 + 0.45)
                : 84
            }
            height="57"
            rx="9"
            fill={i >= 6 && j < 4 ? "#d7eadc" : "#f0e5cc"}
            stroke={C.teal}
          />
          <Label x={12} y={7} size={20}>
            {i === 1 && p < j * 0.06 + 0.25
              ? [
                  "2001",
                  "0db8",
                  "0010",
                  "0001",
                  "0000",
                  "0000",
                  "0000",
                  "000a",
                ][j]
              : g}
          </Label>
          <Label x={12} y={60} size={15}>
            16 位
          </Label>
        </g>
      ))}
      {compressed && (
        <Label x={704} y={254} size={32} color={C.red}>
          {q > 0.3 ? "::" : ""}
        </Label>
      )}
      {i === 6 && (
        <path d={`M666 200V${200 + p * 130}`} stroke={C.red} strokeWidth="4" />
      )}
      {i === 7 && (
        <BitRow
          x={540}
          y={325}
          bits="0000000000000001"
          network={12}
          p={p}
          cell={30}
          heading="/60：第四组仅前 12 位属于前缀"
        />
      )}
      <Panel
        x={292}
        y={i === 7 ? 407 : 350}
        w={740}
        title={
          [
            "8 组 × 16 位 = 128 位",
            "去掉每组开头的 0",
            "把连续全 0 组收成一个 ::",
            "按总共八组，还原省掉的部分",
            "用组数检查写法是否有效",
            "选最长的一串零组，长度相同选左边",
            "比较前 64 位：看前四组",
            "前缀边界也能切在某一组中间",
            "命令显示缩写，也能恢复完整地址",
          ][i]
        }
        rows={
          [
            ["十六进制 a = 十进制 10", "每组最多四个十六进制字符"],
            ["0800 → 800；中间和末尾的 0 不能删", "000a → a，数值仍然相同"],
            ["2001:db8:10:1:0:0:0:a", "→ 2001:db8:10:1::a"],
            ["可见 5 组，还缺 3 组", ":: 在这里恰好补三个 0000"],
            [
              "2001::10::a ×（有两个 ::）",
              "2001:db8:10:1::g ×（g 不是十六进制）",
            ],
            ["最长连续零组只压缩一次", "单独一个 0 推荐保留"],
            [
              "A ...:1::a 与 B ...:1::b 前四组相同",
              "换成 ...:2::b，就不再同一个 /64",
            ],
            [
              "第四组 0001 → 网络位清主机位后 0000",
              "一个 /60 内可划出 16 个 /64",
            ],
            [
              "2001:db8:10:1::a ↔ 八组完整写法",
              ":: 是未指定地址；::1 是本机环回",
            ],
          ][i]
        }
        active={Math.min(1, Math.floor(p * 2))}
        p={p}
      />
    </g>
  );
}
