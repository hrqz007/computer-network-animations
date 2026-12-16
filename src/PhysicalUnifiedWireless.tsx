import {
  Actor,
  Flow,
  Footer,
  Spark,
  T,
  Wire,
  blue,
  gold,
  lerp,
  phase,
  red,
  teal,
  type PhysicalFrame,
  type Point,
} from "./PhysicalUnifiedPrimitives";

export function RadioRoomUnified({ id, index, p }: PhysicalFrame) {
  const blocked = id === "interference",
    noisy = index === 2;
  const rx = blocked
    ? index === 3
      ? lerp(890, 380, p)
      : 890
    : index === 1
      ? lerp(650, 900, p)
      : index === 3
        ? lerp(900, 650, p)
        : index === 0
          ? 650
          : 900;
  const wallOpacity = blocked ? (index === 1 ? p : index >= 2 ? 1 : 0.14) : 0.1;
  const received = blocked
    ? index === 0
      ? 0.9
      : index === 1
        ? lerp(0.9, 0.35, p)
        : index === 3
          ? lerp(0.35, 0.9, p)
          : 0.35
    : index === 1
      ? lerp(0.9, 0.3, p)
      : index === 3
        ? lerp(0.3, 0.9, p)
        : index === 0
          ? 0.9
          : 0.3;
  const waveX = lerp(205, rx - 50, p),
    crossed = waveX > 540 && rx > 540;
  return (
    <>
      <path
        d="M35 510H1065M45 503V85H1055V503"
        fill="none"
        stroke="#dbd9c8"
        strokeWidth="4"
      />
      <Actor
        id="room-lan"
        art="switch"
        x={95}
        y={115}
        w={148}
        h={95}
        label="接入局域网"
      />
      <Wire
        points={[
          [110, 185],
          [110, 310],
          [180, 310],
        ]}
      />
      <Actor
        id="room-access-point"
        art="router"
        x={180}
        y={338}
        w={156}
        h={125}
        label="无线接入点"
      />
      {blocked && (
        <Actor
          id="room-wall"
          art="wall"
          x={540}
          y={345}
          w={120}
          h={250}
          label="墙体"
          opacity={wallOpacity}
        />
      )}
      <Actor
        id="room-client"
        art="laptop"
        x={rx}
        y={338}
        w={168}
        h={136}
        label="同一台笔记本"
      />
      {blocked && (
        <Actor
          id="room-interferer"
          art="router"
          x={820}
          y={120}
          w={130}
          h={92}
          label="旁边的同频设备"
          opacity={noisy || index === 3 ? 1 : 0.22}
        />
      )}
      <Wire
        points={[
          [252, 336],
          [rx - 74, 336],
        ]}
        color="#c7d8cb"
        dashed
      />
      <g data-unified-node="radio-air-path">
        {[0, 1, 2].map((i) => (
          <path
            key={i}
            d={`M${waveX - i * 16} ${300 - i * 8}Q${waveX + 20 - i * 16} 336 ${waveX - i * 16} ${372 + i * 8}`}
            fill="none"
            stroke={teal}
            strokeWidth="4"
            opacity={(crossed && blocked ? 0.35 : 0.85) * (1 - i * 0.23)}
          />
        ))}
        <Spark x={waveX} y={336} color={teal} />
      </g>
      {blocked && (noisy || index === 3) && (
        <Flow
          points={[
            [820, 178],
            [rx, 270],
          ]}
          p={p}
          color={red}
          label="干扰"
        />
      )}
      <g
        data-unified-node="client-radio-meter"
        transform={`translate(${rx - 90} 450)`}
      >
        <path d="M90 -35V0" stroke="#a6bbad" strokeWidth="2" />
        <rect
          width="180"
          height="119"
          rx="13"
          fill="#fffdf3"
          stroke="#c6d4c8"
        />
        <T x={90} y={25} size={18}>
          {!blocked && noisy ? "弱信号 + 电路噪声" : "这台电脑收到什么"}
        </T>
        <rect
          x="15"
          y="40"
          width={150 * received}
          height="11"
          rx="5"
          fill={teal}
        />
        <path
          d={Array.from({ length: 140 }, (_, i) => {
            const x = 20 + i;
            const signal = 15 * received * Math.sin(i / 9);
            const noise = noisy
              ? 13 * Math.sin(i * 1.43 + p * 8) * phase(p, 0.15, 0.8)
              : 3 * Math.sin(i * 1.43);
            return `${i ? "L" : "M"}${x} ${85 - signal - noise}`;
          }).join(" ")}
          fill="none"
          stroke={noisy ? red : teal}
          strokeWidth="2.5"
        />
      </g>
      <T x={365} y={123} size={24}>
        {blocked
          ? "同一个房间：只改变一个条件"
          : "同一个接入点：先近，再远，再回来"}
      </T>
      <Footer>
        {blocked
          ? "绿色是要接收的信号；红色来自另一台设备。墙体与同频干扰分别观察"
          : "电磁波到达接收天线，距离变化会影响接收强度；不是声音在空气里传播"}
      </Footer>
    </>
  );
}

export function SpaceUnified({ id, index, p }: PhysicalFrame) {
  const aviation = id === "aviation",
    hardware = id === "satellite";
  const a: Point = [
    index === 3 && !aviation ? lerp(435, hardware ? 480 : 520, p) : 435,
    index === 3 && !aviation ? lerp(130, hardware ? 109 : 82, p) : 130,
  ];
  const b: Point = [690, 112],
    terminal: Point = aviation ? [370, 397] : [300, 433],
    gateway: Point = [795, 449],
    service: Point = [1002, 451],
    client: Point = [87, aviation ? 448 : 451],
    ap: Point = [210, 452];
  const terminalPoint: Point =
    hardware && index === 1 ? [lerp(265, 340, p), 433] : terminal;
  const local: Point[] = aviation
    ? [client, ap, terminal]
    : [client, terminalPoint];
  const complete: Point[] = [...local, a, gateway, service];
  const handoff = index === 3 && !hardware && !aviation;
  let route: Point[] = hardware
    ? index === 0
      ? [[90, 85], [381, 126], a]
      : index === 1
        ? [terminalPoint, a]
        : index === 2
          ? [a, b]
          : [[a[0] - 60, a[1] + 30], a]
    : aviation
      ? index === 0
        ? [client, ap]
        : index === 1
          ? [ap, terminal, a]
          : index === 2
            ? p <= 0.5
              ? complete
              : [...complete].reverse()
            : [client, ap, terminal]
      : index === 0
        ? [...local, a]
        : index === 1
          ? [a, gateway, service]
          : index === 2
            ? [...local, a, b, gateway, service]
            : [...local, b, gateway, service];
  const flowP =
    aviation && index === 2 ? (p <= 0.5 ? p * 2 : (p - 0.5) * 2) : p;
  return (
    <>
      <path
        d="M10 510Q550 260 1090 510V585H10Z"
        fill="#e8efdf"
        stroke="#b8c9ad"
        strokeWidth="3"
      />
      <path
        d="M205 184Q550 23 861 181"
        fill="none"
        stroke="#d4dfd5"
        strokeWidth="2"
        strokeDasharray="8 10"
      />
      <Wire points={local} color={teal} />
      <Wire
        points={[terminalPoint, a, gateway, service]}
        dashed
        color={handoff ? "#d6dcd1" : "#adc6cc"}
      />
      {aviation && index === 3 && (
        <Wire points={[terminalPoint, a]} dashed color={red} />
      )}
      {!aviation && (
        <>
          <Wire points={[a, b, gateway]} dashed />
          <Wire
            points={[terminalPoint, b]}
            dashed
            color={handoff ? teal : "#d4ddd3"}
          />
        </>
      )}
      <Actor
        id="space-client"
        art={aviation ? "phone" : "laptop"}
        x={client[0]}
        y={client[1]}
        w={aviation ? 95 : 155}
        h={126}
        label={aviation ? "乘客手机" : "用户电脑"}
      />
      {aviation && (
        <Actor
          id="cabin-access-point"
          art="router"
          x={ap[0]}
          y={ap[1]}
          w={108}
          h={90}
          label="客舱 Wi-Fi"
        />
      )}
      <Actor
        id="space-terminal"
        art={aviation ? "airplane" : "terminal"}
        x={terminalPoint[0]}
        y={terminalPoint[1]}
        w={aviation ? 250 : 155}
        h={aviation ? 145 : 131}
        label={aviation ? "机身外部卫星终端" : "屋外专用终端"}
      />
      <Actor
        id="space-satellite-a"
        art="starlinkRender"
        x={a[0]}
        y={a[1]}
        w={220}
        h={151}
        label="卫星 A"
        opacity={handoff ? 1 - 0.55 * p : 1}
      />
      {!aviation && (
        <Actor
          id="space-satellite-b"
          art="satellite"
          x={b[0]}
          y={b[1]}
          w={180}
          h={130}
          label="卫星 B"
        />
      )}
      <Actor
        id="space-gateway"
        art="gateway"
        x={gateway[0]}
        y={gateway[1]}
        w={151}
        h={130}
        label="地面网关"
      />
      <Actor
        id="space-internet"
        art="dataCenter"
        x={service[0]}
        y={service[1]}
        w={163}
        h={135}
        label="地面互联网服务"
      />
      {hardware && (
        <g data-unified-node="solar-energy">
          <circle cx="90" cy="85" r="31" fill="#efd686" />
          {Array.from({ length: 8 }, (_, i) => (
            <path
              key={i}
              d={`M${90 + 41 * Math.cos((i * Math.PI) / 4)} ${85 + 41 * Math.sin((i * Math.PI) / 4)}l${13 * Math.cos((i * Math.PI) / 4)} ${13 * Math.sin((i * Math.PI) / 4)}`}
              stroke={gold}
              strokeWidth="3"
            />
          ))}
        </g>
      )}
      {hardware && index === 3 && (
        <path
          d={`M${a[0] - 65} ${a[1] + 30}l${-35 - 45 * p} ${13 + 13 * p}l45 -2Z`}
          fill="#c3d8f4"
          stroke={blue}
        />
      )}
      {hardware && index === 1 && (
        <path
          d={`M${a[0]} ${a[1] + 40}L${terminalPoint[0] - 40} 440L${terminalPoint[0] + 40} 440Z`}
          fill={blue}
          opacity=".12"
        />
      )}
      <Flow
        points={route}
        p={flowP}
        color={hardware && index === 0 ? gold : teal}
        label={
          aviation && index === 2
            ? p <= 0.5
              ? "请求出去"
              : "响应回来"
            : hardware && index === 0
              ? "供电"
              : hardware && index === 3
                ? "受控调整"
                : "消息"
        }
      />
      {aviation && index === 3 && (
        <>
          <path d="M391 275l34 34m0-34l-34 34" stroke={red} strokeWidth="7" />
          <T x={580} y={280} size={22} color={red}>
            外部链路暂断
          </T>
        </>
      )}
      <T x={690} y={335} size={23}>
        {hardware
          ? index === 0
            ? "太阳翼给星上设备供能"
            : index === 1
              ? "天线跟踪地面终端"
              : index === 2
                ? "需要时走星间光链路"
                : "运动控制与通信功能不同"
          : aviation
            ? "机舱网络和外部互联网是不同路段"
            : handoff
              ? "终端改由 B 继续提供服务"
              : "一路追到地面的互联网服务"}
      </T>
      <Footer>
        {aviation
          ? "本例演示已安装相应设备且开通服务的飞机；手机接入机舱网络，专用终端负责卫星链路"
          : hardware
            ? "卫星外形为课程素材；示意不按真实尺寸、轨道和时间比例"
            : "这是可能的教学路径。实际选路和服务切换由终端及网络共同完成"}
      </Footer>
    </>
  );
}
