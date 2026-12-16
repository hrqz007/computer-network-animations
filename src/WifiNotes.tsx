import {wifiBoundary} from './wifiLesson';
export default function WifiNotes(){return <>
 <nav className="wifi-notes" aria-label="相关知识"><a href="#/physical/radio/propagation">无线信号</a> · <a href="#/application/dhcp/lease">DHCP 四步与租约</a> · <a href="#/network/arp/resolution">ARP 地址解析</a> · <a href="#/application/dns/resolve">DNS 解析</a> · <a href="#/application/http/page">网页访问</a></nav>
 <section className="wifi-notes"><h2>Packet Tracer：手机接入与逐层验证</h2><p>对应《4-1.AccessPoint》《4-2.无线路由器》：SSID、安全参数、DHCP、LAN/WAN 配置及外网服务。动画用手机讲原理；PT 使用支持无线的 Smartphone-PT 或 TabletPC-PT，若版本不提供相应安全选项，可用支持无线网卡的 Laptop-PT 代替。WRT300N 的 GUI 标签依版本而异，不把 IOS 命令粘贴到家用路由器。</p>
 <div className="route-table-scroll"><table><caption>与动画一致的文档地址拓扑</caption><thead><tr><th>设备</th><th>接线或接入</th><th>地址与作用</th></tr></thead><tbody>
 <tr><td>手机 / 无线笔记本</td><td>无线加入 Classroom-WiFi</td><td>DHCP，预期地址池 192.168.10.100～149</td></tr>
 <tr><td>WRT300N</td><td>Internet/WAN → SW-WAN Fa0/1</td><td>LAN 192.168.10.1/24；WAN 203.0.113.2/24；WAN 网关 203.0.113.1</td></tr>
 <tr><td>管理 PC</td><td>PC Fa0 → WRT Ethernet 1（LAN）</td><td>192.168.10.2/24；网关 192.168.10.1；DNS 203.0.113.53</td></tr>
 <tr><td>R1（2911）</td><td>G0/0 → SW-WAN Fa0/2；G0/1 → Web Server Fa0</td><td>G0/0 203.0.113.1/24；G0/1 198.51.100.1/24</td></tr>
 <tr><td>DNS Server</td><td>Fa0 → SW-WAN Fa0/3</td><td>203.0.113.53/24；网关 203.0.113.1</td></tr>
 <tr><td>Web Server</td><td>Fa0 → R1 G0/1</td><td>198.51.100.20/24；网关 198.51.100.1</td></tr>
 </tbody></table></div>
 <ol><li><strong>先配置 WRT 的两侧网络。</strong>GUI Setup 中设置上述 LAN 与 WAN 静态参数。DHCP Server 为 Enable，起始地址 .100，最大用户数 50，DNS 配置为 203.0.113.53。设备可能给客户端下发自身地址作为 DNS 转发器，需查看客户端实际收到的字段；不要把它误判为必然错误。</li>
 <li><strong>设置无线网络。</strong>Wireless 中设置 SSID 为 Classroom-WiFi；安全选择 WPA2-Personal（或对应 WPA2-PSK）与 AES，示例密码 ClassWifi2026!，保存设置。此密码仅供隔离课堂实验。网关管理界面的登录密码与 Wi-Fi 接入密码是两回事。</li>
 <li><strong>配置手机。</strong>在 Config 的无线接口页或设备提供的无线连接界面，选择相同 SSID、安全方式、加密方式与密码，IP 设置为 DHCP。不同设备界面不同；不会要求手机运行 IOS CLI。</li>
 <li><strong>配置 R1 的两条直连网段。</strong>使用下面命令。R1 两个接口所在网段都是直连，不需要额外静态路由。WRT 保持默认家庭网关/NAT 工作方式，返回流量回到 WAN 地址后由其转换。</li></ol>
 <pre>{`enable
configure terminal
hostname R1
interface GigabitEthernet0/0
 ip address 203.0.113.1 255.255.255.0
 no shutdown
exit
interface GigabitEthernet0/1
 ip address 198.51.100.1 255.255.255.0
 no shutdown
end
show ip interface brief
show ip route`}</pre>
 <ol start={5}><li><strong>开启服务器服务。</strong>DNS Server 的 Services → DNS 添加 A 记录 learn.example → 198.51.100.20。Web Server 开启 HTTP；若设备支持 HTTPS，也可开启并观察，但 PT 不保证仿真真实浏览器完整的 TLS 证书验证。</li>
 <li><strong>先看无线终端自己的地址。</strong>手机在配置界面查看 IP、掩码、网关和 DNS。无线笔记本若有命令提示符，可执行下列命令。管理 PC 的结果只验证有线接入，不能冒充手机的 Wi-Fi 验证。</li></ol>
 <pre>{`ipconfig
ping 192.168.10.1
ping 198.51.100.20
arp -a`}</pre>
 <p>ping 使用 ICMP，失败也可能由策略等因素导致，不能单凭一次超时定位。端点支持时可用 <code>nslookup learn.example</code> 检查 DNS，否则用 Web Browser 访问 <code>http://learn.example/</code>，并在 Simulation 中核对 DNS、UDP、TCP、HTTP、ARP、DHCP 事件。上面 IP 直访与域名访问构成对照；HTTP 是本课堂 PT 的兼容观察路径，动画主线则明确使用 HTTPS。</p>
 <ol start={7}><li><strong>观察完整首次过程。</strong>无线关联和密钥握手可能不会以完整 802.11/EAPOL 报文出现在当前 PT 事件列表中。用设备连接状态与实际可见 PDU 验证其支持部分，密钥四次交换由本动画解释；不把缺少事件当作协议不存在。</li>
 <li><strong>做四次故障实验，每次只改一个条件。</strong>先在客户端改错 Wi-Fi 密码；恢复后关闭 DHCP，并让客户端重新获取配置；再恢复并断开 WRT 的 WAN 接线；最后恢复接线、关闭 DNS 服务，分别比较本地网关、远端 IP 与域名访问。每次先保存可用起点，记录实际观测，再恢复。</li></ol>
 <p>已有租约不会因为刚关闭 DHCP 就立即消失，DNS 缓存也可能掩盖 DNS 故障。需要从尚未取得租约的终端或保存的初始场景重做，并核对实际状态。清空事件列表不等于清空租约、ARP 或 DNS 缓存。不要通过恢复出厂设置来代替定位某个配置问题。</p>
 <p>上述机型、界面、命令和抓包过程尚未在您机房的具体 Packet Tracer 版本逐项实测；本页提供可复现配置与观察点，实际结果以现场设备支持为准。</p></section>
 <section className="wifi-notes"><h2>从四盏灯到分层排障</h2><div className="route-table-scroll"><table><thead><tr><th>观察</th><th>优先检查</th><th>不要直接下的结论</th></tr></thead><tbody><tr><td>目标 SSID 看不见</td><td>热点电源、覆盖、频段/信道支持、广播设置</td><td>不能立即认定是 DNS 故障</td></tr><tr><td>发现了，但安全验证失败</td><td>所选网络、安全方式、密码</td><td>关联记录不等于已经获准传业务数据</td></tr><tr><td>无线连上，却没有本例 IPv4 配置</td><td>DHCP 服务、地址池、请求/响应路径</td><td>不要给所有手机虚构同一种回退地址</td></tr><tr><td>有地址，外网访问失败</td><td>本地网关、WAN、上游路由、DNS、目标服务</td><td>信号满格不等于外网正常</td></tr></tbody></table></div>
 <p>课件中的“AP 类似集线器”在这里细化为无线接入与桥接功能；无线介质可被附近设备接收，不等于每个数据帧都是链路广播。SSID 隐藏、MAC 白名单不替代现代安全认证。本节不实现攻击或真实无线扫描。</p>
 <p>前沿提示：Wi-Fi 6E 将 Wi-Fi 6 扩展到 6 GHz；可用频段要看地区法规与设备支持。Wi-Fi 代际、安全方案和运营商蜂窝网络是不同概念，本节不以“数字更大”推断每次实际网速。</p></section>
 <details className="wifi-notes"><summary>课程对照、规范依据与模型边界</summary><p>{wifiBoundary}</p><p><a href="https://www.cisco.com/c/en/us/support/docs/wireless-mobility/wireless-lan-wlan/116493-technote-technology-00.html" target="_blank" rel="noreferrer">Cisco：关联与 WPA2 密钥握手</a> · <a href="https://www.cisco.com/c/en/us/td/docs/wireless/controller/9800/technical-reference/wpa3-dg.html" target="_blank" rel="noreferrer">Cisco：WPA3 / SAE</a> · <a href="https://www.rfc-editor.org/rfc/rfc2131.html" target="_blank" rel="noreferrer">RFC 2131：DHCP</a> · <a href="https://support.apple.com/en-ie/102285" target="_blank" rel="noreferrer">Apple：Wi-Fi 6E / 7 与 6 GHz</a></p></details>
 </>;}
