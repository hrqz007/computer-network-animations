import {crc32,internetChecksum} from './linkModel';

export type JourneyPart='send'|'forward'|'receive';
export type JourneyFault='none'|'fcs'|'tcp';
export type JourneyConfig={ttl:number;sourcePort:number;fault:JourneyFault;splitRead:boolean};
export const JOURNEY_DEFAULT:JourneyConfig={ttl:64,sourcePort:49152,fault:'none',splitRead:true};
export const JOURNEY_PAYLOAD='HELLO CAMPUS';
export const JOURNEY_IP={client:'192.168.10.10',server:'192.168.20.80',gateway:'192.168.10.1',r1:'10.0.12.1',r2:'10.0.12.2',serverGateway:'192.168.20.1'};
export const JOURNEY_MAC=['02:00:00:00:10:10','02:00:00:00:10:01','02:00:00:00:12:01','02:00:00:00:12:02','02:00:00:00:20:01','02:00:00:00:20:80'];
const pairs=[[0,1],[2,3],[4,5]] as const;
const u16=(n:number)=>[n>>>8&255,n&255];
const u32=(n:number)=>[n>>>24&255,n>>>16&255,n>>>8&255,n&255];
const ipBytes=(s:string)=>s.split('.').map(Number);
const macBytes=(s:string)=>s.split(':').map(s=>parseInt(s,16));
export const journeyHex=(n:number,width=4)=>n.toString(16).toUpperCase().padStart(width,'0');
export function journeyPacket(hop:number,config:JourneyConfig=JOURNEY_DEFAULT){
 if(!Number.isInteger(hop)||hop<0||hop>2)throw new RangeError('链路编号为 0—2');
 if(!Number.isInteger(config.ttl)||config.ttl<1||config.ttl>255||config.ttl-hop<1)throw new RangeError('TTL 已耗尽，不能在下一条链路创建帧');
 if(!Number.isInteger(config.sourcePort)||config.sourcePort<49152||config.sourcePort>65535)throw new RangeError('本例客户端端口为 49152—65535');
 const payload=Array.from(new TextEncoder().encode(JOURNEY_PAYLOAD));
 const source=ipBytes(JOURNEY_IP.client),destination=ipBytes(JOURNEY_IP.server);
 // Established TCP connection, no options; ACK=7001 acknowledges earlier reverse-direction bytes.
 const tcp=[...u16(config.sourcePort),...u16(5000),...u32(1001),...u32(7001),0x50,0x18,0x10,0,0,0,0,0,...payload];
 const pseudo=[...source,...destination,0,6,...u16(tcp.length)];
 const tcpChecksum=internetChecksum([...pseudo,...tcp]);tcp[16]=tcpChecksum>>>8;tcp[17]=tcpChecksum&255;
 const ip=[0x45,0,...u16(20+tcp.length),0x12,0x34,0x40,0,config.ttl-hop,6,0,0,...source,...destination];
 const ipChecksum=internetChecksum(ip);ip[10]=ipChecksum>>>8;ip[11]=ipChecksum&255;
 const [src,dst]=pairs[hop],sourceMac=JOURNEY_MAC[src],destinationMac=JOURNEY_MAC[dst];
 const frame=[...macBytes(destinationMac),...macBytes(sourceMac),8,0,...ip,...tcp];
 const fcs=crc32(frame),fcsBytes=[fcs&255,fcs>>>8&255,fcs>>>16&255,fcs>>>24&255];
 return {hop,payload,tcp,pseudo,ip,frame,wire:[...frame,...fcsBytes],fcs,tcpChecksum,ipChecksum,sourceMac,destinationMac,ttl:config.ttl-hop};
}
export function journeyReceiveCheck(fault:JourneyFault='none',config:JourneyConfig=JOURNEY_DEFAULT){
 const packet=journeyPacket(2,{...config,ttl:64}),received=[...packet.frame];
 // The second experiment deliberately constructs a valid Ethernet frame containing a damaged TCP segment.
 if(fault!=='none')received[received.length-1]^=1;
 const receivedFcs=fault==='tcp'?crc32(received):packet.fcs;
 const frameOK=crc32(received)===receivedFcs;
 const ipOK=internetChecksum(received.slice(14,34))===0;
 const tcpOK=internetChecksum([...packet.pseudo,...received.slice(34)])===0;
 return {frameOK,ipOK,tcpOK,received,receivedFcs};
}
export type JourneyLevel='app'|'tcp'|'ip'|'frame'|'signal';
export type JourneySnapshot={level:JourneyLevel;hop:number;node:number;ttl:number;frameOK:boolean;ipOK:boolean;tcpOK:boolean;read:number;status:'working'|'dropped'|'delivered'};
export type JourneyMotion='look'|'write'|'wrap'|'unwrap'|'flight'|'signal'|'check'|'ttl'|'read'|'drop';
export type JourneyStep={key:string;title:string;body:string;cue:string;before:JourneySnapshot;after:JourneySnapshot;motion:JourneyMotion;focus:number;from?:number;to?:number};
export type JourneyRun={part:JourneyPart;config:JourneyConfig;steps:JourneyStep[]};
export function journeyRun(part:JourneyPart,options:Partial<JourneyConfig>={}):JourneyRun{
 const config={...JOURNEY_DEFAULT,...options};journeyPacket(0,config);
 // Each small lesson has its own starting point, not a hidden dependency on a previous playback.
 if(part==='receive')config.ttl=64;
 let state:JourneySnapshot={level:part==='send'?'app':'signal',hop:part==='receive'?2:0,node:part==='receive'?5:0,ttl:part==='receive'?62:config.ttl,frameOK:false,ipOK:false,tcpOK:false,read:0,status:'working'};
 const steps:JourneyStep[]=[];
 const add=(key:string,title:string,body:string,cue:string,focus:number,motion:JourneyMotion='look',change:Partial<JourneySnapshot>={},from?:number,to?:number)=>{
  const after={...state,...change};steps.push({key,title,body,cue,focus,motion,before:{...state},after:{...after},from,to});state=after;
 };
 if(part==='send'){
  add('meet','小林有一句话要送到另一栋楼','小林在教学楼电脑上输入 HELLO CAMPUS。另一栋楼有一个课堂消息程序。今天只跟踪这 12 个字节，看它们如何准备出发。','故事主角始终是同一段内容；包裹只是比喻。',4);
  add('ready','先说明：道路和连接已经准备好','两端 IP、掩码、网关和路由已配置；ARP 缓存、交换机 MAC 表已就绪，TCP 已建立。本节不重复演示 DHCP、ARP 与握手。','这是通信中途的一段数据，不是刚开机就跳过所有准备。',4);
  add('write','应用把文字变成字节','HELLO CAMPUS 使用 ASCII 字符，每个字符占一个字节，空格也占一个。应用约定每条消息恰好 12 字节，然后交给 TCP。','H E L L O 空格 C A M P U S，共 12 字节。',4,'write');
  add('ports','先找到两端的程序','本例客户端使用端口 '+config.sourcePort+'，服务器课堂程序使用 TCP 5000。IP 找主机，端口参与识别主机里的通信端点。','5000 是本例约定，不是所有消息服务都用它。',3);
  add('tcp-wrap','TCP 加上运输层信息','给这段字节加上 TCP 首部。首部记录源端口、目的端口、序号与校验和等；课堂模型选用无选项的 20 字节首部。','内容 12 B + TCP 首部 20 B = TCP 段 32 B。',3,'wrap',{level:'tcp'});
  add('sequence','序号标记字节的位置','本段从 Seq=1001 开始，12 个字节占用 1001—1012。接收方连续收到它们后，下一期待序号是 1013。','序号不是信封编号；TCP 面向字节流。',3);
  add('ip-target','网络层看最终目的地址','最终目标是 192.168.20.80。小林的电脑是 192.168.10.10/24；按照本机掩码判断，两者不在同一子网。','IP 写最终服务器，不把目的 IP 换成网关。',2);
  add('ip-wrap','把 TCP 段装入 IPv4 数据报','网络层添加 20 字节 IPv4 首部，写入源 IP、目的 IP、Protocol=6、TTL 和首部校验和。Protocol=6 表示内部载荷交给 TCP。','IP 首部 20 B + TCP 段 32 B = IP 数据报 52 B。',2,'wrap',{level:'ip'});
  add('gateway','第一程先交给默认网关','这次去远端子网，客户端选网关 192.168.10.1 为下一跳。ARP 缓存里已经有 R1 客户端侧接口的 MAC 地址。','最终目的地是服务器；第一程的接收者是 R1。',2);
  add('mac','两张地址标签各司其职','数据链路层准备源 MAC=客户端、目的 MAC=R1 的入口接口。中间虽然经过 S1，目的 MAC 也不是 S1。','交换机帮忙转交；它不是这份 IP 数据的下一跳网关。',1);
  add('frame-wrap','再套上这一程的以太网信封','以太网首部放在前面，FCS 放在末尾。EtherType=0x0800 表示里面是 IPv4；FCS 对当前帧内容做差错检测。','14 B 首部 + 52 B 数据 + 4 B FCS = 70 B。',1,'wrap',{level:'frame'});
  add('not-padding','这次不需要补齐填充','本例以太网载荷是 52 字节，已经超过最小载荷 46 字节，因此不加填充。70 字节从目的 MAC 算到 FCS，不含前导码和帧间隙。','包裹画得大，不代表它真的有图上那么多字节。',1);
  add('signal','网卡把帧送上链路','网卡和物理层把比特编码成适合介质的信号。沿网线传播的是电信号，不是一只真实纸盒；接收端会恢复比特。','下方光点和波形只表达传播，不是具体以太网线码。',0,'signal',{level:'signal'});
  add('first-flight','第一段：电脑送到交换机 S1','信号沿电脑到 S1 的网线前进。目的 MAC 仍是 R1，S1 下一步会查 MAC 表决定从哪个端口送出。','图上的 S1 是二层交换机，R1 才是三层路由器。',0,'flight',{node:1},0,1);
  add('send-summary','现在你能拆出这套包装了吗？','应用内容在最里面，外面依次是 TCP、IPv4 和以太网信息。每一层解决一个不同的问题；物理层负责在介质上发送信号。','下一节重新从客户端发出这一帧开始，专看途中设备。',4);
 }
 if(part==='forward'){
  add('map','跟着同一个包裹走过三段网络','电脑 → S1 → R1 → R2 → S2 → 服务器。两台交换机在各自局域网内转发，两台路由器连接三个 IP 子网。','独立起点：客户端已经完成封装，准备发出第一帧。',2);
  add('first-label','先记住两层地址','初始 IP 目的地址为服务器 192.168.20.80；第一段的目的 MAC 为 R1 的入口。端口仍是 '+config.sourcePort+' → 5000。','最终目的 IP 与当前下一跳 MAC，不是同一种地址。',1);
  add('to-s1','信号先到 S1','客户端发出的以太网帧沿网线到达 S1。本例采用存储转发交换机，先完整接收、检查，再转发。','先收到，不等于已经送到远处服务器。',0,'flight',{node:1,level:'frame'},0,1);
  add('s1-check','S1 检查帧并查 MAC 表','S1 检查帧，按目的 MAC 查表，找到接 R1 的端口。本例表已学习好，省略未知单播泛洪。','S1 不按目的 IP 路由，也不减 TTL。',1,'check',{frameOK:true});
  add('s1-forward','S1 原样转交这一帧','同一个未标记 VLAN 内转发，本例源、目的 MAC 和 IP 首部保持不变。S1 重新发出电信号，但不会把源 MAC 改成自己。','物理信号重新发送，地址标签不因此换人。',1,'flight',{node:2,level:'frame'},1,2);
  for(const router of [1,2]){
   const node=router+1,hop=router-1,name='R'+router;
   add('r'+router+'-accept',name+'：这封信的 MAC 确实写给我',name+' 入口接收帧，确认目的 MAC 属于该接口并检查 FCS。EtherType=0x0800 告诉它把载荷交给 IPv4 处理。','收到写给本接口的帧，不等于 IP 的最终目的地是本机。',1,'check',{node,frameOK:true});
   add('r'+router+'-unwrap',name+' 拆去这一程的旧信封','旧以太网首部和 FCS 不会套着原样穿越下一子网。路由器取出里面的 IPv4 数据报，TCP 段和应用内容仍在里面。','只去掉这一段链路的包装；没有拆到应用程序。',1,'unwrap',{level:'ip',frameOK:false});
   add('r'+router+'-route',name+' 看目的 IP，查路由表',router===1?'目的 192.168.20.80 匹配 192.168.20.0/24，下一跳为 10.0.12.2，从连接 R2 的接口转发。':'192.168.20.0/24 是 R2 的直连网络。这次下一跳就是服务器本身，不需要再找另一台路由器。','普通转发查目的 IP；本例不按 TCP 端口选路。',2,'check',{ipOK:true});
   const nextTtl=config.ttl-router;
   if(nextTtl<=0){
    add('ttl-expired',name+'：TTL 用尽，停止前进','转发前 TTL 从 1 减到 0，数据报被丢弃。通常产生 ICMP 超时报文回源；该回程是另一份报文，本小实验不展开。','没有下一条链路的帧，更不会到达服务器。',2,'drop',{ttl:0,status:'dropped'});
    return {part,config,steps};
   }
   add('r'+router+'-ttl',name+' 更新 TTL 和 IP 首部校验和','TTL 从 '+(config.ttl-hop)+' 减为 '+nextTtl+'，IPv4 首部校验和随之更新。无 NAT、无分片，因此源/目的 IP、TCP 段与应用内容保持不变。','不能说“整个 IP 数据报完全没变”；TTL 确实改变了。',2,'ttl',{ttl:nextTtl});
   add('r'+router+'-neighbor',name+' 为下一段找 MAC',router===1?'R1 已有 R2 相邻接口的 ARP 缓存。下一帧源 MAC 取 R1 出口接口，目的 MAC 取 R2 入口接口。':'R2 已有服务器的 ARP 缓存。下一帧源 MAC 取 R2 出口接口，目的 MAC 取服务器；不是 S2。','同一台路由器不同接口，本例使用不同 MAC。',1);
   add('r'+router+'-wrap',name+' 装进下一程的新信封','添加新的以太网首部，重新计算 FCS。IP 数据报成为新帧的载荷，外层 MAC 与 FCS 属于当前这一段链路。','新链路换 MAC 标签；TCP 端口与内容继续保留。',1,'wrap',{level:'frame',hop:router,ipOK:false});
   add('r'+router+'-flight',router===1?'R1 → R2：进入中间子网':'R2 → S2：进入服务器子网',router===1?'新的帧跨越 10.0.12.0/30。看清 R1 出口与 R2 入口的 MAC，别把 R1 客户端侧 MAC 带过来。':'新帧到达二层交换机 S2。目的 MAC 已经写服务器，S2 按表把它转交到服务器端口。','网络层的剩余 TTL：'+nextTtl+'。',0,'flight',{node:router===1?3:4},node,router===1?3:4);
  }
  add('s2-check','S2 查表，仍然不改端点地址','S2 检查帧并找到服务器所在端口。本例无 VLAN 标签变化，源 MAC 保持 R2 出口，目的 MAC 保持服务器。','经过两台交换机并不让 TTL 多减两次。',1,'check',{frameOK:true});
  add('to-server','最后一段网线，到达服务器','S2 将帧发往服务器。服务器网卡接收到信号后还要逐层处理，消息才可能交到应用。','穿过 2 台路由器：TTL '+config.ttl+' → '+(config.ttl-1)+' → '+(config.ttl-2)+'。',0,'flight',{node:5,level:'signal'},4,5);
  add('forward-summary','接力结束：什么变了，什么没变？','三段网络用了三套 MAC 标签；两台路由器更新 TTL 和 IP 首部校验和。本例最终 IP、TCP 端口、序号及内容保持不变。','下一节只看服务器内部：从信号一步步走回应用。',2);
 }
 if(part==='receive'){
  add('arrival','包裹到楼下，不等于老师已经读到','独立起点：数据已通过两个路由器，最后一段源 MAC 是 R2 出口，目的 MAC 是服务器，TTL=62。服务器应用此刻还没读到这 12 字节。','从收到信号开始，逐层检查与交付。',0);
  add('recover','网卡恢复比特与帧','物理层接收信号、恢复比特，链路层识别帧的边界。动画把这一过程放慢，不把比特画成一张张真实小纸片。','接收到比特，还需检查是否为可接收的帧。',0,'signal',{level:'frame'});
  add('destination-mac','先看这一帧是不是写给本接口','目的 MAC 与服务器网卡匹配，才继续处理本例单播帧。源 MAC 是本段发送接口 R2，不是最初的客户端。','服务器仍可从内层源 IP 识别远端主机地址。',1,'check');
  if(config.fault==='fcs'){
   add('fcs-fail','FCS 不匹配：在楼下就拦住','实验故意翻转最后一个数据位而保留旧 FCS，计算结果不匹配。网卡丢弃错误帧，不把损坏内容递交 IP 和应用。','以太网 FCS 负责检错，不负责在本帧里修复错误。',1,'drop',{status:'dropped'});
   return {part,config,steps};
  }
  add('fcs-check','FCS 检查通过，再继续上交','网卡根据收到的帧内容检验 FCS。本例结果匹配；FCS 是差错检测，不是身份认证，也不是绝对无错证明。','外层过关，不代表内层所有检查都可以省略。',1,'check',{frameOK:true});
  add('ether-type','0x0800：把里面交给 IPv4','以太网 Type 字段说明载荷类型。这里是 0x0800，选择 IPv4；不是直接跳到 TCP 或应用。','每层都有“下一步交给谁”的依据。',1);
  add('remove-frame','去掉以太网首部和 FCS','这一段链路的任务完成。移除链路层包装，把 52 字节 IPv4 数据报交给网络层，里面仍有 TCP 首部。','70 B 帧 → 52 B IP 数据报。',1,'unwrap',{level:'ip'});
  add('ip-check','IP 检查首部与目的地址','检查 IPv4 首部、长度和首部校验和，确认目的 IP 是本机 192.168.20.80。本例无分片，直接处理完整数据报。','目的主机本地交付，不再按路由转发去递减 TTL。',2,'check',{ipOK:true});
  add('protocol','Protocol=6：下一站是 TCP','IPv4 的 Protocol 字段为 6，所以去掉 IP 首部后交给 TCP。UDP 对应 17，但本次不是 UDP。','EtherType 选 IPv4；Protocol 选 TCP；不要混成一个字段。',2,'unwrap',{level:'tcp'});
  if(config.fault==='tcp'){
   add('tcp-fail','外层通过，TCP 校验仍可能失败','这是人工构造的对照：损坏 TCP 数据后重新计算以太网 FCS，因此帧校验通过，但 TCP 校验和不匹配。TCP 不接受本段内容。','FCS 与 TCP 校验范围不同；不要把这个对照误当成所有链路误码的流程。',3,'drop',{status:'dropped'});
   return {part,config,steps};
  }
  add('tcp-check','TCP 检查完整性和既有连接','TCP 校验覆盖首部、数据及 IP 伪首部信息；再按连接端点、序号和窗口等条件处理。本例是已建立连接中的合法、按序数据。','目的端口 5000 很重要，但匹配连接不只看这一个数。',3,'check',{tcpOK:true});
  add('sequence-check','1001—1012 正好接上','接收方原先期待 1001，收到本段 12 字节后，连续数据延伸到 1012，下一期待为 1013。TCP 可据此确认；确认的回程在可靠传输动画里看。','收到一段数据，不一定立刻对应一个独立 ACK；本节不模拟 ACK 调度。',3);
  add('buffer','把 12 字节放入接收缓冲区','TCP 首部不交给课堂程序，数据字节进入该连接的接收缓冲区。应用还要主动读取，才能解释和展示。','TCP 收到了，不等于用户已经看到。',3,'unwrap',{level:'app'});
  if(config.splitRead){
   add('read-first','程序先读到 5 字节：HELLO','教学实验故意让第一次读取只取 5 字节。应用先保存 HELLO，还没有凑够约定的 12 字节消息。','一次发送或一个 TCP 段，不保证对应一次应用读取。',4,'read',{read:5});
   add('read-rest','再读 7 字节，消息终于齐了','第二次读取取出空格和 CAMPUS，合起来是完整的 12 字节。固定长度是本课堂应用的消息划分规则，不是 TCP 自带的消息边界。','程序按自己的格式把字节流组装成消息。',4,'read',{read:12});
  }else add('read-all','这次一次读到 12 字节','应用这次一次读满 12 字节，并按固定长度规则解释。它可以发生，但不能由一次发送保证每次都这样。','改变读取方式，不改变 TCP 提供字节流的本质。',4,'read',{read:12});
  add('display','老师的屏幕终于显示 HELLO CAMPUS','应用解码并显示完整消息。只有到这一步，我们才说课堂程序已经处理并展示了内容。','物理接收、TCP 接收、应用读取、用户看到，是不同阶段。',4,'write',{status:'delivered'});
  add('receive-summary','倒着走回五层，交付完成','信号恢复成帧，帧交给 IP，IP 交给 TCP，TCP 提供字节流，应用按约定解释。三张分用标签依次是 0x0800、6 和连接端点。','封装为了传送；解封装为了逐层处理并交给正确对象。',4);
 }
 return {part,config,steps};
}
export function journeyFrame(run:JourneyRun,index:number,progress:number){
 const i=Math.max(0,Math.min(run.steps.length-1,Math.floor(index))),p=Math.max(0,Math.min(1,progress));
 const step=run.steps[i],state=p>=1?step.after:step.before;
 // Once TTL changes, the IP header changes immediately, before the next Ethernet wrapping step.
 return {step,state,p,index:i,packet:journeyPacket(state.hop,{...run.config,ttl:Math.max(1,state.ttl)+state.hop})};
}
