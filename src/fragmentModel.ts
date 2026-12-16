export const IP_HEADER=20,FRAGMENT_ID=4242;
export type FragmentConfig={total:number;mtu:number;df:boolean;reverse:boolean;lose:boolean};
export const FRAGMENT_DEFAULT:FragmentConfig={total:1400,mtu:620,df:false,reverse:false,lose:false};
export type FragmentPreset='normal'|'reverse'|'loss'|'df'|'fit'|'alignment';
export function fragmentPreset(id:FragmentPreset):FragmentConfig{return {...FRAGMENT_DEFAULT,...(id==='reverse'?{reverse:true}:id==='loss'?{lose:true}:id==='df'?{df:true}:id==='fit'?{total:600}:id==='alignment'?{mtu:625}:{})};}
export type IpFragment={id:number;source:string;destination:string;protocol:number;start:number;bytes:number;offset:number;total:number;mf:0|1};
export function splitDatagram(total:number,mtu:number,df=false):IpFragment[]{
 if(!Number.isInteger(total)||total<IP_HEADER+1||total>65535||!Number.isInteger(mtu)||mtu<68||mtu>65535)throw new RangeError('IPv4 总长 21—65535；MTU 68—65535；均须为整数');
 if(df&&total>mtu)return [];
 const payload=total-IP_HEADER,capacity=Math.floor((mtu-IP_HEADER)/8)*8,fragments:IpFragment[]=[];
 for(let start=0;start<payload;){const remaining=payload-start,bytes=remaining+IP_HEADER<=mtu?remaining:capacity;fragments.push({id:FRAGMENT_ID,source:'192.168.10.10',destination:'192.168.20.20',protocol:1,start,bytes,offset:start/8,total:bytes+IP_HEADER,mf:start+bytes<payload?1:0});start+=bytes;}
 return fragments;
}
// Destination-side teaching reassembly: infer the end from MF=0, not from a global original-length oracle.
export function assembleFragments(input:readonly IpFragment[]){
 const pieces:IpFragment[]=[],first=input[0];let end:number|null=null;
 for(const piece of input){
  if(piece.id!==first.id||piece.source!==first.source||piece.destination!==first.destination||piece.protocol!==first.protocol)return {status:'invalid' as const,bytes:0,end:null,pieces:[]};
  if(!Number.isInteger(piece.start)||piece.start<0||piece.start%8||piece.offset*8!==piece.start||piece.total!==piece.bytes+IP_HEADER||!Number.isInteger(piece.bytes)||piece.bytes<=0||piece.start+piece.bytes>65535-IP_HEADER||![0,1].includes(piece.mf)||piece.mf===1&&piece.bytes%8)return {status:'invalid' as const,bytes:0,end:null,pieces:[]};
  if(piece.mf===0){if(end!==null&&end!==piece.start+piece.bytes)return {status:'invalid' as const,bytes:0,end:null,pieces:[]};end=piece.start+piece.bytes;}
  if(pieces.some(p=>p.start===piece.start&&p.bytes===piece.bytes&&p.mf===piece.mf))continue;
  if(pieces.some(p=>piece.start<p.start+p.bytes&&p.start<piece.start+piece.bytes))return {status:'invalid' as const,bytes:0,end:null,pieces:[]};
  pieces.push({...piece});
 }
 pieces.sort((a,b)=>a.start-b.start);let cursor=0,contiguous=true;
 for(const p of pieces){if(p.start!==cursor)contiguous=false;cursor=p.start+p.bytes;if(end!==null&&cursor>end)return {status:'invalid' as const,bytes:0,end:null,pieces:[]};}
 const bytes=pieces.reduce((n,p)=>n+p.bytes,0);
 return {status:end!==null&&contiguous&&cursor===end?'complete' as const:'waiting' as const,bytes,end,pieces};
}
export function fragmentRun(config:FragmentConfig){
 if(!Number.isInteger(config.total)||config.total<64||config.total>1500||!Number.isInteger(config.mtu)||config.mtu<300||config.mtu>1500)throw new RangeError('本实验总长 64—1500，MTU 300—1500，均须为整数');
 const fragments=splitDatagram(config.total,config.mtu,config.df),blocked=config.df&&config.total>config.mtu,lost=config.lose&&fragments.length?Math.floor(fragments.length/2):null,order=fragments.map((_,i)=>i),arrivals=(config.reverse?[...order].reverse():order).filter(i=>i!==lost);
 return {config:{...config},payload:config.total-IP_HEADER,capacity:Math.floor((config.mtu-IP_HEADER)/8)*8,fragments,blocked,lost,arrivals};
}
export type FragmentRun=ReturnType<typeof fragmentRun>;
export const FRAGMENT_PHASES=['先认链路与两台路由器','打开原数据报，量清总长','第一段链路装得下','完整数据报到达 R1','比较下一出口的 MTU','先看 DF：是否允许分片','先留首部，再按 8 字节取整','只切数据部分，不丢字节','给每片加上自己的 IP 首部','同一原报文，保持共同标识','片偏移写的是起点除以 8','MF 说明后面是否还有片','每片分别装入链路帧','这些片逐个通过窄出口','R2 转发分片，不在途中拼回','到达 B，可与发送次序不同','按偏移放回对应位置','检查起点、末尾与中间空缺','完整后才交给上层','缺片则等待；超时放弃本次重组'] as const;
export function fragmentFrame(run:FragmentRun,phase:number,p:number){
 if(!Number.isInteger(phase)||phase<0||phase>=FRAGMENT_PHASES.length||!Number.isFinite(p))throw new RangeError('阶段 0—19，进度须为有限数');
 const progress=Math.max(0,Math.min(1,p)),count=run.blocked?0:phase>15?run.arrivals.length:phase===15?Math.floor(progress*run.arrivals.length):0,received=run.arrivals.slice(0,count),assembly=assembleFragments(received.map(i=>run.fragments[i])),checked=phase>17||phase===17&&progress===1,complete=checked&&assembly.status==='complete',delivered=complete&&(phase>18||phase===18&&progress===1),timedOut=!run.blocked&&phase===19&&progress===1&&assembly.status==='waiting';
 const cached=timedOut||delivered?[]:received;
 return {progress,received,cached,cachedBytes:cached.reduce((sum,i)=>sum+run.fragments[i].bytes,0),assembly,complete,delivered,timedOut,errorAtSource:run.blocked&&(phase>6||phase===6&&progress===1),visibleFragments:!run.blocked&&phase>=7,blocked:run.blocked&&phase>=5};
}
export function fragmentCaption(run:FragmentRun,phase:number){
 const {config:c,payload,capacity,fragments}=run,n=fragments.length;
 if(run.blocked&&phase>=6)return 'DF=1 且 '+c.total+' > '+c.mtu+'：R1 丢弃本数据报，不产生分片。本例假设反向路由与 ICMP 可达，将“需要分片但 DF 已置位”（Type 3 / Code 4）告知 A；不代表 B 收到了数据。调整后要发送新报文。';
 const fit=c.total<=c.mtu;
 return [
  'A → R1 → R2 → B。接入和最后一段 IP MTU 为 1500；R1 到 R2 的出口 IP MTU 为 '+c.mtu+'。路由已配置，本节只观察大小限制。',
  '原 IPv4 总长 '+c.total+' = 首部 20 + IP 数据 '+payload+' 字节。IP 数据含 ICMP 首部与测试数据；以太网帧头和 FCS 不计入这个总长。',
  '原报文不超过第一段 1500 字节 MTU，A 可完整发出。我们把总长限制在 1500 内，避免同时讲源主机分片。',
  'R1 收到并去掉入链路封装，按路由选择到 R2 的出口；最终目的仍是 B。',
  c.total+' '+(fit?'≤':' >')+' '+c.mtu+'：'+(fit?'这个出口装得下，无须分片。':'超过这个出口的 IP MTU，继续检查 DF。'),
  c.df?(fit?'DF=1 只是禁止分片；报文装得下，仍能正常转发。':'DF=1：不允许拆分。丢弃本数据报，并生成 ICMP 错误告知源端。'):(fit?'DF=0 表示允许，不是强制分片；本次直接转发。':'DF=0 允许 IPv4 分片；不是让交换机分割以太网帧。'),
  fit?'本次没有拆分，不必为了凑齐 8 字节而填充原报文。':'每片先留 20 字节首部。非末片数据上限 floor(('+c.mtu+'−20)/8)×8 = '+capacity+' 字节；'+(c.mtu-IP_HEADER-capacity)+' 字节可以空着，不必填满 MTU。',
  fit?'保留完整的 '+payload+' 字节 IP 数据。':'将 '+payload+' 字节数据依次切成 '+fragments.map(f=>f.bytes).join(' + ')+'，恰好覆盖原来的每一个字节。',
  '每个转发单元各有 20 字节 IP 首部，总长分别为 '+fragments.map(f=>f.total).join('、')+'；均不超过 '+c.mtu+'。分片会重复携带首部。',
  '图中 ID=4242 是共同标识。目的主机按源 IP、目的 IP、协议与 ID 识别同一组；不能仅凭 ID 拼接不同来源。',
  fragments.map((f,i)=>'片 '+(i+1)+' 从原数据第 '+f.start+' 字节开始，偏移 '+f.start+'/8='+f.offset).join('；')+'。偏移不是片号，也不把前面重复的 IP 首部算进去。',
  'MF=1 表示后面还有原报文的数据；MF=0 的末片给出原数据终点。末片可能先到，因此 MF=0 不表示已经收齐。',
  '每个 IP 转发单元分别封装为当前链路的一帧。MTU 约束的是帧里承载的 IP 报文；链路帧边界和原 IP 数据报边界不是同一回事。',
  n+' 个 IP 单元依次离开 R1，每份独立通过出口。逐个运动是课堂慢放，不用动画间隔推断实际速率。',
  'R2 按路由继续转发各片。后面的出口 MTU 恢复为 1500，也不会替 B 提前拼回；本例不再分片。',
  '本次送达顺序：'+run.arrivals.map(i=>'片 '+(i+1)).join(' → ')+(run.lost!==null?'；片 '+(run.lost+1)+' 在到达 B 前丢失。':'。')+'到达一个，才登记一个；缺片不会提前显示收到。',
  'B 用偏移×8 找到各片原数据位置。收到的数据可以暂存；空缺必须仍然显示为空，不能按到达顺序首尾相连。',
  run.lost!==null?'本次有一片未到，覆盖不完整，不能向上层交付。即使末片已到也不能把中间空位当成零。':'起点为 0，末片提供终点，中间无空缺，且属于同一组，才判定这份数据可重组。',
  run.lost!==null?'数据仍不完整，ICMP 层没有得到完整请求。本动画不制造“收到成功”或对应 Echo Reply。':'现在才向上层交付完整 IP 数据。本节到重组交付为止，不演示 Echo Reply 的返回路径。',
  run.lost!==null?'教学时间跳转：等待后仍缺片，B 放弃这次重组并释放缓存。IPv4 分片机制本身不负责重传；重新尝试必须由上层决定。':'本次完整交付已经结束。可改为乱序、丢片、DF=1 或刚好能装下，逐项比较；不是所有报文都必须分片。'
 ][phase];
}
