import { ArtSprite } from "./StoryArt";
import { orders, wires } from "./course";
import {
  Actor,
  BitBox,
  Flow,
  Footer,
  Spark,
  T,
  Wire,
  blue,
  clamp,
  gold,
  ink,
  lerp,
  phase,
  sequence,
  red,
  teal,
  type PhysicalFrame,
  type Point,
} from "./PhysicalUnifiedPrimitives";

function pinX(pin: number, right = false) {
  return (right ? 625 : 170) + pin * 42;
}

export function CableWorkbench({ id, index, p }: PhysicalFrame) {
  const crimp = id === "crimp",
    test = id === "tester",
    wiring = id === "wiring";
  const swap = wiring && (index === 1 || index === 3);
  const leftOrder = swap ? orders.A : orders.B;
  const scan = sequence(p, 8);
  const active = test && index === 1 ? 2 : test && index === 2 ? 0 : scan.index;
  const travel = test && (index === 1 || index === 2) ? p : scan.progress;
  const testing = test || (wiring && index >= 2) || (crimp && index === 4);
  const targets =
    test && index === 2
      ? [1, 0, 2, 3, 4, 5, 6, 7]
      : wiring && index === 3
        ? [2, 5, 0, 3, 4, 1, 6, 7]
        : [0, 1, 2, 3, 4, 5, 6, 7];
  const broken = test && index === 1;
  const inserted = crimp ? (index < 2 ? 0 : index === 2 ? p : 1) : 1;
  const cablePoints = (pin: number, target: number): Point[] => [
    [pinX(pin), 304],
    [pinX(pin), 365 + pin * 9],
    [540, 425 + pin * 7],
    [pinX(target, true), 365 + pin * 9],
    [pinX(target, true), 304],
  ];
  return (
    <>
      <path
        d="M35 555Q550 595 1065 555"
        stroke="#d7d1bd"
        strokeWidth="6"
        fill="none"
      />
      <Actor
        id="work-material"
        art="twisted"
        x={75}
        y={385}
        w={120}
        h={106}
        label="四对线芯"
      />
      <Actor
        id="work-tool"
        art="pliers"
        x={75}
        y={105}
        w={100}
        h={110}
        label="压线钳"
      />
      <Actor
        id="tester-main"
        art="testerMain"
        x={95}
        y={500}
        w={110}
        h={104}
        label="检测主机"
      />
      <Actor
        id="tester-remote"
        art="testerRemote"
        x={1005}
        y={500}
        w={110}
        h={104}
        label="检测远端"
      />
      <g data-unified-node="near-plug">
        <ArtSprite art="plug" x={250} y={25} w={130} h={88} />
        <T x={315} y={135} size={24}>
          近端 ·{" "}
          {wiring && index === 1 && p < 1 ? "B → A" : swap ? "T568A" : "T568B"}
        </T>
        <rect
          x="135"
          y="155"
          width="366"
          height="169"
          rx="19"
          fill="#e8eff2"
          fillOpacity=".83"
          stroke="#8ba5ad"
          strokeWidth="3"
        />
      </g>
      <g data-unified-node="far-plug">
        <ArtSprite art="plug" x={705} y={25} w={130} h={88} />
        <T x={770} y={135} size={24}>
          远端 · {test && index === 2 ? "错误线序" : "T568B"}
        </T>
        <rect
          x="590"
          y="155"
          width="366"
          height="169"
          rx="19"
          fill="#e8eff2"
          fillOpacity=".83"
          stroke="#8ba5ad"
          strokeWidth="3"
        />
      </g>
      <g data-unified-node="eight-core-cable">
        <path
          d="M320 345Q320 470 542 470Q770 470 770 345"
          stroke="#d9ded4"
          strokeWidth="36"
          fill="none"
        />
        {orders.B.map((wire, i) => {
          const source = swap
            ? index === 1
              ? lerp(i, orders.A.indexOf(wire), p)
              : orders.A.indexOf(wire)
            : i;
          const target = test && index === 2 ? targets[i] : i,
            points = cablePoints(source, target),
            wireColor = wires[wire].color;
          return (
            <g key={wire}>
              <Wire
                points={points}
                color={wireColor}
                width={wires[wire].stripe ? 8 : 5}
              />
              {wires[wire].stripe && (
                <path
                  d={points
                    .map((v, j) => `${j ? "L" : "M"}${v[0]} ${v[1]}`)
                    .join(" ")}
                  stroke="#fffdf1"
                  strokeWidth="3"
                  strokeDasharray="7 6"
                  fill="none"
                />
              )}
              {broken && i === 2 && (
                <>
                  <path
                    d="M513 436L567 443"
                    stroke="#faf9ee"
                    strokeWidth="18"
                  />
                  <T x={540} y={450} color={red} size={30}>
                    ×
                  </T>
                </>
              )}
            </g>
          );
        })}
        <T x={550} y={535} size={23}>
          {test && index === 3
            ? "拆对示例 · 导通正常，信号搭档需要另查"
            : "这八根线连接同一根跳线的两个端头"}
        </T>
      </g>
      {[false, true].map((right) => (
        <g key={String(right)}>
          {orders.B.map((wire, i) => {
            const w = wires[wire];
            const slot = right
              ? test && index === 2
                ? targets[i]
                : i
              : swap && index === 1
                ? lerp(i, orders.A.indexOf(wire), p)
                : leftOrder.indexOf(wire);
            const x = pinX(slot, right),
              insertion = right
                ? 1
                : crimp
                  ? inserted
                  : wiring && index === 0
                    ? phase(p, i * 0.08, i * 0.08 + 0.32)
                    : 1;
            const wireTop = right
              ? 225
              : crimp && index < 2
                ? 235
                : lerp(318, 225, insertion);
            const cutEnd =
              crimp && index === 1 ? (p > 0.5 ? 304 : 331 + (i % 3) * 12) : 326;
            return (
              <g key={wire}>
                <T x={pinX(i, right)} y={179} size={16}>
                  {i + 1}
                </T>
                <rect
                  x={x - 10}
                  y={crimp && !right && index === 3 ? lerp(187, 206, p) : 195}
                  width="20"
                  height="41"
                  fill="#dab969"
                />
                <path
                  d={`M${x} ${wireTop}V${crimp && index === 1 && !right ? cutEnd : 326}`}
                  stroke={w.color}
                  strokeWidth="15"
                />
                {w.stripe && (
                  <path
                    d={`M${x} ${wireTop}V${crimp && index === 1 && !right ? cutEnd : 326}`}
                    stroke="white"
                    strokeWidth="6"
                    strokeDasharray="6 5"
                  />
                )}
                {(!swap || index !== 1 || right || p < 0.15 || p > 0.85) && (
                  <>
                    <rect
                      x={x - 20}
                      y="270"
                      width="40"
                      height="23"
                      rx="4"
                      fill="#fffef5"
                      opacity=".88"
                    />
                    <T x={x} y={287} size={16}>
                      {w.name}
                    </T>
                  </>
                )}
                {crimp && index === 1 && !right && p > 0.5 && (
                  <path
                    d={`M${x} ${314 + 100 * (p - 0.5)}v${15 + (i % 3) * 12}`}
                    stroke={w.color}
                    strokeWidth="13"
                    opacity={1 - phase(p, 0.6, 1)}
                  />
                )}
              </g>
            );
          })}
        </g>
      ))}
      {crimp && index === 0 && (
        <rect
          x="260"
          y={lerp(324, 450, p)}
          width="109"
          height="44"
          rx="14"
          fill="#9daeb7"
          opacity={1 - 0.6 * p}
        />
      )}
      {crimp && (
        <g data-unified-node="crimp-cutting-and-jacket">
          {index === 1 && (
            <>
              <rect
                x="143"
                y={lerp(380, 304, phase(p, 0, 0.5))}
                width="350"
                height="8"
                rx="3"
                fill="#6e8590"
              />
              <T x={550} y={75} size={22}>
                先对准剪口，再剪齐
              </T>
            </>
          )}
          {index >= 1 && (
            <rect
              x="278"
              y={index === 1 ? 355 : lerp(355, 314, inserted)}
              width="82"
              height="40"
              rx="10"
              fill="#9daeb7"
              stroke="#6f8b97"
              strokeWidth="2"
            />
          )}
        </g>
      )}
      {crimp && index === 3 && (
        <>
          <rect
            x="256"
            y={lerp(350, 319, p)}
            width="124"
            height="24"
            rx="5"
            fill="#ae9565"
          />
          <ArtSprite
            art="pliers"
            x={lerp(55, 345, p)}
            y={lerp(52, 205, p)}
            w={144}
            h={130}
          />
        </>
      )}
      {testing && (
        <>
          <Wire
            points={[
              [141, 478],
              [163, 360],
              [185, 326],
            ]}
            dashed
          />
          <Wire
            points={[
              [960, 478],
              [956, 360],
              [925, 326],
            ]}
            dashed
          />
          <Flow
            points={
              broken
                ? cablePoints(active, targets[active]).slice(0, 3)
                : cablePoints(active, targets[active])
            }
            p={broken ? Math.min(p, 0.96) : travel}
            color={gold}
          />
          <circle
            cx={pinX(targets[active], true)}
            cy="182"
            r="8"
            fill={travel > 0.91 && !broken ? teal : "#d2ddd8"}
          />
          <T x={550} y={75} size={25}>
            {broken
              ? "3 号线中间断开"
              : `本次检测  ${active + 1} → ${targets[active] + 1}`}
          </T>
        </>
      )}
      {test && index === 3 && (
        <>
          <path
            d="M430 417Q550 379 663 414M430 462Q550 506 663 463"
            stroke={red}
            fill="none"
            strokeWidth="4"
            strokeDasharray="9 6"
            strokeDashoffset={-p * 36}
          />
          <T x={550} y={382} size={20} color={red}>
            1 与 3 错误配对，2 与 6 错误配对
          </T>
        </>
      )}
      <Footer>
        {crimp
          ? "先排线、剪齐、推入与压接，另一端完成后再检测"
          : test
            ? "比较主机与远端的号码，还要检查物理线对"
            : "触点朝自己，线缆朝下。先辨一端，再核对两端的对应"}
      </Footer>
    </>
  );
}

export function DifferentialScene({ index, p }: PhysicalFrame) {
  const noise =
    index === 1
      ? 3 * p
      : index === 3
        ? 2 * phase(p, 0, 0.5) + phase(p, 0.5, 1)
        : 0;
  const bottom = index === 3 ? 2 * phase(p, 0, 0.5) : noise;
  const upperValue = 1 + noise,
    lowerValue = -1 + bottom,
    difference = upperValue - lowerValue;
  const wireY = (i: number, t: number) =>
    index === 2
      ? 351 - 36 * Math.cos(t * Math.PI * 4 + i * Math.PI)
      : 315 + i * 72;
  return (
    <>
      <Actor
        id="differential-sender"
        art="laptop"
        x={110}
        y={325}
        label="发送端"
      />
      <Actor
        id="differential-receiver"
        art="server"
        x={984}
        y={325}
        label="差分接收端"
      />
      <Actor
        id="interference-source"
        art="tower"
        x={550}
        y={108}
        w={125}
        h={115}
        label="外界干扰"
        opacity={index === 1 || index === 3 ? 1 : 0.28}
      />
      <g data-unified-node="balanced-pair">
        {[0, 1].map((i) => (
          <g key={i}>
            <path
              d={Array.from(
                { length: 150 },
                (_, n) =>
                  `${n ? "L" : "M"}${224 + n * 4.45} ${wireY(i, n / 149)}`,
              ).join(" ")}
              stroke={i ? blue : teal}
              strokeWidth="8"
              fill="none"
            />
            <Spark
              x={lerp(225, 887, p)}
              y={wireY(i, p)}
              color={i ? blue : teal}
            />
            <T x={236} y={wireY(i, 0) - 20} size={22} color={i ? blue : teal}>
              {i ? "−1" : "+1"}
            </T>
          </g>
        ))}
      </g>
      {(index === 1 || index === 3) &&
        [0, 1].map((i) => (
          <Flow
            key={i}
            points={[
              [520 + i * 48, 185],
              [520 + i * 48, wireY(i, 0.5) - 15],
            ]}
            p={p}
            color={red}
          />
        ))}
      {(index === 1 || index === 3) && (
        <g>
          <rect
            x="392"
            y="216"
            width="316"
            height="31"
            rx="8"
            fill="#faf9ee"
            opacity=".94"
          />
          <T x={550} y={239} size={21} color={red}>
            上线 +{noise.toFixed(1)} / 下线 +{bottom.toFixed(1)}
          </T>
        </g>
      )}
      <g data-unified-node="receiver-measurement">
        <path
          d="M860 403L860 438H1052"
          stroke="#b1c6be"
          strokeWidth="2"
          fill="none"
        />
        <T x={870} y={465} size={19}>
          同一把电压标尺，比较两点距离
        </T>
        <path d="M725 512H1015" stroke="#819c8d" strokeWidth="2" />
        {[-1, 0, 1, 2, 3, 4].map((v) => (
          <g key={v}>
            <path d={`M${725 + (v + 1) * 58} 507v10`} stroke="#819c8d" />
            <T x={725 + (v + 1) * 58} y={542} size={16}>
              {v}
            </T>
          </g>
        ))}
        <circle cx={725 + (upperValue + 1) * 58} cy="499" r="8" fill={teal} />
        <circle cx={725 + (lowerValue + 1) * 58} cy="524" r="8" fill={blue} />
        <T x={662} y={501} size={20} color={teal}>
          上线 {upperValue.toFixed(1)}
        </T>
        <T x={662} y={541} size={20} color={blue}>
          下线 {lowerValue.toFixed(1)}
        </T>
        <path
          d={`M${725 + (lowerValue + 1) * 58} 562v9h${58 * difference * (index === 0 ? p : 1)}v-9`}
          fill="none"
          stroke={gold}
          strokeWidth="3"
        />
        <T x={892} y={595} size={22} color={index === 3 ? red : teal}>
          差值 = {difference.toFixed(1)}
        </T>
      </g>
      <Actor
        id="pair-material"
        art="twisted"
        x={352}
        y={510}
        w={126}
        h={108}
        label="放大其中一个线对"
      />
      <Footer>
        {index === 3
          ? "不相同的干扰会留下残差"
          : index === 2
            ? "两根线轮流换位，有助于受到相近的干扰"
            : "接收端用两根导线之间的差恢复信号"}
      </Footer>
    </>
  );
}

export function CoaxUnified({ id, index, p }: PhysicalFrame) {
  const structure = id === "structure",
    colors = ["#7c909e", "#b1c0c8", "#e8d8a5", "#b77b3b"];
  const pulseX =
    index === 0
      ? lerp(250, 977, p)
      : p < 0.5
        ? lerp(250, 977, p * 2)
        : lerp(977, 250, p * 2 - 1);
  const reverse = index > 0 && p > 0.5,
    negative = index === 2;
  const sourceX = lerp(285, 725, p),
    echoX = lerp(977, 405, p);
  return (
    <>
      <Actor id="coax-sender" art="laptop" x={106} y={300} label="发送设备" />
      {structure ? (
        <Actor id="coax-end" art="server" x={990} y={300} label="接收设备" />
      ) : (
        <g data-unified-node="coax-end">
          {index === 0 ? (
            <ArtSprite art="load" x={915} y={240} w={150} h={120} />
          ) : (
            <>
              <path
                d="M882 300H977M882 315V345H977"
                fill="none"
                stroke="#859da7"
                strokeWidth="9"
              />
              <path d="M882 300H977" stroke={gold} strokeWidth="5" />
              <circle cx="977" cy="300" r="7" fill={gold} />
              <circle cx="977" cy="345" r="7" fill="#859da7" />
              {index === 2 && (
                <path
                  d="M977 300H1004V345H977"
                  fill="none"
                  stroke={gold}
                  strokeWidth="8"
                />
              )}
              <T x={1005} y={275} size={18}>
                中心导体
              </T>
              <T x={1005} y={375} size={18}>
                外导体
              </T>
            </>
          )}
          <T x={990} y={415} size={22}>
            {index === 0 ? "匹配负载" : index === 2 ? "导线短接" : "末端断开"}
          </T>
        </g>
      )}
      <Actor
        id="coax-connector"
        art="coax"
        x={150}
        y={100}
        w={140}
        h={105}
        label="同轴线接口"
      />
      <g data-unified-node="coax-cable">
        {structure ? (
          colors.map((color, i) => {
            const moved =
              i <= index && index < 3 ? lerp(0, -170 + i * 30, p) : 0;
            const h = 126 - i * 30;
            return (
              <g
                key={color}
                transform={`translate(0 ${moved})`}
                opacity={i <= index && index < 3 ? 0.76 : 1}
              >
                <rect
                  x={270 + i * 12}
                  y={300 - h / 2}
                  width={564 - i * 24}
                  height={h}
                  rx={h / 2}
                  fill={color}
                  stroke="#fff8e8"
                  strokeWidth="2"
                />
                {i === index && index < 3 && (
                  <T x={550} y={300 - h / 2 - 17} size={22}>
                    {["外护套", "金属外导体", "绝缘介质"][i]}
                  </T>
                )}
              </g>
            );
          })
        ) : (
          <>
            <path d="M220 300H882" stroke="#9fb6bf" strokeWidth="30" />
            <path d="M220 300H882" stroke="#d4b071" strokeWidth="5" />
          </>
        )}
      </g>
      <Wire
        points={[
          [182, 300],
          [263, 300],
        ]}
      />
      <Wire
        points={[
          [835, 300],
          [916, 300],
        ]}
      />
      {structure && index === 3 && (
        <g transform={`translate(${lerp(-65, 0, p)} 0)`}>
          <path
            d="M850 240H927V266H879M850 360H927V334H879"
            stroke="#869da8"
            strokeWidth="13"
            fill="none"
          />
          <path d="M850 300H928" stroke="#b77b3b" strokeWidth="15" />
        </g>
      )}
      {!structure && index < 3 && (
        <>
          <path
            d={`M${pulseX - 32} 298h15v${reverse && negative ? 57 : -57}h34v${reverse && negative ? -57 : 57}h15`}
            stroke={reverse ? red : teal}
            strokeWidth="5"
            fill="none"
            opacity={index === 0 ? 1 - phase(p, 0.92, 1) : 1}
          />
          <T x={550} y={414} size={24}>
            {reverse
              ? negative
                ? "返回电压翻到基线下方"
                : "返回电压仍朝上"
              : "同一个正电压脉冲向末端传播"}
          </T>
        </>
      )}
      {!structure && index === 3 && (
        <>
          <path
            d={Array.from({ length: 235 }, (_, i) => {
              const x = 235 + i * 2.8,
                value =
                  Math.exp(-(((x - sourceX) / 37) ** 8)) +
                  Math.exp(-(((x - echoX) / 37) ** 8));
              return `${i ? "L" : "M"}${x} ${300 - 53 * value}`;
            }).join(" ")}
            fill="none"
            stroke={red}
            strokeWidth="5"
          />
          <T x={sourceX} y={402} size={21}>
            新信号 →
          </T>
          <T x={echoX} y={210} size={21}>
            ← 旧回波
          </T>
        </>
      )}
      <g data-unified-node="coax-cross-section">
        {colors.map((c, i) => (
          <circle
            key={c}
            cx="550"
            cy="500"
            r={70 - i * 17}
            fill={c}
            stroke="white"
            strokeWidth="2"
          />
        ))}
        <path
          d="M550 430V376"
          stroke="#9fb0a5"
          strokeWidth="2"
          strokeDasharray="5 5"
        />
        <T x={720} y={494} size={19}>
          同一根线的端面
        </T>
        <T x={720} y={527} size={19}>
          中心与外导体分别连接
        </T>
      </g>
      <Footer>
        {structure
          ? "整个同心结构构成传输线，接头需保持隔离并匹配阻抗"
          : "末端接法改变回波，回波又影响同一根线上的后续信号"}
      </Footer>
    </>
  );
}
