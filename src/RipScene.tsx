import {memo} from 'react';
import {ArtSprite} from './StoryArt';
import {Label,mix} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {RIP_DEFAULT,RIP_HOST,RIP_NETWORKS,RIP_ROUTERS,ripRun,ripFrame} from './ripModel';
import type {RipNode,RipRun} from './ripModel';
const X:Record<RipNode,number>={A:65,R1:300,R2:540,R3:780,B:1015};
function along(nodes:RipNode[],p:number){if(nodes.length===1||p>=1)return X[nodes[nodes.length-1]];const scaled=Math.max(0,p)*(nodes.length-1),i=Math.floor(scaled);return mix(X[nodes[i]],X[nodes[i+1]],scaled-i);}
export const RipDiagram=memo(function RipDiagram({run,phase,p}:{run:RipRun;phase:number;p:number}){
 const frame=ripFrame(run,phase,p),message=frame.control,isControl=phase<11,showUpdate=!!message?.sent,processing=phase===4||phase===7||phase===9;
 const focus=phase===3?'R3':phase===4?'R2':phase===6?'R2':phase===7?'R1':phase===8?'R2':phase===9?'R3':null;
 return <>
  <rect x="12" y="10" width="1056" height="389" rx="22" fill="#f4f5e9"/><rect x="25" y="23" width="1030" height="86" rx="14" fill="#fffdf5" stroke="#d6dfc9"/>
  <Label x={45} y={45} anchor="start" size={12} color="#87936d">{isControl?'学习过程 · 路由信息卡':'转发过程 · 本轮用户数据'}</Label>
  {message?<>
   <Label x={45} y={74} anchor="start" size={18} color="#518661">{message.sender+' → 相邻 '+message.receiver+'　'+message.network}</Label>
   <Label x={45} y={96} anchor="start" size={12} color="#82916b">{!message.sent?'发送方本轮未启用 RIP':!message.advertised?'本次更新未包含这条目标记录':!message.listened?'更新来到链路，但接收方未启用 RIP':processing&&frame.progress>=.6?'接收方已处理，查看下方自己的新记录':'先发送信息，再由接收方查表处理'}</Label>
   <Label x={1027} y={52} anchor="end" size={12} color="#9a8a57">RIPv2 · 相邻链路组播</Label><Label x={1027} y={75} anchor="end" size={16} color="#a08443">{message.advertised?'邻居表视角：'+(message.senderDistance===0?'直连':message.senderDistance+' 跳'):'无该网段信息'}</Label><Label x={1027} y={96} anchor="end" size={11} color="#909573">信息卡非完整 RIP 报文</Label>
  </>:phase>=11?<><Label x={45} y={76} anchor="start" size={20} color={frame.direction==='request'?'#4c865e':'#a58b4c'}>{phase>=15&&!run.inbound?'本轮请求尚未到达 B，尚无对应回复':'源 '+RIP_HOST[frame.direction==='request'?'A':'B']+'　→　目的 '+RIP_HOST[frame.direction==='request'?'B':'A']}</Label><Label x={45} y={97} anchor="start" size={12} color="#87946e">每台按自己的表选下一跳；本例没有 NAT，源/目的 IP 保留</Label></>:<><Label x={45} y={76} anchor="start" size={19} color="#4d805b">{run.config.waves===1&&phase>=6?'观察停在第一轮：尚未继续向更远邻居传播新信息':phase<3?'C 直连先存在；R 远端记录靠交换逐步获得':'先学到邻居，再让新信息继续传播'}</Label><Label x={45} y={97} anchor="start" size={12} color="#87946e">{'R1 知道 B 网段：'+(frame.r1KnowsB?'已学到':'尚未学到')+'　｜　R3 知道 A 网段：'+(frame.r3KnowsA?'已学到':'尚未学到')}</Label></>}
  <path d="M65 198H1015" stroke="#b5c8aa" strokeWidth="5" fill="none"/>
  <Label x={420} y={137} size={12} color="#859871">10.0.12.0/30</Label><Label x={660} y={137} size={12} color="#859871">10.0.23.0/30</Label>
  <ArtSprite art="laptop" x={18} y={160} w={94} h={76}/><Label x={65} y={258} size={17}>小安 A</Label><Label x={65} y={278} size={11}>{RIP_HOST.A+' /24'}</Label>
  <ArtSprite art="laptop" x={968} y={160} w={94} h={76}/><Label x={1015} y={258} size={17}>小白 B</Label><Label x={1015} y={278} size={11}>{RIP_HOST.B+' /24'}</Label>
  {RIP_ROUTERS.map(owner=>{const selected=focus===owner,disabled=owner==='R2'&&!run.config.r2Enabled;return <g key={owner} data-rip-router={owner}>
   {selected&&<circle cx={X[owner]} cy="197" r={66+Math.sin(frame.progress*Math.PI)*4} fill="#dce8d1" opacity=".7"/>}
   <ArtSprite art="networkRouter" x={X[owner]-64} y={152} w={128} h={92}/><Label x={X[owner]} y={263} size={18} color={disabled?'#b0815c':'#527957'}>{owner+(disabled?' · RIP 未启用':'')}</Label>
   <rect x={X[owner]-110} y="289" width="220" height="99" rx="12" fill="#fffdf5" stroke={selected?'#94b583':'#d6dfc9'} strokeWidth={selected?2:1}/><Label x={X[owner]} y={309} size={12} color="#7f926b">{owner+' 的两端 LAN 记录（节选）'}</Label>
   {(['A','B'] as const).map((target,i)=>{const entry=frame.tables[owner].find(row=>row.network===RIP_NETWORKS[target]),y=329+i*40;return <g key={target} data-rip-mini={owner+'-'+target}><Label x={X[owner]-97} y={y} anchor="start" size={14} color={entry?'#4e825d':'#a5956b'}>{target+' 网段：'+(!entry?'尚未知晓':entry.kind==='C'?'C · 直连':'R · '+entry.distance+' 跳')}</Label><Label x={X[owner]-97} y={y+15} anchor="start" size={11} color="#8a9774">{entry?.via?'先交给 '+entry.via:entry?'直接连接，不需远端下一跳':'等待邻居的有效更新'}</Label></g>;})}
  </g>;})}
  {showUpdate&&message&&<g data-rip-update={message.advertised?'route':'without-target'} transform={'translate('+(processing?X[message.receiver]:mix(X[message.sender],X[message.receiver],frame.progress))+' 177)'}><circle r="28" fill="#8caece" opacity=".22"/><ArtSprite art="notebook" x={-23} y={-26} w={46} h={52}/><rect x="-41" y="-47" width="82" height="21" rx="8" fill="#6f98a8"/><Label x={0} y={-32} size={11} color="white">RIP 信息</Label></g>}
  {frame.packet.length>0&&<g data-rip-packet={frame.direction} transform={'translate('+along(frame.packet,frame.progress)+' 198)'}><circle r="28" fill={frame.direction==='request'?'#7aa881':'#c7aa67'} opacity=".23"/><ArtSprite art={frame.direction==='request'?'parcel':'envelope'} x={-24} y={-24} w={48} h={48}/><rect x="-41" y="-45" width="82" height="21" rx="8" fill={frame.direction==='request'?'#5c946d':'#b49750'}/><Label x={0} y={-30} size={11} color="white">{frame.direction==='request'?'用户请求':'用户回复'}</Label></g>}
  {frame.stoppedAt&&<g data-rip-stop={frame.stoppedAt}><circle cx={X[frame.stoppedAt]} cy="198" r="72" fill="none" stroke="#c08c68" strokeWidth="3" strokeDasharray="7 6"/><rect x="244" y="113" width="586" height="28" rx="9" fill="#f1e0c7"/><Label x={537} y={132} size={13} color="#a1764d">{frame.stoppedAt+' 尚无目标网段路由 · 本轮未完成交付'}</Label></g>}
  {frame.requestAtB&&<g data-rip-received="B"><ArtSprite art="studentB" x={988} y={309} w={54} h={54}/><Label x={1015} y={381} size={12} color="#4d875e">B 已收请求</Label></g>}
  {frame.replyAtA&&<g data-rip-received="A"><ArtSprite art="studentA" x={38} y={309} w={54} h={54}/><Label x={65} y={381} size={12} color="#a0874e">A 已收回复</Label></g>}
 </>;
});
const normal=ripRun(RIP_DEFAULT);
export default function RipStoryScene({step,p}:SceneProps){return <RipDiagram run={normal} phase={step} p={p}/>;}
