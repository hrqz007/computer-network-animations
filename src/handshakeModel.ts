export type HandshakePreset='normal'|'syn-loss'|'synack-loss'|'ack-loss'|'wrap';
export type HandshakeConfig={preset:HandshakePreset;x:number;y:number};
export const HANDSHAKE_DEFAULT:HandshakeConfig={preset:'normal',x:1000,y:8000};
export function tcpAdd(n:number,amount:number){return (n+amount)>>>0;}
export type HandshakePacketId='syn'|'synack'|'ack'|'data';
export type HandshakePacket={id:HandshakePacketId;name:string;from:'client'|'server';syn:boolean;ackFlag:boolean;seq:number;ack:number|null;length:number};
type Event='listen'|'choose-x'|'choose-y'|'send'|'receive'|'drop';
export type HandshakeStep={key:string;title:string;body:string;cue:string;event?:Event;packet?:HandshakePacketId;motion?:boolean;retry?:boolean;drop?:boolean};
export function handshakeRun(config:HandshakeConfig){
 if(!['normal','syn-loss','synack-loss','ack-loss','wrap'].includes(config.preset)||![config.x,config.y].every(v=>Number.isInteger(v)&&v>=0&&v<=4294967295))throw new RangeError('初始序号请输入 0—4294967295 的整数');
 const {x,y}=config,a=tcpAdd(x,1),b=tcpAdd(y,1);
 const packets:Record<HandshakePacketId,HandshakePacket>={syn:{id:'syn',name:'SYN',from:'client',syn:true,ackFlag:false,seq:x,ack:null,length:0},synack:{id:'synack',name:'SYN + ACK',from:'server',syn:true,ackFlag:true,seq:y,ack:a,length:0},ack:{id:'ack',name:'ACK',from:'client',syn:false,ackFlag:true,seq:a,ack:b,length:0},data:{id:'data',name:'ACK + 数据',from:'client',syn:false,ackFlag:true,seq:a,ack:b,length:4}};
 const s=(key:string,title:string,body:string,cue:string,extra:Partial<HandshakeStep>={}):HandshakeStep=>({key,title,body,cue,...extra});
 const steps:HandshakeStep[]=[
  s('meet','先认两端：谁主动，谁等待','小安的客户程序准备访问服务器。建立的是两端 TCP 的逻辑连接，不是新铺一根网线；本例路由与 ARP 已就绪。','先看设备和两端各自的状态'),
  s('listen','服务器先打开接待窗口','服务器已在 TCP 80 监听，等待新的连接。图中服务器状态指本例这条连接的处理过程；监听端点还可以继续接待其他连接。','服务器 LISTEN，客户端尚未发起',{event:'listen'}),
  s('endpoints','给这次通信写上两端地址','客户端 192.168.10.10:51001 → 服务器 192.168.20.20:80。后续回信交换两端地址，三个握手报文都属于同一条通信。','沿用上一节的端口与通信端点'),
  s('choose-x','客户端选自己的起始号码','客户端的初始序号记作 x，本例 x='+x+'。先记在自己的本子上；服务器还没有收到，不能提前知道 x。','两端各选一个初始序号，不共用一个计数器',{event:'choose-x'}),
  s('make-syn','第一封信：我要从 x 开始','第一份报文 SYN=1、ACK=0、Seq='+x+'，不携带应用数据。ACK 标志未置位时，确认号字段在这里不作有效确认解释。','SYN 是请求同步初始序号',{packet:'syn'}),
  s('send-syn','发出 SYN，客户端开始等待','客户端发送 SYN 后进入 SYN-SENT。SYN 虽然不带应用字节，但占用一个序号；本地下一序号变为 '+a+'。','客户端变状态；服务器仍只是在监听',{event:'send',packet:'syn'}),
  s('fly-syn','第一封信在网络中前进','SYN 经过已有网络到达服务器一侧。路由器只是转发者，不会代替服务器建立这个 TCP 连接。','正在路上，不提前改变接收端状态',{packet:'syn',motion:true}),
  s('receive-syn','服务器处理收到的 SYN','服务器收到有效 SYN，记录客户端从 '+x+' 开始，下一期待序号为 '+a+'；本条连接进入 SYN-RECEIVED。','现在才把 x 写进服务器的记录',{event:'receive',packet:'syn'}),
  s('know-x','服务器只确认了第一件事','服务器知道“客户端的连接请求到我这里了”。它还不知道自己的回复能否被客户端接收，不能在这里就宣布双方全部就绪。','每一端只依据自己实际收到的内容判断'),
  s('choose-y','服务器也选自己的起始号码','服务器选择独立的初始序号 y='+y+'。x 与 y 分别用于两个方向的序号空间，数值相同或不同都不能替代对方的确认。','服务器的数据方向也要同步',{event:'choose-y'}),
  s('make-synack','第二封信，一封做两件事','服务器准备 SYN=1、ACK=1、Seq='+y+'、Ack='+a+'。SYN 告诉客户端自己的起点；ACK 同时确认客户端的 SYN。','SYN + ACK 合在一份 TCP 报文中',{packet:'synack'}),
  s('send-synack','回送 SYN+ACK，继续等确认','服务器发送 SYN+ACK，下一发送序号变为 '+b+'。它仍处于 SYN-RECEIVED，尚未确认客户端收到了自己的 SYN。','发出去不等于对方已经收到',{event:'send',packet:'synack'}),
  s('fly-synack','第二封信返回客户端','SYN+ACK 沿反向路径返回。包里的 Seq 是服务器的号码，Ack 则确认客户端方向，不能把两个数混为一谈。','两种号码分别属于两个方向',{packet:'synack',motion:true}),
  s('receive-synack','客户端检查后先进入已建立','客户端收到有效 SYN+ACK，核对 Ack='+a+'，同时记录服务器起点 '+y+'，下一期待 '+b+'。客户端此时进入 ESTABLISHED，并需要发送确认。','客户端绿灯；服务器仍在等待',{event:'receive',packet:'synack'}),
  s('know-y','两边的认知还没有完全一致','客户端已收到对自己 SYN 的确认，也知道了服务器的起始序号；服务器还没有收到对自己 SYN 的确认。这正是第三封信要补上的信息。','不能把客户端的已建立复制到服务器'),
  s('make-ack','第三封信：我收到了你的起点','客户端准备 SYN=0、ACK=1、Seq='+a+'、Ack='+b+'。本例第三次握手不带数据，所以这是纯 ACK。','Ack=y+1，确认的是服务器的 SYN',{packet:'ack'}),
  s('send-ack','发出纯 ACK，不再占一个序号','客户端发送纯 ACK。它不带 SYN、FIN 或数据，因此下一发送序号仍为 '+a+'，不是再加 1。','ACK 标志与确认号字段是两个概念',{event:'send',packet:'ack'}),
  s('fly-ack','第三封信还在途中','客户端已经 ESTABLISHED，但服务器仍是 SYN-RECEIVED。服务器必须等有效确认实际到达并被处理，不能仅根据客户端已发送就提前变绿。','看两端不同的状态',{packet:'ack',motion:true}),
  s('receive-ack','服务器收到确认，才进入已建立','服务器收到有效 ACK='+b+'，自己的 SYN 被确认，本条连接进入 ESTABLISHED。至此，本例两端均完成初始序号同步。','第三次握手到达后，服务器绿灯',{event:'receive',packet:'ack'}),
  s('both','双方都已建立，通道是逻辑的','现在两端都知道各自发送起点和对端起点，并已得到对自己 SYN 的确认。网络没有为 TCP 独占一条物理线路，后续仍可能丢包。','建立连接不等于网页数据已经传完'),
  s('numbers','用两把尺子核对序号','客户端：SYN 占 '+x+'，下一发送 '+a+'；服务器：SYN 占 '+y+'，下一发送 '+b+'。第三份纯 ACK 不改变这两把发送尺子。','SYN +1；纯 ACK +0；运算按 32 位回绕'),
  s('why-three','第三封信为什么不能省略','第二封信确认 x 并提出 y；第三封信确认 y。这样双方才能完成同步，也帮助避免旧的重复连接请求造成混淆。不是给每个 ACK 再回一个 ACK。','“能听见”是比喻，核心还有初始序号同步与旧报文辨别'),
  s('send-data','连接以后，再发送四个示例字节','现在发送教学数据 ABCD，共 4 字节，Seq='+a+'、Ack='+b+'。纯 ACK 没消耗序号，所以数据仍从 '+a+' 开始。','这不是第四次握手，是建立后的数据',{event:'send',packet:'data'}),
  s('fly-data','数据沿连接传送','ABCD 经网络传送。客户端发送位置已前移，服务器的接收位置要等这 4 字节实际到达才更新；这里不把发送成功当成应用接收。','两端计数器可以暂时不同',{packet:'data',motion:true}),
  s('receive-data','服务器收到数据，再交给应用','本例 4 字节连续、有效并已到达，服务器下一期待序号变为 '+tcpAdd(x,5)+'，应用收到 ABCD。本节不展开这份数据的后续 ACK、重传与连接关闭。','Seq 按字节计数，不按第几个包计数',{event:'receive',packet:'data'}),
  s('recap','三封握手信，两个本地状态机','回顾：SYN → SYN+ACK → ACK；双方分别确认对方的初始序号。可以切换丢包预设，观察状态为何停住、由谁重传，以及为什么不会凭空成功。','自由实验：三种丢包，以及初始序号回绕')
 ];
 const retrySteps=(packet:HandshakePacketId,receiverText:string):HandshakeStep[]=>[
  s('retry-send-'+packet,'重传同一份 '+packets[packet].name,'重传复用这次连接的原始序号；不会因为重发 SYN 就再消耗一个新序号。','重传原来的控制报文，不换起点',{event:'send',packet,retry:true}),
  s('retry-fly-'+packet,'重传报文重新上路','本对照只丢失首份指定报文，重传这次能够送达。动画时间是课堂慢放，不代表真实重传定时器。','这次允许报文实际到达',{packet,motion:true,retry:true}),
  s('retry-receive-'+packet,receiverText,'接收端处理这次实际到达的报文，然后更新本地状态和记录；没有收到之前仍保持原状态。','只更新真正收到报文的一端',{event:'receive',packet,retry:true})
 ];
 const loss:HandshakePacketId|null=config.preset==='syn-loss'?'syn':config.preset==='synack-loss'?'synack':config.preset==='ack-loss'?'ack':null;
 if(loss){
  const motion=steps.findIndex(s=>s.key==='fly-'+loss),receive=motion+1;
  steps[motion]={...steps[motion],title:packets[loss].name+' 在途中丢失',body:'首份 '+packets[loss].name+' 在链路中丢失。本对照不会把“发出了”算成“对方收到了”；接收方的状态保持不变。',cue:'红叉是本次人为丢包，不是端口拒绝',event:'drop',drop:true};
  steps[receive]={...steps[receive],title:loss==='syn'?'服务器还不知道这次请求':loss==='synack'?'客户端还没收到 SYN+ACK':'服务器还在等待第三次确认',body:loss==='ack'?'客户端已进入 ESTABLISHED，服务器仍为 SYN-RECEIVED。为了单独观察握手恢复，本例暂不发送应用数据；携带有效确认的数据也可能完成服务器侧握手。':'发送端正在等待确认，接收端没有得到这份丢失报文提供的新信息。此时不能跳到正常路径的下一状态。',cue:'观察两端不对称的状态',event:undefined};
  const waiting=s('retry-wait','教学时间跳转：等待重传','只展示一次恢复。'+(loss==='syn'?'客户端等待 SYN 的确认超时，选择重传 SYN。':'本对照选取服务器先重传 SYN+ACK 的一种可行情形；真实重传先后、间隔和次数依实现与网络而异。')+'纯 ACK 不使用“自己的重传定时器”来不断重发。','重传触发者要看谁的 SYN 还未被确认');
  const extras=loss==='ack'?[waiting,...retrySteps('synack','客户端收到重复 SYN+ACK'),s('repeat-ack','客户端再次回送 ACK','客户端保持 ESTABLISHED，针对重复 SYN+ACK 再给出有效确认，Seq='+a+'、Ack='+b+'。本例没有应用数据发送，因此这些序号保持不变。','不是纯 ACK 自己超时重传',{event:'send',packet:'ack',retry:true}),s('repeat-ack-flight','再次确认送往服务器','这次 ACK 可以送达；服务器依然要等真正处理收到的确认才进入 ESTABLISHED。','不要在 ACK 出发时提前点亮服务器',{packet:'ack',motion:true,retry:true}),s('repeat-ack-arrive','服务器终于收到有效确认','服务器确认自己的 SYN 已被收到，本条连接进入 ESTABLISHED。此前状态差异在本轮实际到达后才消除。','这一刻，双方状态才都已建立',{event:'receive',packet:'ack',retry:true})]:[waiting,...retrySteps(loss,loss==='syn'?'服务器终于收到 SYN':'客户端终于收到 SYN+ACK')];
  steps.splice(receive+1,0,...extras);
 }
 return {config:{...config},packets,steps};
}
export type HandshakeRun=ReturnType<typeof handshakeRun>;
export type TcpState='CLOSED'|'LISTEN'|'SYN-SENT'|'SYN-RECEIVED'|'ESTABLISHED';
export type HandshakeLog={step:number;packet:HandshakePacketId;retry:boolean};
export function handshakeFrame(run:HandshakeRun,index:number,p:number){
 if(!Number.isInteger(index)||index<0||index>=run.steps.length||!Number.isFinite(p))throw new RangeError('分镜索引无效，进度必须是有限数');
 const q=Math.max(0,Math.min(1,p));let client:TcpState='CLOSED',server:TcpState='CLOSED',clientNext:number|null=null,serverNext:number|null=null,clientExpected:number|null=null,serverExpected:number|null=null,clientConfirmed=false,serverConfirmed=false,appBytes=0;
 const sent:HandshakeLog[]=[],received:HandshakeLog[]=[],lost:HandshakeLog[]=[];
 for(let i=0;i<=index;i++){
  const step=run.steps[i];if(i===index&&q<1)break;
  const packet=step.packet?run.packets[step.packet]:null;
  if(step.event==='listen')server='LISTEN';if(step.event==='choose-x')clientNext=run.config.x;if(step.event==='choose-y')serverNext=run.config.y;
  if(!packet)continue;
  const log={step:i,packet:packet.id,retry:!!step.retry};
  if(step.event==='drop')lost.push(log);
  if(step.event==='send'){
   sent.push(log);
   if(packet.id==='syn'){client='SYN-SENT';clientNext=tcpAdd(packet.seq,1);}
   if(packet.id==='synack')serverNext=tcpAdd(packet.seq,1);
   if(packet.id==='data'){if(client!=='ESTABLISHED')throw Error('不能在本教学模型未建立时发送数据');clientNext=tcpAdd(packet.seq,packet.length);}
  }
  if(step.event==='receive'){
   received.push(log);
   if(packet.id==='syn'){server='SYN-RECEIVED';serverExpected=tcpAdd(packet.seq,1);}
   if(packet.id==='synack'){if(packet.ack!==tcpAdd(run.config.x,1))throw Error('无效的 SYN 确认');client='ESTABLISHED';clientConfirmed=true;clientExpected=tcpAdd(packet.seq,1);}
   if(packet.id==='ack'){if(packet.ack!==tcpAdd(run.config.y,1))throw Error('无效的 SYN 确认');server='ESTABLISHED';serverConfirmed=true;}
   if(packet.id==='data'){if(server!=='ESTABLISHED'||serverExpected!==packet.seq)throw Error('当前模型只交付已建立后的连续数据');serverExpected=tcpAdd(packet.seq,packet.length);appBytes+=packet.length;}
  }
 }
 const current=run.steps[index],latest=[...run.steps.slice(0,index+1)].reverse().find(s=>s.packet),packet=latest?.packet?run.packets[latest.packet]:null;
 return {q,client,server,clientNext,serverNext,clientExpected,serverExpected,clientConfirmed,serverConfirmed,appBytes,sent,received,lost,current,packet,both:client==='ESTABLISHED'&&server==='ESTABLISHED'};
}
