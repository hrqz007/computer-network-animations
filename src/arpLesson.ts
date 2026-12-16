import type {LessonStory} from './lessonStories';
import type {Question} from './quizBank';
import {ARP_DEFAULT,arpExchange} from './arpModel';
const basic=arpExchange(ARP_DEFAULT);
export const arpStory:LessonStory={
 title:'知道 IP，怎样找到 MAC？',lead:'陪小安找小白：先翻通讯录，再广播问一声。',
 scenes:basic.steps.map(step=>({title:step.title+'。',body:step.body,cue:({prepare:'目的 IP 已知，目的 MAC 还空着',lookup:'通讯录在电脑 A 里',request:'橙色 ARP 问询：A → 交换机 → 本地其他设备',hear:'听到不等于回答，只有 IP 匹配者应答',reply:'蓝色响应：B → 交换机 → A',learn:'IP → MAC，对应关系现在才写入',data:'绿色数据帧：外层 MAC 与里面 IP 各司其职',repeat:'命中有效缓存，跳过橙色广播',timeout:'无 MAC，不冒充发送成功'})[step.phase]})),
 question:{title:'访问另一网络的服务器时，A 应该在本地 ARP 查询谁？',choices:['本地默认网关接口的 IP','远端服务器的 IP'],correct:0,why:'先用路由确定下一跳；异网目的在本例经网关转发，ARP 解析的是本地网关接口的 MAC。目的 IP 仍保留远端服务器地址。'},
 terms:[['ARP 表','主机上缓存的本链路 IP → MAC 映射，动态记录需要保持有效。'],['广播查询','ARP Request 通过目的 MAC FF:FF:FF:FF:FF:FF 询问本广播域。'],['单播响应','本例目标设备用 ARP Reply 将自己的映射发回请求者。'],['下一跳','当前链路上先交给谁；同网是目的主机，异网通常是网关。']],
 boundary:'沿用课件 2-4“网络层协议”的 .1 与 .3 示例，拓展为同一 VLAN 的交换式以太网 /24。ARP 承接 IPv4 与链路层地址，本课放在网络层学习路径中；ARP 报文本身直接装入以太网帧，不装进 IP 数据报。这里只演示普通解析，无代理 ARP、地址冲突、ARP 欺骗或真实定时器；后续 IP 数据只追踪到本地下一跳。'
};
export const arpQuestions:Question[]=[
 {q:'A 已知道同网 B 的 IP，却不知道它的 MAC，先做什么？',answers:['先查 A 的 ARP 表，未命中再广播询问','向全互联网广播 IP 数据','修改 B 的 IP 地址'],correct:0,why:'ARP 负责建立本链路 IP 与 MAC 的对应关系。有效缓存可直接使用，没有可用记录时才进行解析。'},
 {q:'在本节普通 ARP 解析中，谁收到广播，谁应该响应？',answers:['所有收到者都回复自己的 MAC','同一 VLAN 其他设备收到，目标 IP 的拥有者回答','只有目标收到，交换机回答'],correct:1,why:'交换机在同一 VLAN 向其他转发端口泛洪广播。接收者比较 ARP 目标 IP，本例仅目标主机回应，交换机不代替主机解析。'},
 {q:'ARP 查询的以太网目的 MAC 是哪一个？',answers:['192.168.1.3','00:00:00:00:00:00','FF:FF:FF:FF:FF:FF'],correct:2,why:'全 F 是广播目的 MAC。查询报文中尚未知晓的目标硬件地址可填全 0，不等于帧的目的 MAC。IP 与 MAC 也不是同一字段。'},
 {q:'A 访问 192.168.2.8，/24 下经 192.168.1.254 网关，发往网关的数据帧填写什么？',answers:['目的 MAC 是网关，目的 IP 是 192.168.2.8','目的 MAC 是远端服务器，目的 IP 是网关','两项都换成网关的地址'],correct:0,why:'ARP 找到本地下一跳的 MAC。封装给网关时，普通无 NAT 场景的最终目的 IP 保持为远端服务器，不能换成网关 IP。'},
 {q:'A 里有有效缓存，却把 B 关机，再发数据会怎样？',answers:['缓存会让 B 恢复在线','可先按缓存尝试发帧，但不能因此声称 B 已收到','必定重新 ARP 并收到回复'],correct:1,why:'缓存命中表示有可用映射，不代表当前可达。设备状态、链路与上层应答还需另外判断；实际实现可能通过后续验证发现失效。'}
];
