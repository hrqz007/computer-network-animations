import type { ReactNode } from "react";
import {
  Actor,
  Box,
  Bytes,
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

const out: XY[] = [
    [340, 274],
    [550, 274],
    [760, 274],
  ],
  back: XY[] = [
    [760, 326],
    [550, 326],
    [340, 326],
  ];
const send = (label: string, a = 0.08, b = 0.88) => F(out, label, a, b);
const ack = (label: string, a = 0.08, b = 0.88) =>
  F(back, label, a, b, C.green);
const localA: XY[] = [
    [105, 548],
    [200, 492],
    [200, 420],
  ],
  localB: XY[] = [
    [900, 447],
    [950, 515],
    [1000, 548],
  ];
type ShellProps = {
  lessonKey: string;
  index: number;
  p: number;
  stateA: string;
  stateB: string;
  flights?: Flight[];
  a?: ReactNode;
  b?: ReactNode;
  middle?: ReactNode;
  children?: ReactNode;
  footer: string;
  recvApp?: string;
  sendApp?: string;
};
function Shell({
  lessonKey,
  index,
  p,
  stateA,
  stateB,
  flights = [],
  a,
  b,
  middle,
  children,
  footer,
  recvApp = "接收应用",
  sendApp = "发送应用",
}: ShellProps) {
  return (
    <Stage label={lessonKey}>
      <g data-unified-scene={lessonKey}>
        <Box x={25} y={57} w={355} h={533} title="发送端 A · 自己保存状态" />
        <Box x={720} y={57} w={355} h={533} title="接收端 B · 收到后才更新" />
        <Wire points={out} />
        <Wire points={back} />
        <Wire
          points={[
            [200, 197],
            [200, 274],
            [340, 274],
          ]}
        />
        <Wire
          points={[
            [900, 197],
            [900, 274],
            [760, 274],
          ]}
        />
        <Wire
          points={[
            [550, 166],
            [550, 326],
          ]}
        />
        <Wire
          points={[
            [340, 326],
            [200, 326],
            [200, 367],
          ]}
        />
        <Wire
          points={[
            [760, 326],
            [900, 326],
            [900, 367],
          ]}
        />
        <Wire points={localA} dash />
        <Wire points={localB} dash />
        <Actor
          id="client"
          x={200}
          y={145}
          art="laptop"
          label="A 的 TCP"
          status={stateA}
        />
        <Actor
          id="server"
          x={900}
          y={145}
          art="server"
          label="B 的 TCP"
          status={stateB}
        />
        <Actor
          id="network"
          x={550}
          y={120}
          art="networkRouter"
          label="中间 IP 网络"
          status="转发，不替端点确认"
          w={94}
        />
        <Actor
          id="sendApp"
          x={105}
          y={535}
          art="studentA"
          label={sendApp}
          w={60}
        />
        <Actor
          id="recvApp"
          x={1000}
          y={535}
          art="studentB"
          label={recvApp}
          w={60}
        />
        {a}
        {b}
        {middle}
        {children}
        <Flights items={flights} p={p} />
        <Footer>{footer}</Footer>
        <T x={550} y={36} size={19} color={C.green}>
          {lessonKey === "tcp/congestion"
            ? "发送端调速，观察整条路"
            : lessonKey === "tcp/flow"
              ? "接收架与发送窗口属于不同电脑"
              : "一条连接，两端各自记账"}
        </T>
        <g data-model-step={index} />
      </g>
    </Stage>
  );
}
function Notes({ side, lines }: { side: "a" | "b"; lines: string[] }) {
  const x = side === "a" ? 50 : 745;
  return (
    <Box x={x} y={367} w={305} h={127}>
      {lines.map((s, i) => (
        <T key={i} x={x + 152} y={394 + i * 28} size={17}>
          {s}
        </T>
      ))}
    </Box>
  );
}
export function handshakeFrame(index: number, p: number) {
  return {
    a: done(index, p, 2, 0.88)
      ? "ESTABLISHED"
      : index >= 1 && !(index === 1 && p < 0.08)
        ? "SYN_SENT"
        : "准备连接",
    b: done(index, p, 3, 0.88)
      ? "ESTABLISHED"
      : done(index, p, 1, 0.88)
        ? "SYN_RCVD"
        : "LISTEN",
    nextA: done(index, p, 5, 0.08)
      ? 1005
      : done(index, p, 1, 0.08)
        ? 1001
        : 1000,
    nextB: done(index, p, 2, 0.08) ? 8001 : 8000,
    expectA: done(index, p, 2, 0.88) ? 8001 : null,
    expectB: done(index, p, 5, 0.88)
      ? 1005
      : done(index, p, 1, 0.88)
        ? 1001
        : null,
  };
}
function Handshake({ lessonKey, index, p }: UProps) {
  const s = handshakeFrame(index, p);
  const flights: Flight[][] = [
    [
      F(
        [
          [105, 535],
          [200, 420],
        ],
        "起点 1000",
        0.08,
        0.72,
      ),
      F(
        [
          [900, 410],
          [900, 232],
        ],
        "开始监听",
        0.3,
        0.88,
        C.green,
      ),
    ],
    [send("SYN · Seq 1000")],
    [ack("SYN+ACK · Seq 8000 / Ack 1001")],
    [send("ACK · Seq 1001 / Ack 8001")],
    [],
    [send("ABCD · Seq 1001")],
  ];
  return (
    <Shell
      {...{ lessonKey, index, p }}
      stateA={s.a}
      stateB={s.b}
      flights={flights[index]}
      a={
        index === 4 ? (
          <Box x={50} y={367} w={305} h={127} title="A 的独立序号尺" />
        ) : (
          <Notes
            side="a"
            lines={[
              "本方向起点 1000",
              `下一可用序号 ${s.nextA}`,
              `期待 B 的字节 ${s.expectA ?? "尚未知"}`,
            ]}
          />
        )
      }
      b={
        index === 4 ? (
          <Box x={745} y={367} w={305} h={127} title="B 的独立序号尺" />
        ) : (
          <Notes
            side="b"
            lines={[
              "本方向起点 8000",
              `下一可用序号 ${s.nextB}`,
              `期待 A 的字节 ${s.expectB ?? "尚未知"}`,
            ]}
          />
        )
      }
      footer={
        index === 3
          ? "最后 ACK 到达 B，B 才从 SYN_RCVD 进入 ESTABLISHED"
          : index === 4
            ? "SYN 各占一个序号；本例纯 ACK 不额外占序号"
            : "序号有两个方向；发送一封信不等于另一端已经收到"
      }
    >
      {index === 4 && (
        <g>
          {[55, 745].map((x, j) => (
            <g key={x}>
              <Wire
                points={[
                  [x + 20, 420],
                  [x + 265, 420],
                ]}
                color={C.green}
              />
              <circle
                cx={mix(
                  x + 30,
                  x + 245,
                  j === 0 ? part(p, 0.05, 0.45) : part(p, 0.55, 0.95),
                )}
                cy={420}
                r={12}
                fill={C.gold}
              />
              <Chip
                x={x + 152}
                y={465}
                text={`${j ? 8000 : 1000} → ${j ? 8001 : 1001}`}
                color={C.green}
              />
            </g>
          ))}
        </g>
      )}
      {index === 2 && p > 0.88 && (
        <g>
          <Chip
            x={mix(340, 200, part(p, 0.88, 0.97))}
            y={mix(326, 289, part(p, 0.88, 0.97))}
            text="Ack 1001：我的 SYN 已确认"
            color={C.green}
          />
          <Chip
            x={mix(340, 200, part(p, 0.9, 0.99))}
            y={mix(326, 340, part(p, 0.9, 0.99))}
            text="Seq 8000：下次期待 8001"
            color={C.blue}
          />
        </g>
      )}
      {index === 5 && (
        <g>
          <Bytes
            x={792}
            y={515}
            text="ABCD"
            filled={p >= 0.88 ? 4 : 0}
            w={32}
          />
          {p >= 0.88 && (
            <T x={854} y={575} size={16}>
              四字节可供应用读取
            </T>
          )}
        </g>
      )}
    </Shell>
  );
}
export function teardownFrame(index: number, p: number) {
  let a = "ESTABLISHED",
    b = "ESTABLISHED";
  if (index === 1) {
    a = p >= 0.08 ? "FIN_WAIT_1" : a;
    b = p >= 0.88 ? "CLOSE_WAIT" : b;
  }
  if (index === 2) {
    a = p >= 0.88 ? "FIN_WAIT_2" : "FIN_WAIT_1";
    b = "CLOSE_WAIT";
  }
  if (index === 3) {
    a = "FIN_WAIT_2";
    b = "CLOSE_WAIT";
  }
  if (index === 4) {
    a = p >= 0.88 ? "TIME_WAIT" : "FIN_WAIT_2";
    b = p >= 0.08 ? "LAST_ACK" : "CLOSE_WAIT";
  }
  if (index === 5) {
    a = "TIME_WAIT";
    b = p >= 0.88 ? "CLOSED" : "LAST_ACK";
  }
  if (index === 6) {
    a = "TIME_WAIT";
    b = p >= 0.96 ? "CLOSED" : "LAST_ACK";
  }
  if (index === 7) {
    a = p >= 0.95 ? "CLOSED" : "TIME_WAIT";
    b = "CLOSED";
  }
  if (index === 8) {
    a = p >= 0.84 ? "TIME_WAIT" : "FIN_WAIT_1";
    b = "ACK 与 FIN 可合并";
  }
  return { a, b };
}
function Teardown(props: UProps) {
  const { index, p } = props,
    s = teardownFrame(index, p);
  const fs: Flight[][] = [
    [
      F(
        [
          [105, 535],
          [200, 420],
        ],
        "应用：不再发送",
        0.08,
        0.84,
        C.blue,
      ),
    ],
    [send("FIN · A 结束发送")],
    [ack("ACK · 确认 A 的 FIN")],
    [
      ack("DATA · B 剩余四字节", 0.06, 0.52),
      send("ACK · A 仍可确认", 0.58, 0.94),
    ],
    [ack("FIN · B 也结束发送")],
    [send("ACK · 最后一次确认")],
    [
      F(
        [
          [340, 274],
          [550, 274],
        ],
        "最后 ACK ×",
        0.02,
        0.18,
        C.red,
        true,
      ),
      ack("重复 FIN", 0.48, 0.73),
      send("再次 ACK", 0.77, 0.96),
    ],
    [],
    [
      F(
        [
          [810, 430],
          [900, 430],
        ],
        "ACK",
        0.04,
        0.27,
        C.green,
      ),
      F(
        [
          [995, 430],
          [900, 430],
        ],
        "FIN",
        0.04,
        0.27,
        C.gold,
      ),
      ack("FIN + ACK", 0.35, 0.84),
    ],
  ];
  return (
    <Shell
      {...props}
      stateA={s.a}
      stateB={s.b}
      flights={fs[index]}
      a={
        index === 7 ? (
          <Box x={50} y={367} w={305} h={127} title="A 的本条连接等待计时" />
        ) : (
          <Notes
            side="a"
            lines={[
              index === 0 && p < 0.84 ? "发送开放" : "发送方向已结束",
              "接收与确认可继续",
              index >= 4 ? "保留必要收尾状态" : "等待另一方向结束",
            ]}
          />
        )
      }
      b={
        index === 6 || index === 8 ? (
          <Box
            x={745}
            y={367}
            w={305}
            h={127}
            title={
              index === 8 ? "B 已说完，确认与告别同时准备" : "B 等待最后确认"
            }
          />
        ) : (
          <Notes
            side="b"
            lines={[
              index < 4 ? "应用仍可发送" : "本方向准备结束",
              index < 4 ? "ACK 只确认对方结束" : "自己的 FIN 也要被确认",
              "状态只属于本条连接",
            ]}
          />
        )
      }
      footer={
        index === 6
          ? "对照分支：最后 ACK 丢失，B 超时重发 FIN；A 仍能应答"
          : index === 7
            ? "重复 FIN 已重置等待；本步按教学刻度走完 2MSL"
            : index === 8
              ? "ACK 与 FIN 的作用不同；恰好同时准备好时，可合在一个报文"
              : "先确认对方停止，再决定自己何时停止：两个发送方向分别结束"
      }
    >
      {index === 0 && (
        <path
          d={`M${mix(325, 245, part(p, 0.1, 0.8))} 260l20 14-20 14`}
          fill={p > 0.8 ? C.muted : C.green}
        />
      )}
      {index === 6 && p >= 0.18 && p < 0.48 && (
        <Clock
          x={900}
          y={436}
          p={part(p, 0.18, 0.46)}
          label="B 等待 FIN 重传超时"
        />
      )}
      {index === 7 && (
        <g>
          <Clock
            x={200}
            y={428}
            p={part(p, 0.06, 0.95)}
            label={p >= 0.95 ? "等满 2MSL，关闭" : "A 保持 TIME_WAIT"}
          />
          <Meter
            x={410}
            y={445}
            w={280}
            value={part(p, 0.06, 0.95)}
            label="旧连接副本有时间退出网络"
          />
        </g>
      )}
      {index === 3 && p >= 0.52 && (
        <Chip x={225} y={530} text="收到 DATA" color={C.green} />
      )}
    </Shell>
  );
}
export function reliableFrame(index: number, p: number) {
  const arrivals = [0, 0, 4, 4, 4, 4, 7, 7, 12];
  let received = arrivals[index];
  if (index === 1 && p >= 0.88) received = 4;
  if (index === 5 && p >= 0.88) received = 7;
  if (index === 7 && p >= 0.49) received = 12;
  const confirmed =
    index < 2
      ? 0
      : index === 2
        ? p >= 0.88
          ? 4
          : 0
        : index < 6
          ? 4
          : index === 6
            ? p >= 0.88
              ? 7
              : 4
            : index === 7
              ? p >= 0.94
                ? 12
                : 7
              : 12;
  return {
    received,
    confirmed,
    read: index === 8 ? Math.floor(part(p, 0.08, 0.9) * 12) : 0,
  };
}
function Reliable(props: UProps) {
  const { index, p } = props,
    s = reliableFrame(index, p);
  const fs: Flight[][] = [
    [F(localA, "12 字节交给 TCP", 0.08, 0.9, C.blue)],
    [send("ABCD · Seq 1001")],
    [ack("ACK 1005", 0.35, 0.88)],
    [
      F(
        [
          [340, 274],
          [550, 274],
        ],
        "EFG · Seq 1005",
        0.08,
        0.64,
        C.red,
        true,
      ),
    ],
    [],
    [send("重传 EFG · Seq 1005")],
    [ack("ACK 1008")],
    [send("HIJKL · Seq 1008", 0.04, 0.49), ack("ACK 1013", 0.55, 0.94)],
    [F(localB, "ABCDEFGHIJKL", 0.08, 0.9, C.green)],
  ];
  const sent =
    index === 0
      ? Math.floor(part(p, 0.05, 0.9) * 12)
      : index < 3
        ? 4
        : index < 7
          ? 7
          : 12;
  return (
    <Shell
      {...props}
      stateA={`已确认到 ${1000 + s.confirmed}`}
      stateB={`下一期待 ${1001 + s.received}`}
      flights={fs[index]}
      a={
        <Box x={48} y={365} w={310} h={132} title="发送端 · 尚未确认的副本">
          <Bytes
            x={59}
            y={409}
            text="ABCDEFGHIJKL"
            filled={sent}
            read={index === 0 ? 0 : s.confirmed}
            w={24}
            numbered
          />
          <T x={203} y={485} size={15}>
            有效 ACK 抵达前，副本留在这里
          </T>
        </Box>
      }
      b={
        <Box x={742} y={365} w={310} h={132} title="接收端 · 连续字节区">
          <Bytes
            x={754}
            y={409}
            text="ABCDEFGHIJKL"
            filled={s.received}
            read={s.read}
            w={24}
            numbered
          />
          <T x={897} y={485} size={15}>
            {index === 8 ? "应用读取才把字节取走" : "收到数据，下一期待才推进"}
          </T>
        </Box>
      }
      footer={
        index === 4
          ? "RTO 到期说明确认没按时到达；不能仅凭超时断定哪里丢失"
          : index === 8
            ? "应用得到连续字节流，读取边界不必等于发送分段"
            : "绿色确认回到 A 后，A 才释放对应的未确认副本"
      }
    >
      {index === 4 && (
        <Clock
          x={200}
          y={528}
          p={p}
          label={p >= 0.95 ? "RTO 到期" : "等 EFG 的确认"}
        />
      )}
      {index === 0 && <Scan x={59} y={409} w={287} h={31} p={p} />}
      {index === 2 && (
        <g>
          <rect
            x={mix(826, 850, part(p, 0.03, 0.28))}
            y={405}
            width={24}
            height={39}
            rx={5}
            fill="none"
            stroke={C.gold}
            strokeWidth={3}
          />
          <path
            d={`M${mix(838, 862, part(p, 0.03, 0.28))} 395l-7-9h14Z`}
            fill={C.gold}
          />
          <T x={897} y={351} size={16} color={C.gold}>
            最后连续收到 1004 → 下一期待 1005
          </T>
        </g>
      )}
      {index === 8 && (
        <T x={860} y={558} size={17} color={C.green}>
          {"ABCDEFGHIJKL".slice(0, s.read)}
        </T>
      )}
    </Shell>
  );
}

export function flowFrame(index: number, p: number) {
  let una = 0,
    next = 0,
    right = 0,
    held = 0,
    read = 0,
    base = 0;
  if (index === 0) right = p >= 0.88 ? 6 : 0;
  if (index === 1) {
    right = 6;
    next = 2 * [0.08, 0.3, 0.52].filter((t) => p >= t).length;
  }
  if (index === 2) {
    right = 6;
    next = 6;
    held = p >= 0.4 ? 2 : 0;
    una = p >= 0.88 ? 2 : 0;
  }
  if (index === 3) {
    right = 6;
    next = 6;
    held = p >= 0.67 ? 6 : p >= 0.25 ? 4 : 2;
    una = p >= 0.96 ? 6 : p >= 0.46 ? 4 : 2;
  }
  if (index === 4) {
    una = next = right = 6;
    held = 6;
    read = Math.floor(part(p, 0.08, 0.9) * 6);
  }
  if (index === 5) {
    una = next = 6;
    right = p >= 0.88 ? 12 : 6;
  }
  if (index === 6) {
    base = 6;
    una = p >= 0.95 ? 12 : 6;
    right = 12;
    next = 6 + 2 * [0.04, 0.18, 0.32].filter((t) => p >= t).length;
    held = 2 * [0.48, 0.59, 0.7].filter((t) => p >= t).length;
  }
  if (index === 7) {
    base = 6;
    una = next = 12;
    right = p >= 0.95 ? 18 : 12;
    held = 6;
    read = Math.floor(part(p, 0.04, 0.47) * 6);
  }
  if (index === 8) {
    base = 6;
    una = next = 12;
    right = p >= 0.95 ? 18 : 12;
  }
  return { una, next, right, held, read, base };
}
function Flow(props: UProps) {
  const { index, p } = props,
    s = flowFrame(index, p);
  const parked = [455, 520, 585];
  const fs: Flight[][] = [
    [ack("ACK 1001 · rwnd 6")],
    parked.map((x, j) =>
      F(
        [
          [340, 274],
          [x, 274],
        ],
        ["AB", "CD", "EF"][j],
        0.08 + j * 0.22,
        0.4 + j * 0.22,
      ),
    ),
    [
      F(
        [
          [455, 274],
          [760, 274],
        ],
        "AB 到达",
        0.04,
        0.4,
      ),
      ack("ACK 1003 · rwnd 4", 0.46, 0.88),
    ],
    [
      F(
        [
          [520, 274],
          [760, 274],
        ],
        "CD 到达",
        0.03,
        0.25,
      ),
      ack("ACK 1005 · rwnd 2", 0.28, 0.46),
      F(
        [
          [585, 274],
          [760, 274],
        ],
        "EF 到达",
        0.49,
        0.67,
      ),
      ack("ACK 1007 · rwnd 0", 0.71, 0.96),
    ],
    [F(localB, "应用取走 ABCDEF", 0.08, 0.9, C.green)],
    [ack("ACK 1007 · rwnd 6")],
    [
      send("GH", 0.04, 0.48),
      send("IJ", 0.18, 0.59),
      send("KL", 0.32, 0.7),
      ack("ACK 1013 · rwnd 0", 0.74, 0.95),
    ],
    [
      F(localB, "应用取走 GHIJKL", 0.04, 0.47, C.green),
      ack("ACK 1013 · rwnd 6", 0.55, 0.95),
    ],
    [
      F(
        [
          [760, 326],
          [550, 326],
        ],
        "窗口更新 ×",
        0.02,
        0.23,
        C.red,
        true,
      ),
      send("旧字节探测 · Seq 1012", 0.48, 0.7),
      ack("ACK 1013 · rwnd 6", 0.75, 0.95),
    ],
  ];
  return (
    <Shell
      {...props}
      stateA={
        s.right === s.una
          ? "已知窗口为 0，暂停新数据"
          : `允许序号 < ${1001 + s.right}`
      }
      stateB={`接收架还有 ${6 - s.held + s.read} 字节空位`}
      flights={fs[index]}
      a={
        <Box x={48} y={365} w={310} h={137} title="A 的发送窗口 · 单位：字节">
          {[..."ABCDEFGHIJKL"].map((c, j) => (
            <g key={c}>
              <rect
                x={59 + j * 24}
                y={411}
                width={21}
                height={31}
                rx={5}
                fill={
                  j < s.una
                    ? "#edf0e7"
                    : j < s.right
                      ? j < s.next
                        ? C.cream
                        : C.pale
                      : C.paper
                }
                stroke={j >= s.una && j < s.right ? C.green : C.line}
              />
              <T
                x={69 + j * 24}
                y={433}
                size={16}
                color={j < s.una ? C.muted : C.ink}
              >
                {c}
              </T>
            </g>
          ))}
          <rect
            x={58 + Math.min(s.una, 12) * 24}
            y={406}
            width={Math.max(
              3,
              (Math.min(s.right, 12) - Math.min(s.una, 12)) * 24,
            )}
            height={41}
            rx={7}
            fill="none"
            stroke={s.right === s.una ? C.red : C.green}
            strokeWidth={3}
          />
          <path
            d={`M${59 + Math.min(s.next, 12) * 24} 453l-7 10h14Z`}
            fill={C.gold}
          />
          <T x={203} y={488} size={14}>
            左界 {1001 + s.una} · 下个 {1001 + s.next} · 右界 {1001 + s.right}
          </T>
        </Box>
      }
      b={
        <Box x={742} y={365} w={310} h={137} title="B 的六格接收架">
          <Bytes
            x={773}
            y={411}
            text={s.base ? "GHIJKL" : "ABCDEF"}
            filled={s.held}
            read={s.read}
            w={42}
          />
          <T x={897} y={484} size={16}>
            已收到 ≠ 应用已读取
          </T>
        </Box>
      }
      footer={
        index === 8
          ? "对照分支：空位更新丢失；等待探测计时后问一次，收到当前窗口再恢复"
          : index === 4
            ? "空架只发生在 B；新的窗口通知还没回到 A"
            : "绿框是可发送范围；黄色指针走过的未确认字节也占窗口"
      }
    >
      {index === 1 &&
        parked.map(
          (x, j) =>
            p >= 0.4 + j * 0.22 && (
              <Chip key={x} x={x} y={274} text={["AB", "CD", "EF"][j]} />
            ),
        )}
      {index === 2 && (
        <>
          <Chip x={520} y={274} text="CD" />
          <Chip x={585} y={274} text="EF" />
        </>
      )}
      {index === 3 && p < 0.49 && <Chip x={585} y={274} text="EF" />}
      {index === 8 && p >= 0.23 && p < 0.48 && (
        <Clock x={200} y={540} p={part(p, 0.23, 0.46)} label="零窗口探测计时" />
      )}
      {index === 7 && p >= 0.95 && (
        <Chip x={225} y={535} text="后续字节可继续" color={C.green} />
      )}
    </Shell>
  );
}

export function congestionFrame(index: number, p: number) {
  let cwnd = [1, 1, 2, 4, 8, 8, 7, 7, 11, 4, 5, 8][index];
  let dup = 0;
  if (index === 1 && p >= 0.94) cwnd = 2;
  if (index === 2 && p >= 0.94) cwnd = 4;
  if (index === 3)
    cwnd = 4 + [0.23, 0.47, 0.71, 0.95].filter((t) => p >= t).length;
  if (index === 5) {
    dup = [0.31, 0.63, 0.95].filter((t) => p >= t).length;
    if (dup === 3) cwnd = 7;
  }
  if (index === 7) {
    dup = 3 + [0.23, 0.47, 0.71, 0.95].filter((t) => p >= t).length;
    cwnd = 7 + dup - 3;
  }
  if (index === 8 && p >= 0.94) cwnd = 4;
  if (index === 9 && p >= 0.94) cwnd = 5;
  if (index === 11 && p >= 0.62) cwnd = 1;
  return {
    cwnd,
    dup,
    receivedLater:
      index === 5
        ? [0.13, 0.45, 0.77].filter((t) => p >= t).length
        : index === 6
          ? 3
          : index === 7
            ? 3 + [0.09, 0.33, 0.57, 0.81].filter((t) => p >= t).length
            : index === 8
              ? 7
              : 0,
    gapFilled: index === 8 && p >= 0.44,
    threshold: index === 11 && p >= 0.62 ? 2 : 4,
    rwnd: index === 10 ? 3 : 12,
  };
}
function Congestion(props: UProps) {
  const { index, p } = props,
    s = congestionFrame(index, p);
  let fs: Flight[] = [];
  if (index === 0)
    fs = [
      F(
        [
          [475, 424],
          [550, 424],
          [610, 424],
        ],
        "其他流量",
        0.1,
        0.9,
        C.blue,
      ),
    ];
  if ([1, 2, 9].includes(index))
    fs = [
      send(index === 1 ? "1 段" : index === 2 ? "2 段" : "4 段", 0.04, 0.45),
      ack("新累计确认", 0.5, 0.94),
    ];
  if (index === 3)
    fs = [0, 1, 2, 3].flatMap((j) => [
      send(`${4 + j} 段`, j * 0.24 + 0.01, j * 0.24 + 0.1),
      ack("新确认", j * 0.24 + 0.12, j * 0.24 + 0.23),
    ]);
  if (index === 4)
    fs = [
      F(
        [
          [340, 274],
          [550, 274],
        ],
        "首段 26001 ×",
        0.03,
        0.35,
        C.red,
        true,
      ),
      ...Array.from({ length: 7 }, (_, j) =>
        F(
          [
            [340, 274],
            [570 + j * 20, 274],
          ],
          `${j + 2}`,
          0.12 + j * 0.075,
          0.42 + j * 0.075,
        ),
      ),
    ];
  if (index === 5)
    fs = [0, 1, 2].flatMap((j) => [
      F(
        [
          [570 + j * 20, 274],
          [760, 274],
        ],
        `后段 ${j + 2}`,
        j * 0.32 + 0.01,
        j * 0.32 + 0.13,
      ),
      ack("重复 ACK 26001", j * 0.32 + 0.15, j * 0.32 + 0.31),
    ]);
  if (index === 6)
    fs = [
      F(
        [
          [340, 274],
          [550, 274],
        ],
        "快重传 26001",
        0.08,
        0.88,
      ),
    ];
  if (index === 7)
    fs = [0, 1, 2, 3].flatMap((j) => [
      F(
        [
          [630 + j * 20, 274],
          [760, 274],
        ],
        `后段 ${j + 5}`,
        j * 0.24 + 0.01,
        j * 0.24 + 0.09,
      ),
      ack("重复 ACK 26001", j * 0.24 + 0.11, j * 0.24 + 0.23),
    ]);
  if (index === 8)
    fs = [
      F(
        [
          [550, 274],
          [760, 274],
        ],
        "补缺段 26001",
        0.04,
        0.44,
      ),
      ack("新 ACK 34001", 0.5, 0.94),
    ];
  if (index === 9)
    fs = [send("4 段", 0.04, 0.45), ack("新累计确认", 0.5, 0.94)];
  if (index === 10)
    fs = [
      F(
        [
          [210, 410],
          [320, 410],
        ],
        "第 4 段等待",
        0.12,
        0.9,
        C.red,
      ),
    ];
  if (index === 11)
    fs = [
      F(
        [
          [340, 274],
          [550, 274],
        ],
        "仅实际发送 1 段 ×",
        0.02,
        0.27,
        C.red,
        true,
      ),
      send("按原序号重传 1 段", 0.66, 0.96),
    ];
  return (
    <Shell
      {...props}
      stateA={`cwnd ${s.cwnd} 段 · 门限 ${s.threshold}`}
      stateB={`本轮通告 rwnd ${s.rwnd} 段`}
      flights={fs}
      a={
        <Box
          x={48}
          y={365}
          w={310}
          h={137}
          title="发送端维护 cwnd，不由路由器发给它"
        >
          {Array.from({ length: 12 }, (_, j) => (
            <rect
              key={j}
              x={59 + j * 24}
              y={410}
              width={20}
              height={34}
              rx={5}
              fill={j < s.cwnd ? C.green : "#e5e9df"}
            />
          ))}
          <T x={202} y={478} size={16}>
            {index === 7
              ? "临时额度随更多重复 ACK 增加"
              : `可在途上限 min(${s.cwnd}, ${s.rwnd}) 段`}
          </T>
        </Box>
      }
      b={
        <Box
          x={742}
          y={365}
          w={310}
          h={137}
          title={
            index >= 4 && index <= 8
              ? s.receivedLater
                ? "B 暂存后段 · 留住首段的缺口"
                : "B 等待本批八段 · 每段 1000 B"
              : "B 通告的接收范围 · 1 格 = 1000 B"
          }
        >
          {Array.from({ length: 12 }, (_, j) => (
            <g key={j}>
              <rect
                x={754 + j * 24}
                y={410}
                width={20}
                height={34}
                rx={5}
                fill={
                  index >= 4 && index <= 8
                    ? j === 0
                      ? s.gapFilled
                        ? C.pale
                        : C.paper
                      : j <= s.receivedLater
                        ? C.cream
                        : C.paper
                    : j < s.rwnd
                      ? C.pale
                      : "#e7e9e0"
                }
                stroke={
                  index >= 4 &&
                  index <= 8 &&
                  j === 0 &&
                  s.receivedLater > 0 &&
                  !s.gapFilled
                    ? C.red
                    : j < s.rwnd
                      ? C.green
                      : C.line
                }
                strokeDasharray={
                  index >= 4 &&
                  index <= 8 &&
                  j === 0 &&
                  s.receivedLater > 0 &&
                  !s.gapFilled
                    ? "3 3"
                    : undefined
                }
              />
              {index >= 4 && index <= 8 && j < 8 && (
                <T
                  x={764 + j * 24}
                  y={433}
                  size={14}
                  color={
                    j === 0 && s.receivedLater > 0 && !s.gapFilled
                      ? C.red
                      : j > 0 && j <= s.receivedLater
                        ? C.gold
                        : C.muted
                  }
                >
                  {j + 1}
                </T>
              )}
            </g>
          ))}
          <T x={897} y={478} size={16}>
            {index >= 5 && index <= 7
              ? "仍期待首段 26001"
              : index === 8
                ? p < 0.44
                  ? "首段未到：仍期待 26001"
                  : "八段连续：下一期待 34001"
                : "连续收到才推进累计确认"}
          </T>
        </Box>
      }
      middle={
        <Box x={410} y={385} w={280} h={188} title="网络出口 · 有限排队空间">
          <Wire
            points={[
              [435, 432],
              [665, 432],
            ]}
          />
          {Array.from(
            { length: index === 0 ? 5 : index === 4 ? 8 : 3 },
            (_, j) => (
              <rect
                key={j}
                x={440 + j * 25 + (index === 0 ? p : 0) * 15}
                y={415}
                width={20}
                height={32}
                rx={4}
                fill={j >= 6 ? C.red : C.cream}
                stroke={C.gold}
              />
            ),
          )}
          <T x={550} y={484} size={16}>
            {index === 5 || index === 7
              ? `A 已收到重复 ACK：${s.dup} 次`
              : "收件人有空，出口也会堵"}
          </T>
          <T x={550} y={515} size={15}>
            {index === 11
              ? "本分支实际在途仅 1 段"
              : "本例：经典 Reno，1 段 = 1 SMSS"}
          </T>
        </Box>
      }
      footer={
        index === 11
          ? "超时：按实际在途量设置门限，cwnd 回到 1 段；本分支门限取 2"
          : index === 10
            ? "这里只比较额度；还须减去已在途的字节，才是能新增发送的量"
            : "只有确认回到 A，A 才据此调整 cwnd；中间路由器不参与 TCP 确认"
      }
    >
      {index === 7 && <Chip x={550} y={274} text="重传段仍在途" />}
      {index === 11 && p >= 0.27 && p < 0.62 && (
        <Clock x={200} y={545} p={part(p, 0.27, 0.62)} label="等待 RTO 到期" />
      )}
      {index === 10 && (
        <path
          d={`M${mix(343, 298, p)} 395v65`}
          stroke={C.red}
          strokeWidth={7}
        />
      )}
    </Shell>
  );
}

export default function UpperUnifiedTcp(props: UProps) {
  if (props.lessonKey === "tcp/handshake") return <Handshake {...props} />;
  if (props.lessonKey === "tcp/teardown") return <Teardown {...props} />;
  if (props.lessonKey === "tcp/reliable") return <Reliable {...props} />;
  if (props.lessonKey === "tcp/flow") return <Flow {...props} />;
  return <Congestion {...props} />;
}
