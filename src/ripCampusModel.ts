export type CampusRouter='R1'|'R2'|'R3'|'R4'|'R5';
export type CampusNode=CampusRouter|'A'|'B'|'C';
export type CampusLinkId='12'|'25'|'13'|'34'|'45';
export const CAMPUS_ROUTERS:CampusRouter[]=['R1','R2','R3','R4','R5'];
export type CampusLink={id:CampusLinkId;a:CampusRouter;b:CampusRouter;network:string;aIp:string;bIp:string;aPort:string;bPort:string};
export const CAMPUS_LINKS:CampusLink[]=[
 {id:'12',a:'R1',b:'R2',network:'10.0.12.0/30',aIp:'10.0.12.1',bIp:'10.0.12.2',aPort:'G0/0',bPort:'G0/0'},
 {id:'25',a:'R2',b:'R5',network:'10.0.25.0/30',aIp:'10.0.25.1',bIp:'10.0.25.2',aPort:'G0/1',bPort:'G0/0'},
 {id:'13',a:'R1',b:'R3',network:'10.0.13.0/30',aIp:'10.0.13.1',bIp:'10.0.13.2',aPort:'G0/1',bPort:'G0/0'},
 {id:'34',a:'R3',b:'R4',network:'10.0.34.0/30',aIp:'10.0.34.1',bIp:'10.0.34.2',aPort:'G0/1',bPort:'G0/0'},
 {id:'45',a:'R4',b:'R5',network:'10.0.45.0/30',aIp:'10.0.45.1',bIp:'10.0.45.2',aPort:'G0/1',bPort:'G0/1'}
];
export const CAMPUS_LANS=[{node:'A' as const,owner:'R1' as const,network:'192.168.10.0/24',gateway:'192.168.10.1',host:'192.168.10.10',port:'G0/2',name:'教学楼 A'},{node:'C' as const,owner:'R3' as const,network:'192.168.30.0/24',gateway:'192.168.30.1',host:'192.168.30.30',port:'G0/2',name:'实验楼 C'},{node:'B' as const,owner:'R5' as const,network:'192.168.50.0/24',gateway:'192.168.50.1',host:'192.168.50.100',port:'G0/2',name:'服务器区 B'}];
export const CAMPUS_TARGET='192.168.50.0/24',CAMPUS_RETURN='192.168.10.0/24';
export type CampusRoute={network:string;kind:'C'|'R';hops:number;via:CampusRouter|null;nextHop:string|null;port:string|null};
export type CampusState={down:CampusLinkId[];tables:Record<CampusRouter,CampusRoute[]>};
export type CampusConfig={cuts:CampusLinkId[]};
export const CAMPUS_DEFAULT:CampusConfig={cuts:['25']};
export type CampusPreset='upper'|'lower'|'isolated'|'intact';
export function campusPreset(id:CampusPreset):CampusConfig{return {cuts:id==='lower'?['34']:id==='isolated'?['25','45']:id==='intact'?[]:['25']};}
const clone=(state:CampusState):CampusState=>({down:[...state.down],tables:Object.fromEntries(CAMPUS_ROUTERS.map(id=>[id,state.tables[id].map(row=>({...row}))])) as CampusState['tables']});
function localRows(owner:CampusRouter,down:readonly CampusLinkId[]):CampusRoute[]{
 const rows:CampusRoute[]=CAMPUS_LANS.filter(lan=>lan.owner===owner).map(lan=>({network:lan.network,kind:'C',hops:0,via:null,nextHop:null,port:lan.port}));
 for(const link of CAMPUS_LINKS)if(!down.includes(link.id)&&(link.a===owner||link.b===owner))rows.push({network:link.network,kind:'C',hops:0,via:null,nextHop:null,port:link.a===owner?link.aPort:link.bPort});
 return rows.sort((a,b)=>a.network.localeCompare(b.network));
}
export function campusInitial():CampusState{return {down:[],tables:Object.fromEntries(CAMPUS_ROUTERS.map(id=>[id,localRows(id,[])])) as CampusState['tables']};}
export function campusNeighbors(state:CampusState,owner:CampusRouter){return CAMPUS_LINKS.filter(link=>!state.down.includes(link.id)&&(link.a===owner||link.b===owner)).map(link=>({id:link.a===owner?link.b:link.a,ip:link.a===owner?link.bIp:link.aIp,port:link.a===owner?link.aPort:link.bPort,link:link.id}));}
// Cards use routing-table distances (C=0). Poison reverse is explicit; these are not raw RIP RTE bytes.
export function campusCandidates(state:CampusState,owner:CampusRouter,network:string){return campusNeighbors(state,owner).map(neighbor=>{
 const row=state.tables[neighbor.id].find(entry=>entry.network===network),reverse=!!row&&row.kind==='R'&&row.via===owner;
 const advertised=!row?null:reverse?16:Math.min(16,row.hops),candidate=advertised===null?null:Math.min(16,advertised+1);
 return {...neighbor,known:row?.hops??null,reverse,advertised,candidate,usable:candidate!==null&&candidate<16};
});}
export function campusRound(previous:CampusState):CampusState{
 const result=clone(previous);
 for(const owner of CAMPUS_ROUTERS){
  const connected=localRows(owner,previous.down),neighbors=campusNeighbors(previous,owner),networks=new Set([...previous.tables[owner].map(row=>row.network),...connected.map(row=>row.network),...neighbors.flatMap(n=>previous.tables[n.id].map(row=>row.network))]);
  result.tables[owner]=[];
  for(const network of [...networks].sort()){
   const direct=connected.find(row=>row.network===network);if(direct){result.tables[owner].push(direct);continue;}
   const old=previous.tables[owner].find(row=>row.network===network),options=campusCandidates(previous,owner,network).filter(row=>row.usable).sort((a,b)=>a.candidate!-b.candidate!||Number(b.id===old?.via)-Number(a.id===old?.via)||a.id.localeCompare(b.id));
   const best=options[0];
   if(best)result.tables[owner].push({network,kind:'R',hops:best.candidate!,via:best.id,nextHop:best.ip,port:best.port});
   else if(old)result.tables[owner].push({...old,kind:'R',hops:16});
  }
 }
 return result;
}
export function campusConverge(start:CampusState,limit=64){
 const states=[clone(start)];let stable=false;
 for(let i=0;i<limit;i++){const next=campusRound(states[states.length-1]);states.push(next);if(JSON.stringify(next)===JSON.stringify(states[states.length-2])){stable=true;break;}}
 return {states,stable,final:states[states.length-1],rounds:states.length-1};
}
export function campusLinkEvent(previous:CampusState,down:readonly CampusLinkId[]):CampusState{
 if(new Set(down).size!==down.length||down.some(id=>!CAMPUS_LINKS.some(link=>link.id===id)))throw new RangeError('请选择不重复的实验链路');
 const next=clone(previous);next.down=[...down].sort();
 // Only each endpoint reacts locally. Remote routers retain their old information until updates arrive.
 for(const owner of CAMPUS_ROUTERS){
  const local=localRows(owner,down),live=campusNeighbors(next,owner).map(row=>row.id);
  next.tables[owner]=previous.tables[owner].map(row=>{
   const direct=local.find(entry=>entry.network===row.network);if(direct)return direct;
   return row.kind==='C'||row.via&&!live.includes(row.via)?{...row,kind:'R' as const,hops:16}:({...row});
  });
  for(const row of local)if(!next.tables[owner].some(entry=>entry.network===row.network))next.tables[owner].push(row);
  next.tables[owner].sort((a,b)=>a.network.localeCompare(b.network));
 }
 return next;
}
export function campusTrace(state:CampusState,destination:'A'|'B'){
 const start:CampusRouter=destination==='B'?'R1':'R5',origin=destination==='B'?'A':'B',target=destination==='B'?CAMPUS_TARGET:CAMPUS_RETURN,nodes:CampusNode[]=[origin,start],seen=new Set<CampusRouter>();
 let current:CampusRouter=start;
 for(let i=0;i<16;i++){
  if(seen.has(current))return {nodes,delivered:false,stop:current,reason:'loop' as const};seen.add(current);
  const row:CampusRoute|undefined=state.tables[current].find(entry=>entry.network===target);
  if(!row||row.hops>=16)return {nodes,delivered:false,stop:current,reason:'no-route' as const};
  if(row.kind==='C'){nodes.push(destination);return {nodes,delivered:true,stop:null,reason:'delivered' as const};}
  if(!row.via||!campusNeighbors(state,current).some(neighbor=>neighbor.id===row.via))return {nodes,delivered:false,stop:current,reason:'link-down' as const};
  current=row.via;nodes.push(current);
 }
 return {nodes,delivered:false,stop:current,reason:'loop' as const};
}
export function campusRun(config:CampusConfig){
 const initial=campusInitial(),learning=campusConverge(initial),detected=campusLinkEvent(learning.final,config.cuts),changed=campusConverge(detected),restored=campusLinkEvent(changed.final,[]),recovery=campusConverge(restored);
 if(!learning.stable||!changed.stable||!recovery.stable)throw new Error('本教学拓扑在轮次上限内未稳定');
 const pair=(state:CampusState)=>{const request=campusTrace(state,'B');return {request,reply:request.delivered?campusTrace(state,'A'):null};};
 return {config:{cuts:[...config.cuts]},initial,learning,detected,changed,restored,recovery,before:pair(learning.final),probe:campusTrace(detected,'B'),after:pair(changed.final),repaired:pair(recovery.final)};
}
export type CampusRun=ReturnType<typeof campusRun>;
export const CAMPUS_PHASES=['五台路由器，三个业务网段','路由器连接子网，区别二层环路','先只有自己的直连记录','R5 向两边介绍服务器网段','第一轮：R2、R4 各学到 1 跳','邻居把已学信息继续介绍','第二轮：R1、R3 学到服务器方向','在 R1 比较两个邻居的候选','继续交换，记录趋于稳定','A 把新请求交给 R1','按较短路径到达服务器 B','B 的回复按回程表交回 A','发生链路变化，先在两端检测','立即试一次，观察旧信息的局限','向仍相连的邻居报告变化','变化后第一轮：重新比较候选','变化后第二轮：继续逐跳更新','完成必要交换，检查稳定结果','A 再发新请求，验证当前可达性','按当前可用路径送到 B','沿当前回程表回复给 A','恢复选中链路，先恢复本地连接','继续学习，比较恢复后的路径','用新的往返验证恢复结果'] as const;
export function campusFrame(run:CampusRun,phase:number,p:number){
 if(!Number.isInteger(phase)||phase<0||phase>=24||!Number.isFinite(p))throw new RangeError('阶段须为 0—23，进度须为有限数');
 const progress=Math.max(0,Math.min(1,p)),done=progress===1;
 const at=(states:CampusState[],n:number)=>states[Math.min(n,states.length-1)];
 let state=run.initial;
 if(phase>4||phase===4&&progress>=.6)state=at(run.learning.states,1);
 if(phase>6||phase===6&&progress>=.6)state=at(run.learning.states,2);
 if(phase>=8)state=run.learning.final;
 if(phase>12||phase===12&&progress>=.6)state=run.detected;
 if(phase>15||phase===15&&progress>=.6)state=at(run.changed.states,1);
 if(phase>16||phase===16&&progress>=.6)state=at(run.changed.states,2);
 if(phase>=17)state=run.changed.final;
 if(phase>21||phase===21&&progress>=.6)state=run.restored;
 if(phase>22||phase===22&&progress>=.6)state=run.recovery.final;
 let packet:CampusNode[]=[],direction:'request'|'reply'='request',stop:CampusRouter|null=null;
 if(phase===9)packet=['A','R1'];
 if(phase===10)packet=run.before.request.nodes.slice(1);
 if(phase===11&&run.before.reply){packet=run.before.reply.nodes;direction='reply';}
 if(phase===13){packet=run.probe.nodes;stop=done?run.probe.stop:null;}
 if(phase===18)packet=['A','R1'];
 if(phase===19){packet=run.after.request.nodes.slice(1);stop=done?run.after.request.stop:null;}
 if(phase===20&&run.after.reply){packet=run.after.reply.nodes;direction='reply';stop=done?run.after.reply.stop:null;}
 if(phase===23){packet=progress<.5?run.repaired.request.nodes:run.repaired.reply?.nodes??[];direction=progress<.5?'request':'reply';}
 const requestAtB=(phase>10||phase===10&&done)&&phase<12?true:(phase===19&&done||phase===20)&&run.after.request.delivered;
 return {state,progress,packet,direction,stop,requestAtB,
  beforeComplete:!!run.before.reply?.delivered&&(phase>11||phase===11&&done),
  afterRequest:run.after.request.delivered&&(phase>19||phase===19&&done),afterComplete:!!run.after.reply?.delivered&&(phase>20||phase===20&&done),
  repairedComplete:!!run.repaired.reply?.delivered&&phase===23&&done};
}
export function campusCaption(run:CampusRun,phase:number){
 const path=(nodes:CampusNode[])=>nodes.join(' → '),cuts=run.config.cuts.map(id=>'R'+id[0]+'—R'+id[1]).join('、')||'不切断任何链路',route=run.changed.final.tables.R1.find(row=>row.network===CAMPUS_TARGET),changed=run.config.cuts.length>0;
 return [
  '5 台路由器组成一个小校园：R1 连教学楼 A，R3 连实验楼 C，R5 连服务器区 B。上方两段与下方三段都可连到服务器，先从局部信息学出路径。',
  '本节使用路由器，互联接口和业务接口均直接配置 IP，每段互联是独立 /30 子网。图中的闭合形状不代表把同一个二层广播域接成环。',
  '每台先认识自己的 C 直连记录。R5 直接知道 192.168.50.0/24；其他路由器尚未通过 RIP 学到它，不能根据整张图直接把全局答案填进表。',
  'R5 在两条相邻链路上分别介绍服务器网段。蓝色信息卡是邻居路由摘要，不是用户请求，也不是一份组播报文穿透多台设备。',
  '第一轮后，R2、R4 分别从相邻 R5 学到服务器方向，各为 1 跳。R1、R3 此时还没收到经过下一层传播的新信息。',
  'R2 和 R4 依据自己上一轮已知的信息生成更新。每台只和仍相连的邻居交流，不需要知道整个校园的完整拓扑。',
  '第二轮后，R1 经 R2 到服务器为 2 跳，R3 经 R4 为 2 跳。到同一目的的距离要站在当前交换机的位置计算。',
  'R1 比较邻居：经 R2 的候选是 1 + 1 = 2 跳，经 R3 的候选是 2 + 1 = 3 跳。RIP 选择较小跳数，不是按画出的线长或实时拥塞判断。',
  '继续一次交换确认记录稳定。备用线路物理上一直存在，但 R1 当前选择较短的 R2 方向；本节每个目的只保留一个教学下一跳。',
  'A 发送源为 192.168.10.10、目的为 192.168.50.100 的新请求，先交给默认网关 R1。这才是按路由表走的用户数据。',
  '正常请求：'+path(run.before.request.nodes)+'。R1、R2 查 RIP 记录，R5 用服务器区的直连记录交付；本节没有 NAT，最终目的 IP 保留。',
  '正常回复：'+path(run.before.reply!.nodes)+'。回程查的是 A 网段的记录，不能用去服务器的记录代替。',
  changed?'第 13 步切断 '+cuts+'。只有故障链路两端先检测到本地变化，并把受影响的选中路由标为不可用；远处交换机不会立刻同时知道。':'本轮不切断链路，各台保留稳定记录。可选择故障预设，再从第 13 步观察变化。',
  run.probe.delivered?'此时试发的去程仍能到服务器，说明这组变化没有切断当前选中路径；本步只观察这次试发的去程。':'立即试发沿当时的表走到 '+run.probe.stop+' 后无法继续。备用线连着，也不等于远处已自动获得并采用新信息；等待更新后要发新请求。',
  changed?'变化通过仍连通的邻接链路传播。不可达用 16 表示；本模型用毒性逆转，把“从你学来的路”向你回告为不可用，避免拿旧信息当作回去的备用路。':'没有新的故障信息需要传播。比较前后路由，确认正常周期交换不会凭空把距离改大。',
  '完成变化后的第一轮邻居交换，再查看 R1 的候选和记录。已选路径变坏也要更新，不能把动态路由写成永远只接受更小数字。',
  '再交换一轮，消息继续到更远的节点。轮次用于课堂慢放；实际触发更新、抖动、老化和保持条件会影响真实时序。',
  !route||route.hops>=16?'必要更新后，R1 对服务器网段仍不可达。若服务器区两条入口都断开，就没有可用备用路径；RIP 不能凭空修复断开的物理连接。':'这组变化的记录稳定后，R1 到服务器为 '+route.hops+' 跳，下一跳 '+route.nextHop+'。主路没受影响则不必换路，受影响时才可能采用更长的仍可达路径。',
  '现在由 A 重新发起一份请求。旧失败报文不会因路由更新而自动复活；重新验证才能说明当前状态是否可达。',
  run.after.request.delivered?'更新后的请求：'+path(run.after.request.nodes)+'。沿当前每台设备的表检查，不能只看到 R1 有记录就断言端到端已送达。':'当前仍未能送到服务器，请求停在 '+run.after.request.stop+'。检查被切断的链路集合，不构造服务器已收到的结果。',
  run.after.reply?'更新后的回复：'+path(run.after.reply.nodes)+'；返回路径也使用各台自己的当前表。':'本轮新请求没有送到 B，所以没有它对应的服务器回复；先恢复连通条件。',
  changed?'恢复刚才选中的链路。两端的相应直连记录先恢复；远端 RIP 记录还要继续交流更新，不能把“灯亮了”直接当成全网恢复最短路。':'本轮没有故障链路可恢复，继续观察稳定记录即可。',
  '恢复后的邻居信息继续传播，重新比较候选。更短路径重新可用时，再通过 RIP 学习选回；保持、触发及等价路由的真实实现以设备观察为准。',
  '重新做一次完整往返：'+path(run.repaired.request.nodes)+'；再按回程表返回 A。只有请求和回复真正完成，才把本次恢复验证标为成功。'
 ][phase];
}
