import {ipv6Boundary} from './ipv6Lesson';
export default function Ipv6Notes(){return <>
 <nav className="v6-notes" aria-label="相关知识"><a href="#/network/ipv4/address">回看 IPv4 地址</a> · <a href="#/network/routing/lookup">回看最长前缀匹配</a></nav>
 <section className="v6-notes"><h2>Packet Tracer：把门牌装到设备上</h2><p>课程依据：《IPv6基础》《IPv6地址的配置》。先掌握课件中的 128 位、八组十六进制、前导零省略、双冒号和前缀，再完成同一局域网的静态地址配置。本节不混入自动配置和跨网路由。</p><p>新建一个小拓扑：2911 路由器 R1、2960 交换机 SW1、两台 PC-PT。选择合适铜缆或自动连接，等待链路就绪；交换机端口保持在同一个默认 VLAN，不需要 Trunk。</p>
 <div className="route-table-scroll"><table><caption>校园门牌实验：同一条链路，统一使用 /64</caption><thead><tr><th>设备</th><th>接线</th><th>静态 IPv6 地址</th></tr></thead><tbody><tr><td>小安 PC-A</td><td>FastEthernet0 → SW1 Fa0/1</td><td>2001:db8:10:1::a /64</td></tr><tr><td>小白 PC-B</td><td>FastEthernet0 → SW1 Fa0/2</td><td>2001:db8:10:1::b /64</td></tr><tr><td>R1</td><td>G0/0 → SW1 Fa0/24</td><td>2001:db8:10:1::1 /64</td></tr></tbody></table></div>
 <ol><li><strong>先预测。</strong>把三张门牌都展开成八组，圈出前四组。它们的 /64 前缀都是 2001:db8:10:1::/64，最后的 1、a、b 用来区分本实验中的接口。</li><li><strong>配置路由器接口。</strong>在 R1 的 CLI 输入下列命令。实际设备接口名不同就相应调整。</li></ol>
 <pre>{`enable
configure terminal
interface gigabitEthernet 0/0
 ipv6 address 2001:db8:10:1::1/64
 no shutdown
end
show ipv6 interface brief
show ipv6 interface gigabitEthernet 0/0`}</pre>
 <p>在 PC 的 Desktop → IP Configuration 中找到 IPv6 静态配置区，分别填写地址与前缀长度 64。本实验仅测试同链路通信，默认网关可暂不填写。给接口配置地址不等于已开启跨接口 IPv6 转发；后续路由实验再配置 ipv6 unicast-routing 与相应路由。</p>
 <ol start={3}><li><strong>先读，再测。</strong>在 PC-A 的命令提示符查看配置，再分别用短写法和完整写法 ping PC-B。两种文本指向同一个 128 位地址。</li></ol>
 <pre>{`ipconfig
ping 2001:db8:10:1::b
ping 2001:0db8:0010:0001:0000:0000:0000:000b
ping 2001:db8:10:1::1`}</pre>
 <p>在 R1 上使用 show ipv6 neighbors 观察邻居表。地址刚启用时可能进行重复地址检测，首次通信还需要邻居发现；先等链路与地址状态就绪，再重复测试。邻居发现的详细报文过程放到下一套独立动画。</p>
 <ol start={4}><li><strong>做等值对照。</strong>在自由实验中把小安地址改成完整大写形式，再压缩。结果仍是同一组位，绝不是得到一个“更短的新地址”。</li><li><strong>做不同前缀对照。</strong>仅在自由实验中把小白改成 2001:db8:10:2::b，观察 /64 比较。这个位级结果本身不能代替真实设备的在链判定、路由和连通性检查。</li><li><strong>做错误校对。</strong>输入两个 :: 或仅有七组且没有 :: 的地址。先解释为什么不能唯一恢复，再修正。不要把错误字符串拿去当作设备配置。</li></ol>
 <p>Packet Tracer 指导尚未在您机房的具体版本和设备型号中逐项实测。IPv6 输入框、命令和 Simulation 支持随版本与设备而异；请以实际界面、命令帮助和返回信息为准。此处给出的是操作步骤与预期观察，不是已完成的机房实验记录。</p></section>
 <section className="v6-notes"><h2>老师讲解时，强调这四句话</h2><ol><li>地址始终是 128 位。省略的是文本里的零，不是地址里的位。</li><li>:: 能表示一组或多组零，但只能出现一次；推荐写法只压缩至少两组连续零，选最长段，并列选最左。</li><li>/64 表示前 64 位属于前缀，不是“64 个十六进制字符”。/60 的动画只用于理解按位截取，不把它作为普通 SLAAC 局域网的配置示例。</li><li>接口标识不一定来自 MAC。前缀相同也不保证通信成功，还需要正确的链路、配置、邻居发现等条件。</li></ol><p>{ipv6Boundary}</p></section>
 <details className="v6-notes"><summary>课程对照、规范依据与下一节</summary><p>保留课程“读地址 → 压缩与恢复 → 配置接口”的学习顺序；另外补充合法写法与推荐规范写法的区别、零段并列时的选择、非整组前缀的逐位示意。2001:db8::/32 是文档示例地址，不代表可在真实互联网使用的地址资源。</p><p>本工具专注纯十六进制 IPv6 地址。含 IPv4 尾部的混合形式、区域标识与 URL 方括号等有各自语境，超出本节输入范围不等于它们一律非法。</p><p>规范依据：<a href="https://www.rfc-editor.org/rfc/rfc4291" target="_blank" rel="noreferrer">RFC 4291：IPv6 地址表示</a>；<a href="https://www.rfc-editor.org/rfc/rfc5952" target="_blank" rel="noreferrer">RFC 5952：推荐文本形式</a>；<a href="https://www.rfc-editor.org/rfc/rfc3849" target="_blank" rel="noreferrer">RFC 3849：文档示例前缀</a>；<a href="https://www.cisco.com/c/en/us/td/docs/ios-xml/ios/ipv6_basic/configuration/15-mt/ip6b-15-mt-book/ip6-add-basic-conn.html" target="_blank" rel="noreferrer">Cisco：基本 IPv6 接口配置</a>。</p><p>后续建议单独制作“IPv6 邻居发现与自动配置”：把寻找邻居、重复地址检测、路由器通告和自动形成地址拆成可观察的故事步骤。</p></details>
 </>;}
