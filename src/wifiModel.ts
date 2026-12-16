export type WifiConfig={scan:'passive'|'active';available:boolean;password:boolean;dhcp:boolean;wan:boolean;dns:boolean};
export const WIFI_DEFAULT:WifiConfig={scan:'passive',available:true,password:true,dhcp:true,wan:true,dns:true};
export const WIFI_PRESETS:{id:string;name:string;patch:Partial<WifiConfig>}[]=[
 {id:'normal',name:'正常：从找热点到打开网页',patch:{}},
 {id:'active',name:'主动扫描：手机先问一声',patch:{scan:'active'}},
 {id:'unavailable',name:'找不到：热点不在可用范围',patch:{available:false}},
 {id:'password',name:'连不上：Wi-Fi 密码不一致',patch:{password:false}},
 {id:'dhcp',name:'已连接，但拿不到 IP',patch:{dhcp:false}},
 {id:'wan',name:'Wi-Fi 已连接，外网断了',patch:{wan:false}},
 {id:'dns',name:'地址有了，域名却查不到',patch:{dns:false}}
];
export function wifiPreset(id:string):WifiConfig{const p=WIFI_PRESETS.find(p=>p.id===id);if(!p)throw Error('未知 Wi-Fi 场景');return {...WIFI_DEFAULT,...p.patch};}
export type WifiState={found:boolean;selected:boolean;authenticated:boolean;associated:boolean;keyStage:number;secure:boolean;offer:boolean;lease:boolean;ip:string;gateway:string;dns:string;gatewayMac:boolean;resolved:string;tcp:boolean;tls:boolean;response:boolean;page:boolean;status:'pending'|'success'|'no-hotspot'|'bad-password'|'no-address'|'no-wan'|'no-dns';phone:string};
export type WifiMotion={kind:'wave'|'frame'|'timer'|'render';path:'air'|'uplink'|'dns'|'web';reverse?:boolean;label:string;drop?:boolean;protected?:boolean};
export type WifiStep={key:string;chapter:string;title:string;body:string;cue:string;layer:string;before:WifiState;after:WifiState;config:WifiConfig;motion?:WifiMotion};
export function wifiFrame(s:WifiStep,p:number){return p>=1?s.after:s.before;}
export function wifiRun(config:WifiConfig):WifiStep[]{
 if(!['passive','active'].includes(config.scan)||['available','password','dhcp','wan','dns'].some(k=>typeof config[k as keyof WifiConfig]!=='boolean'))throw Error('请选择有效的扫描方式与实验条件。');
 const c={...config},steps:WifiStep[]=[];let state:WifiState={found:false,selected:false,authenticated:false,associated:false,keyStage:0,secure:false,offer:false,lease:false,ip:'',gateway:'',dns:'',gatewayMac:false,resolved:'',tcp:false,tls:false,response:false,page:false,status:'pending',phone:'Wi-Fi 已打开'};
 const add=(key:string,chapter:string,title:string,body:string,cue:string,layer:string,motion?:WifiMotion,patch:Partial<WifiState>={})=>{const before={...state};state={...state,...patch};steps.push({key,chapter,title,body,cue,layer,motion,config:c,before,after:{...state}});};
 const air=(label:string,reverse=false,protectedFrame=false):WifiMotion=>({kind:'frame',path:'air',reverse,label,protected:protectedFrame});
 const fail=(key:string,chapter:string,title:string,body:string,status:WifiState['status'],phone:string)=>{add(key,chapter,title,body,'只修复当前故障，再从头验证；不要跳过前面的条件。','分层排障',{kind:'timer',path:'air',label:'等待 / 判断失败'},{status,phone});return steps;};
 add('intro','① 找到无线网络','小安进教室，手机还没有 IP 地址','小安打开手机 Wi-Fi，想访问 https://learn.example。先找附近的无线网络，再取得通信资格与地址配置，最后才访问网站。本例关闭蜂窝数据回退，避免“Wi-Fi 坏了但手机偷偷改走移动网络”。','Wi-Fi 是接入附近局域网的方式，不是互联网本身。','跨层路线');
 add('roles','① 找到无线网络','一个盒子里，有几个不同岗位','家用无线路由器把 AP、局域网交换、IP 路由、NAT 和 DHCP 等功能放在同一盒子里。左侧天线处理无线接入，右侧 WAN 接口通向上游网络。独立 AP 不一定同时承担网关或 DHCP 服务。','同一个设备外壳，不代表所有工作都属于同一层。','物理层 / 数据链路层 / 网络层');
 if(c.scan==='active')add('probe','① 找到无线网络','主动扫描：手机先问“附近有谁？”','手机在可用信道发送 Probe Request，符合条件的 AP 可以回复。实际扫描会结合被动监听和主动探测，受频段、法规、设备策略影响；并非所有信道都允许随意主动发送。','扫描阶段不需要先有可用的 IP 地址。','物理层 + 数据链路层',{kind:'wave',path:'air',label:'Probe Request'});
 add('scan','① 找到无线网络',c.scan==='active'?'AP 回复自己的网络信息':'被动扫描：听见 AP 的“招牌广播”',c.scan==='active'?'Probe Response 带来网络名称、能力和安全方式。手机据此更新可用网络列表；这一步不是给手机分配 IP。':'AP 周期发送 Beacon，手机在信道上监听。帧里可以携带 SSID、能力和安全信息；本例广播网络名称，手机收到后才出现 Classroom-WiFi。','SSID 是网络名；BSSID 标识某个基本服务集，通常使用 AP 无线接口的 MAC 地址。','物理层 + 数据链路层',{kind:'wave',path:'air',reverse:true,label:c.scan==='active'?'Probe Response':'Beacon · Classroom-WiFi',drop:!c.available},c.available?{found:true,phone:'发现 Classroom-WiFi'}:{});
 if(!c.available)return fail('scan-failed','① 找到无线网络','没有听到招牌，先查无线条件','本场景目标热点不可达，手机尚未发现它。实际应检查热点电源、覆盖、双方支持的频段与信道；不是先去修改 DNS，也不能凭信号图标推断外网是否正常。','no-hotspot','未发现目标热点');
 add('select','① 找到无线网络','选中 Classroom-WiFi，输入课堂密码','小安选择正确 SSID，输入示例密码 ClassWifi2026!。手机与 AP 需要匹配安全方式。本故事使用 WPA2-Personal / AES-CCMP，便于对应课程和 Packet Tracer；密码只在本机用于派生密钥，不把明文密码作为“通行证”发出去。','网络名不是密码；同名热点也不自动证明是可信网络。','数据链路层',undefined,{selected:true,phone:'正在连接…'});
 add('auth-request','② 建立关联','先打招呼：802.11 认证请求','本例 WPA2-Personal 先进行 Open System authentication。这个名称容易误解：它是基本的 802.11 管理交换，不是在这里核对 Wi-Fi 密码，更不代表选择了无密码开放网络。','管理帧先把接入流程建立起来，密码相关的安全验证还在后面。','数据链路层',air('802.11 Authentication 请求'));
 add('auth-response','② 建立关联','AP 回应：基本管理交换通过','AP 返回成功的认证响应。手机还没有完成关联，也没有获得可发送普通业务数据的安全连接；更没有从这个响应中获得 IP 地址。','此处的“认证”不是后面的 WPA2 密钥验证。','数据链路层',air('Authentication 响应',true),{authenticated:true});
 add('assoc-request','② 建立关联','申请关联：告诉 AP 自己支持什么','手机发出 Association Request，报告相关能力和所选安全参数。可把它理解为申请加入这处无线接入点的服务范围。','扫描发现了热点，不等于 AP 已经接纳这个手机。','数据链路层',air('Association Request'));
 add('assoc-response','② 建立关联','AP 接纳关联，仍需通过安全验证','AP 返回 Association Response 并分配关联标识。现在有了关联记录，但本例受控数据通道尚未放行，不能立刻发 DHCP 或普通网页数据。','关联成功 ≠ WPA2 验证完成 ≠ 获得 IP。','数据链路层',air('Association Response',true),{associated:true,phone:'关联成功，验证中'});
 add('key-1','③ 建立无线安全','第 1 封：AP 给出本次随机数','WPA2 四次密钥握手开始。AP 发来随机数 ANonce；手机结合自己的随机数、双方地址和已有密钥材料，计算本次会话使用的密钥。','这是 EAPOL-Key 密钥握手，不是 TCP 三次握手。','数据链路层',air('密钥握手 1 / 4',true),{keyStage:1});
 add('key-2','③ 建立无线安全','第 2 封：手机提交校验信息','手机回复 SNonce 和消息完整性校验信息。AP 使用自己的密钥材料验证；双方输入的密码不一致时无法通过本例的校验。空中不直接发送明文 Wi-Fi 密码或成对主密钥。','两端证明能得到一致的密钥材料，不是让 AP 读取输入框。','数据链路层',air('密钥握手 2 / 4'),{keyStage:2});
 if(!c.password)return fail('key-failed','③ 建立无线安全','密码不同，安全通道没有建立','本例在第 2 封消息校验处发现不一致，省略后续重试后显示验证失败。此前的关联记录不能授权普通业务数据。修正 Wi-Fi 密码和安全方式，再重新连接。','bad-password','密码验证失败');
 add('key-3','③ 建立无线安全','第 3 封：AP 发送受保护的密钥信息','AP 的第 3 封消息带有完整性保护及受保护的组密钥等信息，手机验证并按协议处理密钥。本图仅示意消息方向与阶段，不展示密码学计算和安装细节。','Wi-Fi 的链路保护范围是手机到 AP；它不等同于网站的 HTTPS。','数据链路层',air('密钥握手 3 / 4',true),{keyStage:3});
 add('key-4','③ 建立无线安全','第 4 封：确认完成，可以传业务数据','手机返回最后确认；本例在 AP 收到并完成安全处理后，才标记无线数据通道可用。后续 DHCP、ARP 和 IP 数据可通过受保护的无线链路传输。','安全状态在动作完成后才变绿；这是教学上汇总的完成时刻。','数据链路层',air('密钥握手 4 / 4'),{keyStage:4,secure:true,phone:'Wi-Fi 已连接'});
 add('need-ip','④ 获取网络配置','连上 Wi-Fi 了，为什么还没有地址？','无线接入解决的是怎样进入局域网。手机首次加入这个 IPv4 网络，还需知道自己的地址、掩码、默认网关和 DNS。这里由同一盒子里的 DHCP 服务提供。','DHCP 是应用层协议，用 UDP 承载；AP 本身并非天然的地址分配服务器。','应用层 DHCP / 运输层 UDP');
 add('discover','④ 获取网络配置','发现：谁能给我一套地址？','手机发送 DHCPDISCOVER，初始示例使用 0.0.0.0:68 → 255.255.255.255:67。广播用于寻找本地 DHCP 服务，不需要先拥有可用的单播 IP。','广播的目的地址，不代表无线电波本身只向某一个方向传播。','应用层 DHCP',air('DHCP Discover',false,true));
 if(!c.dhcp)return fail('dhcp-failed','④ 获取网络配置','无线已连好，地址却一直没拿到','本场景关闭 DHCP 服务，因此没有 Offer；手机仍保持无线安全连接，但缺少本例所需的 IPv4 配置。真实系统可能重试或采用其他地址机制，本图不强行为所有手机填入 169.254 地址。','no-address','Wi-Fi 已连接 · 无 IP');
 add('offer','④ 获取网络配置','提供：这套配置可以给你','DHCP 服务提供 192.168.10.100/24，网关 192.168.10.1，DNS 203.0.113.53。此时只是 Offer，手机还不能把提议当作已确认的租约。','注意手机的“当前 IP”仍为空。','应用层 DHCP',air('DHCP Offer',true,true),{offer:true});
 add('request','④ 获取网络配置','请求：我选这份地址提议','手机广播 DHCPREQUEST，说明选定的服务器与所请求的地址。当前只有一个 DHCP 服务，仍保留这一步以说明选择与确认不是同一件事。','DHCP Request 不是 WPA2 密钥握手，也不是 TCP ACK。','应用层 DHCP',air('DHCP Request',false,true));
 add('dhcp-ack','④ 获取网络配置','确认：租约获准，参数收到了','DHCPACK 到达手机，租约和配置参数得到确认。本例接下来单列应用配置与地址冲突检查，避免在 Offer 时就展示手机已经能上网。','ACK 这个词在不同协议中含义不同，要看它属于哪一层。','应用层 DHCP',air('DHCP ACK',true,true),{lease:true});
 add('configure','④ 获取网络配置','检查并使用地址，记录网关和 DNS','本例省略地址冲突检测报文，设定检查通过，手机应用 192.168.10.100/24、网关 192.168.10.1、DNS 203.0.113.53。租约需要按规则续租，详见 DHCP 独立动画。','现在只证明配置已取得，尚未证明互联网或 DNS 可用。','主机网络配置',undefined,{ip:'192.168.10.100',gateway:'192.168.10.1',dns:'203.0.113.53',phone:'Wi-Fi 已连接 · 已有 IP'});
 add('url','⑤ 走向外部网络','输入网址：先准备查询域名','浏览器要访问 learn.example。本例首次访问，没有 DNS 缓存；配置的 DNS 服务器位于本地 /24 之外，因此手机需要把查询发给默认网关继续转发。','有缓存时可能省略查询；这里固定使用首次访问情境。','应用层 DNS / 网络层选路');
 add('arp-request','⑤ 走向外部网络','先在局域网里问：网关的 MAC 是什么？','手机广播 ARP 请求，寻找 192.168.10.1 的链路地址。它需要的是本地下一跳的 MAC，不是在 Wi-Fi 局域网里广播寻找远端网站的 MAC。','IP 决定跨网目的地，本跳的帧还要交给正确的接收设备。','链路地址解析',air('ARP：谁是 192.168.10.1？',false,true));
 add('arp-reply','⑤ 走向外部网络','网关回复，手机记住本地下一跳','无线路由器的 LAN 网关接口返回 ARP 响应，手机记录网关的 MAC。本例没有 ARP 缓存，所以展示这一来一回。','AP 接入角色与网关路由角色位于同一盒子，图中仍分开标注。','链路地址解析',air('ARP：网关 MAC 回复',true,true),{gatewayMac:true});
 add('dns-air','⑤ 走向外部网络','DNS 查询先穿过无线这一跳','手机把 DNS 查询交给网关，在空中用 802.11 数据帧承载。普通 AP 在无线与有线分布系统间桥接；本例同盒网关继续处理 IP 路由与 NAT。AP 不是把每个收到的单播都无条件广播的集线器。','无线帧与以太网帧格式不同；IP 数据可以跨不同链路继续传输。','802.11 数据帧 / IP / DNS',air('DNS 查询 · 空中一跳',false,true));
 add('dns-wan','⑤ 走向外部网络','网关从 WAN 发出查询','示例家用网关把私有源地址转换为 WAN 地址 203.0.113.2，再由已配置的上游网络转发到 DNS 服务器。NAT 不是 Wi-Fi 的必需组成部分；这里是典型 IPv4 家庭路由场景。','WAN 这段有线链路与手机的无线信号强弱是两回事。','网络层路由 / NAT',{kind:'frame',path:'dns',label:'发往 DNS 203.0.113.53',drop:!c.wan});
 if(!c.wan)return fail('wan-failed','⑤ 走向外部网络','手机与 AP 连着，但出口断了','DNS 查询在本例断开的 WAN 出口受阻。手机仍有 Wi-Fi 安全连接和 IP 地址，不能因“满格”就判定能够上网；先查 WAN、上游与路由，再考虑更高层服务。','no-wan','Wi-Fi 已连接 · 无外网');
 if(!c.dns)return fail('dns-failed','⑤ 走向外部网络','外送查询已发生，DNS 却没有响应','本例 WAN 正常、指定 DNS 服务无响应。无线连接与地址配置不需要因此清空；手机无法得到 learn.example 的地址。实际排障还要用对照测试确认，不要把所有网页打不开都归咎于 DNS。','no-dns','Wi-Fi 已连接 · DNS 失败');
 add('dns-answer','⑤ 走向外部网络','DNS 把网站地址交回网关','DNS 返回 learn.example → 198.51.100.20，答复先经过外网和网关。此时手机尚未收到无线回送，不能提前把网站地址写入手机记录。','DNS 提供名字到地址的结果，不负责传回网页正文。','应用层 DNS',{kind:'frame',path:'dns',reverse:true,label:'DNS 答复：198.51.100.20'});
 add('dns-receive','⑤ 走向外部网络','答复抵达手机，才知道网站 IP','网关按已有转换状态处理回程，AP 经受保护的无线链路把答复送到手机。现在才记录网站 IP；随后可以开始连接该服务器。','每一跳都有自己的链路封装，并非同一个无线帧一路飞到网站。','数据链路层 → 应用层',air('DNS 答复回到手机',true,true),{resolved:'198.51.100.20'});
 add('tcp','⑥ 网页终于出现','先建立到网站的 TCP 连接','本例使用 HTTPS over TCP，客户端与网站完成 TCP 三次握手。本幕把三次交换压缩成一个往返过程，细节见 TCP 专题；这套握手发生在主机与网站之间，不是刚才手机与 AP 的四次密钥握手。','实际 HTTP/3 使用 QUIC/UDP；本故事固定一种清晰路径。','运输层 TCP',{kind:'frame',path:'web',label:'TCP 三次握手 · 汇总'},{tcp:true});
 add('tls','⑥ 网页终于出现','HTTPS 再建立端到端保护','浏览器验证服务器证书并完成 TLS 握手，本例设定成功。Wi-Fi 加密保护手机到 AP 的无线链路；HTTPS 的 TLS 则保护浏览器到网站的内容，这两层保护可以同时存在。','这里把 TLS 多次交换汇总显示，不把 Wi-Fi 密码交给网站。','应用通信保护 TLS',{kind:'frame',path:'web',reverse:true,label:'TLS 建立 · 汇总'},{tls:true});
 add('http','⑥ 网页终于出现','浏览器请求网页，沿网络发出去','HTTP 请求通过已建立的 TLS/TCP 连接发送。无线段使用链路保护，网关继续转发，HTTPS 内容不会因为经过自家 AP 就自动变成明文。','请求发出还不等于浏览器已经收到网页。','应用层 HTTP',{kind:'frame',path:'web',label:'HTTPS 网页请求',protected:true});
 add('reply','⑥ 网页终于出现','网页内容沿原有连接返回','服务器响应经上游、网关、AP 返回手机。本例汇总一次成功响应，省略多资源请求、丢包与缓存细节；内容收到之后，还要由浏览器解析渲染。','收到响应与屏幕绘制是两个时刻。','应用层响应 / 各层承载',{kind:'frame',path:'web',reverse:true,label:'HTTPS 网页响应',protected:true},{response:true});
 add('render','⑥ 网页终于出现','浏览器解析，屏幕终于显示课堂网页','手机收到响应后，浏览器完成本例简化的解析与绘制，出现“网络课堂”。从寻找热点到网页出现，物理、链路、网络、运输和应用层各有工作。','只有到这里，本故事才确认这次网页访问成功。','应用层 / 浏览器渲染',{kind:'render',path:'air',label:'解析与绘制'},{page:true,phone:'网络课堂 · 已加载'});
 add('modern','⑦ 回看与拓展','换成新 Wi-Fi，不能把流程全都照搬','本故事的密钥过程特指 WPA2-Personal。WPA3-Personal 使用 SAE，认证阶段与此不同，关联后仍有四次密钥握手。企业网还可能使用 802.1X/EAP，访客网可能另需网页门户登录；它们不能全部简写为“输入同一种密码”。','Wi-Fi 6/7 是代际能力，WPA2/3 是安全方案；“5 GHz Wi-Fi”不是“5G 蜂窝”。','标准与安全方案');
 add('finish','⑦ 回看与拓展','用四个问题检查能否上网','先问看不看得到热点，再问安全连接是否建立、地址配置是否齐全，最后检查网关、外网、DNS 与网站服务。手机状态文案因系统而异，本课用四个状态灯把这些条件分别展示。','接入 Wi-Fi 与成功访问网站之间，还有一整条跨层链路。','分层排障',undefined,{status:'success'});
 return steps;
}
export function wifiStoryRun():WifiStep[]{
 const pick=(id:string,keys:string[],chapter:string)=>{const r=wifiRun(wifiPreset(id));return keys.map(k=>{const s=r.find(v=>v.key===k);if(!s)throw Error('分镜缺失 '+id+'/'+k);return {...s,key:id+'-'+k,chapter,title:chapter.slice(2)+' · '+s.title};});};
 return [...wifiRun(WIFI_DEFAULT),...pick('active',['probe','scan'],'⑧ 对照：手机主动寻找'),...pick('password',['key-2','key-failed'],'⑨ 对照：密码错误'),...pick('dhcp',['discover','dhcp-failed'],'⑩ 对照：无地址'),...pick('wan',['dns-wan','wan-failed'],'⑪ 对照：外网断开'),...pick('dns',['dns-failed'],'⑫ 对照：域名查询失败')];
}
