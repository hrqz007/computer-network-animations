export type DhcpPreset='journey'|'renew'|'rebind'|'expire'|'offers';
export type DhcpConfig={preset:DhcpPreset;lease:120|240};
export const DHCP_DEFAULT:DhcpConfig={preset:'journey',lease:120};
export const DHCP_IP='192.168.10.100',DHCP_B_IP='192.168.10.150',DHCP_A='192.168.10.2',DHCP_B='192.168.10.3';
export type DhcpPhase='INIT'|'SELECTING'|'REQUESTING'|'BOUND'|'RENEWING'|'REBINDING';
export type DhcpPacket={kind:'DISCOVER'|'OFFER'|'REQUEST'|'ACK';from:'client'|'a'|'b';to:'client'|'a'|'all';broadcast:boolean;src:string;dst:string;ciaddr:string;yiaddr:string;requested?:string;serverId?:string;xid:string;lost?:boolean};
type Act={type:'phase';value:DhcpPhase}|{type:'offer';server:'a'|'b'}|{type:'binding'}|{type:'ack'}|{type:'verify'}|{type:'online';value:boolean}|{type:'request-time'};
export type DhcpStep={key:string;title:string;body:string;cue:string;chapter:string;packet?:DhcpPacket;enter?:Act[];done?:Act[];wait?:number;dora?:number};
export type DhcpRun={config:DhcpConfig;steps:DhcpStep[]};
const ZERO='0.0.0.0',BROAD='255.255.255.255';
export function dhcpRun(config:DhcpConfig=DHCP_DEFAULT):DhcpRun{
 if(!['journey','renew','rebind','expire','offers'].includes(config.preset)||![120,240].includes(config.lease))throw new Error('DHCP 教学参数无效');
 const steps:DhcpStep[]=[],L=config.lease,T1=L/2,T2=L*7/8;
 const add=(key:string,title:string,body:string,cue:string,chapter:string,extra:Partial<DhcpStep>={})=>steps.push({key,title,body,cue,chapter,...extra});
 const initial=(kind:DhcpPacket['kind'],server:'a'|'b'='a'):DhcpPacket=>({kind,from:kind==='DISCOVER'||kind==='REQUEST'?'client':server,to:kind==='DISCOVER'||kind==='REQUEST'?'all':'client',broadcast:true,src:kind==='DISCOVER'||kind==='REQUEST'?ZERO:server==='a'?DHCP_A:DHCP_B,dst:BROAD,ciaddr:ZERO,yiaddr:kind==='OFFER'||kind==='ACK'?server==='a'?DHCP_IP:DHCP_B_IP:ZERO,...(kind==='REQUEST'?{requested:DHCP_IP,serverId:DHCP_A}:kind==='OFFER'||kind==='ACK'?{serverId:server==='a'?DHCP_A:DHCP_B}:{}),xid:'0xA001'});
 const request=(broadcast:boolean,xid:string,lost=false):DhcpPacket=>({kind:'REQUEST',from:'client',to:broadcast?'all':'a',broadcast,src:DHCP_IP,dst:broadcast?BROAD:DHCP_A,ciaddr:DHCP_IP,yiaddr:ZERO,xid,lost});
 const ack=(xid:string):DhcpPacket=>({kind:'ACK',from:'a',to:'client',broadcast:false,src:DHCP_A,dst:DHCP_IP,ciaddr:DHCP_IP,yiaddr:DHCP_IP,serverId:DHCP_A,xid});
 const c='第一章 · 新同学领取网络配置';
 add('intro','小安刚连上网，还没有自己的地址','网线接通或 Wi-Fi 连上，只说明接入了网络。小安的电脑还需要 IP 地址、子网掩码、默认网关和 DNS 等参数，才能按配置通信。','DHCP 给本机配置；DNS 则帮你查询网站名字。',c);
 add('desk','先认识地址柜台和号码池','DHCP 服务器像地址管理员，把可分配地址放进地址池。服务器、网关、DNS 的固定地址应排除，不能又发给客户端造成冲突。','本例池 A 从 .100 开始；同一局域网，不经过中继。',c);
 add('empty','空白证件：先别乱填一个地址','客户端还没有可用 IPv4 地址，也不知道 DHCP 服务器在哪。此时可以用 0.0.0.0 作为源地址，向本地网络发送初始化请求。','0.0.0.0 是此处未配置的源地址，不是领到的地址。',c);
 add('discover-card','第一张信：谁能给我一份网络配置？','这就是 DHCPDISCOVER，中文叫发现。电脑带上事务标识和客户端身份信息，让服务端知道是谁在申请，便于之后匹配回复。','发现不是向 DNS 查询，也不是向互联网所有电脑喊话。',c,{dora:1});
 add('discover','DISCOVER 出发：向本地网络广播','小安广播“有地址管理员吗？”本例源 IP 为 0.0.0.0，目的 IP 为 255.255.255.255；交换机在本 VLAN 转发广播，普通路由不会直接把它传遍网络。','客户端 UDP 68 → 服务器 UDP 67。',c,{dora:1,packet:initial('DISCOVER'),enter:[{type:'phase',value:'SELECTING'}]});
 add('pool-pick','柜台挑号码：这张 .100 可以提供','服务器按地址池、排除范围和已有租约挑选候选地址。动画采用 .100 作为本次建议，不表示所有 DHCP 都按最小号码顺序分配。','候选号码是提议，客户端还没有正式启用它。',c,{dora:2});
 add('offer','OFFER 回来：我可以提供 .100','服务器 A 发回 DHCPOFFER，带上候选地址、服务器标识和配置参数。本例客户端设置广播标志，因此这次 OFFER 采用广播送回。','提供不等于确认；实际 OFFER 不一定总是广播。',c,{dora:2,packet:initial('OFFER'),done:[{type:'offer',server:'a'}]});
 add('offer-not-use','把建议放桌上，还不能贴进本机设置','小安现在看到一份提供，但尚未完成选择和确认。不能把 OFFER 一到达，就演成电脑已经持有有效租约并开始上网。','可用地址仍为空，候选卡片与正式配置分开显示。',c,{dora:2});
 if(config.preset==='offers'){
  add('offer-b','第二个柜台也发来一份提供','服务器 B 使用不重叠的另一段地址池，提供 .150。客户端可以收集多个 OFFER，再按自己的策略选择一个；不是必须选择先到者。','多个独立服务端不能随便使用重叠地址池。',c,{dora:2,packet:initial('OFFER','b'),done:[{type:'offer',server:'b'}]});
  add('choose','两张卡片摆出来，本次选择柜台 A','本动画明确设定选择服务器 A 的 .100。另一份 .150 仍然只是未被选择的提供；客户端不能把两份建议都当作同一接口的生效地址。','选择策略是教学设定，不是 DHCP 的统一排序规则。',c,{dora:3});
 }
 add('request-card','第三张信：我选择 A 提供的 .100','小安准备 DHCPREQUEST，写明请求的地址 .100 和选中的服务器 A。广播这份选择，让提供过地址的其他服务端也能知道结果。','REQUEST 在这里既申请选中的地址，也宣布选中了谁。',c,{dora:3});
 add('request','REQUEST 广播：请 A 正式确认','客户端仍从 0.0.0.0 向 255.255.255.255 发送。报文含请求地址选项 .100 和服务器标识 .2；未选中的服务器看到后可撤回自己的提议。','此时还没拿到 ACK，不能把 .100 当作源 IP 使用。',c,{dora:3,packet:initial('REQUEST'),enter:[{type:'phase',value:'REQUESTING'},{type:'request-time'}],done:[{type:'binding'}]});
 add('server-commit','A 做好租约登记，再准备确认','A 处理了发给自己的选择，建立本例租约绑定，准备把最终配置交给客户端。服务器已登记，不等于客户端已经收到那封确认信。','服务端记录与客户端获知，是两个不同的时刻。',c,{dora:4});
 add('ack','ACK 送达：这份配置正式确认给你','DHCPACK 从 A 发回，本例初次确认仍为广播。客户端核对事务与身份后，才接受地址、掩码、网关、DNS 和租约参数。','ACK 是应用层 DHCP 确认，不是 TCP 确认。',c,{dora:4,packet:initial('ACK'),done:[{type:'ack'}]});
 add('verify','启用前检查：有没有别人占着这个地址？','客户端还应做地址冲突检测，本例用 ARP 检测示意并设定没有冲突。若发现冲突，应报告 DHCPDECLINE 并重新申请，不能强行使用。','本幕末尾完成检查，下一幕才把配置标成可使用。',c,{done:[{type:'verify'}]});
 add('bound','四张信齐了，网络配置卡亮起来','IP .100、掩码 /24、默认网关 .1 和 DNS .53 现在可以使用。网关负责去其他网络，DNS 负责域名查询，DHCP 负责把这些参数交给你。','获得配置不代表外网、DNS 或网站一定正常。',c);
 add('dora-recap','按四句台词，复述 DORA','发现：谁能分配？提供：我可给你 .100。请求：我选择 A 的 .100。确认：同意，带着这些参数使用。这是本节演示的首次获取成功流程。','D → O → R → A，不要把提供与确认合成一步。',c);
 add('lease-card','地址是租来的，证件上写着截止时间',`本例租期 ${L} 秒，T1=${T1} 秒、T2=${T2} 秒。租期限制使用期限，不是数据流量额度；不等于每隔 ${L} 秒必然换一个 IP。`,'T1/T2 是相对于本轮租期起点的时间，不是逐段相加。','第二章 · 续租与计时');
 if(config.preset==='journey'||config.preset==='renew'||config.preset==='offers'){
  const c2='第二章 · 向原柜台续租';
  add('wait-t1','用到一半，续租提醒响起来',`教学时钟走到 T1=${T1} 秒。电脑开始尝试续租，但当前租约还没过期，所以仍可按已获取的配置通信。`,'本例 T1 为租期 50%，不是租约到期。',c2,{wait:T1});
  add('renew-plan','认识原柜台了，直接单播问它','客户端已经知道服务器 A 的地址，也已持有 .100。续租不必重新从 DISCOVER 开始；准备向原服务器单播 DHCPREQUEST。','这次 REQUEST 与首次选择时的广播 REQUEST 不同。',c2);
  add('renew-request','续租 REQUEST：我还想继续使用 .100','电脑从现用地址 .100 单播到 A 的 .2，ciaddr 填自己的现用地址。本阶段不携带首次选择用的请求地址选项和服务器标识选项。','知道原服务器的目的 IP，不等于要携带 Server Identifier 选项。',c2,{packet:request(false,'0xA002'),enter:[{type:'request-time'}],done:[{type:'binding'}]});
  add('renew-wait','请求到了柜台，但旧截止时间还没变','服务器处理续租并准备确认。客户端在收到匹配的 ACK 之前，仍按原租约的到期时间判断，不能因为自己发出 REQUEST 就自动延长。','只有请求，没有确认，不等于续租成功。',c2);
  add('renew-ack','续租 ACK：可以继续使用同一个地址',`匹配的 DHCPACK 单播回 .100。客户端采用新租期 ${L} 秒，重新设置 T1/T2 与截止时间；本例继续使用原地址，不重新跑四步。`,'收到有效 ACK 后，续租状态才回到 BOUND。',c2,{packet:ack('0xA002'),done:[{type:'ack'}]});
  add('renewed','新一轮证件，号码没变，截止时间延后','续租成功后，还是 .100，但租约时间已经更新。本模型忽略报文飞行时延，收到 ACK 的时刻与本次 REQUEST 的发出时刻使用同一教学时间。','地址延续和租约更新，是两件可以同时发生的事。',c2);
 }
 if(config.preset==='journey'||config.preset==='expire'||config.preset==='rebind'){
  const c3=config.preset==='journey'?'第三章 · 下一轮遇到柜台失联':'第二章 · 续租失联的另一种结局';
  add('offline','这轮遇到故障：DHCP 柜台暂时失联','只让 DHCP 服务不可达，局域网、网关和其他业务仍在。本轮租约有效期间，客户端仍能按原配置通信，不会立刻失去已租地址。','服务端故障不等于现有租约瞬间被撤销。',c3,{done:[{type:'online',value:false}]});
  add('fail-t1','又到 T1，先向原服务器尝试续租',`本轮租期走到 ${T1} 秒，客户端进入 RENEWING。它先找原服务器，本例这次无法收到回应，租约剩余时间仍在继续减少。`,'到 T1 开始尝试，不能直接跳到“地址失效”。',c3,{wait:T1});
  add('fail-request','单播请求发出了，却没有等到回答','这份续租 REQUEST 的目的地还是 A。故障让它无法被服务器处理；客户端无法靠“我已经发过请求”来延长自己的租约。','实际系统会按规则重试；此处合并展示等待过程。',c3,{packet:request(false,'0xA003',true),enter:[{type:'request-time'}]});
  add('wait-t2','再等等，到 T2 改成向大家求助',`时间从本轮 ${T1} 秒走到 ${T2} 秒，进入 REBINDING。剩余 ${L-T2} 秒租期内仍可使用原地址，但求助范围不再只限原服务器。`,'T2 默认约为租期 87.5%，不是再等一个 87.5%。',c3,{wait:T2-T1});
  if(config.preset==='rebind')add('server-back','这时原柜台恢复，仍保留租约记录','服务器 A 恢复可达，并保有本例地址池与租约记录。再绑定广播可由有权确认该地址的服务器处理，本例由恢复的 A 回答。','不是任意陌生服务器都能随意确认原地址。',c3,{done:[{type:'online',value:true}]});
  add('rebind-request','再绑定 REQUEST：谁能延长这份租约？','客户端广播 DHCPREQUEST，源 IP 仍是有效的 .100，ciaddr 仍填 .100。它没有点名某台服务器的选项；这不是重新发送 DISCOVER。','首次 REQUEST、T1 REQUEST、T2 REQUEST 的用途与字段不同。',c3,{packet:request(true,'0xA004',config.preset!=='rebind'),enter:[{type:'request-time'}],done:config.preset==='rebind'?[{type:'binding'}]:[]});
  if(config.preset==='rebind'){
   add('rebind-ack','广播求助，也能收到单播确认','恢复的 A 确认现用地址，并单播 ACK 到客户端 ciaddr 指明的 .100。客户端收到匹配确认，建立新租期并返回 BOUND。','请求是广播，不代表回应也必须是广播。',c3,{packet:ack('0xA004'),done:[{type:'ack'}]});
   add('rebound','赶在到期前续上了，继续使用原地址','再绑定成功后，旧截止时间被新的租约替代，电脑继续使用 .100。若本次仍无确认，就必须继续等待并在最终到期时停止使用旧地址。','T2 扩大求助范围，最终仍要等有效 ACK。',c3);
  }else{
   add('wait-expiry','最后一点租期也用完了','本例后续重试都没有收到确认。教学时钟走到租约截止点，客户端必须停止使用这份到期地址，不能继续拿旧 IP 正常发业务数据。','暂停动画时计时也暂停；到期边界才撤下配置卡。',c3,{wait:L-T2});
   add('expired','旧证件盖上过期章，回到未初始化','客户端回到 INIT，旧租约不能再使用。某些系统可能另行选择 IPv4 链路本地地址，但那不是 DHCP 分配成功，也不是所有系统的统一行为。','这里不把 169.254 地址演成 DHCP 的“备用分配”。',c3);
   add('rediscover','重新发现：开启下一次申请','客户端重新从 0.0.0.0 发出 DISCOVER，尝试获取新的配置。图中故障尚未解除，所以不凭空补一个成功结果；将来可能获得原地址，也可能换地址。','到期后的重新初始化，与到期前的续租不同。',c3,{packet:{...initial('DISCOVER'),xid:'0xA005',lost:true},enter:[{type:'phase',value:'SELECTING'}]});
  }
 }
 add('recap','给同桌讲清楚：领地址，续时间','首次获取看发现、提供、请求、确认；续租看原服务器的 ACK；T2 扩大求助；到期仍未确认就停止用旧地址。地址池、配置参数和租约各有职责。','四步是本例首次获取流程，不代表每次续租都跑四步。','回顾');
 return {config:{...config},steps};
}
export function dhcpFrame(run:DhcpRun,index:number,p:number){
 if(!Number.isFinite(index)||!Number.isFinite(p))throw new Error('动画位置无效');
 index=Math.max(0,Math.min(run.steps.length-1,Math.floor(index)));const q=Math.max(0,Math.min(1,p)),L=run.config.lease;
 let now=0,phase:DhcpPhase='INIT',online=true,verified=false,requestTime=0,binding=false,offerBReleased=false;
 let lease:{start:number;end:number;t1:number;t2:number}|null=null;
 const offers:('a'|'b')[]=[],sent:string[]=[],received:string[]=[],lost:string[]=[];
 let confirmations=0;
 const apply=(a:Act)=>{
  if(a.type==='phase')phase=a.value;
  if(a.type==='offer')offers.push(a.server);
  if(a.type==='request-time')requestTime=now;
  if(a.type==='binding'){binding=true;offerBReleased=offers.includes('b');}
  if(a.type==='online')online=a.value;
  if(a.type==='verify')verified=true;
  if(a.type==='ack'){lease={start:requestTime,end:requestTime+L,t1:requestTime+L/2,t2:requestTime+L*7/8};phase='BOUND';confirmations++;}
 };
 for(let i=0;i<=index;i++){
  const s=run.steps[i],done=i<index||q===1;
  for(const a of s.enter??[])apply(a);
  if(s.packet)sent.push(s.key);
  if(s.wait){now+=s.wait*(i<index?1:q);if(lease){const l=lease as {start:number;end:number;t1:number;t2:number};if(now>=l.end){phase='INIT';verified=false;}else if(now>=l.t2)phase='REBINDING';else if(now>=l.t1)phase='RENEWING';}}
  if(!done)continue;
  if(s.packet)(s.packet.lost?lost:received).push(s.key);
  for(const a of s.done??[])apply(a);
 }
 const currentLease=lease as {start:number;end:number;t1:number;t2:number}|null;
 const remaining=currentLease?Math.max(0,currentLease.end-now):0,usable=!!currentLease&&verified&&remaining>0;
 return {current:run.steps[index],q,now,phase:phase as DhcpPhase,online,offers,binding,offerBReleased,lease:currentLease,remaining,usable,verified,ip:usable?DHCP_IP:'',confirmations,sent,received,lost};
}
