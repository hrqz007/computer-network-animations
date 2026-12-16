import {useState} from 'react';
import ClassroomQuiz from './ClassroomQuiz';
import {dhcpStory} from './dhcpLesson';
const commands=`enable
configure terminal
interface gigabitEthernet0/0
 ip address 192.168.10.1 255.255.255.0
 no shutdown
exit
ip dhcp excluded-address 192.168.10.1 192.168.10.99
ip dhcp excluded-address 192.168.10.150 192.168.10.254
ip dhcp pool CLASSROOM
 network 192.168.10.0 255.255.255.0
 default-router 192.168.10.1
 dns-server 192.168.10.53
exit
end
show ip dhcp pool
show ip dhcp binding`;
export default function DhcpNotes(){const [tab,setTab]=useState(0);return <section className="dhcp-notes"><div className="switch-mode" role="group" aria-label="DHCP 学习资料">{['原理与课程对应','Packet Tracer 操作','课堂提问 · 14 题'].map((v,i)=><button key={v} className={tab===i?'active':''} aria-pressed={tab===i} onClick={()=>setTab(i)}>{v}</button>)}</div>{tab===0?<><h2>同样叫 REQUEST，三个阶段的意思并不一样</h2><div className="route-table-scroll"><table><thead><tr><th>阶段</th><th>目的地</th><th>客户端已有地址</th><th>请求含义</th></tr></thead><tbody><tr><td>首次选择</td><td>广播</td><td>没有；ciaddr=0</td><td>选 A 的 .100；带请求地址与服务器标识选项</td></tr><tr><td>T1 续租</td><td>原服务器，单播</td><td>有；ciaddr=.100</td><td>延长租约；不带上述两个选择选项</td></tr><tr><td>T2 再绑定</td><td>广播</td><td>仍有有效租约；ciaddr=.100</td><td>扩大求助范围；不带上述两个选择选项</td></tr></tbody></table></div><p>课件《3-4.DHCP服务》已有 DORA、地址池、自动获取和半租期续租。本节增加了客户端与服务端获知时刻的区别，以及 T2 和最终到期。默认网关、DNS 地址与服务器自身地址分开显示，帮助衔接前面的 IPv4、ARP、DNS 演示。</p><p>两台独立 DHCP 服务器要规划分配范围，避免未经协调的重叠池。部分系统在失败时可能选择 169.254/16 链路本地地址，这不是 DHCP 服务器提供的地址，也不保证能访问外网。</p><details><summary>教学边界与协议依据</summary><p>{dhcpStory.boundary}</p><p><a href="https://www.rfc-editor.org/rfc/rfc2131.html" target="_blank" rel="noreferrer">RFC 2131：DHCPv4 交互与租约状态</a> · <a href="https://www.rfc-editor.org/rfc/rfc2132.html" target="_blank" rel="noreferrer">RFC 2132：配置与租期选项</a></p></details></>:tab===1?<><h2>在 Packet Tracer 中，让电脑自动领到配置</h2><p>按《3-4.DHCP服务》实验组织，再衔接附录《配置DHCP》。以下使用隔离的教学拓扑；具体机房版本尚未实测。先完成 Server-PT 方案，再选做路由器方案；不要无意中让两个未协调的地址池同时发号。</p><ol><li><strong>连接设备。</strong>PC、二层交换机、DHCP Server-PT、DNS/Web Server-PT，以及作为网关的路由器。都接入同一 VLAN。DHCP 服务器地址 .2，DNS/Web .53，路由器 LAN 接口 .1，统一使用 192.168.10.0/24。其他接口和跨网访问本实验不展开。</li><li><strong>先配固定设备。</strong>服务器在 Desktop → IP Configuration 填静态 IP 和掩码 255.255.255.0；网关填 .1。路由器 LAN 接口配置 192.168.10.1/24 并启用。PC 暂时不要填手动地址。</li><li><strong>开启 DHCP 地址池。</strong>在 DHCP 服务器 Services → DHCP 设 On。Default Gateway 填 192.168.10.1，DNS Server 填 192.168.10.53，Start IP Address 填 192.168.10.100，Subnet Mask 填 255.255.255.0，Maximum Number of Users 设 20，保存或添加。检查是否有其他默认池，确保本子网只有预期范围参与分配。</li><li><strong>准备名字服务和网页。</strong>在 .53 服务器开启 DNS 与 HTTP，添加 www.example.com 的 A 记录指向 192.168.10.53。该域名在本实验中使用自建记录。</li><li><strong>从第一份报文开始观察。</strong>先切到 Simulation，过滤 DHCP（必要时保留 ARP）。再在 PC 的 Desktop → IP Configuration 点 DHCP。用 Capture/Forward 观察 Discover、Offer、Request、ACK 的顺序，展开 PDU Details 检查源/目的地址和选项。若已有租约，可用新 PC 重现首次申请。</li><li><strong>查看配置，再验证用途。</strong>PC 用 <code>ipconfig /all</code>（以版本支持为准）查看地址、掩码、网关和 DNS。依次 <code>ping 192.168.10.1</code>、<code>ping 192.168.10.53</code>，再在 Web Browser 打开 <code>http://www.example.com</code>。分清“领到配置”“IP 可达”和“网站可访问”三个结果。</li><li><strong>对照失联。</strong>先记录成功配置，关闭 DHCP 服务，再用另一台没有租约的 PC 申请。比较它和已有有效租约的 PC；不能仅凭老 PC 还能通信就认定 DHCP 仍在工作。观察后恢复服务。</li></ol><details><summary>选做：用路由器提供 DHCP（附录命令）</summary><p>先关闭 Server-PT 的 DHCP 服务，再在具备相应命令的路由器上使用下列配置。接口名按选用设备修改。本例池限制为 .100—.149；.1、.2、.53 等固定地址已排除。路由器兼任网关与 DHCP 服务是配置赋予的角色，不表示 DHCP 是网络层协议。</p><pre>{commands}</pre><p><code>show ip dhcp binding</code> 看绑定，<code>show ip dhcp pool</code> 看池状态。若设备支持 <code>lease</code> 子命令，可在池配置中另设租期；本页不假定各版本支持相同最短租期。</p></details><p><strong>租约与命令边界：</strong>真实 Windows 可用 <code>ipconfig /all</code> 查看租约时间，<code>ipconfig /renew</code> 发起续租；<code>ipconfig /release</code> 会主动释放配置，属于可选对照，不等同等待租期到期。Packet Tracer 的这些命令、租期字段和 T1/T2 定时仿真可能不完整；租期机制用本动画验证，不能承诺在 PT 中精确重演所有计时。普通路由器不直接转发本地广播，跨子网的 DHCP 中继留给独立拓展。</p></>:<ClassroomQuiz lessonKey="dhcp/lease"/>}</section>;}
