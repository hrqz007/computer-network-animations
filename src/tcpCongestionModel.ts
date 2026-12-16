export type CongestionPreset='reno'|'timeout'|'growth';
export type CongestionConfig={preset:CongestionPreset;smss:number;rwnd:number};
export const CONGESTION_DEFAULT:CongestionConfig={preset:'reno',smss:1000,rwnd:12};
export type CPacket={id:string;kind:'data'|'ack';segment?:number;ack?:number;retry?:boolean;window?:number};
export type CAction={kind:'send'|'receive'|'drop';id:string}|{kind:'window';value:number}|{kind:'timeout'};
export type CStep={key:string;title:string;body:string;cue:string;prop:'intro'|'limits'|'road'|'ack'|'growth'|'loss'|'retry'|'clock'|'done';actions:CAction[];packets?:string[];motion?:'forward'|'back';round?:number};
export type CState={cwnd:number;ssthresh:number;credit:number;rwnd:number;una:number;next:number;rcv:number;bytes:number[];sent:string[];received:string[];lost:string[];dup:number;fast:boolean;recover:number;flightAtLoss:number;fastRetransmits:number;timeouts:number;remaining:number;history:{cwnd:number;ssthresh:number;label:string}[]};
const initial=():CState=>({cwnd:1,ssthresh:4,credit:0,rwnd:12,una:0,next:0,rcv:0,bytes:[],sent:[],received:[],lost:[],dup:0,fast:false,recover:0,flightAtLoss:0,fastRetransmits:0,timeouts:0,remaining:5,history:[{cwnd:1,ssthresh:4,label:'起点'}]});
/** Model units are full SMSS segments; wire sequence numbers are converted at the UI boundary. */
export function congestionApply(state:CState,action:CAction,packets:Record<string,CPacket>):CState{
 const f={...state,bytes:[...state.bytes],sent:[...state.sent],received:[...state.received],lost:[...state.lost],history:[...state.history]};
 if(action.kind==='window'){if(f.next!==f.una||![4,12].includes(action.value))throw Error('本例仅在无在途数据时应用接收窗口通知');f.rwnd=action.value;return f;}
 if(action.kind==='timeout'){if(f.next===f.una||f.fast)throw Error('超时对照需要普通未确认数据');f.flightAtLoss=f.next-f.una;f.ssthresh=Math.max(f.flightAtLoss/2,2);f.cwnd=1;f.credit=0;f.dup=0;f.timeouts++;f.remaining=0;return f;}
 const pkt=packets[action.id];if(!pkt)throw Error('未知报文');
 if(action.kind==='send'){
  if(f.sent.includes(pkt.id))throw Error('每一次发送使用独立报文标识');
  if(pkt.kind==='data'){
   const n=pkt.segment!;
   if(pkt.retry){if(n<f.una||n>=f.next||(!f.fast&&!f.timeouts))throw Error('重传仅限已发未确认数据');if(f.fast)f.fastRetransmits++;}
   else{if(n!==f.next||f.next-f.una+1>Math.min(f.cwnd,f.rwnd))throw Error('新数据超出 cwnd/rwnd 共同额度');f.next++;}
  }else if(pkt.ack!==f.rcv||pkt.window!==f.rwnd)throw Error('只能发送当前真实累计确认和本例固定通告窗口');
  f.sent.push(pkt.id);return f;
 }
 if(!f.sent.includes(pkt.id)||f.received.includes(pkt.id)||f.lost.includes(pkt.id))throw Error('报文尚未发送或已经处理');
 if(action.kind==='drop'){f.lost.push(pkt.id);return f;}
 f.received.push(pkt.id);
 if(pkt.kind==='data'){const n=pkt.segment!;if(!f.bytes.includes(n))f.bytes.push(n);while(f.bytes.includes(f.rcv))f.rcv++;return f;}
 const ack=pkt.ack!;if(ack>f.next||ack<f.una)throw Error('本例只接收有序有效 ACK');
 if(ack===f.una){
  if(f.next>f.una&&pkt.window===f.rwnd){f.dup++;if(f.dup===3){f.flightAtLoss=f.next-f.una;f.ssthresh=Math.max(f.flightAtLoss/2,2);f.cwnd=f.ssthresh+3;f.credit=0;f.fast=true;f.recover=f.next;}else if(f.dup>3&&f.fast)f.cwnd++;}
 }else{
  const newly=ack-f.una;f.una=ack;f.dup=0;
  if(f.fast){if(ack<f.recover)throw Error('本节不模拟 Reno 多丢失的部分确认');f.cwnd=f.ssthresh;f.credit=0;f.fast=false;}
  else if(f.cwnd<f.ssthresh)f.cwnd+=Math.min(newly,1);
  else{f.credit+=newly;if(f.credit>=f.cwnd){f.credit-=f.cwnd;f.cwnd++;}}
 }
 return f;
}
export function congestionRun(config:CongestionConfig){
 if(!['reno','timeout','growth'].includes(config.preset)||![500,1000].includes(config.smss)||![4,12].includes(config.rwnd))throw new RangeError('请选择有效场景、SMSS（500/1000 B）与接收窗口（4/12 SMSS）');
 const c={...config},steps:CStep[]=[],packets:Record<string,CPacket>={};let state=initial(),serial=0;
 const seq=(n:number)=>1001+n*c.smss;
 const add=(key:string,title:string,body:string,cue:string,prop:CStep['prop'],actions:CAction[]=[],extra:Partial<CStep>={})=>{const step={key,title,body,cue,prop,actions,...extra},before=state.cwnd;for(const a of actions)state=congestionApply(state,a,packets);if(state.cwnd!==before)state.history.push({cwnd:state.cwnd,ssthresh:state.ssthresh,label:key});steps.push(step);};
 const data=(n:number,retry=false)=>{const id='d'+(++serial);packets[id]={id,kind:'data',segment:n,retry};return id;};
 const ack=(n:number)=>{const id='a'+(++serial);packets[id]={id,kind:'ack',ack:n,window:state.rwnd};return id;};
 const sendBatch=(key:string,n:number,title:string,body:string)=>{const ids=Array.from({length:n},(_,i)=>data(state.next+i));add(key,title,body,'发送只占额度；收到有效 ACK 后才调整拥塞窗口','road',ids.map(id=>({kind:'send',id})),{packets:ids});return ids;};
 const receiveNormal=(key:string,ids:string[],label:string)=>{
  const actions:CAction[]=[],acks:string[]=[];for(const id of ids){const a=ack(packets[id].segment!+1);acks.push(a);actions.push({kind:'receive',id},{kind:'send',id:a});}
  add('deliver-'+key,label+'：依次到达，接收端逐段回信','这一批数据按序进入接收 TCP，应用及时读取。每段产生一份确认新数据的纯 ACK，接收端报告的窗口保持不变。','接收端不把 cwnd 写在回信里；cwnd 由发送端维护','road',actions,{packets:ids,motion:'forward'});
  add('return-'+key,label+'：确认信返回途中','回信已经发出，但发送端还不能提前增加额度。按教学轮次集中展示这批回信，不代表真实 TCP 必须等整轮结束。','有确认反馈，才能在发送端继续试探','ack',[],{packets:acks,motion:'back'});
  const before=state.cwnd,phase=before<state.ssthresh?'慢开始':'拥塞避免';
  add('ack-'+key,label+'：'+phase+'怎样增长','本批有 '+acks.length+' 份确认新数据的 ACK。'+(phase==='慢开始'?'每份最多增加 1 SMSS；本例无延迟 ACK，整窗得到确认时呈现近似翻倍。':'累计确认的新字节达到当前 cwnd 后增加 1 SMSS；不是每份 ACK 都加一个包。')+' 抵达门限时，本例选择进入拥塞避免。','先看阶段，再看 ACK 如何改变 cwnd','growth',acks.map(id=>({kind:'receive',id})),{packets:acks});
 };
 add('meet','收件架有空，为什么路上仍会堵？','小安通过路由器把数据寄给小白。小白能收很多，不代表中间链路、排队空间也足够；多个通信流可能争用同一出口。','收件架是接收能力，道路排队是网络压力','intro');
 add('two-limits','两道额度：rwnd 看收件架，cwnd 看网络反馈','rwnd 由接收方通告；cwnd 是发送方根据确认、丢失等反馈维护的限制，不是路由器发来的通行证。实际新数据额度还要扣除已发未确认的字节。','有效上限 = min(cwnd, rwnd)','limits');
 add('reno-choice','今天学经典 Reno：把规则和假设先说清','窗口图按 SMSS 为单位，1 SMSS='+c.smss+' B。教学起点 cwnd=1、ssthresh=4；不是所有系统都从 1 开始，也不代表所有现代 TCP 都采用 Reno。','门限是阶段分界，不是网络真实容量刻度','limits');
 add('slow-name','慢开始：起步小，增长其实很快','从小量数据试探。假设窗口都用满、每段都及时确认，经过一轮反馈，常看到 1→2→4；翻倍是这些条件下的结果，不是定时器一响就翻倍。','没有确认，cwnd 不会因时间过去而自动变大','growth');
 let round=0;
 while(state.cwnd<8){round++;const n=state.cwnd,ids=sendBatch('send-round-'+round,n,'第 '+round+' 轮：按 '+n+' SMSS 额度寄出','本轮开始没有未确认数据，接收窗口 12 SMSS 不构成限制。寄出 '+n+' 个满长段；此时 cwnd 不因为“已发出”而增长。');receiveNormal('round-'+round,ids,'第 '+round+' 轮');}
 add('avoid-checkpoint','从 4 到 8：拥塞避免是逐步加，不再翻倍','本例到达门限 4 后进入拥塞避免；满窗的确认每轮把 cwnd 增加约 1 SMSS，得到 4→5→6→7→8。图的横轴是教学事件，不是实际秒数。','慢开始近似按轮翻倍，拥塞避免近似按轮加一','growth');
 add('window-update','接收方的新额度已送达：rwnd='+c.rwnd+' SMSS','在没有在途数据时应用一份有效窗口通知。cwnd 仍为 8；rwnd='+c.rwnd+'，因此现在最多允许 '+Math.min(8,c.rwnd)+' SMSS 未确认数据。改变接收额度不会直接把 cwnd 改成 rwnd。','两个窗口分别维护，发送要同时尊重它们','limits',[{kind:'window',value:c.rwnd}]);
 if(c.preset==='growth'){
  const ids=sendBatch('send-comparison',Math.min(state.cwnd,state.rwnd),'没有丢包：按较小的额度继续寄','比较 rwnd=4 与 12。即使 cwnd=8，接收方只通告 4，也不能额外再发 4；本例继续累计拥塞避免所需的新确认字节。');receiveNormal('comparison',ids,'额度对照');
 }else{
  const n=c.preset==='timeout'?1:Math.min(state.cwnd,state.rwnd),start=state.next;
  const ids=sendBatch('send-loss',n,c.preset==='timeout'?'对照：应用此刻只交来一个段':'一批包裹进入共享出口',c.preset==='timeout'?'cwnd 虽然是 8，但本轮只有 1 个满长段待发，FlightSize 只有 1 SMSS。后面没有其他段，无法靠它们产生三封重复 ACK。':'本批 '+n+' 个段全部在允许范围内。暂时没有额外新应用数据可发；后面的重复 ACK 处理不进行 Limited Transmit。');
  add('queue-loss','临时排队溢出：第一份包裹丢失','此刻其他流量占用出口，首段未能排入有限队列；后面时隙恢复。本页人为安排这一事件，不能把 cwnd=8 当作必定拥塞的界线。全景里看见丢包，不等于发送端已经知道。','路由器不会替接收端发 TCP ACK','loss',[{kind:'drop',id:ids[0]}],{packets:[ids[0]]});
  if(c.preset==='reno'){
   for(let j=1;j<ids.length;j++){
    const id=ids[j],a=ack(start);
    add('out-of-order-'+j,'后段 '+(j+1)+' 到了，缺口仍在 '+seq(start),'后到的数据先缓存，累计确认号不能越过首段缺口。接收端立即回复 ACK='+seq(start)+'，通告窗口保持相同；这是完整的纯 ACK。','重复 ACK 指向同一缺口，不是编号相同的新数据','road',[{kind:'receive',id},{kind:'send',id:a}],{packets:[id],motion:'forward'});
    add('dup-flight-'+j,'第 '+j+' 封重复确认正在返回','接收端已经发出重复确认，但发送端还未计数。重复 ACK 也可能由乱序等原因产生；本例的原因是已指定的单段丢失。','发送端只能依据实际收到的反馈判断','ack',[],{packets:[a],motion:'back'});
    add('dup-'+j,j<3?'收到第 '+j+' 封重复 ACK：先观察':j===3?'第三封重复 ACK：触发快重传与快恢复':'额外重复 ACK '+j+'：临时额度再加一',j<3?'ACK 没有确认新的字节。重复计数加一，cwnd 暂不变化；本轮没有额外新应用数据，省略 Limited Transmit。':j===3?'此时 FlightSize='+n+' SMSS。设置 ssthresh=max(FlightSize/2,2)='+Math.max(n/2,2)+'，cwnd=ssthresh+3='+ (Math.max(n/2,2)+3)+'。这三份反馈表明一些后段已经离开网络；下一幕重传缺口，不等 RTO。':'快恢复期间，每个额外重复 ACK 暂加 1 SMSS。它不是重新慢开始，也不保证每收到一封就一定发新数据；本轮没有额外新应用数据。','临时膨胀不等于网络永久多出这些容量','growth',[{kind:'receive',id:a}],{packets:[a]});
    if(j===3){const retry=data(start,true);add('fast-retransmit','快重传：原序号立即再寄','重传 Seq='+seq(start)+' 的缺失段。重传不会创造新字节，也不会再增加 FlightSize；快恢复规则已经生效，RTO 尚未到期。','快重传是动作，快恢复是随后的窗口管理','retry',[{kind:'send',id:retry}],{packets:[retry]});}
   }
  }else{
   add('wait-rto','没有后段反馈，只能等到 RTO','等待幕才推进教学倒计时。超时之前 cwnd 仍是 8；到期时按实际 FlightSize=1 设置门限 max(1/2,2)=2，并把 cwnd 降到 1 SMSS。','超时不是三次重复 ACK，处理路径不同','clock',[{kind:'timeout'}]);
   const retry=data(start,true);add('timeout-retransmit','超时重传：从小窗口重新试探','重新寄出唯一未确认段，序号仍为 '+seq(start)+'。门限取实际未确认量，而不是机械使用原 cwnd/2；随后按慢开始规则增长。','RTO 后 cwnd=1；门限至少为 2 SMSS','retry',[{kind:'send',id:retry}],{packets:[retry]});
  }
  const retry=Object.values(packets).reverse().find(pkt=>pkt.retry)!.id,a=ack(start+n);
  add('repair-flight','重传包裹正在穿过网络','包裹还在路上，接收端的缺口没有提前消失；发送端也没有提前得到新确认。','相同数据用原来的字节序号','retry',[],{packets:[retry],motion:'forward'});
  add('repair-receive','补齐缺口，接收端发出新的累计确认','缺失段现在到达。'+(n>1?'与此前缓存的后段连成完整顺序，':'')+'接收端回复 ACK='+seq(start+n)+'，确认本批全部 '+n+' SMSS；这封新确认还未到发送端。','收到重传与发送端退出恢复，是两个事件','road',[{kind:'receive',id:retry},{kind:'send',id:a}],{packets:[retry]});
  add('repair-ack-flight','新的累计确认正在返回','新的 ACK 已经前进，但发送端要实际收到才能更新窗口。ACK 本身不消耗本例数据方向的序号。','不提前退出快恢复','ack',[],{packets:[a],motion:'back'});
  add('repair-ack',c.preset==='reno'?'收到新确认：退出快恢复，回到门限':'收到重传确认：慢开始从 1 增到 2',c.preset==='reno'?'这份 ACK 确认了恢复开始时全部在途数据。把临时膨胀的 cwnd 收回到 ssthresh='+state.ssthresh+'，随后使用拥塞避免；不是直接恢复到丢包前的 8。':'这是一份确认新数据的 ACK，慢开始将 cwnd 从 1 增加到 2；达到门限后，本例转入拥塞避免。','本节只演示单段丢失与完整恢复确认','growth',[{kind:'receive',id:a}],{packets:[a]});
  const nextIds=sendBatch('send-after',Math.min(state.cwnd,state.rwnd),'恢复之后，再小心前进一步','应用现在有下一批新数据。使用恢复后的较小窗口继续，不因为刚补齐缺口就一口气恢复原速。');receiveNormal('after',nextIds,'恢复后的下一轮');
 }
 add('compare','再看区别：照顾收件人，也照顾路上的大家','rwnd 解决接收端是否来得及收；cwnd 控制网络中的未确认量，根据反馈调整。可再发=max(0,min(cwnd,rwnd)−FlightSize)，不是两者相加，也不是 Mbps 速率。','接收方有空，不代表网络不拥塞','limits');
 add('recap','四个动作连起来：试探、缓增、补缺口、收回临时额度','慢开始起步小、增长快；到门限后拥塞避免。第三个重复 ACK 引出快重传与快恢复；新确认到达后结束恢复。超时走更保守的重新起步路线。','这是经典 Reno 教学模型，真实算法与实现会有差异','done');
 return {config:c,steps,packets};
}
export type CongestionRun=ReturnType<typeof congestionRun>;
export function congestionFrame(run:CongestionRun,index:number,p:number){
 if(!Number.isInteger(index)||index<0||index>=run.steps.length||!Number.isFinite(p))throw new RangeError('分镜或进度无效');const q=Math.max(0,Math.min(1,p));let f=initial();
 for(let i=0;i<=index;i++){if(i===index&&q<1)break;const step=run.steps[i],old=f.cwnd;for(const a of step.actions)f=congestionApply(f,a,run.packets);if(f.cwnd!==old)f.history.push({cwnd:f.cwnd,ssthresh:f.ssthresh,label:step.key});}
 const current=run.steps[index];if(current.key==='wait-rto'&&q<1)f.remaining=5*(1-q);
 const flight=f.next-f.una,limit=Math.min(f.cwnd,f.rwnd),buffer=f.bytes.filter(n=>n>=f.rcv);
 return {...f,q,current,flight,limit,usable:Math.max(0,limit-flight),buffer,phase:f.fast?'快恢复':f.cwnd<f.ssthresh?'慢开始':'拥塞避免',complete:f.una===f.next&&f.rcv===f.next,seq:(n:number)=>1001+n*run.config.smss};
}
