import {relayBoundary} from './dhcpRelayLesson';
const setup=`enable
configure terminal
hostname MLS1
ip routing
service dhcp
vlan 10
 name CLASS_A
vlan 20
 name CLASS_B
vlan 30
 name SERVICES
exit
interface range fastEthernet 0/1 - 2
 switchport mode access
 switchport access vlan 10
 no shutdown
exit
interface range fastEthernet 0/3 - 4
 switchport mode access
 switchport access vlan 20
 no shutdown
exit
interface fastEthernet 0/5
 switchport mode access
 switchport access vlan 30
 no shutdown
exit
interface vlan 10
 ip address 192.168.10.1 255.255.255.0
 ip helper-address 192.168.30.2
 no shutdown
exit
interface vlan 20
 ip address 192.168.20.1 255.255.255.0
 ip helper-address 192.168.30.2
 no shutdown
exit
interface vlan 30
 ip address 192.168.30.1 255.255.255.0
 no shutdown
end`;
const checks=`show vlan brief
show ip interface brief
show ip interface vlan 10
show ip interface vlan 20
show ip route
show running-config
ping 192.168.30.2`;
export default function DhcpRelayNotes(){return <>
 <nav className="relay-links" aria-label="相关知识"><a href="#/network/intervlan/svi">← 先看跨 VLAN 与 SVI 网关</a><a href="#/application/dhcp/lease">回看 DORA、租约与续租 →</a></nav>
 <section className="relay-notes"><h2>Packet Tracer：两个客户端子网，共用一台服务器</h2><p>对应课程《5-4.子网间服务的配置》中“DHCP 中继代理”，承接《3-4.DHCP服务》。为衔接上一节 SVI 故事，将课件地址改为 10、20、30 三个 /24 子网。建议在新拓扑中使用支持三层交换的 3560-24PS、4 台 PC-PT 与 1 台 Server-PT；不要直接覆盖已有实验。</p><p>下列是可复现的配置指引，尚未在您的机房 Packet Tracer 版本中逐项实测。界面名称、字段和命令支持以实际版本为准；若接口 range 语法不支持，可逐接口输入。</p>
 <div className="route-table-scroll"><table><caption>全为 Access 接线；本实验无需 Trunk</caption><thead><tr><th>设备与接口</th><th>连接到 MLS1</th><th>归属与初始配置</th></tr></thead><tbody><tr><td>PC-A FastEthernet0</td><td>Fa0/1</td><td>VLAN10；Desktop → IP Configuration → DHCP</td></tr><tr><td>PC-C FastEthernet0</td><td>Fa0/2</td><td>VLAN10；初始不发起 DHCP，作为同班广播观察者</td></tr><tr><td>PC-B FastEthernet0</td><td>Fa0/3</td><td>VLAN20；Desktop → IP Configuration → DHCP</td></tr><tr><td>PC-D FastEthernet0</td><td>Fa0/4</td><td>VLAN20；初始不发起 DHCP，作为同班广播观察者</td></tr><tr><td>Server-PT FastEthernet0</td><td>Fa0/5</td><td>VLAN30；静态 192.168.30.2 / 255.255.255.0；网关 192.168.30.1</td></tr></tbody></table></div>
 <p>① 用铜缆连接，等待链路和 STP 收敛。SVI 除了 no shutdown，还需要对应 VLAN 存在并有活动的转发成员端口。小安、小白暂不点 DHCP，先完成服务端与交换机配置。</p><p>② 在 MLS1 的 CLI 输入。这里不创建本地 ip dhcp pool；MLS1 负责中继，Server-PT 负责分配。service dhcp 保持 DHCP 服务/中继功能启用，不能用 no service dhcp 来“只关闭本地服务器”。</p><pre>{setup}</pre>
 <p>③ 在 Server-PT → Desktop → IP Configuration 设置静态地址、掩码、网关；Services → DHCP 开启服务，分别创建并保存下列两个池。检查默认的 serverPool，移除或避免与本实验池重叠，不要把服务器固定地址或网关放入可分配范围。</p>
 <div className="route-table-scroll"><table><caption>在同一台 Server-PT 中创建两个池</caption><thead><tr><th>Pool Name</th><th>Start IP / Mask</th><th>Default Gateway</th><th>DNS / Maximum Users</th></tr></thead><tbody><tr><td>CLASS_A</td><td>192.168.10.100<br/>255.255.255.0</td><td>192.168.10.1</td><td>192.168.30.2 / 50</td></tr><tr><td>CLASS_B</td><td>192.168.20.100<br/>255.255.255.0</td><td>192.168.20.1</td><td>192.168.30.2 / 50</td></tr></tbody></table></div>
 <p>每个池范围为 .100～.149，避开 .1 网关等固定地址。服务器本地网卡仍然只有 30.2，不用为两个池再加网卡。动画选择 .100 是教学例子，实际分配顺序与已有租约有关；动画租期 1 天不要求 Server-PT 一定提供相同租期设置。</p>
 <p>④ 若验证 DNS，在 Services → DNS 开启并添加 A 记录 lab.school.test → 192.168.30.2；也可开启 HTTP 用于访问验证。只想检查 DHCP 时，无需把能否打开网站作为唯一成功标准。</p>
 <p>⑤ 切到 Simulation，筛选 DHCP（初始 ARP 可按需要保留）。先让 PC-A 获取，再让 PC-B 获取，用 Capture/Forward 逐事件看每一跳。观察客户端侧广播、服务器侧单播，检查 DHCP 内的 Gateway IP Address / giaddr、Your IP Address / yiaddr、事务 ID、客户端 MAC 和相关选项；不同版本的可见字段可能不全。</p>
 <p>⑥ PC 的命令行运行 ipconfig /all，核对实际 IP、掩码、网关、DNS；再 ping 自己的网关和 192.168.30.2，最后对另一 VLAN 主机的实际租到地址 ping。首次等待 ARP 可能需要重试。取得 DHCP 配置与跨网业务成功分别验证。</p><pre>{checks}</pre>
 <p>MLS1 的 ping 成功只说明该次连通，不能单独证明服务器到所有客户端侧 giaddr 的回程正确。租约由 Server-PT 管理；不要要求中继交换机上的 show ip dhcp binding 必须列出远端服务器租约。检查实际分配用客户端配置、服务端界面及 Simulation 事件交叉确认。</p></section>
 <section className="relay-notes"><h2>三次动手：让故障发生在不同位置</h2><ol>
 <li><strong>漏配客户端入口。</strong>在 SVI20 下输入 no ip helper-address 192.168.30.2。让 PC-B 释放旧配置后重新申请，观察其 DISCOVER 仍在本班，而 PC-A 的申请可成功。恢复同一条 helper 后再申请，不能凭仍有效的旧租约误判没有影响。</li>
 <li><strong>请求到了，池却没有。</strong>在实验副本中暂时移除 CLASS_B 池，再让无有效租约的 PC-B 申请。观察中继仍把请求送到服务器，但没有匹配池的提供。恢复上表参数后再次测试。满池可用很小的地址范围和额外客户端演示。</li>
 <li><strong>去得了，回不来。</strong>临时移除 Server-PT 的默认网关，保持静态 IP/掩码。请求仍可到达服务器，但发往 10.1/20.1 的回复缺少回程。恢复 192.168.30.1 后重新申请。结束时恢复所有成功配置，再保存教学文件。</li>
 </ol><p>重新获取可使用 PC 命令行 ipconfig /release、ipconfig /renew（如版本支持），或在 Desktop → IP Configuration 重新选择获取方式并确认旧租约已释放；必要时用新的客户端。不要把已租地址的 T1 单播续租当成首次广播申请。</p>
 <pre>{`configure terminal
interface vlan 20
 no ip helper-address 192.168.30.2
end
! 观察故障后恢复
configure terminal
interface vlan 20
 ip helper-address 192.168.30.2
end
! 全部恢复并核验后再保存
copy running-config startup-config`}</pre></section>
 <section className="relay-notes"><h2>教师备课：把四种“地址”分清</h2><div className="route-table-scroll"><table><thead><tr><th>字段或配置</th><th>VLAN20 的本例值</th><th>用途</th></tr></thead><tbody><tr><td>ip helper-address</td><td>192.168.30.2</td><td>中继去找哪台服务器</td></tr><tr><td>DHCP giaddr</td><td>192.168.20.1</td><td>来源子网线索、回复中继的地址</td></tr><tr><td>客户端 Router / Default Gateway 选项</td><td>192.168.20.1</td><td>客户端获得配置后，跨子网通信找谁</td></tr><tr><td>服务器自己的 Default Gateway</td><td>192.168.30.1</td><td>服务器到远端 giaddr 的下一跳</td></tr></tbody></table></div><p>本拓扑里 giaddr 和客户端网关恰好相同，但它们不是同一个字段，也不是所有部署都必须相等。SVI 的地址与角色不能混成“DHCP 服务器的 IP”。</p><details><summary>课程依据、协议参考与演示边界</summary><p>{relayBoundary}</p><p>课程依据：《5-4.子网间服务的配置》“DHCP 中继代理”和“在三层交换机上配置 DHCP 中继代理”；《3-4.DHCP服务》。协议参考：<a href="https://www.rfc-editor.org/rfc/rfc2131" target="_blank" rel="noreferrer">RFC 2131 §4.1 / §4.3</a>、<a href="https://www.rfc-editor.org/rfc/rfc1542" target="_blank" rel="noreferrer">RFC 1542 §4.1</a>；命令参考：<a href="https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/ipaddr_dhcp/configuration/15-mt/dhcp-15-mt-book/config-dhcp-relay-agent.html" target="_blank" rel="noreferrer">Cisco IOS DHCP Relay Agent</a>。参考链接需要联网，动画和实验本身可离线。</p></details></section></>;}
