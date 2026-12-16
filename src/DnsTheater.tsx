import { useId } from "react";
import { ArtSprite } from "./StoryArt";
import type { ArtId } from "./storyArtData";
import { dnsTheaterFrame } from "./dnsTheaterModel";
import type { DnsActor, DnsFlight } from "./dnsTheaterModel";
import "./dnsTheater.css";

type Point = { x: number; y: number };
type Curve = [Point, Point, Point];
const point = (x: number, y: number): Point => ({ x, y });
const curves: Record<string, Curve> = {
  "url-a": [point(244, 48), point(245, 150), point(120, 286)],
  "a-resolver": [point(190, 210), point(290, 235), point(425, 264)],
  "b-resolver": [point(190, 380), point(295, 355), point(425, 294)],
  "resolver-root": [point(535, 244), point(735, 110), point(925, 124)],
  "resolver-tld": [point(535, 280), point(735, 286), point(925, 300)],
  "resolver-auth": [point(535, 312), point(735, 355), point(925, 480)],
  "resolver-cache": [point(480, 334), point(480, 390), point(480, 493)],
  "a-web": [point(63, 216), point(-12, 389), point(64, 553)],
};
const clamp = (n: number) => Math.max(0, Math.min(1, n));
function curve(from: DnsActor, to: DnsActor): Curve {
  const direct = curves[from + "-" + to];
  if (direct) return direct;
  const opposite = curves[to + "-" + from];
  return [opposite[2], opposite[1], opposite[0]];
}
function xy(c: Curve, t: number): Point {
  return {
    x: (1 - t) ** 2 * c[0].x + 2 * (1 - t) * t * c[1].x + t * t * c[2].x,
    y: (1 - t) ** 2 * c[0].y + 2 * (1 - t) * t * c[1].y + t * t * c[2].y,
  };
}
function path(c: Curve) {
  return `M${c[0].x} ${c[0].y} Q${c[1].x} ${c[1].y} ${c[2].x} ${c[2].y}`;
}
const colors = {
  query: "#2876a3",
  guide: "#aa7425",
  answer: "#0c7b64",
  local: "#727863",
  web: "#8b69a0",
};
function Traveler({ flight, p }: { flight: DnsFlight; p: number }) {
  const t = clamp((p - flight.start) / (flight.end - flight.start)),
    pos = xy(curve(flight.from, flight.to), t);
  // The card belongs to this moving message; it does not turn a referral into an IP answer.
  const width = Math.min(
    260,
    Math.max(
      130,
      [...flight.label].reduce(
        (sum, c) => sum + (/[\u0000-\u00ff]/.test(c) ? 10 : 18),
        0,
      ) + 30,
    ),
  );
  const labelX = Math.max(
    width / 2 + 12,
    Math.min(1100 - width / 2 - 12, pos.x),
  );
  return (
    <g
      data-dns-flight={`${flight.from}-${flight.to}`}
      data-flight-kind={flight.kind}
      data-progress={t}
    >
      <path
        d={path(curve(flight.from, flight.to))}
        fill="none"
        stroke={colors[flight.kind]}
        strokeWidth="4"
        opacity=".35"
      />
      <circle
        cx={pos.x}
        cy={pos.y}
        r="17"
        fill={colors[flight.kind]}
        opacity=".16"
      />
      <circle
        cx={pos.x}
        cy={pos.y}
        r="8"
        fill={colors[flight.kind]}
        stroke="white"
        strokeWidth="3"
      />
      <g
        transform={`translate(${flight.kind === "web" ? 250 : labelX} ${flight.kind === "web" ? 506 : Math.max(26, pos.y - 31)})`}
      >
        <rect
          x={-width / 2}
          y="-20"
          width={width}
          height="34"
          rx="8"
          fill="#fffef7"
          stroke={colors[flight.kind]}
          strokeWidth="2"
        />
        <text
          y="3"
          textAnchor="middle"
          fontSize="18"
          fontWeight="650"
          fill={colors[flight.kind]}
        >
          {flight.label}
        </text>
      </g>
    </g>
  );
}
function Person({
  id,
  x,
  y,
  art,
  label,
  status,
  active,
}: {
  id: string;
  x: number;
  y: number;
  art: ArtId;
  label: string;
  status: string;
  active: boolean;
}) {
  return (
    <g data-dns-node={id}>
      <ellipse
        cx={x}
        cy={y + 49}
        rx="65"
        ry="13"
        fill={active ? "#dcead5" : "#e9eddf"}
      />
      {active && (
        <rect
          x={x - 70}
          y={y - 65}
          width="140"
          height="128"
          rx="22"
          fill="#f4e6c3"
          stroke="#b49659"
          strokeWidth="2"
        />
      )}
      <ArtSprite art={art} x={x - 62} y={y - 63} w={124} h={120} />
      <text
        x={x}
        y={y + 80}
        textAnchor="middle"
        fontSize="23"
        fontWeight="650"
        fill="#234e49"
      >
        {label}
      </text>
      <text x={x} y={y + 104} textAnchor="middle" fontSize="17" fill="#5e776d">
        {status}
      </text>
    </g>
  );
}
function Server({
  id,
  x,
  y,
  label,
  status,
  active,
  known,
}: {
  id: string;
  x: number;
  y: number;
  label: string;
  status: string;
  active: boolean;
  known: boolean;
}) {
  return (
    <g data-dns-node={id}>
      {active && (
        <rect
          x={x - 58}
          y={y - 58}
          width="116"
          height="116"
          rx="20"
          fill="#f5e7c4"
          stroke="#b89551"
          strokeWidth="2"
        />
      )}
      <ArtSprite art="server" x={x - 46} y={y - 54} w={92} h={108} />
      {known && (
        <g>
          <circle cx={x + 50} cy={y - 45} r="13" fill="#0c7b64" />
          <path
            d={`M${x + 44} ${y - 45}l4 5 8-10`}
            fill="none"
            stroke="white"
            strokeWidth="3"
          />
        </g>
      )}
      <text
        x={x}
        y={y + 77}
        textAnchor="middle"
        fontSize="22"
        fontWeight="650"
        fill="#234e49"
      >
        {label}
      </text>
      {status && (
        <text
          x={x}
          y={y + 101}
          textAnchor="middle"
          fontSize="17"
          fill="#64796e"
        >
          {status}
        </text>
      )}
    </g>
  );
}
export default function DnsTheater({ index, p }: { index: number; p: number }) {
  const f = dnsTheaterFrame(index, p),
    arrow = useId().replaceAll(":", "");
  const active = f.activeFlight;
  const actors = new Set<DnsActor>(
    active
      ? [active.from, active.to]
      : index === 0
        ? ["a"]
        : index === 7
          ? ["auth"]
          : ["resolver"],
  );
  const waiting = index >= 1 && index <= 5 && !f.aIp;
  const message =
    index === 0
      ? p < 0.65
        ? "从网址抽出主机名"
        : p < 0.95
          ? "正在检查本机缓存"
          : "本机没答案，准备委托查找"
      : index === 1
        ? p < 0.63
          ? "递归：请你替我查到结果"
          : "解析器接手，小安等待"
        : index === 2
          ? p < 0.5
            ? "解析器亲自询问根"
            : "根只指路：下一站去 .com"
          : index === 3
            ? p < 0.5
              ? "解析器自己继续问 .com"
              : ".com 指路：去问权威服务器"
            : index === 4
              ? p < 0.5
                ? "这次问真正管理记录的人"
                : "权威返回 IP，这次不是路标"
              : index === 5
                ? p < 0.47
                  ? "缓存一份，再把答案交还小安"
                  : p < 0.79
                    ? "有了 IP，小安自己联系网站"
                    : "网页由网站返回，DNS 负责查址"
                : index === 6
                  ? p < 0.27
                    ? "教学快进：让 10 秒过去"
                    : p < 0.31
                      ? "缓存还有效，小白准备发问"
                      : p < 0.56
                        ? "小白向解析器询问同一个名字"
                        : p < 0.64
                          ? "查询到达，命中有效缓存"
                          : p < 0.94
                            ? "解析器直接用缓存回答小白"
                            : "这次答完，右侧三站没有被询问"
                  : index === 7
                    ? p < 0.55
                      ? "正在修改权威记录"
                      : "权威换了地址，旧缓存不会立刻刷新"
                    : p < 0.25
                      ? "教学快进：再等待 21 秒"
                      : p < 0.4
                        ? "旧答案到期，小白重新发问"
                        : p < 0.44
                          ? "过期缓存不能回答这次查询"
                          : p < 0.83
                            ? "委派仍有效，直接询问权威"
                            : p < 0.99
                              ? "新答案已到，更新缓存再回复"
                              : "小白收到新地址 192.0.2.81";
  const cacheStatus = f.expired
    ? "已过期，不能继续使用"
    : f.cacheIp
      ? "缓存中的 A 记录"
      : index === 5
        ? "把收到的答案写进来"
        : f.answerArrived
          ? "答案已到，下一步保存"
          : "尚无可用答案";
  const guiding =
    index === 0
      ? "先取主机名"
      : index === 1
        ? "递归委托"
        : index <= 4
          ? "解析器逐站迭代"
          : index === 5
            ? "答案到达，再访问网站"
            : index === 6
              ? "有效缓存直接回答"
              : "记录更新与到期重查";
  return (
    <svg
      viewBox="0 0 1100 650"
      role="img"
      aria-label={`DNS 完整查址场景。${message}`}
      data-dns-theater
      data-dns-step={index}
    >
      <title>同一场景中的 DNS 查址、网站访问与缓存</title>
      <defs>
        <clipPath id={arrow + "_record"}>
          <rect x="870" y="596" width="210" height="36" rx="6" />
        </clipPath>
      </defs>
      <rect width="1100" height="650" rx="18" fill="#fbf9ee" />
      <rect
        x="318"
        y="91"
        width="327"
        height="539"
        rx="24"
        fill="#ecf3e6"
        stroke="#d4e0cc"
      />
      <rect
        x="27"
        y="20"
        width="607"
        height="53"
        rx="11"
        fill="white"
        stroke="#c8d9cc"
      />
      <circle cx="46" cy="46" r="5" fill="#8eb5a6" />
      <text x="62" y="54" fontSize="21" fill="#7b8b7f">
        https://
      </text>
      <rect
        x="147"
        y="31"
        width="215"
        height="30"
        rx="5"
        fill={index === 0 ? "#f6df9c" : "#e0eee1"}
        opacity={index === 0 ? 0.5 + 0.5 * Math.sin(p * Math.PI) : 1}
      />
      <text x="154" y="54" fontSize="22" fill="#165e50" fontWeight="650">
        www.example.com
      </text>
      <text x="373" y="54" fontSize="21" fill="#7b8b7f">
        /course
      </text>
      <text x="615" y="54" textAnchor="end" fontSize="16" fill="#8a9a8b">
        网址
      </text>
      <rect x="662" y="20" width="420" height="53" rx="15" fill="#fff1d4" />
      <text
        x="872"
        y="52"
        textAnchor="middle"
        fontSize="19"
        fill="#785a29"
        fontWeight="600"
      >
        {message}
      </text>

      {[
        "a-resolver",
        "b-resolver",
        "resolver-root",
        "resolver-tld",
        "resolver-auth",
      ].map((key) => (
        <path
          key={key}
          d={path(curves[key])}
          fill="none"
          stroke="#c2d2c4"
          strokeWidth="3"
        />
      ))}
      <path
        d={path(curves["a-web"])}
        fill="none"
        stroke={f.aIp ? "#b69bc4" : "#d5d9d0"}
        strokeWidth="3"
        strokeDasharray="7 6"
      />
      <text x="250" y="207" textAnchor="middle" fontSize="16" fill="#5c7a6d">
        委托查址
      </text>
      <text x="252" y="401" textAnchor="middle" fontSize="16" fill="#5c7a6d">
        新访客再问
      </text>
      <text x="766" y="243" textAnchor="middle" fontSize="16" fill="#67816d">
        每次都由解析器发问
      </text>

      <Person
        id="a"
        x={120}
        y={190}
        art="studentA"
        label="小安 · 第一次访问"
        status={
          f.aIp
            ? `已得到 ${f.aIp}`
            : waiting
              ? "等待解析器回答"
              : index === 0 && p < 0.65
                ? "只把主机名拿出来"
                : index === 0 && p < 0.95
                  ? "正在检查本机缓存"
                  : "本机缓存：未命中"
        }
        active={actors.has("a")}
      />
      {index === 0 && p >= 0.65 && p < 0.95 && (
        <rect
          x={30 + clamp((p - 0.65) / 0.3) * 145}
          y="279"
          width="28"
          height="23"
          rx="6"
          fill="#d5b565"
          opacity=".25"
        />
      )}
      <Person
        id="b"
        x={120}
        y={370}
        art="studentB"
        label="小白 · 后续访问"
        status={
          f.bIp
            ? `本次得到 ${f.bIp}`
            : index < 6
              ? "稍后也问同一个名字"
              : index === 8 && f.elapsed < 30
                ? "先等待旧缓存到期"
                : "本次本机无可用缓存"
        }
        active={actors.has("b")}
      />
      <g data-dns-node="web">
        {actors.has("web") && (
          <ellipse cx="120" cy="555" rx="74" ry="55" fill="#e9dfed" />
        )}
        <ArtSprite art="dataCenter" x={55} y={502} w={130} h={100} />
        <text
          x="120"
          y="622"
          textAnchor="middle"
          fontSize="22"
          fill="#324f4b"
          fontWeight="650"
        >
          目标网站
        </text>
        {f.webReady && (
          <g>
            <circle cx="199" cy="535" r="15" fill="#8b69a0" />
            <path
              d="M192 535l5 5 9-11"
              fill="none"
              stroke="white"
              strokeWidth="3"
            />
          </g>
        )}
      </g>

      <text x="340" y="121" fontSize="18" fill="#536f5b" fontWeight="650">
        解析器的查找线索
      </text>
      <text x="340" y="149" fontSize="17" fill="#5c7763">
        {f.rootHint ? "✓ 根提示已就绪" : "根提示：预先配置的入口"}
      </text>
      <text
        x="340"
        y="175"
        fontSize="17"
        fill={f.comGuide ? "#8d631f" : "#99a495"}
      >
        {f.comGuide ? "✓ 已取得 .com 指引" : ".com：还没拿到指引"}
      </text>
      <text
        x="340"
        y="201"
        fontSize="17"
        fill={f.authGuide ? "#8d631f" : "#99a495"}
      >
        {f.authGuide ? "✓ 权威指引仍有效" : "权威：还没拿到指引"}
      </text>
      <Server
        id="resolver"
        x={480}
        y={280}
        label="递归解析器"
        status={guiding}
        active={actors.has("resolver")}
        known={f.answerArrived}
      />
      <text x="480" y="414" textAnchor="middle" fontSize="16" fill="#69816d">
        查找线索和缓存都留在这里
      </text>
      <g
        data-dns-cache
        data-cache-ip={f.cacheIp}
        data-cache-valid={f.ttl !== null && f.ttl > 0}
        data-cache-ttl={f.ttl ?? ""}
      >
        <rect
          x="338"
          y="438"
          width="288"
          height="173"
          rx="14"
          fill={f.expired ? "#f6e3d9" : "#fffdf3"}
          stroke={f.expired ? "#b97b60" : "#c4d3bc"}
          strokeWidth="2"
        />
        <ArtSprite art="notebook" x={349} y={447} w={41} h={40} />
        <text x="398" y="471" fontSize="19" fill="#416d52" fontWeight="650">
          解析器内的缓存
        </text>
        <text
          x="482"
          y="501"
          textAnchor="middle"
          fontSize="16"
          fill={f.expired ? "#ad593e" : "#6f7f68"}
        >
          {cacheStatus}
        </text>
        <text
          x="482"
          y="531"
          textAnchor="middle"
          fontSize="24"
          fill={f.expired ? "#a07563" : "#11735e"}
          fontWeight="650"
          textDecoration={f.expired ? "line-through" : undefined}
        >
          {f.cacheIp || "—"}
        </text>
        <rect x="357" y="548" width="247" height="10" rx="5" fill="#e4e9da" />
        <rect
          x="357"
          y="548"
          width={(247 * (f.ttl ?? 0)) / 30}
          height="10"
          rx="5"
          fill={f.ttl !== null && f.ttl <= 20 ? "#b99040" : "#4f9c77"}
        />
        <text x="482" y="584" textAnchor="middle" fontSize="19" fill="#55745d">
          {f.ttl === null
            ? "收到答案后才保存"
            : `TTL 剩余 ${Math.ceil(f.ttl)} 秒`}
        </text>
      </g>

      <Server
        id="root"
        x={980}
        y={120}
        label="根服务器"
        status={f.comGuide ? "已指路：去 .com" : "知道 .com 由谁负责"}
        active={actors.has("root")}
        known={f.comGuide}
      />
      <Server
        id="tld"
        x={980}
        y={300}
        label=".com 顶级域服务器"
        status={
          f.authGuide ? "已指路：去权威服务器" : "知道 example.com 归谁管"
        }
        active={actors.has("tld")}
        known={f.authGuide}
      />
      <Server
        id="auth"
        x={980}
        y={474}
        label="example.com 权威"
        status=""
        active={actors.has("auth")}
        known={f.answerArrived}
      />
      <g data-dns-authoritative data-authoritative-ip={f.authIp}>
        <rect
          x="864"
          y="568"
          width="220"
          height="65"
          rx="10"
          fill="#e2eee4"
          stroke="#c2d7c8"
        />
        <text x="974" y="591" textAnchor="middle" fontSize="15" fill="#5f786a">
          权威保存的 A 记录 · TTL 30s
        </text>
        <g clipPath={`url(#${arrow}_record)`}>
          <g
            transform={
              index === 7
                ? `translate(0 ${p < 0.55 ? -p * 20 : (1 - p) * 24})`
                : undefined
            }
          >
            <rect
              x="872"
              y="598"
              width="204"
              height="32"
              rx="6"
              fill="#cee5d6"
            />
            <text
              x="974"
              y="621"
              textAnchor="middle"
              fontSize="22"
              fill="#126955"
              fontWeight="650"
            >
              {f.authIp}
            </text>
          </g>
        </g>
      </g>
      {index >= 6 && (
        <g data-dns-clock data-time={f.elapsed}>
          <circle
            cx="739"
            cy="516"
            r="27"
            fill="#fff4d8"
            stroke="#c2a369"
            strokeWidth="2"
          />
          <path
            d="M739 497V516L752 523"
            fill="none"
            stroke="#8e6d34"
            strokeWidth="3"
            transform={`rotate(${f.elapsed * 12} 739 516)`}
          />
          <text
            x="739"
            y="566"
            textAnchor="middle"
            fontSize="18"
            fill="#8a6a31"
          >
            教学时刻 {Math.floor(f.elapsed)} 秒
          </text>
          <text
            x="739"
            y="592"
            textAnchor="middle"
            fontSize="15"
            fill="#8a8268"
          >
            以第一次缓存写入为起点
          </text>
        </g>
      )}
      {active && <Traveler flight={active} p={p} />}
      {index === 0 && p >= 0.95 && (
        <text x="221" y="313" fontSize="16" fill="#a17b31">
          没有答案 →
        </text>
      )}
    </svg>
  );
}
