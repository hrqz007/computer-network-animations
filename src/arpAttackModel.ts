import {ARP_HOSTS,REMOTE_IP} from './arpModel';
export type AttackMode='normal'|'oneway'|'relay'|'drop'|'dai';
export type AttackConfig={mode:AttackMode;encrypted:boolean;attackerTrusted:boolean};
export type AttackNode='A'|'S'|'M'|'G';
export type ArpClaim={recipient:'A'|'G';senderIp:string;senderMac:string};
export const ATTACKER={ip:'192.168.1.66',mac:'02:00:00:00:00:66'} as const;
export const ATTACK_DEFAULT:AttackConfig={mode:'relay',encrypted:true,attackerTrusted:false};
export const ARP_BINDINGS:Readonly<Record<string,string>>={[ARP_HOSTS.A.ip]:ARP_HOSTS.A.mac,[ARP_HOSTS.G.ip]:ARP_HOSTS.G.mac,[ATTACKER.ip]:ATTACKER.mac};
export function inspectArpClaim(claim:ArpClaim,enabled:boolean,trusted:boolean){
 if(!enabled)return {action:'pass',reason:'本轮未启用 DAI 绑定校验'} as const;
 if(trusted)return {action:'pass',reason:'入口被设为 trusted，绕过 DAI 校验'} as const;
 return ARP_BINDINGS[claim.senderIp]===claim.senderMac?{action:'pass',reason:'与可信 IP/MAC 绑定一致'} as const:{action:'drop',reason:'与可信 IP/MAC 绑定不符，在入口丢弃'} as const;
}
export function arpAttack(config:AttackConfig){
 const attempted=config.mode!=='normal',dai=config.mode==='dai';
 const claims:ArpClaim[]=attempted?[{recipient:'A',senderIp:ARP_HOSTS.G.ip,senderMac:ATTACKER.mac},...(config.mode==='oneway'||config.mode==='drop'?[]:[{recipient:'G' as const,senderIp:ARP_HOSTS.A.ip,senderMac:ATTACKER.mac}])]:[];
 const inspections=claims.map(claim=>inspectArpClaim(claim,dai,config.attackerTrusted));
 const poisonedA=claims.some((c,i)=>c.recipient==='A'&&inspections[i].action==='pass');
 const poisonedG=claims.some((c,i)=>c.recipient==='G'&&inspections[i].action==='pass');
 const forwards=config.mode!=='drop',delivered=!poisonedA||forwards;
 const outbound:AttackNode[]=poisonedA?(forwards?['A','S','M','S','G']:['A','S','M']):['A','S','G'];
 const inbound:AttackNode[]=!delivered?[]:poisonedG?['G','S','M','S','A']:['G','S','A'];
 const seesOutbound=outbound.includes('M'),seesInbound=inbound.includes('M'),onPath=seesOutbound||seesInbound;
 return {config,claims,inspections,poisonedA,poisonedG,forwards,delivered,outbound,inbound,seesOutbound,seesInbound,onPath,blocked:attempted&&inspections.every(i=>i.action==='drop'),clientMac:poisonedA?ATTACKER.mac:ARP_HOSTS.G.mac,gatewayMac:poisonedG?ATTACKER.mac:ARP_HOSTS.A.mac,destinationIp:REMOTE_IP,payloadReadable:onPath&&!config.encrypted};
}
export type AttackRun=ReturnType<typeof arpAttack>;
export function attackSnapshot(run:AttackRun,phase:number,p=1){
 const aChanged=run.poisonedA&&(phase>2||phase===2&&p>=.65);
 const gChanged=run.poisonedG&&(phase>5||phase===5&&p>=.42);
 return {aChanged,gChanged,clientMac:aChanged?ATTACKER.mac:ARP_HOSTS.G.mac,gatewayMac:gChanged?ATTACKER.mac:ARP_HOSTS.A.mac,
  firstFrameMac:phase>=3&&aChanged?ATTACKER.mac:ARP_HOSTS.G.mac,
  destinationIp:REMOTE_IP,content:!run.onPath?'本例没有数据经过 M':run.payloadReadable?'课堂虚构消息：hello':'TLS 密文 · 不显示应用明文'};
}
export const ATTACK_PHASES=['先看正确通讯录','一张冒充网关的名片','A 的记录被改错','数据先到了哪里','中转还是丢弃','回程也一定被截吗','经过不等于读懂','回到可信校验'] as const;
export function attackCaption(run:AttackRun,phase:number){
 const {config}=run;
 const lines=[
  'A 的网关 IP 是 .254，正确 MAC 是 …:FE；网关 G 记录 A 的正确 MAC …:01。设备身份与缓存记录分开看。',
  config.mode==='normal'?'本轮没有伪造声明，保持正常的地址映射。':run.blocked?'M 从非信任入口发来的假映射与可信绑定不符，DAI 在 S1 处丢弃，未送达 A。':config.mode==='dai'&&config.attackerTrusted?'M 入口被误设为 trusted，报文绕过 DAI 检查；勾选 DAI 并不能弥补错误的信任边界。':'M 向 A 声称“.254 的 MAC 是 …:66”。这是伪造的地址映射，真正的网关接口并没有改变。',
  run.poisonedA?'本例 A 接受声明并改写已有动态记录：.254 → …:66。并非所有系统都接受所有未请求的 ARP；本动画固定展示接受后的风险。':'A 的 .254 → …:FE 保持正确；被拦截的声明没有写进通讯录。',
  run.poisonedA?'IP 数据报仍发给 192.168.2.8，但本地帧的目的 MAC 已变为 M。交换机按照帧地址转发，数据因此走错下一站。':'本地帧发给网关 …:FE，内部目的 IP 仍是远端服务器 192.168.2.8。',
  !run.poisonedA?'数据正常送到网关，本例不会绕到 M。':run.forwards?'M 继续向 G 转发，可能让上网表面仍正常。本例无 NAT，转发时最终目的 IP 不变。':'M 收到后丢弃数据，G 和远端服务器收不到这次请求，表现为连接中断。',
  !run.delivered?'请求未到网关，本例没有服务器响应路径。':run.poisonedG?'M 还让 G 把 A 的 .1 记成 …:66；在双向记录受影响且 M 持续转发的条件下，回程也经过 M。':run.poisonedA?'本轮只改了 A。G 对 A 的记录仍正确，回程走 G → A，未必经过 M。':'G 按正确记录把返回数据交给 A。',
  !run.onPath?'本轮数据未经过 M；这里不展示截获内容。':config.encrypted?'若 TLS 正确认证、终端未失陷，M 看到的是加密应用数据；仍可能观察地址与时序，并干扰可用性。':'本轮选择未加密的教学消息，M 在路径上可看到 hello。虚构文本仅用于区别明文和密文。',
  run.blocked?'本轮从正确缓存重新演示：绑定匹配才放行，假映射被拒绝。启用 DAI 不会自动修复此前已被污染的主机缓存。':'核对真实接口与 ARP 记录，处理异常来源，再安全恢复映射。HTTPS、可信绑定校验和正确入口信任分别解决不同问题。'
 ];
 return lines[Math.max(0,Math.min(7,phase))];
}
