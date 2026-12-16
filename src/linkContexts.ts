import type {
  ContextNode,
  ContextLink,
  ContextMoment,
  LessonContext,
} from "./contextTypes";
import type { ArtId } from "./storyArtData";
function node(
  id: string,
  label: string,
  art: ArtId,
  x: number,
  y: number,
  detail?: string,
): ContextNode {
  return { id, label, art, x, y, detail };
}
function wire(from: string, to: string, label?: string): ContextLink {
  return { from, to, label };
}
function moment(
  focus: string[],
  before: string,
  after: string,
  why: string,
  route?: string[],
  packet?: string,
): ContextMoment {
  return { focus, before, after, why, route, packet };
}
const switchingNodes = [
  node("A", "小安的电脑 A", "studentA", 90, 115, "端口 1"),
  node("S", "交换机 S1", "switch", 410, 115, "本例都属于同一 VLAN"),
  node("B", "小白的电脑 B", "studentB", 760, 50, "端口 2"),
  node("C", "小陈的电脑 C", "studentC", 760, 165, "端口 5"),
];
const switchingLinks = [wire("A", "S"), wire("S", "B"), wire("S", "C")];
const vlanNodes = [
  node("A", "A · VLAN 10", "studentA", 75, 48),
  node("C", "C · VLAN 20", "studentC", 75, 168),
  node("S1", "交换机 S1", "switch", 355, 112),
  node("S2", "交换机 S2", "switch", 635, 112),
  node("B", "B · VLAN 10", "studentB", 920, 48),
  node("D", "D · VLAN 20", "server", 920, 168),
];
const vlanLinks = [
  wire("A", "S1", "接入口"),
  wire("C", "S1", "接入口"),
  wire("S1", "S2", "Trunk"),
  wire("S2", "B", "接入口"),
  wire("S2", "D", "接入口"),
];
const treeNodes = [
  node("A", "电脑 A", "studentA", 70, 155),
  node("S2", "交换机 S2", "switch", 285, 155),
  node("S1", "交换机 S1", "switch", 500, 45),
  node("S3", "交换机 S3", "switch", 715, 155),
  node("B", "电脑 B", "studentB", 935, 155),
];
const treeLinks = [
  wire("A", "S2"),
  wire("S2", "S1"),
  wire("S1", "S3"),
  wire("S2", "S3", "备用链路"),
  wire("S3", "B"),
];

export const linkContexts: Record<string, LessonContext> = {
  "ethernet/frame": {
    mission: "把 A 中的一份 IPv4 数据报，经同一局域网交给电脑 B。",
    nodes: [
      node("A", "发送电脑 A", "laptop", 150, 105, "网卡负责成帧"),
      node("S", "交换机", "switch", 500, 105, "本例已学到 B 的出口"),
      node("B", "接收电脑 B", "laptop", 850, 105, "网卡验帧，再交给 IPv4"),
    ],
    links: [wire("A", "S", "以太网链路"), wire("S", "B", "以太网链路")],
    phases: [
      { label: "发送端装帧", start: 0 },
      { label: "沿链路送达", start: 4 },
      { label: "接收端交付", start: 5 },
    ],
    moments: [
      moment(
        ["A"],
        "IPv4 数据报还在 A，尚未放入帧。",
        "数据报已进入 A 的帧数据区，仍未发送。",
        "上层的数据要先交给网卡，才能使用这条链路。",
      ),
      moment(
        ["A"],
        "数据已装入，帧还缺少收发地址。",
        "帧写上目的 B 的 MAC 和源 A 的 MAC。",
        "交换机靠本链路的 MAC 地址选择出口。",
      ),
      moment(
        ["A"],
        "收发地址已有，接收端还需知道数据类型。",
        "0800 标明 IPv4，短数据已补足链路要求。",
        "接收网卡稍后会用类型字段决定交给哪个上层协议。",
      ),
      moment(
        ["A"],
        "地址、类型和数据已齐，网卡正在完成封装。",
        "FCS 已加入，一帧准备完毕。",
        "检错信息随这份帧一起传输，供接收端核验。",
      ),
      moment(
        ["A", "S", "B"],
        "完整帧仍在 A 的发送网卡。",
        "交换机按 B 的 MAC 转发，完整帧抵达 B。",
        "装好帧之后，还必须真正经过链路才会到达下一站。",
        ["A", "S", "B"],
        "以太网帧",
      ),
      moment(
        ["B"],
        "B 的网卡已收到完整帧，IPv4 还未接手。",
        "核验通过，B 的 IPv4 收到原数据报。",
        "这次链路交付结束，上层可以继续处理数据报。",
      ),
    ],
  },
  "ethernet/crc": {
    mission: "发送端算出校验位，接收端用同一规则判断途中是否检出差错。",
    nodes: [
      node("TX", "发送电脑", "laptop", 140, 105, "原数据 1101"),
      node("LINK", "传输链路", "twisted", 500, 105, "可能发生比特差错"),
      node("RX", "接收电脑", "laptop", 860, 105, "用相同除数 1011 检验"),
    ],
    links: [wire("TX", "LINK"), wire("LINK", "RX")],
    phases: [
      { label: "发送前求余数", start: 0 },
      { label: "码字上路", start: 5 },
      { label: "接收后核验", start: 6 },
    ],
    moments: [
      moment(
        ["TX"],
        "数据 1101 尚未发送。",
        "发送端准备好计算草稿 1101000。",
        "三个占位用于求余数，最终会替换为真正的校验位。",
      ),
      moment(
        ["TX"],
        "发送端拿草稿最左侧四位开始运算。",
        "第一轮完成，下一轮输入是 1100。",
        "这是同一次发送前计算中的第一轮。",
      ),
      moment(
        ["TX"],
        "码字仍未发出，发送端继续处理同一份草稿。",
        "第二轮完成，下一轮输入是 1110。",
        "计算必须继续到补入的三个占位都处理完。",
      ),
      moment(
        ["TX"],
        "发送端已经完成前两轮。",
        "第三轮完成，最后一轮输入是 1010。",
        "下一位来自同一草稿，接收端此时还没有数据。",
      ),
      moment(
        ["TX"],
        "发送端即将用完草稿中的所有位。",
        "余数 001 算出，计算阶段完成。",
        "现在才知道原数据后应该附上哪三个比特。",
      ),
      moment(
        ["TX", "LINK"],
        "发送端已经得到余数 001。",
        "完整码字 1101001 已发出，正在链路上传输。",
        "收方需要同时收到原数据和校验位。",
        ["TX", "LINK"],
        "1101001",
      ),
      moment(
        ["LINK", "RX"],
        "码字在链路上继续前进。",
        "接收端收到 1101001，核验余数为 000。",
        "余数为零表示本次未检出差错。",
        ["LINK", "RX"],
        "完整码字",
      ),
      moment(
        ["TX", "LINK", "RX"],
        "另发同一份码字，这次让末位在途中翻转。",
        "接收端收到 1101000，余数 001，检出差错。",
        "对照两次传输，才能看清校验位怎样帮助发现改变。",
        ["TX", "LINK", "RX"],
        "末位翻转的码字",
      ),
    ],
  },
  "switching/learning": {
    mission: "让小安先给小白寄一帧，再回一帧，看交换机怎样从来信中学会认路。",
    nodes: switchingNodes,
    links: switchingLinks,
    phases: [
      { label: "第一帧学习来处", start: 0 },
      { label: "未知目的分送", start: 2 },
      { label: "回信后定向转发", start: 3 },
    ],
    moments: [
      moment(
        ["A", "S"],
        "交换机的动态 MAC 表为空。",
        "A 的第一帧进入交换机 1 号口。",
        "先有帧从某个口进入，交换机才能学习它的源地址。",
        ["A", "S"],
        "A → B",
      ),
      moment(
        ["S"],
        "收到 A 的帧，目的 B 的位置仍未知。",
        "MAC 表只记录 A → 1，查不到 B。",
        "收到源 A 的帧，只能证明 A 在哪个入端口一侧。",
      ),
      {
        ...moment(
          ["S", "B", "C"],
          "表里只有 A，B 的出口未知。",
          "B 收下副本，C 丢弃副本，表里仍只有 A。",
          "B 收到信并不会让交换机自动学到 B。",
        ),
        routes: [
          ["S", "B"],
          ["S", "C"],
        ],
        packet: "目的 MAC 仍是 B",
      },
      moment(
        ["B", "S"],
        "B 主动发出回信，表里尚无 B。",
        "B 的帧从 2 号口进入，MAC 表增加 B → 2。",
        "回信这一次新的发送，才提供 B 的位置。",
        ["B", "S"],
        "B → A",
      ),
      moment(
        ["S", "A"],
        "交换机已经知道 A → 1。",
        "回信仅从 1 号口送到 A，C 的出口没有副本。",
        "目的表项已存在，就可以只选一个出口。",
        ["S", "A"],
        "回信",
      ),
      moment(
        ["A", "S", "B"],
        "现在表中同时有 A → 1 和 B → 2。",
        "A 的第二帧沿 2 号口直接抵达 B。",
        "从第一次分送到后续定向转发，变化来自逐帧学习。",
        ["A", "S", "B"],
        "A 的第二帧",
      ),
    ],
  },
  "wifi/connect": {
    mission:
      "让手机加入教室热点，并打开远端网站，分别检查无线、地址和互联网三段。",
    nodes: [
      node("P", "手机", "phone", 80, 120),
      node("AP", "无线接入 / AP", "router", 325, 120, "本例在同一无线路由器内"),
      node("G", "网关与 DHCP", "networkRouter", 565, 120, "本例与 AP 同机"),
      node("DNS", "DNS 解析器", "server", 860, 48),
      node("WEB", "网站服务器", "dataCenter", 860, 170),
    ],
    links: [
      wire("P", "AP", "无线链路"),
      wire("AP", "G", "设备内部"),
      wire("G", "DNS", "上联网络"),
      wire("G", "WEB", "上联网络"),
    ],
    phases: [
      { label: "加入无线网络", start: 0 },
      { label: "取得本地配置", start: 3 },
      { label: "找到并访问网站", start: 5 },
      { label: "定位故障", start: 7 },
    ],
    moments: [
      moment(
        ["P", "AP"],
        "手机尚未选择热点，也没有本例的网络配置。",
        "手机列表出现 Classroom-WiFi，尚未加入。",
        "能看到网络名，只完成了发现这一步。",
        ["AP", "P"],
        "网络名广播",
      ),
      moment(
        ["P", "AP"],
        "手机选中热点，正在申请加入。",
        "关联成功，接下来还需验证密钥。",
        "接入点要先接纳手机，随后才能建立安全通道。",
        ["P", "AP", "P"],
        "关联请求 / 响应",
      ),
      moment(
        ["P", "AP"],
        "手机已关联，但业务数据通道尚未就绪。",
        "四次密钥握手完成，无线链路可以加密传输。",
        "无线连接就绪后，手机才开始获取本例的 IP 配置。",
        ["AP", "P", "AP", "P", "AP"],
        "密钥握手",
      ),
      moment(
        ["P", "AP", "G"],
        "无线已经连好，手机还缺少 IP、网关和 DNS。",
        "DHCP 确认配置，手机知道自己的地址和下一站。",
        "这里 DHCP 由同一无线路由器提供，AP 与地址服务分工不同。",
        ["P", "AP", "G", "AP", "P"],
        "DHCP 交互",
      ),
      moment(
        ["P", "AP", "G"],
        "手机知道网关 IP，但还需下一站的 MAC。",
        "ARP 回答到达，手机可以把外发帧投给网关。",
        "外网访问先经过本地链路上的网关。",
        ["P", "AP", "G", "AP", "P"],
        "ARP 询问 / 回答",
      ),
      moment(
        ["P", "AP", "G", "DNS"],
        "本地接入已就绪，网站的 IP 尚未查到。",
        "DNS 回答返回手机，网站 IP 已知。",
        "这一步找到目标地址，随后浏览器才能按地址建立连接。",
        ["P", "AP", "G", "DNS", "G", "AP", "P"],
        "DNS 查询 / 回答",
      ),
      moment(
        ["P", "AP", "G", "WEB"],
        "手机已取得网站 IP，并完成本例的连接准备。",
        "网页响应经网关和 AP 返回，浏览器画出页面。",
        "网站处理请求，无线接入只负责其中一段传输。",
        ["P", "AP", "G", "WEB", "G", "AP", "P"],
        "网页请求 / 响应",
      ),
      {
        ...moment(
          ["P", "AP", "G"],
          "另一次访问中，Wi-Fi 保持连接，但 WAN 上联断开。",
          "新请求到达本地网关后无法前往远端，访问等待超时。",
          "按无线、配置、上联、服务逐段定位问题。",
          ["P", "AP", "G"],
          "新的请求",
        ),
        disabledLinks: [
          ["G", "DNS"],
          ["G", "WEB"],
        ],
      },
    ],
  },
  "vlan/isolation": {
    mission:
      "让分在两个 VLAN 的电脑共用交换机和 Trunk，同时保持各自的广播范围。",
    nodes: vlanNodes,
    links: vlanLinks,
    phases: [
      { label: "本地按 VLAN 分组", start: 0 },
      { label: "同 VLAN 跨交换机", start: 2 },
      { label: "检查 Trunk 放行", start: 4 },
    ],
    moments: [
      {
        ...moment(
          ["A", "C", "S1", "B"],
          "先看 S1 的端口分组，B 暂时接在 S1。",
          "A、B 的端口属于 VLAN 10，C 的端口属于 VLAN 20。",
          "分组由端口配置决定，随后转发要遵守这个范围。",
        ),
        links: [
          wire("A", "S1"),
          wire("C", "S1"),
          { from: "S1", to: "B", label: "B 暂接 S1", bend: -100 },
        ],
      },
      {
        ...moment(
          ["A", "S1", "B"],
          "A 在 VLAN 10 中发广播。",
          "S1 将广播送给同组 B，VLAN 20 的 C 收不到。",
          "先理解本地广播边界，再观察跨交换机的同组通信。",
          ["A", "S1", "B"],
          "VLAN 10 广播",
        ),
        links: [
          wire("A", "S1"),
          wire("C", "S1"),
          { from: "S1", to: "B", label: "B 暂接 S1", bend: -100 },
        ],
      },
      {
        ...moment(
          ["B", "S2", "A", "S1"],
          "现在把 B 搬到 S2 的 VLAN 10，交换机间还未连通。",
          "A 的广播停在 S1，同 VLAN 号还不足以送达 B。",
          "端口属于同一 VLAN，还要有实际可用的二层路径。",
          ["A", "S1"],
          "广播",
        ),
        disabledLinks: [["S1", "S2"]],
      },
      moment(
        ["A", "S1", "S2", "B"],
        "两端 Trunk 配置完成，放行 VLAN 10。",
        "带 VID 10 的帧穿过 Trunk，再由普通接入口交给 B。",
        "标签帮助 S2 在共享线路上识别帧原来属于哪个 VLAN。",
        ["A", "S1", "S2", "B"],
        "VID 10",
      ),
      moment(
        ["C", "S1", "S2", "D"],
        "改由 VLAN 20 的 C 发广播。",
        "同一条 Trunk 送来 VID 20，S2 只交给同组 D。",
        "物理线路共享，VLAN 的转发范围仍然分开。",
        ["C", "S1", "S2", "D"],
        "VID 20",
      ),
      moment(
        ["C", "S1", "S2"],
        "允许列表中移除了 VLAN 20，物理线仍然连着。",
        "VLAN 20 的帧被 S1 的 Trunk 出口挡住。",
        "接线、VLAN 归属和允许列表要分别检查。",
        ["C", "S1"],
        "VLAN 20 广播",
      ),
    ],
  },
  "stp/tree": {
    mission:
      "在有备用连线的局域网中，既让 A 的数据到达 B，又避免广播反复绕圈。",
    nodes: treeNodes,
    links: treeLinks,
    phases: [
      { label: "认识环路后果", start: 0 },
      { label: "算出无环转发树", start: 2 },
      { label: "故障后恢复通信", start: 4 },
    ],
    moments: [
      {
        ...moment(
          ["A", "S2", "S1", "S3", "B"],
          "S2 与 S3 的底边尚未接入，只有上方路径可用。",
          "A 的消息经 S2、S1、S3 到达 B。",
          "先确定正常的端到端路径，再讨论备用路。",
          ["A", "S2", "S1", "S3", "B"],
          "A → B",
        ),
        disabledLinks: [["S2", "S3"]],
      },
      {
        ...moment(
          ["S2", "S1", "S3"],
          "加上底边形成环，并假设关闭 STP。",
          "广播副本沿两向转发，又返回已经经过的交换机。",
          "需要控制转发路径，否则多一条线会带来反复复制。",
        ),
        routes: [
          ["S2", "S1", "S3", "S2"],
          ["S2", "S3", "S1", "S2"],
        ],
        packet: "广播副本",
      },
      moment(
        ["S1", "S2", "S3"],
        "三台交换机开始交换生成树控制信息。",
        "本例选 S1 为根，S3 的底边端口阻塞普通数据。",
        "拓扑中仍有三条边，数据转发只使用无环的一部分。",
      ),
      moment(
        ["A", "S2", "S1", "S3", "B"],
        "生成树已稳定，底边端口暂不转发普通数据。",
        "A 的帧沿 S2—S1—S3 送到 B。",
        "备用线处于待用关系，正常通信沿当前转发树。",
        ["A", "S2", "S1", "S3", "B"],
        "普通数据帧",
      ),
      {
        ...moment(
          ["S1", "S2", "S3"],
          "S1—S3 链路断开，原来的转发树不再连通。",
          "交换机检测并重新收敛，S3 的底边端口获准转发。",
          "需要等待协议改变转发状态，随后才能使用备用路。",
        ),
        disabledLinks: [["S1", "S3"]],
      },
      {
        ...moment(
          ["A", "S2", "S3", "B"],
          "新的转发树已经稳定。",
          "A 的新数据沿 S2—S3 到达 B，通信恢复。",
          "备用连接的作用体现在故障后的端到端恢复。",
          ["A", "S2", "S3", "B"],
          "新数据",
        ),
        disabledLinks: [["S1", "S3"]],
      },
    ],
  },
  "etherchannel/bundle": {
    mission: "让多个发送者经同一个聚合通道访问服务器，观察总容量和故障接替。",
    nodes: [
      node("A", "电脑 A", "studentA", 70, 48),
      node("B", "电脑 B", "studentB", 70, 165),
      node("S1", "交换机 S1", "switch", 280, 110),
      node("M1", "成员 1", "twisted", 520, 42, "100 Mbit/s"),
      node("M2", "成员 2", "twisted", 520, 165, "100 Mbit/s"),
      node("S2", "交换机 S2", "switch", 750, 110),
      node("D", "服务器 D", "server", 935, 110),
    ],
    links: [
      wire("A", "S1"),
      wire("B", "S1"),
      wire("S1", "M1"),
      wire("M1", "S2"),
      wire("S1", "M2"),
      wire("M2", "S2"),
      wire("S2", "D"),
    ],
    phases: [
      { label: "建立逻辑通道", start: 0 },
      { label: "按流分配成员", start: 2 },
      { label: "条件改变后重选", start: 4 },
    ],
    moments: [
      moment(
        ["A", "S1", "M1", "S2", "D"],
        "两台交换机有两条普通并行线，本例 STP 只放行一条。",
        "A 的帧沿成员 1 所在路径送到 D。",
        "插入两根线还需要正确的逻辑配置，才能共同承载流量。",
        ["A", "S1", "M1", "S2", "D"],
        "A1",
      ),
      moment(
        ["S1", "M1", "M2", "S2"],
        "两端配置匹配的通道成员，正在完成协商。",
        "两根成员组成 Po1，STP 按一个逻辑接口看待它。",
        "聚合的对象是交换机之间这一段，端到端通信还包括两侧接入。",
      ),
      {
        ...moment(
          ["A", "B", "S1", "M1", "M2", "S2", "D"],
          "A、B 同时向 D 发送，本例按源 MAC 分配。",
          "A1 经成员 1，B1 经成员 2，最终都到 D。",
          "分担来自不同流选择不同成员。",
        ),
        routes: [
          ["A", "S1", "M1", "S2", "D"],
          ["B", "S1", "M2", "S2", "D"],
        ],
        packet: "两组数据",
      },
      moment(
        ["A", "S1", "M1", "S2", "D"],
        "A 继续使用同样的地址字段。",
        "A2、A3 跟着 A1 选择成员 1，D 按序收下。",
        "单个流的后续帧通常沿同一成员，不能直接使用两条容量之和。",
        ["A", "S1", "M1", "S2", "D"],
        "A 的连续帧",
      ),
      {
        ...moment(
          ["A", "B", "S1", "M1", "S2", "D"],
          "改为只按目的 MAC 选择，两个发送者的目的都为 D。",
          "本例 A、B 都选中成员 1，成员 2 暂时空闲。",
          "实际分担效果由哈希字段和流量组合共同决定。",
        ),
        routes: [
          ["A", "S1", "M1", "S2", "D"],
          ["B", "S1", "M1", "S2", "D"],
        ],
        packet: "共同目的 D",
      },
      {
        ...moment(
          ["A", "S1", "M2", "S2", "D"],
          "成员 1 发生故障，通道开始检测并重选。",
          "本例允许单成员运行，A4 经成员 2 送到 D，总容量下降。",
          "失去一条成员后，仍可用剩余成员完成端到端传输。",
          ["A", "S1", "M2", "S2", "D"],
          "A4",
        ),
        disabledLinks: [
          ["S1", "M1"],
          ["M1", "S2"],
        ],
      },
    ],
  },
};
