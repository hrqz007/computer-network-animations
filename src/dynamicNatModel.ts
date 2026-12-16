import type {NatPacket} from './natModel';
export type PoolClient='A'|'B'|'C';
export type PoolNode=PoolClient|'S1'|'R1'|'ISP'|'Server';
export type PoolBinding={client:PoolClient;inside:string;outside:string};
export type DynamicNatConfig={poolSize:1|2|3;releaseA:boolean};
export const POOL_CLIENT_IP:Record<PoolClient,string>={A:'192.168.10.10',B:'192.168.10.20',C:'192.168.10.30'};
export const POOL_ADDRESSES=['192.0.2.100','192.0.2.101','192.0.2.102'] as const;
export const POOL_SERVER={ip:'203.0.113.80',port:80};
export const DYNAMIC_NAT_DEFAULT:DynamicNatConfig={poolSize:2,releaseA:true};
export type DynamicNatPreset='normal'|'held'|'expanded'|'one';
export function dynamicNatPreset(id:DynamicNatPreset):DynamicNatConfig{
 return id==='held'?{poolSize:2,releaseA:false}:id==='expanded'?{poolSize:3,releaseA:false}:id==='one'?{poolSize:1,releaseA:true}:{...DYNAMIC_NAT_DEFAULT};
}
export const DYNAMIC_NAT_PHASES=[
 '三台电脑，地址池有多少？','先建地址池，转换表仍为空','A 的请求到达 R1','给 A 分配一个完整外部 IP','A 改源 IP，送到服务器','B 的请求也来到 R1','给 B 分配另一个外部 IP','B 改源 IP，送到服务器','C 第一次来到 R1','检查 C 还有没有可用地址','服务器给 A 回包到 R1','查 A 的对应关系，恢复内网目的','检查 A 映射的释放条件','C 重新发起一次访问','重新查表，给 C 分配或复用地址','C 的这次请求送到服务器','服务器给 C 的这次访问回包','恢复 C 的私有目的并交付'
] as const;
export function allocateBasicNat(table:readonly PoolBinding[],client:PoolClient,pool:readonly string[]){
 if(!pool.length||new Set(pool).size!==pool.length||pool.some(ip=>!POOL_ADDRESSES.includes(ip as typeof POOL_ADDRESSES[number])))throw new RangeError('请使用 1—3 个不重复的教学地址');
 const existing=table.find(row=>row.inside===POOL_CLIENT_IP[client]);
 if(existing)return {table:table.map(row=>({...row})),binding:{...existing},reason:'reused' as const};
 const outside=pool.find(ip=>!table.some(row=>row.outside===ip));
 if(!outside)return {table:table.map(row=>({...row})),binding:null,reason:'exhausted' as const};
 const binding:PoolBinding={client,inside:POOL_CLIENT_IP[client],outside};
 return {table:[...table.map(row=>({...row})),binding],binding,reason:'allocated' as const};
}
export function releaseBasicNat(table:readonly PoolBinding[],client:PoolClient,idleAndExpired:boolean){
 return table.filter(row=>!(idleAndExpired&&row.client===client)).map(row=>({...row}));
}
export function translateBasicNat(packet:NatPacket,table:readonly PoolBinding[],direction:'outbound'|'inbound'):NatPacket|null{
 const binding=table.find(row=>direction==='outbound'?row.inside===packet.source.ip:row.outside===packet.destination.ip);
 if(!binding)return null;
 return direction==='outbound'?{...packet,source:{...packet.source,ip:binding.outside},destination:{...packet.destination}}:{...packet,source:{...packet.source},destination:{...packet.destination,ip:binding.inside}};
}
function request(client:PoolClient):NatPacket{return {protocol:'tcp',source:{ip:POOL_CLIENT_IP[client],port:52000},destination:{...POOL_SERVER}};}
const reply=(outgoing:NatPacket|null):NatPacket|null=>outgoing?{protocol:'tcp',source:{...outgoing.destination},destination:{...outgoing.source}}:null;
export function dynamicNatRun(config:DynamicNatConfig){
 if(![1,2,3].includes(config.poolSize))throw new RangeError('地址池应为 1、2 或 3 个地址');
 const pool=POOL_ADDRESSES.slice(0,config.poolSize),a=allocateBasicNat([],'A',pool),b=allocateBasicNat(a.table,'B',pool),firstC=allocateBasicNat(b.table,'C',pool);
 const afterRelease=releaseBasicNat(firstC.table,'A',config.releaseA),retryC=allocateBasicNat(afterRelease,'C',pool);
 const aRequest=request('A'),bRequest=request('B'),cRequest=request('C');
 const aOut=translateBasicNat(aRequest,a.table,'outbound'),bOut=translateBasicNat(bRequest,b.table,'outbound'),firstCOut=translateBasicNat(cRequest,firstC.table,'outbound'),retryCOut=translateBasicNat(cRequest,retryC.table,'outbound');
 const aReply=reply(aOut),cReply=reply(retryCOut),aRestored=aReply?translateBasicNat(aReply,firstC.table,'inbound'):null,cRestored=cReply?translateBasicNat(cReply,retryC.table,'inbound'):null;
 return {config:{...config},pool,a,b,firstC,afterRelease,retryC,aRequest,bRequest,cRequest,aOut,bOut,firstCOut,retryCOut,aReply,cReply,aRestored,cRestored};
}
export type DynamicNatRun=ReturnType<typeof dynamicNatRun>;
export function dynamicNatFrame(run:DynamicNatRun,phase:number,p:number){
 if(!Number.isInteger(phase)||phase<0||phase>=18||!Number.isFinite(p))throw new RangeError('阶段须为 0—17，进度须为有限数');
 const progress=Math.max(0,Math.min(1,p)),done=progress===1;
 let table:PoolBinding[]=[];
 if(phase>3||phase===3&&progress>=.55)table=run.a.table;
 if(phase>6||phase===6&&progress>=.55)table=run.b.table;
 if(phase>9||phase===9&&progress>=.55)table=run.firstC.table;
 if(phase>12||phase===12&&done)table=run.afterRelease;
 if(phase>14||phase===14&&progress>=.55)table=run.retryC.table;
 let path:PoolNode[]=[],header:NatPacket|null=null,direction:'outbound'|'inbound'='outbound',client:PoolClient='A',motionProgress=progress;
 if(phase===2){path=['A','S1','R1'];header=run.aRequest;}
 if(phase===3){path=['R1'];header=run.aRequest;}
 if(phase===4){path=['R1','ISP','Server'];header=run.aOut;}
 if(phase===5){path=['B','S1','R1'];header=run.bRequest;client='B';}
 if(phase===6){path=['R1'];header=run.bRequest;client='B';}
 if(phase===7){path=run.bOut?['R1','ISP','Server']:['R1'];header=run.bOut??run.bRequest;client='B';}
 if(phase===8){path=['C','S1','R1'];header=run.cRequest;client='C';}
 if(phase===9){path=run.firstCOut&&progress>=.55?['R1','ISP','Server']:['R1'];header=run.firstCOut&&progress>=.55?run.firstCOut:run.cRequest;client='C';motionProgress=Math.max(0,(progress-.55)/.45);}
 if(phase===10){path=['Server','ISP','R1'];header=run.aReply;direction='inbound';}
 if(phase===11){path=progress>=.55?['R1','S1','A']:['R1'];header=progress>=.55?run.aRestored:run.aReply;direction='inbound';motionProgress=Math.max(0,(progress-.55)/.45);}
 if(phase===13){path=['C','S1','R1'];header=run.cRequest;client='C';}
 if(phase===14){path=['R1'];header=run.cRequest;client='C';}
 if(phase===15){path=run.retryCOut?['R1','ISP','Server']:['R1'];header=run.retryCOut??run.cRequest;client='C';}
 if(phase===16||phase===17){client='C';direction='inbound';header=phase===17&&progress>=.55?run.cRestored:run.cReply;path=run.cReply?(phase===16?['Server','ISP','R1']:progress>=.55?['R1','S1','C']:['R1']):[];if(phase===17)motionProgress=Math.max(0,(progress-.55)/.45);}
 const blocked:PoolClient|null=(phase===6&&progress>=.55||phase===7)&&!run.b.binding?'B':phase===9&&progress>=.55&&!run.firstC.binding?'C':phase>=14&&!run.retryC.binding&&(phase>14||progress>=.55)?'C':null;
 const released=run.config.releaseA&&(phase>12||phase===12&&done);
 return {progress,motionProgress,table:table.map(row=>({...row})),free:run.pool.filter(ip=>!table.some(row=>row.outside===ip)),path,header,direction,client,blocked,released,
  aAtServer:phase>4||phase===4&&done,bAtServer:!!run.bOut&&(phase>7||phase===7&&done),firstCAtServer:!!run.firstCOut&&(phase>9||phase===9&&done),
  aReceived:phase>11||phase===11&&done,retryCAtServer:!!run.retryCOut&&(phase>15||phase===15&&done),cReceived:!!run.cRestored&&phase===17&&done};
}
export function dynamicNatCaption(run:DynamicNatRun,phase:number){
 const endpoint=(client:PoolClient)=>POOL_CLIENT_IP[client]+':52000';
 return [
  'A、B、C 的网卡都用私有地址。这一轮准备 '+run.pool.length+' 个外部教学地址；不启用 overload，同一时刻一个外部 IP 只分配给一台内网主机。',
  '地址池只是可用资源清单。管理员建好池与转换规则后，尚未有访问时，动态转换表仍为空；不是预先把每个地址绑定给某台电脑。',
  'A 发起访问，源为 '+endpoint('A')+'，目的为 203.0.113.80:80。先经 S1 交给 R1，抵达边界前源仍是私有地址。',
  'A 没有已有映射，R1 从空闲池取 '+run.a.binding!.outside+' 并记下与 A 的对应。本例从小到大取地址是教学规则，不预测设备真实顺序。',
  'A 的源 IP 变成 '+run.a.binding!.outside+'，源端口仍是 52000，服务器目的仍是 203.0.113.80:80。外部地址并没有配置到 A 的网卡。',
  'B 也使用源端口 52000 访问同一服务器。别急着改端口：这一节不用 PAT，先检查能否为 B 分配另一整个外部 IP。',
  run.b.binding?'R1 为 B 分配 '+run.b.binding.outside+'。A 和 B 的外部 IP 不同，即使两个源端口同为 52000，也不需要用端口复用来区分。':'只有一个外部地址，仍由 A 的映射占用。B 无法建立这一对一转换；这一轮 B 还没有可用的外部地址。',
  run.bOut?'B 带着源 '+run.b.binding!.outside+':52000 到服务器；A 的对应保持不变。两台主机各占一个完整外部地址。':'B 没有获分配地址，这一轮无法用池地址完成到服务器的访问。已有 A 映射仍正常，池满不等于所有通信一起断开。',
  'C 第一次发起访问。到 R1 前，源仍是 '+endpoint('C')+'。R1 需要查自己的地址池与映射，不是询问远端服务器给它分配 IP。',
  run.firstCOut?'池中还有 '+run.firstC.binding!.outside+'，C 首次申请就成功，本阶段也展示它送到服务器；只增加池容量，没有开启 PAT。':'没有空闲外部 IP，C 首次分配失败。这一轮 C 还不能用池地址完成外部访问；A、B 的已有映射不会自动让给 C。',
  '服务器给 A 回包：源仍是 203.0.113.80:80，目的为 '+run.a.binding!.outside+':52000。ISP 用返回地址池的路由把它交回 R1。',
  'R1 按回包目的外部 IP 找到 A，将目的还原为 '+endpoint('A')+'，再经 S1 交付。两个 TCP 端口仍保持不变；B 的映射不参与这次恢复。',
  run.config.releaseA?'现在假定 A 的全部相关通信已结束，且空闲与老化条件已经满足，释放 A 的动态映射。动画在此跳过等待，不表示一次 HTTP 回复就立刻释放，也不对应真实超时秒数。':'本轮保留 A 的映射：它还未满足释放条件。收到一次回复、暂时不点网页，都不能据此强行断言整个地址已经空闲。',
  'C 发起一份新的访问，再次经 S1 送到 R1。释放地址不会让上一份失败的报文自动复活；需要新的报文触发这次申请。',
  !run.retryC.binding?'C 再次查表，仍无可用地址，第二次申请也失败。试着让 A 完成空闲老化并释放，或扩大地址池后重放。':run.retryC.reason==='reused'?'C 已经有有效映射，继续复用 '+run.retryC.binding.outside+'，不会为同一内部 IP 再占一个池地址。':'释放的 '+run.retryC.binding.outside+' 现在重新分配给 C。A 的旧记录已经移除；B 的已有记录若存在则不变。',
  run.retryCOut?'C 的这次请求带着源 '+run.retryC.binding!.outside+':52000 送到服务器，目的地址和端口不变。请把“申请到地址”与“已经送到服务器”分开判断。':'C 的这次访问仍未获转换地址，这一轮尚未完成到服务器的访问。',
  run.cReply?'服务器给 C 的这次请求回包，目的为 '+run.retryC.binding!.outside+':52000。沿返回路由先到 R1，再做恢复。':'C 的这次请求未送到服务器，所以本阶段没有它对应的服务器回包。不能把 A 的回包拿来顶替。',
  run.cRestored?'按当前对应表，回包目的恢复为 '+endpoint('C')+'，交给 C。外部地址可以在不同时段服务不同主机，但本节不让两个有效内部映射同时占用同一外部 IP。':'本轮没有 C 的可用映射与回包，C 尚未完成这次访问。对比两种修复：让旧映射释放，或者增加池地址。'
 ][phase];
}
