export type ClosePreset='normal'|'half-data'|'last-ack-loss'|'combined';
export type CloseConfig={preset:ClosePreset;active:'client'|'server';msl:number};
export const CLOSE_DEFAULT:CloseConfig={preset:'normal',active:'client',msl:10};
export type CloseState='ESTABLISHED'|'FIN-WAIT-1'|'FIN-WAIT-2'|'CLOSE-WAIT'|'LAST-ACK'|'TIME-WAIT'|'CLOSED';
export type ClosePacketId='fin-a'|'ack-a'|'data-b'|'data-ack'|'fin-b'|'last-ack';
export type ClosePacket={id:ClosePacketId;from:'a'|'b';name:string;seq:number;ack:number;fin:boolean;length:number;words:string[]};
type CloseEvent='send'|'receive'|'drop'|'age'|'expire';
export type CloseStep={key:string;title:string;body:string;cue:string;prop:'intro'|'lanes'|'letter'|'work'|'clock'|'old'|'four'|'bye';packet?:ClosePacketId;event?:CloseEvent;motion?:boolean;retry?:boolean;drop?:boolean};
export function closeRun(config:CloseConfig){
 if(!['normal','half-data','last-ack-loss','combined'].includes(config.preset)||!['client','server'].includes(config.active)||!Number.isInteger(config.msl)||config.msl<1||config.msl>60)throw new RangeError('请选择有效场景；MSL 教学刻度须为 1—60 的整数');
 const a=config.active==='client'?1001:8001,b=config.active==='client'?8001:1001,n=config.preset==='half-data'?4:0;
 const packets:Record<ClosePacketId,ClosePacket>={
  'fin-a':{id:'fin-a',from:'a',name:'FIN + ACK',seq:a,ack:b,fin:true,length:0,words:['我这一方向说完了','以后不再发送新数据']},
  'ack-a':{id:'ack-a',from:'b',name:'ACK',seq:b,ack:a+1,fin:false,length:0,words:['你的结束通知收到了','我自己的话，还没说完']},
  'data-b':{id:'data-b',from:'b',name:'ACK + 数据',seq:b,ack:a+1,fin:false,length:4,words:['这四个字节还要给你','DATA · 每个字母 1 字节']},
  'data-ack':{id:'data-ack',from:'a',name:'ACK',seq:a+1,ack:b+4,fin:false,length:0,words:['四个字节都收到了','不发新数据，仍可以确认']},
  'fin-b':{id:'fin-b',from:'b',name:'FIN + ACK',seq:b+n,ack:a+1,fin:true,length:0,words:config.preset==='combined'?['你的 FIN 我确认了','我也说完了，合在一封信里']:['我的数据也发完了','我这一方向也结束了']},
  'last-ack':{id:'last-ack',from:'a',name:'ACK',seq:a+1,ack:b+n+1,fin:false,length:0,words:['你的结束通知也收到了','我会再留一会儿，防止漏信']}
 };
 const s=(key:string,title:string,body:string,cue:string,prop:CloseStep['prop'],extra:Partial<CloseStep>={}):CloseStep=>({key,title,body,cue,prop,...extra});
 const steps:CloseStep[]=[
  s('meet','上一幕之后：连接已经建立','双方处于 ESTABLISHED。本例之前的数据均已确认；A 是主动关闭方，B 是被动关闭方，不把“主动”固定等同于客户端。','这次要结束的是一条 TCP 连接','intro'),
  s('two-directions','先看两条独立的说话方向','A 可以向 B 发数据，B 也可以向 A 发数据。把 TCP 全双工连接想成两支独立的话筒；关掉自己的话筒，不会替对方关掉。','一个连接，两个发送方向','lanes'),
  s('finish-a','A 的应用：我没有新数据要发了','A 的应用选择结束发送。为了演示半关闭，我们让 A 仍能接收 B 的数据；实际应用的关闭 API 与行为要分别考虑。','这是应用的决定，不是收到某个包就一起断开','work'),
  s('prepare-fin-a','第一封告别信：我的发送到此为止','A 准备 FIN=1、ACK=1、Seq='+a+'、Ack='+b+'。FIN 表示本方向的字节流结束；这里没有应用数据。','FIN 不是拔网线，也不是关闭整台设备','letter',{packet:'fin-a'}),
  s('send-fin-a','发出 FIN，A 进入 FIN-WAIT-1','A 发出 FIN 后停止发送新的应用数据，等待对这个 FIN 的确认。FIN 消耗一个序号，A 的下一发送序号变为 '+(a+1)+'。','A 在等待；B 还没收到，仍是 ESTABLISHED','letter',{event:'send',packet:'fin-a'}),
  s('fly-fin-a','第一封告别信正在路上','沿已有网络把 FIN 交给 B。路由器只负责转发，不替端点决定连接是否关闭。','在途不等于已经处理','letter',{packet:'fin-a',motion:true}),
  s('receive-fin-a','B 读到 FIN，进入 CLOSE-WAIT','B 处理 FIN 后知道：A 这一方向没有后续新数据了。B 通知应用对端发送结束，但 B 自己仍可以继续发送。','CLOSE-WAIT：等本地应用结束发送','letter',{packet:'fin-a',event:'receive'}),
  s('meaning-fin','只收起 A 的话筒，B 的还开着','A→B 的新应用数据已经结束；B→A 的方向还开放。TCP 仍会交换需要的 ACK，不能把“不再发新数据”理解为“再也不能发任何报文”。','半关闭不是整条连接已经消失','lanes')
 ];
 if(config.preset!=='combined')steps.push(
  s('prepare-ack-a','第二封信：先确认，不替应用说再见','B 准备确认号 '+(a+1)+'，表示已经收到 A 的 FIN。这个 ACK 只确认 A 的方向，不表示 B 已经没有数据了。','收到结束通知，与自己结束发送，是两件事','letter',{packet:'ack-a'}),
  s('send-ack-a','B 发出 ACK，仍是 CLOSE-WAIT','纯 ACK 不占用序号。B 的应用还可以工作，TCP 不会因为回了 ACK 就自动替应用发 FIN。','B 等的是本地应用，不是一个固定倒计时','letter',{packet:'ack-a',event:'send'}),
  s('fly-ack-a','确认返回，A 还在等它到达','A 仍保持 FIN-WAIT-1，直到真正处理确认自己 FIN 的 ACK。','两端各根据本地事件更新状态','letter',{packet:'ack-a',motion:true}),
  s('receive-ack-a','A 收到确认，进入 FIN-WAIT-2','A 知道自己的 FIN 已到达 B，接下来等 B 的 FIN。A 仍能接收 B 发来的数据。','FIN-WAIT-2 不是 TIME_WAIT','letter',{packet:'ack-a',event:'receive'}),
  s('half-closed','停一停：这就是半关闭','A 已经结束发送，B 还没有结束发送。两支话筒的状态不同，正是第二份 ACK 和第三份 FIN 通常分开的原因。','想一想：现在 B 还能发送数据吗？','lanes'),
  s('b-working','B 的应用可能还没有忙完','B 可能还要完成响应、发送剩余内容，然后应用才决定关闭自己的发送方向。CLOSE-WAIT 不会像 TIME_WAIT 那样固定等 2MSL 后自动结束。','可以切换“半关闭后继续发数据”亲眼验证','work')
 );
 if(n)steps.push(
  s('send-data-b','B 把剩下的 DATA 四字节发出','B 在 CLOSE-WAIT 仍可发送 DATA；Seq='+b+'。A 虽已发 FIN，仍在 FIN-WAIT-2 接收。','FIN 只结束发出它的那个方向','work',{event:'send',packet:'data-b'}),
  s('fly-data-b','剩余数据沿开放方向送往 A','四个字节正在路上。A 的应用尚未收到，不能提前显示交付完成。','这不是额外一次挥手，是正常应用数据','work',{packet:'data-b',motion:true}),
  s('receive-data-b','A 收下四个字节，接收方向仍有效','A 连续收到 DATA，交给应用，下一期待 B 的序号为 '+(b+4)+'。A 不会因此重新开放自己的发送方向。','已经发 FIN，仍能接收剩余数据','work',{packet:'data-b',event:'receive'}),
  s('send-data-ack','A 仍然可以发送数据确认','A 回 ACK='+ (b+4)+'，Seq='+(a+1)+'。纯 ACK 不占新序号；发送确认不是重新发送应用数据。','话筒图标表示新应用数据，不限制必要的 ACK','letter',{packet:'data-ack',event:'send'}),
  s('fly-data-ack','数据确认返回 B','先把这四字节的确认送回去，再让 B 结束发送。这里只展开一组连续、无差错的数据。','不把接收成功等同于发送方已获确认','letter',{packet:'data-ack',motion:true}),
  s('receive-data-ack','B 收到数据确认，准备结束','B 已知这四字节得到确认。接下来 FIN 从 '+(b+4)+' 开始，不是继续用之前 ACK 的序号 '+b+'。','数据按字节推进；FIN 另占一个位置','letter',{packet:'data-ack',event:'receive'})
 );
 steps.push(
  s('finish-b','现在 B 的应用也决定结束发送',config.preset==='combined'?'这个对照里，B 收到 A 的 FIN 后，也立刻准备好了结束发送。因此可以把确认 A 的 ACK 与自己的 FIN 合成一份报文。':'B 的应用完成剩余工作，决定结束自己的发送。此刻才需要发出 B 的 FIN；这与之前收到 A 的 FIN 是不同事件。','由本地应用决定何时结束自己的发送','work'),
  s('prepare-fin-b',config.preset==='combined'?'合并回信：ACK 和 FIN 同时带上':'第三封信：我这一边也说完了','B 准备 FIN=1、ACK=1、Seq='+(b+n)+'、Ack='+(a+1)+'。发送新的 FIN 要占一个序号；重传则重复原序号。',config.preset==='combined'?'三个报文也能完成这个正常关闭时序':'确认 A 与结束 B，是两个不同任务','letter',{packet:'fin-b'}),
  s('send-fin-b','B 发出 FIN，进入 LAST-ACK','B 不再发送新的应用数据，等待 A 对自己 FIN 的最后确认。B 发出 FIN 不等于 A 已收到。','LAST-ACK：等的是自己 FIN 的确认','letter',{packet:'fin-b',event:'send'}),
  s('fly-fin-b','B 的告别信抵达前，A 仍在等待','另一方向也发出了结束通知。A 的 TCP 要检查报文，才能知道 B 也结束了发送。','别在信件出发时替 A 改状态','letter',{packet:'fin-b',motion:true}),
  s('receive-fin-b','A 读到 FIN，进入 TIME_WAIT','A 处理 B 的 FIN，下一期待序号为 '+(b+n+1)+'，开始 2MSL 等待，并准备确认。'+(config.preset==='combined'?'这份报文也确认了 A 的 FIN，因此 A 在本例从 FIN-WAIT-1 直接进入 TIME_WAIT。':'此时 A 从 FIN-WAIT-2 进入 TIME_WAIT。'),'TIME_WAIT 从本地处理有效 FIN 开始，不等 B 先关闭','letter',{packet:'fin-b',event:'receive'}),
  s('prepare-last-ack','最后一封信：你的结束通知也收到了','A 准备 ACK='+(b+n+1)+'，Seq='+(a+1)+'。本例是纯 ACK，不占序号，不需要让 B 再为它回复一个 ACK。','确认对方的 FIN，而不是给每个 ACK 无限回 ACK','letter',{packet:'last-ack'}),
  s('send-last-ack','A 发出最后 ACK，但仍留在 TIME_WAIT','A 不能凭“已经寄出”就确信 B 收到了最后确认。它保留必要的连接状态，以便处理可能重传的 FIN。','TIME_WAIT 不表示还在传正常应用数据','letter',{packet:'last-ack',event:'send'}),
  s('fly-last-ack','最后的确认正在途中','A 已经 TIME_WAIT，B 仍为 LAST-ACK。B 要等真正收到有效确认，才能释放这条连接的状态。','双方不会在同一瞬间关闭','letter',{packet:'last-ack',motion:true}),
  s('receive-last-ack','B 收到最后 ACK，先进入 CLOSED','B 的 FIN 得到确认，这条连接的状态可以释放。服务器监听服务或其他连接并不因此停止。','B 已关闭；A 仍然在等待','letter',{packet:'last-ack',event:'receive'})
 );
 if(config.preset==='last-ack-loss'){
  const fly=steps.findIndex(s=>s.key==='fly-last-ack'),got=fly+1;
  steps[fly]={...steps[fly],title:'最后 ACK 丢在半路',body:'首份最后 ACK 被人为丢弃。A 仍处于 TIME_WAIT，B 没有收到确认，继续 LAST-ACK。',cue:'只有这份 ACK 丢失，不能伪造 B 已收到',event:'drop',drop:true};
  steps[got]={...steps[got],title:'B 还没收到确认，不能关闭',body:'A 已发送不等于 B 已收到。B 的 FIN 尚未确认，有可能重传；A 的纯 ACK 不靠自己的重传定时器反复发送。',event:undefined};
  steps.push(
   s('loss-wait','A 已经等了一段时间，B 仍没有确认','演示时间先经过半个 MSL，随后选取一次 B 的 FIN 超时重传。这里只为了看清计时器的重启；实际 RTO 不等于半个 MSL。','重传计时器与 TIME_WAIT 计时器是两回事','clock',{event:'age'}),
   s('retry-fin-send','B 重传原来的 FIN','B 仍在 LAST-ACK；它重传相同 Seq='+packets['fin-b'].seq+' 的 FIN，不会因为重发就再占一个序号。','触发者是 FIN 未获确认的 B','letter',{packet:'fin-b',event:'send',retry:true}),
   s('retry-fin-fly','重复 FIN 又来到 A','A 保留着 TIME_WAIT 状态，能够识别这次结束通知属于刚才那条连接。','这不是一条新的连接','letter',{packet:'fin-b',motion:true,retry:true}),
   s('retry-fin-receive','A 再次读到 FIN：重启 2MSL 等待','A 保持 TIME_WAIT，对重复 FIN 再准备一份 ACK，并把本节的等待计时重新设为完整 2MSL。不会重复给应用交付一次“新结束”。','观察等待条从剩余部分回到完整一条','letter',{packet:'fin-b',event:'receive',retry:true}),
   s('repeat-ack-send','A 再确认一次，帮助 B 正常收尾','这一份 ACK 是响应重复 FIN 而产生的，不是纯 ACK 自己超时重发。序号与确认号与首份最后 ACK 相同。','留在 TIME_WAIT 的第一个用途：可靠收尾','letter',{packet:'last-ack',event:'send',retry:true}),
   s('repeat-ack-fly','这次最后确认能够送达','本对照只丢第一份最后 ACK。再次发送的确认继续经过网络，B 仍等待它实际到达。','在途时 B 仍是 LAST-ACK','letter',{packet:'last-ack',motion:true,retry:true}),
   s('repeat-ack-receive','B 终于收到确认，进入 CLOSED','B 的结束通知终于获得有效确认；B 可以释放这条连接。A 继续等待重新开始的 2MSL。','重传恢复完成，不等于 A 的等待也结束','letter',{packet:'last-ack',event:'receive',retry:true})
  );
 }
 steps.push(
  s('why-four','为什么通常画成四次挥手？','两个方向各自要表达“我发完了”，并让对方确认。B 收到 A 的 FIN 时，自己的应用可能还没结束，所以 ACK 和 B 的 FIN 通常分开。','两次结束通知 + 各自的确认','four'),
  s('not-always-four','为什么又说不一定恰好四个报文？','如果 B 已经准备结束，ACK 与 FIN 可以合并；有数据或重传时，总报文数还可能更多。切换“ACK 与 FIN 合并”观察三个报文的可行时序。','四次是常见展开图，不是固定报文总数','four'),
  s('timewait-purpose','TIME_WAIT：我不说话了，但先别走','用途一：若最后 ACK 丢失，对方重传 FIN 时还能再确认。用途二：让旧连接在网络中的报文副本有时间消失，减少干扰相同端点的新连接。','不是等应用处理，也不是又一次握手','clock'),
  s('old-copies','旧信件需要时间退出网络','淡色信封只是“旧连接副本”的机制示意，不加入本轮报文记录。保留 TIME_WAIT 有助于隔离旧连接与后来复用相同四元组的连接。','不是让路由器主动清空队列，也不是 IP 的 TTL 倒计时','old'),
  s('two-msl','看清 2MSL，不把它当成两次 RTT','MSL 是报文最大生存期。经典正常关闭等待 2MSL；用“旧报文及其可能引出的响应”帮助理解双倍等待。实际系统的具体等待值与安全复用策略依实现而异。','下面用教学刻度，不规定真实系统等待秒数','clock'),
  s('wait-expire','把时间快进到 2MSL 等待结束','此幕推进剩余教学刻度；前面的讲解幕冻结计时，便于讲课。若期间收到重传 FIN，按前面场景重新确认并重启等待。','直到等待真正到期，A 才进入 CLOSED','clock',{event:'expire'}),
  s('closed','等待到期，A 也释放这条连接','现在本例两端都是 CLOSED。关闭的是这条 TCP 连接，不是关闭网卡、电脑或服务器监听服务。','谁主动关闭，要看本次通信，不能只背“客户端等待”','bye'),
  s('recap','回顾：两边各自收尾，主动方再留一会儿','顺序关闭中，A 主动发 FIN，B 确认后再决定何时发 FIN；A 确认 B 的 FIN 并等待 2MSL。可以交换主动方，再观察服务器进入 TIME_WAIT。','先解释每封信的用途，再记状态名','bye')
 );
 return {config:{...config},a,b,packets,steps};
}
export type CloseRun=ReturnType<typeof closeRun>;
export function closeFrame(run:CloseRun,index:number,p:number){
 if(!Number.isInteger(index)||index<0||index>=run.steps.length||!Number.isFinite(p))throw new RangeError('分镜或进度无效');
 const q=Math.max(0,Math.min(1,p));let a:CloseState='ESTABLISHED',b:CloseState='ESTABLISHED',aNext=run.a,bNext=run.b,aExpected=run.b,bExpected=run.a,aFinSent=false,bFinSent=false,aFinAcked=false,bFinAcked=false,aEof=false,bEof=false,appBytes=0,remaining=0,timerStarts=0;
 type Log={step:number;packet:ClosePacketId;retry:boolean};const sent:Log[]=[],received:Log[]=[],lost:Log[]=[];
 const apply=(s:CloseStep,i:number)=>{
  const pkt=s.packet?run.packets[s.packet]:null,log={step:i,packet:s.packet!,retry:!!s.retry};
  if(s.event==='age')remaining=Math.max(0,remaining-run.config.msl/2);
  if(s.event==='expire'){if(a!=='TIME-WAIT')throw Error('必须先进入 TIME_WAIT');remaining=0;a='CLOSED';}
  if(!pkt)return;
  if(s.event==='drop')lost.push(log);
  if(s.event==='send'){
   sent.push(log);
   if(pkt.id==='fin-a'){a='FIN-WAIT-1';aFinSent=true;aNext=pkt.seq+1;}
   if(pkt.id==='fin-b'){b='LAST-ACK';bFinSent=true;bNext=pkt.seq+1;}
   if(pkt.id==='data-b'){if(bFinSent||b!=='CLOSE-WAIT')throw Error('本例只在半关闭时发送剩余数据');bNext=pkt.seq+pkt.length;}
  }
  if(s.event==='receive'){
   received.push(log);
   if(pkt.id==='fin-a'){b='CLOSE-WAIT';bExpected=pkt.seq+1;bEof=true;}
   if(pkt.id==='ack-a'){a='FIN-WAIT-2';aFinAcked=true;}
   if(pkt.id==='data-b'){if(aEof||a!=='FIN-WAIT-2'||pkt.seq!==aExpected)throw Error('不能在接收结束后交付数据');aExpected=pkt.seq+pkt.length;appBytes+=pkt.length;}
   if(pkt.id==='fin-b'){if(pkt.ack!==aNext)throw Error('必须有效确认主动方 FIN');aFinAcked=true;a='TIME-WAIT';aEof=true;aExpected=pkt.seq+1;remaining=2*run.config.msl;timerStarts++;}
   if(pkt.id==='last-ack'){if(pkt.ack!==bNext)throw Error('必须有效确认被动方 FIN');b='CLOSED';bFinAcked=true;}
  }
 };
 for(let i=0;i<=index;i++)if(i<index||q===1)apply(run.steps[i],i);
 const current=run.steps[index];
 if(q<1&&current.event==='age')remaining=Math.max(0,remaining-run.config.msl/2*q);
 if(q<1&&current.event==='expire')remaining=Math.max(0,remaining*(1-q));
 const packet=current.packet?run.packets[current.packet]:null;
 // Events are applied in the local replay function above.
 const stateA=a as CloseState,stateB=b as CloseState;
 return {q,current,packet,a:stateA,b:stateB,aNext,bNext,aExpected,bExpected,aFinSent,bFinSent,aFinAcked,bFinAcked,aEof,bEof,appBytes,remaining,timerStarts,sent,received,lost,bothClosed:stateA==='CLOSED'&&stateB==='CLOSED'};
}
