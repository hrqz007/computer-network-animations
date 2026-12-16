// Independent eight-router OSPF topology; each link is a separate routed /30.
export type OspfRouter='R1'|'R2'|'R3'|'R4'|'R5'|'R6'|'R7'|'R8';
export type OspfLink='12'|'25'|'13'|'34'|'45'|'26'|'67'|'78'|'84';
export type OspfNode=OspfRouter|'A'|'B'|'C';
export const OSPF_ROUTERS:OspfRouter[]=['R1','R2','R3','R4','R5','R6','R7','R8'];
type Link={id:OspfLink;a:OspfRouter;b:OspfRouter;network:string;aIp:string;bIp:string;aPort:string;bPort:string};
export const OSPF_LINKS:Link[]=[
 {id:'12',a:'R1',b:'R2',network:'10.0.12.0/30',aIp:'10.0.12.1',bIp:'10.0.12.2',aPort:'G0/0',bPort:'G0/0'},
 {id:'25',a:'R2',b:'R5',network:'10.0.25.0/30',aIp:'10.0.25.1',bIp:'10.0.25.2',aPort:'G0/1',bPort:'G0/0'},
 {id:'13',a:'R1',b:'R3',network:'10.0.13.0/30',aIp:'10.0.13.1',bIp:'10.0.13.2',aPort:'G0/1',bPort:'G0/0'},
 {id:'34',a:'R3',b:'R4',network:'10.0.34.0/30',aIp:'10.0.34.1',bIp:'10.0.34.2',aPort:'G0/1',bPort:'G0/0'},
 {id:'45',a:'R4',b:'R5',network:'10.0.45.0/30',aIp:'10.0.45.1',bIp:'10.0.45.2',aPort:'G0/1',bPort:'G0/1'},
 {id:'26',a:'R2',b:'R6',network:'10.0.26.0/30',aIp:'10.0.26.1',bIp:'10.0.26.2',aPort:'G0/2',bPort:'G0/0'},
 {id:'67',a:'R6',b:'R7',network:'10.0.67.0/30',aIp:'10.0.67.1',bIp:'10.0.67.2',aPort:'G0/1',bPort:'G0/0'},
 {id:'78',a:'R7',b:'R8',network:'10.0.78.0/30',aIp:'10.0.78.1',bIp:'10.0.78.2',aPort:'G0/1',bPort:'G0/0'},
 {id:'84',a:'R8',b:'R4',network:'10.0.84.0/30',aIp:'10.0.84.1',bIp:'10.0.84.2',aPort:'G0/1',bPort:'G0/2'}
];
export const OSPF_LANS=[
 {node:'A' as const,owner:'R1' as const,network:'192.168.10.0/24',gateway:'192.168.10.1',host:'192.168.10.10',port:'G0/2',name:'教学楼 A'},
 {node:'C' as const,owner:'R3' as const,network:'192.168.30.0/24',gateway:'192.168.30.1',host:'192.168.30.30',port:'G0/2',name:'实验楼 C'},
 {node:'B' as const,owner:'R5' as const,network:'192.168.50.0/24',gateway:'192.168.50.1',host:'192.168.50.100',port:'G0/2',name:'服务器区 B'}
];
export const OSPF_TARGET='192.168.50.0/24',OSPF_RETURN='192.168.10.0/24';
export type OspfConfig={upper:number;lower:number;bridge?:number;cuts:OspfLink[]};
export const OSPF_DEFAULT:OspfConfig={upper:10,lower:2,bridge:4,cuts:['34']};
export type OspfPreset='weighted'|'upper'|'equal'|'isolated'|'bridge';
export function ospfPreset(id:OspfPreset):OspfConfig{return id==='bridge'?{upper:10,lower:2,bridge:1,cuts:['34']}:id==='upper'?{upper:1,lower:2,bridge:4,cuts:['34']}:id==='equal'?{upper:3,lower:2,bridge:4,cuts:['34']}:id==='isolated'?{upper:10,lower:2,bridge:4,cuts:['25','45']}:{...OSPF_DEFAULT,cuts:[...OSPF_DEFAULT.cuts]};}
export const ospfRouterId=(id:OspfRouter)=>Array(4).fill(id.slice(1)).join('.');
export const ospfCost=(config:OspfConfig,id:OspfLink)=>id==='12'||id==='25'?config.upper:['13','34','45'].includes(id)?config.lower:config.bridge??4;
export type OspfLsa={origin:OspfRouter;version:number;links:{to:OspfRouter;cost:number}[];stubs:{network:string;cost:number}[]};
export type OspfDb=Partial<Record<OspfRouter,OspfLsa>>;
export type OspfRoute={network:string;kind:'C'|'O';cost:number;next:OspfRouter[]};
export type OspfState={down:OspfLink[];dbs:Record<OspfRouter,OspfDb>;ribs:Record<OspfRouter,OspfRoute[]>};
const copy=<T,>(value:T):T=>JSON.parse(JSON.stringify(value));
export function ospfNeighbors(down:readonly OspfLink[],owner:OspfRouter){return OSPF_LINKS.filter(link=>!down.includes(link.id)&&(link.a===owner||link.b===owner)).map(link=>({id:link.a===owner?link.b:link.a,ip:link.a===owner?link.bIp:link.aIp,port:link.a===owner?link.aPort:link.bPort,link:link.id}));}
function valid(config:OspfConfig){if([config.upper,config.lower,config.bridge??4].some(n=>!Number.isInteger(n)||n<1||n>50)||new Set(config.cuts).size!==config.cuts.length||config.cuts.some(id=>!OSPF_LINKS.some(link=>link.id===id)))throw new RangeError('Cost 须为 1—50 整数，断线不能重复或超出拓扑');}
function localRoutes(owner:OspfRouter):OspfRoute[]{return OSPF_LANS.filter(lan=>lan.owner===owner).map(lan=>({network:lan.network,kind:'C',cost:0,next:[]}));}
export function ospfLsa(config:OspfConfig,origin:OspfRouter,down:OspfLink[],version:number):OspfLsa{return {origin,version,links:ospfNeighbors(down,origin).map(n=>({to:n.id,cost:ospfCost(config,n.link)})),stubs:OSPF_LANS.filter(lan=>lan.owner===origin).map(lan=>({network:lan.network,cost:1}))};}
export function ospfStart(config:OspfConfig,withLsa=true):OspfState{valid(config);return {down:[],dbs:Object.fromEntries(OSPF_ROUTERS.map(id=>[id,withLsa?{[id]:ospfLsa(config,id,[],1)}:{}])) as OspfState['dbs'],ribs:Object.fromEntries(OSPF_ROUTERS.map(id=>[id,localRoutes(id)])) as OspfState['ribs']};}
export function ospfInstallLsa(db:OspfDb,lsa:OspfLsa):OspfDb{const old=db[lsa.origin];return !old||lsa.version>old.version?{...copy(db),[lsa.origin]:copy(lsa)}:copy(db);}
export function ospfFloodRound(previous:OspfState){
 const state=copy(previous),deliveries:{from:OspfRouter;to:OspfRouter;origins:OspfRouter[]}[]=[];
 for(const from of OSPF_ROUTERS)for(const neighbor of ospfNeighbors(previous.down,from)){
  const accepted:OspfRouter[]=[];
  for(const lsa of Object.values(previous.dbs[from]))if(!state.dbs[neighbor.id][lsa.origin]||lsa.version>state.dbs[neighbor.id][lsa.origin]!.version){state.dbs[neighbor.id]=ospfInstallLsa(state.dbs[neighbor.id],lsa);accepted.push(lsa.origin);}
  if(accepted.length)deliveries.push({from,to:neighbor.id,origins:accepted});
 }
 return {state,deliveries};
}
export function ospfFlood(start:OspfState){const states=[copy(start)],waves:ReturnType<typeof ospfFloodRound>['deliveries'][]=[];let stable=false;for(let i=0;i<20;i++){const next=ospfFloodRound(states[states.length-1]);waves.push(next.deliveries);states.push(next.state);if(JSON.stringify(next.state.dbs)===JSON.stringify(states[states.length-2].dbs)){stable=true;break;}}if(!stable)throw new Error('LSA 泛洪未在教学轮次上限内稳定');return {states,waves,final:states[states.length-1]};}
export type SpfSnapshot={settled:OspfRouter[];distance:Record<OspfRouter,number|null>;parent:Partial<Record<OspfRouter,OspfRouter>>;next:Record<OspfRouter,OspfRouter[]>;picked:OspfRouter|null};
export function ospfSpf(db:OspfDb,root:OspfRouter){
 const distance=Object.fromEntries(OSPF_ROUTERS.map(id=>[id,id===root?0:Infinity])) as Record<OspfRouter,number>,parent:SpfSnapshot['parent']={},next=Object.fromEntries(OSPF_ROUTERS.map(id=>[id,[] as OspfRouter[]])) as SpfSnapshot['next'],settled:OspfRouter[]=[],steps:SpfSnapshot[]=[];
 const save=(picked:OspfRouter|null)=>steps.push({settled:[...settled],distance:Object.fromEntries(OSPF_ROUTERS.map(id=>[id,Number.isFinite(distance[id])?distance[id]:null])) as SpfSnapshot['distance'],parent:{...parent},next:copy(next),picked});save(null);
 while(true){const u=OSPF_ROUTERS.filter(id=>!settled.includes(id)&&Number.isFinite(distance[id])&&!!db[id]).sort((a,b)=>distance[a]-distance[b]||a.localeCompare(b))[0];if(!u)break;settled.push(u);
  for(const link of db[u]!.links){const v=link.to;if(!db[v]?.links.some(back=>back.to===u)||settled.includes(v))continue;const candidate=distance[u]+link.cost,hops=u===root?[v]:next[u];
   if(candidate<distance[v]){distance[v]=candidate;parent[v]=u;next[v]=[...hops];}else if(candidate===distance[v])next[v]=[...new Set([...next[v],...hops])].sort();
  }save(u);
 }
 const routes:OspfRoute[]=localRoutes(root);
 for(const lsa of Object.values(db))for(const stub of lsa.stubs)if(lsa.origin!==root&&Number.isFinite(distance[lsa.origin]))routes.push({network:stub.network,kind:'O',cost:distance[lsa.origin]+stub.cost,next:[...next[lsa.origin]]});
 return {steps,distance,tree:parent,routes:routes.sort((a,b)=>a.network.localeCompare(b.network))};
}
export function ospfInstall(state:OspfState){const result=copy(state);for(const id of OSPF_ROUTERS)result.ribs[id]=ospfSpf(state.dbs[id],id).routes;return result;}
export function ospfLinkChange(previous:OspfState,config:OspfConfig,down:OspfLink[]){valid({...config,cuts:down});const state=copy(previous);state.down=[...down].sort();
 for(const id of OSPF_ROUTERS){const old=ospfNeighbors(previous.down,id).map(n=>n.id),live=ospfNeighbors(down,id).map(n=>n.id);if(JSON.stringify(old)!==JSON.stringify(live)){const lsa=ospfLsa(config,id,down,(state.dbs[id][id]?.version??0)+1);state.dbs[id]=ospfInstallLsa(state.dbs[id],lsa);state.ribs[id]=state.ribs[id].map(row=>({...row,next:row.next.filter(n=>live.includes(n))})).filter(row=>row.kind==='C'||row.next.length>0);}}
 return state;
}
export function ospfTrace(state:OspfState,destination:'A'|'B'){
 const target=destination==='B'?OSPF_TARGET:OSPF_RETURN;let current:OspfRouter=destination==='B'?'R1':'R5';const nodes:OspfNode[]=[destination==='B'?'A':'B',current],seen=new Set<OspfRouter>();
 for(let i=0;i<16;i++){if(seen.has(current))return {nodes,delivered:false,stop:current};seen.add(current);const route:OspfRoute|undefined=state.ribs[current].find(row=>row.network===target);if(!route)return {nodes,delivered:false,stop:current};if(route.kind==='C'){nodes.push(destination);return {nodes,delivered:true,stop:null};}const hop:OspfRouter|undefined=route.next[0];if(!hop||!ospfNeighbors(state.down,current).some(n=>n.id===hop))return {nodes,delivered:false,stop:current};current=hop;nodes.push(current);}return {nodes,delivered:false,stop:current};
}
export function ospfRun(config:OspfConfig){valid(config);const empty=ospfStart(config,false),local=ospfStart(config),startup=ospfFlood(local),normal=ospfInstall(startup.final),detected=ospfLinkChange(normal,config,config.cuts),fault=ospfFlood(detected),changed=ospfInstall(fault.final),restored=ospfLinkChange(changed,config,[]),repair=ospfFlood(restored),repaired=ospfInstall(repair.final);
 const pair=(state:OspfState)=>{const request=ospfTrace(state,'B');return {request,reply:request.delivered?ospfTrace(state,'A'):null};};
 return {config:copy(config),empty,local,startup,normal,detected,fault,changed,restored,repair,repaired,before:pair(normal),probe:ospfTrace(detected,'B'),after:pair(changed),recovery:pair(repaired)};
}
export type OspfRun=ReturnType<typeof ospfRun>;
export const OSPF_PHASES=['八台路由器，三组互联路径','Area 0、Router ID 与接口','Hello：先发现身边的邻居','双向确认，还没同步全部地图','交换摘要、请求与确认，建立 Full 邻接','每台描述自己的连接与 Cost','第一波：把本地描述交给邻居','继续转交，LSA 传播得更远','对照数据库：描述趋于一致','从 R1 为根开始 SPF','逐个确定更近的路口并更新候选','完成最短路径树，安装 O 路由','比较两条路径的累计 Cost','A 的新请求按选中路径到 B','B 按回程路由回复给 A','切断链路：两端先发现变化','两端发布更高版本的本地描述','新版 LSA 向相邻设备传播','继续传播，远端逐步更新数据库','等待当前连通部分的描述稳定','各台重新 SPF，再更新路由','A 再发一份请求验证当前路径','收到请求，才有对应回复','恢复链路并重建邻接，更新本地描述','恢复信息继续泛洪，合并新版描述','再做 SPF，比较恢复后的 Cost','用新的请求验证恢复路径','对应回复返回，回顾与 RIP 的区别'] as const;
export function ospfFrame(run:OspfRun,phase:number,p:number){if(!Number.isInteger(phase)||phase<0||phase>=28||!Number.isFinite(p))throw new RangeError('阶段 0—27，进度须为有限数');const progress=Math.max(0,Math.min(1,p)),done=progress===1,at=(states:OspfState[],i:number)=>states[Math.min(i,states.length-1)];let state=run.empty;
 if(phase>=5)state=run.local;if(phase>6||phase===6&&progress>=.6)state=at(run.startup.states,1);if(phase>7||phase===7&&progress>=.6)state=run.startup.final;if(phase>=11)state=run.normal;
 if(phase>15||phase===15&&progress>=.6)state=run.detected;if(phase>17||phase===17&&progress>=.6)state=at(run.fault.states,1);if(phase>18||phase===18&&progress>=.6)state=at(run.fault.states,2);if(phase>=19)state=run.fault.final;if(phase>=20)state=run.changed;
 if(phase>23||phase===23&&progress>=.6)state=run.restored;if(phase>24||phase===24&&progress>=.6)state=run.repair.final;if(phase>=25)state=run.repaired;
 let packet:OspfNode[]=[],direction:'request'|'reply'='request',stop:OspfRouter|null=null;
 if(phase===13)packet=run.before.request.nodes;if(phase===14&&run.before.reply){packet=run.before.reply.nodes;direction='reply';}
 if(phase===21){packet=run.after.request.nodes;stop=done?run.after.request.stop:null;}if(phase===22&&run.after.reply){packet=run.after.reply.nodes;direction='reply';stop=done?run.after.reply.stop:null;}
 if(phase===26)packet=run.recovery.request.nodes;if(phase===27&&run.recovery.reply){packet=run.recovery.reply.nodes;direction='reply';}
 return {state,progress,packet,direction,stop,beforeDone:!!run.before.reply?.delivered&&(phase>14||phase===14&&done),afterRequest:run.after.request.delivered&&(phase>21||phase===21&&done),afterDone:!!run.after.reply?.delivered&&(phase>22||phase===22&&done),repairDone:!!run.recovery.reply?.delivered&&phase===27&&done};
}
export function ospfCaption(run:OspfRun,phase:number){const config=run.config,path=(nodes:OspfNode[])=>nodes.join(' → '),row=(state:OspfState)=>state.ribs.R1.find(r=>r.network===OSPF_TARGET),route=(state:OspfState)=>{const r=row(state);return !r?'没有可用 O 路由':r.cost+'，下一跳 '+r.next.join(' / ');},cuts=config.cuts.map(id=>'R'+id[0]+'—R'+id[1]).join('、');return [
 '八台路由器、九条互联；新增 R2—R6—R7—R8—R4 备用支路。上方每段 Cost '+config.upper+'，下方每段 Cost '+config.lower+'，备用支路每段 Cost '+(config.bridge??4)+'，三个业务 LAN 出口 Cost 均为 1；Cost 是明确设定的教学度量。',
 '八个唯一 Router ID、一个 Area 0。路由器互联接口直接配置 IP，并显式配置 OSPF point-to-point；本节先排除广播网络的 DR/BDR 选举。',
 'Hello 用于发现与维护邻居。接口起来、Hello 到达、路由安装、用户通信是不同事件；尚不能据此宣布 B 已收到请求。',
 '在相邻 Hello 里看到自己的 ID，表示双向确认。点到点接口下一步仍需形成邻接并同步数据库。',
 'DBD 对照摘要，LSR 请求需要的内容，LSU 携带 LSA，LSAck 确认。这里合并 ExStart、Exchange、Loading；Full 表示邻接同步就绪，不表示用户数据已送达。',
 '八台各自形成自己的 Router-LSA。此图只展开路由节点邻接与三个业务前缀；版本 v1 是教学版本，未逐字节构造真实 LSA。',
 '第一波只从上一波快照向相邻节点传送描述。一台不能在同一波收到远处描述后，又瞬间把它跨过第二条链路送完。',
 '继续传播其他作者的描述，作者与版本保持。真实可靠泛洪还包括确认、重传和老化，本图逐波重点观察较新描述的安装。',
 '正常连通区域的描述趋于一致。点选各台查看 LSDB，但不要把数据库相同误认为根、下一跳和路由表全部相同。',
 '从本台为根执行 SPF：先确定自身，再更新相邻的候选距离。下方表格可重放每一步，∞ 表示当前尚不可达。',
 '反复从尚未确定的候选中选累计 Cost 最小者，再尝试更新相邻节点。本图的树是最短路径树，不是全网边权总和最小的最小生成树。',
 'SPF 完成后才安装路由。R1 到 B 的当前 Cost 为 '+route(run.normal)+'；到服务器网段需在到 R5 的距离上再加 LAN 出口 Cost 1。',
 '上方 '+config.upper+' + '+config.upper+' + 1 = '+(2*config.upper+1)+'；下方 '+config.lower+' + '+config.lower+' + '+config.lower+' + 1 = '+(3*config.lower+1)+'；经备用支路 R1—R2—R6—R7—R8—R4—R5 的候选 Cost '+(config.upper+4*(config.bridge??4)+config.lower+1)+'。比较所有可达路径的累计 Cost；等价时可有多个下一跳，动画只选一个有效方向走。',
 '故障前新请求：'+path(run.before.request.nodes)+'。各台使用自己的当前表，没有 NAT，最终目的仍为服务器 B。',
 '对应回复：'+path(run.before.reply!.nodes)+'。回复查的是 A 网段，完成后才标记故障前往返成功。',
 cuts?'此刻切断 '+cuts+'，两端先检测并处理本地受影响路线，远处仍可能保留旧记录；先点选两端与 R1 比较。':'本轮没有选中断线，接口、邻接与本地描述保持。仍可观察正常维护与稳定记录。',
 cuts?'发生本地连接变化的作者发布更高版本，其他节点不会同时拥有它。旧 LSA 不会因为老师看到断线就在远端自动消失。':'没有连接变化，无须凭空给 LSA 增加故障版本。',
 '新版描述经仍连通的邻接传播。只替换较旧版本；数据库改变后，转发表暂未在本分镜重算，两个状态有意分开。',
 '再向更远节点传播。逐波实验可以检查每一波与每台 LSDB；相邻设备和远方作者不是同一个概念。',
 '完成当前连通部分所需传播。若网络分区，各部分收不到对方的最新内容；LSDB 里保留一份旧描述，也不保证连接仍可用。',
 '各台根据自己的更新后 LSDB 做 SPF 并安装路由。此时 R1 对 B：'+route(run.changed)+'。不是由一个中央节点替全网填写下一跳。',
 run.after.request.delivered?'新请求：'+path(run.after.request.nodes)+'。只有按沿途每台当前表实际送到 B，才记作请求到达。':'本组条件下 A 的新请求停在 '+run.after.request.stop+'，没有送到 B。协议无法凭空生成一条物理连线。',
 run.after.reply?'对应回复：'+path(run.after.reply.nodes)+'。去程和回程分别查表，本次完成后才记作变化后往返成功。':'没有请求到达 B，因此不生成它对应的回复；请检查连通条件，再恢复链路。',
 '恢复选中的互联，重新完成邻居与数据库同步，再形成恢复邻接的本地描述。本幕合并该过程，实际需要 Hello、同步及相应计时。',
 '把恢复后的新版描述经邻接继续传播。逐波观察能看到不同节点先后取得版本，不能把收到第一份更新当成全网恢复。',
 '再执行 SPF 并安装结果。恢复后 R1 对 B：'+route(run.repaired)+'。Cost 相同的路径可形成等价下一跳集合。',
 '新的恢复验证请求：'+path(run.recovery.request.nodes)+'。此前失败的旧报文不会因路由更新自动复活。',
 '对应回复返回 A，完成恢复验证。回顾：邻居维护、LSA 泛洪、LSDB、SPF、路由表与数据交付各有用途。RIP 的跳数学习与本节的链路状态机制要分开理解。'
 ][phase];}
