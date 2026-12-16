import {useState} from 'react';
import ClassroomQuiz from './ClassroomQuiz';
import {journeyBoundary} from './journeyLesson';
import type {JourneyPart} from './journeyModel';
export default function JourneyNotes({part}:{part:JourneyPart}){
 const [tab,setTab]=useState(0);
 return <section className="journey-notes"><div className="switch-mode" role="group" aria-label="跨网旅行学习资料">{['原理与课程对应','Packet Tracer 操作','课堂提问 · 8 题'].map((name,i)=><button key={name} aria-pressed={tab===i} className={tab===i?'active':''} onClick={()=>setTab(i)}>{name}</button>)}</div>
 {tab===0?<><h2>把课堂里分开的知识，放回同一次通信</h2><p>对应《1-3.网络体系结构》的封装和发送接收过程，并衔接《2-1.以太网》《2-4.网络层协议》《2-5.传输层协议》《5-1.三层交换基础》。本套三个入口可以独立讲解，也可以按“出发 → 途中 → 到达”串起来。</p><div className="route-table-scroll"><table><thead><tr><th>这一层</th><th>本例添加 / 处理的信息</th><th>解决的问题</th></tr></thead><tbody>
 <tr><td>应用层</td><td>HELLO CAMPUS，固定长度 12 B</td><td>内容怎样解释，何时算完整消息</td></tr><tr><td>运输层</td><td>TCP 首部 20 B，端口、Seq、校验和等</td><td>连接与按序字节流，交给正确通信端点</td></tr><tr><td>网络层</td><td>IPv4 首部 20 B，源/目的 IP、TTL、Protocol 等</td><td>跨子网寻址与转发</td></tr><tr><td>数据链路层</td><td>以太网首部 14 B + FCS 4 B</td><td>当前链路的帧交付和检错</td></tr><tr><td>物理层</td><td>表示比特的电信号</td><td>把比特送过当前介质；不是再套一个“物理层首部”</td></tr>
 </tbody></table></div><h3>三个容易混淆的地方</h3><ul><li>到远端服务器的第一帧，目的 MAC 写网关接口；不会因为中间有交换机，就写交换机 MAC。</li><li>路由器取出 IP 数据报，更新 TTL 与首部校验和，再装进下一段的帧。普通转发不会把内容逐层解到应用，再重新写一封消息。</li><li>TCP 的接收缓冲区、应用读取和屏幕展示是不同阶段；PSH 也不提供应用消息边界。</li></ul><details><summary>展开教学边界与协议依据</summary><p>{journeyBoundary}</p><p><a href="https://www.rfc-editor.org/rfc/rfc1812.html#section-5.3.1" target="_blank" rel="noreferrer">RFC 1812：路由转发与 TTL</a> · <a href="https://www.rfc-editor.org/rfc/rfc9293.html" target="_blank" rel="noreferrer">RFC 9293：TCP 字节流、首部与校验</a> · <a href="https://www.rfc-editor.org/rfc/rfc894.html" target="_blank" rel="noreferrer">RFC 894：IPv4 经以太网封装</a></p></details></>:tab===1?<>
 <h2>在 Packet Tracer 中追踪一份 HTTP 数据</h2><p>尚未在机房具体版本实测。使用 PT 能直接操作的 HTTP 服务代替动画中的课堂 TCP 5000 程序；两者的分层原理一致，实际端口、长度、MAC、TTL 和校验值以 PT 显示为准。不要期待 HTTP 报文也是 70 字节。</p>
 <ol><li><strong>接好六台设备。</strong>PC0 — S1（2960）— R1（2911）— R2（2911）— S2（2960）— Server0。PC 接 S1 Fa0/1，S1 Fa0/2 接 R1 G0/0；R1 G0/1 接 R2 G0/0；R2 G0/1 接 S2 Fa0/1，S2 Fa0/2 接服务器。可用自动选线，保留交换机默认 VLAN。不同型号接口名可能不同。</li><li><strong>给两端设置静态地址。</strong>PC：192.168.10.10，掩码 255.255.255.0，网关 192.168.10.1；Server：192.168.20.80，同样 /24，网关 192.168.20.1。此实验直接输入 IP，不依赖 DNS。</li><li><strong>配置接口及双向路由。</strong>在两台路由器 CLI 分别执行下面的配置。先用 show ip interface brief 核对接口名；所有使用接口应启用。</li></ol>
 <div className="journey-command-grid">{[1,2].map(router=><div key={router}><h3>R{router}</h3><pre>{router===1?`enable
configure terminal
hostname R1
interface gigabitEthernet0/0
 ip address 192.168.10.1 255.255.255.0
 no shutdown
exit
interface gigabitEthernet0/1
 ip address 10.0.12.1 255.255.255.252
 no shutdown
exit
ip route 192.168.20.0 255.255.255.0 10.0.12.2
end
show ip interface brief
show ip route
show arp`:`enable
configure terminal
hostname R2
interface gigabitEthernet0/0
 ip address 10.0.12.2 255.255.255.252
 no shutdown
exit
interface gigabitEthernet0/1
 ip address 192.168.20.1 255.255.255.0
 no shutdown
exit
ip route 192.168.10.0 255.255.255.0 10.0.12.1
end
show ip interface brief
show ip route
show arp`}</pre></div>)}</div>
 <ol start={4}><li><strong>先验证往返。</strong>PC Command Prompt 执行 ping 192.168.20.80。首轮可能在等待 ARP；连通后，分别在交换机查看 show mac address-table，在路由器查看 show arp / show ip route。ARP 表不是 MAC 转发表。</li><li><strong>打开应用。</strong>Server → Services → HTTP → On。PC → Desktop → Web Browser，输入 http://192.168.20.80。先在 Realtime 成功访问一次，让路由、ARP 和交换表就绪。</li><li><strong>开始分步观察。</strong>切到 Simulation，保留 TCP、HTTP，按需要保留 ARP。重新访问页面，用 Capture/Forward 逐事件前进；若出现握手，先走完，再选实际携带 HTTP 请求的数据 PDU。缓存过期产生 ARP 是正常现象。</li><li><strong>出发封装。</strong>点 PC 的发出事件，在 OSI Model / Outbound PDU Details 对照 HTTP 内容、TCP 端口、源/目的 IP 和以太网 MAC。本例选用的是五层讲解；PT 可能按 OSI 七层展示。</li><li><strong>途中转发。</strong>跟踪同一方向的请求，分别记录 S1、R1、R2、S2 的入站和出站字段。比较二层交换前后的 MAC、路由前后的 MAC 与 TTL；不要把服务器的响应误当成原请求继续前进。</li><li><strong>到达解封装。</strong>在 Server 查看 Inbound PDU Details 与 OSI Model 的处理过程，指出 Type、IP Protocol、TCP 端口各自的用途。HTTP 响应是新的反向通信，不是同一帧倒放。</li><li><strong>填观察表，再回动画验证。</strong>列出“设备 / 源 MAC / 目的 MAC / 源 IP / 目的 IP / TTL”。PT 若不显示 FCS 或 TCP 读取缓冲，不编造观察结果；使用动画的字段账本、两次读取与故障实验补充。</li></ol><p>若某个 show 命令或界面名称不可用，以机房型号与版本帮助为准。主动画使用明确配置的教学 MAC，实际 PT 网卡地址由设备生成；不要求为配合动画强行修改设备 MAC。</p>
 </>:<ClassroomQuiz lessonKey={'journey/'+part}/>}</section>;
}
