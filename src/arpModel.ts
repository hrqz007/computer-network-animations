export type ArpTarget='local'|'remote';
export type ArpCache='empty'|'valid'|'expired';
export type ArpConfig={target:ArpTarget;cache:ArpCache;responderOnline:boolean};
export type ArpNode='A'|'B'|'C'|'G';
export const ARP_HOSTS={
 A:{ip:'192.168.1.1',mac:'02:00:00:00:00:01',short:'01',name:'小安的电脑 A'},
 B:{ip:'192.168.1.3',mac:'02:00:00:00:00:03',short:'03',name:'小白的电脑 B'},
 C:{ip:'192.168.1.4',mac:'02:00:00:00:00:04',short:'04',name:'小陈的电脑 C'},
 G:{ip:'192.168.1.254',mac:'02:00:00:00:00:FE',short:'FE',name:'网关 G 的本地接口'}
} as const;
export const ARP_BROADCAST='FF:FF:FF:FF:FF:FF';
export const REMOTE_IP='192.168.2.8';
export const ARP_DEFAULT:ArpConfig={target:'local',cache:'empty',responderOnline:true};
export type ArpPhase='prepare'|'lookup'|'request'|'hear'|'reply'|'learn'|'data'|'repeat'|'timeout';
export type ArpFrame={kind:'request'|'reply'|'ipv4';etherType:'0x0806'|'0x0800';sourceMac:string;destinationMac:string;senderIp:string;targetIp:string;targetHardware:string|null;recipients:ArpNode[]};
export type ArpStep={phase:ArpPhase;title:string;body:string};
export function arpExchange(config:ArpConfig){
 const responder:ArpNode=config.target==='local'?'B':'G',peer=ARP_HOSTS[responder],destination=config.target==='local'?ARP_HOSTS.B.ip:REMOTE_IP;
 const hit=config.cache==='valid';
 const request:ArpFrame={kind:'request',etherType:'0x0806',sourceMac:ARP_HOSTS.A.mac,destinationMac:ARP_BROADCAST,senderIp:ARP_HOSTS.A.ip,targetIp:peer.ip,targetHardware:'00:00:00:00:00:00',recipients:['B','C','G']};
 const reply:ArpFrame={kind:'reply',etherType:'0x0806',sourceMac:peer.mac,destinationMac:ARP_HOSTS.A.mac,senderIp:peer.ip,targetIp:ARP_HOSTS.A.ip,targetHardware:ARP_HOSTS.A.mac,recipients:['A']};
 const data:ArpFrame={kind:'ipv4',etherType:'0x0800',sourceMac:ARP_HOSTS.A.mac,destinationMac:peer.mac,senderIp:ARP_HOSTS.A.ip,targetIp:destination,targetHardware:null,recipients:[responder]};
 const steps:ArpStep[]=[
  {phase:'prepare',title:'先确定下一站',body:config.target==='local'?'A 与 B 都是 /24，同网直达。要找 '+peer.ip+' 的 MAC。':'远端目的 IP 是 '+destination+'，本地下一跳是网关 '+peer.ip+'。'},
  {phase:'lookup',title:'翻开 A 的通讯录',body:hit?'命中仍有效的记录，直接取出下一跳的 MAC；这次不发 ARP。':config.cache==='expired'?'旧记录已经失效，需要重新解析；本动画不假定真实设备的固定老化时长。':'A 的 ARP 表中还没有下一跳记录，暂不能填写目的 MAC。'}
 ];
 if(!hit){
  steps.push({phase:'request',title:'向本地网络广播询问',body:'谁是 '+peer.ip+'？请把你的 MAC 告诉 '+ARP_HOSTS.A.ip+'。交换机把广播送到同一 VLAN 的其他端口。'},
   {phase:'hear',title:'大家收到，目标才回答',body:config.responderOnline?'其他本地设备都收到广播；只有拥有 '+peer.ip+' 的 '+responder+' 回答。':'广播已到本地链路，但目标设备未上线；其他设备不会冒充它回答。'});
  if(config.responderOnline)steps.push({phase:'reply',title:'目标单播回复 A',body:responder+' 回复：'+peer.ip+' 对应 '+peer.mac+'。这份响应只发给 A。'},
   {phase:'learn',title:'A 写入动态记录',body:'A 收到回复后，记下 '+peer.ip+' → '+peer.mac+'。交换机的 MAC 地址表是另一张表。'});
  else steps.push({phase:'timeout',title:'未解析成功，数据暂不发送',body:'本次解析等待后失败，未得到下一跳 MAC。实际设备可能重试；这里将等待与重试压缩为一幕。'});
 }
 if(hit||config.responderOnline)steps.push({phase:'data',title:'套上以太网信封再发送',body:(hit?'本次从有效缓存取得 MAC，没有重新 ARP。':'ARP 解析完成，开始发送本次 IP 数据报。')+(config.target==='local'?'帧的目的 MAC 是 B，里面的目的 IP 仍是 B。':'帧的目的 MAC 是网关 G，里面的目的 IP 仍是 '+destination+'。只追踪到网关，后续转发另需路由。')},
  {phase:'repeat',title:'有效缓存还在，再发不用问',body:'同一下一跳的缓存仍有效时，下一份数据直接使用记录。缓存命中并不保证链路或对方一定在线。'});
 return {config,responder,peer,destination,nextHopIp:peer.ip,hit,steps,request:hit?null:request,reply:!hit&&config.responderOnline?reply:null,data:hit||config.responderOnline?data:null};
}
export type ArpExchange=ReturnType<typeof arpExchange>;
export function arpSnapshot(run:ArpExchange,index:number,p=1){
 const step=run.steps[Math.max(0,Math.min(run.steps.length-1,index))],phase=step.phase;
 const learned=run.hit||phase==='data'||phase==='repeat'||phase==='learn'&&p>=.75;
 const frame=phase==='request'||phase==='hear'?run.request:phase==='reply'?run.reply:phase==='data'||phase==='repeat'?run.data:null;
 return {step,frame,learned,cacheIp:learned?run.nextHopIp:null,cacheMac:learned?run.peer.mac:null,delivered:(phase==='data'||phase==='repeat')&&p>=.98&&run.config.responderOnline,timedOut:phase==='timeout'};
}
