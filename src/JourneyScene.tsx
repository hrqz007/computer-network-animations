import {memo} from 'react';
import {ArtSprite} from './StoryArt';
import {Label} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {JOURNEY_IP,JOURNEY_PAYLOAD,journeyFrame,journeyHex,journeyReceiveCheck,journeyRun} from './journeyModel';
import type {JourneyPart,JourneyRun} from './journeyModel';
const positions=[100,300,500,700,900,1100];
const devices=[['laptop','小林的电脑','客户端'],['switch','交换机 S1','二层'],['networkRouter','路由器 R1','三层'],['networkRouter','路由器 R2','三层'],['switch','交换机 S2','二层'],['server','课堂服务器','目的主机']] as const;
const colors=['#a27f3f','#378c82','#597fa9','#9974a5','#607f64'];
const levelIndex={app:0,tcp:1,ip:2,frame:3,signal:3};
const mainRuns={send:journeyRun('send'),forward:journeyRun('forward'),receive:journeyRun('receive')};
export const JourneyDiagram=memo(function JourneyDiagram({run,index,p}:{run:JourneyRun;index:number;p:number}){
 const f=journeyFrame(run,index,p),s=f.step,v=f.state,packet=f.packet,q=f.p,depart=run.part==='send',arrival=run.part==='receive';
 const active=s.motion==='flight'&&q<1?s.from!:v.node;
 const fromLevel=levelIndex[s.before.level],toLevel=levelIndex[s.after.level],visible=Math.max(fromLevel,toLevel);
 const checks=journeyReceiveCheck(run.config.fault,run.config),bad=v.status==='dropped';
 const bytes=v.level==='app'?12:v.level==='tcp'?32:v.level==='ip'?52:70;
 const showFrame=levelIndex[v.level]>=3;
 return <g className="journey-theater" data-journey-scene={s.key} data-journey-progress={q} data-journey-ttl={v.ttl} data-journey-status={v.status}>
  <rect width="1200" height="790" rx="24" fill="#f6f1df"/>
  <Label x={26} y={35} size={23} anchor="start">一条消息的跨网旅行 · {depart?'出发工坊':arrival?'收件工坊':'校园接力'}</Label>
  <Label x={1172} y={34} size={15} anchor="end">{depart?'先逐层包装，再变成信号':arrival?'逐层检查，最后交给应用':'两台二层交换机 + 两台三层路由器'}</Label>
  {[{x:24,w:486,text:'客户端子网 · 192.168.10.0/24'},{x:522,w:196,text:'10.0.12.0/30'},{x:730,w:446,text:'服务器子网 · 192.168.20.0/24'}].map(n=><g key={n.x}><rect x={n.x} y="53" width={n.w} height="31" rx="10" fill="#e5e9d6"/><Label x={n.x+n.w/2} y={74} size={14}>{n.text}</Label></g>)}
  <path d="M100 164 H1100" fill="none" stroke="#c3d0bc" strokeWidth="8"/>
  {positions.slice(0,-1).map((x,i)=><g key={x}><path d={'M'+(x+67)+' 164 H'+(x+123)} stroke="#7da493" strokeWidth="3" strokeDasharray="6 5"/><Label x={x+100} y={253} size={13}>{['接入网线','去网关','路由器互联','到 S2','到服务器'][i]}</Label></g>)}
  {devices.map(([art,name,role],i)=><g key={name} data-journey-device={i}><rect x={positions[i]-73} y="96" width="146" height="142" rx="17" fill={active===i?'#e0ebd5':'#edf0e3'} stroke={active===i?'#448b74':'#d1dac7'} strokeWidth={active===i?3:1}/><ArtSprite art={art} x={positions[i]-55} y={111} w={110} h={78}/><Label x={positions[i]} y={208} size={17}>{name}</Label><Label x={positions[i]} y={228} size={13}>{role}</Label></g>)}
  {s.motion==='flight'&&q<1&&<g data-journey-flight transform={'translate('+(positions[s.from!]+(positions[s.to!]-positions[s.from!])*q)+' '+(106-30*Math.sin(Math.PI*q))+')'}><ArtSprite art="parcel" x={-27} y={-25} w={54} h={50}/><circle cx="22" cy="-20" r="11" fill="#398b77"/><Label x={22} y={-16} size={11} color="white">帧</Label></g>}
  <rect x="24" y="275" width="770" height="411" rx="21" fill="#fffaf0" stroke="#d7dcca"/>
  <rect x="816" y="275" width="360" height="411" rx="21" fill="#eaf0e2" stroke="#cbd9c4"/>
  <Label x={45} y={307} anchor="start" size={20}>{bad?'检查未通过 · 停止交付':arrival?'服务器内部放大镜':depart?'客户端包装工作台':devices[active][0]==='switch'?'交换机转发工作台':'路由器转发工作台'}</Label>
  <Label x={45} y={332} anchor="start" size={14}>{s.motion==='unwrap'?'外层拆走，内层内容留下':s.motion==='wrap'?'本层添加自己的信息，里面的内容继续保留':s.motion==='ttl'?'只更新要改变的字段，不把整个报文换掉':'这是协议剖视图，不表示中间设备已读取应用内容'}</Label>
  <ArtSprite art={arrival?'studentB':depart?'studentA':devices[active][0]} x={43} y={376} w={146} h={137}/>
  <ArtSprite art={arrival?'server':'notebook'} x={79} y={502} w={82} h={86}/>
  <Label x={116} y={608} size={15}>{arrival?'内容何时可读？':depart?'小林：请帮我送达':'这一站，各司其职'}</Label>
  <path d="M38 625 H778 M72 625 V654 M746 625 V654" stroke="#b9ad82" strokeWidth="7" strokeLinecap="round"/>
  <g transform="translate(215 352)" data-journey-packet>
   {[3,2,1,0].filter(i=>i<=visible).map(i=>{
    const adding=toLevel>fromLevel&&i>fromLevel,removing=fromLevel>toLevel&&i>toLevel;
    const opacity=adding?q:removing?1-q:1,dy=adding?-55*(1-q):removing?-65*q:0;
    const y=[142,91,45,0][i],x=[55,37,19,0][i],w=[438,474,510,548][i],h=[52,116,181,245][i];
    const heading=i===3?'以太网信封 · 这一段链路':i===2?'IPv4 地址标签 · 最终主机':i===1?'TCP 信息 · 两端程序':arrival&&v.level==='app'?'TCP 接收缓冲 · 剩余 '+(12-v.read)+' 字节':'应用内容 · 12 字节';
    return <g key={i} opacity={opacity} transform={'translate(0 '+dy+')'} data-journey-layer={i}>
     <rect x={x} y={y} width={w} height={h} rx="12" fill={['#fff7d8','#e2f0e8','#e4edf5','#eee4f1'][i]} stroke={colors[i]} strokeWidth="2"/>
     <Label x={x+13} y={y+20} anchor="start" size={14} color={colors[i]}>{heading}</Label>
     {i===3&&<><Label x={x+13} y={y+38} anchor="start" size={12}>源 / 目的 MAC 见右侧通行证 · Type 0x0800</Label><Label x={w-13} y={h-9} anchor="end" size={13} color={colors[i]}>FCS · 帧末尾的检查条</Label></>}
     {i===2&&<Label x={x+13} y={y+38} anchor="start" size={13}>192.168.10.10 → 192.168.20.80 · TTL {v.ttl}</Label>}
     {i===1&&<Label x={x+13} y={y+39} anchor="start" size={13}>端口 {run.config.sourcePort} → 5000 · Seq 1001 · 12 B</Label>}
     {i===0&&<Label x={x+13} y={y+42} anchor="start" size={18}>{s.key==='write'?JOURNEY_PAYLOAD.slice(0,Math.ceil(12*q)):arrival&&v.level==='app'?(v.read===12?'本次字节已读空':JOURNEY_PAYLOAD.slice(v.read).replace(' ','␠')):JOURNEY_PAYLOAD}{arrival&&run.config.fault!=='none'?' 〔正确内容参照〕':''}</Label>}
    </g>;
   })}
   {bad&&<g data-journey-rejected><path d="M170 70 L365 205 M365 70 L170 205" stroke="#b65d49" strokeWidth="13" opacity=".82"/><rect x="114" y="93" width="316" height="54" rx="14" fill="#fff1df" stroke="#bb6857"/><Label x={272} y={127} size={24} color="#a95346">停止：不向下一层交付</Label></g>}
   {s.motion==='check'&&<g transform={'translate('+(80+380*q)+' -5)'} opacity={.9}><path d="M0 0 V250" stroke="#589d83" strokeWidth="4" strokeDasharray="8 5"/><circle r="15" fill="#398b77"/><Label x={0} y={6} color="white" size={17}>✓</Label></g>}
   {s.motion==='ttl'&&<g opacity={Math.sin(Math.PI*q)*.8+.2}><circle cx="471" cy="72" r={28+7*q} fill="none" stroke="#c4893e" strokeWidth="4"/></g>}
  </g>
  {s.motion==='signal'&&<g data-journey-signal><rect x="212" y="590" width="550" height="31" rx="10" fill="#e1ebdc"/><path d={'M222 605 '+Array.from({length:26},(_,i)=>'L'+(222+i*20)+' '+(605+9*Math.sin(i*1.7-q*Math.PI*4))).join(' ')} stroke="#398b77" strokeWidth="3" fill="none"/><circle cx={228+520*q} cy="605" r="5" fill="#d6a548"/></g>}
  {arrival&&levelIndex[v.level]===0&&!bad&&<g data-journey-app-read={v.read}><rect x="217" y="558" width="548" height="61" rx="12" fill={v.status==='delivered'?'#d9edd7':'#f5f0dd'} stroke="#a8c3a4"/><Label x={234} y={581} anchor="start" size={14}>{v.status==='delivered'?'应用屏幕 · 已解释并显示':'应用已读取 '+v.read+' / 12 字节 · '+(v.read<12?'还未组成完整消息':'已凑齐，待显示')}</Label><Label x={234} y={606} anchor="start" size={21}>{v.read?JOURNEY_PAYLOAD.slice(0,v.read):'等待应用读取…'}</Label></g>}
  {s.motion==='read'&&q<1&&Array.from({length:s.after.read-s.before.read},(_,i)=>{const byte=i+s.before.read,t=Math.max(0,Math.min(1,q*1.5-i*.045)),x=290+byte*25+(240+byte*16-290-byte*25)*t,y=523+80*t-22*Math.sin(Math.PI*t);return <g key={byte} data-journey-byte={byte} transform={'translate('+x+' '+y+')'}><rect x="-11" y="-18" width="23" height="26" rx="5" fill="#fff3cc" stroke="#af8b43"/><Label x={0} y={1} size={16}>{JOURNEY_PAYLOAD[byte]===' '?'␠':JOURNEY_PAYLOAD[byte]}</Label></g>;})}
  <Label x={838} y={307} anchor="start" size={20}>数据包通行证</Label>
  <Label x={838} y={332} anchor="start" size={13}>在途时仍显示发送侧状态；到达后再更新。</Label>
  <Label x={838} y={363} anchor="start" size={14} color="#687e72">最终 IP · 无 NAT</Label>
  <Label x={838} y={386} anchor="start" size={17}>{JOURNEY_IP.client}</Label><Label x={838} y={408} anchor="start" size={17}>→ {JOURNEY_IP.server}</Label>
  <Label x={838} y={438} anchor="start" size={15}>TCP  {run.config.sourcePort} → 5000</Label>
  <Label x={838} y={466} anchor="start" size={15}>TTL  {v.ttl}　·　{v.ttl===0?'已耗尽':'已路由转发 '+(run.config.ttl-v.ttl)+' 次'}</Label>
  <Label x={838} y={494} anchor="start" size={14} color="#87638d">{showFrame?'当前帧 MAC · 源 → 目的':'链路包装尚未添加 / 已移除'}</Label>
  <Label x={838} y={517} anchor="start" size={14}>{showFrame?packet.sourceMac:'正在处理内层数据'}</Label>
  <Label x={838} y={539} anchor="start" size={14}>{showFrame?'→ '+packet.destinationMac:arrival?'原链路 MAC 已完成交付任务':'下一程封装后才有新 MAC 标签'}</Label>
  <Label x={838} y={568} anchor="start" size={14}>IP 校验和：{v.ttl===0?'丢弃，无待转发首部':levelIndex[v.level]>=2?journeyHex(packet.ipChecksum):'当前没有 IP 首部'}</Label>
  <Label x={838} y={591} anchor="start" size={14}>TCP 校验和：{levelIndex[v.level]>=1?journeyHex(packet.tcpChecksum):'当前没有 TCP 首部'}</Label>
  <Label x={838} y={614} anchor="start" size={14}>FCS：{showFrame?journeyHex(arrival&&run.config.fault!=='none'?checks.receivedFcs:packet.fcs,8):'当前没有帧包装'}</Label>
  <Label x={838} y={646} anchor="start" size={14} color={bad?'#ae5847':'#398b77'}>{bad?'本例检查未通过 / TTL 用尽':arrival?'应用已读 '+v.read+' B · '+(v.status==='delivered'?'已显示':'尚未显示完整消息'):'同一内容，分层处理，不重复写信'}</Label>
  <Label x={838} y={670} anchor="start" size={12}>校验值为十六进制；完整字段见自由实验。</Label>
  <rect x="24" y="701" width="1152" height="68" rx="17" fill="#e7eddd"/>
  {['物理层','数据链路层','网络层','运输层','应用层'].map((label,i)=><g key={label}><rect x={37+i*156} y="714" width="143" height="42" rx="10" fill={s.focus===i?'#3e8575':'#f9f7ec'}/><Label x={108+i*156} y={741} size={16} color={s.focus===i?'white':'#537463'}>{label}</Label></g>)}
  <Label x={1149} y={729} anchor="end" size={15}>当前对象：{v.level==='signal'?'帧对应的信号':v.level==='frame'?'以太网帧':v.level==='ip'?'IPv4 数据报':v.level==='tcp'?'TCP 段':'应用数据'}</Label><Label x={1149} y={752} anchor="end" size={15}>内容 12 B　·　{bytes} B{v.level==='signal'?' 帧（信号示意）':''}</Label>
 </g>;
});
export default function JourneyStoryScene({id,step,p}:SceneProps){return <JourneyDiagram run={mainRuns[id as JourneyPart]} index={step} p={p}/>;}
