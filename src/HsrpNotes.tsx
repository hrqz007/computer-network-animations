import {hsrpBoundary} from './hsrpLesson';
const config=(n:number)=>`enable
configure terminal
hostname R${n}
interface gigabitEthernet 0/0
 ip address 192.168.1.${n} 255.255.255.0
 standby version 1
 standby 1 ip 192.168.1.254
 standby 1 priority ${n===1?120:100}
 no shutdown
exit
interface gigabitEthernet 0/1
 ip address 10.0.${n}3.1 255.255.255.252
 no shutdown
exit
ip route 203.0.113.0 255.255.255.0 10.0.${n}3.2
end
show standby brief
show standby
show ip route`;
export default function HsrpNotes(){return <>
 <nav className="hsrp-notes" aria-label="相关知识"><a href="#/network/ipv4/gateway">回看默认网关</a> · <a href="#/network/arp/resolution">回看 ARP</a> · <a href="#/network/routing/static">回看静态路由与回程</a></nav>
 <section className="hsrp-notes"><h2>Packet Tracer：断电以后，电脑仍找 .254</h2><p>对应课件《5-5.网络冗余和信息保护》中的 HSRP 冗余备份。沿用“优先级 120 / 100、虚拟网关 192.168.1.254”的逻辑，先用路由器做清楚一个组；SVI 也可在支持 HSRP 的三层交换机上承载网关，本实验不把二层交换机画成三层路由器。</p><p>新建 3 台 2911 路由器 R1/R2/R3、1 台 2960 交换机 SW1、PC-PT 和 Server-PT。所有 SW1 接口保持同一默认 VLAN，等待链路就绪。下列接口名须按实际设备调整；若设备不支持相关命令，用 CLI 的 ? 核对，不能把命令拒绝当成实验成功。</p>
 <div className="route-table-scroll"><table><caption>独立实验拓扑：两条完整出口路径</caption><thead><tr><th>设备 / 接口</th><th>连接对端</th><th>IPv4 配置</th></tr></thead><tbody>
 <tr><td>PC FastEthernet0</td><td>SW1 Fa0/1</td><td>192.168.1.10 /24，网关 .254</td></tr><tr><td>R1 G0/0</td><td>SW1 Fa0/23</td><td>192.168.1.1 /24</td></tr><tr><td>R2 G0/0</td><td>SW1 Fa0/24</td><td>192.168.1.2 /24</td></tr><tr><td>R1 G0/1 ↔ R3 G0/0</td><td>第一条上联</td><td>10.0.13.1 /30 ↔ 10.0.13.2 /30</td></tr><tr><td>R2 G0/1 ↔ R3 G0/1</td><td>第二条上联</td><td>10.0.23.1 /30 ↔ 10.0.23.2 /30</td></tr><tr><td>R3 G0/2 ↔ Server FastEthernet0</td><td>资料站网络</td><td>203.0.113.1 /24 ↔ 203.0.113.10 /24，服务器网关 .1</td></tr></tbody></table></div>
 <details open><summary>1. 配置 R1，再配置 R2</summary><p>先配置并等待 R1 成为 Active，再加入 R2，建立本动画的起始状态。初始先不写 preempt，便于观察故障接替与恢复行为。v1 是本例显式选择；部分旧设备不接受 standby version 1 时需核对实际默认版本。</p><div className="hsrp-config-grid"><div><h3>R1：优先级 120</h3><pre>{config(1)}</pre></div><div><h3>R2：优先级 100</h3><pre>{config(2)}</pre></div></div></details>
 <details><summary>2. 配置 R3 和回程路由</summary><pre>{`enable
configure terminal
hostname R3
interface gigabitEthernet 0/0
 ip address 10.0.13.2 255.255.255.252
 no shutdown
exit
interface gigabitEthernet 0/1
 ip address 10.0.23.2 255.255.255.252
 no shutdown
exit
interface gigabitEthernet 0/2
 ip address 203.0.113.1 255.255.255.0
 no shutdown
exit
ip route 192.168.1.0 255.255.255.0 10.0.13.1
ip route 192.168.1.0 255.255.255.0 10.0.23.1 10
end
show ip route`}</pre><p>R3 首选经 R1 回程，第二条为较高管理距离的浮动静态路由。断电实验中 R1→R3 是直接物理链路，链路 down 后其直连网络和首选静态下一跳失效，才有条件用经 R2 的回程。若只 shutdown R1 的 LAN 接口而保留上联，这组回程未必自动改道；本实验明确使用整机断电或上联直连断开，不能随意替换故障而沿用成功结论。回程可能经过非 Active 的路由器，因为该路由器仍能执行自己的普通路由转发。</p></details>
 <ol start={3}><li><strong>先验证基线。</strong>PC 中填写静态地址、掩码、虚拟网关；重复 ping 192.168.1.254 和 ping 203.0.113.10。在 R1/R2 执行 show standby brief / show standby；确认 R1 Active、R2 Standby、组 1、VIP .254，以及实际 Hello/Hold 值。PC 用 arp -a，SW1 用 show mac address-table，分别观察两张表。</li><li><strong>给 R1 断电。</strong>在 Physical 页关闭 R1 电源；保留 PC 配置。重复 ping，记录中断、角色变化与恢复，不承诺第一次 ping 就成功。查看 R2 的状态、SW1 的虚拟 MAC 端口和 R3 的回程。电脑网关始终是 .254。</li><li><strong>开机后不抢占。</strong>配置可能随设备开关机行为丢失；断电前如需保留请在 R1/R2/R3 执行 copy running-config startup-config。R1 恢复后核对配置，等待其回到备用角色，R2 保持 Active。</li><li><strong>允许恢复设备抢占。</strong>在 R1 的 G0/0 输入 standby 1 preempt；再观察 R1 是否在条件就绪后成为 Active。然后做完整断电、恢复对照。真实设备可支持抢占延时，课堂不把无延时配置当作生产建议。</li><li><strong>做错误门牌对照。</strong>仅把 PC 的网关改为 .1，再关 R1。即使 R2 已接管 .254，PC 仍找 .1，因此不能据此认为 HSRP 无效。恢复网关 .254 后再试。</li></ol>
 <details><summary>扩展：R1 上联断开，但 Hello 还在</summary><p>先恢复两条链路，确认 R1 为 Active、R2 为 Standby，PC 网关为 .254。仅对 R1 的 G0/1 执行 shutdown；本例未跟踪时 R1 仍 Active，数据在上联处失败。恢复 no shutdown，再选择设备支持的跟踪语法配置。</p><pre>{`! R1：课件中的接口跟踪写法（依设备支持）
configure terminal
interface gigabitEthernet 0/0
 standby 1 track gigabitEthernet 0/1 30
end
! R2：允许在优先级较高时主动接管
configure terminal
interface gigabitEthernet 0/0
 standby 1 preempt
end`}</pre><p>若设备采用对象跟踪，以下是另一种语法，二者择一，不能重复叠加。Packet Tracer 部分镜像不支持对象跟踪，需以机房版本为准。</p><pre>{`! R1：对象跟踪写法
configure terminal
track 10 interface gigabitEthernet 0/1 line-protocol
exit
interface gigabitEthernet 0/0
 standby 1 track 10 decrement 30
end
show track
show standby`}</pre><p>再次 shutdown R1 G0/1，观察 120→90、R2 的 100 更高且允许抢占、Active 角色与数据路径变化。将降幅改成 10，再对比 120→110：仅仅写了 track，并不意味着足够接管。跟踪物理接口不会检测所有更远处的服务故障。</p></details>
 <p>这些是配置指导与预期观察，尚未在您机房的具体 Packet Tracer 版本、设备与 Simulation 事件支持中逐项实测。重点核对 CLI 状态、真实表项和往返连通性；动画不是设备日志。</p></section>
 <section className="hsrp-notes"><h2>课堂收束：稳定的是身份，交接的是责任</h2><ol><li>PC 使用 .254；真实 .1 和 .2 属于不同路由器。</li><li>本例接替虚拟 IP 与虚拟 MAC；交换机更新虚拟 MAC 所在端口。</li><li>Active 故障可由 Standby 接替；恢复后要抢回，另看 preempt。</li><li>HSRP 不自动补齐路由、回程、会话同步，也不保护所有链路。</li></ol><p>{hsrpBoundary}</p></section>
 <details className="hsrp-notes"><summary>课程依据与协议核对</summary><p>依据课程《5-5.网络冗余和信息保护》展开，增加两张地址表的区别、检测时间线、真实地址反例和上联故障对照。</p><p>核对来源：<a href="https://www.rfc-editor.org/rfc/rfc2281.html" target="_blank" rel="noreferrer">RFC 2281：HSRP 角色与虚拟身份（Informational）</a>；<a href="https://www.cisco.com/c/en/us/support/docs/ip/hot-standby-router-protocol-hsrp/13780-6.html" target="_blank" rel="noreferrer">Cisco：preempt 与 track</a>；<a href="https://www.cisco.com/c/en/us/support/docs/ip/hot-standby-router-protocol-hsrp/10583-62.html" target="_blank" rel="noreferrer">Cisco：HSRP 故障排查与虚拟 MAC</a>。</p></details>
 </>;}
