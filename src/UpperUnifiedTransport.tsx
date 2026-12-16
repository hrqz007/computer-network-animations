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
  mix,
  part,
  Scan,
  Stage,
  T,
  Wire,
} from "./UpperUnifiedShared";
import type { Flight, UProps, XY } from "./UpperUnifiedShared";
const portA: XY[] = [
    [295, 205],
    [500, 270],
    [755, 270],
  ],
  portB: XY[] = [
    [295, 435],
    [500, 270],
    [755, 270],
  ];
const reverse = (points: XY[]) => [...points].reverse();
function Ports(props: UProps) {
  const { index, p, lessonKey } = props;
  const fs: Flight[][] = [
    [
      F(
        [
          [163, 155],
          [120, 245],
        ],
        "51001",
        0.05,
        0.45,
        C.blue,
      ),
      F(
        [
          [163, 155],
          [249, 245],
        ],
        "51002",
        0.5,
        0.92,
        C.green,
      ),
    ],
    [
      F(
        [
          [120, 245],
          [120, 315],
        ],
        "51001 → 80",
        0.05,
        0.45,
        C.blue,
      ),
      F(
        [
          [249, 245],
          [249, 315],
        ],
        "51002 → 80",
        0.5,
        0.92,
        C.green,
      ),
    ],
    [
      F(portA, "A · 请求①", 0.04, 0.45, C.blue),
      F(portA, "A · 请求②", 0.5, 0.94, C.green),
    ],
    [
      F(
        [
          [795, 270],
          [882, 340],
        ],
        "IP 协议字段 = 6",
        0.04,
        0.43,
        C.blue,
      ),
      F(
        [
          [882, 340],
          [976, 437],
        ],
        "TCP 目的端口 80",
        0.49,
        0.94,
        C.green,
      ),
    ],
    [F(portB, "B：51001 → 80", 0.05, 0.87, C.gold)],
    [
      F(
        [
          [980, 437],
          [875, 490],
        ],
        "80 → 51001",
        0.04,
        0.45,
        C.blue,
      ),
      F(
        [
          [980, 437],
          [875, 534],
        ],
        "80 → 51002",
        0.5,
        0.92,
        C.green,
      ),
    ],
    [
      F(reverse(portA), "A · 回目的端口 51001", 0.03, 0.35, C.blue),
      F(
        [
          [295, 205],
          [120, 245],
        ],
        "交回任务①",
        0.37,
        0.48,
        C.blue,
      ),
      F(reverse(portA), "A · 回目的端口 51002", 0.51, 0.82, C.green),
      F(
        [
          [295, 205],
          [249, 245],
        ],
        "交回任务②",
        0.85,
        0.96,
        C.green,
      ),
    ],
  ];
  return (
    <Stage sceneKey={lessonKey} label="IP 找到电脑，端口把响应交回原任务">
      <g data-unified-scene={lessonKey}>
        <Box x={25} y={55} w={315} h={310} title="电脑 A · 192.168.10.10" />
        <Box x={25} y={385} w={315} h={198} title="电脑 B · 192.168.10.11" />
        <Box x={730} y={80} w={345} h={505} title="服务器 · 192.168.20.20" />
        <Wire points={portA} />
        <Wire points={portB} />
        <Wire
          points={[
            [795, 270],
            [882, 340],
            [976, 437],
          ]}
        />
        <Actor
          id="a"
          x={163}
          y={140}
          art="laptop"
          label="同一主机的两个任务"
          w={78}
        />
        <Actor id="b" x={163} y={455} art="laptop" label="另一台主机" w={65} />
        <Actor
          id="router"
          x={500}
          y={270}
          art="networkRouter"
          label="按目的 IP 转发"
          status="不按浏览器窗口选择路由"
          w={94}
        />
        <Actor
          id="host"
          x={900}
          y={170}
          art="server"
          label="先收到 IP 包"
          w={100}
        />
        <Box x={55} y={226} w={125} h={113} title="任务①">
          <T x={117} y={282} size={20} color={C.blue}>
            {done(index, p, 0, 0.45) ? "51001" : "待分配"}
          </T>
          <T x={117} y={317} size={15}>
            {index === 6 && p >= 0.48 ? "响应已交付" : "本例独立连接"}
          </T>
        </Box>
        <Box x={191} y={226} w={125} h={113} title="任务②">
          <T x={253} y={282} size={20} color={C.green}>
            {done(index, p, 0, 0.92) ? "51002" : "待分配"}
          </T>
          <T x={253} y={317} size={15}>
            {index === 6 && p >= 0.96 ? "响应已交付" : "本例独立连接"}
          </T>
        </Box>
        <Chip x={163} y={554} text="本地端口也可用 51001" color={C.gold} />
        <Box x={765} y={314} w={130} h={75} title="TCP">
          <T x={830} y={367} size={17} color={C.blue}>
            协议 6
          </T>
        </Box>
        <Box x={912} y={314} w={130} h={75} title="UDP">
          <T x={977} y={367} size={17} color={C.muted}>
            独立端口空间
          </T>
        </Box>
        <Box x={775} y={415} w={270} h={145} title="Web 服务 · TCP 80">
          <T x={910} y={468} size={16}>
            A:51001 ↔ 服务端:80
          </T>
          <T x={910} y={500} size={16}>
            A:51002 ↔ 服务端:80
          </T>
          <T
            x={910}
            y={532}
            size={16}
            color={done(index, p, 4, 0.87) ? C.gold : C.muted}
          >
            B:51001 ↔ 服务端:80
          </T>
        </Box>
        {index === 4 && p >= 0.87 && (
          <Scan x={783} y={514} w={250} h={28} p={part(p, 0.87, 1)} />
        )}
        <Flights items={fs[index]} p={p} />
        <Footer>
          先定位主机，再按协议与两端
          IP/端口找到连接；本例任务窗口仅用于展示连接的区分
        </Footer>
      </g>
    </Stage>
  );
}

const tcp: XY[] = [
    [310, 224],
    [550, 224],
    [790, 224],
  ],
  tcpAck: XY[] = [
    [790, 275],
    [550, 275],
    [310, 275],
  ],
  udp: XY[] = [
    [310, 432],
    [550, 432],
    [790, 432],
  ];
export function compareFrame(index: number, p: number) {
  let tcpReceived = 0,
    udpAB = false,
    udpEF = false,
    missing = true;
  if (index >= 2) {
    udpAB = index > 2 || p >= 0.48;
    tcpReceived = index > 2 || p >= 0.48 ? 2 : 0;
  }
  if (index >= 4) udpEF = index > 4 || p >= 0.48;
  if (index >= 5) {
    tcpReceived = index > 5 || p >= 0.6 ? 6 : 2;
    missing = !(index > 5 || p >= 0.6);
  }
  return {
    tcpReceived,
    udpAB,
    udpEF,
    missing,
    tcpRead:
      index === 6 ? (p >= 0.94 ? 6 : p >= 0.45 ? 3 : 0) : index > 6 ? 6 : 0,
    udpRestored: done(index, p, 7, 0.94),
  };
}
function Compare(props: UProps) {
  const { index, p, lessonKey } = props,
    s = compareFrame(index, p);
  let fs: Flight[] = [];
  if (index === 0)
    fs = [
      F(
        [
          [154, 120],
          [180, 197],
        ],
        "AB / CD / EF",
        0.05,
        0.45,
        C.blue,
      ),
      F(
        [
          [154, 120],
          [180, 406],
        ],
        "AB / CD / EF",
        0.51,
        0.94,
        C.gold,
      ),
    ];
  if (index === 1)
    fs = [
      F(tcp, "SYN", 0.03, 0.3, C.blue),
      F(tcpAck, "SYN+ACK", 0.35, 0.63, C.green),
      F(tcp, "ACK", 0.68, 0.95, C.blue),
    ];
  if (index === 2)
    fs = [
      F(tcp, "AB · Seq 1001", 0.04, 0.48, C.blue),
      F(udp, "数据报 AB", 0.04, 0.48),
      F(tcpAck, "ACK 1003", 0.55, 0.94, C.green),
    ];
  if (index === 3)
    fs = [
      F(
        [
          [310, 224],
          [550, 224],
        ],
        "CD ×",
        0.06,
        0.7,
        C.red,
        true,
      ),
      F(
        [
          [310, 432],
          [550, 432],
        ],
        "CD ×",
        0.06,
        0.7,
        C.red,
        true,
      ),
    ];
  if (index === 4)
    fs = [
      F(tcp, "EF · Seq 1005", 0.04, 0.48, C.blue),
      F(udp, "数据报 EF", 0.04, 0.48),
      F(tcpAck, "仍 ACK 1003", 0.56, 0.94, C.green),
    ];
  if (index === 5)
    fs = [
      F(tcp, "重传 CD · Seq 1003", 0.28, 0.6, C.blue),
      F(tcpAck, "ACK 1007", 0.66, 0.95, C.green),
    ];
  if (index === 6)
    fs = [
      F(
        [
          [890, 230],
          [970, 310],
        ],
        "第一次读 ABC",
        0.04,
        0.45,
        C.blue,
      ),
      F(
        [
          [890, 230],
          [970, 310],
        ],
        "第二次读 DEF",
        0.53,
        0.94,
        C.blue,
      ),
      F(
        [
          [890, 440],
          [970, 515],
        ],
        "两份数据报 AB、EF",
        0.12,
        0.9,
        C.gold,
      ),
    ];
  if (index === 7)
    fs = [
      F(reverse(udp), "应用：请补第 2 份", 0.03, 0.42, C.gold),
      F(udp, "应用补发 CD", 0.5, 0.94, C.gold),
    ];
  if (index === 8)
    fs = [0, 1, 2].map((j) =>
      F(
        [
          [310, 224],
          [550, 224],
        ],
        "TCP 重试仍失败",
        j * 0.3 + 0.02,
        j * 0.3 + 0.27,
        C.red,
        true,
      ),
    );
  return (
    <Stage sceneKey={lessonKey} label="同一对主机上的 TCP 与 UDP 对照">
      <g data-unified-scene={lessonKey}>
        <Box x={25} y={50} w={325} h={535} title="同一台发送电脑 · 两项实验" />
        <Box
          x={750}
          y={50}
          w={325}
          h={535}
          title="同一台接收电脑 · 两种交付方式"
        />
        <Wire points={tcp} />
        <Wire points={tcpAck} />
        <Wire points={udp} />
        <Actor
          id="source"
          x={170}
          y={119}
          art="laptop"
          label="各发送 AB、CD、EF"
          w={77}
        />
        <Actor id="target" x={920} y={119} art="server" label="接收端" w={77} />
        <Actor
          id="network"
          x={550}
          y={335}
          art="networkRouter"
          label="同一条网络有可能丢包"
          w={85}
        />
        <Box x={49} y={192} w={277} h={153} title="TCP · 保留未确认字节">
          <T x={188} y={249} size={18} color={C.blue}>
            {index >= 1 ? "本例先建连接" : "等待发起连接"}
          </T>
          <T x={188} y={286} size={17}>
            {index >= 5 ? "缺口恢复后继续" : "AB / CD / EF"}
          </T>
          <T x={188} y={322} size={15}>
            {index >= 8 && p >= 0.95 ? "向应用报告失败" : "传输顺序由 TCP 恢复"}
          </T>
        </Box>
        <Box x={49} y={397} w={277} h={153} title="UDP · 每次发送一份数据报">
          <T x={188} y={455} size={18} color={C.gold}>
            AB ｜ CD ｜ EF
          </T>
          <T x={188} y={496} size={16}>
            {index === 7 ? "这个应用自行安排补发" : "本例应用先接受收到的报文"}
          </T>
        </Box>
        <Box x={774} y={192} w={277} h={153} title="接收 TCP · 缺口后先暂存">
          <Bytes
            x={800}
            y={238}
            text="ABCDEF"
            filled={s.tcpReceived}
            read={s.tcpRead}
            w={38}
          />
          {index >= 4 && s.missing && (
            <>
              <Chip x={1006} y={284} text="EF 暂存" color={C.gold} />
              <T x={865} y={311} size={15}>
                还缺 CD
              </T>
            </>
          )}
          <T x={914} y={331} size={15}>
            应用读取：
            {s.tcpRead >= 6
              ? "ABC + DEF"
              : s.tcpRead >= 3
                ? "ABC"
                : "等待本例读取动作"}
          </T>
        </Box>
        <Box x={774} y={397} w={277} h={153} title="接收 UDP · 报文边界保留">
          {s.udpAB && <Chip x={817} y={452} text="AB" w={65} />}{" "}
          {s.udpRestored && <Chip x={911} y={452} text="CD" w={65} />}{" "}
          {s.udpEF && <Chip x={1003} y={452} text="EF" w={65} />}
          <T x={914} y={523} size={16}>
            {s.udpRestored
              ? "应用补齐并按编号整理"
              : "没有收到的那份，UDP 不自动补发"}
          </T>
        </Box>
        {index === 5 && p < 0.28 && (
          <Clock x={420} y={315} p={part(p, 0, 0.26)} label="TCP 等超时" />
        )}
        {index === 8 && (
          <path d="M535 207l30 34m0-34l-30 34" stroke={C.red} strokeWidth={5} />
        )}
        <Flights items={fs} p={p} />
        <Footer>
          TCP 提供可靠字节流；UDP 保留数据报边界。应用可以在 UDP
          上自行实现编号、重传等机制
        </Footer>
      </g>
    </Stage>
  );
}
export default function UpperUnifiedTransport(props: UProps) {
  return props.lessonKey === "endpoints/ports" ? (
    <Ports {...props} />
  ) : (
    <Compare {...props} />
  );
}
