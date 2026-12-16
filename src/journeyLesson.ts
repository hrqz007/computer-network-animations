import type {LessonStory} from './lessonStories';
import type {Question} from './quizBank';
import {journeyRun} from './journeyModel';
import type {JourneyPart} from './journeyModel';
export const JOURNEY_PARTS:JourneyPart[]=['send','forward','receive'];
export const journeyNames:Record<JourneyPart,string>={send:'出发：逐层封装',forward:'途中：逐跳转发',receive:'到达：逐层解封装'};
export const journeyBoundary='对应课程《1-3.网络体系结构》的封装与发送/接收过程、《2-1.以太网》《2-4.网络层协议》《2-5.传输层协议》和《5-1.三层交换基础》的转发与重新封装。模型采用五层教学结构，不把应用层补充为 OSI 七层。客户端与服务器在不同 /24 子网，中间为 10.0.12.0/30；两台二层交换机和两台路由器均以实际角色标注。三段均为未标记的以太网、全双工、MTU 1500；交换机采用存储转发且 MAC 表已就绪，ARP 与路由已就绪。TCP 已建立，网络无 NAT、隧道、分片、重传或拥塞；只跟踪一个合法按序 TCP 数据段，不展开反向确认。载荷为 ASCII 字符串 HELLO CAMPUS（12 字节），课堂应用使用人为约定的固定 12 字节消息格式和 TCP 5000；PSH 不是消息边界，真实应用可采用长度字段或分隔符等规则。本例 TCP/IPv4 首部各 20 字节，不含选项；以太网帧 70 字节包含 FCS，不含前导码、SFD 和帧间隙。FCS、IP 首部校验和、TCP 校验和按示例字节计算，数值为十六进制整数表示，不是线上字节排列图；MAC 用本地管理地址，均为教学配置。每幕完成才提交接收与处理状态；可以直接跳幕查看该步的独立起点。TTL 故障实验止于丢弃，ICMP 返回仅文字解释。接收实验重新从正常双路由转发后的 TTL=62 开始，错误场景使用明确构造的单比特翻转；FCS 通过但 TCP 失败场景特意重算 FCS，不代表通常物理误码绕过 FCS。多次应用读取不等于网络中多发了几个段。信封、包裹、工位和光点为比喻，线码、时序、速度不按实测比例绘制。Packet Tracer 配套用 HTTP 作为可操作的应用，载荷长度、端口及实际 MAC 与主动画不同；尚未在机房具体版本实测。';
const q=(q:string,answers:string[],correct:number,why:string):Question=>({q,answers,correct,why});
export const journeyQuestionSets:Record<JourneyPart,Question[]>={
 send:[
  q('本例消息发往远端服务器，IP 目的地址写谁？',['默认网关','最终服务器','第一台交换机'],1,'默认网关是下一跳，IP 目的地址仍然是最终服务器。'),
  q('第一帧经过 S1，目的 MAC 应写谁？',['R1 的客户端侧接口','S1 自己','远端服务器'],0,'客户端向网关送交远端 IP 数据报，S1 只负责二层转发。'),
  q('TCP 端口与 IP 地址分别帮助识别什么？',['都识别网线颜色','端口找主机，IP 找程序','端口参与识别通信端点，IP 标识主机接口等网络地址'],2,'本故事中 IP 用于跨网到达主机，端口和其他连接信息用于交付到通信端点。'),
  q('12 B 内容加无选项 TCP 首部后有多大？',['12 B','32 B','52 B'],1,'TCP 首部 20 B，加上内容 12 B，共 32 B。'),
  q('本例 70 B 以太网帧包含什么？',['14 B 首部、52 B 载荷、4 B FCS','70 B 应用文字','还包含帧间隙'],0,'本例不需要填充；70 B 不含前导码、SFD 和帧间隙。'),
  q('EtherType=0x0800 与 IP Protocol=6 分别表示什么？',['UDP 与 TCP','应用端口与 TTL','IPv4 与 TCP'],2,'两者属于不同层的分用标识，端口又是另一种字段。'),
  q('Seq=1001 的段携带 12 字节，下一期待序号是多少？',['1012','1013','1002'],1,'数据占 1001—1012，下一期待为 1013；本段无 SYN/FIN。'),
  q('物理层在网线上发送的是什么？',['表示比特的信号','真实的小信封','IP 地址本身变成一根线'],0,'信封是封装的视觉比喻；真正经介质传播的是信号。')
 ],
 forward:[
  q('本例 S1 查什么来选择转发端口？',['TCP 端口','目的 MAC 与 MAC 地址表','网页标题'],1,'普通二层交换按目的 MAC 转发，不进行本例的 IP 路由选择。'),
  q('经过 S1 时，源 MAC 是否换成 S1？',['不会，本例同一未标记 VLAN 内保持端点 MAC','会，所有设备都要换','会，TTL 也减 1'],0,'信号重新发送不等于把源 MAC 换成交换机。'),
  q('R1 收到目的 MAC 写自己的帧，里面 IP 就一定也写自己吗？',['一定','只有 TCP 时一定','不一定，IP 可以写远端服务器'],2,'链路接收者和 IP 最终目的地不同，路由器由此承担转发。'),
  q('R1 从另一接口转发前，如何处理旧以太网包装？',['把旧帧完整塞入新帧作为本例常规路由','去掉旧包装，为下一段重新封装','只修改应用文字'],1,'普通 IP 路由不是把旧以太网帧层层嵌套。'),
  q('R1 发向 R2 的帧，源 MAC 是谁？',['R1 出口接口','最初客户端','R1 客户端侧入口接口'],0,'本例不同路由接口有不同 MAC，使用实际发送接口的 MAC。'),
  q('无 NAT、无分片的本例中，哪个会随路由转发改变？',['应用内容','TCP 端口','TTL 和 IPv4 首部校验和'],2,'源/目的 IP 不变不代表整个 IP 首部都不变。'),
  q('初始 TTL=64，经两台交换机、两台路由器到达主机时是多少？',['60','62','64'],1,'仅本例两次路由转发各减 1，二层交换不减 TTL。'),
  q('TTL 在 R2 转发前减到 0，会怎样？',['丢弃，不产生通往服务器的下一帧','改成 255 后继续','自动切换 TCP 端口'],0,'通常会生成 ICMP 超时回复，但原数据报不再继续前进。')
 ],
 receive:[
  q('服务器收到的最后一帧，源 MAC 是谁？',['最初客户端','S2','R2 的服务器侧接口'],2,'MAC 是本段链路的地址；客户端地址仍可在源 IP 中看到。'),
  q('本例 FCS 检查失败，是否继续把内容上交 IP？',['不继续，丢弃错误帧','继续，只改一下文字','直接交应用修理'],0,'以太网 FCS 做差错检测，不能保证或自动完成内容修复。'),
  q('以太网 Type=0x0800 后，该交给哪一层协议？',['TCP 5000','IPv4','HTTP'],1,'之后 IPv4 再依据 Protocol=6 交给 TCP。'),
  q('服务器本地接收这个 IP 数据报，还要为转发再减一次 TTL 吗？',['要，每一台设备都减','要，TCP 规定的','不要，本例是本地交付而非路由转发'],2,'TTL 的转发递减与目的端系统的本地接收要分开。'),
  q('TCP 缓冲区已有 12 字节，是否说明老师已经读到了？',['不说明，应用还需读取、解释并展示','说明，TCP ACK 就是阅读证明','说明，FCS 就是已读回执'],0,'不同层的接收成功不能等同于用户已读。'),
  q('一次发送 12 字节，应用是否保证一次 read 读到 12 字节？',['保证','不保证，TCP 提供字节流','保证，因为 PSH 是消息分隔符'],1,'本例演示 5+7 两次读取；应用需要自己的消息划分规则。'),
  q('本例应用怎样知道完整消息有多少字节？',['TCP 自动给每条消息画边界','IP 用 TTL 计数','应用约定每条恰好 12 字节'],2,'固定长度只是一种应用层格式，实际还可使用长度字段或分隔符。'),
  q('FCS 合格是否足以省略 TCP 校验？',['不够，二者作用范围不同','足够，所有层校验都相同','足够，FCS 会验证程序身份'],0,'人工构造场景展示：帧内承载的 TCP 段仍可能有错误，FCS 也不是认证机制。')
 ]};
const titles:Record<JourneyPart,string>={send:'出发封装：小林的消息怎样穿上五层装备？',forward:'途中转发：交换机与路由器怎样接力？',receive:'到达解封装：消息怎样走进正确的程序？'};
export const journeyStories:Record<string,LessonStory>=Object.fromEntries(JOURNEY_PARTS.map(part=>{
 const run=journeyRun(part),last=journeyQuestionSets[part][part==='send'?0:part==='forward'?5:5];
 return ['journey/'+part,{title:titles[part],lead:run.steps.length+' 幕独立故事剧场 · '+journeyNames[part]+' · 同一条消息，一步只看一个动作。',scenes:run.steps.map(({title,body,cue})=>({title,body,cue})),question:{title:last.q,choices:last.answers,correct:last.correct,why:last.why},terms:[['封装与解封装','将上层数据作为本层载荷，添加本层信息；接收时解析、检查并逐层交付，不是简单把所有头一次撕掉。'],['数据、段、数据报、帧','本例为应用内容 → TCP 段 → IPv4 数据报 → 以太网帧 → 信号；名称表明当前观察层次。'],['端口 / IP / MAC','端口参与识别通信端点；IP 用于跨网络寻址；MAC 用于当前以太网链路上的交付。'],['交换机 / 路由器','本例二层交换机按 MAC 表转发；路由器处理 IP 数据报，再为出口链路重新封装。'],['TTL 与校验','路由转发减少 TTL 并更新 IPv4 首部校验和；FCS 属于当前帧，TCP 校验端到端的段及伪首部信息。'],['应用消息边界','TCP 提供字节流；固定长度、长度字段或分隔符等应用规则用于识别完整消息。']],boundary:journeyBoundary} satisfies LessonStory];
}));
export const journeyQuizBank=Object.fromEntries(JOURNEY_PARTS.map(part=>['journey/'+part,journeyQuestionSets[part]]));
