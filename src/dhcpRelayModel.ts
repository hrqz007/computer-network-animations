export type RelayVlan=10|20;
export type RelayClient='a'|'b';
export type RelayNode=RelayClient|'peer10'|'peer20'|'v10'|'v20'|'server';
export const RELAY_SERVER='192.168.30.2';
export const RELAY_CLIENTS={a:{name:'小安',vlan:10,mac:'02:00:00:00:10:0A',xid:'0xA001',ip:'192.168.10.100'},b:{name:'小白',vlan:20,mac:'02:00:00:00:20:0B',xid:'0xB001',ip:'192.168.20.100'}} as const;
export const RELAY_PRESETS=[['story','从广播受阻到两班成功'],['ready','配置齐全：重走 DORA'],['no-helper20','只漏配 VLAN20 中继'],['wrong-helper20','VLAN20 写错服务器'],['server-only','helper 只配在服务器 VLAN'],['no-pool20','服务器缺少 VLAN20 池'],['full-pool20','VLAN20 地址池已用完'],['no-return','服务器没有回程网关'],['no-routing','三层路由未开启']] as const;
export type RelayPreset=typeof RELAY_PRESETS[number][0];
export type RelayConfig={helpers:Record<RelayVlan,string|null>;serverHelper:boolean;routing:boolean;returnRoute:boolean;pool20:'ready'|'missing'|'full'};
export type RelayPacket={kind:'DISCOVER'|'OFFER'|'REQUEST'|'ACK';client:RelayClient;leg:'local-request'|'relay-request'|'server-reply'|'local-reply';src:string;dst:string;sport:67|68;dport:67|68;giaddr:string;yiaddr:string;ciaddr:'0.0.0.0';xid:string;chaddr:string;flags:'0x8000';requested?:string;serverId?:string;hops:number};
export type RelayLease={client:RelayClient;ip:string;gateway:string;mask:string;dns:string;seconds:number};
export type RelayState={config:RelayConfig;clients:Record<RelayClient,{phase:'INIT'|'SELECTING'|'REQUESTING'|'CHECKING'|'BOUND'|'WAITING';offer:string|null;accepted:boolean;usable:boolean}>;leases:RelayLease[];seen:Record<RelayClient,number>;pool:RelayVlan|null;focus:RelayClient;packet:RelayPacket|null;status:string};
export type RelayStep={key:string;chapter:string;title:string;body:string;cue:string;before:RelayState;after:RelayState;motion:'hold'|'broadcast'|'unicast'|'stamp'|'pool'|'config'|'celebrate'|'blocked';from?:RelayNode;to?:RelayNode;targets?:RelayNode[];packet?:RelayPacket;command?:string};
export type RelayRun={preset:RelayPreset;steps:RelayStep[]};
export const relayGateway=(v:RelayVlan)=>`192.168.${v}.1`;
export function relayConfig(preset:RelayPreset):RelayConfig{
 if(!RELAY_PRESETS.some(([p])=>p===preset))throw new Error('无效的 DHCP 中继实验');
 return {helpers:{10:['story','server-only'].includes(preset)?null:RELAY_SERVER,20:['story','server-only','no-helper20'].includes(preset)?null:preset==='wrong-helper20'?'192.168.30.99':RELAY_SERVER},serverHelper:preset==='server-only',routing:preset!=='no-routing',returnRoute:preset!=='no-return',pool20:preset==='no-pool20'?'missing':preset==='full-pool20'?'full':'ready'};
}
export function relayPacket(client:RelayClient,kind:RelayPacket['kind'],leg:RelayPacket['leg'],target=RELAY_SERVER):RelayPacket{
 const c=RELAY_CLIENTS[client],gw=relayGateway(c.vlan),reply=kind==='OFFER'||kind==='ACK';
 return {kind,client,leg,src:leg==='local-request'?'0.0.0.0':leg==='relay-request'?gw:RELAY_SERVER,dst:leg==='local-request'||leg==='local-reply'?'255.255.255.255':leg==='relay-request'?target:gw,sport:leg==='local-request'?68:67,dport:leg==='local-reply'?68:67,giaddr:leg==='local-request'?'0.0.0.0':gw,ciaddr:'0.0.0.0',yiaddr:reply?c.ip:'0.0.0.0',xid:c.xid,chaddr:c.mac,flags:'0x8000',hops:leg==='local-request'?0:1,...(kind==='REQUEST'?{requested:c.ip,serverId:RELAY_SERVER}:reply?{serverId:RELAY_SERVER}:{})};
}
export function relayPool(giaddr:string):RelayVlan|null{return giaddr===relayGateway(10)?10:giaddr===relayGateway(20)?20:null;}
const clone=(s:RelayState):RelayState=>structuredClone(s);
export function dhcpRelayRun(preset:RelayPreset='story'):RelayRun{
 let state:RelayState={config:relayConfig(preset),clients:{a:{phase:'INIT',offer:null,accepted:false,usable:false},b:{phase:'INIT',offer:null,accepted:false,usable:false}},leases:[],seen:{a:0,b:0},pool:null,focus:'a',packet:null,status:'先认识两个班和一个服务中心'};
 const steps:RelayStep[]=[];
 const add=(key:string,chapter:string,title:string,body:string,cue:string,extra:Partial<Pick<RelayStep,'motion'|'from'|'to'|'targets'|'packet'|'command'>>={},done?:(s:RelayState)=>void)=>{const before=clone(state);if(extra.packet)state.packet={...extra.packet};done?.(state);steps.push({key,chapter,title,body,cue,before,after:clone(state),motion:'hold',...extra});};
 const c0='一 · 广播遇到班级边界';
 add('campus',c0,'两间教室，一个地址服务中心','小安在 VLAN10，小白在 VLAN20。学校把唯一的 DHCP 服务器放在 VLAN30：两位同学还没有 IP，怎样去领网络配置？','服务器只有一个网卡，也可以管理多个子网的地址池。');
 add('topology',c0,'三层交换机上，有三个逻辑窗口','三条实线代表三组接入连接。VLAN10、20、30 都有正常工作的 SVI；它们是同一台三层交换机上的逻辑接口，不是三台路由器。','SVI10 = 10.1；SVI20 = 20.1；SVI30 = 30.1（均省略 192.168）。');
 add('pools',c0,'管理员准备两盒不同班级的号码','服务器使用固定地址 192.168.30.2，配置 10 网段和 20 网段两个池。每个池都有自己的掩码和网关，不能把服务器所在的 30 网段号码发给这两班。','正常池从 .100 开始；默认网关应填客户端自己 VLAN 的 .1。');
 if(preset==='story'){
  add('trial-discover',c0,'小安先在本班喊：谁能分配地址？','没有 IP 也能发送初始化 DHCP 广播。交换机把它送给 VLAN10 内的其他成员和本 VLAN 的中继接收接口；小白和服务器所在的 VLAN 听不到。','首次 DISCOVER：0.0.0.0:68 → 255.255.255.255:67。',{motion:'broadcast',from:'a',targets:['peer10','v10'],packet:relayPacket('a','DISCOVER','local-request')},s=>{s.clients.a.phase='SELECTING';});
  add('trial-stop',c0,'有三层网关，广播也不会自动越班','现在还没配置中继。普通 IP 路由不会把这份受限广播转发到 VLAN30。服务器没有收到发现报文，自然无法给出提供。','开了 ip routing，不等于开了 DHCP 中继。',{motion:'blocked'},s=>{s.status='广播停在 VLAN10；服务器未收到';s.clients.a.phase='WAITING';});
  const c1='二 · 给网关安排代办工作';
  add('helper10',c1,'在小安的入口窗口，写下代办地址','进入 interface vlan 10，配置 ip helper-address 192.168.30.2。这告诉中继：本接口收到客户端 DHCP 广播时，向这台服务器代为转送。','命令写在客户端一侧的三层接口；后面的地址是 DHCP 服务器。',{motion:'config',command:'interface vlan 10\nip helper-address 192.168.30.2'},s=>{s.config.helpers[10]=RELAY_SERVER;});
  add('helper20',c1,'小白的窗口，也要单独安排','VLAN20 是另一个广播域，必须在 interface vlan 20 上也配置同一个服务器地址。只给 VLAN10 配置，不能顺便替 VLAN20 办事。','两条 helper 指向同一服务器；不是每个 VLAN 必须放一台服务器。',{motion:'config',command:'interface vlan 20\nip helper-address 192.168.30.2'},s=>{s.config.helpers[20]=RELAY_SERVER;});
  add('reset',c1,'重新申请：清空刚才的等待，重新寄信','这是教学上的重新开始：两台客户端尚无租约。接口、路由、地址池和服务器回程已准备好，现在把每一封信的去路、回路都放慢。','中继负责代送；地址由服务器的地址池分配。',{},s=>{s.clients.a.phase='INIT';s.packet=null;s.status='配置齐全，等待新的发现报文';});
 }
 for(const client of ['a','b'] as const){
  const c=RELAY_CLIENTS[client],v=c.vlan,gw=relayGateway(v),node:RelayNode=v===10?'v10':'v20',peer:RelayNode=v===10?'peer10':'peer20',chapter=client==='a'?'三 · 小安的四封信，走完去路与回路':'四 · 小白再来，怎样领到另一班的地址';
  const act=(suffix:string,title:string,body:string,cue:string,extra:Parameters<typeof add>[5]={},done?:Parameters<typeof add>[6])=>add(`${client}-${suffix}`,chapter,`${c.name} · ${title}`,body,cue,extra,done);
  const fail=(key:string,body:string,cue:string)=>act(key,'这次申请在这里等待',body,cue,{motion:'blocked'},s=>{s.clients[client].phase='WAITING';s.status=`VLAN${v} 未完成：${cue}`;});
  act('start','先拿一张空白申请单',`${c.name}的网卡属于 VLAN${v}。客户端身份为 ${c.mac}，本次事务号 ${c.xid}；服务器需要分清“谁在申请”和“哪一轮申请”。`,'本演示按先后播放两位同学；实际可以同时申请，身份与事务不能混淆。',{},s=>{s.focus=client;s.pool=null;s.packet=null;s.status=`正在观察 VLAN${v}`;});
  act('discover','发现信只在本班广播','DISCOVER 发出时，客户端 IP 仍为 0.0.0.0，giaddr 也为 0。服务器与这个广播域不相邻，不能直接听到。','同 VLAN 的其他电脑会听到广播，但它们不是本次分配服务端。',{motion:'broadcast',from:client,targets:[peer,node],packet:relayPacket(client,'DISCOVER','local-request')},s=>{s.clients[client].phase='SELECTING';});
  if(!state.config.helpers[v]){fail('no-helper',state.config.serverHelper?'helper 配在 VLAN30，无法捕获 VLAN10/20 的客户端广播。应在各客户端所在的 SVI 上配置。':`SVI${v} 上没有 helper。即使其他 VLAN 申请成功，也不能代替本接口的配置。`,`检查 interface vlan ${v} 下的 ip helper-address`);continue;}
  act('stamp','中继盖上“来自哪间教室”的章',`中继把 giaddr 从 0 改为接收接口地址 ${gw}，保留事务号和客户端身份。giaddr 是给服务器看的来源子网线索，不是服务器地址。`,'同一服务器能区分两个池，关键就在这枚不同的 giaddr 印章。',{motion:'stamp',packet:relayPacket(client,'DISCOVER','relay-request',state.config.helpers[v]!)});
  if(!state.config.routing){fail('no-routing','本模型的三层转发尚未启用，去服务器网段的转送条件不成立。helper 不会代替 ip routing、可用 SVI 与可达路径。','先检查三层连通，再检查中继与地址池');continue;}
  if(state.config.helpers[v]!==RELAY_SERVER){fail('wrong-helper',`helper 指向 ${state.config.helpers[v]}，本例该地址没有 DHCP 服务器。信不会自动猜到正确的 ${RELAY_SERVER}。`,'把 helper 的目标改回 192.168.30.2');continue;}
  act('discover-forward','代办员把发现信单播给服务中心',`这是新的中继转送报文：源地址 ${gw}，目的地址 ${RELAY_SERVER}。它经过 VLAN30 到达服务器，原来的广播并没有被打通到所有 VLAN。`,'中继 → 服务器：UDP 67 → 67；本例源 IP 取客户端入口 SVI。',{motion:'unicast',from:node,to:'server',packet:relayPacket(client,'DISCOVER','relay-request')},s=>{s.seen[client]++;});
  act('choose-pool','管理员读印章，找到本班的号码盒',`服务器读到 giaddr=${gw}，按子网匹配 ${v} 网段的地址池。它不凭客户端原来的 0.0.0.0 选池，也不把自己网卡的 30 网段当成客户端网段。`,'地址池名称只是管理员标签；服务器并不是从 IP 包里读到“VLAN 名称”。',{motion:'pool'},s=>{s.pool=relayPool(s.packet!.giaddr);});
  if(v===20&&state.config.pool20!=='ready'){fail('pool-failed',state.config.pool20==='missing'?'服务器收到请求，但没有与 192.168.20.0/24 对应的池。不能拿 VLAN10 的号码来凑数。':'服务器找到 VLAN20 池，但本例可用地址都已被占用，没有可提供的号码。','收到 DISCOVER 不等于一定能发出 OFFER');continue;}
  act('offer-create','写一张“可以提供”的号码卡',`服务器建议 ${c.ip}，yiaddr 填这个候选地址；同时提供 /24 掩码、网关 ${gw}、DNS 192.168.30.2 和租期。此时客户端还不能使用候选地址。`,'OFFER 是提供，不是客户端已经获得了有效配置。',{packet:relayPacket(client,'OFFER','server-reply')});
  if(!state.config.returnRoute){fail('return-failed',`回信目的地是 giaddr=${gw}，不在服务器自己的 30 网段。本例服务器没有默认网关或其他回程路由，所以 OFFER 无法离开。`,'服务器默认网关应为 192.168.30.1');continue;}
  act('offer-back','提供信先单播回中继',`服务器把 OFFER 发往 ${gw} 的 UDP 67，由本地网关 192.168.30.1 帮它送达同一台 MLS 上的目标 SVI。此刻客户端还没收到。`,'服务器 → 中继：67 → 67；不是向整个校园广播。',{motion:'unicast',from:'server',to:node,packet:relayPacket(client,'OFFER','server-reply')});
  act('offer-local','中继在原来的班级交付提供信',`本次客户端明确设置广播标志，因此中继在 VLAN${v} 广播 OFFER，目的 UDP 68。${c.name}核对身份和事务号后，先收好候选卡。`,'回到哪个 VLAN 看 giaddr；谁应接受还要核对事务与身份。',{motion:'broadcast',from:node,targets:[client,peer],packet:relayPacket(client,'OFFER','local-reply')},s=>{s.clients[client].offer=c.ip;});
  act('offer-wait','看见候选卡，正式配置仍是空的','别急着把号码写进网卡！提供与确认是两件事。接下来客户端要宣布自己选中了哪一台服务器、哪一个地址。','看下方证件：候选地址出现，正式可用地址还没亮。');
  act('request','请求信：我选择这台服务器的号码',`客户端仍以 0.0.0.0 广播 REQUEST，携带 Requested IP=${c.ip} 与 Server Identifier=${RELAY_SERVER}。中继又在客户端入口收到它。`,'初次选择的 REQUEST 仍需中继；不能提前用候选 IP 作源地址。',{motion:'broadcast',from:client,targets:[peer,node],packet:relayPacket(client,'REQUEST','local-request')},s=>{s.clients[client].phase='REQUESTING';});
  act('request-stamp','请求信，也要盖同一间教室的章',`客户端发来的新 REQUEST 中 giaddr 仍为 0。中继再次填写 ${gw}；选择的服务器和请求地址选项保持不变。`,'中继并不是只处理 DISCOVER。',{motion:'stamp',packet:relayPacket(client,'REQUEST','relay-request')});
  act('request-forward','把选好的申请单送到服务中心','中继把 REQUEST 单播给指定服务器。服务器收到后，还要检查这份申请是否与地址池、身份和当前可分配状态相符。','到达服务器与客户端收到确认，是两个不同的时刻。',{motion:'unicast',from:node,to:'server',packet:relayPacket(client,'REQUEST','relay-request')},s=>{s.seen[client]++;});
  act('commit','管理员登记租约，再准备确认',`本例检查通过，服务器为 ${c.name} 记录 ${c.ip} 的租约。服务器的账本已经登记，客户端却还在等待 ACK。`,'服务端租约记录 ≠ 客户端已收到配置。',{motion:'pool'},s=>{s.leases.push({client,ip:c.ip,gateway:gw,mask:'255.255.255.0',dns:RELAY_SERVER,seconds:86400});});
  act('ack-back','确认信先回到代办窗口','ACK 同样先单播给 giaddr 指定的中继接口。地址、掩码、默认网关、DNS 和租期都在这份最终配置中。','中继转发服务器的决定，不自己生成另一个地址池。',{motion:'unicast',from:'server',to:node,packet:relayPacket(client,'ACK','server-reply')});
  act('ack-local','确认信终于到达客户端',`中继在 VLAN${v} 广播交付 ACK。${c.name}核对 ${c.xid} 和自己的身份，接受配置；其他普通客户端不会把这封确认当成自己的租约。`,'本例广播标志为 1；真实交付也可能单播，不能一概而论。',{motion:'broadcast',from:node,targets:[client,peer],packet:relayPacket(client,'ACK','local-reply')},s=>{s.clients[client].accepted=true;s.clients[client].phase='CHECKING';});
  act('check','启用前确认：号码没有被别人占用','客户端做地址冲突检查。本演示合并展示这一过程并设定没有冲突；若发现冲突，应报告 DHCPDECLINE 并重新申请。','动作完成后才点亮正式配置；并不在收到 OFFER 时就点亮。',{},s=>{s.clients[client].usable=true;s.clients[client].phase='BOUND';s.status=`${c.name}已获得本 VLAN 配置`;});
  act('bound','本班号码和本班网关，一起装进证件',`${c.name}现在可使用 ${c.ip}/24，默认网关是 ${gw}。DHCP 服务器依然是 192.168.30.2；“找谁领配置”和“日常出网找谁”不是同一个字段。`,'取得租约只证明配置交付成功，不保证互联网或所有业务可达。',{motion:'celebrate'});
 }
 const end='五 · 合上账本，自己说一遍';
 add('compare',end,'同一个服务中心，两份不同的配置卡','比较两位同学的 giaddr、候选地址和网关。成功时，他们都向 192.168.30.2 申请，却分别拿到 10 网段和 20 网段的配置；失败时，未完成的证件保持为空。','helper 决定找哪台服务器；giaddr 帮服务器判断来自哪个子网。',{},s=>{s.status=s.clients.a.usable&&s.clients.b.usable?'两班均成功，广播域仍然隔离':'对照空白证件，定位未完成的环节';});
 add('recap',end,'四种信没有变，多了两段代送的路','发现与请求：本班广播 → 中继单播给服务器。提供与确认：服务器单播给中继 → 原班级交付。代送并没有把三个 VLAN 合并成一个广播域。','DORA 是四类报文；走了多段路，不是变成十二种 DHCP 消息。');
 add('renew-boundary',end,'领到地址以后，回到已有的租约故事','首次申请完成后，客户端已有 IP 和网关。T1 续租通常直接单播 REQUEST 给原服务器，通过正常路由转发；并非每次续租都要重新走广播中继流程。','本节聚焦首次获取；租约、T1/T2 与到期请看上一节 DHCP。');
 return {preset,steps};
}
export function dhcpRelayFrame(run:RelayRun,index:number,p:number){const step=run.steps[Math.max(0,Math.min(run.steps.length-1,index))];return {step,state:p>=1?step.after:step.before,packet:step.packet??step.before.packet};}
