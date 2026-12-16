import { memo } from "react";
import cableData from "./data/cables.json";
import {
  Actor,
  Flow,
  Footer,
  PulseTrace,
  Spark,
  T,
  Wire,
  blue,
  distance,
  gold,
  lerp,
  line,
  phase,
  position,
  red,
  teal,
  type PhysicalFrame,
  type Point,
} from "./PhysicalUnifiedPrimitives";

export function FiberUnified({ id, index, p }: PhysicalFrame) {
  const modal = id === "structure",
    signal = id === "signal",
    single = modal && index >= 2;
  const lightP = modal
    ? index === 0
      ? p * 0.52
      : index === 1
        ? 0.52 + 0.48 * p
        : p
    : p;
  const rays: Point[][] = [
    [
      [245, 275],
      [848, 275],
    ],
    [
      [245, 275],
      [345, 236],
      [445, 314],
      [545, 236],
      [645, 314],
      [745, 236],
      [848, 275],
    ],
    [
      [245, 275],
      [295, 314],
      [345, 236],
      [395, 314],
      [445, 236],
      [495, 314],
      [545, 236],
      [595, 314],
      [645, 236],
      [695, 314],
      [745, 236],
      [795, 314],
      [848, 275],
    ],
  ];
  const rayLengths = rays.map(distance),
    travel = lightP * Math.max(...rayLengths);
  const leak = !modal && !signal && index === 2;
  const angle = ((leak ? 75 : 84) * Math.PI) / 180,
    hitX = 245 + 15 * Math.tan(angle);
  const reflected: Point[] = [
    [245, 315],
    [hitX, 300],
  ];
  let previous: Point = [hitX, 300];
  for (let bounce = 0; bounce < 20; bounce++) {
    const nextX = previous[0] + 30 * Math.tan(angle),
      nextY = previous[1] === 300 ? 330 : 300;
    if (nextX >= 848) {
      reflected.push([
        848,
        previous[1] +
          ((nextY - previous[1]) * (848 - previous[0])) / (nextX - previous[0]),
      ]);
      break;
    }
    previous = [nextX, nextY];
    reflected.push(previous);
  }
  const rayPoints = reflected;
  const entryFraction = (hitX - 245) / (848 - 245);
  const reflectionP = index === 1 ? entryFraction + (1 - entryFraction) * p : p;
  const outputWidth = signal
    ? index >= 2
      ? lerp(14, 35, index === 2 ? p : 1)
      : 14
    : modal && index === 1
      ? lerp(14, 30, p)
      : modal && index === 3
        ? lerp(14, 25, phase(p, 0.45, 1))
        : 14;
  const outputHeight =
    signal && index === 1
      ? lerp(1, 0.42, p)
      : signal && index === 2
        ? 0.42
        : signal && index === 3
          ? lerp(0.42, 0.9, p)
          : modal && index === 3
            ? lerp(1, 0.55, phase(p, 0, 0.45))
            : 1;
  const outputReveal = signal
    ? index === 0
      ? phase(p, 0.78, 1)
      : 1
    : modal
      ? index === 0
        ? 0
        : index === 1
          ? phase(p, 0.12, 0.9)
          : index === 2
            ? phase(p, 0.82, 1)
            : 1
      : index === 0
        ? 0
        : phase(p, 0.82, 1);
  return (
    <>
      <Actor
        id="optical-emitter"
        art="server"
        x={107}
        y={269}
        w={139}
        h={134}
        label="光发射设备"
      />
      <Actor
        id="optical-receiver"
        art="server"
        x={995}
        y={269}
        w={139}
        h={134}
        label="光接收设备"
      />
      <Wire
        points={[
          [175, 305],
          [239, modal ? (single ? 397 : 275) : 315],
        ]}
        color={gold}
      />
      <Wire
        points={[
          [850, modal ? (single ? 397 : 275) : 315],
          [924, 305],
        ]}
        color={gold}
      />
      <g data-unified-node="fiber-core">
        {modal ? (
          <>
            <rect
              x="230"
              y="218"
              width="635"
              height="112"
              rx="16"
              fill="#dfede5"
              stroke="#9fbcad"
              strokeWidth="2"
            />
            <rect
              x="230"
              y="365"
              width="635"
              height="64"
              rx="15"
              fill="#e1e9f2"
              stroke="#9eb3c6"
              strokeWidth="2"
            />
            <T x={550} y={195} size={23}>
              阶跃型多模 · 同一纤芯内的多种模式
            </T>
            <T x={550} y={466} size={23}>
              单模 · 工作波长下的一个空间模式
            </T>
            {rays.map((points, i) => (
              <g key={i} opacity={single ? 0.24 : 1}>
                <Wire points={points} color={[teal, gold, red][i]} width={2} />
                {!single && (
                  <Spark
                    x={position(points, Math.min(1, travel / rayLengths[i]))[0]}
                    y={position(points, Math.min(1, travel / rayLengths[i]))[1]}
                    color={[teal, gold, red][i]}
                  />
                )}
                {!single && travel >= rayLengths[i] && (
                  <circle
                    cx={887 + i * 15}
                    cy={330 + i * 12}
                    r="6"
                    fill={[teal, gold, red][i]}
                  />
                )}
              </g>
            ))}
            <path
              d="M245 397H848"
              stroke={blue}
              strokeWidth="22"
              opacity=".12"
            />
            {single && (
              <ellipse
                cx={lerp(250, 840, p)}
                cy="397"
                rx="24"
                ry="17"
                fill={blue}
                opacity=".68"
              />
            )}
          </>
        ) : (
          <>
            <rect
              x="230"
              y="174"
              width="635"
              height="255"
              rx="24"
              fill="#e6edf3"
              stroke="#afc2cc"
              strokeWidth="2"
            />
            <rect x="230" y="300" width="635" height="30" fill="#c6e5d8" />
            <path
              d="M230 300H865M230 330H865"
              stroke="#76a891"
              strokeWidth="2"
            />
            <T x={540} y={221} size={24}>
              包层
            </T>
            <T x={548} y={399} size={24}>
              纤芯 · 中间的细通路
            </T>
            {signal ? (
              <Flow
                points={[
                  [245, 315],
                  [848, 315],
                ]}
                p={index === 0 ? phase(p, 0, 0.78) : p}
                color={gold}
              />
            ) : (
              <>
                <Wire points={rayPoints} color={gold} width={3} />
                <Spark
                  x={
                    index === 0
                      ? lerp(245, hitX, p)
                      : position(rayPoints, reflectionP)[0]
                  }
                  y={
                    index === 0
                      ? lerp(315, 300, p)
                      : position(rayPoints, reflectionP)[1]
                  }
                  color={gold}
                />
                <path
                  d={`M${hitX} 246V352`}
                  stroke="#748d85"
                  strokeWidth="2"
                  strokeDasharray="5 6"
                />
                <T x={hitX + 38} y={269} size={18}>
                  法线
                </T>
                <T x={hitX - 18} y={367} size={20} color={gold}>
                  {leak ? "75°" : "84°"}
                </T>
                {leak && p >= entryFraction && (
                  <>
                    <T x={550} y={136} size={21}>
                      75° 未达临界角：这里展开第一次碰界的分光
                    </T>
                    <T x={747} y={255} size={19} color={red}>
                      折射：进入包层
                    </T>
                    <T x={658} y={365} size={19} color={gold}>
                      反射：仍在纤芯
                    </T>
                    <Flow
                      points={[
                        [hitX, 300],
                        [
                          848,
                          300 -
                            (848 - hitX) /
                              Math.tan(
                                Math.asin((1.48 / 1.46) * Math.sin(angle)),
                              ),
                        ],
                      ]}
                      p={phase(p, entryFraction, 1)}
                      color={red}
                    />
                  </>
                )}
              </>
            )}
          </>
        )}
      </g>
      <g data-unified-node="emitter-waveform">
        <path d="M105 363V413" stroke="#94afa4" strokeWidth="2" />
        <T x={114} y={444} size={18}>
          {signal ? "发射端的两次亮起" : "发射端的一次亮起"}
        </T>
        <PulseTrace
          x={30}
          y={549}
          w={190}
          h={70}
          pulses={signal ? 2 : 1}
          reveal={signal && index === 0 ? phase(p, 0, 0.35) : 1}
        />
        <T x={194} y={578} size={16}>
          时间 →
        </T>
      </g>
      <g data-unified-node="receiver-waveform">
        <path d="M995 363V413" stroke="#94afa4" strokeWidth="2" />
        <T x={978} y={444} size={18}>
          接收端的时间波形
        </T>
        <PulseTrace
          x={875}
          y={549}
          w={195}
          h={70}
          color="#bbc9c3"
          pulses={signal ? 2 : 1}
          dashed
        />
        {outputReveal > 0 && (
          <PulseTrace
            x={875}
            y={549}
            w={195}
            h={70}
            pulses={signal ? 2 : 1}
            width={outputWidth}
            height={leak ? 0.4 : outputHeight}
            color={signal && index === 2 ? red : teal}
            reveal={outputReveal}
          />
        )}
        <T x={1051} y={578} size={16}>
          时间 →
        </T>
      </g>
      <Footer>
        {modal
          ? "上下为匹配收发设备后的两种光纤对照，空间尺寸作放大示意"
          : signal
            ? "信号走过中间光纤，两端波形表示随时间的亮度变化"
            : "本例 n₁=1.48，n₂=1.46，临界角约 80.57°；角度从法线量起"}
      </Footer>
    </>
  );
}

export function SeaStructureUnified({ index, p }: PhysicalFrame) {
  const shellR = [146, 124, 102, 80, 53],
    colors = ["#697f8d", "#34516b", "#c0904e", "#b5c7cd", "#edf2ec"];
  return (
    <>
      <path d="M22 238H1078V570H22Z" fill="#e8f2f5" />
      <path d="M20 541Q550 493 1080 541V577H20Z" fill="#e5dfcf" />
      <Actor
        id="shore-west"
        art="landing"
        x={106}
        y={184}
        w={170}
        h={135}
        label="本岸登陆站"
      />
      <Actor
        id="shore-east"
        art="landing"
        x={993}
        y={184}
        w={170}
        h={135}
        label="对岸登陆站"
      />
      <g data-unified-node="undersea-amplifier">
        <defs>
          <linearGradient
            id="physical-sea-repeater-metal"
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop stopColor="#607582" />
            <stop offset=".4" stopColor="#e0e9ec" />
            <stop offset="1" stopColor="#5c727e" />
          </linearGradient>
        </defs>
        <path d="M772 395H890" stroke="#526872" strokeWidth="13" />
        <rect
          x="788"
          y="370"
          width="88"
          height="50"
          rx="23"
          fill="url(#physical-sea-repeater-metal)"
          stroke="#6c818c"
          strokeWidth="2"
        />
        <path d="M807 373V418M855 373V418" stroke="#4a606b" strokeWidth="6" />
        <path d="M832 420V473" stroke={gold} strokeWidth="4" />
        <T x={842} y={514} size={21}>
          海底光放大器
        </T>
      </g>
      <Wire
        points={[
          [150, 270],
          [210, 395],
          [550, 395],
          [830, 395],
          [907, 395],
          [956, 270],
        ]}
        width={13}
        color="#9cbfb5"
      />
      <g data-unified-node="submarine-cross-section">
        {shellR.map((r, i) => {
          const moving = index === 1 && i < 4,
            dx = moving
              ? lerp(175 + i * 20, 0, phase(p, i * 0.12, 0.55 + i * 0.12))
              : 0;
          return (
            <circle
              key={r}
              cx={550 + dx}
              cy="367"
              r={r}
              fill={colors[i]}
              stroke="#fbfaf0"
              strokeWidth="3"
              opacity={index === 0 && i < 4 ? 0.2 : 1}
            />
          );
        })}
        {[teal, blue, red, gold].map((c, i) => (
          <circle
            key={c}
            cx={550 + 22 * Math.cos((i * Math.PI) / 2)}
            cy={367 + 22 * Math.sin((i * Math.PI) / 2)}
            r="9"
            fill={c}
          />
        ))}
        {index === 3 &&
          [0, 1, 2].map((i) => (
            <circle
              key={i}
              cx={550}
              cy={367}
              r={155 + i * 13}
              fill="none"
              stroke="#997d50"
              strokeWidth="8"
              strokeDasharray="11 7"
              strokeDashoffset={-p * 12}
              opacity={phase(p, i * 0.15, 0.55 + i * 0.15)}
            />
          ))}
        <T x={550} y={130} size={25}>
          把海缆这一截放大，看内部功能
        </T>
        <T x={550} y={176} size={21}>
          {index === 0
            ? "中央玻璃丝传光"
            : index === 1
              ? "保护层包住纤芯"
              : index === 2
                ? "金属导体为设备供电"
                : "近岸高风险路段加强铠装"}
        </T>
      </g>
      {index === 2 ? (
        <Flow
          points={[
            [156, 274],
            [260, 476],
            [550, 476],
            [832, 476],
            [832, 420],
          ]}
          p={p}
          color={gold}
          label="电能"
        />
      ) : (
        <>
          <Flow
            points={[
              [150, 270],
              [210, 395],
              [550, 367],
              [830, 395],
              [907, 395],
              [956, 270],
            ]}
            p={p}
            color={teal}
            label="光信号"
          />
        </>
      )}
      <Footer>
        典型海缆结构示意。光纤、供电导体和保护层在同一根海缆里配合工作
      </Footer>
    </>
  );
}

export function SeaLayingUnified({ index, p }: PhysicalFrame) {
  const shipX = index === 1 ? lerp(385, 770, p) : index === 0 ? 385 : 770;
  const bed = (x: number) =>
    x < 310
      ? 370 + ((x - 175) * 150) / 135
      : x < 840
        ? 520
        : 520 - ((x - 840) * 150) / 100;
  const touch = shipX - 145,
    plowX = lerp(228, 423, p),
    laid: Point[] = [
      [152, 250],
      [175, 370],
      ...(touch > 310 ? [[310, 520] as Point] : []),
      [touch, bed(touch)],
    ];
  return (
    <>
      <path d="M22 250H1078V579H22Z" fill="#e6f1f6" />
      <path
        d="M22 250H155L175 370L310 520H840L940 370L960 250H1078V584H22Z"
        fill="#e4ddca"
      />
      <path d="M155 250H960" stroke="#87b9cb" strokeWidth="3" />
      <Actor
        id="laying-west"
        art="landing"
        x={93}
        y={182}
        w={170}
        h={132}
        label="本岸登陆站"
      />
      <Actor
        id="laying-east"
        art="landing"
        x={1007}
        y={182}
        w={170}
        h={132}
        label="对岸登陆站"
      />
      <Actor
        id="laying-ship"
        art="ship"
        x={shipX}
        y={198}
        w={228}
        h={139}
        label="铺缆船"
      />
      <Actor
        id="laying-reel"
        art="cableReel"
        x={index === 0 ? lerp(220, shipX, phase(p, 0.45, 1)) : shipX - 38}
        y={index === 0 ? lerp(77, 154, phase(p, 0.45, 1)) : 154}
        w={91}
        h={88}
        label="储缆"
      />
      <g data-unified-node="laid-cable">
        <Wire
          points={[
            [152, 250],
            [175, 370],
            [310, 520],
            [840, 520],
            [940, 370],
            [960, 250],
          ]}
          color="#bdad87"
          width={3}
          dashed
        />
        {index >= 1 && (
          <>
            <Wire
              points={
                index >= 3
                  ? [
                      [152, 250],
                      [175, 370],
                      [310, 520],
                      [840, 520],
                      [940, 370],
                      [960, 250],
                    ]
                  : laid
              }
              color={gold}
              width={5}
            />
            {index < 3 && (
              <path
                d={`M${touch} ${bed(touch)}Q${shipX - 65} ${bed(touch)} ${shipX - 60} 237`}
                stroke={gold}
                strokeWidth="5"
                fill="none"
              />
            )}
          </>
        )}
      </g>
      <Actor
        id="burial-robot"
        art="burialRobot"
        x={index === 2 ? plowX : 260}
        y={index === 2 ? bed(plowX) - 42 : bed(260) - 42}
        w={140}
        h={100}
        label="埋缆设备"
        opacity={index >= 2 ? 1 : 0.3}
      />
      {index === 0 && (
        <path
          d={`M${shipX} 260L${lerp(245, 830, phase(p, 0, 0.45))} 520`}
          stroke={teal}
          strokeWidth="3"
          strokeDasharray="8 9"
        />
      )}
      {index === 1 && (
        <Spark x={touch} y={bed(touch)} color={gold} label="落底位置" />
      )}
      {index === 2 && (
        <path
          d={`M225 ${bed(225) + 12}${plowX > 310 ? "L310 534" : ""}L${plowX} ${bed(plowX) + 14}`}
          stroke={gold}
          strokeWidth="5"
          fill="none"
        />
      )}
      {index === 3 && (
        <Flow
          points={[
            [152, 250],
            [175, 370],
            [310, 520],
            [840, 520],
            [940, 370],
            [960, 250],
          ]}
          p={p}
          color={teal}
          label={p === 1 ? "对岸收到" : "测试信号"}
        />
      )}
      <Footer>
        {index === 0
          ? "先勘察海床，再按计划装缆。卷盘表示储缆准备"
          : index === 1
            ? "船前进，控制速度和张力，让缆线逐渐落底"
            : index === 2
              ? "只在适合的路段埋设，保护近岸风险段"
              : "两岸完成连接后发送测试信号，并继续进行工程验收"}
      </Footer>
    </>
  );
}

const atlas = cableData.cables.find(
  (c) => c.id === "teaching-atlantic" || c.id === "marea",
)!;
const points: Point[] = Array.from(
  atlas.paths[0].matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g),
  (m) => [Number(m[1]), Number(m[2]) + 65],
);
const coast = () =>
  cableData.coast.map((d, i) => (
    <path key={i} d={d} fill="#dce6de" stroke="#bdcdc1" strokeWidth=".8" />
  ));
const World = memo(function World() {
  return (
    <g transform="translate(0 65)">
      {coast()}
      {cableData.cables
        .filter((c) => !c.planned)
        .flatMap((c) =>
          c.paths.map((d, i) => (
            <path
              key={c.id + i}
              d={d}
              stroke="#8eafa7"
              opacity=".65"
              strokeWidth={cableData.cables.length > 100 ? 0.8 : 2}
              fill="none"
            />
          )),
        )}
    </g>
  );
});

export function OceanMapUnified({ index, p }: PhysicalFrame) {
  const west = points[0],
    east = points[points.length - 1],
    campus: Point = [175, 245],
    service: Point = [690, 260];
  const track =
    index === 0
      ? ([campus, [west[0] - 30, 260], west] as Point[])
      : index === 1
        ? points
        : index === 2
          ? ([east, [580, 250], service] as Point[])
          : ([
              campus,
              [west[0] - 30, 260],
              ...points,
              [580, 250],
              service,
            ] as Point[]);
  return (
    <>
      <World />
      <Wire points={points} color={gold} width={4} />
      <Wire points={[campus, [west[0] - 30, 260], west]} color={teal} />
      <Wire points={[east, [580, 250], service]} color={teal} />
      <Actor
        id="campus"
        art="laptop"
        x={campus[0]}
        y={campus[1]}
        w={140}
        h={110}
        label="校园请求"
      />
      <Actor
        id="western-landing"
        art="landing"
        x={west[0]}
        y={west[1] - 49}
        w={115}
        h={77}
        label="本岸登陆站"
      />
      <Actor
        id="eastern-landing"
        art="landing"
        x={east[0]}
        y={east[1] - 49}
        w={115}
        h={77}
        label="对岸登陆站"
      />
      <Actor
        id="destination-service"
        art="dataCenter"
        x={service[0]}
        y={service[1]}
        w={170}
        h={130}
        label="对岸陆地服务"
      />
      <Flow
        points={track}
        p={p}
        color={teal}
        label={
          index === 0
            ? "先走陆网"
            : index === 1
              ? "跨洋光通信"
              : index === 2
                ? "上岸后继续"
                : "观察完整路径"
        }
      />
      <T x={855} y={98} size={22}>
        陆地网络和海缆共同连接两端
      </T>
      <Footer>
        {atlas.id === "marea"
          ? "路线取自课程地图快照，流动光点为教学模拟"
          : "自绘教学通道示意，实际全球海缆分布见课程提供的真实地图链接"}
      </Footer>
    </>
  );
}
