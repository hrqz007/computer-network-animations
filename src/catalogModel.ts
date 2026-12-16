import {media,physicalTopics,ethernetSuite,switchingSuite,vlanSuite,stpSuite,channelSuite,ipv4Suite,arpSuite,routingSuite,icmpSuite,natSuite,datagramSuite,endpointsSuite,tcpSuite,dnsSuite,dhcpSuite,httpSuite,ftpSuite,emailSuite,journeySuite,interVlanSuite,aclSuite,ipv6Suite,hsrpSuite,vpnSuite,comparisonSuite,wifiSuite,layers} from './course';
import {lessonStories} from './lessonStories';
type SuiteInfo={title:string;intro:string;lessons:readonly {id:string;title:string}[]};
export type CatalogTopic={id:string;layer:number;group:string;info:SuiteInfo};
export type CatalogLesson={key:string;layer:number;topic:string;topicTitle:string;title:string;description:string;href:string;searchText:string};
export type CatalogSelection={layer:number;topic:string};
export const catalogTopics:CatalogTopic[]=[
 {id:'dns',layer:4,group:'应用服务',info:dnsSuite},
 {id:'dhcp',layer:4,group:'应用服务',info:dhcpSuite},
 {id:'http',layer:4,group:'应用服务',info:httpSuite},
 {id:'ftp',layer:4,group:'应用服务',info:ftpSuite},
 {id:'email',layer:4,group:'应用服务',info:emailSuite},
 {id:'journey',layer:4,group:'五层综合串讲',info:journeySuite},
 ...Object.entries(media).map(([id,info])=>({id,layer:0,group:'传输介质',info})),
 ...physicalTopics.map(({id,info})=>({id,layer:0,group:'通信原理',info})),
 {id:'ethernet',layer:1,group:'数据链路原理',info:ethernetSuite},
 {id:'switching',layer:1,group:'数据链路原理',info:switchingSuite},
 {id:'wifi',layer:1,group:'无线接入',info:wifiSuite},
 {id:'vlan',layer:1,group:'数据链路原理',info:vlanSuite},
 {id:'stp',layer:1,group:'数据链路原理',info:stpSuite},
 {id:'etherchannel',layer:1,group:'数据链路原理',info:channelSuite},
 {id:'ipv4',layer:2,group:'寻址与转发',info:ipv4Suite},
 {id:'intervlan',layer:2,group:'局域网互联',info:interVlanSuite},
 {id:'vpn',layer:2,group:'网络安全与互联',info:vpnSuite},
 {id:'hsrp',layer:2,group:'网络冗余',info:hsrpSuite},
 {id:'ipv6',layer:2,group:'寻址与转发',info:ipv6Suite},
 {id:'acl',layer:2,group:'访问控制',info:aclSuite},
 {id:'arp',layer:2,group:'寻址与转发',info:arpSuite},
 {id:'routing',layer:2,group:'寻址与转发',info:routingSuite},
 {id:'icmp',layer:2,group:'网络诊断',info:icmpSuite},
 {id:'datagram',layer:2,group:'数据报传输',info:datagramSuite},
 {id:'endpoints',layer:3,group:'进程间通信',info:endpointsSuite},
 {id:'comparison',layer:3,group:'传输服务对照',info:comparisonSuite},
 {id:'tcp',layer:3,group:'连接与可靠传输',info:tcpSuite},
 {id:'nat',layer:2,group:'寻址与转发',info:natSuite}
];
const aliases:Record<string,string>={
 'wifi/connect':'Wi-Fi WiFi WLAN 无线 手机 接入 上网 热点 SSID BSSID AP Beacon Probe 扫描 关联 认证 WPA2 WPA3 SAE EAPOL 四次密钥握手 密码 DHCP IP 网关 WAN 外网 DNS 满格 连接不上 无法上网 802.11',
 'comparison/udp-tcp':'UDP TCP 传输对照 数据报 字节流 消息边界 乱序 丢失 重复 去重 补发 ACK 重传 校验和 应用读取 首部 无连接 连接复用',
 'vpn/tunnel':'VPN 隧道 异地互联 异地组网 内网互联 站点到站点 IPsec IPSec ESP GRE IKE SA PSK 加密 解密 封装 解封装 内层 外层 公网 私网 完整性 认证 密钥 选流 回程',
 'hsrp/failover':'HSRP 默认网关 虚拟网关 主备切换 故障接替 虚拟IP 虚拟MAC 热备 冗余 Active Standby Hello Hold preempt 抢占 track 跟踪 优先级',
 'routing/aggregate':'路由聚合 路由汇总 汇总 CIDR 共同前缀 地址对齐 超网 空洞 额外覆盖 下一跳 例外 最长前缀 Null0 默认路由 环路 丢弃 ip route',
 'ipv6/address':'IPv6 地址 128位 十六进制 压缩 还原 零组 双冒号 前导零 网络前缀 接口标识 RFC 5952 4291 ipv6 address /64 /60',
 'acl/filter':'ACL 访问控制 访问列表 顺序匹配 permit deny 隐含拒绝 入方向 出方向 in out 通配符 wildcard host any ip access-group 规则 优先级 标准 扩展 防火墙',
 'intervlan/svi':'跨VLAN 三层交换机 SVI interface vlan ip routing 网关 广播隔离 Access 二层 直连 ARP MAC 回程',
 'journey/send':'五层 封装 跨网旅行 端口 IP MAC TCP 数据报 以太网 信号',
 'journey/forward':'五层 跨网旅行 路由器 交换机 TTL MAC 重新封装 逐跳',
 'journey/receive':'五层 解封装 跨网旅行 FCS TCP 字节流 应用读取',
 'email/journey':'电子邮件 Email E-mail 邮箱 发件 收件 SMTP POP3 IMAP MX MIME 附件 USER PASS RETR DELE QUIT STORE FETCH MOVE Seen 已读 缓存 保留 删除 同步 队列 退信 451 550 25 110 143 587 465 993 995 TLS',
 'ftp/transfer':'FTP 文件 传输 上传 下载 控制连接 数据连接 主动 被动 TCP21 TCP20 PASV PORT EPSV EPRT RETR STOR LIST get put dir 125 150 226 权限 425 550 防火墙',
 'http/page':'HTTP HTTPS 网页 网址 URL 浏览器 请求 响应 GET Host 200 404 HTML CSS JavaScript 图片 渲染 DOM 布局 绘制 TCP TLS DOMContentLoaded load Content-Type Content-Length',
 'dhcp/relay':'DHCP 中继 relay ip helper-address giaddr SVI VLAN 跨子网 统一服务器 地址池 广播 单播 DORA 回程 网关',
 'dhcp/lease':'DHCP 自动获取 IP 地址池 租约 续租 T1 T2 再绑定 DORA Discover Offer Request ACK 广播 单播 UDP67 UDP68 租期 过期',
 'dns/resolve':'DNS 域名解析 递归 迭代 根服务器 顶级域 权威 缓存 TTL A AAAA NS QNAME RD RA 地址 查询',
 'tcp/congestion':'TCP Reno 拥塞控制 慢开始 慢启动 拥塞避免 快重传 快恢复 快速恢复 三个重复ACK cwnd rwnd ssthresh FlightSize RTT RTO 门限 AIMD',
 'tcp/flow':'TCP 滑动窗口 流量控制 接收窗口 rwnd 发送窗口 缓存 应用读取 零窗口 窗口探测 persist 接收能力 通告 丢失 ACK SND.UNA SND.NXT',
 'tcp/reliable':'TCP 可靠传输 字节流 序号 Seq ACK Ack 累计确认 RTO 超时重传 退避 数据丢失 ACK丢失 去重 重复数据 乱序 缺口 缓存 SND.UNA SND.NXT RCV.NXT',
 'tcp/teardown':'TCP 四次挥手 释放连接 FIN ACK 半关闭 CLOSE-WAIT LAST-ACK FIN-WAIT-1 FIN-WAIT-2 TIME_WAIT TIME-WAIT 2MSL MSL 最后确认 重传 主动关闭 合并',
 'tcp/handshake':'TCP 三次握手 连接建立 SYN ACK Seq Ack 初始序号 ISN SYN-SENT SYN-RECEIVED ESTABLISHED 重传 丢失 回绕 32位',
 'endpoints/ports':'端口 socket 套接字 复用 分用 多路复用 通信端点 TCP UDP 源端口 目的端口 四元组 五元组 80 53 临时端口 监听',
 'datagram/fragment':'IPv4 分片 重组 MTU DF MF Identification Offset 偏移 乱序 丢片 字节 ICMP 取整',
 'routing/ospf':'OSPF 链路状态 LSA LSDB SPF Dijkstra 最短路径树 Cost 累计 代价 Hello Full 邻居 Area0 区域 RouterID 泛洪 地图 故障 恢复 等价 路由 2911 八台 备用支路',
 'routing/rip-campus':'RIP 校园 多路由器 三层 2911 路由接口 备用 多路径 距离矢量 邻居 故障 断线 恢复 收敛 毒性逆转 逐轮 路由表 GigabitEthernet',
 'routing/rip':'RIP RIPv2 动态路由 距离矢量 跳数 邻居 学习 收敛 更新 组播 224.0.0.9 UDP520 直连 C R network no-auto-summary',
 'nat/dynamic':'动态NAT 地址池 一对一 分配 回收 释放 老化 耗尽 复用 pool 无overload 转换表 资源',
 'nat/static':'静态NAT 一对一 IP 地址转换 外网访问 服务器 公网 私有 inside outside local global 目的 源 返回路由',
 'nat/pat':'NAT PAT NAPT 端口 复用 地址转换 私有 公网 overload Inside local global 转换表 回包 共享 家庭网络',
 'icmp/trace':'TTL ICMP traceroute tracert 路径 逐跳 探路 星号 Time Exceeded Echo Reply UDP Port Unreachable ping',
 'routing/static':'静态路由 往返 去程 回程 下一跳 ping ICMP Echo Request Reply ip route 直连',
 'routing/lookup':'路由表 最长前缀 匹配 下一跳 默认路由 LPM CIDR 查表 静态路由',
 'arp/spoofing':'ARP 攻击 欺骗 缓存污染 断网 中间人 MITM DAI 动态ARP检测 HTTPS TLS 防护',
 'arp/resolution':'ARP 地址解析 缓存 广播 单播 IP MAC 下一跳 网关 通讯录',
 'twisted/wiring':'T568A T568B RJ45 直通 交叉',
 'twisted/crimp':'RJ45 8P8C 压线钳 制作网线',
 'twisted/tester':'测线仪 开路 短路 错接 拆对',
 'twisted/signal':'差分 共模 双绞线 抗干扰',
 'fiber/global-map':'全球 海底光缆 分布 地图 海缆',
 'fiber/sea-structure':'海底光缆 铠装 组成',
 'fiber/sea-laying':'海底光缆 铺设 铺缆船',
 'radio/satellite':'Starlink 星链 卫星 实拍 V2 Mini',
 'radio/starlink':'Starlink 星链 低轨 网关 激光',
 'radio/aviation':'Starlink 星链 飞机 航空 Wi-Fi 微信',
 'radio/propagation':'Wi-Fi WiFi 无线 传播',
 'radio/interference':'Wi-Fi WiFi 无线 遮挡 干扰',
 'ethernet/frame':'MAC 帧头 FCS 封装 解封装 MTU',
 'ethernet/crc':'CRC 检错 校验 异或 模2 除法',
 'switching/learning':'MAC 地址表 交换机 学习 泛洪 转发',
 'vlan/isolation':'VLAN Trunk 802.1Q Access 广播域 隔离 标签 native allowed SVI',
 'stp/tree':'STP 生成树 根桥 BPDU 环路 广播风暴 阻塞 冗余 收敛 故障恢复',
 'etherchannel/bundle':'链路聚合 EtherChannel Port-channel Po1 LACP 哈希 负载分担 带宽 active passive mode on 冗余',
 'ipv4/address':'IPv4 IP地址 点分十进制 二进制 位权 32位 8位',
 'ipv4/mask':'IPv4 子网掩码 CIDR 前缀 网络位 主机位',
 'ipv4/and':'IPv4 按位与 AND 网络地址 计算 151.188.5.42 192.168.10.108',
 'ipv4/same-network':'IPv4 同网判断 本地 远端 发送端 子网掩码',
 'ipv4/range':'IPv4 网络地址 广播地址 可用主机 范围 首尾',
 'ipv4/division':'IPv4 子网划分 借位 主机数 地址规划 切割 容量',
 'ipv4/gateway':'IPv4 默认网关 下一跳 路由口 三层交换 ping'
};
const descriptions:Record<string,string>={'twisted/signal':'两根线一起受干扰，为什么还能听清？','switching/learning':'跟着三次送信，看懂交换机怎样认路。'};
const normalize=(value:string)=>value.toLowerCase().replace(/[\s\u3000]+/g,'');
export const catalogLessons:CatalogLesson[]=catalogTopics.flatMap(topic=>topic.info.lessons.map(lesson=>{
 const key=`${topic.id}/${lesson.id}`,story=lessonStories[key];
 const description=descriptions[key]??story?.title??lesson.title;
 return {key,layer:topic.layer,topic:topic.id,topicTitle:topic.info.title,title:lesson.title,description,
  href:`#/${['physical','datalink','network','transport','application'][topic.layer]}/${key}`,
  searchText:normalize([lesson.title,description,story?.lead,layers[topic.layer].name,topic.info.title,aliases[key]].join(' '))};
}));
export function searchCatalog(query:string){
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean).map(normalize);
 return terms.length?catalogLessons.filter(lesson=>terms.every(term=>lesson.searchText.includes(term))):[];
}
export function validCatalogSelection(value:unknown):CatalogSelection{
 const candidate=value as Partial<CatalogSelection>|null;
 const layer=Number.isInteger(candidate?.layer)&&candidate!.layer!>=0&&candidate!.layer!<layers.length?candidate!.layer!:0;
 const topics=catalogTopics.filter(topic=>topic.layer===layer);
 return {layer,topic:topics.find(topic=>topic.id===candidate?.topic)?.id??topics[0]?.id??''};
}
