import {memo} from 'react';
import {ArtSprite} from './StoryArt';
import {Label,mix} from './StoryVisuals';
import {handshakeFrame,tcpAdd} from './handshakeModel';
import type {HandshakeRun,HandshakePacket,TcpState} from './handshakeModel';

const ink='#294b52',green='#398678',gold='#b78233',purple='#8671a7';
const colors={syn:green,synack:gold,ack:purple,data:'#538aa3'};
const clamp=(v:number)=>Math.max(0,Math.min(1,v));
const ease=(v:number)=>{const t=clamp(v);return t*t*(3-2*t);};
const stateNames:Record<TcpState,string>={CLOSED:'还没开始',LISTEN:'窗口已开，等你来', 'SYN-SENT':'请求已发，等回信','SYN-RECEIVED':'请求已到，等确认',ESTABLISHED:'我这边已建立'};

function Speech({x,lines,active}:{x:number;lines:string[];active:boolean}){
 return <g opacity={active?1:.8}><path d={`M${x+28} 185l14 19 7-19`} fill={active?'#fffdf7':'#edf0e7'} stroke={active?'#b8cdbc':'#d5dfd0'}/><rect x={x} y="106" width="280" height="80" rx="18" fill={active?'#fffdf7':'#edf0e7'} stroke={active?'#b8cdbc':'#d5dfd0'} strokeWidth="2"/>{lines.map((line,i)=><Label key={i} x={x+140} y={136+i*27} size={17} color={ink}>{line}</Label>)}</g>;
}
function Check({x,y,p=1,color=green}:{x:number;y:number;p?:number;color?:string}){
 return <g transform={`translate(${x} ${y}) scale(${mix(.75,1,ease(p))})`}><circle r="18" fill={color}/><path d="M-8 0l6 6L9-7" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></g>;
}
function Letter({packet,q,opening=false,sealing=false}:{packet:HandshakePacket;q:number;opening?:boolean;sealing?:boolean}){
 const lift=opening?ease(q)*62:sealing?(1-ease(q))*62:38;
 const lines=packet.id==='syn'?['我想和你建立连接','我的起始号是 '+packet.seq]:packet.id==='synack'?['你的起点已收到','下一位我期待 '+packet.ack,'我的起始号是 '+packet.seq]:['你的起点收到了','下一位我期待 '+packet.ack];
 return <g data-handshake-prop="letter" data-letter-lift={lift.toFixed(1)}>
  <ArtSprite art="envelope" x={493} y={180} w={214} h={188}/>
  <g transform={`translate(0 ${-lift})`}><rect x="453" y="220" width="294" height="118" rx="9" fill="#fffdf8" stroke="#d9c8a6" strokeWidth="2"/><path d="M469 239H731" stroke={colors[packet.id]} strokeWidth="4"/>{lines.map((line,i)=><Label key={line} x={600} y={262+i*25} size={17} color={i?colors[packet.id]:ink}>{line}</Label>)}</g>
  <path d="M493 274L600 316L707 274V357Q600 369 493 357Z" fill="#e9dbc1" stroke="#c5b492" strokeWidth="1.5"/>
  <path d="M495 355L562 303M705 355L638 303" stroke="#c5b492" strokeWidth="1.5"/>
  <rect x="550" y="322" width="100" height="27" rx="13" fill={colors[packet.id]}/><Label x={600} y={341} size={16} color="white">{packet.name}</Label>
  {sealing&&q>.6&&<g opacity={clamp((q-.6)/.25)} transform={`translate(673 ${mix(285,322,ease((q-.6)/.3))}) rotate(12)`}><circle r="21" fill="#fffdf5" stroke={colors[packet.id]} strokeWidth="3"/><Label x={0} y={5} size={13} color={colors[packet.id]}>封好</Label></g>}
 </g>;
}

// Every visual is driven by the same lesson progress as the protocol model.
// No independent animation timer: pause, replay and seeking also freeze the props.
export const HandshakeDiagram=memo(function HandshakeDiagram({run,index,p}:{run:HandshakeRun;index:number;p:number}){
 const f=handshakeFrame(run,index,p),s=f.current,q=f.q,k=s.key,packet=s.packet?run.packets[s.packet]:f.packet;
 const receive=s.event==='receive',send=s.event==='send',motion=!!s.motion,waiting=k==='retry-wait';
 const writing=k==='choose-x'||k==='choose-y',numbers=k==='numbers',data=packet?.id==='data';
 const responseSide=receive?(packet?.from==='client'?'server':'client'):k==='choose-y'||k==='listen'||k==='know-x'?'server':packet?.from??'client';
 const actorMotion=Math.sin(q*Math.PI)* (receive?7:send?4:0);
 const clientLines=receive&&packet?.from==='server'?q===1?['回信看懂了！','我来确认你的起点。']:['回信到了，先拆开。','核对号码，再改变状态。']:f.clientConfirmed?['我这边已经准备好了。',f.serverConfirmed?'可以开始发数据啦！':'对方还需要收到我的确认。']:f.client==='SYN-SENT'?['请求已经寄出。','等回信，不能凭空成功。']:['我想和服务器聊一聊。','先把我的起始号码告诉它。'];
 const serverLines=receive&&packet?.from==='client'?q===1?packet.id==='syn'?['收到你的起始号码！','我还要把我的告诉你。']:packet.id==='data'?['ABCD 到啦！','现在才交给应用程序。']:['你的确认收到了！','我这边也建立好了。']:['收到一封信，先打开。','看清内容，再更新记录。']:f.serverConfirmed?['我的起点也被确认了。','我这边已经准备好。']:f.serverExpected!==null?['我已经知道你的起点。','还在等你确认我的起点。']:['接待窗口在这里。','我等着你的连接请求。'];
 const activeClient=responseSide==='client',activeServer=!activeClient;
 const part=data?'数据出场':packet?.id==='ack'?'第三封信':packet?.id==='synack'?'第二封信':packet?'第一封信':'开场准备';
 const action=waiting?'没有等到确认，怎么办？':s.drop?'这封信丢在了半路':motion?'跟着信封，看它走向哪一端':receive?q===1?'读懂并记录，现在才改变状态':'拆信 → 核对 → 记下来':send?'封好信，发出后等待对方':writing?'拿出本子，写下自己的起点':numbers?'两本账，各算各的号码':k==='why-three'?'第二封信，还缺谁的确认？':f.both?'两边各自确认，才能都亮绿灯':k==='listen'?'先打开服务器的接待窗口':packet?'把协议字段翻译成一句话':'一次连接，从认识两端开始';
 const flyProgress=s.drop?ease(q/.58):ease(q),from=packet?.from==='server'?910:290,to=s.drop?735:packet?.from==='server'?290:910;
 const flyX=mix(from,to,flyProgress),flyY=350+Math.sin(flyProgress*Math.PI)*48,loss=s.drop&&q>=.58;
 const receivingDone=receive&&q===1;
 const phase=motion?'上方是内容特写 · 沿道路递送的只有一份':receive?'拆信核对':send?'封信寄出':writing?'写进自己的本子，还没寄给对方':waiting?'等候重传':'观察与准备';
 return <g className="handshake-theater" data-handshake-theater={k} data-theater-progress={q.toFixed(3)}>
  <rect x="10" y="10" width="1180" height="770" rx="24" fill="#f1f4e9"/>
  <rect x="28" y="25" width="1144" height="58" rx="16" fill="#fffdf6" stroke="#d5dfcd"/>
  <rect x="42" y="37" width="108" height="34" rx="17" fill={packet?colors[packet.id]:green}/><Label x={96} y={60} size={16} color="white">{part}</Label>
  <Label x={172} y={61} anchor="start" size={21} color={ink}>{action}</Label><Label x={1150} y={59} anchor="end" size={13} color="#7c8b73">故事剧场 · {index+1}/{run.steps.length}</Label>
  <rect x="28" y="94" width="1144" height="382" rx="20" fill="#e6eddf"/>
  <path d="M28 394Q240 356 390 407T760 407T1172 394V456Q1172 476 1152 476H48Q28 476 28 456Z" fill="#dce5d1"/>
  <ellipse cx="175" cy="399" rx="122" ry="14" fill="#c7d2ba" opacity=".55"/><ellipse cx="1024" cy="399" rx="120" ry="14" fill="#c7d2ba" opacity=".55"/>
  <path d="M290 350Q600 447 910 350" fill="none" stroke="#bbcdb1" strokeWidth="23"/><path d="M290 350Q600 447 910 350" fill="none" stroke="#fffdf3" strokeWidth="2" strokeDasharray="12 12"/>
  <g transform={`translate(0 ${activeClient?-actorMotion:0})`}><ArtSprite art="studentA" x={45} y={213} w={128} h={166}/><ArtSprite art="laptop" x={160} y={281} w={137} h={108}/></g>
  <g transform={`translate(0 ${activeServer?-actorMotion:0})`}><ArtSprite art="server" x={921} y={223} w={140} h={170}/><ArtSprite art="studentB" x={1054} y={245} w={105} h={134}/></g>
  <Speech x={46} lines={clientLines} active={activeClient}/><Speech x={874} lines={serverLines} active={activeServer}/>
  <Label x={172} y={432} size={18} color={ink}>小安 · 客户端程序</Label><Label x={1023} y={432} size={18} color={ink}>小白 · 服务器程序</Label>
  <Label x={172} y={454} size={12} color="#647b71">192.168.10.10 : 51001</Label><Label x={1023} y={454} size={12} color="#647b71">192.168.20.20 : 80</Label>
  <ArtSprite art="networkRouter" x={570} y={391} w={60} h={49}/><Label x={600} y={457} size={11} color="#647b71">已有网络 · R1 只负责转发</Label>
  <rect x="352" y="106" width="496" height="44" rx="12" fill="#fffdf5" opacity=".9"/><Label x={600} y={134} size={motion?14:17} color={ink}>{phase}{s.retry&&!motion?' · 原号码再寄一次':''}</Label>
  {writing?<g data-handshake-prop="notebook"><ArtSprite art="notebook" x={445} y={160} w={310} h={225}/><Label x={595} y={215} size={15} color={ink}>{k==='choose-x'?'客户端自己的本子':'服务器自己的本子'}</Label><Label x={595} y={258} size={(k==='choose-x'?run.config.x:run.config.y)>999999?18:28} color={k==='choose-x'?green:gold}>{q>.25?(k==='choose-x'?'x = '+run.config.x:'y = '+run.config.y):'准备写下…'}</Label><path d={`M${mix(548,640,ease(q))} 278l12-20 4 7-12 20Z`} fill={gold}/></g>
   :waiting?<g data-handshake-prop="clock"><circle cx="600" cy="244" r="66" fill="#fffdf7" stroke="#bba77e" strokeWidth="7"/>{Array.from({length:12},(_,i)=><path key={i} d="M600 189v8" stroke="#bba77e" strokeWidth="3" transform={`rotate(${i*30} 600 244)`}/>)}<path d="M600 244V207" stroke={gold} strokeWidth="5" strokeLinecap="round" transform={`rotate(${q*300} 600 244)`}/><circle cx="600" cy="244" r="6" fill={gold}/><Label x={600} y={338} size={19} color={ink}>{run.config.preset==='syn-loss'?'客户端：再寄一次 SYN':'服务器：再寄一次 SYN+ACK'}</Label><Label x={600} y={363} size={13} color="#7f8a73">教学时间快进，不是真实计时器</Label></g>
   :numbers?<g data-handshake-prop="number-rulers">{[{y:187,label:'客户端',a:run.config.x,b:run.packets.ack.seq,c:green},{y:274,label:'服务器',a:run.config.y,b:tcpAdd(run.config.y,1),c:gold}].map(row=><g key={row.label}><Label x={386} y={row.y+22} anchor="start" size={15} color={row.c}>{row.label}</Label><rect x="452" y={row.y} width="141" height="37" rx="8" fill="#fffdf7"/><Label x={522} y={row.y+25} size={19} color={row.c}>{row.a}</Label><Label x={620} y={row.y+24} size={15} color={row.c}>→ +1</Label><rect x="660" y={row.y} width="164" height="37" rx="8" fill="#fffdf7"/><Label x={742} y={row.y+25} size={19} color={row.c}>{row.b}</Label><Label x={600} y={row.y+62} size={14} color="#687f71">SYN 占一位；纯 ACK 不再推进</Label></g>)}</g>
   :data?<g data-handshake-prop="data-box"><ArtSprite art="parcel" x={518} y={206} w={164} h={139}/>{['A','B','C','D'].map((ch,i)=><g key={ch} transform={`translate(${450+i*80} ${mix(258,175,ease((q-i*.12)/.55))})`}><rect width="62" height="49" rx="9" fill="#fffdf7" stroke="#80a4b1" strokeWidth="2"/><Label x={31} y={33} size={27} color="#477d94">{ch}</Label></g>)}<Label x={600} y={372} size={17} color={ink}>{f.appBytes?'4 字节已交给应用':'建立后才发数据：每个字母 1 字节'}</Label></g>
   :packet?<Letter packet={packet} q={q} opening={receive} sealing={send}/>
   :<g data-handshake-prop="reception"><rect x="480" y="170" width="240" height="164" rx="14" fill="#fff9e9" stroke="#bca679" strokeWidth="3"/><rect x="496" y="187" width="208" height="130" rx="6" fill="#d9e6d6"/><g transform={`translate(${f.server==='LISTEN'||k==='listen'?ease(k==='listen'?q:1)*78:0} 0)`}><rect x="496" y="187" width="125" height="130" fill="#90b0a1"/><circle cx="602" cy="254" r="5" fill="#fff6dc"/></g><Label x={600} y={364} size={19} color={ink}>{f.server==='LISTEN'?'TCP 80 接待窗口：正在监听':'先开接待窗口，再等连接请求'}</Label></g>}
  {receivingDone&&<g data-handshake-stamp="received" transform="translate(783 288) rotate(-14)"><circle r="38" fill="#f5f8ec" stroke={green} strokeWidth="3" strokeDasharray="4 3"/><Label x={0} y={-1} size={19} color={green}>已核对</Label><Label x={0} y={21} size={12} color={green}>本端记录 ✓</Label></g>}
  {motion&&packet&&!loss&&<g data-handshake-letter={packet.id} transform={`translate(${flyX} ${flyY}) rotate(${Math.sin(flyProgress*Math.PI)*(packet.from==='client'?-8:8)})`}><path d={`M${packet.from==='client'?-79:79} -10h${packet.from==='client'?-28:28}m${packet.from==='client'?16:-16} 16h${packet.from==='client'?18:-18}`} stroke={colors[packet.id]} strokeWidth="3" opacity=".7"/><ArtSprite art={data?'parcel':'envelope'} x={-56} y={-47} w={112} h={90}/><rect x="-71" y="-67" width="142" height="25" rx="12" fill={colors[packet.id]}/><Label x={0} y={-49} size={13} color="white">{q===1?'已到入口，待处理':packet.name+' · 在路上'}</Label></g>}
  {loss&&<g data-handshake-loss="true" transform="translate(735 374)"><ArtSprite art="envelope" x={-48} y={-40} w={96} h={80}/><circle r="35" fill="#f5ddce" opacity=".88"/><path d="M-17-17L17 17M17-17L-17 17" stroke="#b66149" strokeWidth="6" strokeLinecap="round"/><Label x={0} y={-55} size={16} color="#a85543">丢失了！对方没收到</Label></g>}
  {[{x:28,id:'client',state:f.client,next:f.clientNext,expected:f.clientExpected,confirmed:f.clientConfirmed},{x:812,id:'server',state:f.server,next:f.serverNext,expected:f.serverExpected,confirmed:f.serverConfirmed}].map(side=><g key={side.id} data-handshake-side={side.id} data-state={side.state}><rect x={side.x} y="488" width="360" height="158" rx="18" fill="#fffdf6" stroke={side.confirmed?green:'#cbd6c0'} strokeWidth={side.confirmed?3:1}/><circle cx={side.x+29} cy="518" r="12" fill={side.confirmed?green:gold}/>{side.confirmed&&<Check x={side.x+29} y={518}/>}
   <Label x={side.x+54} y={524} anchor="start" size={19} color={side.confirmed?green:ink}>{stateNames[side.state]}</Label><Label x={side.x+23} y={548} anchor="start" size={13} color="#7d8b72">{side.state}</Label><Label x={side.x+23} y={577} anchor="start" size={15} color={ink}>{'下一发送：'+(side.next??'还未确定')}</Label><Label x={side.x+23} y={602} anchor="start" size={15} color={ink}>{'下一期待对方：'+(side.expected??'还不知道')}</Label><Label x={side.x+23} y={628} anchor="start" size={13} color={side.confirmed?green:'#8a8266'}>{side.confirmed?'自己的起点已经被对方确认 ✓':'自己的起点还未得到确认'}</Label></g>)}
  <g data-handshake-status="shared"><Label x={600} y={522} size={24} color={f.both?green:gold}>{f.both?'双方都已建立':f.clientConfirmed?'还差服务器这一边':'还在互相确认起点'}</Label><Label x={600} y={553} size={16} color={ink}>{f.clientConfirmed&&!f.serverConfirmed?'客户端亮绿灯，不替服务器亮灯':f.both?'可以开始传数据了':'各自看自己的信，各自更新状态'}</Label><Label x={600} y={590} size={18} color={f.appBytes?green:ink}>{'应用收到：'+f.appBytes+' B'+(f.appBytes?' · ABCD':'')}</Label><Label x={600} y={622} size={12} color="#788973">{f.both?'TCP 建立 ≠ 加密完成或网页交付':'盖章表示本端处理，不是新发一份 ACK'}</Label></g>
  {(['syn','synack','ack'] as const).map((id,i)=>{const pkt=run.packets[id],got=f.received.some(r=>r.packet===id),sent=f.sent.some(r=>r.packet===id),lost=f.lost.some(r=>r.packet===id),active=packet?.id===id;return <g key={id} data-handshake-row={id} data-received={Number(got)}><rect x={28+i*386} y="662" width="372" height="89" rx="15" fill={active?'#fffdf5':'#e7eddf'} stroke={active?colors[id]:'#d4ddcb'} strokeWidth={active?2:1}/><ArtSprite art="envelope" x={41+i*386} y={676} w={52} h={49}/><Label x={106+i*386} y={690} anchor="start" size={16} color={colors[id]}>{i+1+' · '+pkt.name+(id==='synack'?'  ←':'  →')}</Label><Label x={106+i*386} y={716} anchor="start" size={14} color={ink}>{id==='syn'?'我从 x 开始':id==='synack'?'确认 x，并告诉你 y':'确认 y，这次不再占序号'}</Label><Label x={106+i*386} y={738} anchor="start" size={12} color={colors[id]}>{got?'已到达并处理 ✓':lost?'首份丢失，等待恢复':sent?'已发出，尚未处理':'还没发出'}</Label></g>;})}
  <Label x={600} y={771} size={11} color="#7c8974">人物与信件是教学比喻；状态、序号与接收结果仍按真实到达顺序演示。</Label>
 </g>;
});
