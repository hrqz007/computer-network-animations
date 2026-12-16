import {memo} from 'react';
import {ArtSprite} from './StoryArt';
import {Label,mix} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {STATIC_A,STATIC_B,STATIC_ROUTES,STATIC_DEFAULT,staticExchange,staticFrame,staticPreset} from './staticRouteModel';
import type {StaticNode,StaticRouter,StaticRun} from './staticRouteModel';
const X:Record<StaticNode,number>={A:75,R1:290,R2:540,R3:790,B:1005};
function packetX(nodes:StaticNode[],p:number){
 if(nodes.length===1)return X[nodes[0]];
 const scaled=Math.min(.999999,Math.max(0,p))*(nodes.length-1),i=Math.floor(scaled);
 return p>=1?X[nodes[nodes.length-1]]:mix(X[nodes[i]],X[nodes[i+1]],scaled-i);
}
const routers:StaticRouter[]=['R1','R2','R3'];
export const StaticRouteDiagram=memo(function StaticRouteDiagram({run,phase,p}:{run:StaticRun;phase:number;p:number}){
 const frame=staticFrame(run,phase,p),requestNodes=run.outbound.nodes,backNodes=run.inbound?.nodes??[];
 return <>
  <rect x="14" y="10" width="1052" height="391" rx="23" fill="#f3f5e9"/>
  <rect x="26" y="20" width="1028" height="41" rx="13" fill="#e5eddf"/>
  <Label x={43} y={46} anchor="start" size={14} color="#347b66">请求：{STATIC_A+' → '+STATIC_B}</Label><Label x={1038} y={46} anchor="end" size={14} color="#a07a35">回复：{STATIC_B+' → '+STATIC_A}</Label>
  <rect x="34" y="76" width="198" height="31" rx="10" fill="#e4eddb"/><Label x={133} y={96} size={13}>A 网段 192.168.10.0/24</Label>
  <rect x="849" y="76" width="198" height="31" rx="10" fill="#e4eddb"/><Label x={948} y={96} size={13}>B 网段 192.168.30.0/24</Label>
  <Label x={415} y={132} size={13} color="#7e9075">10.0.12.0/30</Label><Label x={665} y={132} size={13} color="#7e9075">10.0.23.0/30</Label>
  <path d="M75 184H1005" stroke="#b8c8ae" strokeWidth="5" fill="none"/>
  {phase>=2&&<polyline points={requestNodes.map(node=>X[node]+',178').join(' ')} stroke="#4c9a77" strokeWidth="5" fill="none" opacity=".55"/>}
  {phase>=5&&run.inbound&&<polyline points={backNodes.map(node=>X[node]+',197').join(' ')} stroke="#c7a04e" strokeWidth="5" fill="none" opacity=".65"/>}
  <ArtSprite art="laptop" x={20} y={149} w={112} h={82}/><Label x={75} y={252} size={18}>小安 A</Label><Label x={75} y={273} size={12}>{STATIC_A}</Label><Label x={75} y={295} size={11}>网关 192.168.10.1</Label>
  <ArtSprite art="laptop" x={950} y={149} w={112} h={82}/><Label x={1005} y={252} size={18}>小白 B</Label><Label x={1005} y={273} size={12}>{STATIC_B}</Label><Label x={1005} y={295} size={11}>网关 192.168.30.1</Label>
  {routers.map(owner=><g key={owner}>
   <ArtSprite art="networkRouter" x={X[owner]-72} y={142} w={144} h={94}/><Label x={X[owner]} y={253} size={19}>{owner}</Label>
   <rect x={X[owner]-103} y="268" width="206" height="108" rx="12" fill="#fffdf4" stroke="#d5dec9"/><Label x={X[owner]} y={289} size={14}>{owner+' 的远端静态记录'}</Label>
   {STATIC_ROUTES.filter(row=>row.owner===owner).map((row,i)=>{const enabled=run.config[row.id as keyof typeof run.config],y=owner==='R2'?309+i*34:315;return <g key={row.id} data-static-route={row.id} opacity={enabled?1:.48}>
    <Label x={X[owner]-89} y={y} anchor="start" size={13} color={row.id.endsWith('out')?'#398367':'#a48442'}>{(row.id.endsWith('out')?'去 B ':'回 A ')+row.network+'/24'}</Label>
    <Label x={X[owner]-89} y={y+15} anchor="start" size={12}>{'→ '+row.via+' · '+(enabled?'已配置 ✓':'未配置')}</Label>
   </g>;})}
   {owner!=='R2'&&<Label x={X[owner]} y={360} size={12} color="#819471">{owner==='R1'?'回 A 网段使用直连 C':'去 B 网段使用直连 C'}</Label>}
  </g>)}
  {frame.stoppedAt&&<g data-static-stop={frame.stoppedAt}><circle cx={X[frame.stoppedAt]} cy="185" r="77" fill="none" stroke="#be7f64" strokeWidth="3" strokeDasharray="8 6"/><rect x="306" y="76" width="468" height="31" rx="11" fill="#f3dfd1"/><Label x={540} y={98} size={16} color="#9f674c">{'停在 '+frame.stoppedAt+'：缺少'+(run.outbound.delivered?'回程':'去程')+'路由'}</Label></g>}
  {frame.packet.length>0&&<g transform={'translate('+packetX(frame.packet,frame.progress)+' '+(frame.direction==='request'?178:197)+')'} data-static-packet={frame.direction}>
   <circle r="29" fill={frame.direction==='request'?'#83b18e':'#d8b366'} opacity=".2"/><ArtSprite art={frame.direction==='request'?'parcel':'envelope'} x={-25} y={-25} w={50} h={46}/>
   <rect x="-42" y="-43" width="84" height="21" rx="8" fill={frame.direction==='request'?'#4a8f6b':'#b28d43'}/><Label x={0} y={-28} size={12} color="white">{frame.direction==='request'?'请求 →':'← 回复'}</Label>
  </g>}
  {frame.requestAtB&&<g><ArtSprite art="studentB" x={976} y={310} w={57} h={53}/><Label x={1005} y={376} size={13} color="#388266">收到请求 ✓</Label></g>}
  {frame.replyAtA&&<g><ArtSprite art="studentA" x={47} y={310} w={57} h={53}/><Label x={75} y={376} size={13} color="#a7843c">收到回复 ✓</Label></g>}
  <rect x="218" y="382" width="646" height="18" rx="8" fill="#e4ebd9"/><Label x={540} y={395} size={11} color="#71835e">{'请求到 B：'+(frame.requestAtB?'已到达':'尚未到达')+'　｜　A 收到回复：'+(frame.replyAtA?'已收到':'尚未收到')+'　｜　只画本轮 Echo 请求与回复'}</Label>
 </>;
});
const direct=staticPreset('direct');
const storyRuns=[
 staticExchange(direct),staticExchange({...direct,'r1-out':true}),staticExchange(staticPreset('outbound')),
 staticExchange(staticPreset('outbound')),staticExchange(staticPreset('outbound')),staticExchange(staticPreset('middle-return')),
 staticExchange(STATIC_DEFAULT),staticExchange(STATIC_DEFAULT)
];
const storyPhase=[0,1,2,3,5,6,6,7];
export default function StaticRouteStoryScene({step,p}:SceneProps){return <StaticRouteDiagram run={storyRuns[step]} phase={storyPhase[step]} p={p}/>;}
