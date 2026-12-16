import {aggregationBoundary} from './aggregationLesson';
const r1=`enable
configure terminal
hostname R1
interface gigabitEthernet 0/0
 ip address 172.16.1.1 255.255.255.0
 no shutdown
exit
interface gigabitEthernet 0/1
 ip address 10.0.12.1 255.255.255.252
 no shutdown
exit
interface gigabitEthernet 0/2
 ip address 10.0.13.1 255.255.255.252
 no shutdown
exit
ip route 192.168.16.0 255.255.255.0 10.0.12.2
ip route 192.168.17.0 255.255.255.0 10.0.12.2
ip route 192.168.18.0 255.255.255.0 10.0.12.2
ip route 192.168.19.0 255.255.255.0 10.0.12.2
end`;
const r2=`enable
configure terminal
hostname R2
interface gigabitEthernet 0/0
 ip address 10.0.12.2 255.255.255.252
 no shutdown
exit
interface loopback 0
 ip address 192.168.16.1 255.255.255.0
exit
interface loopback 1
 ip address 192.168.17.1 255.255.255.0
exit
interface loopback 2
 ip address 192.168.18.1 255.255.255.0
exit
interface loopback 3
 ip address 192.168.19.1 255.255.255.0
exit
ip route 172.16.1.0 255.255.255.0 10.0.12.1
end`;
export default function AggregationNotes(){return <>
 <nav className="agg-notes" aria-label="相关知识"><a href="#/network/ipv4/division">回看子网划分</a> · <a href="#/network/routing/lookup">回看最长前缀匹配</a> · <a href="#/network/icmp/trace">回看 TTL 与逐跳探路</a></nav>
 <section className="agg-notes"><h2>课程对照：减少的是路标，不是网络</h2><p>依据《6-2.路由聚合》的含义、聚合条件、网络设计与配置举例。课程强调从观察设备检查“同一侧、同一路径”；本动画补充地址对齐、额外覆盖、更具体例外与失效后的丢弃保护。使用无类别前缀计算，不把传统 A/B/C 类边界作为汇总规则。</p><p>课程将 192.168.1.0/25 切为 192.168.1.0/26、192.168.1.64/27、192.168.1.96/28、192.168.1.112/28。本实验的“课件对照”保留这组地址；最后一块在课件用于外联。这里仅从统一上游观察点比较地址集合，不把四块都当作相同用途的机房。</p></section>
 <section className="agg-notes"><h2>Packet Tracer：四条静态路由变成一条</h2><p>新建实验副本，准备 3 台 2911 路由器与 1 台 PC-PT。R2 的四个 Loopback 模拟四个远端地址块的可测试接口，不需要给每个学院再占一个物理端口。动画里的 .10 是用于查表的目的地址；实际 ping 请使用下列已经配置的 .1 地址。</p><div className="route-table-scroll"><table><caption>接线与地址</caption><thead><tr><th>连接</th><th>接口与地址</th><th>用途</th></tr></thead><tbody><tr><td>PC-A → R1 G0/0</td><td>PC 172.16.1.10/24；R1 172.16.1.1/24</td><td>PC 默认网关 172.16.1.1</td></tr><tr><td>R1 G0/1 ↔ R2 G0/0</td><td>10.0.12.1/30 ↔ 10.0.12.2/30</td><td>汇总的下一跳在 R2</td></tr><tr><td>R1 G0/2 ↔ R3 G0/0</td><td>10.0.13.1/30 ↔ 10.0.13.2/30</td><td>后续例外路径</td></tr><tr><td>R2 Loopback0～3</td><td>192.168.16.1/24～192.168.19.1/24</td><td>四个可 ping 的测试地址</td></tr></tbody></table></div>
 <p>先配置主机，再依次配置路由器。接口名称按实际设备调整，等待链路就绪；本节没有运行动态路由协议。</p><details><summary>R1：初始四条明细与接口</summary><pre>{r1}</pre></details><details><summary>R2：四个测试网段与回程</summary><pre>{r2}</pre></details><details><summary>R3：预备另一条路径</summary><pre>{`enable
configure terminal
hostname R3
interface gigabitEthernet 0/0
 ip address 10.0.13.2 255.255.255.252
 no shutdown
exit
ip route 172.16.1.0 255.255.255.0 10.0.13.1
end`}</pre></details>
 <ol><li><strong>保留明细时先验证。</strong>R1 查看 show ip route；PC-A 分别 ping 192.168.16.1、192.168.17.1、192.168.18.1、192.168.19.1。确认四个目标与回程都通，再做汇总。</li><li><strong>预测结果。</strong>把第三段写成二进制，算出 /22 与掩码 255.255.252.0，列出首尾地址。指出 R2 内部仍保留四个网段。</li><li><strong>在 R1 添加汇总，再移除四条明细。</strong>完整表里仍有直连和本地路由，“四条变一条”只指这一组远端静态记录。</li></ol><pre>{`configure terminal
ip route 192.168.16.0 255.255.252.0 10.0.12.2
no ip route 192.168.16.0 255.255.255.0 10.0.12.2
no ip route 192.168.17.0 255.255.255.0 10.0.12.2
no ip route 192.168.18.0 255.255.255.0 10.0.12.2
no ip route 192.168.19.0 255.255.255.0 10.0.12.2
end
show ip route
show ip route 192.168.18.1`}</pre><p>重复四个 ping，观察转发仍正确。使用 Simulation 查看 ICMP 走向，不要把首次 ARP 等待误判为汇总错误。若设备不支持带目的地址的 show 命令，就看完整 show ip route。</p>
 <details><summary>对照 A：19 网段改经 R3，保留更具体例外</summary><p>从正常汇总状态开始：R2 关闭 Loopback3；在 R3 创建 192.168.19.1/24，然后在 R1 添加 /24 → R3。先观察没有例外时的失败，再观察添加后的恢复。</p><pre>{`! R2
configure terminal
interface loopback 3
 shutdown
end
! R3
configure terminal
interface loopback 3
 ip address 192.168.19.1 255.255.255.0
 no shutdown
end
! R1
configure terminal
ip route 192.168.19.0 255.255.255.0 10.0.13.2
end
show ip route 192.168.19.1`}</pre><p>R1 的 /22 → R2 和 /24 → R3 可以同时存在；访问 19.1 应选更具体 /24。下一组对照请另用正常汇总状态的副本，避免条件混杂。</p></details>
 <details><summary>对照 B：明细撤下、默认回送与 Null0</summary><p>从正常汇总状态的副本开始，在 R2 关闭 Loopback2，再配置默认路由回 R1。此时 R1 仍有 /22，R2 没有 18 网段明细。用单个测试包观察往返与 TTL，停止测试后加入 Null0。</p><pre>{`! R2：制造明细缺失与默认回送
configure terminal
interface loopback 2
 shutdown
exit
ip route 0.0.0.0 0.0.0.0 10.0.12.1
end
show ip route
! R2：给自己负责的汇总范围添加丢弃保护
configure terminal
ip route 192.168.16.0 255.255.252.0 Null0
end
show ip route 192.168.18.1
show ip route 192.168.16.1`}</pre><p>18.1 应匹配 Null0 /22，16.1 仍匹配有效的具体路由，后者应继续可达。Null0 没有恢复 Loopback2；恢复需要在该接口执行 no shutdown。恢复后更具体路由再次优先，按实验需要移除人为加入的默认路由。真实设备可能还显示 /32 本地路由，它比 /24 更具体，不影响这里的原则。</p></details>
 <p>以上为命令与预期观察，尚未在您的机房 Packet Tracer 版本和具体设备中逐项实测。Loopback、Null0 与 Simulation 的实现以实际版本为准；图中的转发模型不能替代真实设备验证。</p></section>
 <details className="agg-notes"><summary>教学边界与规范依据</summary><p>{aggregationBoundary}</p><p>路由聚合、最长前缀与防止汇总流量回送成环的依据可参见 <a href="https://www.rfc-editor.org/rfc/rfc4632" target="_blank" rel="noreferrer">RFC 4632 第 5 节</a>。本节将其中的原则用于小型静态路由教学拓扑，不展开互联网 BGP 通告策略。</p></details>
 </>;}
