export type RipRouter='R1'|'R2'|'R3';
export type RipNode=RipRouter|'A'|'B';
export const RIP_ROUTERS:RipRouter[]=['R1','R2','R3'];
export const RIP_NETWORKS={A:'192.168.10.0/24',B:'192.168.30.0/24',left:'10.0.12.0/30',right:'10.0.23.0/30'} as const;
export const RIP_HOST={A:'192.168.10.10',B:'192.168.30.20'};
// distance=0 labels a connected route in this teaching table. It is NOT an on-wire RIP Metric of zero.
export type RipRoute={network:string;kind:'C'|'R';distance:number;via:string|null;from:RipRouter|null;port:string};
export type RipTables=Record<RipRouter,RipRoute[]>;
export type RipConfig={r2Enabled:boolean;advertiseB:boolean;waves:1|2};
export const RIP_DEFAULT:RipConfig={r2Enabled:true,advertiseB:true,waves:2};
export type RipPreset='normal'|'middle-off'|'omitted'|'first-wave';
export function ripPreset(id:RipPreset):RipConfig{return {...RIP_DEFAULT,...(id==='middle-off'?{r2Enabled:false}:id==='omitted'?{advertiseB:false}:id==='first-wave'?{waves:1 as const}:{})};}
const links:Record<RipRouter,Partial<Record<RipRouter,{via:string;port:string}>>>={
 R1:{R2:{via:'10.0.12.2',port:'G0/1'}},R2:{R1:{via:'10.0.12.1',port:'G0/0'},R3:{via:'10.0.23.2',port:'G0/1'}},R3:{R2:{via:'10.0.23.1',port:'G0/0'}}
};
const connected=(network:string,port:string):RipRoute=>({network,port,kind:'C',distance:0,via:null,from:null});
export function initialRipTables():RipTables{return {R1:[connected(RIP_NETWORKS.A,'G0/0'),connected(RIP_NETWORKS.left,'G0/1')],R2:[connected(RIP_NETWORKS.left,'G0/0'),connected(RIP_NETWORKS.right,'G0/1')],R3:[connected(RIP_NETWORKS.right,'G0/0'),connected(RIP_NETWORKS.B,'G0/1')]};}
const copy=(tables:RipTables):RipTables=>({R1:tables.R1.map(row=>({...row})),R2:tables.R2.map(row=>({...row})),R3:tables.R3.map(row=>({...row}))});
const enabled=(id:RipRouter,config:RipConfig)=>id!=='R2'||config.r2Enabled;
export function ripMessage(tables:RipTables,sender:RipRouter,receiver:RipRouter,network:string,config:RipConfig){
 const link=links[receiver][sender];if(!link)throw new RangeError('只交换相邻路由器的 RIP 信息');
 const row=tables[sender].find(entry=>entry.network===network),sent=enabled(sender,config),listened=enabled(receiver,config);
 const advertised=sent&&!!row&&!(sender==='R3'&&network===RIP_NETWORKS.B&&!config.advertiseB)&&row.from!==receiver;
 // The card shows the sender's routing-table distance; it does not serialize the RIP RTE Metric field.
 const candidate=advertised?Math.min(16,row!.distance+1):null;
 return {sender,receiver,network,sent,listened,advertised,senderDistance:advertised?row!.distance:null,candidate,via:link.via,port:link.port,accepted:advertised&&listened&&candidate!==null&&candidate<16};
}
export function ripLearningRound(previous:RipTables,config:RipConfig):RipTables{
 const next=copy(previous);
 for(const receiver of RIP_ROUTERS)for(const sender of Object.keys(links[receiver]) as RipRouter[]){
  for(const entry of previous[sender]){
   const message=ripMessage(previous,sender,receiver,entry.network,config);if(!message.accepted)continue;
   const existing=next[receiver].find(row=>row.network===entry.network);
   if(existing?.kind==='C'||existing&&existing.distance<=message.candidate!)continue;
   const route:RipRoute={network:entry.network,kind:'R',distance:message.candidate!,via:message.via,from:sender,port:message.port};
   if(existing)next[receiver]=next[receiver].map(row=>row.network===entry.network?route:row);else next[receiver].push(route);
  }
 }
 return next;
}
export function ripTrace(tables:RipTables,target:'A'|'B'){
 const start:RipRouter=target==='B'?'R1':'R3',origin=target==='B'?'A':'B',network=RIP_NETWORKS[target],nodes:RipNode[]=[origin,start];
 let current:RipRouter=start;const seen=new Set<RipRouter>();
 for(let i=0;i<4;i++){
  if(seen.has(current))return {nodes,delivered:false,stoppedAt:current};seen.add(current);
  const entry:RipRoute|undefined=tables[current].find(row=>row.network===network);if(!entry||entry.distance>=16)return {nodes,delivered:false,stoppedAt:current};
  if(entry.kind==='C'){nodes.push(target);return {nodes,delivered:true,stoppedAt:null};}
  if(!entry.from||!links[current][entry.from])return {nodes,delivered:false,stoppedAt:current};
  current=entry.from;nodes.push(current);
 }
 return {nodes,delivered:false,stoppedAt:current};
}
export function ripRun(config:RipConfig){
 if(config.waves!==1&&config.waves!==2)throw new RangeError('观察 1 或 2 轮学习');
 const initial=initialRipTables(),first=ripLearningRound(initial,config),second=ripLearningRound(first,config),final=config.waves===1?first:second;
 const outbound=ripTrace(final,'B'),inbound=outbound.delivered?ripTrace(final,'A'):null;
 return {config:{...config},initial,first,second,final,outbound,inbound,
  firstMessage:ripMessage(initial,'R3','R2',RIP_NETWORKS.B,config),
  nextMessage:ripMessage(first,'R2','R1',RIP_NETWORKS.B,config),
  reverseMessage:ripMessage(first,'R2','R3',RIP_NETWORKS.A,config)};
}
export type RipRun=ReturnType<typeof ripRun>;
export const RIP_PHASES=['认识两端网段与三个路口','先只有各自的直连路由','启用 RIPv2，准备交换信息','R3 向 R2 介绍 B 网段','R2 记录：去 B，经 R3，1 跳','完成第一轮相邻交换','R2 重新向 R1 介绍 B 网段','R1 记录：去 B，经 R2，2 跳','另一方向：R2 向 R3 介绍 A','R3 记录：去 A，经 R2，2 跳','观察两轮后的学习结果','A 写好请求，交给本地网关','R1 查学到的路由，转交 R2','R2 查学到的路由，转交 R3','R3 用直连路由交给 B','B 准备回复，先交给 R3','R3、R2 按回程记录传递','R1 用直连路由交回 A'] as const;
export function ripFrame(run:RipRun,phase:number,p:number){
 if(!Number.isInteger(phase)||phase<0||phase>=18||!Number.isFinite(p))throw new RangeError('阶段须为 0—17，进度须为有限数');
 const progress=Math.max(0,Math.min(1,p)),done=progress===1;
 let tables=copy(run.initial);
 if(phase>4||phase===4&&progress>=.6){const learned=run.first.R2.find(row=>row.network===RIP_NETWORKS.B);if(learned&&!tables.R2.some(row=>row.network===learned.network))tables.R2.push({...learned});}
 if(phase>5||phase===5&&done)tables=copy(run.first);
 if(run.config.waves===2&&(phase>7||phase===7&&progress>=.6))tables.R1=run.second.R1.map(row=>({...row}));
 if(run.config.waves===2&&(phase>9||phase===9&&progress>=.6))tables=copy(run.second);
 let control:ReturnType<typeof ripMessage>|null=null;
 if(phase===3||phase===4)control=run.firstMessage;
 if((phase===6||phase===7)&&run.config.waves===2)control=run.nextMessage;
 if((phase===8||phase===9)&&run.config.waves===2)control=run.reverseMessage;
 let packet:RipNode[]=[],direction:'request'|'reply'=phase>=15?'reply':'request';
 const out=run.outbound;
 if(phase===11)packet=['A','R1'];
 if(phase===12)packet=out.nodes.includes('R2')?['R1','R2']:['R1'];
 if(phase===13)packet=out.nodes.includes('R3')?['R2','R3']:[out.stoppedAt??'R1'];
 if(phase===14)packet=out.delivered?['R3','B']:[out.stoppedAt??'R1'];
 if(phase===15&&run.inbound)packet=['B','R3'];
 if(phase===16&&run.inbound)packet=run.inbound.nodes.includes('R1')?['R3','R2','R1']:run.inbound.nodes.slice(1);
 if(phase===17&&run.inbound)packet=run.inbound.delivered?['R1','A']:[run.inbound.stoppedAt??'R3'];
 const stoppedAt=phase>=12&&!out.delivered?out.stoppedAt:phase>=16&&run.inbound&&!run.inbound.delivered?run.inbound.stoppedAt:null;
 return {progress,tables,control,packet,direction,stoppedAt,
  requestAtB:out.delivered&&(phase>14||phase===14&&done),replyAtA:!!run.inbound?.delivered&&phase===17&&done,
  r1KnowsB:tables.R1.some(row=>row.network===RIP_NETWORKS.B),r3KnowsA:tables.R3.some(row=>row.network===RIP_NETWORKS.A)};
}
export function ripCaption(run:RipRun,phase:number){
 const reason=!run.config.r2Enabled?'R2 本轮从启动就未启用 RIP；它的直连路由仍在，但不会替两边学习、发布远端信息。':!run.config.advertiseB?'R3 本地仍有 B 的直连路由，但没有把 B 网段纳入本次 RIP 宣告；邻居不会凭空知道它。':run.config.waves===1?'本轮把观察停在第一轮结束：R2 已学到两端 LAN，R1 还没学到 B，R3 还没学到 A。真实设备仍会继续更新，不是永久故障。':'';
 if(phase>=11&&!run.outbound.delivered)return phase===11?'A 仍可把目标为 192.168.30.20 的请求交给本地网关；先看网关有没有远端记录。':'请求到 R1 后没有去 B 网段的匹配路由，本隔离拓扑也没有静态或默认路由，不能交付到 B。'+reason;
 if((phase===6||phase===7||phase===8||phase===9)&&run.config.waves===1)return reason;
 if(phase===5&&!run.config.r2Enabled)return reason+' 本轮各自仍只认识直连网络。';
 if((phase===3||phase===4)&&!run.firstMessage.accepted)return reason;
 if((phase===6||phase===7)&&!run.nextMessage.accepted)return reason;
 if((phase===8||phase===9)&&!run.reverseMessage.accepted)return reason;
 return [
  'A 与 B 在不同 LAN，中间经过 R1、R2、R3。先学习两端网段怎样被知道，再发一份新的数据验证；这不是 NAT，数据的两端 IP 不在中途改成路由器地址。',
  '接口正常后，各设备先有自己的 C 直连记录。R1 直接认识 A 网段，R3 直接认识 B 网段；R1 此时还不知道怎样去远方的 B。',
  '本节采用 version 2、no auto-summary，参与的设备选择相应直连网络。配置是启用学习过程，不是用 network 命令手工填写远端下一跳。'+(!run.config.r2Enabled?' 本轮 R2 保持未启用。':''),
  'R3 在与 R2 相连的链路上发送更新，介绍 192.168.30.0/24。信息卡展示 R3 的表视角“直连”；它不是发给远端电脑的用户数据。',
  'R2 从相邻 R3 学到 B 网段，记为 R、1 跳，下一跳为发送邻居 10.0.23.2。R3 直接连接目标网段，R2 经这个相邻路由器抵达，所以表中距离为 1。',
  '其他方向的第一轮交换也完成：R2 学到 A，R1/R3 学到更远的中转网段。第一轮每台只能使用这轮开始时邻居已有的信息；这里按轮次慢放，不预测实际同时发送。',
  'R2 已有“经 R3 去 B”的信息，现在由 R2 生成自己的下一份更新，发给相邻 R1。不是把 R3 的同一个组播报文一路转发到 R1。',
  '从 R1 看，去 B 要先经过 R2，因此在邻居已知距离 1 的基础上再多一跳，记录为 R、2 跳；下一跳为相邻 R2 的 10.0.12.2。',
  '回程也要有记录。R2 把它从 R1 学到的 A 网段介绍给相邻 R3；R3 不能只会把请求交给 B，却不知道回 A 的方向。',
  'R3 记录 A 网段为 R、2 跳，下一跳 10.0.23.1。现在 A → B 与 B → A 的两端 LAN 方向都具备路径。',
  reason||'本线形拓扑在两轮学习后，三台设备都有需要的远端路由；继续交换不会产生新的更短记录。动画不把两轮等同固定秒数，也不代表真实设备都同步更新。',
  'A 写下源 192.168.10.10、目的 192.168.30.20，先交给网关 R1。现在移动的是用户请求，和刚才的路由信息卡是两类通信。',
  'R1 找到 R 192.168.30.0/24，经 10.0.12.2 出 G0/1。它只要知道下一跳，不需要在用户数据中附上三台路由器的完整行程单。',
  'R2 查到 B 网段的 RIP 记录，下一跳 10.0.23.2，经 G0/1 转交 R3。源、目的 IP 仍为 A 与 B，链路的收发对象逐跳改变。',
  'R3 直接连接 B 网段，用 C 记录把请求交付 B。直连记录不会因为启用 RIP 就全部变成 R；B 收到后才准备这次回复。',
  'B 给 A 回复，源为 192.168.30.20，目的为 192.168.10.10。A 不在 B 本地网段，回复先交给自己的默认网关 R3。',
  'R3 按学到的 A 网段走向 R2，R2 再走向 R1。回程需要自己的记录，不能把去 B 的那条记录拿来替代回 A。',
  'R1 直接连接 A 网段，用 C 记录交给 A，完成本轮往返。路由协议负责学路，实际每一份用户数据仍要按当前路由表逐跳转发。'
 ][phase];
}
