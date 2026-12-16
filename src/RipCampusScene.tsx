import {memo} from 'react';
import {ArtSprite} from './StoryArt';
import {Label,mix} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {CAMPUS_DEFAULT,CAMPUS_LINKS,CAMPUS_ROUTERS,CAMPUS_TARGET,campusRun,campusFrame,campusNeighbors,campusCandidates} from './ripCampusModel';
import type {CampusNode,CampusRun,CampusState,CampusRouter} from './ripCampusModel';
const XY:Record<CampusNode,[number,number]>={A:[65,255],R1:[225,255],R2:[490,145],R3:[420,365],R4:[650,365],R5:[820,255],B:[1000,255],C:[420,480]};
function along(nodes:CampusNode[],p:number):[number,number]{
 if(nodes.length===1||p>=1)return XY[nodes[nodes.length-1]];
 const lengths=nodes.slice(1).map((node,i)=>Math.hypot(XY[node][0]-XY[nodes[i]][0],XY[node][1]-XY[nodes[i]][1]));let left=lengths.reduce((a,b)=>a+b,0)*Math.max(0,p);
 for(let i=0;i<lengths.length;i++){if(left<=lengths[i])return [mix(XY[nodes[i]][0],XY[nodes[i+1]][0],left/lengths[i]),mix(XY[nodes[i]][1],XY[nodes[i+1]][1],left/lengths[i])];left-=lengths[i];}return XY[nodes[nodes.length-1]];
}
const edge=(nodes:CampusNode[],a:CampusNode,b:CampusNode)=>nodes.some((node,i)=>i<nodes.length-1&&(node===a&&nodes[i+1]===b||node===b&&nodes[i+1]===a));
export const CampusDiagram=memo(function CampusDiagram({run,phase,p,selected='R1',onSelect,inspection}:{run:CampusRun;phase:number;p:number;selected?:CampusRouter;onSelect?:(id:CampusRouter)=>void;inspection?:{state:CampusState;label:string}|null}){
 const frame=campusFrame(run,phase,p),state=inspection?.state??frame.state,packet=inspection?[]:frame.packet,row=state.tables[selected].find(entry=>entry.network===CAMPUS_TARGET),sending=[3,5,14,15,16,22].includes(phase)&&!inspection;
 const updates=sending?CAMPUS_ROUTERS.flatMap(owner=>campusNeighbors(state,owner).filter(n=>phase===3?owner==='R5':phase===5?(owner==='R2'&&n.id==='R1'||owner==='R4'&&n.id==='R3'):true).map(n=>({from:owner,to:n.id}))):[];
 const packetP=phase===23?(frame.progress===1?1:frame.progress<.5?frame.progress*2:(frame.progress-.5)*2):frame.progress,point=packet.length?along(packet,packetP):null;
 const status=inspection?.label??(phase<9?'先交换信息、学习路由':phase<12?'正常路径验证':phase<18?'链路变化与逐轮更新':phase<21?'用新请求验证当前路径':'恢复与重新学习');
 return <>
  <rect x="10" y="9" width="1060" height="503" rx="22" fill="#f3f5e9"/><rect x="22" y="20" width="1036" height="56" rx="13" fill="#fffdf5" stroke="#d7dfca"/>
  <Label x={42} y={43} anchor="start" size={16} color="#4d815a">{status}</Label><Label x={42} y={64} anchor="start" size={12} color="#8a9672">主动画：A ↔ 服务器 B · 蓝色信息卡学路，绿色请求 / 金色回复按表走；虚线 × 表示断开</Label>
  <Label x={1038} y={43} anchor="end" size={13} color="#9b8950">{selected+' 看 B 网段'}</Label><Label x={1038} y={64} anchor="end" size={14} color={row?.hops===16?'#b27c58':'#6c915e'}>{!row?'尚未学到':row.kind==='C'?'C · 直连':row.hops===16?'16 · 不可达':row.hops+' 跳 → '+row.via}</Label>
  <path d="M65 255H225M820 255H1000M420 365V480" fill="none" stroke="#c2cfb5" strokeWidth="4"/>
  {CAMPUS_LINKS.map(link=>{const [ax,ay]=XY[link.a],[bx,by]=XY[link.b],down=state.down.includes(link.id),active=edge(packet,link.a,link.b),chosen=!packet.length&&row&&row.hops<16&&((selected===link.a&&row.via===link.b)||(selected===link.b&&row.via===link.a));return <g key={link.id} data-campus-link={link.id} data-down={String(down)}>
   <path d={'M'+ax+' '+ay+'L'+bx+' '+by} fill="none" stroke={down?'#c28c72':active?(frame.direction==='reply'?'#c6a253':'#6a9d75'):chosen?'#8cae77':'#bcccad'} strokeWidth={active||chosen?6:4} strokeDasharray={down?'8 7':undefined}/>
   {down&&<g transform={'translate('+((ax+bx)/2)+' '+((ay+by)/2)+')'}><circle r="15" fill="#f7eddf"/><path d="M-6-6L6 6M6-6L-6 6" stroke="#ba7d5e" strokeWidth="3"/><title>{link.a+"—"+link.b+" 链路断开"}</title></g>}
  </g>;})}
  <Label x={334} y={178} size={11} color="#8b9a75">10.0.12.0/30</Label><Label x={671} y={175} size={11} color="#8b9a75">10.0.25.0/30</Label><Label x={278} y={354} size={11} color="#8b9a75">10.0.13.0/30</Label><Label x={538} y={349} size={11} color="#8b9a75">10.0.34.0/30</Label><Label x={788} y={356} size={11} color="#8b9a75">10.0.45.0/30</Label>
  {phase===7&&!inspection&&<g data-campus-comparison="R1" pointerEvents="none"><rect x="354" y="217" width="346" height="78" rx="13" fill="#fffdf5" stroke="#d4dfc6"/><Label x={527} y={239} size={14} color="#587e57">R1 到 B：比较两位邻居</Label>{campusCandidates(state,'R1',CAMPUS_TARGET).map((candidate,i)=><g key={candidate.id}><rect x={365+i*166} y="249" width="158" height="32" rx="9" fill={candidate.id==='R2'?'#dfecd6':'#f2edd9'}/><Label x={444+i*166} y={270} size={14} color={candidate.id==='R2'?'#4b7753':'#9a8653'}>{candidate.id+'：'+candidate.known+' + 1 = '+candidate.candidate+' 跳'}</Label></g>)}</g>}
  {CAMPUS_ROUTERS.map(owner=>{const [x,y]=XY[owner],route=state.tables[owner].find(entry=>entry.network===CAMPUS_TARGET),color=route?.hops===16?'#b27b55':route?'#57865e':'#9b946e';return <g key={owner} data-campus-switch={owner} role={onSelect?'button':undefined} tabIndex={onSelect?0:undefined} aria-label={onSelect?'查看 '+owner+' 的学习记录':undefined} onClick={()=>onSelect?.(owner)} onKeyDown={e=>{if(onSelect&&(e.key==='Enter'||e.key===' ')){e.preventDefault();onSelect(owner);}}} className={onSelect?'campus-switch':''}>
   {selected===owner&&<ellipse cx={x} cy={y+7} rx="77" ry="64" fill="#dce8d1" opacity=".65"/>}
   <rect x={x-85} y={y-61} width="170" height="25" rx="9" fill={route?.hops===16?'#f2dfca':'#fffdf4'} stroke="#d1dfc2"/><Label x={x} y={y-44} size={12} color={color}>{'B 网：'+(!route?'尚未学到':route.kind==='C'?'C · 直连':route.hops===16?'16 · 不可达':route.hops+' 跳，经 '+route.via)}</Label>
   <ArtSprite art="networkRouter" x={x-62} y={y-31} w={124} h={85}/><Label x={x} y={y+67} size={17} color="#4e7654">{owner+' · 路由器'}</Label>
  </g>;})}
  <ArtSprite art="laptop" x={19} y={220} w={92} h={73}/><Label x={65} y={313} size={15}>教学楼 A</Label><Label x={65} y={331} size={10}>192.168.10.10</Label>
  <ArtSprite art="server" x={955} y={207} w={90} h={106}/><Label x={1000} y={334} size={15}>服务器 B</Label><Label x={1000} y={352} size={10}>192.168.50.100</Label>
  <ArtSprite art="laptop" x={375} y={445} w={90} h={66}/><Label x={480} y={478} anchor="start" size={14}>实验楼 C · 192.168.30.30</Label><Label x={480} y={498} anchor="start" size={11} color="#889672">三个业务网段都参与学习；互联口各在独立 /30 子网</Label>
  {updates.map((update,i)=>{const a=XY[update.from],b=XY[update.to],direction=update.from<update.to?1:-1,x=mix(a[0],b[0],frame.progress),y=mix(a[1],b[1],frame.progress)+direction*9;return <g pointerEvents="none" key={update.from+update.to} data-campus-update={update.from+'-'+update.to} transform={'translate('+x+' '+y+')'} opacity={.85+(i%2)*.1}><circle r="23" fill="#90b4c6" opacity=".18"/><ArtSprite art="notebook" x={-17} y={-21} w={34} h={42}/></g>;})}
  {point&&<g pointerEvents="none" data-campus-packet={frame.direction} transform={'translate('+point[0]+' '+point[1]+')'}><circle r="26" fill={frame.direction==='reply'?'#c8a658':'#7ca384'} opacity=".23"/><ArtSprite art={frame.direction==='reply'?'envelope':'parcel'} x={-22} y={-22} w={44} h={44}/><rect x="-35" y="-40" width="70" height="20" rx="8" fill={frame.direction==='reply'?'#b59b52':'#608f6d'}/><Label x={0} y={-26} size={11} color="white">{phase===13?'立即试发':frame.direction==='reply'?'用户回复':'用户请求'}</Label></g>}
  {!inspection&&frame.stop&&<g pointerEvents="none" data-campus-stop={frame.stop}><circle cx={XY[frame.stop][0]} cy={XY[frame.stop][1]+5} r="72" fill="none" stroke="#bd855e" strokeWidth="3" strokeDasharray="8 6"/><rect x="25" y="87" width="300" height="30" rx="10" fill="#f2e0c9"/><Label x={175} y={107} size={13} color="#a7754d">{frame.stop+' 此刻无法继续交付'}</Label></g>}
 </>;
});
const normal=campusRun(CAMPUS_DEFAULT);
export default function RipCampusStoryScene({step,p}:SceneProps){return <CampusDiagram run={normal} phase={step} p={p}/>;}
