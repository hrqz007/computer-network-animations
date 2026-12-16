import {internetChecksum} from './linkModel';
export type IvPreset='story'|'ready'|'no-routing'|'no-svi20'|'down20'|'no-gateway-a'|'no-gateway-b'|'wrong-mask'|'same-vlan';
export const IV_PRESETS:readonly [IvPreset,string][]=[['story','完整故事：从不通到互通'],['ready','配置齐全：再走一遍'],['no-routing','漏开 ip routing'],['no-svi20','没有 VLAN 20 的 SVI'],['down20','VLAN 20 没有活动端口'],['no-gateway-a','A 没有默认网关'],['no-gateway-b','B 没有回程网关'],['wrong-mask','A 把 /24 错填成 /16'],['same-vlan','同 VLAN：只走二层']];
export const IV_HOSTS={a:{name:'小安 A',ip:'192.168.10.10',mac:'02:00:00:00:10:0A',vlan:10,port:'Fa0/1'},c:{name:'同班 C',ip:'192.168.10.11',mac:'02:00:00:00:10:0B',vlan:10,port:'Fa0/2'},b:{name:'小白 B',ip:'192.168.20.20',mac:'02:00:00:00:20:14',vlan:20,port:'Fa0/3'},d:{name:'同班 D',ip:'192.168.20.21',mac:'02:00:00:00:20:15',vlan:20,port:'Fa0/4'}} as const;
export const IV_GW={10:{ip:'192.168.10.1',mac:'02:00:00:00:10:01'},20:{ip:'192.168.20.1',mac:'02:00:00:00:20:01'}};
export type IvNode='a'|'b'|'c'|'d'|'v10'|'v20'|'core';
export type IvConfig={svi10:boolean;svi20:boolean;routing:boolean;active20:boolean;gatewayA:boolean;gatewayB:boolean;wideMask:boolean};
export const IV_READY:IvConfig={svi10:true,svi20:true,routing:true,active20:true,gatewayA:true,gatewayB:true,wideMask:false};
export function ivConfig(preset:IvPreset):IvConfig{
 const c={...IV_READY};if(preset==='no-routing')c.routing=false;if(preset==='no-svi20')c.svi20=false;if(preset==='down20')c.active20=false;if(preset==='no-gateway-a')c.gatewayA=false;if(preset==='no-gateway-b')c.gatewayB=false;if(preset==='wrong-mask')c.wideMask=true;
 if(preset==='same-vlan')Object.assign(c,{svi10:false,svi20:false,routing:false});return c;
}
export function ivSviState(c:IvConfig,vlan:10|20){return !(vlan===10?c.svi10:c.svi20)?'未配置':vlan===20&&!c.active20?'down':'up/up';}
export function ivRoutes(c:IvConfig){return c.routing?([10,20] as const).filter(v=>ivSviState(c,v)==='up/up').map(v=>({network:'192.168.'+v+'.0/24',via:'Vlan'+v,kind:'C'})):[];}
export type IvPacket={kind:'ARP'|'ICMP';label:string;vlan:10|20;srcMac:string;dstMac:string;srcIP:string;dstIP:string;ttl:number|null;checksum:number|null;wrapped:boolean;direction:'request'|'reply';ipBytes:number[]};
export function ivEcho(direction:'request'|'reply',vlan:10|20,routed=false,target:'b'|'c'='b'):IvPacket{
 const a=IV_HOSTS.a,b=IV_HOSTS[target],source=direction==='request'?a:b,dest=direction==='request'?b:a,ttl=routed?63:64;
 const ip=[0x45,0,0,36,0x10,0x20,0,0,ttl,1,0,0,...source.ip.split('.').map(Number),...dest.ip.split('.').map(Number)];
 const checksum=internetChecksum(ip);ip[10]=checksum>>>8;ip[11]=checksum&255;
 const srcMac=routed?IV_GW[vlan].mac:source.mac,dstMac=routed?dest.mac:target==='c'?dest.mac:IV_GW[vlan].mac;
 return {kind:'ICMP',label:direction==='request'?'Echo Request':'Echo Reply',vlan,srcMac,dstMac,srcIP:source.ip,dstIP:dest.ip,ttl,checksum,wrapped:true,direction,ipBytes:ip};
}
const arp=(vlan:10|20,srcIP:string,srcMac:string,dstIP:string,dstMac='FF:FF:FF:FF:FF:FF',reply=false):IvPacket=>({kind:'ARP',label:reply?'ARP Reply':'ARP Request',vlan,srcIP,srcMac,dstIP,dstMac,ttl:null,checksum:null,wrapped:true,direction:reply?'reply':'request',ipBytes:[]});
export type IvArp={owner:'A'|'B'|'C'|'MLS';vlan:10|20;ip:string;mac:string};
export type IvMac={vlan:10|20;mac:string;port:string};
export type IvState={config:IvConfig;arp:IvArp[];mac:IvMac[];packet:IvPacket|null;requestArrived:boolean;replyArrived:boolean;status:'working'|'blocked'|'success';focus:IvNode;phase:string};
export type IvStep={key:string;chapter:string;title:string;body:string;cue:string;before:IvState;after:IvState;motion:'look'|'flight'|'broadcast'|'configure'|'unwrap'|'wrap'|'lookup'|'ttl'|'block'|'reset';from?:IvNode;to?:IvNode;targets?:IvNode[];command?:string};
export type IvRun={preset:IvPreset;steps:IvStep[]};
const copy=(s:IvState):IvState=>({...s,config:{...s.config},arp:s.arp.map(a=>({...a})),mac:s.mac.map(m=>({...m})),packet:s.packet?{...s.packet,ipBytes:[...s.packet.ipBytes]}:null});
export function interVlanRun(preset:IvPreset='story'):IvRun{
 let state:IvState={config:preset==='story'?{...IV_READY,svi10:false,svi20:false,routing:false}:ivConfig(preset),arp:[],mac:[],packet:null,requestArrived:false,replyArrived:false,status:'working',focus:'a',phase:'先看任务'};
 const steps:IvStep[]=[];let chapter='认识两个班级';
 function add(key:string,title:string,body:string,cue:string,changes:Partial<IvState>={},motion:IvStep['motion']='look',extra:Partial<Pick<IvStep,'from'|'to'|'targets'|'command'>>={}){const before=copy(state);state=copy({...state,...changes,phase:chapter});steps.push({key,chapter,title,body,cue,before,after:copy(state),motion,...extra});}
 function learn(owner:IvArp['owner'],vlan:10|20,ip:string,mac:string){return [...state.arp.filter(a=>!(a.owner===owner&&a.ip===ip&&a.vlan===vlan)),{owner,vlan,ip,mac}];}
 const a=IV_HOSTS.a,b=IV_HOSTS.b,c=IV_HOSTS.c,gw10=IV_GW[10],gw20=IV_GW[20];
 const macA={vlan:10 as const,mac:a.mac,port:a.port},macB={vlan:20 as const,mac:b.mac,port:b.port};
 add('meet','同一台设备，两个班级','A、C 的接入口属于 VLAN 10；B、D 属于 VLAN 20。今天 A 想 ping B：同在一个机箱上，为什么还要找网关？','一台三层交换机，四台主机；每个班级一个独立广播域。');
 add('roles','VLAN 是班级，SVI 是这个班的网关窗口','VLAN 本身是二层广播域。SVI 是设备上的三层逻辑接口，可以给该 VLAN 提供网关；它不是新插上的一根线，也不是另一台路由器。','机箱有三层能力，不代表配置前就自动跨 VLAN 转发。',{focus:'core'});
 if(preset==='story'){
  chapter='只靠二层，为什么不通';
  add('before-mask','A 先按 /24 判断：B 在另一个子网','192.168.10.10/24 和 192.168.20.20/24 网络号不同。A 应先交给已设置的网关 192.168.10.1，而不是直接广播寻找 B。','主机按自己的 IP 与掩码判断，不靠识别 VLAN 编号。',{focus:'a'});
  add('before-arp','先问本班：谁是 192.168.10.1？','A 的 ARP 缓存为空，所以发出 ARP 请求，目的 MAC 为广播。此时机箱仅做二层交换，尚未配置 VLAN 10 的 SVI。','ARP 想找的是网关，不是远端主机。',{packet:arp(10,a.ip,a.mac,gw10.ip)},'look');
  add('before-broadcast','广播只在蓝色班级里传递','帧从 Fa0/1 进入，归属 VLAN 10。它可转到同 VLAN 的 C；不会从 VLAN 20 的 Fa0/3、Fa0/4 发出，也不从入端口返回 A。','红色班级没有收到这份广播。',{mac:[macA],focus:'v10'},'broadcast',{from:'a',targets:['c']});
  add('before-fail','没有网关窗口，谁也不能替它回答','C 不是 192.168.10.1。SVI 还不存在，所以 A 无法取得网关 MAC，也就无法封装这次远端数据帧。动画概括了 ARP 等待与重试。','只把线连在一起、只划 VLAN，都不等于已经有三层转发。',{status:'blocked'},'block');
  chapter='打开两扇 SVI 窗口';
  add('reset','暂停失败尝试，开始配置','这是课堂实验重新开始：清空本次演示缓存和消息记录。VLAN 与四个 Access 接口的分组保留，接下来在同一台三层交换机上配置两个 SVI。','时间重置，不是协议把失败的帧倒放。',{arp:[],mac:[],packet:null,status:'working',focus:'core'},'reset');
  add('access','先把门牌分清：Access 口属于哪个 VLAN','Fa0/1、Fa0/2 归 VLAN 10；Fa0/3、Fa0/4 归 VLAN 20。主机端的普通以太网帧不带 802.1Q 标签，交换机根据入口配置知道所属 VLAN。','本主线都是 Access 链路，无需 Trunk 也能演示 SVI 路由。',{},'configure',{command:'vlan 10 / vlan 20\ninterface range fa0/1-2\n switchport mode access\n switchport access vlan 10'});
  add('svi10','为蓝色班级设置 SVI 10','在 interface vlan 10 配置 192.168.10.1/24 并 no shutdown。这个逻辑接口代表三层交换机在 VLAN 10 中的网关身份。','IP 写在 interface vlan 10 上，不写到每个二层接入口。',{config:{...state.config,svi10:true},focus:'v10'},'configure',{command:'interface vlan 10\n ip address 192.168.10.1 255.255.255.0\n no shutdown'});
  add('svi20','为红色班级设置 SVI 20','同样配置 interface vlan 20，地址为 192.168.20.1/24。这是同一台机箱的另一扇逻辑窗口，为另一个子网提供网关。','每个主机使用自己子网里的网关地址。',{config:{...state.config,svi20:true},focus:'v20'},'configure',{command:'interface vlan 20\n ip address 192.168.20.1 255.255.255.0\n no shutdown'});
  add('up','写了 no shutdown，还要检查 up/up','本例两个 VLAN 都已创建，各有活动且处于转发状态的成员端口，所以两个 SVI 都可用。只配一个 SVI 名字或只写 no shutdown，不保证线路协议已经 up。','配置状态和实际可用状态要分开看。',{focus:'core'},'lookup',{command:'show ip interface brief\nshow vlan brief'});
  add('enable-routing','打开跨网转发：ip routing','两个 SVI 各自能拥有地址，还需要启用 IP 路由功能，设备才按路由表在两个子网间转发本例数据。','能 ping 到自己的 SVI，不等于跨 VLAN 一定能通。',{config:{...state.config,routing:true}},'configure',{command:'ip routing'});
  add('connected','两个直连网段出现在路由表中','有效 SVI 对应本机直接连接的网段：192.168.10.0/24 经 Vlan10，192.168.20.0/24 经 Vlan20。它们不需要再用静态路由绕向自己的 SVI。','同一台设备上的直连网段，本例无需 RIP、OSPF 或静态路由。',{},'lookup',{command:'show ip route'});
  add('host-gateways','两端主机都要知道自己的出口','A、C 的网关为 192.168.10.1；B、D 的网关为 192.168.20.1。只设置 A 的网关可能让请求过去，却让 B 的回复找不到回程。','ping 是往返验证；请求到达和回复返回是两件事。',{focus:'a'},'configure',{command:'PC A/C：/24，Gateway 192.168.10.1\nPC B/D：/24，Gateway 192.168.20.1'});
 }
 if(preset==='same-vlan'){
  chapter='同班通信，只走二层';
  add('local-check','把目标换成同班 C','A 和 C 都在 192.168.10.0/24，端口也都在 VLAN 10。A 直接查 C 的 MAC，无需找网关；本对照没有启用 SVI 路由。','本地通信，不代表先交给默认网关。',{packet:arp(10,a.ip,a.mac,c.ip)});
  add('local-arp','ARP 广播仍只在 VLAN 10','A 询问 192.168.10.11，C 收到请求。红色 VLAN 20 不会收到。','广播边界与刚才完全一样。',{mac:[macA]},'broadcast',{from:'a',targets:['c']});
  add('local-answer','C 回答自己的 MAC','C 向 A 单播 ARP 回复；交换机从 C 的源 MAC 学到 Fa0/2。','ARP 缓存保存 IP→MAC；交换表保存 VLAN+MAC→端口。',{packet:arp(10,c.ip,c.mac,a.ip,a.mac,true),arp:learn('C',10,a.ip,a.mac)},'look');
  add('local-learn','A 收到回答，记住 C','A 的 ARP 表加入 C 的地址，之后可以直接封装发往 C 的帧。','SVI 未配置也不妨碍正常同 VLAN 二层通信。',{arp:learn('A',10,c.ip,c.mac),mac:[macA,{vlan:10,mac:c.mac,port:c.port}]},'flight',{from:'c',to:'a'});
  add('local-frame','目的 MAC 直接写 C','这次 IP 目标和二层下一跳都是 C。交换机按 MAC 表选 Fa0/2。','TTL 初始为 64，二层交换不会减少它。',{packet:ivEcho('request',10,false,'c')});
  add('local-request','C 收到 Echo Request','帧在 VLAN 10 内转交，源 MAC 仍是 A，目的 MAC 仍是 C。','同 VLAN 转发不是 VLAN 10 → SVI → VLAN 10 的路由。',{requestArrived:true,focus:'c'},'flight',{from:'a',to:'c'});
  add('local-reply','C 直接回复 A','C 已从前面的 ARP 交互知道 A 的地址，生成新的 Echo Reply；回包初始 TTL 也是 64。','回复是新报文，不能把原请求箭头直接倒放。',{packet:ivEcho('reply',10,false,'c')});
  add('local-success','A 收到回复，同班通信成功','往返都只走二层交换。网关配置没有参与此次交付，两个方向的 TTL 都没有因交换而递减。','同 VLAN 走二层；不同子网经网关走三层。',{replyArrived:true,status:'success',focus:'a'},'flight',{from:'c',to:'a'});
  return {preset,steps};
 }
 chapter='去程：先找本 VLAN 的网关';
 add('decide','A 再做一次同网判断','目标 B 为 192.168.20.20。'+(state.config.wideMask?'错误的 /16 让 A 认为目标就在本地链路。':'正确的 /24 让 A 判断目标位于远端子网。'),'主机依据自己的掩码做判断，不会自动得知对方属于哪个 VLAN。',{focus:'a'});
 if(!state.config.gatewayA){add('no-gateway','A 没有网关，也没有可用远端路由','本例 A 只知道本地 /24，没有默认网关或额外主机路由，无法为远端 B 确定下一跳，不能开始远端数据发送。','本次没有去往网关的 ARP，也没有发送 ICMP 请求帧。',{status:'blocked'},'block');return {preset,steps};}
 if(state.config.wideMask){
  add('wrong-arp','错误掩码，让 A 在本班寻找 B','A 广播询问 192.168.20.20 的 MAC。广播仍只在 VLAN 10，B 在 VLAN 20，听不到。SVI 不把这份 ARP 请求转播到另一班。','本实验显式关闭 Proxy ARP，避免代理回答掩盖掩码错误。',{packet:arp(10,a.ip,a.mac,b.ip),mac:[macA]},'broadcast',{from:'a',targets:['c','v10']});
  add('wrong-fail','网关已经配置，仍然没被选中','A 因 /16 错把目标判为本地，所以没有走默认网关。动画概括等待；ARP 无回答，不能发送本次 ICMP 数据帧。','同一个 IP 网段并不会自动跨越 VLAN 的二层边界。',{status:'blocked'},'block');return {preset,steps};
 }
 add('ask-gateway','ARP 查的是 192.168.10.1','A 缓存为空，先构造广播 ARP 请求。源 MAC 是 A，目标 IP 是自己的网关 192.168.10.1。','IP 数据要去 B，但此刻 ARP 的目标是网关。',{packet:arp(10,a.ip,a.mac,gw10.ip)});
 add('gateway-broadcast','蓝色广播到达 C 与 SVI 10','C 听见但不是目标，不回答。SVI 10 在 VLAN 10 中拥有被查询的 IP，所以它可以回答；B、D 没有收到这份广播。','蓝色广播没有穿过路由功能。',{mac:[macA],focus:'v10'},'broadcast',{from:'a',targets:['c','v10']});
 add('gateway-prepare','SVI 10 认领网关地址','SVI 10 处理发给自己的 ARP 请求，并记录发送者 A 的 IP/MAC。准备以网关身份给 A 回答。','三层交换机的 ARP 表与 MAC 表是两张不同的表。',{arp:learn('MLS',10,a.ip,a.mac),packet:arp(10,gw10.ip,gw10.mac,a.ip,a.mac,true)});
 add('gateway-reply','A 收到网关的 MAC','ARP 单播回复到达 A，A 把 192.168.10.1 → GW10 的 MAC 写进缓存。','在途时还不能提前把回复记进 A 的 ARP 表。',{arp:learn('A',10,gw10.ip,gw10.mac),focus:'a'},'flight',{from:'v10',to:'a'});
 add('request-envelope','外层交网关，内层仍写 B','A 构造 ICMP Echo Request。IP：A → B；MAC：A → SVI10。同一份报文的两层地址各负其责。','不是把目的 IP 改成网关，也不是把目的 MAC 写成远端 B。',{packet:ivEcho('request',10)});
 add('request-in','请求到达三层交换机的 SVI 10','设备确认帧属于 VLAN 10、目的 MAC 是本 VLAN 的网关身份，开始处理其中的 IP 数据报。','进入 Fa0/1 是物理入口；Vlan10 是逻辑三层入口。',{focus:'v10'},'flight',{from:'a',to:'v10'});
 if(!state.config.routing){add('routing-off','能找得到网关，却没有开启跨网转发','两个 SVI 可以拥有本地 IP 身份，但本例 no ip routing，不对这份发往 B 的数据做三层转发。','不要用“能 ping 自己的网关”代替跨 VLAN 测试。',{status:'blocked',focus:'core'},'block',{command:'configure terminal\nip routing'});return {preset,steps};}
 chapter='机箱内部：查路由，换信封';
 add('remove-old','拆去 VLAN 10 这一程的帧包装','三层转发取出 IP 数据报，旧源/目的 MAC 和 FCS 不会作为本例下一帧的外层地址继续使用。','不需要在应用层重新写一条消息。',{packet:{...state.packet!,wrapped:false},focus:'core'},'unwrap');
 const routes=ivRoutes(state.config);
 add('route-lookup','查目的 IP，寻找 192.168.20.0/24','按目的 192.168.20.20 查路由表。'+(routes.some(r=>r.via==='Vlan20')?'命中直连路由，出接口是 Vlan20，下一跳就是目的主机 B。':'当前没有可用的 Vlan20 直连路由；本模型也没有其他路由。'),'不是把蓝色广播搬进红色班级。',{},'lookup',{command:'show ip route'});
 if(!routes.some(r=>r.via==='Vlan20')){add('no-route',preset==='down20'?'SVI 写好了，但线路协议没有起来':'缺少 VLAN 20 的三层出口',preset==='down20'?'本对照拔掉 VLAN 20 的所有活动成员链路，且没有其他有效成员，因此 SVI20 线路协议 down、直连路由不可用。':'本对照没有配置 SVI20。VLAN20 的二层分组存在，并不自动产生该子网的三层直连路由。','本请求不能转发到 B；可能产生的不可达通知在这里不展开。',{status:'blocked'},'block',{command:'show ip interface brief\nshow vlan brief\nshow interfaces status'});return {preset,steps};}
 add('ttl','跨了一次路由，TTL 64 → 63','转发前 TTL 减 1，IPv4 首部校验和更新。本例无 NAT，源/目的 IP 与 ICMP 内容保持不变。','一个机箱内部完成路由，也会发生一次 TTL 递减。',{packet:{...ivEcho('request',20,true),wrapped:false}},'ttl');
 add('need-b','路由知道去哪一班，还需要 B 的 MAC','出接口已经选定 Vlan20，但三层交换机的 ARP 表还没有 B。它暂存这份待转发数据，并在 VLAN20 发起新的 ARP 查询。','路由表找网段；ARP 表找下一跳 MAC；MAC 表找物理端口。',{focus:'v20'});
 add('ask-b','SVI 20 发起一份新的红色 ARP 请求','发送者 IP 是 192.168.20.1，目标 IP 是 B 的 192.168.20.20。广播发到 VLAN20 的 B、D，不会到 A、C。','这是新生成的 ARP，既不是原蓝色 ARP，也不是原 ICMP 广播。',{packet:arp(20,gw20.ip,gw20.mac,b.ip)},'broadcast',{from:'v20',targets:['b','d']});
 add('b-prepare','B 回答，并认识自己的网关','B 收到针对自己的 ARP 查询，记录发送者 192.168.20.1 的 MAC，再构造单播 ARP 回复。D 不认领 B 的地址。','这样 B 回程时也已有正确网关的 ARP 缓存。',{arp:learn('B',20,gw20.ip,gw20.mac),packet:arp(20,b.ip,b.mac,gw20.ip,gw20.mac,true),focus:'b'});
 add('b-reply','三层交换机学到 B 的位置','回复从 Fa0/3 进入：MAC 表学到 VLAN20 + B-MAC → Fa0/3；ARP 处理得到 B-IP → B-MAC。','两个学习结果分别属于 MAC 表和 ARP 表。',{arp:learn('MLS',20,b.ip,b.mac),mac:[macA,macB],focus:'v20'},'flight',{from:'b',to:'v20'});
 add('new-envelope','为 VLAN 20 装上新的信封','取回暂存的 ICMP 数据报。源 MAC 使用 SVI20 的网关身份，目的 MAC 使用 B；IP 仍是 A → B，TTL 仍是刚更新后的 63。','蓝色帧不是仅改个 VLAN 标签；这里发生了真正的三层转发。',{packet:ivEcho('request',20,true)},'wrap');
 add('request-out','按 MAC 表从 Fa0/3 交给 B','VLAN20 + B-MAC 选中 Fa0/3，把帧送出。本例 Access 端口发出的帧不带 802.1Q 标签；红色只是教学中的 VLAN 归属标记。','逻辑出接口 Vlan20，物理出口 Fa0/3，两种接口名称各有意义。',{focus:'b',requestArrived:true},'flight',{from:'v20',to:'b'});
 chapter='回程：B 也需要自己的网关';
 add('b-reply-decision','B 收到请求，准备一份新回复','B 为本机生成 Echo Reply，目标 IP 换成 A。B 用 /24 判断 A 在远端，需要选择自己 VLAN20 的网关。','请求到达 B，只完成了 ping 的一半。',{packet:null,focus:'b'});
 if(!state.config.gatewayB){add('return-fail','B 没有回程网关，请求到了却回不去','虽然 B 在 ARP 表里见过 SVI20，ARP 记录也不能代替路由。B 没有默认网关或额外远端路由，所以不能选择去 A 的下一跳。','MAC 已知也不能凭空创造回程路由。',{status:'blocked'},'block');return {preset,steps};}
 add('reply-envelope','B 把回复交给 SVI 20','B 使用网关 192.168.20.1，已有对应 ARP 缓存。新报文：IP B → A；MAC B → SVI20；初始 TTL=64。','不要沿用请求剩下的 63 作为新回复的初始 TTL。',{packet:ivEcho('reply',20)});
 add('reply-in','回复进入同一台机箱的红色窗口','Echo Reply 到达 SVI20，准备跨到 VLAN10。没有新增一台外部路由器，仍由同一台三层交换机完成。','网关地址属于接口，两个接口属于同一台设备。',{focus:'v20'},'flight',{from:'b',to:'v20'});
 add('reply-lookup','回程查到 Vlan10，使用已学到的 A','去掉旧帧，查目的 192.168.10.10，命中直连 Vlan10。设备在前面的网关 ARP 请求中已学到 A 的 IP/MAC。','ARP 表和 MAC 表已就绪，不必机械地每包都广播。',{packet:{...state.packet!,wrapped:false},focus:'core'},'lookup');
 add('reply-ttl','回复也要经历一次路由处理','回复的 TTL 从 64 减至 63，更新该回复的 IP 首部校验和。源 IP 仍是 B，目的 IP 仍是 A。','去程、回程分别生成报文，分别计算路由转发。',{packet:{...ivEcho('reply',10,true),wrapped:false}},'ttl');
 add('reply-wrap','从蓝色窗口换上回程信封','新源 MAC 为 SVI10，目的 MAC 为 A；MAC 表选择 VLAN10 的 Fa0/1。','机箱里完成三层查表，出口仍通过二层帧交付。',{packet:ivEcho('reply',10,true),focus:'v10'},'wrap');
 add('success','A 收到 Echo Reply，往返成功','A 收到与本次请求对应的回复，ping 才算完成。这次通信经过了两个广播域，但原来的 ARP 广播并没有被转发穿过去。','广播域仍然隔离，经过路由的单播可以按规则互通。',{replyArrived:true,status:'success',focus:'a'},'flight',{from:'v10',to:'a'});
 add('recap','记住三张表、两种接口、一条边界','路由表选逻辑三层出接口；ARP 表找到下一跳 MAC；MAC 表选择物理二层端口。SVI 提供网关，ip routing 启用转发，VLAN 的广播边界仍然保留。','允许互通不等于已做访问权限控制；限制谁能访问谁，可在后续 ACL 动画中学习。');
 return {preset,steps};
}
export function interVlanFrame(run:IvRun,index:number,progress:number){const i=Math.max(0,Math.min(run.steps.length-1,Math.floor(index))),p=Math.max(0,Math.min(1,progress)),step=run.steps[i];return {step,index:i,p,state:p===1?step.after:step.before};}
