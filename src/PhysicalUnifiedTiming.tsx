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

export function DelayUnified({ id, index, p }: PhysicalFrame) {
  const transmission = id === "transmission",
    propagation = id === "propagation",
    arrival = id === "arrival";
  const txTime = arrival ? 12 : transmission && index === 2 ? 2 : 4;
  const propTime = arrival ? 6 : propagation && index === 1 ? 6 : 3;
  const time = arrival
    ? index === 0
      ? 6 * p
      : index === 1
        ? 6 + 6 * p
        : index === 2
          ? 12 + 6 * p
          : 6 + 0.001 * p
    : transmission
      ? index === 0
        ? 0.5 * p
        : index === 1
          ? 0.5 + 3.5 * p
          : index === 2
            ? 2 * p
            : 4 + 3 * p
      : propTime * p;
  const channelStart = 280,
    channelEnd = 870,
    span = channelEnd - channelStart;
  const leading = channelStart + (span * time) / propTime,
    trailing = channelStart + (span * (time - txTime)) / propTime;
  const front = clamp(time / propTime),
    tail = clamp((time - txTime) / propTime),
    received = clamp((time - propTime) / txTime),
    sent = clamp(time / txTime);
  const dual = propagation && index === 3;
  const bits = "10110010";
  return (
    <>
      <Actor
        id="delay-source"
        art="laptop"
        x={105}
        y={294}
        w={165}
        h={143}
        label="发送端"
      />
      <Actor
        id="delay-receiver"
        art="server"
        x={1000}
        y={294}
        w={145}
        h={146}
        label="接收端"
      />
      <Wire
        points={[
          [178, 317],
          [280, 317],
        ]}
        width={8}
      />
      <Wire
        points={[
          [870, 317],
          [931, 317],
        ]}
        width={8}
      />
      <g data-unified-node="transmitting-port">
        <path d="M268 267V366M289 267V366" stroke="#678f7b" strokeWidth="7" />
        <T x={279} y={408} size={22}>
          发送口
        </T>
      </g>
      <g data-unified-node="delay-link">
        <path
          d="M300 317H870"
          stroke="#dce7da"
          strokeWidth="54"
          strokeLinecap="round"
        />
        {dual ? (
          <>
            <Wire
              points={[
                [300, 274],
                [580, 274],
                [870, 274],
              ]}
              color={gold}
            />
            <Wire
              points={[
                [300, 354],
                [580, 354],
                [870, 354],
              ]}
              color={teal}
            />
            <Spark
              x={lerp(300, 870, Math.min(1, p * 2))}
              y={274}
              color={gold}
            />
            <Spark x={lerp(300, 870, p)} y={354} />
            <T x={575} y={242} size={21}>
              300 km：1.5 ms 到达
            </T>
            <T x={575} y={398} size={21}>
              600 km：3 ms 到达
            </T>
          </>
        ) : arrival ? (
          <>
            <rect
              x={channelStart + span * tail}
              y="300"
              width={Math.max(0, span * (front - tail))}
              height="34"
              rx="6"
              fill={teal}
              opacity=".65"
            />
            {leading <= channelEnd && (
              <path d={`M${leading} 281V354`} stroke={gold} strokeWidth="5" />
            )}
            {trailing >= channelStart && trailing <= channelEnd && (
              <path d={`M${trailing} 281V354`} stroke={blue} strokeWidth="5" />
            )}
            <T x={575} y={234} size={23}>
              连续信号带：前沿先到，后沿最后到
            </T>
          </>
        ) : propagation ? (
          <>
            <Spark
              x={lerp(channelStart, channelEnd, p)}
              y={317}
              color={gold}
              label="第一位前沿"
            />
            {index === 2 &&
              Array.from({ length: 10 }, (_, i) => {
                const x = leading - i * 30;
                return x >= channelStart && x <= channelEnd ? (
                  <rect
                    key={i}
                    x={x - 12}
                    y="307"
                    width="21"
                    height="20"
                    fill={teal}
                  />
                ) : null;
              })}
            <T x={575} y={234} size={23}>
              {index === 1 ? "1200 公里" : "600 公里"} · 200 km/ms
            </T>
          </>
        ) : (
          <>
            {bits.split("").map((b, i) => {
              const bitDuration = txTime / 8;
              const left =
                  channelStart +
                  (span * (time - (i + 1) * bitDuration)) / propTime,
                right =
                  channelStart + (span * (time - i * bitDuration)) / propTime;
              const visibleLeft = Math.max(channelStart, left),
                visibleRight = Math.min(channelEnd, right);
              return visibleRight > visibleLeft ? (
                <g key={i}>
                  <rect
                    x={visibleLeft}
                    y="297"
                    width={Math.max(0, visibleRight - visibleLeft - 1)}
                    height="40"
                    fill={i === 7 ? blue : teal}
                    opacity=".8"
                  />
                  {visibleRight - visibleLeft > 23 && (
                    <T
                      x={(visibleLeft + visibleRight) / 2}
                      y={325}
                      size={23}
                      color="white"
                    >
                      {b}
                    </T>
                  )}
                </g>
              ) : null;
            })}
            <T x={575} y={230} size={23}>
              {index === 2 ? "4 kbit/s：每位 0.25 ms" : "2 kbit/s：每位 0.5 ms"}
            </T>
          </>
        )}
      </g>
      <g data-unified-node="source-queue">
        <T x={165} y={463} size={21}>
          {arrival
            ? "整份数据发送进度"
            : propagation
              ? index === 2
                ? "提高发送速率"
                : "发送端持续送出"
              : "发送端等待出门的八位"}
        </T>
        {transmission ? (
          bits.split("").map((b, i) => (
            <g
              key={i}
              transform={`translate(${40 + i * 36} 506) scale(.82 1)`}
              opacity={time >= ((i + 1) * txTime) / 8 ? 0.15 : 1}
            >
              <BitBox x={0} y={0} value={b} color={i === 7 ? blue : teal} />
            </g>
          ))
        ) : (
          <rect
            x="44"
            y="491"
            width={235 * sent}
            height="23"
            rx="8"
            fill={teal}
          />
        )}
        <T x={160} y={559} size={22}>
          {transmission
            ? `已发完 ${Math.min(8, Math.floor(time / (txTime / 8) + 1e-9))} 位`
            : arrival
              ? `${Math.round(sent * 100)}% 已发出`
              : index === 2
                ? "后续位更密，前沿速度不变"
                : "比较时保持介质速度相同"}
        </T>
      </g>
      <g data-unified-node="arrival-meter">
        <T x={967} y={463} size={21}>
          {arrival && index === 3 ? "第一位的接收窗口" : "接收端看到的状态"}
        </T>
        <rect x="855" y="491" width="213" height="25" rx="7" fill="#e4e9db" />
        <rect
          x="855"
          y="491"
          width={
            213 *
            (arrival && index === 3
              ? p
              : propagation
                ? p === 1
                  ? 1
                  : 0
                : received)
          }
          height="25"
          rx="7"
          fill={blue}
        />
        <T x={962} y={558} size={21}>
          {arrival && index === 3
            ? `${(6 + 0.001 * p).toFixed(4)} ms`
            : propagation
              ? p === 1
                ? "第一位前沿已到"
                : "第一位仍在路上"
              : received === 1
                ? "数据已经收齐"
                : received > 0
                  ? "正在收，尚未收齐"
                  : time >= propTime
                    ? "前沿刚到，尚未收齐"
                    : "等待信号到达"}
        </T>
      </g>
      <T x={550} y={104} size={29}>
        时钟 {time.toFixed(arrival && index === 3 ? 4 : 2)} ms
      </T>
      <Footer>
        {arrival && index === 3
          ? "图上放大 1 μs：前沿到达不等于整位已经接收完整"
          : arrival
            ? "同一份数据：发送 12 ms + 单程传播 6 ms = 收齐 18 ms"
            : transmission
              ? "发送时延看尾部何时离开发送口；传播时延看信号在介质里走多久"
              : dual
                ? "图中两条路线按显示宽度对齐；物理长度不同，同一时刻短链路先到"
                : "传播时延 = 距离 ÷ 传播速度，发送更多比特不会让前沿跑得更快"}
      </Footer>
    </>
  );
}

export function CommunicationUnified({ id, index, p }: PhysicalFrame) {
  const directions = id === "directions",
    skew = id === "skew";
  const ys = [228, 284, 340, 396],
    arrivals = [0.12, 0.18, 0.24, 0.6],
    sample = skew
      ? index === 0
        ? 0.5 * p
        : index === 1
          ? 0.5
          : index === 2
            ? 0.5 + 0.4 * p
            : 0.5 + 0.85 * p
      : index === 3
        ? 0.7 * p
        : 0;
  const parallel = !directions && (skew || index === 1 || index === 3),
    serialSlot = sequence(p, 8).index,
    parallelSlot = sequence(p, 2).index;
  const bits = "10110010",
    q = sequence(p, parallel ? 2 : 8).progress;
  const collected = parallel ? Math.floor(p * 2) * 4 : Math.floor(p * 8);
  const sampleValues = arrivals.map((a, i) =>
    sample >= a ? (sample > 1.15 + i * 0.05 ? "0" : "1") : "0",
  );
  const registerValues =
    skew && index === 2 && p < 1 ? ["1", "1", "1", "0"] : sampleValues;
  return (
    <>
      <Actor
        id="communication-a"
        art={directions ? "studentA" : "laptop"}
        x={100}
        y={312}
        w={150}
        h={145}
        label={directions ? "A 同学" : "发送设备"}
      />
      <Actor
        id="communication-b"
        art={directions ? "studentB" : "server"}
        x={1000}
        y={312}
        w={145}
        h={145}
        label={directions ? "B 同学" : "接收设备"}
      />
      {directions ? (
        <>
          <g data-unified-node="duplex-paths">
            <Wire
              points={[
                [185, 270],
                [910, 270],
              ]}
              color={teal}
            />
            <Wire
              points={[
                [910, 366],
                [185, 366],
              ]}
              color={index === 0 ? "#dce1d3" : blue}
            />
            {index === 0 || index >= 2 ? (
              <Flow
                points={[
                  [185, 270],
                  [910, 270],
                ]}
                p={p}
                color={teal}
                label="A 的消息"
              />
            ) : p <= 0.5 ? (
              <Flow
                points={[
                  [185, 270],
                  [910, 270],
                ]}
                p={p * 2}
                color={teal}
                label="A 先说"
              />
            ) : (
              <Flow
                points={[
                  [910, 366],
                  [185, 366],
                ]}
                p={(p - 0.5) * 2}
                color={blue}
                label="B 再说"
              />
            )}
            {index === 2 && (
              <Flow
                points={[
                  [910, 366],
                  [185, 366],
                ]}
                p={p}
                color={blue}
                label="B 的消息"
              />
            )}
          </g>
          <Actor
            id="simplex-example"
            art="tower"
            x={333}
            y={103}
            w={105}
            h={99}
            label="广播关系"
            opacity={index === 0 ? 1 : 0.25}
          />
          <Actor
            id="halfduplex-example"
            art="walkie"
            x={550}
            y={103}
            w={105}
            h={99}
            label="对讲关系"
            opacity={index === 1 ? 1 : 0.25}
          />
          <Actor
            id="fullduplex-example"
            art="phone"
            x={766}
            y={103}
            w={105}
            h={99}
            label="全双工关系"
            opacity={index >= 2 ? 1 : 0.25}
          />
          <T x={550} y={488} size={26}>
            {
              [
                "A 发，B 收",
                "先 A→B，结束后 B→A",
                "两个方向同时前进",
                "只有 A 此刻有消息",
              ][index]
            }
          </T>
          <Footer>
            箭头表示数据能走的方向；是否正在说话，与通信关系具备的能力不同
          </Footer>
        </>
      ) : (
        <>
          <g data-unified-node="communication-lanes">
            {ys.map((y, i) => {
              const lane = parallel || i === 0,
                late = skew || index === 3;
              const points: Point[] = [
                [190, y],
                [i === 3 && late ? 400 : 330, y],
                [i === 3 && late ? 465 : 660, i === 3 && late ? y + 47 : y],
                [i === 3 && late ? 655 : 785, i === 3 && late ? y + 47 : y],
                [870, y],
              ];
              const travel = late ? clamp(sample / arrivals[i]) : q;
              return (
                <g key={i} opacity={lane ? 1 : 0.12}>
                  <Wire points={points} color={i === 3 ? gold : teal} />
                  {lane && (
                    <Flow
                      points={points}
                      p={travel}
                      color={i === 3 ? gold : teal}
                      label={
                        late
                          ? "新位 1"
                          : bits[parallel ? parallelSlot * 4 + i : serialSlot]
                      }
                    />
                  )}
                  <T x={214} y={y - 24} size={18}>
                    {i + 1} 路
                  </T>
                  <BitBox
                    x={900}
                    y={y}
                    value={
                      late
                        ? sampleValues[i]
                        : lane && (p === 1 || q > 0.91)
                          ? bits[parallel ? parallelSlot * 4 + i : serialSlot]
                          : "·"
                    }
                    on={late ? sample >= arrivals[i] : q > 0.91 || p === 1}
                    color={i === 3 ? gold : teal}
                  />
                </g>
              );
            })}
          </g>
          <g data-unified-node="source-word">
            <T x={550} y={70} size={27}>
              {skew
                ? "同一组四位，从 0000 换到 1111"
                : index === 3
                  ? "同一拍发出的四位，能否一起到齐？"
                  : "同一份数据 10110010"}
            </T>
            {!skew && index === 3 && (
              <T x={550} y={128} size={23}>
                本次对照：旧值 0000 → 新值 1111
              </T>
            )}
            {!skew &&
              index < 3 &&
              bits
                .split("")
                .map((v, i) => (
                  <BitBox
                    key={i}
                    x={337 + i * 60}
                    y={128}
                    value={v}
                    on={
                      parallel
                        ? Math.floor(i / 4) === parallelSlot
                        : i === serialSlot
                    }
                  />
                ))}
          </g>
          <g data-unified-node="receiver-sampling-register">
            <path
              d="M1000 417V480H740"
              stroke="#b7c7b4"
              strokeWidth="2"
              fill="none"
            />
            {skew || index === 3 ? (
              <>
                <T x={773} y={493} size={21}>
                  {skew && index === 2 && p < 1
                    ? "寄存器保留上次结果"
                    : `接收寄存器 · ${sample.toFixed(2)}T`}
                </T>
                {registerValues.map((v, i) => (
                  <g
                    key={i}
                    transform={`translate(0 ${skew && index === 1 ? lerp(-45, 0, p) : 0})`}
                  >
                    <BitBox
                      x={681 + i * 58}
                      y={539}
                      value={v}
                      on={true}
                      color={i === 3 && v === "0" ? red : blue}
                    />
                  </g>
                ))}
                <path d="M244 540H578" stroke="#c7d4c0" strokeWidth="12" />
                <path d="M371 540H510" stroke={teal} strokeWidth="15" />
                <path
                  d={`M${244 + (334 * sample) / 1.5} 515v50`}
                  stroke={red}
                  strokeWidth="4"
                />
                <T x={408} y={498} size={20}>
                  本组全部稳定的采样窗口
                </T>
                <T x={266} y={583} size={17}>
                  0T
                </T>
                <T x={575} y={583} size={17}>
                  1.5T
                </T>
              </>
            ) : (
              <>
                <T x={550} y={506} size={23}>
                  原节拍尺：已用 {(p * (index === 0 ? 8 : 2)).toFixed(1)} 拍
                </T>
                {bits.split("").map((b, i) => (
                  <BitBox
                    key={i}
                    x={337 + i * 60}
                    y={553}
                    value={i < collected ? b : "·"}
                    on={i < collected}
                    color={blue}
                  />
                ))}
              </>
            )}
          </g>
          <Footer>
            {skew
              ? "采样必须落在所有线都稳定的窗口，太早混入旧值，太晚会碰到下一组"
              : index === 3
                ? "第四路延迟时，接收端会暂时见到 1110，需保证组内到达与采样配合"
                : parallel
                  ? "四条通路每拍各发一位，同样八位两拍完成"
                  : index === 2
                    ? "单路提高四倍速，同一把原节拍尺下也可在两拍发完"
                    : "单路一拍发送一位，八位按次序走过同一个出口"}
          </Footer>
        </>
      )}
    </>
  );
}
