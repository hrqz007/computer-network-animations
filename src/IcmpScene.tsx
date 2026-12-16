import {memo} from 'react';
import {ArtSprite} from './StoryArt';
import {Label,mix} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {TRACE_DEFAULT,TRACE_IP,TRACE_ROUTERS,traceRun,traceFrame,tracePreset} from './icmpModel';
import type {TraceNode,TraceRun} from './icmpModel';
const X:Record<TraceNode,number>={A:75,R1:290,R2:540,R3:790,B:1005};
function along(nodes:TraceNode[],p:number){if(nodes.length===1)return X[nodes[0]];if(p>=1)return X[nodes[nodes.length-1]];const scaled=Math.max(0,p)*(nodes.length-1),i=Math.floor(scaled);return mix(X[nodes[i]],X[nodes[i+1]],scaled-i);}
export const TraceDiagram=memo(function TraceDiagram({run,index,phase,p}:{run:TraceRun;index:number;phase:number;p:number}){
 const probe=run.probes[index],frame=traceFrame(probe,phase,p),reply=phase===2;
 const heading=phase===0?'A 准备一份新探针':phase===1?(frame.discarded?'旧探针耗尽，丢弃在 '+probe.responder:frame.reachedB?'探针已抵达 B':'向前转发，逐跳扣减 TTL'):phase===2?(!probe.generated?'本轮没有产生诊断回信':frame.returnBlocked?'回信在 R2 缺回程路由':probe.responder+' 另寄：'+probe.message.title):probe.received?'A 收到回信，记录这一跳':'A 本轮未收到回信，记录 *';
 return <>
  <rect x="14" y="11" width="1052" height="389" rx="23" fill="#f3f5e9"/><rect x="26" y="20" width="1028" height="41" rx="13" fill="#e5eddf"/>
  <Label x={45} y={46} anchor="start" size={16}>新探针 #{probe.ttl} · 初始 TTL={probe.ttl}</Label><Label x={1035} y={46} anchor="end" size={14}>最终目的 IP 始终为 {TRACE_IP.B}</Label>
  <rect x="217" y="74" width="648" height="57" rx="14" fill={frame.returnBlocked?'#f3e0d1':'#f9f5e6'}/><Label x={540} y={98} size={18} color={frame.returnBlocked?'#a1694b':'#8b793e'}>{heading}</Label>
  <Label x={540} y={119} size={12} color="#87916b">{phase===2&&probe.generated?'新回信目的：'+probe.replyDestination+'；它拥有自己的 IPv4 首部与 TTL':phase===1?'每台转发路由器扣 1；不是秒表，也不是从上一跳续跑':'课堂每个 TTL 只画一份探针；不展示实测 RTT'}</Label>
  <Label x={415} y={152} size={12} color="#899976">10.0.12.0/30</Label><Label x={665} y={152} size={12} color="#899976">10.0.23.0/30</Label>
  <path d="M75 197H1005" fill="none" stroke="#bacbb3" strokeWidth="5"/>
  {phase>=1&&<polyline points={probe.forward.map(n=>X[n]+',191').join(' ')} fill="none" stroke="#5b9773" strokeWidth="5" opacity=".6"/>}
  {phase>=2&&probe.reply.length>0&&<polyline points={probe.reply.map(n=>X[n]+',207').join(' ')} fill="none" stroke="#c2a052" strokeWidth="5" opacity=".65"/>}
  <ArtSprite art="laptop" x={20} y={164} w={112} h={80}/><Label x={75} y={265} size={18}>小安 A</Label><Label x={75} y={285} size={12}>{TRACE_IP.A}</Label>
  <ArtSprite art="laptop" x={950} y={164} w={112} h={80}/><Label x={1005} y={265} size={18}>目的 B</Label><Label x={1005} y={285} size={12}>{TRACE_IP.B}</Label>
  {TRACE_ROUTERS.map((node,i)=>{const change=frame.stageChanges[i],seen=change?.seen;return <g key={node} data-ttl-node={node}>
   <ArtSprite art="networkRouter" x={X[node]-72} y={154} w={144} h={94}/><Label x={X[node]} y={265} size={18}>{node}</Label>
   <rect x={X[node]-93} y="278" width="186" height="63" rx="12" fill={seen&&change.discarded?'#f3e0d2':'#fffdf4'} stroke="#d9e1cd"/>
   <Label x={X[node]} y={299} size={12} color="#81906e">本轮探针：进入 → 处理后</Label><Label x={X[node]} y={326} size={24} color={seen&&change.discarded?'#a56a49':'#4e805f'}>{seen?change.before+' → '+change.after:'尚未处理'}</Label>
  </g>;})}
  {frame.discarded&&<circle cx={X[probe.responder]} cy="200" r="74" fill="none" stroke="#bf8b69" strokeWidth="3" strokeDasharray="7 6" data-ttl-expired={probe.responder}/>}
  {frame.returnBlocked&&<circle cx={X.R2} cy="200" r="79" fill="none" stroke="#bd9a46" strokeWidth="3" strokeDasharray="4 5" data-trace-return-blocked="R2"/>}
  {frame.packet.length>0&&<g data-trace-packet={reply?'reply':'probe'} transform={'translate('+along(frame.packet,frame.progress)+' '+(reply?207:191)+')'}>
   <circle r="29" fill={reply?'#d3b46e':'#75a984'} opacity=".22"/><ArtSprite art={reply?'envelope':'parcel'} x={-24} y={-22} w={48} h={45}/><rect x="-45" y="-42" width="90" height="22" rx="8" fill={reply?'#ac8d46':'#4c8a68'}/><Label x={0} y={-26} size={13} color="white">{reply?'ICMP '+probe.message.type+'/'+probe.message.code:'TTL = '+frame.remaining}</Label>
  </g>}
  {frame.reachedB&&<Label x={1005} y={317} size={14} color="#4c8866">B 收到 TTL={probe.remainingAtB}</Label>}
  <g aria-label="A 的课堂记录">{run.probes.map((item,i)=>{const known=i<index||i===index&&frame.rowRevealed,w=1004/run.probes.length,x=38+i*w;return <g key={item.ttl} data-trace-mini-row={item.ttl}><rect x={x} y="351" width={w-7} height="36" rx="9" fill={known?(item.received?'#e1efdc':'#f1e8d5'):'#e8ecdf'}/><Label x={x+(w-7)/2} y={374} size={12} color={known&&!item.received?'#a48542':'#65825b'}>{item.ttl+' | '+(known?(item.received?item.replySource:'* 未收到'):'等待探测')}</Label></g>;})}</g>
 </>;
});
const normal=traceRun(TRACE_DEFAULT),silent=traceRun(tracePreset('silent-router'));
const sceneFrames:[number,number][]=[[0,0],[1,1],[0,1],[0,2],[1,3],[2,3],[3,2],[3,3]];
export default function IcmpStoryScene({step,p}:SceneProps){const [index,phase]=sceneFrames[step];return <TraceDiagram run={step===7?silent:normal} index={index} phase={phase} p={p}/>;}
