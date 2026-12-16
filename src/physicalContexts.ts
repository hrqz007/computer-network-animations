import type {
  ContextLink,
  ContextMoment,
  ContextNode,
  ContextPhase,
  LessonContext,
} from "./contextTypes";
import type { ArtId } from "./storyArtData";

const node = (
  id: string,
  label: string,
  art: ArtId,
  x: number,
  y = 110,
  detail?: string,
): ContextNode => ({ id, label, art, x, y, detail });
const link = (
  from: string,
  to: string,
  label?: string,
  dashed = false,
  bend = 0,
): ContextLink => ({ from, to, label, dashed, bend });
const phases = (...labels: string[]): ContextPhase[] =>
  labels.map((label, start) => ({ label, start }));
type Activity = Pick<
  ContextMoment,
  "route" | "routes" | "packet" | "disabledLinks" | "links"
>;
function moment(
  focus: string[],
  before: string,
  after: string,
  why: string,
  activity: Partial<Activity> = {},
): ContextMoment {
  return { focus, before, after, why, ...activity };
}

const patchCord = {
  nodes: [
    node("pc", "电脑网口", "laptop", 75),
    node("near", "近端水晶头", "plug", 280, 110, "八个触点分别接八根绝缘线芯"),
    node(
      "cores",
      "四对 / 八芯",
      "twisted",
      500,
      110,
      "整条网线中的线芯，两端各进入一只水晶头",
    ),
    node("far", "远端水晶头", "plug", 720),
    node("switch", "交换机端口", "switch", 930),
  ],
  links: [
    link("pc", "near", "插入网口"),
    link("near", "cores", "八芯连接"),
    link("cores", "far", "八芯连接"),
    link("far", "switch", "插入端口"),
  ],
};
const opticalPath = {
  nodes: [
    node("data", "待发数据", "laptop", 75),
    node(
      "tx",
      "发射设备",
      "server",
      280,
      110,
      "光发射模块把电信号转换成光信号",
    ),
    node(
      "core",
      "光纤中的纤芯",
      "fiber",
      500,
      110,
      "光在纤芯与包层构成的结构中传播",
    ),
    node(
      "rx",
      "接收设备",
      "server",
      720,
      110,
      "光接收模块把光信号转换成电信号",
    ),
    node("trace", "接收波形", "scope", 930, 110, "仪器小窗表示接收端观察结果"),
  ],
  links: [
    link("data", "tx", "电信号"),
    link("tx", "core", "发出光"),
    link("core", "rx", "光传播"),
    link("rx", "trace", "观察输出", true),
  ],
};
const cableTransit = {
  nodes: [
    node("sender", "发送端", "laptop", 90),
    node("port", "发送器出口", "serialCable", 320, 110, "逐位把数据送入链路"),
    node("line", "被测链路", "fiber", 580, 110, "本课比较不同长度、速率或时刻"),
    node("receiver", "接收端", "server", 900),
  ],
  links: [
    link("sender", "port", "交给发送器"),
    link("port", "line", "进入链路"),
    link("line", "receiver", "传播到对端"),
  ],
};
const encodingPath = {
  nodes: [
    node("bits", "发送比特", "laptop", 80),
    node(
      "encoder",
      "编码 / 调制",
      "scope",
      310,
      110,
      "按收发双方约定把数据映射成信号",
    ),
    node("channel", "传输链路", "serialCable", 550),
    node("decoder", "接收判读", "scope", 770, 110, "同步后按同一约定恢复数据"),
    node("output", "收到的比特", "server", 940),
  ],
  links: [
    link("bits", "encoder", "映射"),
    link("encoder", "channel", "发出信号"),
    link("channel", "decoder", "收到信号"),
    link("decoder", "output", "恢复数据"),
  ],
};
const wirelessRoom = {
  nodes: [
    node("lan", "有线网络", "switch", 75),
    node("ap", "教室接入点", "router", 335),
    node("pc", "接收笔记本", "laptop", 695),
    node("view", "接收观察", "scope", 940, 110, "功率或波形的观察窗口"),
  ],
  links: [
    link("lan", "ap", "有线接入"),
    link("ap", "pc", "空气中的无线链路"),
    link("pc", "view", "观察结果", true),
  ],
};
const multiplexPath = {
  nodes: [
    node("a", "发送者 A", "studentA", 65, 45),
    node("b", "发送者 B", "studentB", 65, 175),
    node("c", "发送者 C", "studentC", 245, 175),
    node("combine", "合入通道", "mux", 405, 90),
    node("shared", "同一条主干", "serialCable", 585, 90),
    node("separate", "接收端分离", "mux", 765, 90),
    node("users", "各自收到消息", "server", 945, 90),
  ],
  links: [
    link("a", "combine"),
    link("b", "combine"),
    link("c", "combine"),
    link("combine", "shared", "共用资源"),
    link("shared", "separate"),
    link("separate", "users", "分别恢复"),
  ],
};
const duplexPath = {
  nodes: [
    node("a", "端点 A", "studentA", 130),
    node("channel", "双端之间的通路", "serialCable", 500),
    node("b", "端点 B", "studentB", 870),
  ],
  links: [link("a", "channel"), link("channel", "b")],
};
const parallelPath = {
  nodes: [
    node("tx", "发送一组数据", "laptop", 95),
    node(
      "lanes",
      "一条或多条通路",
      "serialCable",
      380,
      110,
      "局部图对照串行、并行与到达时间",
    ),
    node("sample", "采样位置", "scope", 680, 110, "接收端选择时刻读取各通路"),
    node(
      "word",
      "接收寄存器",
      "server",
      925,
      110,
      "把读到的各位保存成一组数据",
    ),
  ],
  links: [
    link("tx", "lanes", "发送"),
    link("lanes", "sample", "传播"),
    link("sample", "word", "同时取样"),
  ],
};
const starlinkPath = {
  nodes: [
    node("local", "电脑与本地网络", "laptop", 75, 170),
    node("terminal", "屋外专用终端", "terminal", 270, 170),
    node("sa", "低轨卫星 A", "satellite", 420, 45),
    node("sb", "低轨卫星 B", "satellite", 650, 45),
    node("gateway", "地面网关", "gateway", 765, 170),
    node("internet", "地面互联网", "dataCenter", 935, 170),
  ],
  links: [
    link("local", "terminal", "本地接入"),
    link("terminal", "sa", "星地上行"),
    link("sa", "gateway", "可直接落地", false, 75),
    link("sa", "sb", "可选星间光路", true),
    link("sb", "gateway", "落地", false, 45),
    link("gateway", "internet", "地面网络"),
    link("terminal", "sb", "可接替服务", true, 130),
  ],
};

export const physicalContexts: Record<string, LessonContext> = {
  "twisted/wiring": {
    mission:
      "做一根能连接电脑与交换机的网线。两端水晶头中的八个触点，通过中间四对线芯一一对应。",
    ...patchCord,
    phases: phases("排好近端", "比较 A/B", "核对直通", "比较交叉"),
    moments: [
      moment(
        ["near", "cores"],
        "四对线芯已经准备好，近端八个触点还未确定线序。",
        "近端按 T568B 排列，1、2 脚是橙色线对，3、6 脚是绿色线对。",
        "先固定触点朝向和脚号，后续才能比较两端的实际对应关系。",
      ),
      moment(
        ["near", "far"],
        "已经认识 B 的位置，需要区分外形相同的 A 插头。",
        "橙、绿线对交换，蓝、棕位置相同，A/B 的区别有了可见依据。",
        "标准描述的是八根线在触点上的安排，使用时还要同时看另一端。",
      ),
      moment(
        ["near", "cores", "far"],
        "两端都按 B 制作，准备核对整条线。",
        "八条通路同号相连，1 对 1、2 对 2，构成直通接法。",
        "每个脉冲经过一根线芯，把近端触点与远端对应起来。",
        { route: ["near", "cores", "far"], packet: "逐针测试" },
      ),
      moment(
        ["near", "cores", "far"],
        "把近端改成 A，远端仍为 B，重新核对通路。",
        "经典百兆接法的 1、2 与 3、6 交叉。设备能否自动适配由其能力决定。",
        "换一个端头的排线顺序，会改变整条网线的引脚对应。",
        { route: ["near", "cores", "far"], packet: "核对交叉" },
      ),
    ],
  },
  "twisted/crimp": {
    mission:
      "把一段双绞线做成可使用的跳线，再通过逐针检测。上排展示制作顺序，下排展示成品用途。",
    nodes: [
      node("wire", "四对原料线", "twisted", 90, 45),
      node("tool", "剪齐与压接工具", "pliers", 335, 45),
      node("plug", "插线与压接", "plug", 580, 45),
      node("test", "逐针检测", "tester", 875, 45),
      node("pc", "电脑", "laptop", 90, 175),
      node("product", "制作后的跳线", "twisted", 505, 175),
      node("switch", "交换机", "switch", 900, 175),
    ],
    links: [
      link("wire", "tool", "制作顺序", true),
      link("tool", "plug", "制作顺序", true),
      link("plug", "test", "制作顺序", true),
      link("plug", "product", "形成成品", true, 65),
      link("pc", "product", "成品用途"),
      link("product", "switch", "成品用途"),
    ],
    phases: phases("露出线芯", "排列剪齐", "推入插头", "压紧固定", "检测成品"),
    moments: [
      moment(
        ["wire", "tool"],
        "有合适的线缆、普通非贯通插头和配套压线钳。",
        "只剥开所需长度的外护套，八根细线仍保留各自绝缘层。",
        "制作要露出可排列的线芯，同时保护导体与尽可能多的绞合。",
      ),
      moment(
        ["wire", "tool", "plug"],
        "细线已露出，但长度与顺序还需整理。",
        "按 B 标准排好并剪齐八个线头，准备一起送入导槽。",
        "八端齐平能帮助所有线芯都抵达插头前端。",
      ),
      moment(
        ["plug"],
        "已经排齐八根线，插头的各导槽还在等线芯。",
        "八根线抵达各自导槽前端，外护套进入尾部夹持区。",
        "前端到位保证触点能接触导体，护套到位才能承担拉力。",
      ),
      moment(
        ["tool", "plug", "product"],
        "线芯和护套位置正确，但接触与固定还未完成。",
        "金属触点被压下，尾夹抓住护套，一端完成后再制作另一端。",
        "电接触和机械固定共同决定这根跳线能否稳定使用。",
      ),
      moment(
        ["test", "product"],
        "两端都已压接，外观完成仍需检测。",
        "用主机和远端逐脚核对成品，继续检查线对与传输性能。",
        "成品通过相应检查后，才适合用于下面的电脑—交换机连接。",
      ),
    ],
  },
  "twisted/tester": {
    mission:
      "检查已经做好的整根网线。测试脉冲必须从主机经过近端插头、线芯和远端插头，到达远端仪表。",
    nodes: [
      node("main", "测线仪主机", "testerMain", 70),
      node("near", "近端插头", "plug", 270),
      node("cores", "线芯与线对", "twisted", 500),
      node("far", "远端插头", "plug", 730),
      node("remote", "测线仪远端", "testerRemote", 935),
    ],
    links: [
      link("main", "near", "测试输出"),
      link("near", "cores"),
      link("cores", "far"),
      link("far", "remote", "查看灯号"),
    ],
    phases: phases("确认好线", "找断线", "找错位", "检查线对"),
    moments: [
      moment(
        ["main", "near", "cores", "far", "remote"],
        "整根直通线接入两台仪表，准备建立正常参照。",
        "主机与远端的八个灯号一一对应，八根导线均可导通。",
        "灯号比较的是整条路径的实际端点。",
        {
          route: ["main", "near", "cores", "far", "remote"],
          packet: "测试脉冲",
        },
      ),
      moment(
        ["cores", "remote"],
        "改为一根 3 号通路断开的线，其余测试条件相同。",
        "主机发出 3 号信号，但远端 3 号灯不亮。",
        "通路中间的断点阻止该次测试信号到达。",
      ),
      moment(
        ["near", "far", "remote"],
        "换成远端 1、2 脚对调的线，通路仍可导通。",
        "主机 1 号对应远端 2 号，显示接线错位。",
        "只数亮灯个数不够，还要核对脉冲最终到达的脚号。",
        {
          route: ["main", "near", "cores", "far", "remote"],
          packet: "核对灯号",
        },
      ),
      moment(
        ["cores"],
        "再看一根针脚同号导通、但信号导线拆对的线。",
        "仪表可能显示导通，原本该绞在一起的导线却分属不同线对。",
        "正确线对关系还影响抗干扰与传输性能，需配合线对检查。",
        { route: ["near", "cores", "far"], packet: "仍可导通" },
      ),
    ],
  },
  "twisted/signal": {
    mission:
      "让电脑的电信号沿一对导线送到对端。现在放大网线里的一个线对，看接收端怎样抵消共同干扰。",
    ...patchCord,
    phases: phases("发送差分信号", "叠加共同干扰", "利用绞合", "检验不平衡"),
    moments: [
      moment(
        ["pc", "cores", "switch"],
        "发送端在一个线对上形成 +1 与 −1 的瞬时读数。",
        "接收端关心两根线的差，原始差值为 2。",
        "信息由两线之间的差体现，绝对读数变化还要结合两线关系判断。",
        { route: ["pc", "near", "cores", "far", "switch"], packet: "差分信号" },
      ),
      moment(
        ["cores", "switch"],
        "外部干扰同时影响这两根导线，均增加 3。",
        "读数变为 +4 与 +2，接收端相减仍得 2。",
        "共同增加的部分在相减时抵消，保留下希望接收的差值。",
      ),
      moment(
        ["cores"],
        "需要让两根线尽可能受到相近的外部影响。",
        "绞合使两线轮流靠近干扰源，配合差分接收减少共同干扰。",
        "当前放大的线对属于发送端到接收端的同一根网线。",
        { route: ["near", "cores", "far"], packet: "沿线对传送" },
      ),
      moment(
        ["cores", "switch"],
        "让上线增加 3、下线只增加 2，模拟不平衡影响。",
        "最终差值变成 3，接收端留下残余干扰。",
        "绞合、平衡结构与差分接收需要配合，干扰不相同的部分仍会影响判读。",
      ),
    ],
  },
  "coax/structure": {
    mission:
      "认识发送设备与接收设备之间整根同轴电缆。局部图逐层拆开中间电缆，并核对端部接头。",
    nodes: [
      node("tx", "发送设备", "laptop", 75),
      node("near", "近端接头", "coax", 280),
      node(
        "cable",
        "同轴电缆",
        "coax",
        500,
        110,
        "中心、绝缘介质与外导体共同构成传输结构",
      ),
      node("far", "远端接头", "coax", 720),
      node("rx", "接收设备", "server", 930),
    ],
    links: [
      link("tx", "near"),
      link("near", "cable", "整根电缆"),
      link("cable", "far"),
      link("far", "rx"),
    ],
    phases: phases("找到外导体", "查看绝缘", "找到中心", "接好端头"),
    moments: [
      moment(
        ["cable"],
        "从外面看到的是护套，传输结构在内部。",
        "护套移开后露出包围中心的金属外导体。",
        "外导体参与传输线，也帮助屏蔽外部干扰。",
      ),
      moment(
        ["cable"],
        "已经找到外导体，还要确认它和中心金属怎样分开。",
        "移开外导体，看到保持间隔的绝缘介质。",
        "绝缘介质和尺寸关系影响电缆的传输特性。",
      ),
      moment(
        ["cable"],
        "绝缘介质中间仍有一根金属导体。",
        "中心导体显露，内外两层金属共用一条轴线。",
        "同轴结构的含义来自整套同心传输结构。",
      ),
      moment(
        ["near", "cable", "far"],
        "已经认识电缆结构，接头必须延续这两条导电通路。",
        "中心接中心、外侧接外侧，并保持隔离和阻抗匹配。",
        "端部接法正确，整条设备之间的物理通路才连续。",
      ),
    ],
  },
  "coax/signal": {
    mission:
      "发送端不断把信号送进同轴线，末端接法决定是否产生回波。局部图追同一条线上的去程和回程。",
    nodes: [
      node("tx", "脉冲发送端", "laptop", 100),
      node("cable", "同轴传输线", "coax", 500),
      node(
        "end",
        "可更换的末端",
        "load",
        900,
        110,
        "依次比较匹配负载、开路和短路",
      ),
    ],
    links: [
      link("tx", "cable", "入射信号"),
      link("cable", "end", "沿同一根线"),
    ],
    phases: phases("匹配吸收", "开路反射", "短路反相", "回波叠加"),
    moments: [
      moment(
        ["tx", "cable", "end"],
        "先在末端接上匹配负载，从发送端发出正脉冲。",
        "理想匹配时脉冲被负载吸收，回程没有反射波。",
        "负载接法会改变发送端最终观察到的线路响应。",
        { route: ["tx", "cable", "end"], packet: "入射脉冲" },
      ),
      moment(
        ["end", "cable", "tx"],
        "把同一线路末端改为开路，再发相同正脉冲。",
        "电压脉冲同相反射，沿原线向发送端返回。",
        "传播方向反转与电压正负是两个需要分别观察的量。",
        { route: ["end", "cable", "tx"], packet: "正回波" },
      ),
      moment(
        ["end", "cable", "tx"],
        "这次把末端短接，仍从同一发送端发正脉冲。",
        "返回电压脉冲反相，出现在基线下方。",
        "理想短路端的入射和反射电压在端点相抵消。",
        { route: ["end", "cable", "tx"], packet: "负回波" },
      ),
      moment(
        ["tx", "cable"],
        "旧信号还在返回时，发送端又发出一个新脉冲。",
        "新旧脉冲在同一位置重叠，电压波形随之改变。",
        "回波会影响连续通信中的后续信号，因此需要控制端接与接口匹配。",
        {
          routes: [
            ["tx", "cable"],
            ["end", "cable"],
          ],
          packet: "两波相遇",
        },
      ),
    ],
  },
  "fiber/reflection": {
    mission:
      "把发射端的光送到另一端。现在放大光纤内部的一小段，判断光是否能被导引着继续前进。",
    ...opticalPath,
    phases: phases("到达边界", "连续反射", "改变角度", "继续送达"),
    moments: [
      moment(
        ["tx", "core"],
        "发射设备把光射入折射率较高的纤芯，光正在靠近包层边界。",
        "本例 84° 入射角超过临界角，具备全反射条件。",
        "角度相对于法线测量，材料折射率和入射方向共同影响边界行为。",
        { route: ["tx", "core"], packet: "入射光" },
      ),
      moment(
        ["core"],
        "光已经在第一处边界反射回纤芯。",
        "它又碰到另一侧边界并继续向前，形成导引过程。",
        "局部的连续反射帮助解释整段光纤为什么能把光送远。",
        { route: ["tx", "core", "rx"], packet: "导引光" },
      ),
      moment(
        ["core"],
        "保留相同两种材料，把入射角改为 75°。",
        "一部分光反射，另一部分折射进入包层。",
        "入射条件改变后，能够继续被导引的光也会改变。",
      ),
      moment(
        ["tx", "core", "rx"],
        "重新恢复合适的入射方向，准备跨过整段光纤。",
        "光沿纤芯持续前进，接收设备在另一端收到光信号。",
        "局部边界条件要在沿途成立，才能形成端到端的导光效果。",
        { route: ["tx", "core", "rx"], packet: "送至接收端" },
      ),
    ],
  },
  "fiber/structure": {
    mission:
      "把同一份光脉冲分别放进两种光纤，比较接收时间分布。上下支路是替换光纤后的对照实验。",
    nodes: [
      node("tx", "发射侧光设备", "server", 100, 110, "相同输入，匹配光模块"),
      node(
        "multi",
        "阶跃型多模",
        "fiber",
        425,
        45,
        "一根纤芯内允许多种空间模式",
      ),
      node(
        "single",
        "单模光纤",
        "fiber",
        425,
        175,
        "工作波长下导引一个空间模式",
      ),
      node("rx", "接收侧光设备", "server", 765, 110, "使用相应的匹配光模块"),
      node("trace", "比较接收脉冲", "scope", 935, 110),
    ],
    links: [
      link("tx", "multi", "多模试验"),
      link("multi", "rx"),
      link("tx", "single", "单模试验"),
      link("single", "rx"),
      link("rx", "trace", "比较结果", true),
    ],
    phases: phases("多模出发", "记录先后", "换成单模", "查看限制"),
    moments: [
      moment(
        ["tx", "multi"],
        "先选择多模支路，一份脉冲从同一个发射端进入。",
        "光分量在同一根纤芯内沿不同示意路径传播。",
        "路径画在一起是为了展示同一根多模光纤内部的传播差异。",
        { route: ["tx", "multi"], packet: "同一脉冲" },
      ),
      moment(
        ["multi", "rx", "trace"],
        "多模分量同时出发，当前仍在各自路径上。",
        "较短路径先到，较长路径后到，接收脉冲被拉宽。",
        "不同空间模式的群时延差使输入的一次脉冲在输出占据更宽时间。",
        { route: ["multi", "rx"], packet: "先后到达" },
      ),
      moment(
        ["tx", "single", "rx"],
        "把试验支路换为单模光纤，发射端仍送出一份脉冲。",
        "一个空间模式的光场向接收端传播，避免模式之间的到达时间差。",
        "这次变化是光纤导引的模式数，仍需完整的发射与接收设备。",
        { route: ["tx", "single", "rx"], packet: "基模传播" },
      ),
      moment(
        ["single", "rx", "trace"],
        "单模支路消除了模间展宽，还需查看真实传输中的其他影响。",
        "接收信号仍可能因损耗变弱，或因其他色散展宽。",
        "选择单模解决的是其中一项限制，完整链路仍受距离、收发设备和其他色散影响。",
      ),
    ],
  },
  "fiber/signal": {
    mission:
      "让接收端分清发送端的两次闪光。现在把整条光纤的传输效果放到接收时间轴上观察。",
    ...opticalPath,
    phases: phases("建立参照", "增加损耗", "增加色散", "尝试放大"),
    moments: [
      moment(
        ["tx", "core", "rx", "trace"],
        "发送端先后发出两次分开的光脉冲。",
        "接收端的时间图出现两个清楚分开的峰。",
        "接收设备要依据先后到达的光功率变化恢复数据。",
        { route: ["tx", "core", "rx"], packet: "两次闪光" },
      ),
      moment(
        ["core", "rx", "trace"],
        "保持脉冲时间位置与宽度，单独增加链路损耗。",
        "接收到的峰变矮，原始虚线提供比较参照。",
        "损耗让到达接收器的光功率下降。",
      ),
      moment(
        ["core", "rx", "trace"],
        "这次看不同分量在传播中产生的时间差。",
        "两次脉冲变宽、尾部接近，接收端更难分清相邻位。",
        "色散影响时间分布，前一位的尾部可能进入后一位的判读时间。",
      ),
      moment(
        ["rx", "trace"],
        "已经得到展宽的接收波形，尝试提高其光功率。",
        "脉冲峰变高，但原来的宽尾仍在。",
        "放大补偿功率不足，恢复时序还需要处理展宽本身。",
      ),
    ],
  },
  "fiber/sea-structure": {
    mission:
      "让两岸通过海缆通信。在同一根海缆上观察纤芯、保护层与供电导体各自的作用：光纤传数据，导体给沿线设备供电。",
    nodes: [
      node("shoreA", "本岸登陆站", "landing", 80, 170),
      node("fiber", "海底光纤", "fiber", 350, 170),
      node("amp", "沿线光放大设备", "server", 650, 170),
      node("shoreB", "对岸登陆站", "landing", 930, 170),
      node(
        "shell",
        "海缆结构放大",
        "seaCable",
        350,
        45,
        "纤芯以外还有保护管、阻水、抗拉与护层",
      ),
      node(
        "power",
        "金属供电导体",
        "serialCable",
        650,
        45,
        "典型有中继海缆的金属导体承担供电",
      ),
    ],
    links: [
      link("shoreA", "fiber", "光通信"),
      link("fiber", "amp", "光信号"),
      link("amp", "shoreB", "继续传光"),
      link("fiber", "shell", "截面放大", true),
      link("shoreA", "power", "供电"),
      link("power", "amp", "送电"),
    ],
    phases: phases("跟数据光", "装保护层", "接通供电", "加强近岸"),
    moments: [
      moment(
        ["shoreA", "fiber", "amp", "shoreB"],
        "两岸需要通信，先找到海缆里实际携带数据的部分。",
        "光从一岸沿内部光纤传送，经沿线设备继续送往另一岸。",
        "粗大外形中只有细小玻璃纤维承担光数据通道。",
        { route: ["shoreA", "fiber", "amp", "shoreB"], packet: "数据光" },
      ),
      moment(
        ["shell", "fiber"],
        "玻璃光纤需要承受安装与海底环境的影响。",
        "保护管、阻水、抗拉和绝缘护层包在光纤单元外面。",
        "这些结构保护主干通信通道免受进水和机械损伤。",
      ),
      moment(
        ["shoreA", "power", "amp"],
        "光通道已经明确，沿线光放大设备还需要能源。",
        "岸上电源通过金属导体为沿线设备送电。",
        "数据光与设备电能在同一根海缆的不同材料通路里传送。",
        { route: ["shoreA", "power", "amp"], packet: "电能" },
      ),
      moment(
        ["shell"],
        "近岸路段面临更高的船锚、渔具等机械风险。",
        "根据路段条件增加铠装，内部光纤继续承担通信。",
        "防护层配置要适应整条线路不同位置的风险。",
      ),
    ],
  },
  "fiber/sea-laying": {
    mission:
      "把计划中的两岸连接建成可验收的海缆。上排是施工与部署关系，下排是最终要接通的通信线路。",
    nodes: [
      node("reel", "准备并装缆", "cableReel", 85, 45),
      node("ship", "铺缆船", "ship", 365, 45),
      node("robot", "近岸埋缆设备", "burialRobot", 705, 45),
      node("shoreA", "本岸登陆站", "landing", 90, 175),
      node("cable", "海床上的主干", "seaCable", 500, 175),
      node("shoreB", "对岸登陆站", "landing", 920, 175),
    ],
    links: [
      link("reel", "ship", "施工顺序", true),
      link("ship", "robot", "按条件保护", true),
      link("ship", "cable", "铺设形成线路", true, 60),
      link("robot", "cable", "埋设保护", true),
      link("shoreA", "cable", "最终通信线路"),
      link("cable", "shoreB", "最终通信线路"),
    ],
    phases: phases("勘察装船", "登陆敷设", "按需埋设", "两岸验收"),
    moments: [
      moment(
        ["reel", "ship", "cable"],
        "两岸位置已知，需要确定可行海床路线并准备线缆。",
        "完成路线勘察与测试准备，按铺设次序将缆线装船。",
        "地形、风险和储缆次序决定后续施工能否连续进行。",
      ),
      moment(
        ["shoreA", "ship", "cable"],
        "船上已备好缆线，准备把计划路线变成实物连接。",
        "岸端接入登陆站，船沿路线前进，缆线在受控张力下逐渐落底。",
        "放缆速度与船速、张力配合，使电缆安全铺到目标位置。",
      ),
      moment(
        ["robot", "cable"],
        "主干已经放到海床，需要保护适合埋设的近岸风险路段。",
        "设备沿线开沟并埋缆，使该段受到海床覆盖保护。",
        "不同路段采用合适施工方式，保护整条线路的长期可靠性。",
      ),
      moment(
        ["shoreA", "cable", "shoreB"],
        "两岸接头、主干与必要保护施工完成，准备验收。",
        "从一岸送出的测试信号到达另一岸，记录接收结果并继续各项工程检查。",
        "施工完成还需用端到端测试验证真实线路状态。",
        { route: ["shoreA", "cable", "shoreB"], packet: "测试信号" },
      ),
    ],
  },
  "fiber/global-map": {
    mission:
      "让校园访问大西洋另一岸的服务。固定这条完整旅行，再用地图查看其中跨海的一段。",
    nodes: [
      node("campus", "校园接入网", "laptop", 70),
      node("landA", "本岸陆地网络", "networkRouter", 250),
      node("shoreA", "本岸登陆站", "landing", 420),
      node("ocean", "跨洋海缆", "seaCable", 590),
      node("shoreB", "对岸登陆站", "landing", 760),
      node("service", "陆网与数据中心", "dataCenter", 940),
    ],
    links: [
      link("campus", "landA", "本地接入"),
      link("landA", "shoreA", "陆地光纤"),
      link("shoreA", "ocean", "进入海缆"),
      link("ocean", "shoreB", "跨海"),
      link("shoreB", "service", "接回陆网"),
    ],
    phases: phases("从校园出发", "沿海缆过海", "上岸找服务", "回看全球"),
    moments: [
      moment(
        ["campus", "landA", "shoreA"],
        "网页请求产生在校园，目标服务在另一岸。",
        "请求经过本地接入和陆地网络，到达本岸登陆站。",
        "跨洋访问之前，消息要先沿接入网和陆地骨干到达海岸。",
        { route: ["campus", "landA", "shoreA"], packet: "网页请求" },
      ),
      moment(
        ["shoreA", "ocean", "shoreB"],
        "请求在登陆站接入跨洋通道，沿地图中的大西洋线路前进。",
        "教学光点从本岸沿通道抵达另一岸。",
        "海缆把海洋两端的登陆站连在一起，图中光点表示模拟流动。",
        { route: ["shoreA", "ocean", "shoreB"], packet: "跨洋数据" },
      ),
      moment(
        ["shoreB", "service"],
        "请求已经到达对岸登陆站，服务器仍位于陆地网络中。",
        "请求继续经过陆地网络送到目标数据中心。",
        "登陆站承担海缆与陆网之间的衔接，最终服务还需要岸上路程。",
        { route: ["shoreB", "service"], packet: "请求到达" },
      ),
      moment(
        ["landA", "shoreA", "ocean", "shoreB", "service"],
        "已完整走过一条校园到海外服务的路径。",
        "保持全球视野，把其他跨洋线路也理解为不同大陆间的骨干连接。",
        "海缆和陆地光纤共同支撑国际通信，具体业务会由网络实际选路。",
        {
          route: ["campus", "landA", "shoreA", "ocean", "shoreB", "service"],
          packet: "再次沿全程观察",
        },
      ),
    ],
  },
  "radio/propagation": {
    mission:
      "让有线网络中的数据经教室接入点送到笔记本。现在只调整空中这一段，观察接收端会怎样变化。",
    ...wirelessRoom,
    phases: phases("发射接收", "把距离拉远", "查看弱信号", "把距离缩短"),
    moments: [
      moment(
        ["ap", "pc"],
        "接入点与笔记本处在同一无线环境，先发一次信号。",
        "电磁波传播到笔记本天线，接收电路感受到场的变化。",
        "无线一跳负责把接入点的信号送到终端。",
        { route: ["ap", "pc"], packet: "无线信号" },
      ),
      moment(
        ["ap", "pc", "view"],
        "先保持无遮挡，只把笔记本移到更远处。",
        "接收强度下降，局部强度条随距离变化。",
        "传播损耗通常随距离增加而增大，影响的是到达接收天线的信号。",
      ),
      moment(
        ["pc", "view"],
        "到达笔记本的有用信号已经较弱，接收机仍面对背景噪声。",
        "混合波形里噪声相对更突出，恢复数据更困难。",
        "能感受到电磁波，还需要足够清楚的信号供接收机判读。",
      ),
      moment(
        ["ap", "pc", "view"],
        "保持其他条件，把笔记本移回接入点附近。",
        "空中传播仍从接入点向外进行，接收强度回升。",
        "缩短本地无线距离改善这一跳，后续访问仍依赖接入点连接的整个网络。",
        { route: ["ap", "pc"], packet: "再次接收" },
      ),
    ],
  },
  "radio/interference": {
    mission:
      "保持教室接入点与电脑这个通信目标，检查空中这一段为什么变差，再改变电脑位置尝试改善。",
    nodes: [
      node("ap", "有用信号接入点", "router", 90, 155),
      node(
        "wall",
        "可放墙的区域",
        "wall",
        450,
        155,
        "初始无遮挡，随后在这里加入墙体",
      ),
      node("pc", "笔记本接收端", "laptop", 800, 155),
      node("other", "同频设备", "router", 655, 45),
    ],
    links: [
      link("ap", "wall", "有用通路"),
      link("wall", "pc", "穿过传播区"),
      link("other", "pc", "可能造成干扰", true),
    ],
    phases: phases("清楚的参照", "加入遮挡", "加入同频干扰", "改变接收位置"),
    moments: [
      moment(
        ["ap", "pc"],
        "先把传播区视为无遮挡，并保持其他设备不发送。",
        "笔记本接收到接入点的绿色有用信号，作为比较参照。",
        "后续每次修改都要与这个相同通信目标比较。",
        { route: ["ap", "wall", "pc"], packet: "有用信号" },
      ),
      moment(
        ["wall", "pc"],
        "收发位置相同，在传播区加入墙体。",
        "穿过墙体后到达电脑的有用信号变弱。",
        "墙体改变的是同一个发送者到接收者之间的传播条件。",
      ),
      moment(
        ["ap", "wall", "other", "pc"],
        "保持墙体，再让旁边设备同时同频发送。",
        "接收端同时受到较弱有用信号与额外干扰的影响。",
        "接收机必须从叠加后的电磁信号中恢复需要的数据。",
        {
          routes: [
            ["ap", "wall", "pc"],
            ["other", "pc"],
          ],
          packet: "同时影响接收端",
        },
      ),
      moment(
        ["ap", "wall", "other", "pc"],
        "同频设备继续存在，只把电脑移到墙的接入点一侧。",
        "有用信号的实际路径避开墙体，同频干扰仍需继续考虑。",
        "改善位置主要减少遮挡，同频竞争与干扰还可结合信道规划处理。",
        {
          links: [
            { from: "ap", to: "pc", label: "当前位置避开墙体", bend: -150 },
            link("other", "pc", "同频影响仍在", true),
          ],
          route: ["ap", "pc"],
          packet: "新的有用通路",
        },
      ),
    ],
  },
  "radio/satellite": {
    mission:
      "认识一颗卫星怎样成为地面终端到互联网通路中的一站。现在放大卫星的供电、通信与在轨控制。",
    nodes: [
      node("terminal", "地面专用终端", "terminal", 75, 170),
      node("sat", "正在观察的卫星", "satellite", 365, 170),
      node("peer", "另一颗卫星", "satellite", 640, 45),
      node("gateway", "地面网关", "gateway", 690, 170),
      node("internet", "地面互联网", "dataCenter", 935, 170),
    ],
    links: [
      link("terminal", "sat", "星地无线电"),
      link("sat", "gateway", "可直接落地"),
      link("sat", "peer", "可选星间光路", true),
      link("peer", "gateway", undefined, true, 80),
      link("gateway", "internet", "地面网络"),
    ],
    phases: phases("先有电能", "对准地面", "星间接力", "维持在轨"),
    moments: [
      moment(
        ["sat"],
        "整条通信通路中的卫星需要能源才能工作。",
        "太阳翼将太阳能转换为电能，供应星上通信和控制设备。",
        "这是同一颗卫星的内部供电关系，支持后面两类通信链路。",
      ),
      moment(
        ["terminal", "sat"],
        "地面终端准备通过这颗卫星接入网络。",
        "相控阵波束调整指向，跟踪地面专用终端。",
        "对地通信负责端到端路径中的星地接入这一段。",
        { route: ["terminal", "sat"], packet: "星地通信" },
      ),
      moment(
        ["sat", "peer"],
        "网络按场景需要选择星间接力路径。",
        "数据经支持的激光链路送到另一颗卫星，再可寻找合适网关。",
        "星间光路提供额外选路方式，之后仍需连接到地面网络。",
        { route: ["sat", "peer"], packet: "星间接力" },
      ),
      moment(
        ["sat", "terminal", "gateway"],
        "卫星在轨运行时需要维持与调整轨道、姿态。",
        "推进和姿态控制使其保持合适的工作状态。",
        "通信天线与运动控制承担不同任务，共同支持这颗网络节点持续工作。",
      ),
    ],
  },
  "radio/starlink": {
    mission:
      "让偏远地点的电脑访问地面互联网。无论怎样切换和接力，都沿这张图找出请求的完整去向。",
    ...starlinkPath,
    phases: phases("本地接入并上行", "网关落地", "比较星间接力", "换服务卫星"),
    moments: [
      moment(
        ["local", "terminal", "sa"],
        "电脑产生请求，屋外专用终端承担卫星接入。",
        "请求先经过本地网络，再由终端送到卫星 A。",
        "电脑进入本地网络与终端进入卫星网络是前后衔接的两跳。",
        { route: ["local", "terminal", "sa"], packet: "网页请求" },
      ),
      moment(
        ["sa", "gateway", "internet"],
        "请求已经到达服务卫星 A，本次选择直接落地。",
        "卫星把数据交给网关，网关再送入地面互联网。",
        "地面网关把卫星段接到目标服务所在的地面网络。",
        { route: ["sa", "gateway", "internet"], packet: "请求继续" },
      ),
      moment(
        ["terminal", "sa", "sb", "gateway", "internet"],
        "换一个需要星间接力的场景，本地端点与目标服务相同。",
        "A 将数据送到 B，再由 B 通过合适网关进入互联网。",
        "改变的是中间选路，起点仍是专用终端，目标仍在地面网络。",
        {
          route: ["terminal", "sa", "sb", "gateway", "internet"],
          packet: "经另一颗卫星",
        },
      ),
      moment(
        ["terminal", "sa", "sb", "gateway"],
        "卫星移动使原服务条件发生变化，需要网络协调接替。",
        "终端转由卫星 B 提供接入，后续仍经过网关通向互联网。",
        "切换替换服务卫星这一跳，电脑使用的本地接入关系保持可辨认。",
        {
          route: ["terminal", "sb", "gateway", "internet"],
          packet: "接替后继续",
        },
      ),
    ],
  },
  "radio/aviation": {
    mission:
      "让乘客手机访问地面服务。先分清客舱 Wi-Fi、机顶终端、卫星和地面网关分别负责哪一段。",
    nodes: [
      node("phone", "乘客手机", "phone", 65, 170),
      node("ap", "客舱接入点", "router", 245, 170),
      node("terminal", "机身卫星终端", "airplane", 435, 170),
      node("sat", "服务卫星", "satellite", 590, 45),
      node("gateway", "地面网关", "gateway", 760, 170),
      node("service", "地面互联网服务", "dataCenter", 935, 170),
    ],
    links: [
      link("phone", "ap", "客舱 Wi-Fi"),
      link("ap", "terminal", "机内网络"),
      link("terminal", "sat", "上行"),
      link("sat", "gateway", "落地"),
      link("gateway", "service", "地面网络"),
    ],
    phases: phases(
      "手机进客舱网络",
      "机顶终端上行",
      "访问并返回",
      "诊断外部中断",
    ),
    moments: [
      moment(
        ["phone", "ap"],
        "具备设备与服务的飞机提供客舱网络，乘客按航司要求接入。",
        "手机先加入机舱 Wi-Fi，并把消息交给客舱接入点。",
        "手机直接接触的是机内局域网，远方互联网还在后续路径上。",
        { route: ["phone", "ap"], packet: "手机消息" },
      ),
      moment(
        ["ap", "terminal", "sat"],
        "客舱已经收到手机消息，准备将它送出飞机。",
        "机上网络交给专用终端，由机身外部天线发给服务卫星。",
        "飞机通过专用卫星设备完成空中外部接入。",
        { route: ["ap", "terminal", "sat"], packet: "请求上行" },
      ),
      moment(
        ["terminal", "sat", "gateway", "service"],
        "请求已经进入卫星网络，本例选择网关直接落地。",
        "地面服务收到请求，响应经网络返回飞机，再交给机内网络。",
        "端到端访问同时需要去程和返回路径，机顶终端只是其中一站。",
        {
          route: ["terminal", "sat", "gateway", "service"],
          packet: "请求与返回见局部",
        },
      ),
      moment(
        ["phone", "ap", "terminal", "sat"],
        "手机仍连着客舱 Wi-Fi，让飞机外部星地链路暂时中断。",
        "手机可以访问客舱接入网，地面服务请求停在外部断点前。",
        "局域网接入与公网可达涉及不同链路，需要逐段定位。",
        {
          route: ["phone", "ap", "terminal"],
          packet: "停在外链前",
          disabledLinks: [["terminal", "sat"]],
        },
      ),
    ],
  },
  "encoding/baseband": {
    mission:
      "发送端手里的 1011 要经过信号链路，最终在接收端恢复为 1011。现在分别检查编码和判读这两个环节。",
    ...encodingPath,
    phases: phases(
      "NRZ 编码发送",
      "按时钟读回",
      "更换编码规则",
      "按新规则读回",
    ),
    moments: [
      moment(
        ["bits", "encoder", "channel"],
        "发送端有四位 1011，双方先采用本例 NRZ 高低电平约定。",
        "四个等长时间格变成高、低、高、高的电平波形。",
        "编码为抽象的比特安排可经物理链路传送的信号状态。",
        { route: ["bits", "encoder", "channel"], packet: "形成 NRZ 信号" },
      ),
      moment(
        ["channel", "decoder", "output"],
        "四位 NRZ 信号已经传到接收侧，末尾两个 1 连接成一段高电平。",
        "接收机依据比特时钟逐格读出 1011。",
        "时钟划分每位的时间，接收端需要数时间格而非只数电平跳变。",
        { route: ["channel", "decoder", "output"], packet: "恢复 1011" },
      ),
      moment(
        ["bits", "encoder", "channel"],
        "同样的数据改用本例曼彻斯特约定重新发送。",
        "每位中点按 1 上跳、0 下跳形成另一种信号波形。",
        "源数据相同，信号形状由收发双方采用的编码约定决定。",
        { route: ["bits", "encoder", "channel"], packet: "形成中点跳变" },
      ),
      moment(
        ["channel", "decoder", "output"],
        "新波形传到接收机，接收机也采用对应的跳变规则。",
        "按每格中点的跳变方向读回同样的 1011。",
        "只有编码端和判读端使用同一约定，才能完成这条端到端的数据恢复。",
        { route: ["channel", "decoder", "output"], packet: "再次恢复 1011" },
      ),
    ],
  },
  "encoding/modulation": {
    mission:
      "让 1010 搭上载波通过链路。把三种调制方式看作发送设备和接收设备共同采用的三套约定。",
    ...encodingPath,
    phases: phases("改变幅度", "改变频率", "改变相位", "接收机恢复"),
    moments: [
      moment(
        ["bits", "encoder", "channel"],
        "发送端有 1010，先约定用振幅区分 1、0。",
        "载波在不同时间格中呈现高、低两种振幅。",
        "调制器把输入比特映射为可辨认的载波参数。",
        { route: ["bits", "encoder", "channel"], packet: "ASK 波形" },
      ),
      moment(
        ["bits", "encoder", "channel"],
        "保留同样数据和时间格，改用两种频率。",
        "每格的振荡疏密随 1、0 改变，构成 FSK。",
        "改变频率提供另一种信号状态区分办法，完整通信仍需接收机按对应规则恢复。",
        { route: ["bits", "encoder", "channel"], packet: "FSK 波形" },
      ),
      moment(
        ["bits", "encoder", "channel"],
        "再保持振幅、频率相同，用两种相位表示数据。",
        "相差半周的相位按 1010 的次序发送。",
        "BPSK 利用相位关系携带这一组二进制数据。",
        { route: ["bits", "encoder", "channel"], packet: "BPSK 波形" },
      ),
      moment(
        ["channel", "decoder", "output"],
        "接收机拿到 BPSK 信号，并已建立同步的参考相位。",
        "逐格判读信号与参考的关系，恢复 1010。",
        "载波参数的变化只有经过接收判读，才重新成为供应用使用的比特。",
        { route: ["channel", "decoder", "output"], packet: "恢复 1010" },
      ),
    ],
  },
  "encoding/rates": {
    mission:
      "同一份数据需要多少次信号变化才能送完？沿发送映射、链路和接收恢复，分别统计码元数与比特数。",
    ...encodingPath,
    phases: phases("每次带一位", "每次带两位", "对应四电平", "增加每秒次数"),
    moments: [
      moment(
        ["bits", "encoder", "output"],
        "每个码元只有 0、1 两种可选状态，每秒发送四次。",
        "一秒收到四个码元，共恢复四位数据。",
        "两种状态每次能区分一个二进制位，本例 4 Baud 对应 4 bit/s。",
      ),
      moment(
        ["encoder", "decoder", "output"],
        "将可选状态增至四种，仍然每秒四次。",
        "每次可表示两位，接收四次共读到八位。",
        "四种状态可对应 00、01、10、11，码元频率与每码元携带位数应分别统计。",
      ),
      moment(
        ["encoder", "channel", "decoder"],
        "双比特牌已经说明映射关系，现在把状态实现为四个电平。",
        "四个码元依次经链路送出，接收机按电平对应恢复比特组合。",
        "卡片比喻落到物理信号上，就是发送与辨认不同可用状态。",
        { route: ["encoder", "channel", "decoder"], packet: "四电平码元" },
      ),
      moment(
        ["encoder", "channel", "decoder", "output"],
        "四状态规则相同，再把一秒内的发送次数从四次增至八次。",
        "理想无开销示例变成 8 Baud、16 bit/s。",
        "每秒码元数乘每码元位数，才能得到这个例子的比特率。",
        {
          route: ["encoder", "channel", "decoder", "output"],
          packet: "八次 / 秒",
        },
      ),
    ],
  },
  "multiplex/fdm": {
    mission:
      "让 A、B、C 的消息共用一条主干，到对端还能分别取回。当前按频率分配共享资源。",
    ...multiplexPath,
    phases: phases("分配频带", "同时发送", "选出一路", "观察空闲频带"),
    moments: [
      moment(
        ["a", "b", "c", "combine", "shared"],
        "三个发送者都需要使用同一主干，先分配频率范围。",
        "A、B、C 各有一段频带，段间留出相应隔离。",
        "频带安排给接收端按频率分离提供依据。",
      ),
      moment(
        ["a", "b", "c", "shared"],
        "各发送者已经知道自己的频带，同时开始发送。",
        "三路信号一起进入并通过同一条链路。",
        "共享发生在同一介质里，频率上的区分使三路可以同时使用。",
        {
          routes: [
            ["a", "combine", "shared"],
            ["b", "combine", "shared"],
            ["c", "combine", "shared"],
          ],
          packet: "三路同时",
        },
      ),
      moment(
        ["shared", "separate", "users"],
        "共享主干里同时有三个频带，接收端准备收 B。",
        "滤波器选出 B 所在的频率范围，继续恢复其消息。",
        "接收分离环节把共享通道还原成用户各自的数据。",
        { route: ["shared", "separate", "users"], packet: "取回 B" },
      ),
      moment(
        ["b", "shared"],
        "保持固定频带分配，让 B 暂时没有数据可发。",
        "A、C 仍可发送，B 占据的频带暂时空闲。",
        "固定分配让通道容易区分，也可能出现资源暂时闲置。",
        {
          routes: [
            ["a", "combine", "shared"],
            ["c", "combine", "shared"],
          ],
          packet: "A、C 继续",
        },
      ),
    ],
  },
  "multiplex/tdm": {
    mission:
      "让三名发送者按时间轮流通过同一主干。发送者、共享链路和接收者始终可见，跟着时间表看当前时隙轮到谁。",
    ...multiplexPath,
    phases: phases("先放行 A", "接着 B/C", "空时隙", "按需求重排"),
    moments: [
      moment(
        ["a", "combine", "shared"],
        "A、B、C 先约定固定轮流的时刻表，当前轮到 A。",
        "A 的数据在自己的时间格里进入共享主干。",
        "时隙安排把同一条链路在不同时间交给不同发送者。",
        { route: ["a", "combine", "shared"], packet: "A 的时隙" },
      ),
      moment(
        ["b", "c", "combine", "shared"],
        "A 的时隙结束，沿既定表轮到后续发送者。",
        "B、C 依次发出，下一轮再从 A 开始。",
        "局部时间格从左向右表示先后，全局的物理主干始终同一条。",
      ),
      moment(
        ["b", "combine", "shared"],
        "仍使用固定表，这一轮 B 没有数据。",
        "B 的时间格保持空闲，走完后才轮到 C。",
        "固定同步分配预留了位置，其他用户不会自动提前占用。",
      ),
      moment(
        ["a", "c", "combine", "shared", "separate"],
        "改用按实际需求分配的方式，A、C 仍有数据待发。",
        "时隙重新分给有需求的发送者，接收端依据归属标记分离。",
        "统计安排利用空闲资源，同时增加调度与数据归属识别的工作。",
      ),
    ],
  },
  "multiplex/wdm": {
    mission:
      "三路光数据合用一根主干光纤，接收端按波长拆开。局部颜色标记波长，主干只有一根光纤。",
    nodes: [
      node("a", "光源 λ₁", "fiber", 65, 45),
      node("b", "光源 λ₂", "fiber", 65, 175),
      node("c", "光源 λ₃", "fiber", 245, 175),
      node("combine", "合波器", "mux", 405, 90),
      node("shared", "一根主干光纤", "fiber", 585, 90),
      node("separate", "分波器", "mux", 765, 90),
      node("rx", "各路接收设备", "server", 945, 90),
    ],
    links: [
      link("a", "combine"),
      link("b", "combine"),
      link("c", "combine"),
      link("combine", "shared", "多波长合入"),
      link("shared", "separate", "同纤传输"),
      link("separate", "rx", "分别接收"),
    ],
    phases: phases("三个入口", "共用光纤", "分开接收", "暂停一路"),
    moments: [
      moment(
        ["a", "b", "c", "combine"],
        "三路数据分别配用不同波长的光源，准备进入合波器。",
        "三个入口分别发出带有自身数据的光。",
        "不同波长为合入同一根光纤后重新区分创造条件。",
        {
          routes: [
            ["a", "combine"],
            ["b", "combine"],
            ["c", "combine"],
          ],
          packet: "三种波长",
        },
      ),
      moment(
        ["combine", "shared"],
        "三个入口都已准备好，合波器把光送入公共主干。",
        "不同波长同时在同一根光纤中前进。",
        "这里共享的是实际光纤，颜色只是不同波长的教学标签。",
        { route: ["combine", "shared"], packet: "同纤传输" },
      ),
      moment(
        ["shared", "separate", "rx"],
        "多波长信号已到达主干末端，准备还原分开的接收通道。",
        "分波器将各波长导向对应出口，各路接收设备处理自己的数据。",
        "端到端复用既需要发送侧合入，也需要接收侧区分。",
        { route: ["shared", "separate", "rx"], packet: "按波长取回" },
      ),
      moment(
        ["b", "shared", "separate", "rx"],
        "保持光纤与分波器，暂停中间的 λ₂ 光源。",
        "中间出口停止收到该路，另外两路仍可沿同一主干送达。",
        "在理想通道分离示意中，一个光源的暂停不会占用其他波长通道。",
        {
          routes: [
            ["a", "combine", "shared", "separate", "rx"],
            ["c", "combine", "shared", "separate", "rx"],
          ],
          packet: "两路继续",
        },
      ),
    ],
  },
  "multiplex/cdm": {
    mission:
      "A、B 同时占用同一信道，接收端分别读回两人的数据。把每一步算术放回发送、混合、分离的完整过程。",
    nodes: [
      node("a", "A 用自己的码", "studentA", 100, 45),
      node("b", "B 用自己的码", "studentB", 100, 175),
      node(
        "sum",
        "同拍信号相加",
        "scope",
        390,
        110,
        "表示信号在线性信道中的叠加",
      ),
      node("channel", "共用信道", "serialCable", 590),
      node("decode", "按指定码分离", "scope", 790),
      node("output", "各自的数据", "server", 945),
    ],
    links: [
      link("a", "sum", "同时发送"),
      link("b", "sum", "同时发送"),
      link("sum", "channel"),
      link("channel", "decode"),
      link("decode", "output", "恢复用户数据"),
    ],
    phases: phases("各自编码", "同时混合", "读回 A", "读回 B"),
    moments: [
      moment(
        ["a", "b"],
        "先选两拍正交码，A 的码为 [+1,+1]，B 为 [+1,−1]。",
        "A 发 +1 使用原码，B 发 −1 把自己的两拍翻转。",
        "每人的数据先与自己的码结合，再进入共同信道。",
      ),
      moment(
        ["a", "b", "sum", "channel"],
        "两人已经形成各自的发送信号，在相同两拍同时发送。",
        "同拍相加后，接收侧看到公共的 [0,+2]。",
        "信道中接收到的是叠加值，尚未分出是谁发送的消息。",
        {
          routes: [
            ["a", "sum", "channel"],
            ["b", "sum", "channel"],
          ],
          packet: "同拍叠加",
        },
      ),
      moment(
        ["channel", "decode", "output"],
        "接收端拥有这份公共 [0,+2]，先选择 A 的码。",
        "逐拍相乘、求和后除以码长 2，恢复 A 的 +1。",
        "在同步、正交、等功率的本例条件下，指定码可提取对应用户的贡献。",
      ),
      moment(
        ["channel", "decode", "output"],
        "收到的混合信号相同，这次换 B 的码进行分离。",
        "计算得到 [0,−2]，平均恢复 B 的 −1。",
        "从同一信道里分别恢复两人的数据，才完成这次共享传输。",
      ),
    ],
  },
  "delay/transmission": {
    mission:
      "把八位完整送进链路，并分清发送完成与对端收齐。现在先放大发送器的出口，再追链路上的队尾。",
    ...cableTransit,
    phases: phases("送第一位", "整串发完", "改变速率", "继续看队尾"),
    moments: [
      moment(
        ["sender", "port"],
        "八位已经交给发送端，发送口按 2 kbit/s 放行。",
        "第一位完整进入链路，用时 0.5 ms，后面七位仍等候发送。",
        "发送时延从首位开始发送算到最后一位后沿进入链路。",
        { route: ["sender", "port", "line"], packet: "第一位" },
      ),
      moment(
        ["sender", "port", "line"],
        "第一位已经出门，其余数据继续按同样节拍发送。",
        "第八位后沿在 4 ms 完整进入链路，发送端完成这一份数据。",
        "八位都必须经过同一个出口，所需时间等于总位数除以发送速率。",
        { route: ["sender", "port", "line"], packet: "到第八位" },
      ),
      moment(
        ["sender", "port"],
        "重新发送相同八位，只把发送速率改为 4 kbit/s。",
        "每位占 0.25 ms，整串在 2 ms 发完。",
        "更高发送速率缩短了通过出口的时间，数据量仍为八位。",
        { route: ["sender", "port", "line"], packet: "更快放行" },
      ),
      moment(
        ["port", "line", "receiver"],
        "回到 4 ms 发完的例子，并设链路单程传播为 3 ms。",
        "发送端已经停发，最后一位后沿仍需走到接收端，7 ms 才收齐。",
        "发送器完成交付与信号走完道路是两个接续的过程。",
        { route: ["port", "line", "receiver"], packet: "最后一位后沿" },
      ),
    ],
  },
  "delay/propagation": {
    mission:
      "从信号刚进入链路到到达接收端，始终只追最前面的变化。全局路径相同，局部对照不同长度或发送节拍。",
    ...cableTransit,
    phases: phases("走完 600 km", "距离翻倍", "提高发送速率", "同时比较长度"),
    moments: [
      moment(
        ["port", "line", "receiver"],
        "第一个信号前沿刚进入 600 km 链路，传播速度设为每毫秒 200 km。",
        "前沿在 3 ms 抵达接收端。",
        "传播时延由路长与介质中的传播速度决定。",
        { route: ["port", "line", "receiver"], packet: "首个前沿" },
      ),
      moment(
        ["line", "receiver"],
        "使用同样介质，把试验长度改为 1200 km。",
        "同一前沿走完整段需要 6 ms。",
        "相同速度走两倍距离，传播时间也变为两倍。",
        { route: ["port", "line", "receiver"], packet: "更长道路" },
      ),
      moment(
        ["port", "line", "receiver"],
        "恢复 600 km，提高发送器每秒送入的比特数。",
        "后续信号更密，第一前沿仍需 3 ms 才到。",
        "发送节拍改变后续比特间距，介质中的前沿传播速度仍由原条件决定。",
        { route: ["port", "line", "receiver"], packet: "仍追首个前沿" },
      ),
      moment(
        ["line", "receiver"],
        "再把同一传播条件放到 300 km 与 600 km 两次试验中对照。",
        "短路程在 1.5 ms 到达，长路程在 3 ms 到达。",
        "局部的两行是两种长度的对照设置，共同验证距离对传播时间的影响。",
      ),
    ],
  },
  "delay/arrival": {
    mission:
      "给一份数据从开始发送到整份收齐计时。将发送口、链路和接收端固定在同一张全局图上，对齐三个关键时刻。",
    ...cableTransit,
    phases: phases("6 ms 首达", "12 ms 发完", "18 ms 收齐", "放大一位时间"),
    moments: [
      moment(
        ["sender", "port", "line", "receiver"],
        "0 ms 开始发送，单程传播为 6 ms，发送端持续送出后续位。",
        "6 ms 时第一前沿抵达接收端，此时整份数据仍未发完。",
        "最前面的信号可以在后面的数据仍发送时先到达。",
        { route: ["port", "line", "receiver"], packet: "第一前沿" },
      ),
      moment(
        ["sender", "port", "receiver"],
        "接收端已经开始收到数据，发送端继续发送余下部分。",
        "12 ms 时队尾后沿完整出门，发送完成，但最后一位还在路上。",
        "发送进度与接收进度必须分别看所在位置。",
        { route: ["sender", "port", "line"], packet: "队尾离开发送器" },
      ),
      moment(
        ["line", "receiver"],
        "12 ms 发完，最后一位后沿还要再传播 6 ms。",
        "18 ms 时队尾到达，整份数据接收完成。",
        "单链路本例的收齐时间由发送时间与末位的传播时间接续得到。",
        { route: ["line", "receiver"], packet: "队尾到达" },
      ),
      moment(
        ["receiver"],
        "首个前沿在 6 ms 到达，继续放大接收器上的第一位时间。",
        "按本例 1 Mbit/s，一位占 1 μs，第一位要到 6.001 ms 才接收完整。",
        "前沿刚到与这一位后沿也到，是同一接收位置上的不同时间点。",
      ),
    ],
  },
  "communication/directions": {
    mission:
      "让 A、B 通过同一通信关系交流。分别改变谁能发、何时能发，保持两端角色始终可见。",
    ...duplexPath,
    phases: phases("单向发送", "轮流双向", "同时双向", "允许暂时静默"),
    moments: [
      moment(
        ["a", "channel", "b"],
        "先看只提供 A 到 B 方向的通信关系。",
        "A 发出的数据沿通路交给 B，完成一次单向发送。",
        "单工描述的是这条通信关系提供的方向能力。",
        { route: ["a", "channel", "b"], packet: "A 的消息" },
      ),
      moment(
        ["a", "channel", "b"],
        "改为两端都能说，但同一时刻只能一端发送。",
        "A 先发给 B，随后 B 再回给 A。",
        "半双工的两种方向需要在时间上轮流使用。",
      ),
      moment(
        ["a", "channel", "b"],
        "改为具备双向同时收发能力的连接，两端都有数据。",
        "A 与 B 的数据同时向对方前进。",
        "全双工允许两方向在同一时刻工作。",
        {
          routes: [
            ["a", "channel", "b"],
            ["b", "channel", "a"],
          ],
          packet: "同时双向",
        },
      ),
      moment(
        ["a", "channel", "b"],
        "连接仍具备全双工能力，让 B 暂时没有数据。",
        "A 继续发送，B 的方向暂时没有流量。",
        "某一时刻的实际流量与连接允许的通信方向需要分别理解。",
        { route: ["a", "channel", "b"], packet: "A 继续发送" },
      ),
    ],
  },
  "communication/serial": {
    mission:
      "把一组数据从发送端交到接收寄存器。现在分别改变通路数、每路速率与到达配合，比较整组传输效果。",
    ...parallelPath,
    phases: phases("单路串行", "四路并行", "提高单路速率", "检查并行配合"),
    moments: [
      moment(
        ["tx", "lanes", "sample", "word"],
        "八位 10110010 已准备好，先选择一条逻辑通路。",
        "每拍送一位，八拍后整组接收完整。",
        "串行用同一通路在不同时间依次传送各位。",
        { route: ["tx", "lanes", "sample", "word"], packet: "依次八位" },
      ),
      moment(
        ["tx", "lanes", "sample", "word"],
        "保持每路速率，改用四条通路同时工作。",
        "每拍四路各送一位，两拍送完同样八位。",
        "并行增加同一时刻参与工作的通路数量。",
        { route: ["tx", "lanes", "sample", "word"], packet: "每拍四位" },
      ),
      moment(
        ["tx", "lanes", "sample", "word"],
        "重新选一条串行通路，将其速率提高到原来四倍。",
        "每个原节拍能串着送四位，两个原节拍也能送完八位。",
        "总用时由通路数量与每路速率共同决定，比较时需要同一把时间尺。",
        { route: ["tx", "lanes", "sample", "word"], packet: "高速单路" },
      ),
      moment(
        ["lanes", "sample", "word"],
        "完成速率对照后，另取 0000→1111 的四位组检查并行到达配合。",
        "第四路较晚到，接收端可能暂时看到 1110 的混合值。",
        "并行各位同时发送还需合适的接收时刻，才能组装出同一组数据。",
      ),
    ],
  },
  "communication/skew": {
    mission:
      "让接收寄存器正确收下并行的 1111。全局里标出通路、采样位置与寄存器，局部追最后一路何时到达。",
    ...parallelPath,
    phases: phases("各路传播", "过早采样", "到齐再读", "找到稳定窗口"),
    moments: [
      moment(
        ["tx", "lanes", "sample"],
        "四路同时从旧值 0000 变为 1111，传播时间存在差别。",
        "前三路的新值先到采样位置，第四路仍保留旧的 0。",
        "发送同时发生并不保证每个变化同时到达接收电路。",
        { route: ["tx", "lanes", "sample"], packet: "四位新值" },
      ),
      moment(
        ["sample", "word"],
        "在本例 0.50T，前三路为 1，第四路仍为 0。",
        "四路在同一时刻装入寄存器，结果为 1110。",
        "寄存器保存的是采样瞬间各路真实状态，可能混合前后两组。",
      ),
      moment(
        ["lanes", "sample", "word"],
        "继续等第四路抵达，在 0.90T 再读取。",
        "四路已稳定为 1111，寄存器能保存完整的新一组。",
        "采样要落在各路都完成本次变化后的稳定时间内。",
      ),
      moment(
        ["sample", "word"],
        "最后一路到达后存在本组稳定窗口，下一组随后还会开始变化。",
        "把采样点移得太晚，就越过本组窗口并接近下一次过渡。",
        "稳定窗口由最晚到达与下一组最早变化共同约束，还需建立、保持和抖动余量。",
      ),
    ],
  },
};
