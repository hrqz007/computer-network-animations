export type TraceNode='A'|'R1'|'R2'|'R3'|'B';
export type TraceRouter='R1'|'R2'|'R3';
export type TraceProtocol='icmp'|'udp';
export type TraceConfig={protocol:TraceProtocol;maxTtl:number;silentR2:boolean;missingReturn:boolean;silentDestination:boolean};
export const TRACE_DEFAULT:TraceConfig={protocol:'icmp',maxTtl:6,silentR2:false,missingReturn:false,silentDestination:false};
export const TRACE_ROUTERS:readonly TraceRouter[]=['R1','R2','R3'];
export const TRACE_IP:Record<TraceNode,string>={A:'192.168.10.10',R1:'192.168.10.1',R2:'10.0.12.2',R3:'10.0.23.2',B:'192.168.30.20'};
export type TracePreset='normal'|'udp'|'silent-router'|'missing-return'|'silent-destination'|'limited';
export function tracePreset(id:TracePreset):TraceConfig{
 if(id==='udp')return {...TRACE_DEFAULT,protocol:'udp'};
 if(id==='silent-router')return {...TRACE_DEFAULT,silentR2:true};
 if(id==='missing-return')return {...TRACE_DEFAULT,missingReturn:true};
 if(id==='silent-destination')return {...TRACE_DEFAULT,silentDestination:true};
 if(id==='limited')return {...TRACE_DEFAULT,maxTtl:2};
 return {...TRACE_DEFAULT};
}
export function traceProbe(ttl:number,config:TraceConfig){
 if(!Number.isInteger(ttl)||ttl<1||ttl>255)throw new RangeError('探针 TTL 须为 1—255 的整数');
 const expired=ttl<=3,responder:TraceNode=expired?TRACE_ROUTERS[ttl-1]:'B';
 const routers=TRACE_ROUTERS.slice(0,Math.min(ttl,3)),forward:TraceNode[]=['A',...routers,...(expired?[]:['B' as const])];
 const changes=routers.map((node,i)=>({node,before:ttl-i,after:ttl-i-1,discarded:ttl-i-1===0}));
 const message=expired?{type:11,code:0,title:'Time Exceeded · 传输中 TTL 耗尽'}:config.protocol==='icmp'?{type:0,code:0,title:'Echo Reply · 回显应答'}:{type:3,code:3,title:'Port Unreachable · UDP 端口不可达'};
 const suppressed=expired&&responder==='R2'&&config.silentR2||!expired&&config.silentDestination;
 const desiredReply=[...forward].reverse(),breakAt=desiredReply.indexOf('R2'),blocked=config.missingReturn&&breakAt>=0;
 const reply:TraceNode[]=suppressed?[]:blocked?desiredReply.slice(0,breakAt+1):desiredReply;
 const received=!suppressed&&!blocked,observedDestination=!expired&&received;
 const reason=suppressed?(expired?'R2 本轮不产生 TTL 耗尽提示；转发其他探针的能力保持正常。':'B 本轮不产生诊断回信；不能用星号直接断言探针未到。'):blocked?'回信在 R2 缺少去 A 网段的路由，无法返回 A。':expired?'A 收到路由器另发的 ICMP 提示，记录这一跳的应答地址。':'A 收到终点诊断回信，本轮探路到此停止。';
 return {ttl,protocol:config.protocol,probeSource:TRACE_IP.A,probeDestination:TRACE_IP.B,forward,changes,responder,expired,reachedB:!expired,remainingAtB:expired?null:ttl-3,message,generated:!suppressed,reply,replySource:TRACE_IP[responder],replyDestination:TRACE_IP.A,received,observedDestination,reason,loss:suppressed?'suppressed':blocked?'return-route':null};
}
export type TraceProbe=ReturnType<typeof traceProbe>;
export function traceRun(config:TraceConfig){
 if(!Number.isInteger(config.maxTtl)||config.maxTtl<1||config.maxTtl>6)throw new RangeError('本课堂模型最多探测 1—6 跳');
 const probes:TraceProbe[]=[];
 for(let ttl=1;ttl<=config.maxTtl;ttl++){const probe=traceProbe(ttl,config);probes.push(probe);if(probe.observedDestination)break;}
 return {config,probes,completed:probes.some(p=>p.observedDestination)};
}
export type TraceRun=ReturnType<typeof traceRun>;
export const TRACE_PHASES=['A 准备一份新探针','向前走，逐跳扣减 TTL','另发诊断回信或等待','A 记录这一行结果'] as const;
export function traceFrame(probe:TraceProbe,phase:number,p:number){
 const progress=Math.max(0,Math.min(1,p)),forwardDone=phase>1||phase===1&&progress>=1,replyDone=phase>2||phase===2&&progress>=1;
 const arrivedCount=phase===0?0:phase===1?Math.min(probe.forward.length-1,Math.floor(progress*(probe.forward.length-1))):probe.forward.length-1;
 const routerArrivals=Math.min(arrivedCount,probe.changes.length),remaining=probe.ttl-routerArrivals;
 const stageChanges=probe.changes.map((change,i)=>({...change,seen:i<routerArrivals}));
 const packet:TraceNode[]=phase===0?['A']:phase===1?probe.forward:phase===2?probe.reply:[];
 return {packet,progress,remaining,stageChanges,discarded:probe.expired&&forwardDone,reachedB:probe.reachedB&&forwardDone,replyGenerated:probe.generated&&phase>=2,replyReceived:probe.received&&replyDone,rowRevealed:phase>=3,returnBlocked:probe.loss==='return-route'&&replyDone,phase};
}
export function traceCaption(probe:TraceProbe,phase:number){
 if(phase===0)return '第 '+probe.ttl+' 份探针重新从 A 出发，初始 TTL='+probe.ttl+'。目的 IP 始终是 B，不是这一轮希望暴露的中间路由器。';
 if(phase===1)return probe.expired?'每经过一台转发路由器，本例扣 1。TTL='+probe.ttl+' 的探针在 '+probe.responder+' 变为 0，被丢弃，不再继续。':'R1、R2、R3 各扣 1。B 是本次目的主机，收到时剩余 TTL='+probe.remainingAtB+'，不再充当转发路由器扣一次。';
 if(phase===2)return !probe.generated?probe.reason:probe.loss==='return-route'?probe.reason:'这是一份新的 ICMP 回信：'+probe.message.title+'，Type '+probe.message.type+' / Code '+probe.message.code+'，目的为 A。回信有自己的 IP 首部和 TTL，原探针不会复活。';
 return probe.received?'记录 '+probe.replySource+' · '+probe.message.title+(probe.observedDestination?'；已经收到终点回信，停止增加 TTL。':'；下一轮使用另一份新探针。'):'本轮未收到期望回信，教学终端记为 *。'+probe.reason+'星号本身不能定位唯一原因。';
}
