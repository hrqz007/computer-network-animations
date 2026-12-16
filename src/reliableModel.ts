export type ReliablePreset='normal'|'data-loss'|'ack-loss'|'gap';
export type ReliableConfig={preset:ReliablePreset;base:number;rto:number};
export const RELIABLE_DEFAULT:ReliableConfig={preset:'data-loss',base:1001,rto:10};
export const RELIABLE_TEXT='ABCDEFGHIJKL';
export type ReliablePacketId='d1'|'d2'|'d3'|'a1'|'a2'|'a3'|'duplicate-ack';
export type ReliablePacket={id:ReliablePacketId;from:'sender'|'receiver';kind:'data'|'ack';seq:number;ack:number;text:string;length:number;name:string};
type ReliableEvent='send'|'receive'|'drop'|'timeout';
export type ReliableStep={key:string;title:string;body:string;cue:string;prop:'intro'|'bytes'|'pack'|'parcel'|'letter'|'records'|'clock'|'gap'|'done';packet?:ReliablePacketId;event?:ReliableEvent;motion?:boolean;retry?:boolean;drop?:boolean};
export function reliableRun(config:ReliableConfig){
 if(!['normal','data-loss','ack-loss','gap'].includes(config.preset)||!Number.isInteger(config.base)||config.base<0||config.base>1000000||!Number.isInteger(config.rto)||config.rto<1||config.rto>60)throw new RangeError('首字节序号请输入 0—1000000；RTO 教学刻度请输入 1—60 的整数');
 const {base}=config,peer=8001;
 const data=(id:ReliablePacketId,text:string,offset:number):ReliablePacket=>({id,from:'sender',kind:'data',seq:base+offset,ack:peer,text,length:text.length,name:text+' · '+text.length+' B'});
 const ack=(id:ReliablePacketId,n:number):ReliablePacket=>({id,from:'receiver',kind:'ack',seq:peer,ack:base+n,text:'',length:0,name:'ACK '+(base+n)});
 const packets:Record<ReliablePacketId,ReliablePacket>={d1:data('d1','ABCD',0),d2:data('d2','EFG',4),d3:data('d3','HIJKL',7),a1:ack('a1',4),a2:ack('a2',7),a3:ack('a3',12),'duplicate-ack':ack('duplicate-ack',4)};
 const s=(key:string,title:string,body:string,cue:string,prop:ReliableStep['prop'],extra:Partial<ReliableStep>={}):ReliableStep=>({key,title,body,cue,prop,...extra});
 const steps:ReliableStep[]=[
  s('meet','连接已经建立，今天只讲怎样把数据送完整','发送端小安要把 ABCDEFGHIJKL 送给接收端小白。两端 TCP 均已建立，之前的数据均已确认；本节不重复握手和挥手。','不是重新建连接，而是在已有连接里传数据','intro'),
  s('byte-stream','先拆成十二个字节，而不是十二个报文','这里十二个英文字母按 ASCII 编码，每个占 1 字节。TCP 面对的是字节流，不承诺把应用的一次写入当成一个完整报文送到应用。','一个中文字符不一定只占一个字节','bytes'),
  s('number-bytes','给每一个字节贴上连续号码','本轮首字节 A 的 Seq='+base+'；B 为 '+(base+1)+'，依次到 L 为 '+(base+11)+'。这是握手之后当前数据的序号，不是新选的初始序号 ISN。','字节有号码，不是每个包只有一个编号','bytes'),
  s('pack-bytes','把字节装成三个不同大小的包裹','演示分成 ABCD（4 B）、EFG（3 B）、HIJKL（5 B）。每段的 Seq 写第一个数据字节的号码；段长决定覆盖到哪里。','本例分段由教学选择，不代表实际 MSS','pack'),
  s('two-records','发送端留底稿，接收端记下一期待','小安保留尚未被累计确认的字节，以备重传；小白只向应用交付连续的字节。两端各自记账，不会共享一个自动更新的“已成功”。','收到数据，与发送端收到确认，是不同事件','records')
 ];
 const transmitData=(id:'d1'|'d2'|'d3',retry=false,drop=false)=>{
  const p=packets[id],prefix=(retry?'retry-':'')+id;
  if(!retry)steps.push(s('prepare-'+id,'装好 '+p.text+'：先看 Seq 和长度','Seq='+p.seq+'，长度 '+p.length+'，覆盖 '+p.seq+'—'+(p.seq+p.length-1)+'。数据段也设置 ACK=1；本例反向没有新应用数据，所以其 Ack 保持 '+peer+'。','Seq + 数据字节数 = 下一位置','parcel',{packet:id}));
  steps.push(s('send-'+prefix,retry?'照原号码重新寄出 '+p.text:'寄出 '+p.text+'，留下未确认副本',retry?'重传的是相同序号范围，不给这些字节重新编号；也不再次推进“下一发送新字节”。此时用已退避的 RTO 重新启动计时。':'发送端推进下一发送位置，并保留这段副本。若当前没有运行的重传计时器，就为最早未确认数据启动计时。','发出包裹不等于对方已经收到','parcel',{packet:id,event:'send',retry}),
   s('fly-'+prefix,drop?p.text+' 丢在了半路':p.text+' 沿网络前进',drop?'只有这一次指定数据报文丢失。接收端没收到它，就不能凭空推进确认号或交付这些字节。':'报文经已有网络传送；路由器不替接收端确认 TCP 数据。接收端要等实际处理后才更新字节记录。',drop?'红叉来自本次教学丢包':'看清：仍在路上，尚未交付','parcel',{packet:id,motion:true,retry,drop,event:drop?'drop':undefined}),
   s('receive-'+prefix,drop?'没收到 '+p.text+'，接收记录不能变':retry&&config.preset==='ack-loss'?'又收到 ABCD：认出它是旧副本':config.preset==='gap'&&id==='d3'?'HIJKL 先到：缺口后面先放缓存':retry&&config.preset==='gap'?'EFG 填上缺口：后面缓存也接上了':'接收端处理 '+p.text,drop?'小白没有这段数据；小安也还没有收到能确认它的 ACK。这里不伪造收到或确认事件。':retry&&config.preset==='ack-loss'?'这些序号的字节早已收过。接收端识别重复数据，不再把 ABCD 交付给应用第二遍，随后再发累计确认。':config.preset==='gap'&&id==='d3'?'本例接收端缓存乱序字节，但 '+(base+4)+' 开始的 EFG 仍缺失。下一期待不能越过缺口；HIJKL 先不交给应用。':retry&&config.preset==='gap'?'补齐 EFG 后，从 A 到 L 都连续了。先前缓存的 HIJKL 也可以按序交付，下一期待直接推进到 '+(base+12)+'。':'把实际收到的字节登记到缓存；如果从下一期待位置起已经连续，就按序交给应用。本演示假定应用及时读取可用字节。','只有收到并处理，才能更新接收端','parcel',{packet:id,retry,event:drop?undefined:'receive'}));
 };
 const transmitAck=(id:'a1'|'a2'|'a3'|'duplicate-ack',key:string,drop=false,retry=false)=>{
  const p=packets[id];steps.push(
   s('explain-'+key,'回信写 '+p.name+'，到底是什么意思？','Ack='+p.ack+' 表示：在本轮中，'+base+' 到 '+(p.ack-1)+' 已经连续收到，下一期待 '+p.ack+'。不表示编号 '+p.ack+' 的字节已经收到，也不是“第 '+p.ack+' 个包”。','确认号指向下一期待，不能跨过缺口','letter',{packet:id}),
   s('send-'+key,retry?'收到重复数据，再寄一份确认':'接收端寄出 '+p.name,'这是一份纯 ACK，没有应用数据，Seq 仍为 '+peer+'。它不占用序号，也不会因为自己没被确认就用一个“ACK 重传计时器”重复发送。','回信出发了，发送端暂时还不知道','letter',{packet:id,event:'send',retry}),
   s('fly-'+key,drop?p.name+' 在返回途中丢失':p.name+' 沿反方向返回',drop?'接收端确实收到了数据，但确认信丢了。发送端无法据此区分“数据没到”与“确认没回来”，仍需保留副本。':'确认报文还在途中；发送端不能提前清掉未确认数据。','不要把接收端知道的事提前复制给发送端','letter',{packet:id,motion:true,drop,retry,event:drop?'drop':undefined}),
   s('receive-'+key,drop?'没有收到确认，底稿还得留着':id==='duplicate-ack'?'又是同一个确认号：缺口还没有补上':'发送端读到 '+p.name,drop?'发送端的最早未确认序号不变，重传计时器仍运行。发送端没有证据断言数据必然丢了，只能说确认还没到。':id==='duplicate-ack'?'这个 ACK 没有确认新的字节；最早未确认仍为 '+p.ack+'。它不能释放缺口后的数据，也不重新启动本例的 RTO 计时器。':'把所有序号小于 '+p.ack+' 的已发送字节标为已确认，并释放相应副本。若全部已发送字节得到确认，就停止计时；若仍有未确认数据，重新启动当前 RTO。','只根据实际到达且有效的 ACK 更新发送端','records',{packet:id,retry,event:drop?undefined:'receive'})
  );
 };
 const timeout=(id:'d1'|'d2')=>{const pkt=packets[id];steps.push(
  s('before-timeout','没有新确认，先看发送端还留着什么','最早未确认的字节是 '+pkt.seq+'。接收端可能没收到，也可能已经收到但 ACK 丢了；发送端不能透视远端状态。','计时器保护的是尚未确认的数据','records'),
  s('wait-timeout','把等待时间走到 RTO 到期','只有这幕推进教学刻度，前面的讲解与信件飞行冻结逻辑计时。计时到期后选择最早未确认的数据段重传，并把 RTO 翻倍；下一幕实际发出重传。','RTO 不是上一课关闭连接的 2MSL','clock',{event:'timeout'}),
  s('retry-reason','超时了：重发原副本，不换新号码','重新发送 Seq='+pkt.seq+'、长度='+pkt.length+' 的 '+pkt.text+'。相同字节保留相同序号；已经确认的数据不需要因此全部重发。','超时说明确认未及时到达，不证明数据一定没到','parcel',{packet:id,retry:true})
 );};
 transmitData('d1');transmitAck('a1','ack-1',config.preset==='ack-loss');
 if(config.preset==='ack-loss'){timeout('d1');transmitData('d1',true);transmitAck('a1','ack-retry',false,true);}
 steps.push(s('first-checkpoint','停一停：小安和小白的记录终于对上了','小白已按序交付 ABCD；小安收到 ACK 后，才把这四字节移出未确认副本。TCP 确认并不保证应用业务操作已经成功提交。','接收、累计确认、应用业务成功不能混为一件事','records'));
 transmitData('d2',false,config.preset==='data-loss'||config.preset==='gap');
 if(config.preset==='gap'){
  steps.push(s('pipeline','还有发送额度，后一个包裹可以继续出发','真实 TCP 可以让多段数据同时在途。本例假定发送窗口与拥塞窗口允许继续发 HIJKL，不把基础故事逐段慢放理解为 TCP 必须停等。','这次保留 EFG 缺口，继续发送后段','gap'));
  transmitData('d3');transmitAck('duplicate-ack','gap-ack');timeout('d2');transmitData('d2',true);transmitAck('a3','cumulative-ack');
 }else{
  if(config.preset==='data-loss'){timeout('d2');transmitData('d2',true);}
  transmitAck('a2','ack-2');transmitData('d3');transmitAck('a3','ack-3');
 }
 steps.push(
  s('all-bytes','三个包裹，最后是一条完整有序的字节流','接收应用最终拿到 ABCDEFGHIJKL，共 12 字节；没有因为重传就重复收到内容。应用读取的块大小不必等于本例的三个报文段大小。','TCP 交付字节流，不保留应用消息边界','done'),
  s('cumulative','ACK 可以一次确认前面一整段连续内容','Ack='+(base+12)+' 累计覆盖本轮此前的十二个字节。只要 ACK 有效，发送端不必等每份早期 ACK 都到齐，才能确认这些字节。','累计确认不是只确认最后一个包','letter',{packet:'a3'}),
  s('recap','回顾：贴号码、留底稿、读回信、必要时重寄','序号按字节定位；确认号指向下一期待；未确认数据保留副本；RTO 到期重传最早未确认段。接收端按序交付，识别重复数据。','切换数据丢失、确认丢失、缺口与累计确认','done')
 );
 return {config:{...config},packets,steps,segments:[packets.d1,packets.d2,packets.d3],end:base+12,peer};
}
export type ReliableRun=ReturnType<typeof reliableRun>;
export type ReliableLog={step:number;packet:ReliablePacketId;retry:boolean};
export function reliableFrame(run:ReliableRun,index:number,p:number){
 if(!Number.isInteger(index)||index<0||index>=run.steps.length||!Number.isFinite(p))throw new RangeError('分镜索引或进度无效');
 const q=Math.max(0,Math.min(1,p)),base=run.config.base,receivedBytes=new Set<number>(),sentIds=new Set<ReliablePacketId>();
 let next=base,una=base,rcv=base,rto=run.config.rto,remaining=0,running=false,timerStarts=0,timeouts=0,duplicates=0,duplicateAcks=0;
 const sent:ReliableLog[]=[],received:ReliableLog[]=[],lost:ReliableLog[]=[];
 for(let i=0;i<=index;i++){
  const step=run.steps[i];if(i===index&&q<1)break;
  if(step.event==='timeout'){if(!running||una>=next)throw Error('只有未确认数据的运行计时器才能超时');remaining=0;running=false;rto*=2;timeouts++;}
  const pkt=step.packet?run.packets[step.packet]:null;if(!pkt)continue;
  const log={step:i,packet:pkt.id,retry:!!step.retry};
  if(step.event==='drop')lost.push(log);
  if(step.event==='send'){
   sent.push(log);
   if(pkt.kind==='data'){
    if(!sentIds.has(pkt.id)){if(pkt.seq!==next)throw Error('新的字节应从下一发送位置开始');next=pkt.seq+pkt.length;sentIds.add(pkt.id);}
    if(!running){running=true;remaining=rto;timerStarts++;}
   }else if(pkt.ack!==rcv)throw Error('只能确认接收端实际连续收到的字节');
  }
  if(step.event==='receive'){
   received.push(log);
   if(pkt.kind==='data'){
    let added=0;for(let n=pkt.seq;n<pkt.seq+pkt.length;n++){if(!receivedBytes.has(n))added++;receivedBytes.add(n);}if(!added)duplicates++;
    while(receivedBytes.has(rcv))rcv++;
   }else{
    if(pkt.ack<base||pkt.ack>next)throw Error('确认号不能超出已发送字节范围');
    if(pkt.ack>una){una=pkt.ack;if(una===next){running=false;remaining=0;}else{running=true;remaining=rto;timerStarts++;}}
    else duplicateAcks++;
   }
  }
 }
 const current=run.steps[index];if(current.event==='timeout'&&q<1)remaining*=1-q;
 const cache=[...receivedBytes].filter(n=>n>=rcv).sort((a,b)=>a-b),outstanding=run.segments.filter(s=>sentIds.has(s.id)&&s.seq+s.length>una);
 return {q,current,packet:current.packet?run.packets[current.packet]:null,next,una,rcv,rto,remaining,running,timerStarts,timeouts,duplicates,duplicateAcks,sent,received,lost,receivedBytes:[...receivedBytes].sort((a,b)=>a-b),cache,outstanding,app:RELIABLE_TEXT.slice(0,rcv-base),complete:una===run.end&&rcv===run.end};
}
