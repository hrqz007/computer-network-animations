export type NatClient='A'|'B';
export type NatNode=NatClient|'S1'|'R1'|'ISP'|'Server';
export type NatEndpoint={ip:string;port:number};
export type NatPacket={protocol:'tcp';source:NatEndpoint;destination:NatEndpoint};
export type NatBinding={client:NatClient;protocol:'tcp';inside:NatEndpoint;outside:NatEndpoint;remote:NatEndpoint};
export type NatConfig={portA:number;portB:number;enabled:boolean;capacity:1|2;removeB:boolean;replyTo:NatClient};
export const NAT_PUBLIC='198.51.100.2';
export const NAT_SERVER:NatEndpoint={ip:'203.0.113.80',port:80};
export const NAT_CLIENT_IP:Record<NatClient,string>={A:'192.168.10.10',B:'192.168.10.20'};
export const NAT_DEFAULT:NatConfig={portA:51000,portB:51000,enabled:true,capacity:2,removeB:false,replyTo:'B'};
export const endpointText=(endpoint:NatEndpoint)=>endpoint.ip+':'+endpoint.port;
const same=(a:NatEndpoint,b:NatEndpoint)=>a.ip===b.ip&&a.port===b.port;
export const validNatPort=(port:number)=>Number.isInteger(port)&&port>=1&&port<=65535;
export function allocatePat(table:readonly NatBinding[],client:NatClient,inside:NatEndpoint,remote:NatEndpoint,capacity:number){
 if(!validNatPort(inside.port)||!validNatPort(remote.port)||!Number.isInteger(capacity)||capacity<0)throw new RangeError('端口须为 1—65535，容量须为非负整数');
 const existing=table.find(row=>row.protocol==='tcp'&&same(row.inside,inside)&&same(row.remote,remote));
 if(existing)return {table:[...table],binding:existing,reason:'reused' as const};
 if(table.length>=capacity)return {table:[...table],binding:null,reason:'capacity' as const};
 const used=new Set(table.filter(row=>row.protocol==='tcp'&&row.outside.ip===NAT_PUBLIC).map(row=>row.outside.port));
 let port=inside.port;
 if(used.has(port)){port=51000;while(port<=65535&&used.has(port))port++;}
 if(port>65535)return {table:[...table],binding:null,reason:'ports' as const};
 const binding:NatBinding={client,protocol:'tcp',inside:{...inside},outside:{ip:NAT_PUBLIC,port},remote:{...remote}};
 return {table:[...table,binding],binding,reason:'created' as const};
}
export function reversePat(packet:NatPacket,table:readonly NatBinding[]){
 const binding=table.find(row=>row.protocol===packet.protocol&&same(row.outside,packet.destination)&&same(row.remote,packet.source));
 return binding?{binding,packet:{...packet,source:{...packet.source},destination:{...binding.inside}}}:null;
}
export type NatPreset='shared'|'distinct'|'disabled'|'limited'|'removed';
export function natPreset(id:NatPreset):NatConfig{
 if(id==='distinct')return {...NAT_DEFAULT,portB:51010};
 if(id==='disabled')return {...NAT_DEFAULT,enabled:false};
 if(id==='limited')return {...NAT_DEFAULT,capacity:1};
 if(id==='removed')return {...NAT_DEFAULT,removeB:true};
 return {...NAT_DEFAULT};
}
export function natExchange(config:NatConfig){
 if(!validNatPort(config.portA)||!validNatPort(config.portB)||(config.capacity!==1&&config.capacity!==2))throw new RangeError('请使用有效源端口及 1 或 2 个教学映射名额');
 let table:NatBinding[]=[];
 const flows=([['A',config.portA],['B',config.portB]] as const).map(([client,port])=>{
  const inside:NatEndpoint={ip:NAT_CLIENT_IP[client],port},original:NatPacket={protocol:'tcp',source:inside,destination:{...NAT_SERVER}};
  const allocation=config.enabled?allocatePat(table,client,inside,NAT_SERVER,config.capacity):null;
  if(allocation)table=allocation.table;
  const outgoing:NatPacket|null=!config.enabled?original:allocation?.binding?{...original,source:{...allocation.binding.outside}}:null;
  return {client,original,outgoing,binding:allocation?.binding??null,allocation:allocation?.reason??'disabled'};
 });
 const selected=flows.find(flow=>flow.client===config.replyTo)!;
 const active=config.removeB?table.filter(row=>row.client!=='B'):table;
 const response:NatPacket|null=selected.outgoing?{protocol:'tcp',source:{...NAT_SERVER},destination:{...selected.outgoing.source}}:null;
 const restored=response&&config.enabled?reversePat(response,active):null;
 const outcome=!response?'no-request':!config.enabled?'no-return-route':!restored?'no-binding':'translated';
 const replyPath:NatNode[]=!response?[]:config.enabled?['Server','ISP','R1']:['Server','ISP'];
 const reason=outcome==='no-request'?'所选电脑的访问报文未获转换名额，没有送到服务器；本轮不生成它的回包。':outcome==='no-return-route'?'未启用 PAT，报文保留私有源地址。此隔离拓扑的服务器可收到，但 ISP 未配置回私有 LAN 的路由，回包停在 ISP。':outcome==='no-binding'?'回包已到 R1，但 B 的动态映射在回包前被移除；本例无法还原内网目的，不画成已送到 B。':'R1 找到本例匹配记录，将回包目的还原为 '+endpointText(restored!.packet.destination)+'，再转发给 '+config.replyTo+'。';
 return {config,flows,table,active,selected,response,restored,outcome,replyPath,reason};
}
export type NatRun=ReturnType<typeof natExchange>;
export const NAT_PHASES=['先看两台电脑的地址','A 到 R1，建立第一条记录','A 的报文从外网口送出','B 到 R1，处理端口碰撞','B 的报文从外网口送出','服务器回包沿返回路径到达','R1 查表并还原回包目的','回到原来的电脑'] as const;
export function natFrame(run:NatRun,phase:number,p:number){
 const progress=Math.max(0,Math.min(1,p)),done=progress>=1;
 const aReady=phase>1||phase===1&&done,bReady=phase>3||phase===3&&done;
 const bindings=run.table.filter(row=>(row.client==='A'?aReady:bReady)&&!(phase>=5&&run.config.removeB&&row.client==='B'));
 const aAtServer=!!run.flows[0].outgoing&&(phase>2||phase===2&&done),bAtServer=!!run.flows[1].outgoing&&(phase>4||phase===4&&done);
 const reverseReady=run.outcome==='translated'&&(phase>6||phase===6&&progress>=.55);
 const replyAtRouter=!!run.response&&run.config.enabled&&(phase>5||phase===5&&done),delivered=run.outcome==='translated'&&phase>=7&&done;
 let packet:NatNode[]=[],header:NatPacket|null=null,direction:'outbound'|'inbound'=phase>=5?'inbound':'outbound';
 if(phase===0){packet=['A'];header=run.flows[0].original;}
 if(phase===1){packet=['A','S1','R1'];header=done&&run.flows[0].outgoing?run.flows[0].outgoing:run.flows[0].original;}
 if(phase===2){packet=run.flows[0].outgoing?['R1','ISP','Server']:['R1'];header=run.flows[0].outgoing??run.flows[0].original;}
 if(phase===3){packet=['B','S1','R1'];header=done&&run.flows[1].outgoing?run.flows[1].outgoing:run.flows[1].original;}
 if(phase===4){packet=run.flows[1].outgoing?['R1','ISP','Server']:['R1'];header=run.flows[1].outgoing??run.flows[1].original;}
 if(phase===5){packet=run.replyPath;header=run.response;}
 if(phase===6&&replyAtRouter){packet=['R1'];header=reverseReady?run.restored!.packet:run.response;}
 if(phase>=7&&run.outcome==='translated'){packet=['R1','S1',run.config.replyTo];header=run.restored!.packet;}
 const stop:'R1'|'ISP'|null=(phase===4&&!run.flows[1].outgoing||phase>=5&&run.outcome==='no-request')?'R1':phase>=5&&!run.config.enabled&&(phase>5||done)?'ISP':phase>=6&&run.outcome==='no-binding'?'R1':null;
 return {packet,header,direction,progress,bindings,aAtServer,bAtServer,replyAtRouter,reverseReady,delivered,stop};
}
export function natCaption(run:NatRun,phase:number){
 const a=run.flows[0],b=run.flows[1];
 if(phase===0)return 'A 与 B 各有私有 IP，可以恰好使用相同 TCP 源端口。这里的端口是报文中的数字，不是交换机网线插口。';
 if(phase===1)return !run.config.enabled?'R1 当前只按路由转发，不建立 PAT 映射，也不改 A 的源地址。':'R1 记下 A 的内外对应关系：'+endpointText(a.original.source)+' ↔ '+endpointText(a.binding!.outside)+'。本例优先保留可用源端口。';
 if(phase===2)return '服务器在这一侧看到的源是 '+endpointText(a.outgoing!.source)+'；目的仍是 '+endpointText(NAT_SERVER)+'。地址转换不替代向外的路由。';
 if(phase===3)return !run.config.enabled?'B 的报文也保留原来的私有源地址；没有 PAT 不等于路由器必然立即丢弃请求。':!b.binding?'本轮只给一个教学映射名额，已由 A 占用；B 在 R1 无法建立转换，不能画成已经送出。':b.binding.outside.port!==b.original.source.port?'B 的源端口与已有外部 TCP 端口碰撞，本例改为 '+b.binding.outside.port+'，用另一条记录区分两台电脑。':'B 的源端口仍可用，本例保留 '+b.original.source.port+'。PAT 并非每次都要把端口改成另一个数字。';
 if(phase===4)return b.outgoing?'B 在外部的源为 '+endpointText(b.outgoing.source)+'。服务器不需要根据家庭电脑的姓名决定回包目的。':'B 没有可用映射，本轮报文停在 R1；A 的已有记录仍可继续使用。';
 if(phase===5)return !run.response?run.reason:!run.config.enabled?run.reason:'服务器给 '+endpointText(run.response.destination)+' 回包，源仍是 '+endpointText(NAT_SERVER)+'。先到 R1，再检查转换表。';
 if(phase===6)return run.reason;
 return run.outcome==='translated'?'回包目的恢复成 '+endpointText(run.restored!.packet.destination)+'，送回 '+run.config.replyTo+'，不会把同一份回包交给另一台电脑。':run.reason;
}
