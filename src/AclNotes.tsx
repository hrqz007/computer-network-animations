import {aclBoundary} from './aclLesson';
const router=`enable
configure terminal
hostname R1
interface gigabitEthernet 0/0
 ip address 192.168.10.1 255.255.255.0
 no shutdown
exit
interface gigabitEthernet 0/1
 ip address 192.168.20.1 255.255.255.0
 no shutdown
exit
interface gigabitEthernet 0/2
 ip address 192.168.30.1 255.255.255.0
 no shutdown
end`;
const rules=`configure terminal
ip access-list extended CAMPUS
 10 permit tcp host 192.168.10.10 host 192.168.30.2 eq 80
 20 deny tcp 192.168.10.0 0.0.0.255 host 192.168.30.2 eq 80
 30 permit udp 192.168.10.0 0.0.0.255 host 192.168.30.2 eq 53
exit
interface gigabitEthernet 0/0
 ip access-group CAMPUS in
end`;
export default function AclNotes(){return <>
 <nav className="acl-links" aria-label="相关知识"><a href="#/network/intervlan/svi">← 回看三层转发与网关</a><a href="#/application/dhcp/relay">回看 DHCP 中继 →</a></nav>
 <section className="acl-notes"><h2>Packet Tracer：配置“校园门岗”</h2><p>课程依据：《标准访问控制列表》《扩展访问控制列表》和阅读材料《访问控制列表》。本实验使用命名扩展 IPv4 ACL，保持课件的地址、协议、端口和接口方向知识主线，另用连续的校园地址便于对照。建议新建拓扑，使用有三个千兆接口的 2911 路由器 R1、2960 交换机 SW10、3 台 PC-PT、1 台 Server-PT。</p><p>以下命令和观察任务尚未在您的机房 Packet Tracer 版本中逐项实测。请按设备实际接口名调整；若不支持命名 ACL 的序号输入，可按相同顺序输入不带 10/20/30 的规则，再核对 show access-lists 的实际顺序。</p>
 <div className="route-table-scroll"><table><caption>接线与固定地址（所有掩码均为 255.255.255.0）</caption><thead><tr><th>设备</th><th>接线</th><th>IP / 默认网关</th></tr></thead><tbody><tr><td>PC-A 小安</td><td>FastEthernet0 → SW10 Fa0/1</td><td>192.168.10.10 / 192.168.10.1</td></tr><tr><td>PC-B 小白</td><td>FastEthernet0 → SW10 Fa0/2</td><td>192.168.10.11 / 192.168.10.1</td></tr><tr><td>学生区上联</td><td>SW10 Fa0/24 → R1 G0/0</td><td>R1 G0/0 = 192.168.10.1</td></tr><tr><td>教师 PC-T</td><td>FastEthernet0 → R1 G0/1</td><td>192.168.20.20 / 192.168.20.1</td></tr><tr><td>Server-PT</td><td>FastEthernet0 → R1 G0/2</td><td>192.168.30.2 / 192.168.30.1</td></tr></tbody></table></div>
 <p>使用合适铜缆或自动连接选择线型；等待链路与 STP 就绪。SW10 端口放在同一个默认 VLAN，本实验不需要 Trunk。先配置主机静态地址，客户端 DNS 指向 192.168.30.2；在服务器开启 HTTP 与 DNS，并添加 A 记录 lab.school.test → 192.168.30.2。</p><p>① 配置 R1 的三条直连网段。没有其他路由器，不需要为了这三个直连网段再写静态路由。先用 ping 验证三网段往返正常，再加 ACL；不能一开始就把基础连通故障误判为规则拒绝。</p><pre>{router}</pre>
 <p>② 先完整创建规则，再将它应用到学生入口。最后隐含 deny ip any any 不必输入；这组策略是只允许列出的学生 HTTP 例外与 UDP DNS，其他被本表检查的学生 IPv4 流量会被拒绝，并非生产网络的通用配置。</p><pre>{rules}</pre>
 <p>③ 用不同服务验证。先在浏览器用服务器 IP 访问 HTTP，避免把 DNS 解析问题混进 HTTP 规则判断。然后在 Simulation 中只关注本次新请求，查看 TCP、UDP/DNS 或 ICMP 报文的字段和经过的接口。实际临时源端口不必与动画相同。</p>
 <div className="route-table-scroll"><table><caption>初始绑定 G0/0 in 时的预期</caption><thead><tr><th>测试</th><th>关键字段</th><th>本表决定</th></tr></thead><tbody><tr><td>小安访问 http://192.168.30.2</td><td>10.10 → 30.2，TCP 目的 80</td><td>第一条 permit；后面的 deny 不再检查</td></tr><tr><td>小白访问同一网站</td><td>10.11 → 30.2，TCP 目的 80</td><td>第一条不匹配，第二条 deny</td></tr><tr><td>小白查询 lab.school.test</td><td>10.11 → 30.2，UDP 目的 53</td><td>前两条协议不符，第三条 permit</td></tr><tr><td>小白 ping 192.168.30.2</td><td>ICMP Echo Request</td><td>显式规则均不匹配，隐含拒绝</td></tr><tr><td>教师访问服务器网站</td><td>G0/1 in → G0/2 out</td><td>未经过 G0/0 in，本表不检查</td></tr></tbody></table></div>
 <p>DNS 可在版本支持时使用 PC 的 nslookup lab.school.test；否则用浏览器输入该域名，并在 Simulation 中确认 DNS 查询与回应。小白即使解析成功，后续 HTTP 仍会被拒绝，这正好用来区分两个服务。DNS 也能使用 TCP，本策略只允许此处演示的 UDP53；HTTP 示例仅代表 TCP80，不自动包含 HTTPS443。</p>
 <pre>{`show ip interface brief
show ip route
show ip interface gigabitEthernet 0/0
show ip interface gigabitEthernet 0/2
show access-lists
show running-config`}</pre><p>观察列表的实际条目顺序、绑定方向和命中数。某些版本的隐含拒绝不显示独立计数；动画里的隐含拒绝计数是教学观测，不要求设备显示同样一行。真实一次网页访问可能有握手、重传等多个包，命中数不等于“用户点击次数”。</p></section>
 <section className="acl-notes"><h2>三组对照：只改一个关键条件</h2><ol>
 <li><strong>规则换位。</strong>在动画里把第二条上移，预测小安也被拒绝。在 Packet Tracer 实验副本中先解除接口绑定，再建立另一张 CAMPUS_BAD：第一行写大范围 deny，第二行写小安 permit，第三行写 DNS permit，然后绑定并核对。不要把前面的 permit ip any any 当作“方便测试”而忘记它会遮住后续规则。</li>
 <li><strong>把检查放到服务器出口。</strong>先移除 G0/0 in 绑定，再把同一表应用于 G0/2 out。教师流量也经过此出口，但没有匹配的允许项，将被隐含拒绝。解释为什么“换了位置，规则没变”也会改变影响范围。</li>
 <li><strong>把方向写反。</strong>先移除 G0/2 out，再应用到 G0/0 out。小安请求从 G0/0 in 进入、G0/2 out 离开，不经过本表；回程从 G0/2 in 进入、G0/0 out 离开却被检查，地址和端口反转后没有匹配项，落入隐含拒绝。</li>
 </ol><pre>{`! 对照二：从学生入口移到服务器出口
configure terminal
interface gigabitEthernet 0/0
 no ip access-group CAMPUS in
exit
interface gigabitEthernet 0/2
 ip access-group CAMPUS out
end

! 对照三：移到学生接口出方向（错误配置对照）
configure terminal
interface gigabitEthernet 0/2
 no ip access-group CAMPUS out
exit
interface gigabitEthernet 0/0
 ip access-group CAMPUS out
end

! 结束后恢复原始策略
configure terminal
interface gigabitEthernet 0/0
 no ip access-group CAMPUS out
 ip access-group CAMPUS in
end
show access-lists
show ip interface gigabitEthernet 0/0
! 完成验证后再保存
copy running-config startup-config`}</pre><p>每次观察新的连接尝试，别用浏览器缓存或旧连接的页面判断新规则。普通静态 ACL 不等于状态防火墙；不能因为允许一个前向包就推断整个会话成功。ACL 的 deny 在本课表示丢弃此包，相关 ICMP 通知或 TCP 重试另作扩展。</p></section>
 <section className="acl-notes"><h2>教师提示：三个容易说反的地方</h2><p>“出方向”是从设备的某个接口离开，不是“从客户端发出去”。“不匹配拒绝规则”是继续找下一条，不是立即允许。“没有应用 ACL”是没有调用这张表，不等于被它末尾的隐含拒绝拦截。</p><p>这里的“最先匹配”是有序扩展 ACL 的逻辑语义；真实硬件可能并行查表。通配符 0 比较、1 忽略，不要求连续。本节显式写 in/out，不采用省略方向的默认行为；补全课件中部分扩展规则缺少的源/目的字段。命名 ACL 可按平台支持使用序号编辑，不能把旧式编号 ACL 的编辑限制推广到所有设备。</p><details><summary>课程依据、协议文档与演示边界</summary><p>{aclBoundary}</p><p>课程对应：《标准访问控制列表》的“标准访问控制列表特性”“应用访问控制列表”，《扩展访问控制列表》的地址、协议和端口过滤。命令与语义参照 <a href="https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/sec_data_acl/configuration/15-mt/sec-data-acl-15-mt-book/sec-access-list-ov.html" target="_blank" rel="noreferrer">Cisco IP Access List Overview</a> 与 <a href="https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/sec_data_acl/configuration/12-4t/sec-data-acl-12-4t-book/sec-create-ip-apply.html" target="_blank" rel="noreferrer">Creating an IP Access List and Applying It to an Interface</a>。参考链接需联网，主动画、实验与题目可离线。</p></details></section></>;}
