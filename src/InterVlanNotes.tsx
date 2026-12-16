import {useState} from 'react';
import ClassroomQuiz from './ClassroomQuiz';
import {interVlanBoundary} from './interVlanLesson';
export const interVlanCommands=`enable
configure terminal
hostname MLS1
vlan 10
 name CLASS_10
exit
vlan 20
 name CLASS_20
exit
interface range fastEthernet0/1-2
 switchport mode access
 switchport access vlan 10
 no shutdown
exit
interface range fastEthernet0/3-4
 switchport mode access
 switchport access vlan 20
 no shutdown
exit
interface vlan 10
 ip address 192.168.10.1 255.255.255.0
 no ip proxy-arp
 no shutdown
exit
interface vlan 20
 ip address 192.168.20.1 255.255.255.0
 no ip proxy-arp
 no shutdown
exit
ip routing
end
show vlan brief
show ip interface brief
show ip route
show arp
show mac address-table`;
export default function InterVlanNotes(){const [tab,setTab]=useState(0);return <section className="iv-notes"><div className="switch-mode" role="group" aria-label="SVI 学习资料">{['原理与课程对应','Packet Tracer 操作','课堂提问 · 16 题'].map((name,i)=><button key={name} aria-pressed={tab===i} className={tab===i?'active':''} onClick={()=>setTab(i)}>{name}</button>)}</div>
 {tab===0?<><h2>从课程里的 VLAN，走到 SVI 三层互通</h2><p>本课承接《5-1.三层交换基础》《5-3.VLAN》。原课件中的“VLAN 上配置 IP”，在这里准确地展开为“在对应 SVI 上配置 IP”。VLAN 是二层广播域，SVI 才是三层逻辑接口。原课件的“IP 数据报不变”则细化为“无 NAT 时端点 IP 不变，但路由转发会更新 TTL 和首部校验和”。</p>
 <div className="route-table-scroll"><table><thead><tr><th>学生看到的现象</th><th>应该怎样解释</th></tr></thead><tbody><tr><td>都插在同一个机箱，仍不能直接互通</td><td>不同 VLAN 是不同二层广播域；二层交换不会自动越过边界</td></tr><tr><td>同 VLAN 的 A 与 C 可以通信</td><td>本例也在同一 IP 子网，直接解析 C 的 MAC，走二层转发</td></tr><tr><td>A 能 ping 网关，但不能 ping B</td><td>继续检查 ip routing、出口 SVI、主机掩码/网关和回程；不能只看本地网关</td></tr><tr><td>Vlan20 已配置 IP，却没有相应直连路由</td><td>核对 SVI 是否 up/up，以及 VLAN 是否存在、是否有活动且转发的成员口</td></tr><tr><td>A 的广播没到 B，B 却收到了另一份 ARP</td><td>出口 SVI20 为解析 B 新生成请求，原 VLAN10 广播未跨域</td></tr><tr><td>SVI10、SVI20 的 MAC 在真实设备上恰好相同</td><td>实现可能共用 MAC；仍需结合 VLAN、三层接口、TTL 和转发表判断，不能据数值相同否认路由</td></tr></tbody></table></div>
 <h3>三张表不要背成同一张</h3><ol><li><strong>路由表：</strong>目的网段 → 逻辑三层出接口 / 下一跳；本例两个 C 直连网段来自有效 SVI。</li><li><strong>ARP 表：</strong>下一跳 IP → MAC，结合所属三层接口 / VLAN 使用。</li><li><strong>MAC 地址表：</strong>VLAN + 目的 MAC → 物理二层出口；从收到帧的源 MAC 学习。</li></ol><p>本主线不需要 Trunk：四台主机直接接在同一台三层交换机的 Access 口。将来增加下联交换机，Trunk 负责携带相应 VLAN；它本身不会替代 SVI 路由。物理路由口的 no switchport 与逻辑 SVI 的 interface vlan 是两种配置方式，本例不要混用。</p>
 <details><summary>教学边界与依据</summary><p>{interVlanBoundary}</p><p><a href="https://www.cisco.com/c/en/us/td/docs/switches/lan/catalyst3750/software/release/12-2_52_se/configuration/guide/3750scg/swint.html" target="_blank" rel="noreferrer">Cisco：SVI、三层接口与线路状态</a> · <a href="https://www.rfc-editor.org/rfc/rfc1812.html#section-5.3.1" target="_blank" rel="noreferrer">RFC 1812：转发时的 TTL</a> · <a href="https://www.rfc-editor.org/rfc/rfc826.html" target="_blank" rel="noreferrer">RFC 826：ARP 处理与地址学习</a></p></details></>:tab===1?<>
 <h2>一台三层交换机 + 四台 PC：先失败，再修复</h2><p>参考 Packet Tracer 的 3560-24PS，接口 Fa0/1—Fa0/4。尚未在机房具体版本实测；型号和命令支持情况以现场为准。不要直接用仅提供二层功能的设备替换后期待 ip routing 可用。</p>
 <ol><li><strong>搭建拓扑。</strong>A 接 Fa0/1，C 接 Fa0/2，B 接 Fa0/3，D 接 Fa0/4。PC 到交换机用合适网线，等待端口进入转发状态。先保持单交换机拓扑，不额外加路由器或 Trunk。</li><li><strong>配置 PC 地址。</strong>A=192.168.10.10/24、C=.10.11/24，网关均为 192.168.10.1；B=192.168.20.20/24、D=.20.21/24，网关均为 192.168.20.1。掩码统一 255.255.255.0。</li><li><strong>先只做二层分组。</strong>执行下方 VLAN 创建与 Access 口分组部分，先不要配置 SVI 与 ip routing。A ping 192.168.10.11 应能在二层条件正常时成功；A ping 192.168.20.20 失败。Simulation 中观察 ARP 查询网关，不要误讲为 A 广播查询远端 B。</li><li><strong>补齐三层功能。</strong>继续配置两个 SVI、no shutdown 和 ip routing。每一处改变后检查状态，再测试本地网关与跨 VLAN 往返。</li></ol>
 <pre>{interVlanCommands}</pre><p>两个 SVI 均为本机直连网段，无需为它们编造互指自己的静态路由，也无需配置 RIP 或 OSPF。no ip proxy-arp 专门用于让错误掩码实验结果可解释；如果机房版本不支持这一命令，不强行声称 /16 对照一定出现同样结果，可回动画验证限定模型。</p>
 <ol start={5}><li><strong>确认真实状态。</strong>show vlan brief 核对 Fa0/1—4 分组；show ip interface brief 核对 Vlan10、Vlan20 up/up；show ip route 查 C 直连路由，某些版本还显示 L 本地 /32 项。show arp / show ip arp 和 show mac address-table 按版本选择可用命令。</li><li><strong>观察第一次跨 VLAN ping。</strong>PC A 的 Command Prompt 执行 ping 192.168.20.20。Simulation 过滤 ARP、ICMP，Capture/Forward 逐步看：A 查网关 → SVI10 回答 → 请求到 MLS → SVI20 查 B → 请求到 B → B 经网关回复 → A 收到回复。若缓存已存在，部分 ARP 会被省略，这是正常行为。</li><li><strong>记录入站和出站 PDU。</strong>在 MLS 的 Inbound / Outbound PDU Details 对照 IP 与 MAC。A→MLS 和 MLS→B 的最终 IP 相同，TTL 通常少 1；源/目的 MAC 按出口 VLAN 重新封装。真实 SVI MAC 可能相同，使用设备实际显示值，不要求与动画教学地址一致。</li><li><strong>测试路由功能关闭。</strong>全局配置 no ip routing，再比较 A ping 自己网关和 B。随后恢复 ip routing。此动作只在本课堂测试拓扑执行。</li><li><strong>测试回程缺失。</strong>临时清空 B 的默认网关，重新观察请求是否到了 B、回复是否能回来；再恢复 192.168.20.1。ARP 缓存中有网关 MAC 不能代替默认路由。</li><li><strong>测试 SVI 线路状态。</strong>将 Fa0/3、Fa0/4 都 shutdown（或断开两条线），且确认无其他活动 VLAN20 成员，查看 Vlan20 的线路状态与直连路由。只关闭一个而另一个仍活动，不能据此断言 SVI 必须 down。完成后都 no shutdown，等端口恢复。</li><li><strong>比较掩码错误与同班通信。</strong>代理 ARP 已关闭时，把 A 掩码临时改为 255.255.0.0，观察它直接 ARP 查询 B 而不是网关；然后恢复 /24。最后再次 ping C，解释为什么同 VLAN、同子网通信不需要 SVI。</li></ol>
 <pre>{'PC A：\nipconfig\narp -a\nping 192.168.10.1\nping 192.168.10.11\nping 192.168.20.20\n\nMLS 测试并恢复 VLAN20 成员链路：\nconfigure terminal\ninterface range fastEthernet0/3-4\n shutdown\nend\nshow ip interface brief\nshow ip route\n! 观察后恢复\nconfigure terminal\ninterface range fastEthernet0/3-4\n no shutdown\nend'}</pre><p>首次 ping 可能因 ARP 解析等待出现个别超时，应结合 PDU 事件定位原因。设备真实实现可能通过 ASIC 转发，动画的慢动作是为了讲清逻辑；不能据此推断三层交换逐包依赖软件慢速处理。</p>
 </>:<ClassroomQuiz lessonKey="intervlan/svi"/>}</section>;}
