import {
  Actor,
  Box,
  Bytes,
  Chip,
  C,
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
import { journeyPacket } from "./journeyModel";

const nodes = [
  { id: "pc", x: 110, art: "laptop", name: "发送电脑" },
  { id: "s1", x: 285, art: "switch", name: "二层交换机 S1" },
  { id: "r1", x: 465, art: "networkRouter", name: "网关 R1" },
  { id: "r2", x: 635, art: "networkRouter", name: "路由器 R2" },
  { id: "s2", x: 815, art: "switch", name: "二层交换机 S2" },
  { id: "dest", x: 990, art: "server", name: "接收服务器" },
] as const;
const hop = (a: number, b: number): XY[] =>
  nodes.slice(a, b + 1).map((n) => [n.x, 238]);
function Layers({
  x,
  y,
  w = 280,
  tcp = 1,
  ip = 1,
  ether = 1,
  ttl = 64,
  mac = "R1 入口",
  data = 1,
}: {
  x: number;
  y: number;
  w?: number;
  tcp?: number;
  ip?: number;
  ether?: number;
  ttl?: number;
  mac?: string;
  data?: number;
}) {
  return (
    <g>
      <g opacity={ether} transform={`translate(0 ${-24 * (1 - ether)})`}>
        <rect
          x={x}
          y={y}
          width={w}
          height={215}
          rx={13}
          fill="#f5e2c2"
          stroke={C.gold}
          strokeWidth={2}
        />
        <T x={x + w / 2} y={y + 24} size={15} color={C.gold}>
          本跳 MAC → {mac}
        </T>
        <T x={x + w - 16} y={y + 202} size={14} color={C.gold} anchor="end">
          FCS
        </T>
      </g>
      <g opacity={ip} transform={`translate(${-18 * (1 - ip)} 0)`}>
        <rect
          x={x + 11}
          y={y + 37}
          width={w - 22}
          height={142}
          rx={10}
          fill="#dfede3"
          stroke={C.green}
        />
        <T x={x + w / 2} y={y + 61} size={15}>
          IP → 192.168.20.80
        </T>
        <T x={x + w / 2} y={y + 84} size={14}>
          TTL {ttl} · Protocol 6
        </T>
      </g>
      <g opacity={tcp} transform={`translate(${18 * (1 - tcp)} 0)`}>
        <rect
          x={x + 21}
          y={y + 96}
          width={w - 42}
          height={69}
          rx={8}
          fill="#dceaf1"
          stroke={C.blue}
        />
        <T x={x + w / 2} y={y + 117} size={14}>
          TCP 49152 → 5000
        </T>
        <T x={x + w / 2} y={y + 139} size={14}>
          Seq 1001 · 12 B
        </T>
      </g>
      <g opacity={data}>
        <rect
          x={x + 32}
          y={y + 148}
          width={w - 64}
          height={33}
          rx={7}
          fill={C.paper}
          stroke={C.line}
        />
        <T x={x + w / 2} y={y + 170} size={17}>
          HELLO CAMPUS
        </T>
      </g>
    </g>
  );
}
function RouterWork({
  x,
  name,
  active,
  ttl,
  framed,
  mac,
  scan = 0,
  ready = true,
}: {
  x: number;
  name: string;
  active: boolean;
  ttl: number;
  framed: boolean;
  mac: string;
  scan?: number;
  ready?: boolean;
}) {
  const packet = journeyPacket(ttl === 62 ? 2 : ttl === 63 ? 1 : 0);
  return (
    <Box
      x={x}
      y={322}
      w={150}
      h={258}
      title={name + " 内部"}
      color={active ? C.green : C.line}
    >
      {ready ? (
        <>
          <T x={x + 75} y={375} size={14}>
            目的 192.168.20.80
          </T>
          <T x={x + 75} y={405} size={15}>
            TTL {ttl}
          </T>
          <T x={x + 75} y={434} size={13}>
            校验和 {packet.ipChecksum.toString(16).toUpperCase()}
          </T>
          <rect
            x={x + 13}
            y={457}
            width={124}
            height={82}
            rx={9}
            fill={framed ? C.cream : C.pale}
            stroke={framed ? C.gold : C.green}
          />
          <T x={x + 75} y={487} size={14}>
            {framed ? "新帧目的 MAC" : "已去掉本跳帧"}
          </T>
          <T x={x + 75} y={513} size={15}>
            {framed ? mac : "保留 IP 数据报"}
          </T>
          {active && <Scan x={x + 9} y={353} w={132} h={94} p={scan} />}
        </>
      ) : (
        <>
          <rect
            x={x + 15}
            y={394}
            width={120}
            height={100}
            rx={12}
            fill="#f0f2e9"
            stroke={C.line}
            strokeDasharray="6 5"
          />
          <T x={x + 75} y={436} size={15}>
            等待本次包到达
          </T>
          <T x={x + 75} y={467} size={14}>
            路由表已就绪
          </T>
        </>
      )}
    </Box>
  );
}
export function journeyFrame(lessonKey: string, index: number, p: number) {
  const section = lessonKey.split("/")[1];
  let node = 0,
    ttl = 64,
    mac = "R1 入口",
    ether = 0,
    ip = 0,
    tcp = 0,
    read = 0;
  if (section === "send") {
    tcp = index > 1 ? 1 : index === 1 ? part(p, 0.1, 0.88) : 0;
    ip = index > 2 ? 1 : index === 2 ? part(p, 0.1, 0.88) : 0;
    ether = index > 4 ? 1 : index === 4 ? part(p, 0.1, 0.88) : 0;
    if (index === 6 && p >= 0.92) node = 1;
  }
  if (section === "forward") {
    tcp = ip = 1;
    ether = 1;
    node =
      index === 0
        ? p >= 0.91
          ? 2
          : p >= 0.35
            ? 1
            : 0
        : index <= 2
          ? 2
          : index === 3
            ? p >= 0.94
              ? 3
              : 2
            : index === 4
              ? 3
              : index === 5
                ? p >= 0.94
                  ? 4
                  : 3
                : index === 6
                  ? p >= 0.92
                    ? 5
                    : 4
                  : Math.min(5, Math.floor(p * 6));
    if (index === 1) ether = 1 - part(p, 0.08, 0.88);
    if (index === 2) {
      ether = 0;
      ttl = p >= 0.7 ? 63 : 64;
    }
    if (index === 3) {
      ttl = 63;
      mac = "R2 入口";
      ether = part(p, 0.02, 0.36);
    }
    if (index === 4) {
      ttl = p >= 0.72 ? 62 : 63;
      mac = "R2 入口";
      ether = 1 - part(p, 0.05, 0.4);
    }
    if (index >= 5) {
      ttl = 62;
      mac = "服务器";
      ether = index === 5 ? part(p, 0.02, 0.36) : 1;
    }
    if (index === 7) {
      const h = Math.min(2, Math.floor(p * 3));
      ttl = 64 - h;
      mac = ["R1 入口", "R2 入口", "服务器"][h];
    }
  }
  if (section === "receive") {
    node = 5;
    ttl = 62;
    mac = "服务器";
    ether =
      index < 2
        ? index === 0
          ? part(p, 0.06, 0.88)
          : 1
        : index === 2
          ? 1 - part(p, 0.08, 0.88)
          : 0;
    ip =
      index === 0
        ? part(p, 0.06, 0.88)
        : index < 3
          ? 1
          : index === 3
            ? 1 - part(p, 0.48, 0.88)
            : 0;
    tcp =
      index === 0
        ? part(p, 0.06, 0.88)
        : index < 4
          ? 1
          : index === 4
            ? 1 - part(p, 0.48, 0.88)
            : 0;
    read =
      index === 5
        ? p >= 0.92
          ? 5
          : 0
        : index === 6
          ? p >= 0.92
            ? 12
            : 5
          : 0;
  }
  return { node, ttl, mac, ether, ip, tcp, read };
}

export default function UpperUnifiedJourney(props: UProps) {
  const { lessonKey, index, p } = props,
    s = journeyFrame(lessonKey, index, p),
    section = lessonKey.split("/")[1];
  let fs: Flight[] = [];
  if (section === "send") {
    if (index === 0)
      fs = [
        F(
          [
            [180, 300],
            [180, 526],
          ],
          "应用产生 12 字节",
          0.06,
          0.88,
          C.blue,
        ),
      ];
    if (index === 3)
      fs = [
        F(
          [
            [180, 455],
            [180, 552],
          ],
          "选择本跳：默认网关 R1",
          0.08,
          0.88,
          C.blue,
        ),
      ];
    if (index === 5)
      fs = Array.from({ length: 6 }, (_, j) =>
        F(
          [
            [110, 510],
            [110, 238],
            [170, 238],
          ],
          "比特流",
          0.03 + j * 0.11,
          0.28 + j * 0.11,
          C.green,
        ),
      );
    if (index === 6) fs = [F(hop(0, 1), "原帧 · MAC 目的 R1", 0.06, 0.92)];
  }
  if (section === "forward") {
    if (index === 0)
      fs = [
        F(hop(0, 1), "第一程帧", 0.03, 0.35),
        F(hop(1, 2), "S1 按 MAC 转发", 0.45, 0.91),
      ];
    if (index === 3) fs = [F(hop(2, 3), "新帧：R1 出口 → R2 入口", 0.42, 0.94)];
    if (index === 5) fs = [F(hop(3, 4), "新帧：R2 出口 → 服务器", 0.42, 0.94)];
    if (index === 6) fs = [F(hop(4, 5), "S2 转交原帧", 0.06, 0.92)];
    if (index === 7)
      fs = [
        F(hop(0, 2), "MAC → R1 · TTL 64", 0.02, 0.3),
        F(hop(2, 3), "MAC → R2 · TTL 63", 0.35, 0.63),
        F(hop(3, 5), "MAC → 服务器 · TTL 62", 0.68, 0.96),
      ];
  }
  if (section === "receive") {
    if (index === 0)
      fs = [
        F(
          [
            [815, 238],
            [990, 238],
            [990, 334],
          ],
          "信号恢复为帧",
          0.05,
          0.88,
          C.green,
        ),
      ];
    if (index === 5)
      fs = [
        F(
          [
            [895, 510],
            [895, 290],
          ],
          "应用读取 HELLO",
          0.08,
          0.92,
          C.green,
        ),
      ];
    if (index === 6)
      fs = [
        F(
          [
            [895, 510],
            [895, 290],
          ],
          "再读 ␣CAMPUS",
          0.08,
          0.92,
          C.green,
        ),
      ];
  }
  return (
    <Stage sceneKey={lessonKey} label="同一份数据跨越三个网络">
      <g data-unified-scene={lessonKey}>
        <Box
          x={22}
          y={52}
          w={330}
          h={535}
          title="发送方 LAN · 192.168.10.0/24"
        />
        <Box x={375} y={52} w={350} h={535} title="中间网络 · 两台路由器接力" />
        <Box
          x={748}
          y={52}
          w={330}
          h={535}
          title="接收方 LAN · 192.168.20.0/24"
        />
        <Wire points={hop(0, 5)} width={4} />
        {nodes.map((n, i) => (
          <Actor
            key={n.id}
            id={n.id}
            x={n.x}
            y={146}
            art={n.art}
            label={n.name}
            active={i === s.node}
            w={72}
          />
        ))}
        <Wire
          points={[
            [110, 238],
            [110, 324],
          ]}
          dash
        />
        <Wire
          points={[
            [465, 238],
            [465, 322],
          ]}
          dash
        />
        <Wire
          points={[
            [635, 238],
            [635, 322],
          ]}
          dash
        />
        <Wire
          points={[
            [990, 238],
            [990, 324],
          ]}
          dash
        />
        {section === "send" ? (
          <>
            <T x={186} y={298} size={16}>
              封装都发生在发送电脑内部
            </T>
            <Layers
              x={42}
              y={336}
              tcp={s.tcp}
              ip={s.ip}
              ether={s.ether}
              data={index === 0 ? part(p, 0.06, 0.88) : 1}
            />
            {index === 0 && (
              <Bytes
                x={44}
                y={555}
                text="HELLO CAMPUS"
                filled={Math.floor(part(p, 0.06, 0.88) * 12)}
                w={24}
              />
            )}
            {index === 3 && (
              <Chip
                x={180}
                y={566}
                text={
                  p >= 0.88 ? "第一程找 R1，IP 仍指向服务器" : "本机路由选择"
                }
                color={C.blue}
              />
            )}
            <RouterWork
              x={390}
              name="R1"
              active={false}
              ttl={64}
              framed={false}
              mac="R2"
              ready={false}
            />
            <RouterWork
              x={560}
              name="R2"
              active={false}
              ttl={63}
              framed={false}
              mac="服务器"
              ready={false}
            />
            <Box x={772} y={339} w={280} h={214} title="服务器应用正在等消息">
              <T x={912} y={415} size={18}>
                最终 IP 192.168.20.80
              </T>
              <T x={912} y={454} size={18}>
                目的 TCP 端口 5000
              </T>
              <T x={912} y={511} size={17} color={C.muted}>
                还没收到本次十二字节
              </T>
            </Box>
          </>
        ) : section === "forward" ? (
          <>
            <Box x={43} y={337} w={285} h={218} title="最初电脑的端点信息">
              <T x={186} y={395} size={17}>
                源 IP 192.168.10.10
              </T>
              <T x={186} y={431} size={17}>
                目的 IP 192.168.20.80
              </T>
              <T x={186} y={467} size={17}>
                TCP 49152 → 5000
              </T>
              <T x={186} y={509} size={17}>
                内容 HELLO CAMPUS
              </T>
            </Box>
            <RouterWork
              x={390}
              name="R1"
              active={index >= 1 && index <= 3}
              ttl={index > 2 || (index === 2 && p >= 0.7) ? 63 : 64}
              framed={
                index === 0 ||
                (index === 1 && p < 0.88) ||
                (index === 3 && p >= 0.36) ||
                index > 3
              }
              mac={index < 2 ? "R1 入口" : "R2 入口"}
              scan={p}
              ready={index > 0 || p >= 0.91}
            />
            <RouterWork
              x={560}
              name="R2"
              active={index === 4 || index === 5}
              ttl={index > 4 || (index === 4 && p >= 0.72) ? 62 : 63}
              framed={
                index === 3 ||
                (index === 4 && p < 0.4) ||
                index > 5 ||
                (index === 5 && p >= 0.36)
              }
              mac={index <= 4 ? "R2 入口" : "服务器"}
              scan={p}
              ready={index > 3 || (index === 3 && p >= 0.94)}
            />
            <Box x={772} y={339} w={280} h={214} title="当前链路的信封">
              <T x={912} y={394} size={18}>
                目的 MAC：{s.mac}
              </T>
              <T x={912} y={432} size={18}>
                内层目的 IP 保持不变
              </T>
              <T x={912} y={470} size={17}>
                当前 TTL：{s.ttl}
              </T>
              <T x={912} y={512} size={15}>
                每次换帧均重新计算 FCS
              </T>
            </Box>
            {[1, 4].includes(index) && (
              <g
                opacity={s.ether}
                transform={`translate(0 ${-50 * (1 - s.ether)})`}
              >
                <Chip
                  x={index === 1 ? 465 : 635}
                  y={560}
                  text="移去本跳帧头 + FCS"
                  color={C.gold}
                />
              </g>
            )}
          </>
        ) : (
          <>
            <Box
              x={43}
              y={337}
              w={285}
              h={218}
              title="发送已完成，等接收端处理"
            >
              <T x={186} y={399} size={17}>
                十二字节只发送一份
              </T>
              <T x={186} y={437} size={17}>
                内容 HELLO CAMPUS
              </T>
              <T x={186} y={479} size={16}>
                TCP 已建立、前序准备已就绪
              </T>
            </Box>
            <RouterWork
              x={390}
              name="R1"
              active={false}
              ttl={63}
              framed={true}
              mac="R2 入口"
            />
            <RouterWork
              x={560}
              name="R2"
              active={false}
              ttl={62}
              framed={true}
              mac="服务器"
            />
            {index < 4 || (index === 4 && p < 0.88) ? (
              <Layers
                x={772}
                y={336}
                tcp={s.tcp}
                ip={s.ip}
                ether={s.ether}
                mac="服务器"
                ttl={62}
                data={index === 0 ? part(p, 0.06, 0.88) : 1}
              />
            ) : (
              <Box
                x={772}
                y={356}
                w={280}
                h={192}
                title="这台服务器的 TCP 接收缓冲区"
              >
                <Bytes
                  x={780}
                  y={422}
                  text="HELLO CAMPUS"
                  filled={12}
                  read={s.read}
                  w={22}
                />
                <T x={912} y={495} size={17}>
                  还留着 {12 - s.read} 字节
                </T>
              </Box>
            )}
            <Chip
              x={913}
              y={298}
              text={
                index >= 5
                  ? `应用：${"HELLO CAMPUS".slice(0, s.read) || "等待读取"}`
                  : "应用尚未读取"
              }
              color={s.read ? C.green : C.muted}
            />
            {index === 1 &&
              (p <= 0.45 ? (
                <Scan x={779} y={346} w={265} h={32} p={part(p, 0.04, 0.4)} />
              ) : (
                <Scan x={992} y={520} w={54} h={26} p={part(p, 0.5, 0.92)} />
              ))}
            {index === 3 && p < 0.48 && (
              <Scan x={789} y={373} w={248} h={65} p={part(p, 0.04, 0.4)} />
            )}
            {index === 4 && p < 0.48 && (
              <Scan x={799} y={432} w={225} h={60} p={part(p, 0.04, 0.4)} />
            )}
            {index === 4 && p >= 0.88 && (
              <T x={911} y={570} size={16} color={C.green}>
                连续 1001—1012，下一期待 1013
              </T>
            )}
          </>
        )}
        {section === "forward" &&
          ((index === 2 && p >= 0.61 && p < 0.98) ||
            (index === 4 && p >= 0.55 && p < 0.98)) && (
            <Chip
              x={index === 2 ? 465 : 635}
              y={mix(405, 293, part(p, index === 2 ? 0.61 : 0.55, 0.96))}
              text="TTL −1"
              color={C.gold}
            />
          )}
        <Flights items={fs} p={p} />
        <Footer>
          {section === "send"
            ? "本例已有路由、ARP 缓存和 TCP 连接；这里只跟随这十二字节完成封装"
            : section === "forward"
              ? "交换机按 MAC 转发；路由器换本跳帧、减 TTL；无 NAT，最终两端 IP 保持不变"
              : "MAC/FCS → IPv4 → TCP → 应用：本地交付不再递减 TTL，读取大小由应用决定"}
        </Footer>
      </g>
    </Stage>
  );
}
