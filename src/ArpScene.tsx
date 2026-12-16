import {memo} from 'react';
import ArpAttackStoryScene from './ArpAttackScene';
import {ArtSprite} from './StoryArt';
import {Label,part,mix} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {ARP_DEFAULT,arpExchange,arpSnapshot} from './arpModel';
import type {ArpExchange,ArpNode} from './arpModel';
type Point=[number,number];
const at:Record<ArpNode,Point>={A:[133,229],B:[825,146],C:[825,306],G:[600,306]};
const center:Point=[451,229];
const localRun=arpExchange(ARP_DEFAULT);
function travel(points:Point[],p:number):Point{const t=Math.max(0,Math.min(.999999,p))*(points.length-1),i=Math.floor(t);return [mix(points[i][0],points[i+1][0],t-i),mix(points[i][1],points[i+1][1],t-i)];}
function Parcel({points,p,tone,label}:{points:Point[];p:number;tone:string;label:string}){const [x,y]=travel(points,p);return <g transform={'translate('+x+' '+y+')'}><circle r="30" fill={tone} opacity=".13"/><ArtSprite art="envelope" x={-26} y={-21} w={52} h={42}/><rect x="-35" y="-35" width="70" height="22" rx="9" fill={tone}/><Label x={0} y={-19} size={12} color="white">{label}</Label></g>;}
export const ArpDiagram=memo(function ArpDiagram({run,index,p}:{run:ArpExchange;index:number;p:number}){
 const state=arpSnapshot(run,index,p),phase=state.step.phase,remote=run.config.target==='remote',targetPoint=at[run.responder],query=phase==='request'||phase==='hear',response=phase==='reply',sending=phase==='data'||phase==='repeat',arrived=p>=.98,progress=phase==='hear'?1:p;
 const targetX=remote?600:825,targetY=remote?306:146;
 return <>
  <rect x="17" y="13" width="1046" height="389" rx="23" fill="#f4f5e9"/>
  <rect x="26" y="17" width="1028" height="55" rx="17" fill="#e6eee2"/><ArtSprite art="studentA" x={40} y={16} w={58} h={55}/><Label x={113} y={49} anchor="start" size={17}>同一 VLAN · 192.168.1.0/24</Label><Label x={744} y={49} size={17} color="#61785f">{remote?'先找网关 G 的 MAC，再向远端发送':'小安 A 要给小白 B 发一份数据'}</Label>
  <g fill="none" stroke="#acbfac" strokeWidth="5" strokeLinecap="round"><path d="M193 226H400"/><path d="M502 226H635V146H765"/><path d="M635 226V306H765"/><path d="M502 226H520V306H553"/></g>
  {query&&<g fill="none" stroke="#df9d32" strokeWidth="3" strokeDasharray="8 6" opacity={.35+progress*.55}><path d="M193 226H635V146H765"/><path d="M635 226V306H765"/><path d="M520 226V306H553"/></g>}
  <ArtSprite art="laptop" x={47} y={165} w={170} h={122}/><ArtSprite art="switch" x={373} y={176} w={157} h={106}/>
  <Label x={132} y={306} size={18}>电脑 A · .1</Label><Label x={132} y={330} size={14} color="#69816b">MAC …:01</Label><Label x={423} y={309} size={17}>交换机 S1</Label><Label x={423} y={332} size={12} color="#69816b">{query?'收到广播，复制转发':'二层交换 · 连接本地设备'}</Label>
  <ArtSprite art="studentB" x={925} y={109} w={65} h={66}/><ArtSprite art="laptop" x={761} y={92} w={145} h={96}/><Label x={835} y={207} size={16}>B · .3 · MAC …:03</Label>
  <ArtSprite art="laptop" x={761} y={248} w={145} h={96}/><ArtSprite art="studentC" x={925} y={266} w={65} h={66}/><Label x={835} y={363} size={16}>C · .4 · MAC …:04</Label>
  <ArtSprite art="networkRouter" x={544} y={270} w={115} h={66}/><Label x={601} y={354} size={13} color={remote?'#28785c':'#69816b'}>网关 G · .254 · …:FE</Label>
  {!run.config.responderOnline&&<><path d={'M'+(targetX-37)+' '+(targetY-30)+'l74 60m0 -60l-74 60'} stroke="#bf6b56" strokeWidth="4"/><Label x={remote?600:949} y={remote?264:194} size={14} color="#a55d4c">目标离线</Label></>}
  {query&&<>{progress<.35&&<Parcel points={[at.A,center]} p={part(progress,0,.35)} tone="#bd8427" label="ARP 问询"/>}{progress>=.35&&(['B','C','G'] as ArpNode[]).map(id=><Parcel key={id} points={id==='G'?[center,[520,229],[520,306],at.G]:[center,[635,229],[635,at[id][1]],at[id]]} p={part(progress,.35,.94)} tone="#bd8427" label="谁是？"/>)}</>}
  {response&&<Parcel points={remote?[targetPoint,[520,306],[520,229],center,at.A]:[targetPoint,[635,targetPoint[1]],[635,229],center,at.A]} p={p} tone="#477fac" label="ARP 响应"/>}
  {sending&&<Parcel points={remote?[at.A,center,[520,229],[520,306],targetPoint]:[at.A,center,[635,229],[635,targetPoint[1]],targetPoint]} p={p} tone="#2b8b70" label="IP 数据"/>}
  {phase==='hear'&&<><rect x="687" y="76" width="346" height="30" rx="12" fill="#f8e4b5"/><Label x={860} y={97} size={14} color="#946620">{!run.config.responderOnline?'没有人拥有已上线的目标 IP，不回答':remote?'B、C：不是问我。G：这个 IP 是我的！':'B：是我！C、G：不是我，不回答。'}</Label></>}
  {phase==='lookup'||phase==='learn'||phase==='repeat'?<g><rect x="246" y="79" width="471" height="85" rx="15" fill={state.learned?'#ddf0e3':'#fffaf0'} stroke={state.learned?'#83af91':'#d9cba2'}/><ArtSprite art="notebook" x={255} y={81} w={76} h={71}/><Label x={505} y={106} size={15}>电脑 A 的 ARP 通讯录</Label><Label x={505} y={135} size={17} color={state.learned?'#29765a':'#a47c2f'}>{state.learned?run.nextHopIp+' → MAC …:'+run.peer.short:run.config.cache==='expired'?'旧记录已失效，需要重新询问':'还没有记录，先问一问'}</Label></g>:null}
  {phase==='prepare'&&<g><ArtSprite art="parcel" x={286} y={89} w={92} h={83}/><rect x="384" y="88" width="325" height="80" rx="14" fill="#fffcf2"/><Label x={545} y={117} size={16}>目的 IP：{run.destination}</Label><Label x={545} y={146} size={18} color="#aa7e2e">本地目的 MAC：待查表</Label></g>}
  {sending&&phase!=='repeat'&&<g><rect x="247" y="82" width="472" height="87" rx="15" fill="#e3f1e6"/><Label x={483} y={109} size={16}>外层目的 MAC：{run.peer.mac}</Label><Label x={483} y={137} size={17}>里面的目的 IP：{run.destination}</Label><Label x={483} y={158} size={12} color="#608470">{state.delivered?'已交给本地下一跳':arrived?'已尝试发送 · 目标离线，未收到':'按下一跳 MAC 送出以太网帧'}</Label></g>}
  {phase==='reply'&&<g><rect x="275" y="87" width="432" height="72" rx="15" fill="#e3edf5"/><Label x={491} y={115} size={17} color="#477fac">我是 {run.nextHopIp}，我的 MAC 是</Label><Label x={491} y={144} size={19} color="#477fac">{run.peer.mac}</Label></g>}
  {phase==='timeout'&&<g><rect x="250" y="87" width="464" height="79" rx="16" fill="#fae6d8"/><Label x={482} y={119} size={19} color="#a35e42">没有 ARP 回答，目的 MAC 仍未知</Label><Label x={482} y={147} size={16}>本次待发 IP 数据报尚未送出</Label></g>}
  <rect x="29" y="371" width="1022" height="26" rx="10" fill="#e4ebdb"/><Label x={540} y={389} size={13} color="#637d5b">{remote?'远端服务器 192.168.2.8 在其他网络 · 本图追踪到网关为止':'橙色问询 / 蓝色应答 / 绿色数据 · 时间与距离为放大示意'}</Label>
 </>;
});
export default function ArpStoryScene(props:SceneProps){return props.id==='spoofing'?<ArpAttackStoryScene {...props}/>:<ArpDiagram run={localRun} index={props.step} p={props.p}/>;}
