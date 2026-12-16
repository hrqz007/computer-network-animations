import {vpnBoundary} from './vpnLesson';
const edge=(side:'A'|'B')=>{const a=side==='A';return `enable
configure terminal
hostname G${side}
interface gigabitEthernet 0/0
 ip address ${a?'192.168.10.1':'192.168.20.1'} 255.255.255.0
 no shutdown
exit
interface gigabitEthernet 0/1
 ip address ${a?'198.51.100.1':'203.0.113.2'} 255.255.255.252
 no shutdown
exit
ip route ${a?'203.0.113.2':'198.51.100.1'} 255.255.255.255 ${a?'198.51.100.2':'203.0.113.1'}
ip route ${a?'192.168.20.0':'192.168.10.0'} 255.255.255.0 ${a?'198.51.100.2':'203.0.113.1'}
end`;};
const crypto=(side:'A'|'B')=>{const a=side==='A';return `configure terminal
crypto isakmp policy 10
 encryption aes
 hash sha
 authentication pre-share
 group 5
exit
crypto isakmp key ClassroomOnly42 address ${a?'203.0.113.2':'198.51.100.1'}
crypto ipsec transform-set SCHOOL esp-aes esp-sha-hmac
 mode tunnel
exit
access-list 110 permit ip ${a?'192.168.10.0 0.0.0.255 192.168.20.0':'192.168.20.0 0.0.0.255 192.168.10.0'} 0.0.0.255
crypto map SCHOOLMAP 10 ipsec-isakmp
 set peer ${a?'203.0.113.2':'198.51.100.1'}
 set transform-set SCHOOL
 match address 110
exit
interface gigabitEthernet 0/1
 crypto map SCHOOLMAP
end
show crypto isakmp sa
show crypto ipsec sa`;};
export default function VpnNotes(){return <>
 <nav className="vpn-notes" aria-label="相关知识"><a href="#/network/routing/static">静态路由与回程</a> · <a href="#/network/acl/filter">ACL 与顺序匹配</a> · <a href="#/network/nat/pat">NAT 与封装的区别</a></nav>
 <section className="vpn-notes"><h2>Packet Tracer：先修道路，再建立隧道</h2><p>课程对应《VPN概述》《VPN相关技术》《GRE VPN的配置》。主线用站点到站点 IPsec；课件《IPSec VPN的配置》中的客户端地址池、AAA 登录属于远程接入场景，本节不把它们强行混入分校互联。</p><p>拓扑使用四台支持相应特性的 2911 路由器 GA、P1、P2、GB，两台 2960 交换机 SW-A、SW-B，PC-PT 和 Server-PT。所有交换机端口保持各自默认 VLAN。先核对设备的 crypto / tunnel 命令能力；某些 Packet Tracer 镜像需要安全特性许可，界面与命令以机房版本为准。本节没有实际连接互联网。</p>
 <div className="route-table-scroll"><table><caption>公网样式地址均为文档示例，供隔离实验使用</caption><thead><tr><th>接线</th><th>两端地址</th><th>说明</th></tr></thead><tbody><tr><td>PC → SW-A → GA G0/0</td><td>192.168.10.10 /24 ↔ 192.168.10.1 /24</td><td>PC 网关 192.168.10.1</td></tr><tr><td>GA G0/1 ↔ P1 G0/0</td><td>198.51.100.1 /30 ↔ 198.51.100.2 /30</td><td>甲校公网端点</td></tr><tr><td>P1 G0/1 ↔ P2 G0/0</td><td>192.0.2.1 /30 ↔ 192.0.2.2 /30</td><td>运营商内部链路</td></tr><tr><td>P2 G0/1 ↔ GB G0/1</td><td>203.0.113.1 /30 ↔ 203.0.113.2 /30</td><td>乙校公网端点</td></tr><tr><td>GB G0/0 → SW-B → Server</td><td>192.168.20.1 /24 ↔ 192.168.20.20 /24</td><td>服务器网关 192.168.20.1</td></tr></tbody></table></div>
 <details open><summary>1. 边界接口、去程与回程</summary><p>在 PC / Server 的 Desktop → IP Configuration 中填写地址、掩码与本地网关。两台网关使用下列配置；没有 NAT，不配置默认路由兜底，便于隔离“缺少相关路由”的反例。</p><div className="vpn-config-grid"><div><h3>GA</h3><pre>{edge('A')}</pre></div><div><h3>GB</h3><pre>{edge('B')}</pre></div></div></details>
 <details><summary>2. P1 / P2 只认识公网路由</summary><div className="vpn-config-grid"><div><h3>P1</h3><pre>{`enable
configure terminal
hostname P1
interface gigabitEthernet 0/0
 ip address 198.51.100.2 255.255.255.252
 no shutdown
exit
interface gigabitEthernet 0/1
 ip address 192.0.2.1 255.255.255.252
 no shutdown
exit
ip route 203.0.113.0 255.255.255.252 192.0.2.2
end`}</pre></div><div><h3>P2</h3><pre>{`enable
configure terminal
hostname P2
interface gigabitEthernet 0/0
 ip address 192.0.2.2 255.255.255.252
 no shutdown
exit
interface gigabitEthernet 0/1
 ip address 203.0.113.1 255.255.255.252
 no shutdown
exit
ip route 198.51.100.0 255.255.255.252 192.0.2.1
end`}</pre></div></div><p>GA 执行 ping 203.0.113.2，GB 执行 ping 198.51.100.1，先确认公网端点互通。P1、P2 不添加 192.168.10.0/24 或 192.168.20.0/24 的客户内网路由。未配隧道前，PC 到服务器失败是本实验的预期基线。</p></details>
 <details><summary>3. 配置课堂 IPsec ESP 隧道对照</summary><p>以下沿用课件的 IKEv1 / crypto map 教学路径，改用 AES 展示封装。示例中的 IKEv1、SHA-1 与 DH group 5 属于旧版兼容实验，不作为当前生产配置建议；IKEv1 已被弃用，现实部署应按设备能力与现行规范选择 IKEv2 和现代算法。这里的 ClassroomOnly42 是公开的实验占位口令，不是真实密钥。动画的概念协商不等同于下面命令逐行发生的时间顺序。</p><div className="vpn-config-grid"><div><h3>GA：甲校 → 乙校</h3><pre>{crypto('A')}</pre></div><div><h3>GB：乙校 → 甲校</h3><pre>{crypto('B')}</pre></div></div><p>若设备不进入 transform-set 子模式或不支持 mode tunnel，先查看 ? 与配置输出确认其隧道模式默认值；不要在错误模式下继续粘贴下一行。两边的名字不必相同，真正要匹配的是对端、认证、算法与流量范围。ACL 110 在此绑定 crypto map，不是用 ip access-group 做接口防火墙。</p></details>
 <ol start={4}><li><strong>触发保护流量。</strong>从 PC ping 192.168.20.20，等待协商后再次测试。第一次探测可能因 ARP 或协商尚未完成而丢失，不把首次失败直接判为密钥错误。</li><li><strong>把成功证据拆开。</strong>先看公网端点 ping，再看 show crypto isakmp sa 和 show crypto ipsec sa，记录封装 / 加密与解封 / 解密计数的前后差值。PC ping 成功加上相关 SA、计数变化，才是多项相互支持的证据；仅接口 up 或一个绿色图标不够。</li><li><strong>看两层地址。</strong>在支持相关报文的 Simulation 中逐跳查看：校内包的主机地址、公网包的网关地址、对端解封后的主机地址。Packet Tracer 的 PDU 展示是仿真内部视图，能展开教学字段不表示公网第三方能破解密文。</li><li><strong>分离两类失败。</strong>在新拓扑副本中先设错一端 PSK，再首次触发流量，观察协商失败。另存一份正常配置，仅删除 GB 的回甲校静态路由，观察请求与回复方向的差异。修改密钥或策略后已有 SA 可能暂时仍有效；用设备支持的清除 SA 命令或从保存的初始实验重新开始，不把旧 SA 的通信误当成新配置成功。</li></ol>
 <details><summary>GRE 对照：另存一份拓扑，只做封装</summary><p>从“步骤 1、2 已完成但尚未添加 IPsec”的拓扑副本开始，避免把两个实验配置叠在一起。保留公网端点 /32 路由；把到远端内网的路由改到 Tunnel0，才能避免隧道终点递归走进自己的隧道。</p><div className="vpn-config-grid"><div><h3>GA</h3><pre>{`configure terminal
no ip route 192.168.20.0 255.255.255.0 198.51.100.2
interface tunnel 0
 ip address 10.255.0.1 255.255.255.252
 tunnel source gigabitEthernet 0/1
 tunnel destination 203.0.113.2
 tunnel mode gre ip
 no shutdown
exit
ip route 192.168.20.0 255.255.255.0 10.255.0.2
end
show interfaces tunnel 0
show ip route`}</pre></div><div><h3>GB</h3><pre>{`configure terminal
no ip route 192.168.10.0 255.255.255.0 203.0.113.1
interface tunnel 0
 ip address 10.255.0.2 255.255.255.252
 tunnel source gigabitEthernet 0/1
 tunnel destination 198.51.100.1
 tunnel mode gre ip
 no shutdown
exit
ip route 192.168.10.0 255.255.255.0 10.255.0.1
end
show interfaces tunnel 0
show ip route`}</pre></div></div><p>重新从 PC ping 服务器。比较 GRE 外层地址与内层内容：没有 ESP 加密箱，GRE 接口 up 也不保证远端应用可达。课件后续的 GRE over IPsec 是另一种组合：先用 GRE 封装，再用 IPsec 保护；本节主线的“直接 IPsec 隧道模式”没有额外的 GRE 首部。</p></details>
 <p>上述为操作指导与预期观察，尚未在您机房具体 Packet Tracer 版本、设备型号和 Simulation 支持范围内逐项实测。动画不生成 .pkt 文件，也不代表已建立真实 VPN。</p></section>
 <section className="vpn-notes"><h2>老师可以反复强调的四句话</h2><ol><li>内层给最终主机，外层给 VPN 网关；封装不是 NAT。</li><li>隧道能连通，加密才保密；基础 GRE 没有加密。</li><li>到网关、验通过、到主机、回信成功，要分阶段判断。</li><li>两校互联仍是不同子网，主机继续使用本地网关。</li></ol><p>{vpnBoundary}</p></section>
 <details className="vpn-notes"><summary>课程对照与协议依据</summary><p>课件“异地局域网形成一个内网”在这里按三层互通解释，不把广播域合并；课件的共享字符串按 PSK 解释，不称作公钥。远程接入、SSL/TLS VPN、GRE over IPsec、NAT 穿越和 MTU 细节不塞进这条基础主线。</p><p>参考：<a href="https://www.rfc-editor.org/rfc/rfc4303.html" target="_blank" rel="noreferrer">RFC 4303：ESP 与隧道模式</a>；<a href="https://www.rfc-editor.org/rfc/rfc2784.html" target="_blank" rel="noreferrer">RFC 2784：GRE 封装</a>；<a href="https://www.rfc-editor.org/rfc/rfc9395.html" target="_blank" rel="noreferrer">RFC 9395：弃用 IKEv1 与过时算法</a>；<a href="https://www.cisco.com/c/en/us/td/docs/routers/access/800M/software/800MSCG/Secconf1.html" target="_blank" rel="noreferrer">Cisco：IPsec 与 GRE 配置结构</a>。</p></details>
 </>;}
