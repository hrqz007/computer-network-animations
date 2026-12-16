import type { ComponentType, ReactNode } from "react";
import type { ActionSceneProps } from "./actionTypes";
import { physicalActions } from "./physicalActions";
import { PhysicalFocus } from "./PhysicalFirstVisual";
import { ArtSprite } from "./StoryArt";
import { orders, wires } from "./course";
import type { ArtId } from "./storyArtData";
import {
  C,
  CoaxScene,
  FiberScene,
  RadioScene,
  TwistedScene,
  Dot,
  Label,
  Trail,
  mix,
  part,
  wave,
} from "./StoryVisuals";
import type { SceneProps } from "./StoryVisuals";
import {
  CommunicationScene,
  DelayScene,
  EncodingScene,
  MultiplexScene,
} from "./StoryTopicVisuals";

type MotionProps = { p: number; index: number };
const teal = C.teal,
  blue = C.blue,
  gold = "#a76512",
  red = "#b84658";

function Caption({ children }: { children: ReactNode }) {
  return (
    <Label x={540} y={377} size={22}>
      {children}
    </Label>
  );
}
function Device({
  art,
  x,
  y,
  label,
}: {
  art: ArtId;
  x: number;
  y: number;
  label: string;
}) {
  return (
    <g>
      <ArtSprite art={art} x={x - 82} y={y - 64} w={164} h={128} />
      <Label x={x} y={y + 86} size={21}>
        {label}
      </Label>
    </g>
  );
}
function WireInsertion({ p }: MotionProps) {
  return (
    <>
      <ArtSprite art="plug" x={14} y={96} w={170} h={160} />
      <Label x={570} y={42} size={23}>
        触点朝自己 · 线缆朝下 · 左起 1—8 脚
      </Label>
      <rect
        x="230"
        y="79"
        width="770"
        height="237"
        rx="23"
        fill="#e4edf2"
        stroke="#8aabb9"
        strokeWidth="3"
      />
      {orders.B.map((wire, i) => {
        const x = 282 + i * 94,
          progress = part(p, i / 10, (i + 3) / 10),
          w = wires[wire];
        return (
          <g key={wire}>
            <Label x={x} y={112} size={20}>
              {i + 1}
            </Label>
            <rect x={x - 15} y="124" width="30" height="85" fill="#d7b461" />
            <path
              d={`M${x} ${mix(353, 162, progress)}v88`}
              stroke={w.color}
              strokeWidth="23"
            />
            {w.stripe && (
              <path
                d={`M${x} ${mix(353, 162, progress)}v88`}
                stroke="white"
                strokeWidth="10"
                strokeDasharray="8 7"
              />
            )}
            <Label x={x} y={288} size={20}>
              {w.name}
            </Label>
          </g>
        );
      })}
      <Caption>跟一根线进一个导槽，排成 T568B</Caption>
    </>
  );
}

function WireContinuity({ p, index }: MotionProps) {
  const crossed = index === 3,
    map = crossed ? [2, 5, 0, 3, 4, 1, 6, 7] : [0, 1, 2, 3, 4, 5, 6, 7];
  const active = Math.min(7, Math.floor(p * 8)),
    local = p === 1 ? 1 : (p * 8) % 1,
    y = (n: number) => 62 + n * 37;
  return (
    <>
      <Device
        art="plug"
        x={115}
        y={178}
        label={crossed ? "左端 T568A" : "左端 T568B"}
      />
      <Device art="plug" x={967} y={178} label="右端 T568B" />
      {map.map((target, i) => (
        <g key={i}>
          <path
            d={`M282 ${y(i)}L795 ${y(target)}`}
            stroke={active === i ? teal : "#c4d2ce"}
            strokeWidth={active === i ? 5 : 2}
          />
          <Label x={255} y={y(i) + 6} size={19}>
            {i + 1}
          </Label>
          <Label x={820} y={y(target) + 6} size={19}>
            {target + 1}
          </Label>
          <circle
            cx="795"
            cy={y(target)}
            r="10"
            fill={i === active && local > 0.9 ? teal : "#d4dfda"}
          />
        </g>
      ))}
      <Dot
        x={mix(282, 795, local)}
        y={mix(y(active), y(map[active]), local)}
        color={gold}
      />
      <Caption>{`本次检测：左端 ${active + 1} → 右端 ${map[active] + 1}`}</Caption>
    </>
  );
}

function UnequalNoise({ p, index }: MotionProps) {
  const split = index === 3,
    noiseTop = 3 * p,
    noiseBottom = 2 * p;
  const x = (v: number) => 365 + (v + 1) * 90;
  return (
    <>
      <Device
        art="twisted"
        x={112}
        y={180}
        label={split ? "拆对示意" : "一对导体"}
      />
      <Label x={586} y={45} size={24}>
        两根导线受到的干扰不一样
      </Label>
      {[-1, 0, 1, 2, 3, 4].map((v) => (
        <g key={v}>
          <path d={`M${x(v)} 96V248`} stroke="#d0dad8" strokeDasharray="5 7" />
          <Label x={x(v)} y={79} size={18}>
            {v}
          </Label>
        </g>
      ))}
      <path d="M330 136H875M330 221H875" stroke="#b6ceca" strokeWidth="5" />
      <Dot x={x(1 + noiseTop)} y={136} color={teal} />
      <Dot x={x(-1 + noiseBottom)} y={221} color={blue} />
      <Label x={257} y={145} size={20}>
        上线
      </Label>
      <Label x={257} y={229} size={20}>
        下线
      </Label>
      <path
        d={`M${x(-1 + noiseBottom)} 271v12H${x(1 + noiseTop)}v-12`}
        stroke={red}
        strokeWidth="4"
        fill="none"
      />
      <Label x={600} y={323} size={24} color={red}>
        差值 {(2 + p).toFixed(1)}　原来为 2
      </Label>
      <Caption>
        {split
          ? "针脚可导通，错误线对仍可能削弱抗干扰能力"
          : "共同部分能抵消，两线不同的那部分会留下"}
      </Caption>
    </>
  );
}

function SplitPairCheck({ p }: MotionProps) {
  const pins = [1, 3, 2, 6],
    base = [116, 116, 261, 261];
  return (
    <>
      <Label x={540} y={43} size={24}>
        通路 1、2 仍然导通，却落在了不同的绞合线对
      </Label>
      {[0, 1].map((i) => (
        <rect
          key={i}
          x="220"
          y={73 + 145 * i}
          width="635"
          height="90"
          rx="22"
          fill={i === 0 ? "#f1e2d1" : "#dfece5"}
        />
      ))}
      {pins.map((pin, i) => {
        const phase = (i % 2) * Math.PI + Math.PI / 2,
          color = i < 2 ? "#bd741e" : teal;
        const y = base[i] - 22 * Math.sin(p * 4 * Math.PI + phase);
        return (
          <g key={pin}>
            <path
              d={wave(245, base[i], 585, 22, 2, phase)}
              stroke={color}
              fill="none"
              strokeWidth="5"
            />
            <Dot
              x={mix(245, 830, p)}
              y={y}
              color={pin === 1 || pin === 2 ? gold : color}
            />
            <Label x={192} y={base[i] + (i % 2 ? 34 : -17)} size={21}>
              {pin} 号
            </Label>
            <Label x={888} y={base[i] + (i % 2 ? 34 : -17)} size={21}>
              {pin} 号
            </Label>
          </g>
        );
      })}
      <Caption>逐针导通只能检查连接关系，还需要核对信号线对</Caption>
    </>
  );
}

function CrimpCut({ p }: MotionProps) {
  const cut = p >= 0.48;
  return (
    <>
      <Label x={540} y={42} size={24}>
        先按 B 顺序排好，再把八个线头剪齐
      </Label>
      <path
        d="M183 235H929"
        stroke={gold}
        strokeWidth="3"
        strokeDasharray="6 7"
      />
      {orders.B.map((wire, i) => {
        const x = 235 + i * 88,
          w = wires[wire],
          end = 262 + (i % 3) * 17,
          drop = cut ? 90 * part(p, 0.48, 1) : 0;
        return (
          <g key={wire}>
            <path
              d={`M${x} 93V${cut ? 235 : end}`}
              stroke={w.color}
              strokeWidth="21"
            />
            {w.stripe && (
              <path
                d={`M${x} 93V${cut ? 235 : end}`}
                stroke="#fff"
                strokeWidth="9"
                strokeDasharray="9 6"
              />
            )}
            {cut && (
              <path
                d={`M${x} ${245 + drop}V${end + drop}`}
                stroke={w.color}
                strokeWidth="18"
                opacity={1 - part(p, 0.6, 1)}
              />
            )}
            <Label x={x} y={76} size={20}>
              {w.name}
            </Label>
          </g>
        );
      })}
      <g transform={`translate(0 ${mix(40, -15, p)})`}>
        <ArtSprite art="pliers" x={922} y={150} w={139} h={126} />
      </g>
      <Caption>
        {cut
          ? "八个线头齐平，下一步一起推入插头"
          : "线端长短不同，按插头要求选择合适剪切长度"}
      </Caption>
    </>
  );
}

function CoaxLayers({ p, index }: MotionProps) {
  const labels = ["外护套", "金属外导体", "绝缘介质", "中心导体"];
  const colors = ["#7c929d", "#a7bac4", "#e7d69b", "#b77732"];
  if (index === 3)
    return (
      <>
        <Label x={540} y={49} size={24}>
          保持中心与外导体分别接通
        </Label>
        <g transform={`translate(${mix(0, 170, p)} 0)`}>
          <rect
            x="112"
            y="116"
            width="386"
            height="150"
            rx="13"
            fill="#8499a5"
          />
          <rect x="112" y="138" width="386" height="106" fill="#e6d698" />
          <rect x="112" y="179" width="420" height="25" fill="#b77732" />
        </g>
        <path
          d="M671 120H939V149H699M671 262H939V232H699"
          fill="#a7bac4"
          stroke="#8097a2"
          strokeWidth="3"
        />
        <rect x="704" y="179" width="235" height="25" fill="#b77732" />
        <Label x={810} y={99} size={20}>
          外侧接外侧
        </Label>
        <Label x={810} y={309} size={20}>
          中心接中心
        </Label>
        <Caption>绝缘层保持间隔，接头也要匹配特性阻抗</Caption>
      </>
    );
  return (
    <>
      <ArtSprite art="coax" x={15} y={109} w={166} h={163} />
      <Label x={535} y={44} size={24}>
        沿同一个轴线逐层拆开
      </Label>
      {colors.map((color, i) => {
        const shifted = i <= index,
          offset = shifted ? mix(0, 240 + i * 47, p) : 0;
        return (
          <g key={color} transform={`translate(${offset} 0)`}>
            <circle
              cx="310"
              cy="204"
              r={137 - i * 34}
              fill={i === 3 ? color : "none"}
              stroke={color}
              strokeWidth={i === 3 ? 3 : 30}
              opacity={shifted ? 0.78 : 1}
            />
            {i === index && (
              <>
                <path
                  d={`M310 ${67 + i * 34}V52`}
                  stroke={color}
                  strokeWidth="3"
                />
                <Label x={310} y={329} size={22}>
                  {labels[i]}
                </Label>
              </>
            )}
          </g>
        );
      })}
      <Caption>
        {index === 0
          ? "护套移开，露出外围金属"
          : index === 1
            ? "外导体移开，看到绝缘介质"
            : "绝缘层移开，找到中心金属导体"}
      </Caption>
    </>
  );
}

function ReturningPulse({ p }: MotionProps) {
  const right = mix(250, 690, p),
    left = mix(850, 410, p),
    y = 237;
  const pulse = (x: number) =>
    Math.exp(-(((x - right) / 40) ** 8)) + Math.exp(-(((x - left) / 40) ** 8));
  const d = Array.from({ length: 280 }, (_, i) => {
    const x = 190 + 2.7 * i;
    return `${i ? "L" : "M"}${x},${y - 55 * pulse(x)}`;
  }).join(" ");
  return (
    <>
      <Device art="laptop" x={92} y={202} label="发送端" />
      <Label x={551} y={48} size={24}>
        新脉冲向右，旧回波向左
      </Label>
      <path d="M187 238H990" stroke="#afc3c5" strokeWidth="4" />
      <path d={d} fill="none" stroke={red} strokeWidth="5" />
      <Label x={right} y={315} size={20}>
        新脉冲 →
      </Label>
      <Label x={left} y={105} size={20}>
        ← 开路回波
      </Label>
      <Caption>相遇时，两个电压在同一位置相加</Caption>
    </>
  );
}

function OpticalChange({ p, index }: MotionProps) {
  const amplify = index === 3,
    width = amplify ? 64 : mix(22, 48, p),
    height = amplify ? mix(38, 81, p) : mix(80, 44, p);
  const curve = (w: number, h: number) =>
    Array.from({ length: 250 }, (_, i) => {
      const x = 202 + i * 2.8,
        value =
          Math.exp(-(((x - 425) / w) ** 2)) + Math.exp(-(((x - 568) / w) ** 2));
      return `${i ? "L" : "M"}${x} ${264 - h * value}`;
    }).join(" ");
  return (
    <>
      <Device art="scope" x={100} y={198} label="接收波形" />
      <Label x={570} y={47} size={23}>
        {amplify ? "放大已经展宽的脉冲" : "观察单模信号仍可能发生的损耗与色散"}
      </Label>
      <path d="M193 264H953" stroke="#9cb6b6" strokeWidth="3" />
      <path
        d={curve(amplify ? 64 : 22, amplify ? 38 : 80)}
        fill="none"
        stroke="#a2b1b4"
        strokeWidth="3"
        strokeDasharray="6 7"
      />
      <path
        d={curve(width, height)}
        fill="none"
        stroke={amplify ? teal : red}
        strokeWidth="5"
      />
      <Label x={932} y={312} size={18}>
        时间 →
      </Label>
      <Caption>
        {amplify
          ? "峰变高，展宽的尾部仍然存在"
          : "输出变弱、展宽，单模仍需考虑实际链路条件"}
      </Caption>
    </>
  );
}

function CableProtection({ p, index }: MotionProps) {
  const armour = index === 3;
  return (
    <>
      <ArtSprite art="seaCable" x={20} y={115} w={166} h={143} />
      <Label x={561} y={47} size={24}>
        {armour ? "给近岸段装上加强铠装" : "把保护结构套在光纤单元外面"}
      </Label>
      <circle
        cx="365"
        cy="208"
        r="66"
        fill="#e6f0e9"
        stroke="#a8c2b9"
        strokeWidth="3"
      />
      {armour && (
        <>
          <circle
            cx="365"
            cy="208"
            r="77"
            fill="none"
            stroke="#9bb2bb"
            strokeWidth="12"
          />
          <circle
            cx="365"
            cy="208"
            r="96"
            fill="none"
            stroke="#657b89"
            strokeWidth="17"
          />
        </>
      )}
      {[teal, blue, red, gold].map((c, i) => (
        <circle
          key={c}
          cx={365 + 23 * Math.cos((i * Math.PI) / 2)}
          cy={208 + 23 * Math.sin((i * Math.PI) / 2)}
          r="10"
          fill={c}
        />
      ))}
      {[0, 1, 2].map((i) => {
        const radius = armour ? 116 + i * 15 : 83 + i * 22,
          local = part(p, i * 0.22, 0.55 + i * 0.22);
        return (
          <g key={i} transform={`translate(${mix(400, 0, local)} 0)`}>
            <circle
              cx="365"
              cy="208"
              r={radius}
              fill="none"
              stroke={armour ? "#8e7144" : ["#a9bfc5", "#ba8a4c", "#657b89"][i]}
              strokeWidth={armour ? 13 : 18}
              strokeDasharray={armour ? "11 7" : undefined}
            />
          </g>
        );
      })}
      <Label x={800} y={167} size={22}>
        {armour ? "高风险近岸" : "保护管与抗拉结构"}
      </Label>
      <Label x={800} y={212} size={22}>
        {armour ? "按条件加强外层" : "阻水与绝缘护层"}
      </Label>
      <Caption>保护层包围光纤，数据仍由中心的光纤携带</Caption>
    </>
  );
}

function LandConnection({ p, index }: MotionProps) {
  const test = index === 3;
  return (
    <>
      <Device
        art="landing"
        x={157}
        y={177}
        label={test ? "本岸测试端" : "对岸登陆站"}
      />
      <Device
        art={test ? "landing" : "dataCenter"}
        x={914}
        y={177}
        label={test ? "对岸接收端" : "陆地数据中心"}
      />
      <path
        d="M264 187H802"
        stroke="#b2d1ca"
        strokeWidth="25"
        strokeLinecap="round"
      />
      <Trail
        points={[
          [264, 187],
          [802, 187],
        ]}
        p={p}
        color={gold}
      />
      <Label x={540} y={94} size={24}>
        {test ? "测试信号沿已铺设线路传送" : "消息上岸后，沿陆地网络继续前进"}
      </Label>
      <circle cx="891" cy="309" r="10" fill={p === 1 ? teal : "#d2dcd7"} />
      <Label x={744} y={316} size={22}>
        {p === 1
          ? test
            ? "记录收到的测试结果"
            : "请求送到服务器"
          : "等候接收"}
      </Label>
      <Caption>
        {test
          ? "课堂显示连通检查，工程验收还要测量多项指标"
          : "海缆两端接入陆地网络，组成完整通信路径"}
      </Caption>
    </>
  );
}

function WeakReception({ p }: MotionProps) {
  const signal = 45 * (1 - 0.75 * p);
  const received = Array.from({ length: 240 }, (_, i) => {
    const x = 222 + i * 2.9,
      t = i / 239;
    return `${i ? "L" : "M"}${x},${234 - signal * Math.sin(t * 8 * Math.PI) - 14 * Math.sin(t * 47 * Math.PI + 1)}`;
  }).join(" ");
  return (
    <>
      <Device art="scope" x={101} y={191} label="接收机" />
      <Label x={559} y={50} size={24}>
        有用信号逐渐变小，背景噪声仍在
      </Label>
      <path
        d={wave(222, 234, 693, signal, 4)}
        stroke="#9db9af"
        fill="none"
        strokeWidth="4"
        strokeDasharray="7 6"
      />
      <path d={received} stroke={red} fill="none" strokeWidth="4" />
      <Label x={548} y={111} size={21}>
        虚线是有用信号，实线是混合后的示意波形
      </Label>
      <Caption>接收机需要从混合信号里辨认变化，噪声相对越突出越困难</Caption>
    </>
  );
}

function WallMovement({ p, index }: MotionProps) {
  const entering = index === 1,
    wallX = entering ? mix(1050, 503, p) : 503,
    pcX = entering ? 864 : mix(864, 357, p);
  return (
    <>
      <Device art="router" x={111} y={181} label="接入点" />
      <Device art="laptop" x={pcX} y={181} label="笔记本" />
      <ArtSprite art="wall" x={wallX - 45} y={73} w={90} h={214} />
      <path
        d={`M200 182H${Math.min(wallX, pcX - 85)}`}
        stroke={teal}
        strokeWidth="4"
        strokeDasharray="8 8"
        strokeDashoffset={-p * 90}
      />
      {wallX < pcX - 85 && (
        <path
          d={`M${wallX} 182H${pcX - 85}`}
          stroke={teal}
          strokeWidth="2"
          opacity=".4"
          strokeDasharray="8 8"
          strokeDashoffset={-p * 90}
        />
      )}
      {!entering && (
        <>
          <ArtSprite art="router" x={706} y={15} w={109} h={71} />
          <Label x={762} y={106} size={17}>
            同频设备
          </Label>
          <path
            d={`M750 95L${pcX} 132`}
            stroke={red}
            strokeWidth="2"
            strokeDasharray="7 7"
            strokeDashoffset={-p * 40}
          />
        </>
      )}
      <Label x={540} y={48} size={24}>
        {entering ? "同一收发位置，加入墙体遮挡" : "移动笔记本到墙体的同一侧"}
      </Label>
      <Label x={541} y={327} size={22}>
        {entering
          ? "穿透墙体后，有用信号衰减"
          : pcX > 503
            ? "有用信号仍需要穿墙"
            : "电脑来到这一侧，有用信号避开墙体"}
      </Label>
      <Caption>只改变本幕指定的一个条件，比较接收效果</Caption>
    </>
  );
}

function MoveCloser({ p }: MotionProps) {
  const rx = mix(830, 592, p);
  return (
    <>
      <Device art="router" x={130} y={181} label="接入点" />
      <Device art="laptop" x={rx + 81} y={181} label="笔记本" />
      {[0, 1, 2, 3].map((i) => {
        const t = (i * 0.25 + p * 0.72) % 1,
          x = 210 + 520 * t;
        return (
          <path
            key={i}
            d={`M${x} ${171 - t * 93}q${21 + 42 * t} ${17 + 76 * t} 0 ${34 + 152 * t}`}
            stroke={teal}
            strokeWidth="4"
            fill="none"
            opacity={0.85 - t * 0.5}
          />
        );
      })}
      <Label x={540} y={47} size={25}>
        电脑移近，波仍从接入点向外传播
      </Label>
      <Label x={297} y={337} size={22}>
        相对接收强度
      </Label>
      <rect x="439" y="316" width="290" height="25" rx="12" fill="#d8e3df" />
      <rect
        x="439"
        y="316"
        width={290 * (0.32 + 0.68 * p)}
        height="25"
        rx="12"
        fill={teal}
      />
    </>
  );
}

function LoadShip({ p }: MotionProps) {
  return (
    <>
      <Device art="ship" x={823} y={159} label="铺缆船" />
      <path d="M99 267H971" stroke="#bbcfd0" strokeWidth="14" />
      <ArtSprite
        art="cableReel"
        x={mix(109, 735, p)}
        y={mix(168, 93, p)}
        w={137}
        h={149}
      />
      <Label x={540} y={55} size={24}>
        测试完成的缆线，按铺设顺序装船
      </Label>
      <Caption>卷盘表示储缆准备，工程中也使用船内储缆舱与缆池</Caption>
    </>
  );
}

function SatellitePath({ p, index }: MotionProps) {
  const handoff = index === 3,
    satA = mix(322, 575, handoff ? p : 0);
  return (
    <>
      <Device art="terminal" x={170} y={227} label="专用终端" />
      <Device art="satellite" x={satA} y={82} label="卫星 A" />
      <Device art="satellite" x={742} y={82} label="卫星 B" />
      <Device art="gateway" x={932} y={237} label="地面网关" />
      {handoff ? (
        <>
          <path
            d={`M202 178L${satA} 104`}
            stroke={teal}
            strokeWidth="4"
            opacity={1 - part(p, 0.25, 0.65)}
          />
          <path
            d="M202 178L742 104"
            stroke={blue}
            strokeWidth="4"
            opacity={part(p, 0.4, 0.7)}
          />
          <Trail
            points={
              p < 0.5
                ? [
                    [202, 178],
                    [satA, 104],
                  ]
                : [
                    [202, 178],
                    [742, 104],
                  ]
            }
            p={p < 0.5 ? p * 2 : (p - 0.5) * 2}
            color={p < 0.5 ? teal : blue}
          />
        </>
      ) : (
        <Trail
          points={[
            [202, 178],
            [322, 104],
            [742, 104],
            [906, 192],
          ]}
          p={p}
          color={gold}
        />
      )}
      <Caption>
        {handoff
          ? "原服务卫星移动，接替后的链路继续承载信号"
          : "本次选路经过星间链路，再由另一颗卫星落地"}
      </Caption>
    </>
  );
}

function AircraftConnection({ p, index }: MotionProps) {
  const disconnected = index === 3;
  const points: [number, number][] = [
    [198, 177],
    [403, 177],
    [657, 177],
    [872, 177],
  ];
  return (
    <>
      <Device art="airplane" x={112} y={171} label="机身终端" />
      <Device art="satellite" x={405} y={171} label="卫星" />
      <Device art="gateway" x={665} y={171} label="网关" />
      <Device art="dataCenter" x={960} y={171} label="互联网服务" />
      <path d="M194 177H875" stroke="#b7c7c4" strokeWidth="3" />
      {disconnected ? (
        <>
          <Trail
            points={[
              [91, 300],
              [200, 300],
              [260, 177],
            ]}
            p={p}
            color={teal}
          />
          <Label x={273} y={188} size={32} color={red}>
            ×
          </Label>
          <Label x={166} y={341} size={20}>
            机舱 Wi-Fi 仍可接入
          </Label>
        </>
      ) : (
        <Trail
          points={p < 0.5 ? points : [...points].reverse()}
          p={p < 0.5 ? p * 2 : (p - 0.5) * 2}
          color={p < 0.5 ? teal : blue}
        />
      )}
      <Caption>
        {disconnected
          ? "请求停在外部断点前，尚未到达地面服务"
          : p < 0.5
            ? "请求从飞机发送到互联网服务"
            : "服务响应沿网络返回机身终端，再交给客舱网络"}
      </Caption>
    </>
  );
}

function DecodeWave({
  p,
  index,
  kind,
}: {
  p: number;
  index: number;
  kind: "baseband" | "modulation";
}) {
  const man = kind === "baseband" && index === 3,
    bits = kind === "modulation" ? "1010" : "1011";
  const sample = Math.min(3, Math.floor(p * 4)),
    done = Math.min(4, Math.floor(p * 4));
  const lineX =
    230 +
    sample * (kind === "modulation" ? 160 : 150) +
    (kind === "modulation" ? 80 : 75);
  return (
    <>
      <EncodingScene
        id={kind}
        step={kind === "modulation" ? 3 : man ? 3 : 2}
        p={1}
      />
      <path d={`M${lineX} 121V288`} stroke={gold} strokeWidth="4" />
      <circle
        cx={lineX}
        cy={
          man
            ? 217
            : kind === "modulation"
              ? 226
              : bits[sample] === "1"
                ? 180
                : 255
        }
        r="10"
        fill="#f7d56a"
        stroke={gold}
        strokeWidth="3"
      />
      <rect x="205" y="325" width="690" height="64" rx="16" fill="#f5f5e9" />
      <Label x={372} y={367} size={22}>
        接收结果
      </Label>
      <Label x={621} y={368} size={31} color={teal}>
        {bits.slice(0, done).padEnd(4, "·")}
      </Label>
    </>
  );
}

function FourLevels({ p, index }: MotionProps) {
  const fast = index === 3,
    count = fast ? 8 : 4,
    symbols = fast
      ? ["00", "11", "01", "10", "11", "00", "10", "01"]
      : ["00", "11", "01", "10"];
  const sent = Math.min(count, Math.floor(p * count)),
    width = 720 / count;
  const levels = ["00", "01", "10", "11"];
  const value = (v: string) => 266 - levels.indexOf(v) * 43;
  const points: [number, number][] = [];
  symbols.forEach((symbol, i) => {
    const x = 216 + i * width,
      end = 216 + Math.min(i + 1, p * count) * width;
    if (i <= p * count) points.push([x, value(symbol)], [end, value(symbol)]);
  });
  return (
    <>
      <Label x={540} y={44} size={24}>
        {fast ? "一秒钟内送八个码元" : "四种电平，每个码元表达两位"}
      </Label>
      {levels.map((v) => (
        <g key={v}>
          <path
            d={`M210 ${value(v)}H944`}
            stroke="#c6d3d0"
            strokeDasharray="6 8"
          />
          <Label x={165} y={value(v) + 6} size={23}>
            {v}
          </Label>
        </g>
      ))}
      <polyline
        points={points.map((pair) => pair.join(",")).join(" ")}
        stroke={teal}
        fill="none"
        strokeWidth="6"
      />
      {symbols.map((v, i) => (
        <g key={i}>
          <path d={`M${216 + i * width} 115V289`} stroke="#d6dfda" />
          <Label x={216 + (i + 0.5) * width} y={321} size={fast ? 17 : 22}>
            {i < sent ? v : "·"}
          </Label>
        </g>
      ))}
      <Caption>{`同一秒钟：已经发出 ${sent} 个码元，携带 ${sent * 2} 位`}</Caption>
    </>
  );
}

function StatisticalSlots({ p }: MotionProps) {
  const assigned = ["A", "C", "A", "C", "C", "A"],
    slot = Math.min(5, Math.floor(p * 6));
  return (
    <>
      <Device art="studentA" x={94} y={112} label="A 有数据" />
      <Device art="studentC" x={94} y={269} label="C 有数据" />
      <Label x={624} y={55} size={24}>
        按需求安排，并标明每份数据来自谁
      </Label>
      {assigned.map((name, i) => {
        const x = 260 + i * 122;
        return (
          <g key={i}>
            <rect
              x={x}
              y={210}
              width="106"
              height="77"
              rx="12"
              fill={i <= slot ? "#d8ece6" : "#f0f2ed"}
              stroke={name === "A" ? teal : blue}
              strokeWidth="2"
            />
            <Label x={x + 53} y={258} size={26}>
              {i <= slot ? name : "·"}
            </Label>
          </g>
        );
      })}
      <Trail
        points={[
          [182, assigned[slot] === "A" ? 114 : 268],
          [224, 145],
          [313 + slot * 122, 145],
          [313 + slot * 122, 201],
        ]}
        p={p === 1 ? 1 : (p * 6) % 1}
        color={assigned[slot] === "A" ? teal : blue}
      />
      <Caption>动态安排节省空位，也需要调度和归属标记的开销</Caption>
    </>
  );
}

function WavelengthPause({ p }: MotionProps) {
  const colors = [teal, blue, red];
  return (
    <>
      <Label x={540} y={45} size={24}>
        暂停中间光源，其他波长继续通过
      </Label>
      <path d="M370 204H725" stroke="#c1ded5" strokeWidth="44" />
      <Device art="mux" x={283} y={205} label="合波器" />
      <Device art="mux" x={812} y={205} label="分波器" />
      {colors.map((color, i) => {
        const y = 92 + i * 106,
          paused = i === 1 && p > 0.25;
        const points: [number, number][] = [
          [82, y],
          [220, 205],
          [370, 204 + (i - 1) * 9],
          [725, 204 + (i - 1) * 9],
          [884, 205],
          [1013, y],
        ];
        return (
          <g key={color}>
            <path
              d={`M82 ${y}L220 205M884 205L1013 ${y}`}
              stroke={color}
              strokeWidth="2"
              opacity=".35"
            />
            {!paused && <Trail points={points} p={p} color={color} />}
            <Label x={59} y={y + 8} size={21} color={color}>
              λ{i + 1}
            </Label>
            {paused && (
              <Label x={970} y={y + 33} size={18} color={blue}>
                暂停
              </Label>
            )}
          </g>
        );
      })}
      <Caption>颜色代表波长，主干始终是一根光纤</Caption>
    </>
  );
}

function CodeSeparation({ p, index }: MotionProps) {
  const A = [1, 1],
    B = [1, -1],
    sum = [0, 2],
    code = index === 3 ? B : A;
  const rowY = [114, 194, 274],
    colX = [488, 690],
    active = Math.min(1, Math.floor(p * 2));
  const rows =
    index === 0
      ? [A, B, B.map((v) => -v)]
      : index === 1
        ? [A, B.map((v) => -v), sum]
        : [sum, code, sum.map((v, i) => v * code[i])];
  const labels =
    index === 0
      ? ["A 的码", "B 的码", "B 发 −1"]
      : index === 1
        ? ["A 发送", "B 发送", "信道相加"]
        : ["信道收到", index === 3 ? "B 的码" : "A 的码", "逐拍乘积"];
  const fmt = (v: number) => (v > 0 ? `+${v}` : v < 0 ? `−${-v}` : "0");
  return (
    <>
      <Device
        art={index < 2 ? "studentA" : "scope"}
        x={100}
        y={178}
        label={index < 2 ? "两人同时发送" : "按指定码接收"}
      />
      <Label x={573} y={41} size={24}>
        {
          [
            "按码发送，负号使整组翻转",
            "只把同一拍的信号加起来",
            "乘 A 的码，再求平均",
            "换 B 的码，再求平均",
          ][index]
        }
      </Label>
      {labels.map((label, i) => (
        <Label key={label} x={287} y={rowY[i] + 7} size={22}>
          {label}
        </Label>
      ))}
      {rows.map((row, i) =>
        row.map((v, j) => {
          const moving = i === 2,
            fromY = index === 0 ? rowY[1] : rowY[0],
            local = part(p, j * 0.4, 0.6 + j * 0.4);
          const y = moving ? mix(fromY, rowY[2], local) : rowY[i];
          return (
            <g key={i + "-" + j} opacity={moving && local === 0 ? 0 : 1}>
              <rect
                x={colX[j] - 75}
                y={y - 28}
                width="150"
                height="55"
                rx="12"
                fill={
                  i === 2 ? "#e4edd0" : j === active ? "#d7e9e4" : "#f4f5ed"
                }
                stroke="#b0c4b9"
                strokeWidth="2"
              />
              <Label x={colX[j]} y={y + 9} size={26}>
                {index === 0 && i === 2 && local < 0.5 ? fmt(B[j]) : fmt(v)}
              </Label>
            </g>
          );
        }),
      )}
      <Caption>
        {index < 2
          ? index === 0
            ? "A 这一轮发 +1，B 这一轮发 −1"
            : "逐拍相加后，信道得到 [0,+2]"
          : index === 2
            ? "A：(0 + 2) ÷ 2 = +1"
            : "B：(0 − 2) ÷ 2 = −1"}
      </Caption>
    </>
  );
}

function LastBitTravel({ p }: MotionProps) {
  return (
    <>
      <Device art="laptop" x={112} y={174} label="已经发完" />
      <Device
        art="server"
        x={965}
        y={174}
        label={p === 1 ? "整份收齐" : "继续接收"}
      />
      <path d="M210 179H867" stroke="#cddfd9" strokeWidth="30" />
      <rect
        x={mix(210, 867, p)}
        y="164"
        width={657 * (1 - p)}
        height="30"
        fill={teal}
      />
      <Dot x={mix(210, 867, p)} y={179} color={gold} />
      <Label x={540} y={71} size={27}>
        {(4 + 3 * p).toFixed(1)} ms
      </Label>
      <Label x={540} y={293} size={22}>
        金点是最后一位的后沿
      </Label>
      <Caption>4 ms 已发完，末位再传播 3 ms，到 7 ms 才收齐</Caption>
    </>
  );
}

function DistanceRace({ p }: MotionProps) {
  return (
    <>
      <Label x={540} y={45} size={24}>
        同一介质，同一传播速度
      </Label>
      {[
        { end: 570, y: 136, label: "300 km", duration: 1.5 },
        { end: 930, y: 267, label: "600 km", duration: 3 },
      ].map(({ end, y, label, duration }) => (
        <g key={label}>
          <path d={`M210 ${y}H${end}`} stroke="#b9d3ca" strokeWidth="16" />
          <Dot
            x={mix(210, end, Math.min(1, (3 * p) / duration))}
            y={y}
            color={teal}
          />
          <Label x={115} y={y + 6} size={22}>
            {label}
          </Label>
          <Label x={end} y={y + 48} size={20}>
            {p * 3 >= duration ? `${duration} ms 到达` : "传播中"}
          </Label>
        </g>
      ))}
      <Caption>{`现在 ${(p * 3).toFixed(2)} ms，距离越短，前沿越早到达`}</Caption>
    </>
  );
}

function SampleWindow({ p }: MotionProps) {
  const time = 0.5 + p * 0.85,
    x = 220 + time * 490,
    inside = time >= 0.6 && time < 1.12;
  return (
    <>
      <Label x={540} y={49} size={24}>
        在本组全部稳定之后，下一组变化之前取样
      </Label>
      <rect
        x={220 + 0.6 * 490}
        y="115"
        width={0.52 * 490}
        height="129"
        rx="12"
        fill="#dcecdf"
      />
      <path d="M210 244H986" stroke="#b4c7c3" strokeWidth="4" />
      <path d={`M${x} 97V268`} stroke={inside ? teal : red} strokeWidth="5" />
      <Label x={x} y={303} size={24}>
        {time.toFixed(2)} T
      </Label>
      <Label x={638} y={158} size={21}>
        本组稳定窗口
      </Label>
      <Label x={640} y={208} size={30} color={inside ? teal : red}>
        {time < 0.6 ? "1110" : time < 1.12 ? "1111" : "下一组过渡"}
      </Label>
      <Label x={354} y={105} size={18}>
        第四路还未到
      </Label>
      <Label x={910} y={105} size={18}>
        下一组开始变化
      </Label>
      <Caption>示意采样点后移。实际还需预留建立、保持时间与抖动余量</Caption>
    </>
  );
}

const renderers: Record<string, ComponentType<SceneProps>> = {
  twisted: TwistedScene,
  coax: CoaxScene,
  fiber: FiberScene,
  radio: RadioScene,
  encoding: EncodingScene,
  multiplex: MultiplexScene,
  delay: DelayScene,
  communication: CommunicationScene,
};
// Reuse the corrected physical drawings. The index is the first-view drawing,
// independent of the action-step index and the original story scene index.
const firstShots: Record<string, Record<number, number>> = {
  "twisted/wiring": { 1: 2 },
  "twisted/tester": { 1: 1, 2: 2 },
  "twisted/signal": { 0: 0 },
  "fiber/signal": { 0: 0, 1: 1, 2: 2 },
  "fiber/sea-structure": { 0: 0, 2: 1 },
  "fiber/global-map": { 0: 0, 1: 1, 3: 2 },
  "radio/propagation": { 0: 1, 1: 2 },
  "radio/satellite": { 0: 0 },
  "radio/starlink": { 1: 2 },
  "radio/aviation": { 0: 0, 1: 1 },
  "encoding/rates": { 0: 0, 1: 2 },
  "multiplex/fdm": { 0: 0, 1: 1, 2: 2 },
  "multiplex/tdm": { 2: 2 },
  "communication/skew": { 1: 1 },
};

const special: Record<string, ComponentType<MotionProps>> = {
  "coax/structure": CoaxLayers,
  "multiplex/cdm": CodeSeparation,
};

function original(lessonKey: string, index: number, p: number) {
  const [group, id] = lessonKey.split("/"),
    Renderer = renderers[group];
  const steps = physicalActions[lessonKey].steps[index].parts;
  let portions = steps;
  // Skip static introductions while keeping their context in the action copy.
  const replacements: Record<
    string,
    Record<number, { scene: number; from?: number; to?: number }[]>
  > = {
    "twisted/crimp": { 0: [{ scene: 1 }], 1: [{ scene: 3 }] },
    "twisted/tester": { 0: [{ scene: 1 }] },
    "coax/signal": { 0: [{ scene: 1 }] },
    "fiber/reflection": { 0: [{ scene: 1, from: 0, to: 0.5 }] },
    "fiber/structure": {
      0: [{ scene: 1, from: 0, to: 0.5 }],
      1: [{ scene: 2, from: 0.5, to: 1 }],
    },
    "fiber/sea-laying": { 0: [{ scene: 0 }] },
    "encoding/baseband": { 0: [{ scene: 1 }] },
    "encoding/modulation": { 0: [{ scene: 1 }] },
    "delay/transmission": {
      0: [{ scene: 1, from: 0, to: 0.125 }],
      1: [{ scene: 2, from: 0.125, to: 1 }],
    },
    "delay/propagation": { 0: [{ scene: 1 }] },
    "delay/arrival": { 0: [{ scene: 1 }] },
    "communication/serial": { 0: [{ scene: 1 }] },
    "communication/skew": { 0: [{ scene: 1 }] },
  };
  portions = replacements[lessonKey]?.[index] ?? portions;
  const position = p * portions.length,
    segment = Math.min(portions.length - 1, Math.floor(position));
  const portion = portions[segment],
    local = p === 1 ? 1 : position - segment;
  return (
    <Renderer
      id={id}
      step={portion.scene}
      p={mix(portion.from ?? 0, portion.to ?? 1, local)}
    />
  );
}

function actionDrawing({ lessonKey, index, p }: ActionSceneProps): ReactNode {
  const first = firstShots[lessonKey]?.[index];
  if (first !== undefined)
    return <PhysicalFocus lessonKey={lessonKey} index={first} p={p} />;
  const Special = special[lessonKey];
  if (Special) return <Special index={index} p={p} />;
  const motion = { index, p };
  if (lessonKey === "twisted/wiring" && index === 0)
    return <WireInsertion {...motion} />;
  if (lessonKey === "twisted/wiring" && index >= 2)
    return <WireContinuity {...motion} />;
  if (lessonKey === "twisted/crimp" && index === 1)
    return <CrimpCut {...motion} />;
  if (lessonKey === "twisted/tester" && index === 3)
    return <SplitPairCheck {...motion} />;
  if (lessonKey === "twisted/signal") {
    if (index === 1)
      return (
        <PhysicalFocus
          lessonKey={lessonKey}
          index={p < 0.6 ? 1 : 2}
          p={p < 0.6 ? p / 0.6 : (p - 0.6) / 0.4}
        />
      );
    if (index === 3) return <UnequalNoise {...motion} />;
  }
  if (lessonKey === "coax/signal" && index === 3)
    return <ReturningPulse {...motion} />;
  if (
    (lessonKey === "fiber/structure" || lessonKey === "fiber/signal") &&
    index === 3
  )
    return (
      <OpticalChange {...motion} index={lessonKey === "fiber/signal" ? 3 : 0} />
    );
  if (lessonKey === "fiber/sea-structure")
    return <CableProtection {...motion} />;
  if (lessonKey === "fiber/sea-laying" && index === 0)
    return p < 0.5 ? (
      <FiberScene id="sea-laying" step={0} p={p * 2} />
    ) : (
      <LoadShip {...motion} p={(p - 0.5) * 2} />
    );
  if (lessonKey === "fiber/sea-laying" && index === 3)
    return <LandConnection {...motion} />;
  if (lessonKey === "fiber/global-map" && index === 2)
    return <LandConnection {...motion} />;
  if (lessonKey === "radio/propagation") {
    if (index === 2) return <WeakReception {...motion} />;
    if (index === 3) return <MoveCloser {...motion} />;
  }
  if (lessonKey === "radio/interference" && (index === 1 || index === 3))
    return <WallMovement {...motion} />;
  if (lessonKey === "radio/starlink") {
    if (index === 0)
      return (
        <PhysicalFocus
          lessonKey={lessonKey}
          index={p < 0.4 ? 0 : 1}
          p={p < 0.4 ? p / 0.4 : (p - 0.4) / 0.6}
        />
      );
    return <SatellitePath {...motion} />;
  }
  if (lessonKey === "radio/aviation") return <AircraftConnection {...motion} />;
  if (
    (lessonKey === "encoding/baseband" && (index === 1 || index === 3)) ||
    (lessonKey === "encoding/modulation" && index === 3)
  )
    return (
      <DecodeWave
        {...motion}
        kind={lessonKey === "encoding/baseband" ? "baseband" : "modulation"}
      />
    );
  if (lessonKey === "encoding/rates") return <FourLevels {...motion} />;
  if (lessonKey === "multiplex/tdm") {
    if (index === 0)
      return (
        <PhysicalFocus
          lessonKey={lessonKey}
          index={1}
          p={p * (1 / 6 - 0.00001)}
        />
      );
    if (index === 1)
      return (
        <PhysicalFocus
          lessonKey={lessonKey}
          index={1}
          p={1 / 6 + (p * 5) / 6}
        />
      );
    return <StatisticalSlots {...motion} />;
  }
  if (lessonKey === "multiplex/wdm" && index === 3)
    return <WavelengthPause {...motion} />;
  if (lessonKey === "delay/transmission" && index === 3)
    return <LastBitTravel {...motion} />;
  if (lessonKey === "delay/propagation" && index === 3)
    return <DistanceRace {...motion} />;
  if (lessonKey === "communication/serial" && index === 3)
    return <CommunicationScene id="skew" step={1} p={p} />;
  if (lessonKey === "communication/skew" && index === 3)
    return <SampleWindow {...motion} />;
  return original(lessonKey, index, p);
}

export function PhysicalActionScene(props: ActionSceneProps) {
  return (
    <svg
      width="100%"
      viewBox="0 0 1080 407"
      role="img"
      aria-label="本步骤的物理过程"
      data-physical-action={props.lessonKey}
    >
      {actionDrawing({ ...props, p: Math.max(0, Math.min(1, props.p)) })}
    </svg>
  );
}
