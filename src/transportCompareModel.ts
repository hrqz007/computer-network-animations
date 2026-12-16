export const COMPARE_DATA=['AB','CD','EF'] as const;
export const COMPARE_FIRST=1001;
export type CompareFault='none'|'loss'|'reorder'|'duplicate'|'checksum'|'ack-loss'|'outage';
export type CompareConfig={fault:CompareFault;established:boolean;udpRecovery:boolean;readSize:number};
export const COMPARE_DEFAULT:CompareConfig={fault:'loss',established:false,udpRecovery:false,readSize:3};
export const COMPARE_PRESETS:{id:string;name:string;patch:Partial<CompareConfig>}[]=[
 {id:'normal',name:'正常：都能送到',patch:{fault:'none'}},
 {id:'loss',name:'中间一份丢失',patch:{}},
 {id:'reorder',name:'后发的先到达',patch:{fault:'reorder'}},
 {id:'duplicate',name:'网络多送了一个副本',patch:{fault:'duplicate'}},
 {id:'checksum',name:'校验发现数据损坏',patch:{fault:'checksum'}},
 {id:'ack-loss',name:'数据到了，TCP 确认丢了',patch:{fault:'ack-loss'}},
 {id:'outage',name:'持续断路，不能凭空恢复',patch:{fault:'outage'}},
 {id:'app-retry',name:'UDP 应用自己补发与整理',patch:{udpRecovery:true}},
 {id:'reuse',name:'TCP 复用已有连接',patch:{fault:'none',established:true}},
 {id:'reads',name:'一次只读 1 字节',patch:{fault:'none',readSize:1}}
];
export function comparePreset(id:string):CompareConfig{const p=COMPARE_PRESETS.find(p=>p.id===id);if(!p)throw Error('未知对照场景');return {...COMPARE_DEFAULT,...p.patch};}
export type CompareState={client:string;server:string;tcpReceived:number[];tcpReads:string[];ackReceived:number;udpReceived:number[];udpRebuilt:string;tcpRetransmits:number;udpRetries:number;appRequests:number;tcpError:boolean;status:'pending'|'done'};
export type CompareMotion={kind:'data'|'ack'|'handshake'|'timer'|'application'|'launch';tcp?:boolean;udp?:boolean;id?:number;label?:string;reverse?:boolean;drop?:boolean;corrupt?:boolean};
export type CompareStep={key:string;chapter:string;title:string;body:string;cue:string;before:CompareState;after:CompareState;config:CompareConfig;motion?:CompareMotion};
export const compareNext=(ids:readonly number[])=>{let n=0;while(n<3&&ids.includes(n))n++;return COMPARE_FIRST+n*2;};
export const compareStream=(ids:readonly number[])=>'ABCDEF'.slice(0,compareNext(ids)-COMPARE_FIRST);
export function compareRead(stream:string,size:number){const chunks:string[]=[];for(let i=0;i<stream.length;i+=size)chunks.push(stream.slice(i,i+size));return chunks;}
export function compareReceive(s:CompareState,id:number,tcp:boolean,udp:boolean):CompareState{return {...s,tcpReceived:tcp?[...new Set([...s.tcpReceived,id])]:[...s.tcpReceived],udpReceived:udp?[...s.udpReceived,id]:[...s.udpReceived],tcpReads:[...s.tcpReads]};}
export function compareFrame(s:CompareStep,p:number){return p>=1?s.after:s.before;}
export function compareRun(config:CompareConfig):CompareStep[]{
 if(!Number.isInteger(config.readSize)||config.readSize<1||config.readSize>6)throw Error('TCP 读取大小须是 1～6 字节的整数。');
 if(!['none','loss','reorder','duplicate','checksum','ack-loss','outage'].includes(config.fault))throw Error('请选择已提供的网络条件。');
 const c={...config},steps:CompareStep[]=[];
 let state:CompareState={client:c.established?'ESTABLISHED':'CLOSED',server:c.established?'ESTABLISHED':'LISTEN',tcpReceived:[],tcpReads:[],ackReceived:COMPARE_FIRST,udpReceived:[],udpRebuilt:'',tcpRetransmits:0,udpRetries:0,appRequests:0,tcpError:false,status:'pending'};
 const copy=(s:CompareState):CompareState=>({...s,tcpReceived:[...s.tcpReceived],tcpReads:[...s.tcpReads],udpReceived:[...s.udpReceived]});
 const add=(key:string,chapter:string,title:string,body:string,cue:string,motion?:CompareMotion,patch:Partial<CompareState>={})=>{const before=copy(state);state={...copy(state),...patch};steps.push({key,chapter,title,body,cue,motion,before,after:copy(state),config:c});};
 const ack=(key:string,lost=false)=>{const next=compareNext(state.tcpReceived),n=steps.filter(s=>s.motion?.kind==='ack').length+1;add(key,key==='ack-retry'?'④ 谁来补发':'③ 网络交付与接收','第 '+n+' 封 TCP 确认：下一字节要 '+next,lost?'接收端发出的累计 ACK 在返回途中丢失。接收端实际已收到的数据不会倒退，但发送端尚未得知这次确认；两个端点的认知可能不同。':`ACK=${next} 表示此前连续字节已被 TCP 接收。它不是“应用已阅读”或“文件已保存”的证明；UDP 协议自身不会为每个数据报生成这种确认。`,'先看接收端期待值，再等 ACK 到达才更新发送端记录。',{kind:'ack',tcp:true,label:'ACK '+next,reverse:true,drop:lost},lost?{}:{ackReceived:next});};
 add('intro','① 同一任务，两种服务','小安把三张资料卡交给小白','应用依次提交 AB、CD、EF，共 6 个 ASCII 字节。上下两条是相同网络条件下的两次对照试验，不是两条真实专线，也不是测量谁跑得更快。','两种协议都借助 IP 传输，路由器不会替 TCP 确认，也不会替 UDP 补发。');
 add('units','① 同一任务，两种服务','一边保留小信封，一边形成字节流','UDP 示例每次发送形成一个数据报，AB / CD / EF 的消息边界保留。TCP 把应用写入组成 ABCDEF 字节流；本例恰好分成三个 2 字节段，只为方便对照，不是一次 write 必然等于一个段。','卡片编号 1、2、3 是教学标签；UDP 首部没有 TCP 那样的字节序号。');
 add('ports','① 同一任务，两种服务','都要找到主机上的正确程序','示例主机地址与链路相同，分别使用 TCP 和 UDP 的服务端口 5000。端口号相同不代表同一个传输端点；两种协议拥有各自的端口空间。','本故事的 5000 是自定义演示服务；Packet Tracer 用 DNS 和 HTTP 观察实际报文。');
 if(!c.established){
 add('syn','② 开始通信','TCP 先敲门：SYN','TCP 客户端发送 SYN，示例初始序号 1000；服务端收到后准备回复。UDP 没有这套传输层握手，它可以直接发数据，但应用仍可能有自己的登录或协商。','这里只对照建立步骤，不把两条故事播放时间当作延迟测量。',{kind:'handshake',tcp:true,label:'SYN Seq=1000'},{client:'SYN-SENT',server:'SYN-RECEIVED'});
 add('synack','② 开始通信','服务端回话：SYN + ACK','服务端回复 SYN+ACK，自己的初始序号为 5000，并确认客户端的 SYN。客户端收到后进入已建立状态；服务端还等待最后确认。','SYN 占一个序号，所以客户端首个数据字节从 1001 开始。',{kind:'handshake',tcp:true,label:'SYN+ACK Ack=1001',reverse:true},{client:'ESTABLISHED'});
 add('handshake','② 开始通信','最后确认到达，双方就绪','客户端发送 ACK=5001，服务端收到后也进入 ESTABLISHED。本例握手成功后才施加选定的数据阶段网络故障；不把数据故障倒推成握手已失败。','TCP 连接是两端保存的状态，不是在路由器之间预留一条物理专线。',{kind:'handshake',tcp:true,label:'ACK=5001'},{server:'ESTABLISHED'});
 }else add('reuse','② 开始通信','已有 TCP 连接，不必每条消息重握手','本次从已经建立且可用的 TCP 连接开始。应用可以在同一连接上发送多次消息，不应把每一小段数据都画成先握手再挥手。','复用已有连接会改变开销，不能只凭协议名称断言谁一定更快。');
 add('headers','② 开始通信','较少机制，不等于不检查数据','UDP 固定首部 8 字节，TCP 基本首部至少 20 字节且可带选项。本例两者均启用并检查校验和；检测损坏与自动重传是两件不同的事。','这两个数字不包含 IP、链路层、应用层或加密协议的开销。');
 add('launch','③ 网络交付与接收','按 AB、CD、EF 的顺序发出','两边都先后发出三份数据，网络可以丢弃、延迟、复制或损坏它们。下面按实际交付事件逐步观察；TCP 允许在窗口许可内连续发送，不必每段等一个 ACK 才发下一段。','TCP 窗口在本例足够容纳 6 字节；不是停等协议，也不是性能仿真。',{kind:'launch',tcp:true,udp:true});
 const arrivals=c.fault==='reorder'?[0,2,1]:c.fault==='duplicate'?[0,1,1,2]:[0,1,2];
 for(let j=0;j<arrivals.length;j++){
  const id=arrivals[j],text=COMPARE_DATA[id],drop=c.fault==='outage'||c.fault==='loss'&&id===1,corrupt=c.fault==='checksum'&&id===1,duplicate=c.fault==='duplicate'&&j===2;
  const next=drop||corrupt?state:compareReceive(state,id,true,true),gap=compareNext(next.tcpReceived)<COMPARE_FIRST+(id+1)*2;
  add('arrival-'+j,'③ 网络交付与接收',drop?text+' 在途中丢失':corrupt?text+' 校验不通过，丢弃':duplicate?text+' 的副本再次到达':text+(gap?' 先到，但前面有缺口':' 到达接收端'),drop?'两边的这份数据都没有到达接收端。UDP 不会因为网络丢失自动产生协议重传；TCP 也不能立刻知道原因，要依据确认与计时机制继续处理。':corrupt?'本例设定为校验和能够检出的损坏，两端都丢弃损坏数据。UDP 有校验和并不代表 UDP 会自动要求重发；校验和也不是密码学防篡改。':duplicate?'UDP 可以把重复的数据报再次交给应用；TCP 依据已经接收的字节序号识别重复，不把同一范围再交付成一份新数据。':gap?'UDP 把当前数据报交给应用，不替应用把数据报排回发送顺序。TCP 先缓存这个后到序号的范围，只开放连续前缀，不能越过缺口交付成完整字节流。':'UDP 交付一个完整数据报；TCP 记录收到的字节，更新连续可交付范围。本例应用稍后才开始读取 TCP，便于分清接收缓存和应用读取。','图中数据到达后才更新缓存；乱序缓存不等于应用已经拿到这些字节。',{kind:'data',tcp:true,udp:true,id,drop,corrupt},next);
  if(!drop&&!corrupt)ack('ack-'+j,c.fault==='ack-loss');
 }
 const missing=[0,1,2].filter(id=>!state.tcpReceived.includes(id));
 if(c.fault==='outage'){
  for(let attempt=1;attempt<=2;attempt++){add('timeout-'+attempt,'④ 谁来补发','第 '+attempt+' 次等待与超时','发送端一直得不到确认，等待重传计时器到期后尝试重发最早未确认的数据。真实 RTO 会依协议状态计算和退避，这里不指定通用的固定秒数。','进度条只表现“等待后再尝试”，不表示实际网络时延。',{kind:'timer',tcp:true});add('retry-'+attempt,'④ 谁来补发','再次寄 AB，线路仍然断着','TCP 可以重试，但不能让失效的路径凭空恢复。重传的 AB 仍在途中丢失；UDP 基础示例没有自动补发。','持续故障下应向应用暴露失败，不能展示虚假的成功收件。',{kind:'data',tcp:true,id:0,drop:true},{tcpRetransmits:attempt});}
  add('error','④ 谁来补发','最终报告失败，而不是永远保证送达','本课堂案例在两次失败重试后模拟应用超时终止，操作系统实际重试次数和时限并不固定为两次。已建立连接也可能在后续网络故障中失效。','TCP 提供可靠传输机制，但无法保证任何断路条件下都能完成通信。',undefined,{tcpError:true,client:'ERROR',server:'未获知客户端终止'});
 }else if(missing.length||c.fault==='ack-loss'){
  const id=missing.length?missing[0]:0;
  add('timeout','④ 谁来补发','等不到所需确认，TCP 计时器到期','本例收到的重复 ACK 不足以触发经典三次重复 ACK 的快重传，所以使用超时重传。UDP 不会自己启动这种传输层重传计时器。','确认丢失时，接收端可能已有全部数据；发送端仍需要得到有效确认。',{kind:'timer',tcp:true});
  const next=compareReceive(state,id,true,false);
  add('retry','④ 谁来补发','TCP 重寄 '+COMPARE_DATA[id],c.fault==='ack-loss'?'接收端已经有 AB，重传只会再次触发确认，不会给应用多加一份 AB。现在网络允许这次 ACK 返回，发送端才能消除不确定。':'本次重传成功补上缺口，缓存中连续的后续字节一并变为可交付。它们原先已经在接收端等待，并不是又从网络重新送来。','重传使用同一字节序号范围；这是 TCP 处理，应用无需自己重写发送代码。',{kind:'data',tcp:true,id},{...next,tcpRetransmits:state.tcpRetransmits+1});ack('ack-retry');
 }
 if(c.udpRecovery){
  const absent=[0,1,2].filter(id=>!state.udpReceived.includes(id));
  for(const id of absent){add('app-request-'+id,'⑤ 应用怎样取数据','UDP 上层应用发现编号 '+(id+1)+' 缺失','本例额外添加一个知道总数、保留副本和消息编号的应用协议，由收件应用发送“请补发”的请求。这个请求本身也通过 UDP 传输，不是 UDP 首部突然出现了 TCP ACK。','上层实现可靠性需要额外设计；真实系统还要处理请求丢失、限速与拥塞。',{kind:'application',udp:true,reverse:true,label:'应用请求 #'+(id+1),drop:c.fault==='outage'},{appRequests:state.appRequests+1});if(c.fault!=='outage'){const next=compareReceive(state,id,false,true);add('app-retry-'+id,'⑤ 应用怎样取数据','应用重新发送数据报 '+(id+1),'发送应用收到补发请求后重新发送对应消息。UDP 接收顺序仍可能是 AB、EF、CD；接下来应用自己按编号整理，不能把这种能力归给 UDP 本身。','图中应用编号放在教学消息里，不是 UDP 标准首部字段。',{kind:'data',udp:true,id},{...next,udpRetries:state.udpRetries+1});}}
  add('app-rebuild','⑤ 应用怎样取数据','应用按编号去重、整理并检查完整性','这个额外应用协议按自己定义的编号去重和排序，全部消息齐全后才组成 ABCDEF。UDP 原始收件记录仍保留到达顺序，便于看出工作究竟由谁完成。','应用层可靠机制可以建立在 UDP 上，但不是“什么也不做就可靠”。',undefined,{udpRebuilt:[0,1,2].every(id=>state.udpReceived.includes(id))?'ABCDEF':''});
 }
 const stream=compareStream(state.tcpReceived);
 add('read','⑤ 应用怎样取数据','TCP 应用现在才读取缓存',stream?`本例演示应用以最多 ${c.readSize} 字节为一组读取当前连续可用的 ${stream}，得到 ${compareRead(stream,c.readSize).join(' / ')}。实际 read 可以返回更少字节；不能要求返回边界恰好等于发送时的 AB / CD / EF。`:'当前没有连续可交付字节，应用无法从空缓存读出 ABCDEF。传输失败与应用读到内容是独立的观察结果，不在终点强行补齐数据。','ACK 确认到达 TCP，不代表接收应用已经读完；本幕才更新应用读取记录。',undefined,{tcpReads:compareRead(stream,c.readSize)});
 add('boundary','⑤ 应用怎样取数据','消息边界，交给谁保存？','UDP 保留数据报边界；本例接收缓冲足够大，不讨论截断。TCP 提供字节流，应用需用长度、分隔符或固定格式恢复业务消息。PSH 标志也不是消息边界标记。','字节不丢、不乱序，与一次读取正好对应一次发送，是两件事。');
 add('finish','⑥ 根据需求选择','看需求与机制，不给协议排快慢名次','TCP 自带可靠有序字节流、流量控制与拥塞控制；UDP 提供较小机制的数据报服务，上层可选择丢弃迟到消息、重试或另建可靠机制。直播、文件、查询都需结合实际应用协议与网络条件判断。','UDP 不是任意高速发送的许可证；两者本身也不自动提供加密。',undefined,{status:'done'});
 return steps;
}
export function compareStoryRun():CompareStep[]{
 const pick=(id:string,keys:string[],chapter:string)=>{const r=compareRun(comparePreset(id));return keys.map(key=>{const s=r.find(s=>s.key===key);if(!s)throw Error('分镜缺失 '+id+'/'+key);return {...s,key:id+'-'+key,chapter,title:chapter.slice(2)+' · '+s.title};});};
 return [...compareRun(comparePreset('loss')),...pick('reorder',['arrival-1','arrival-2'],'⑦ 换个条件：乱序'),...pick('duplicate',['arrival-2','read'],'⑧ 换个条件：重复'),...pick('ack-loss',['ack-2','retry','ack-retry'],'⑨ 确认丢失'),...pick('app-retry',['app-request-1','app-retry-1','app-rebuild'],'⑩ UDP 的上层也能补发'),...pick('outage',['retry-2','error'],'⑪ 持续断路的边界')];
}
