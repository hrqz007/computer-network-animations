import {longestPrefixLookup} from './routingModel';
import type {RouteEntry} from './routingModel';
export type StaticNode='A'|'R1'|'R2'|'R3'|'B';
export type StaticRouter='R1'|'R2'|'R3';
export type StaticRouteId='r1-out'|'r2-out'|'r3-back'|'r2-back';
export type StaticConfig=Record<StaticRouteId,boolean>;
export type StaticEntry=RouteEntry&{owner:StaticRouter;kind:'C'|'S';target:StaticNode};
export const STATIC_A='192.168.10.10',STATIC_B='192.168.30.20';
export const STATIC_ROUTES:readonly StaticEntry[]=[
 {id:'r1-out',owner:'R1',kind:'S',network:'192.168.30.0',prefix:24,via:'10.0.12.2',port:'G0/1',enabled:true,target:'R2'},
 {id:'r2-out',owner:'R2',kind:'S',network:'192.168.30.0',prefix:24,via:'10.0.23.2',port:'G0/1',enabled:true,target:'R3'},
 {id:'r3-back',owner:'R3',kind:'S',network:'192.168.10.0',prefix:24,via:'10.0.23.1',port:'G0/0',enabled:true,target:'R2'},
 {id:'r2-back',owner:'R2',kind:'S',network:'192.168.10.0',prefix:24,via:'10.0.12.1',port:'G0/0',enabled:true,target:'R1'}
];
export const STATIC_DEFAULT:StaticConfig={'r1-out':true,'r2-out':true,'r3-back':true,'r2-back':true};
export type StaticPreset='complete'|'direct'|'outbound'|'edge-return'|'middle-return';
export function staticPreset(id:StaticPreset):StaticConfig{
 if(id==='direct')return {'r1-out':false,'r2-out':false,'r3-back':false,'r2-back':false};
 if(id==='outbound')return {...STATIC_DEFAULT,'r3-back':false,'r2-back':false};
 if(id==='edge-return')return {...STATIC_DEFAULT,'r3-back':false};
 if(id==='middle-return')return {...STATIC_DEFAULT,'r2-back':false};
 return {...STATIC_DEFAULT};
}
function connected(owner:StaticRouter,network:string,prefix:number,port:string,target:StaticNode):StaticEntry{
 return {id:owner+'-'+network,owner,kind:'C',network,prefix,via:'直连',port,enabled:true,target};
}
export function staticTables(config:StaticConfig):Record<StaticRouter,StaticEntry[]>{
 const tables:Record<StaticRouter,StaticEntry[]>={
  R1:[connected('R1','192.168.10.0',24,'G0/0','A'),connected('R1','10.0.12.0',30,'G0/1','R2')],
  R2:[connected('R2','10.0.12.0',30,'G0/0','R1'),connected('R2','10.0.23.0',30,'G0/1','R3')],
  R3:[connected('R3','10.0.23.0',30,'G0/0','R2'),connected('R3','192.168.30.0',24,'G0/1','B')]
 };
 for(const route of STATIC_ROUTES)tables[route.owner].push({...route,enabled:config[route.id as StaticRouteId]});
 return tables;
}
export type StaticHop={from:StaticNode;to:StaticNode;route:StaticEntry|null};
export type StaticTrace={nodes:StaticNode[];hops:StaticHop[];delivered:boolean;stoppedAt:StaticRouter|null};
function trace(tables:Record<StaticRouter,StaticEntry[]>,source:'A'|'B'):StaticTrace{
 const first=source==='A'?'R1':'R3',target=source==='A'?'B':'A',destination=source==='A'?STATIC_B:STATIC_A;
 const nodes:StaticNode[]=[source,first],hops:StaticHop[]=[{from:source,to:first,route:null}];
 let current:StaticRouter=first;const visited=new Set<StaticRouter>();
 while(!visited.has(current)){
  visited.add(current);
  const lookup=longestPrefixLookup(destination,tables[current]);
  const route:StaticEntry|undefined=tables[current].find(row=>row.id===lookup.selected?.id);
  if(!route)return {nodes,hops,delivered:false,stoppedAt:current};
  nodes.push(route.target);hops.push({from:current,to:route.target,route});
  if(route.target===target)return {nodes,hops,delivered:true,stoppedAt:null};
  if(route.target==='A'||route.target==='B')break;
  current=route.target;
 }
 return {nodes,hops,delivered:false,stoppedAt:current};
}
export function staticExchange(config:StaticConfig){
 const tables=staticTables(config),outbound=trace(tables,'A'),inbound=outbound.delivered?trace(tables,'B'):null;
 const outcome=!outbound.delivered?'request-blocked':!inbound?.delivered?'reply-blocked':'success';
 const reason=outcome==='success'?'本模型中，请求到达 B，回复也回到 A；两端与每一跳的路由都已满足。':outcome==='request-blocked'?'请求在 '+outbound.stoppedAt+' 找不到去 B 网段的可用路由；B 尚未收到，不生成 Echo Reply。':'请求已到 B，但回复在 '+inbound!.stoppedAt+' 缺少去 A 网段的路由。';
 return {config,tables,outbound,inbound,outcome,reason};
}
export type StaticRun=ReturnType<typeof staticExchange>;
export const STATIC_PHASES=['先认清两端与路口','请求从 A 交给 R1','逐跳检查去程路由','B 收到后生成回复','回复先交给 R3','R3 检查去 A 的路由','R2 继续检查回程','A 收到回复了吗？'] as const;
export function staticFrame(run:StaticRun,phase:number,p:number){
 const progress=Math.max(0,Math.min(1,p)),requestAtB=run.outbound.delivered&&(phase>2||phase===2&&progress>=1);
 const replyCreated=requestAtB&&phase>=3,replyAtA=run.inbound?.delivered===true&&(phase>6||phase===6&&progress>=1);
 let packet:StaticNode[]=[];let direction:'request'|'reply'='request';
 if(phase===1)packet=['A','R1'];
 if(phase===2)packet=run.outbound.nodes.slice(1);
 if(replyCreated&&phase>=3){direction='reply';
  if(phase===3)packet=['B'];
  if(phase===4)packet=['B','R3'];
  if(phase===5)packet=run.inbound!.nodes.includes('R2')?['R3','R2']:['R3'];
  if(phase===6&&run.inbound!.nodes.includes('R2'))packet=run.inbound!.nodes.slice(run.inbound!.nodes.indexOf('R2'));
 }
 const outStopped=!run.outbound.delivered&&(phase>2||phase===2&&progress>=1);
 const backStage=run.inbound?.stoppedAt==='R3'?5:6;
 const backStopped=replyCreated&&!!run.inbound?.stoppedAt&&(phase>backStage||phase===backStage&&progress>=1);
 const stoppedAt=outStopped?run.outbound.stoppedAt:backStopped?run.inbound!.stoppedAt:null;
 return {packet,direction,source:direction==='request'?STATIC_A:STATIC_B,destination:direction==='request'?STATIC_B:STATIC_A,requestAtB,replyCreated,replyAtA,stoppedAt,progress};
}
export function staticCaption(run:StaticRun,phase:number){
 if(phase===0)return 'A 与 B 在不同网段，先确认各自网关。三台路由器只会使用自己的表；本页预设接口、ARP 和端点均正常。';
 if(phase===1)return 'A 的目的仍是 '+STATIC_B+'，先把请求交给本地网关 R1（192.168.10.1）。';
 if(phase===2)return run.outbound.delivered?'R1 交给 R2，R2 交给 R3，R3 通过自己的直连 LAN 把请求交给 B。':'请求在 '+run.outbound.stoppedAt+' 停下。'+run.outbound.stoppedAt+' 缺少去 192.168.30.0/24 的匹配，后面的设备尚未收到。';
 if(!run.outbound.delivered)return 'B 没有收到 Echo Request，本轮不会生成 Echo Reply。先补上去程缺失，再检查回程。';
 if(phase===3)return 'B 收到请求后生成一份新的 Echo Reply：源 IP 变为 '+STATIC_B+'，目的 IP 是 '+STATIC_A+'。';
 if(phase===4)return '回复要去另一个网段，B 先交给自己的默认网关 R3（192.168.30.1）。';
 if(phase===5)return run.config['r3-back']?'R3 查的是回复的目的 '+STATIC_A+'，下一跳是相邻 R2 的 10.0.23.1。':'R3 没有去 A 网段的记录。知道请求刚才来自哪边，不等于自动学会反向 IP 路由。';
 if(phase===6)return !run.config['r3-back']?'回复仍停在 R3，R2 没有收到这份回复。':run.config['r2-back']?'R2 根据回程记录交给 R1；R1 直连 A 的网段，将回复送到 A。':'R3 已经交给 R2，但 R2 也缺少去 192.168.10.0/24 的记录，回复在这里停下。';
 return run.reason;
}
