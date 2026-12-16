export type FlowPreset='sliding'|'slow'|'lost-update';
export type FlowConfig={preset:FlowPreset;capacity:number;base:number};
export const FLOW_DEFAULT:FlowConfig={preset:'slow',capacity:6,base:1001};
export const FLOW_TEXT='ABCDEFGHIJKL';
export type FlowPacket={id:string;kind:'data'|'ack'|'probe';seq:number;ack:number;length:number;text:string;win?:number};
type Event='send'|'receive'|'read'|'drop'|'timeout';
export type FlowStep={key:string;title:string;body:string;cue:string;prop:'intro'|'window'|'parcel'|'letter'|'buffer'|'read'|'stop'|'clock'|'done';event?:Event;packet?:string;amount?:number;motion?:boolean;drop?:boolean};
export type FlowState={una:number;next:number;rcv:number;read:number;win:number;right:number;sent:string[];received:string[];lost:string[];probes:number;probeReceipts:number;timer:boolean;remaining:number;interval:number};
const initial=(c:FlowConfig):FlowState=>({una:0,next:0,rcv:0,read:0,win:c.capacity,right:c.capacity,sent:[],received:[],lost:[],probes:0,probeReceipts:0,timer:false,remaining:0,interval:5});
/** All positions are offsets in this one-way, in-order, 12-byte teaching stream. */
export function flowApply(state:FlowState,step:FlowStep,packet:FlowPacket|undefined,c:FlowConfig):FlowState{
 const f={...state,sent:[...state.sent],received:[...state.received],lost:[...state.lost]};
 if(step.event==='read'){const n=step.amount??0;if(!Number.isInteger(n)||n<=0||n>f.rcv-f.read)throw Error('应用只能取走已经收到的未读字节');f.read+=n;}
 if(step.event==='timeout'){if(!f.timer||f.win!==0||f.next>=FLOW_TEXT.length)throw Error('只有等待零窗口开放时才推进探测计时');f.timer=false;f.remaining=0;}
 if(packet&&step.event==='send'){
  if(f.sent.includes(packet.id))throw Error('每份报文必须有独立标识');
  if(packet.kind==='data'){const offset=packet.seq-c.base;if(offset!==f.next||packet.length<=0||offset+packet.length>f.right||offset+packet.length>FLOW_TEXT.length)throw Error('新数据不能越过发送窗口右边界');f.next+=packet.length;}
  if(packet.kind==='ack'&&(packet.ack!==c.base+f.rcv||packet.win!==c.capacity-(f.rcv-f.read)))throw Error('窗口通知必须反映发送通知时的接收状态');
  if(packet.kind==='probe'){if(f.win!==0||f.timer||f.remaining!==0||packet.length!==1||packet.seq!==c.base+f.una-1)throw Error('本例仅在探测等待到期后重发一个已确认旧字节');f.probes++;f.interval*=2;f.remaining=f.interval;f.timer=true;}
  f.sent.push(packet.id);
 }
 if(packet&&step.event==='drop'){if(!f.sent.includes(packet.id)||f.received.includes(packet.id))throw Error('不能丢失未发出或已处理的报文');f.lost.push(packet.id);}
 if(packet&&step.event==='receive'){
  if(!f.sent.includes(packet.id)||f.lost.includes(packet.id)||f.received.includes(packet.id))throw Error('只能处理实际到达的一份报文');
  if(packet.kind==='data'){if(packet.seq!==c.base+f.rcv||f.rcv-f.read+packet.length>c.capacity)throw Error('本节只处理顺序到达且缓存容得下的数据');f.rcv+=packet.length;}
  else if(packet.kind==='probe'){if(packet.seq+packet.length>c.base+f.rcv)throw Error('本例探测携带已收过的旧字节');f.probeReceipts++;}
  else{
   const ack=packet.ack-c.base,win=packet.win!;if(ack<f.una||ack>f.next||win<0||win>c.capacity||ack+win<f.right)throw Error('本例只接收有序、有效且不收回右边界的窗口通知');
   const wasZero=f.win===0;f.una=ack;f.win=win;f.right=ack+win;
   if(win===0&&f.next<FLOW_TEXT.length){if(!wasZero){f.interval=5;f.remaining=5;f.timer=true;}}
   else{f.timer=false;f.remaining=0;f.interval=5;}
  }
  f.received.push(packet.id);
 }
 return f;
}
export function flowRun(config:FlowConfig){
 if(!['sliding','slow','lost-update'].includes(config.preset)||![4,6,8].includes(config.capacity)||!Number.isInteger(config.base)||config.base<0||config.base>1000000)throw new RangeError('缓存请选择 4、6 或 8 字节；首字节序号请输入 0—1000000 的整数');
 const c={...config},steps:FlowStep[]=[],packets:Record<string,FlowPacket>={};let state=initial(c),serial=0,reply=0;
 const add=(key:string,title:string,body:string,cue:string,prop:FlowStep['prop'],extra:Partial<FlowStep>={})=>{const step={key,title,body,cue,prop,...extra};steps.push(step);state=flowApply(state,step,step.packet?packets[step.packet]:undefined,c);};
 const make=(kind:FlowPacket['kind'],offset=0,length=0)=>{const id=kind+'-'+(++serial);packets[id]={id,kind,seq:kind==='ack'?8001:c.base+offset,ack:kind==='ack'?c.base+state.rcv:8001,length,text:kind==='ack'?'':FLOW_TEXT.slice(offset,offset+length),...(kind==='ack'?{win:c.capacity-(state.rcv-state.read)}:{})};return id;};
 const ack=(key:string,drop=false)=>{
  const id=make('ack'),pkt=packets[id];reply++;
  add('send-'+key,'写回信：ACK '+pkt.ack+'，窗口 '+pkt.win+' B','回信有两条独立消息：ACK 说明连续收到哪里；rwnd 说明从 ACK 开始还愿意接收多少字节。窗口信息取自此刻缓存，不是发送端能直接读到的共享变量。','确认位置与接收额度一起看','letter',{packet:id,event:'send'});
  add('fly-'+key,drop?'回信 '+reply+'：开放通知在路上丢了':'回信 '+reply+'：确认与窗口额度正在返回',drop?'只丢这份窗口更新。接收端已经有空间，发送端却仍只知道旧的零窗口；不能自动恢复发送。':'在回信到达前，发送端继续使用上一份已经收到的窗口通知。','本地状态变化，不会瞬间传到对端','letter',{packet:id,motion:true,drop,event:drop?'drop':undefined});
  if(!drop)add('receive-'+key,'读回信 '+reply+'：更新窗口边界','ACK='+pkt.ack+'，rwnd='+pkt.win+'。窗口右边界为 '+(pkt.ack+pkt.win!)+'（不包含该位置）。还可发送多少新字节，要再减去已经发出、尚未确认的部分。','动画完成时更新账本；绿色边框显示可用序号范围','window',{packet:id,event:'receive'});
 };
 const read=(key:string,n:number)=>add(key,'应用取走 '+FLOW_TEXT.slice(state.read,state.read+n)+'，腾出 '+n+' 个位置','TCP 已收到的数据先留在接收缓存。应用现在从中取走 '+FLOW_TEXT.slice(state.read,state.read+n)+'，空位增加，但接收端下一期待序号不变，发送端也暂时不知道。','应用读取不产生新的 TCP 确认号','read',{event:'read',amount:n});
 const probe=(key:string)=>{
  add('wait-'+key,'先等待，再进行零窗口探测','这里推进 '+state.remaining+' 个教学刻度。真实实现按计时策略探测，连续探测通常延长间隔；不是每一瞬间都发包，也不是上一节为丢失数据进行的普通超时重传。','零窗口仍可探测，不等于断开连接','clock',{event:'timeout'});
  const id=make('probe',state.una-1,1),pkt=packets[id];
  add('send-'+key,'轻敲一下门：重发一个旧字节 '+pkt.text,'本例选用已确认的旧字节，Seq='+pkt.seq+'、Len=1，触发对端报告当前 ACK 和窗口。它不是额外的新应用字节，也不推进下一发送位置。','探测是受控例外，不是继续大批发送','parcel',{packet:id,event:'send'});
  add('fly-'+key,'小探测包沿网络到达','这份探测带着旧序号，接收端会识别它；当前应用数据不能因为探测而重复交付。','不是凭空出现的一封“窗口询问信”','parcel',{packet:id,motion:true});
  add('receive-'+key,'接收端识别旧字节，准备报告当前窗口','这一个字节以前已收过；丢弃重复内容，接收位置、未读缓存和应用读取记录都不增加。接下来回 ACK，并附上此刻的接收窗口。','不把探测旧字节当作新数据','buffer',{packet:id,event:'receive'});
  ack(key+'-reply');
 };
 add('meet','快递能连续发，但收件架有多大？','连接已经建立。小安要寄 ASCII 字节 ABCDEFGHIJKL；小白的 TCP 收件架只有 '+c.capacity+' 个位置，应用是从架上取货的处理者。','TCP 收到，与应用取走，是两件事','intro');
 add('initial-window','先拿到额度：从 '+c.base+' 开始，可收 '+c.capacity+' B','初始窗口通知已送达。发送端知道 [ '+c.base+'，'+(c.base+c.capacity)+' ) 可以使用；右端那个序号不包括在内。单位是字节，不是包的个数。','本例已知初始窗口，拥塞窗口不构成限制','window');
 add('four-colors','四种颜色，把发送字节分清楚','绿色是已确认；黄色是已发未确认；浅蓝是窗口内还没发、现在可以发；灰色是窗口外，暂时不能发。每个包裹装 2 字节，窗口却按字节计算。','窗口不是一块会随每次发送自动右移的牌子','window');
 add('two-jobs','接收 TCP 管收件，应用负责取走','接收 TCP 可以先确认连续收到的数据，应用稍后才读取。确认信不是“应用已经处理完”的证明；应用不取走，缓存就会逐渐装满。','本节把上一课中简化的应用读取单独展开','buffer');
 let batch=0;
 while(state.next<FLOW_TEXT.length){
  batch++;const available=state.right-state.next,amount=Math.min(available,FLOW_TEXT.length-state.next);if(amount<=0)throw Error('教学流程没有恢复可用窗口');const ids:string[]=[];
  add('batch-'+batch,'第 '+batch+' 批：窗口里还有 '+available+' B 额度','按当前已经收到的窗口通知，继续发送窗口内的新字节。已发未确认也占用额度，不能把 rwnd 全部再用一遍。','可再发 = 窗口右边界 − 下一新字节位置','window');
  for(let n=0;n<amount;n+=2){const id=make('data',state.next,Math.min(2,amount-n)),pkt=packets[id];ids.push(id);
   add('send-'+id,'寄出 '+pkt.text+'，占用 '+pkt.length+' B 额度','Seq='+pkt.seq+'，Len='+pkt.length+'。发出后，这些字节由“可发送”变成“已发未确认”，下一新字节位置前进；窗口边界不因为寄件而移动。','前一份 ACK 没回来，也可以在窗口内继续寄','parcel',{packet:id,event:'send'});
   add('fly-'+id,pkt.text+' 在路上，后一个也可以出发','包裹经过路由器，但还未由接收 TCP 处理。路由器不替终端确认，也不决定终端的接收窗口。','多个未确认段可以同时在途','parcel',{packet:id,motion:true});
  }
  add('inflight-'+batch,'第 '+batch+' 批已寄出 '+amount+' B，暂未得到新确认','黄色部分占住本批额度。接收端尚未处理这些报文，应用也没有取走它们；发送端不能仅因为包裹“看起来到门口”就越过窗口。','已发未确认不只是正在路上，也可能是 ACK 未返回','window');
  for(const id of ids){const pkt=packets[id];add('receive-'+id,'TCP 收到 '+pkt.text+'，先放上收件架','这 '+pkt.length+' B 按序到达，下一期待序号推进，未读缓存增加。此时应用尚未取走这批新字节，空位减少；接下来会发送确认和窗口通知。','收到数据会占缓存；发送 ACK 本身不释放缓存','buffer',{packet:id,event:'receive'});
   if(c.preset==='sliding')read('read-'+id,pkt.length);
   ack(id+'-ack');
  }
  if(state.next<FLOW_TEXT.length){
   if(c.preset==='sliding')add('slide-'+batch,'窗口向右移动，新字节获得发送资格','应用及时取走数据，回信中的接收额度保持 '+c.capacity+' B；ACK 前进后，左右边界都前进。灰色的新字节进入浅蓝区域，可以继续寄。','ACK 前进且额度保持，窗口整体向前滑','window');
   else{
    add('zero-'+batch,'全部收到并确认了，却暂时不能再发','接收端未读缓存已经装满。ACK 已推进到 '+(c.base+state.una)+'，但 rwnd=0，窗口的左右边界重合。发送副本可以释放；剩余的新字节仍要等。','已确认，不等于接收方已经腾出空间','stop');
    if(c.preset==='lost-update'&&batch===1)probe('closed-probe');
    read('drain-'+batch,state.rcv-state.read);
    if(c.preset==='lost-update'&&batch===1){ack('open-'+batch,true);add('stale-zero','一边有空位，一边还认为窗口是零','小白已经腾出位置，但小安没有收到更新，仍不批量发送新字节。两端记录不同是消息丢失的结果，不是接收端再次变满。','发送端不能透视接收缓存','stop');probe('open-probe');}
    else ack('open-'+batch);
    add('reopen-'+batch,'收到新额度，恢复发送','窗口更新沿用相同 ACK，因为没有新的数据到达；rwnd 增大使右边界向右扩展，下一批字节重新获得发送资格。','ACK 不变，也能通过窗口更新恢复发送','window');
   }
  }
 }
 if(state.rcv>state.read){read('final-read',state.rcv-state.read);ack('final-open');}
 add('all-done','十二个字节全部取走，收件架重新空了','本轮 A—L 已收到、确认并由应用取走。后面若还有字节，可以使用新通告的窗口；应用读取记录不等同于业务已成功提交。','完整传输由确认与接收能力共同约束','done');
 add('recap','记住三个位置，再看窗口怎样动','左边界：最早未确认；中间指针：下一新字节；右边界：已收到的 ACK + 接收窗口。应用读取先改变接收缓存，窗口通知到达后才改变发送额度。','流量控制照顾接收方；拥塞控制留到下一课','done');
 return {config:c,steps,packets,end:c.base+FLOW_TEXT.length};
}
export type FlowRun=ReturnType<typeof flowRun>;
export function flowFrame(run:FlowRun,index:number,p:number){
 if(!Number.isInteger(index)||index<0||index>=run.steps.length||!Number.isFinite(p))throw new RangeError('分镜或进度无效');const q=Math.max(0,Math.min(1,p));let f=initial(run.config);
 for(let i=0;i<=index;i++){if(i===index&&q<1)break;const s=run.steps[i];f=flowApply(f,s,s.packet?run.packets[s.packet]:undefined,run.config);}
 const current=run.steps[index];if(current.event==='timeout'&&q<1)f.remaining*=1-q;
 return {...f,q,current,packet:current.packet?run.packets[current.packet]:undefined,free:run.config.capacity-(f.rcv-f.read),used:f.rcv-f.read,usable:Math.max(0,f.right-f.next),outstanding:f.next-f.una,buffer:FLOW_TEXT.slice(f.read,f.rcv),app:FLOW_TEXT.slice(0,f.read),complete:f.read===FLOW_TEXT.length&&f.una===FLOW_TEXT.length};
}
