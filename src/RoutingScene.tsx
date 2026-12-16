import {memo} from 'react';
import StaticRouteStoryScene from './StaticRouteScene';
import RipStoryScene from './RipScene';
import RipCampusStoryScene from './RipCampusScene';
import OspfStoryScene from './OspfScene';
import {ArtSprite} from './StoryArt';
import {Label,mix} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {ROUTING_DEFAULT,routingLesson,routingPreset} from './routingModel';
import type {RoutingResult} from './routingModel';
type Point=[number,number];
const incoming:Point[]=[[99,229],[297,229]];
const routes:Record<string,Point[]>={'G0/1':[[297,229],[411,229],[411,93],[811,93],[811,146],[885,146]],'G0/2':[[297,229],[411,229],[411,341],[811,341],[811,308],[885,308]]};
function move(points:Point[],p:number):Point{const lengths=points.slice(1).map((v,i)=>Math.hypot(v[0]-points[i][0],v[1]-points[i][1]));let left=lengths.reduce((a,b)=>a+b,0)*Math.max(0,Math.min(1,p));for(let i=0;i<lengths.length;i++){if(left<=lengths[i])return [mix(points[i][0],points[i+1][0],left/lengths[i]),mix(points[i][1],points[i+1][1],left/lengths[i])];left-=lengths[i];}return points[points.length-1];}
function Packet({points,p,label}:{points:Point[];p:number;label:string}){const [x,y]=move(points,p);return <g transform={'translate('+x+' '+y+')'} data-routing-packet="data"><circle r="26" fill="#caab68" opacity=".13"/><ArtSprite art="parcel" x={-21} y={-21} w={42} h={42}/><rect x="-46" y="-35" width="92" height="20" rx="8" fill="#9b7b39"/><Label x={0} y={-21} size={11} color="white">{label}</Label></g>;}
export const RoutingDiagram=memo(function RoutingDiagram({result,phase,p}:{result:RoutingResult;phase:number;p:number}){
 const selected=result.selected,port=selected?.port,matched=result.status==='matched',showChoice=phase>=5&&matched,focus=phase>=2&&phase<=4?phase-2:-1,revealed=phase<2?0:phase>4?3:phase-1,activePath=port?routes[port]:null;
 return <>
  <rect x="16" y="13" width="1048" height="390" rx="23" fill="#f3f5e9"/><rect x="27" y="20" width="1026" height="43" rx="15" fill="#e5eddf"/>
  <ArtSprite art="studentA" x={36} y={14} w={55} h={52}/><Label x={107} y={48} anchor="start" size={17}>目的 IP：{result.destinationText||'等待输入'}</Label><Label x={781} y={48} size={16}>只观察 R1 这一个路口的选择</Label>
  <g fill="none" stroke="#b6c7af" strokeWidth="5" strokeLinecap="round"><path d="M131 229H237"/>{Object.entries(routes).map(([key,path])=><polyline key={key} points={path.map(pt=>pt.join(',')).join(' ')}/>)}</g>
  {showChoice&&activePath&&<polyline points={activePath.map(pt=>pt.join(',')).join(' ')} stroke="#39816d" strokeWidth="6" fill="none" opacity={.5+p*.45} strokeLinejoin="round"/>}
  <ArtSprite art="laptop" x={35} y={183} w={113} h={85}/><Label x={91} y={289} size={15}>小安的电脑 A</Label><Label x={91} y={310} size={12}>172.16.1.10</Label>
  <ArtSprite art="networkRouter" x={220} y={174} w={161} h={107}/><Label x={298} y={310} size={19}>路由器 R1</Label><Label x={298} y={333} size={12}>{phase>=6&&matched?'按选中记录交给邻居':phase>=5&&!matched?'本例没有正常送出':'已收到，正在查表'}</Label>
  <ArtSprite art="networkRouter" x={816} y={106} w={143} h={95}/><Label x={885} y={225} size={17} color={showChoice&&port==='G0/1'?'#27745b':'#5f765c'}>邻居 R2 · 10.0.12.2</Label>
  <ArtSprite art="networkRouter" x={816} y={265} w={143} h={95}/><Label x={885} y={383} size={17} color={showChoice&&port==='G0/2'?'#27745b':'#5f765c'}>邻居 R3 · 10.0.13.2</Label>
  <Label x={648} y={82} size={13} color="#829273">G0/1 · 10.0.12.0/30</Label><Label x={648} y={363} size={13} color="#829273">G0/2 · 10.0.13.0/30</Label>
  <rect x="444" y="117" width="350" height="192" rx="16" fill="#fffdf5" stroke="#d7dfca"/><Label x={619} y={141} size={16}>R1 的远端转发表项（节选）</Label>
  {result.rows.map((row,i)=>{const y=155+i*48,chosen=showChoice&&row.id===selected!.id,seen=i<revealed,usable=result.status!=='outside'&&result.status!=='invalid';return <g key={row.id} opacity={row.enabled?1:.4} data-routing-row={row.id}>
   <rect x="452" y={y} width="334" height="43" rx="9" fill={chosen?'#daeddd':focus===i?'#f5ebcf':'#f1f3e9'} stroke={chosen?'#5b9870':focus===i?'#ccb36e':'none'} strokeWidth="2"/>
   <Label x={465} y={y+18} anchor="start" size={15}>{row.network+'/'+row.prefix}</Label><Label x={465} y={y+35} anchor="start" size={11} color="#849276">{row.via+' · '+row.port}</Label>
   <Label x={774} y={y+26} anchor="end" size={14} color={chosen?'#287755':'#9c854c'}>{!row.enabled?'已移除':chosen?'选中 ✓':!usable?'略过':!seen?'待比较':row.matches?'匹配':'不匹配'}</Label>
  </g>;})}
  {phase===0&&result.status!=='invalid'&&result.status!=='outside'&&<Packet points={incoming} p={p} label="去远端的数据"/>}
  {phase>=1&&phase<6&&<g><ArtSprite art="envelope" x={255} y={117} w={87} h={57}/><Label x={298} y={103} size={14} color="#9a7c3e">最终目的地址</Label><Label x={298} y={122} size={13}>{result.destinationText}</Label></g>}
  {phase>=6&&matched&&activePath&&<Packet points={activePath} p={p} label={selected!.prefix===0?'默认出口':'发给下一跳'}/>}
  {phase>=5&&!matched&&<g><rect x="178" y="101" width="220" height="61" rx="13" fill="#f5e2d7"/><Label x={288} y={127} size={17} color="#a06b4e">{result.status==='none'?'没有可用匹配':'先检查输入或范围'}</Label><Label x={288} y={148} size={12} color="#a06b4e">本例不展示正常送出</Label></g>}
  <rect x="31" y="379" width="752" height="19" rx="8" fill="#e1e9d8"/><Label x={407} y={393} size={12} color="#697f60">{showChoice?'选中 '+selected!.network+'/'+selected!.prefix+' → '+selected!.via+'；后续网络未展开':'逐行亮起仅为教学讲解，不表示真实硬件逐行执行'}</Label>
 </>;
});
const storyDefault=routingLesson(ROUTING_DEFAULT),storyExternal=routingLesson(routingPreset('default'));
export default function RoutingStoryScene(props:SceneProps){return props.id==='ospf'?<OspfStoryScene {...props}/>:props.id==='rip-campus'?<RipCampusStoryScene {...props}/>:props.id==='rip'?<RipStoryScene {...props}/>:props.id==='static'?<StaticRouteStoryScene {...props}/>:<RoutingDiagram result={props.step===7?storyExternal:storyDefault} phase={props.step} p={props.p}/>;}
