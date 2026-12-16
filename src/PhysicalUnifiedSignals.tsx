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
  lerp,
  phase,
  sequence,
  red,
  teal,
  type PhysicalFrame,
  type Point,
} from "./PhysicalUnifiedPrimitives";

function SignalBench({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Actor
        id="signal-source"
        art="laptop"
        x={100}
        y={302}
        w={155}
        h={137}
        label="发送设备"
      />
      <Actor
        id="signal-destination"
        art="server"
        x={1000}
        y={302}
        w={145}
        h={139}
        label="接收设备"
      />
      <Wire
        points={[
          [173, 325],
          [245, 325],
          [855, 325],
          [925, 325],
        ]}
        width={12}
        color="#cdded2"
      />
      <path
        d="M230 180V465H870V180"
        stroke="#cfdbce"
        strokeWidth="2"
        fill="none"
      />
      {children}
    </>
  );
}

export function EncodingUnified({ id, index, p }: PhysicalFrame) {
  const rates = id === "rates",
    mod = id === "modulation",
    man = !rates && !mod && index >= 2,
    read = !rates && (mod ? index === 3 : index === 1 || index === 3);
  const count = rates && index === 3 ? 8 : 4,
    bits = mod ? "1010" : "1011",
    symbols = rates
      ? index === 0
        ? ["1", "0", "1", "1"]
        : ["00", "01", "10", "11", "00", "01", "10", "11"].slice(0, count)
      : bits.split("");
  const symbolClock = sequence(p, count);
  const current = symbolClock.index,
    unit = 580 / count;
  const visible = read ? 1 : p;
  const waveform = Array.from(
    { length: Math.max(2, Math.round(580 * visible)) },
    (_, i) => {
      const q = (i / 580) * count,
        s = Math.min(count - 1, Math.floor(q)),
        f = q - s,
        b = Number(symbols[s]);
      let v = 0;
      if (rates) v = index === 0 ? (b ? 45 : -45) : [-60, -20, 20, 60][s % 4];
      else if (mod) {
        const bit = Number(symbols[s]);
        v =
          (index === 0 ? (bit ? 66 : 23) : 53) *
          Math.sin(
            f * Math.PI * (index === 1 ? (bit ? 8 : 4) : 6) +
              (index >= 2 ? (bit ? 0 : Math.PI) : 0),
          );
      } else v = man ? (f < 0.5 !== Boolean(b) ? 52 : -52) : b ? 52 : -52;
      return `${i ? "L" : "M"}${260 + i} ${325 - v}`;
    },
  ).join(" ");
  const received = read || rates ? Math.floor(p * count) : 0;
  return (
    <SignalBench>
      <T x={550} y={80} size={27}>
        {rates
          ? "同一秒内，每个码元带来多少位？"
          : mod
            ? ["用高矮区分", "用疏密区分", "用相位区分", "带着参考相位接收"][
                index
              ]
            : man
              ? "同一份 1011，改用中点跳变"
              : "同一份 1011，先用高低电平"}
      </T>
      <g data-unified-node="encoder-bits">
        {symbols.map((s, i) => (
          <g key={i}>
            <BitBox
              x={260 + (i + 0.5) * unit}
              y={151}
              value={s}
              on={i === current}
            />
            <path
              d={`M${260 + i * unit} 202V434`}
              stroke="#bacfc3"
              strokeWidth="1"
              strokeDasharray="5 7"
            />
            {i === current && (
              <path
                d={`M${260 + (i + 0.5) * unit} 179v${lerp(5, 55, symbolClock.progress)}`}
                stroke={gold}
                strokeWidth="4"
              />
            )}
          </g>
        ))}
      </g>
      <g data-unified-node="physical-waveform">
        <path
          d={waveform}
          stroke={teal}
          strokeWidth="5"
          fill="none"
          strokeLinejoin="round"
        />
        <Spark x={lerp(260, 840, p)} y={325} color={gold} />
        {read && (
          <path
            d={`M${lerp(260, 840, p)} 214V430`}
            stroke={red}
            strokeWidth="3"
          />
        )}
        {mod && index === 3 && (
          <path
            d={Array.from(
              { length: 580 },
              (_, i) =>
                `${i ? "L" : "M"}${260 + i} ${325 - 53 * Math.sin(((i / 145) % 1) * Math.PI * 6)}`,
            ).join(" ")}
            fill="none"
            stroke={blue}
            strokeWidth="2"
            strokeDasharray="6 7"
            opacity=".6"
          />
        )}
      </g>
      <T x={550} y={449} size={20}>
        横轴是时间 → 每一格的时间相等
      </T>
      <g data-unified-node="receiver-register">
        <path
          d="M1000 399V460H850"
          fill="none"
          stroke="#acbfae"
          strokeWidth="2"
        />
        <T x={550} y={500} size={22}>
          {rates ? "已收到的码元与比特" : "接收设备按本次约定读回"}
        </T>
        {symbols.map((s, i) => (
          <BitBox
            key={i}
            x={260 + (i + 0.5) * unit}
            y={541}
            value={i < received ? s : "·"}
            on={i < received}
            color={blue}
          />
        ))}
      </g>
      {rates && (
        <T x={550} y={589} size={21}>
          已过 {p.toFixed(2)} s · 收到 {received} 个码元、
          {received * (index === 0 ? 1 : 2)} 位
        </T>
      )}
      <Footer>
        {rates
          ? `一秒 ${count} 个码元，每个 ${index === 0 ? 1 : 2} 位 → ${count * (index === 0 ? 1 : 2)} bit/s（理想示例）`
          : mod
            ? index === 3
              ? "蓝色虚线是同步参考相位；接收机据此判读每一格"
              : "发送端逐格改变载波的一个属性，接收端需要知道同一套约定"
            : man
              ? "本例：1 在位中点上跳，0 在位中点下跳；双方使用同一约定"
              : "本例：1 为高电平，0 为低电平；连续两个 1 仍占两个时间格"}
      </Footer>
    </SignalBench>
  );
}

const people = ["studentA", "studentB", "studentC"] as const,
  colors = [teal, blue, gold],
  ys = [150, 315, 480];
export function MultiplexUnified({ id, index, p }: PhysicalFrame) {
  const tdm = id === "tdm",
    wdm = id === "wdm",
    cdm = id === "cdm";
  if (cdm) return <CodeSharing index={index} p={p} id={id} />;
  const slotClock = sequence(p, tdm && index === 0 ? 1 : 6);
  const table = tdm && index === 3 ? [0, 2, 0, 2, 0, 2] : [0, 1, 2, 0, 1, 2],
    slot = slotClock.index,
    owner = table[slot],
    local = slotClock.progress;
  const pause = (index === 3 && !tdm) || (tdm && index === 2);
  return (
    <>
      {people.map((art, i) => (
        <Actor
          key={i}
          id={`sender-${i}`}
          art={art}
          x={79}
          y={ys[i]}
          w={99}
          h={105}
          label={`${"ABC"[i]} 发消息`}
        />
      ))}
      <Actor
        id="multiplexer"
        art="mux"
        x={320}
        y={315}
        w={128}
        h={117}
        label={wdm ? "合波器" : "复用设备"}
      />
      <Actor
        id="demultiplexer"
        art="mux"
        x={804}
        y={315}
        w={128}
        h={117}
        label={wdm ? "分波器" : "接收端选择"}
      />
      {people.map((_, i) => (
        <Actor
          key={i}
          id={`receiver-${i}`}
          art="server"
          x={1006}
          y={ys[i]}
          w={106}
          h={98}
          label={`${"ABC"[i]} 的接收者`}
        />
      ))}
      {ys.map((y, i) => (
        <g key={i}>
          <Wire
            points={[
              [131, y],
              [226, y],
              [280, 315],
            ]}
            color={colors[i]}
          />
          <Wire
            points={[
              [850, 315],
              [915, y],
              [953, y],
            ]}
            color={colors[i]}
          />
        </g>
      ))}
      <g data-unified-node="one-shared-medium">
        <path
          d="M380 315H745"
          stroke="#d9e5d6"
          strokeWidth="100"
          strokeLinecap="round"
        />
        <path d="M380 265H745M380 365H745" stroke="#afc4b5" strokeWidth="2" />
      </g>
      <T x={560} y={224} size={24}>
        {wdm
          ? "一根主干光纤"
          : tdm
            ? "同一条共享链路"
            : "同一条链路的不同频率成分"}
      </T>
      {tdm ? (
        <>
          <g data-unified-node="slot-clock">
            {table.map((v, i) => (
              <g key={i}>
                <rect
                  x={375 + i * 63}
                  y="100"
                  width="57"
                  height="59"
                  rx="8"
                  fill={i === slot ? colors[v] : "#f9f8ed"}
                  stroke={colors[v]}
                  strokeWidth="2"
                />
                <T
                  x={403 + i * 63}
                  y={136}
                  size={23}
                  color={i === slot ? "white" : colors[v]}
                >
                  {pause && v === 1 ? "空" : "ABC"[v]}
                </T>
              </g>
            ))}
            <T x={564} y={188} size={20}>
              时间表从左向右执行 →
            </T>
          </g>
          {!(pause && owner === 1) && (
            <Flow
              points={
                index === 0
                  ? [
                      [131, 150],
                      [226, 150],
                      [320, 315],
                      [745, 315],
                      [850, 315],
                      [915, 150],
                      [953, 150],
                    ]
                  : [
                      [131, ys[owner]],
                      [226, ys[owner]],
                      [320, 315],
                      [745, 315],
                      [850, 315],
                      [915, ys[owner]],
                      [953, ys[owner]],
                    ]
              }
              p={index === 0 ? p : local}
              color={colors[index === 0 ? 0 : owner]}
              label={`${"ABC"[index === 0 ? 0 : owner]} 的一份`}
            />
          )}
          {pause && owner === 1 && (
            <path
              d={`M${lerp(380, 745, local)} 281V349`}
              stroke={blue}
              strokeWidth="3"
              strokeDasharray="6 5"
            />
          )}
        </>
      ) : wdm ? (
        <>
          {ys.map(
            (y, i) =>
              !(pause && i === 1) && (
                <Flow
                  key={i}
                  points={
                    index === 0
                      ? [
                          [131, y],
                          [226, y],
                          [320, 315],
                        ]
                      : index === 1
                        ? [
                            [320, 315],
                            [380, 300 + i * 15],
                            [745, 300 + i * 15],
                            [804, 315],
                          ]
                        : index === 2
                          ? [
                              [804, 315],
                              [915, y],
                              [953, y],
                            ]
                          : [
                              [131, y],
                              [226, y],
                              [320, 315],
                              [380, 300 + i * 15],
                              [745, 300 + i * 15],
                              [804, 315],
                              [915, y],
                              [953, y],
                            ]
                  }
                  p={p}
                  color={colors[i]}
                />
              ),
          )}
          {[0, 1, 2].map((i) => (
            <path
              key={i}
              d={`M380 ${300 + i * 15}H745`}
              stroke={colors[i]}
              strokeWidth="3"
              opacity={pause && i === 1 ? 0.15 : 0.7}
            />
          ))}
          <T x={560} y={132} size={24}>
            颜色标记不同波长，不是三根主干
          </T>
        </>
      ) : (
        <>
          <g data-unified-node="frequency-allocation">
            {colors.map((c, i) => (
              <g key={c}>
                <rect
                  x={385 + i * 120}
                  y={106}
                  width="98"
                  height={index === 0 ? lerp(0, 54, p) : 54}
                  fill={c}
                  opacity={pause && i === 1 ? 0.15 : 0.6}
                />
                <T x={432 + i * 120} y={192} size={20}>
                  {"ABC"[i]} 频带
                </T>
              </g>
            ))}
            <path d="M376 163H747" stroke="#8ba496" strokeWidth="2" />
            <T x={760} y={164} size={17} anchor="start">
              频率→
            </T>
          </g>
          {colors.map((c, i) => (
            <g key={c} opacity={index === 2 && i !== 1 ? 0.2 : 1}>
              <path
                d={Array.from(
                  { length: 160 },
                  (_, n) =>
                    `${n ? "L" : "M"}${380 + n * 2.28} ${295 + i * 21 - (pause && i === 1 ? 0 : 8 * Math.sin(n * (0.14 + i * 0.11) - p * 20))}`,
                ).join(" ")}
                fill="none"
                stroke={c}
                strokeWidth="3"
              />
              {!(pause && i === 1) && !(index === 2 && i !== 1) && (
                <Flow
                  points={
                    index === 2
                      ? [
                          [804, 315],
                          [915, ys[i]],
                          [953, ys[i]],
                        ]
                      : [
                          [131, ys[i]],
                          [226, ys[i]],
                          [320, 315],
                          [804, 315],
                        ]
                  }
                  p={p}
                  color={c}
                />
              )}
            </g>
          ))}
          {index === 2 && (
            <rect
              x="776"
              y="242"
              width="57"
              height="146"
              rx="12"
              fill="none"
              stroke={blue}
              strokeWidth="5"
            />
          )}
        </>
      )}
      <Footer>
        {tdm
          ? index === 3
            ? "按需求分配时隙，需要随每份数据标明归属"
            : "固定时隙按时间表轮流，空格也消耗时间"
          : wdm
            ? "三路在共享纤芯里同时传输，到另一端再按波长分开"
            : "频带之间留出隔离。共享链路中的三条曲线表示频率成分"}
      </Footer>
    </>
  );
}

function CodeSharing({ index, p }: PhysicalFrame) {
  const decode = index >= 2,
    negative = index === 3;
  const chipClock = sequence(decode ? phase(p, 0, 2 / 3) : p, 2);
  const column = chipClock.index,
    q = chipClock.progress;
  const flip = phase(p, 0.35, 1),
    average = decode ? phase(p, 2 / 3, 1) : 0;
  const inputA = [1, 1],
    inputB = [-1, 1],
    mix = [0, 2],
    code = negative ? [1, -1] : [1, 1];
  return (
    <>
      <Actor
        id="code-sender-a"
        art="studentA"
        x={100}
        y={180}
        w={145}
        h={145}
        label="A 发 +1"
      />
      <Actor
        id="code-sender-b"
        art="studentB"
        x={100}
        y={430}
        w={145}
        h={145}
        label="B 发 −1"
      />
      <Actor
        id="code-summing-point"
        art="mux"
        x={474}
        y={307}
        w={133}
        h={122}
        label="同一拍叠加"
      />
      <Actor
        id="code-receiver"
        art="server"
        x={1000}
        y={307}
        w={140}
        h={145}
        label="接收设备"
      />
      <Wire
        points={[
          [165, 180],
          [375, 180],
          [474, 307],
          [920, 307],
        ]}
      />
      <Wire
        points={[
          [165, 430],
          [375, 430],
          [474, 307],
        ]}
      />
      <g data-unified-node="code-a">
        <T x={282} y={109} size={23}>
          码 [+1, +1]
        </T>
        {inputA.map((v, i) => (
          <BitBox
            key={i}
            x={243 + i * 78}
            y={178}
            value={String(v)}
            on={i === column}
          />
        ))}
      </g>
      <g data-unified-node="code-b">
        <T x={282} y={505} size={23}>
          码 [+1, −1] × (−1)
        </T>
        {inputB.map((v, i) => (
          <g
            key={i}
            transform={`translate(${243 + i * 78} 430) scale(${index === 0 ? Math.abs(Math.cos(flip * Math.PI)) : 1} 1)`}
          >
            <BitBox
              x={0}
              y={0}
              value={String(index === 0 && flip < 0.5 ? -v : v)}
              on={i === column}
              color={blue}
            />
          </g>
        ))}
      </g>
      <g data-unified-node="mixed-chips">
        <T x={666} y={208} size={23}>
          信道中的两拍
        </T>
        {mix.map((v, i) => (
          <BitBox
            key={i}
            x={620 + i * 90}
            y={307}
            value={
              index === 0 ||
              (index === 1 && (i > column || (i === column && q < 0.8)))
                ? "·"
                : String(v)
            }
            on={i === column}
            color={gold}
          />
        ))}
      </g>
      {index === 0 && (
        <Flow
          points={
            p <= 0.35
              ? [
                  [160, 180],
                  [243, 178],
                  [321, 178],
                ]
              : [
                  [160, 430],
                  [243, 430],
                  [321, 430],
                ]
          }
          p={p <= 0.35 ? phase(p, 0, 0.35) : phase(p, 0.35, 1)}
          color={p <= 0.35 ? teal : blue}
        />
      )}
      {index === 1 &&
        [180, 430].map((y, i) => (
          <Flow
            key={y}
            points={[
              [243 + column * 78, y],
              [375, y],
              [474, 307],
              [620 + column * 90, 307],
            ]}
            p={q}
            color={i ? blue : teal}
          />
        ))}
      {decode && (
        <Flow
          points={[
            [620 + column * 90, 307],
            [960, 307],
            [1000, 410],
            [696 + column * 130, 522],
          ]}
          p={q}
          color={negative ? blue : teal}
        />
      )}
      <g data-unified-node="correlation-circuit">
        <path
          d="M1000 410V452H650"
          stroke="#a2b8a9"
          strokeWidth="2"
          fill="none"
        />
        <T x={752} y={467} size={23}>
          {decode
            ? `用 ${negative ? "B" : "A"} 的码逐拍相乘`
            : index === 0
              ? "先把一位数据换成两拍发送符号"
              : "同一列相加：左拍 0，右拍 +2"}
        </T>
        {decode &&
          mix.map((v, i) => (
            <g key={i}>
              <rect
                x={640 + i * 130}
                y="491"
                width="112"
                height="45"
                rx="8"
                fill={i <= column ? "#e3eee2" : "#f5f4e8"}
                stroke="#abc4ad"
              />
              <T x={696 + i * 130} y={522} size={22}>
                {v} × {code[i]}
                {i < column || q > 0.9 ? ` = ${v * code[i]}` : ""}
              </T>
            </g>
          ))}
        {decode &&
          average > 0 &&
          [0, 1].map((i) => (
            <g
              key={i}
              transform={`translate(${lerp(696 + i * 130, 767, average)} ${lerp(522, 552, average)})`}
            >
              <circle
                r={lerp(20, 25, average)}
                fill={i ? blue : teal}
                opacity={1 - average * 0.75}
              />
              {average < 0.65 && (
                <T x={0} y={7} size={19} color="white">
                  {mix[i] * code[i]}
                </T>
              )}
            </g>
          ))}
        {decode && (
          <T x={767} y={590} size={24} color={negative ? blue : teal}>
            {p === 1
              ? `(0 ${negative ? "−" : "+"} 2) ÷ 2 = ${negative ? "−1" : "＋1"}`
              : average > 0
                ? "把两拍结果合起来，再除以 2"
                : "先逐拍相乘，等两拍算齐"}
          </T>
        )}
      </g>
      <Footer>
        理想两拍例子：同步、等功率、使用正交码。先同拍相加，再用各自的码分离
      </Footer>
    </>
  );
}
