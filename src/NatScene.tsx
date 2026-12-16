import {memo} from 'react';
import StaticNatStoryScene from './StaticNatScene';
import DynamicNatStoryScene from './DynamicNatScene';
import {ArtSprite} from './StoryArt';
import {Label,mix} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {NAT_DEFAULT,NAT_PUBLIC,NAT_SERVER,natExchange,natFrame,natPreset,endpointText} from './natModel';
import type {NatNode,NatRun} from './natModel';
const XY:Record<NatNode,[number,number]>={A:[75,103],B:[75,300],S1:[275,205],R1:[510,205],ISP:[755,205],Server:[990,205]};
function along(nodes:NatNode[],p:number):[number,number]{
 if(nodes.length===1||p>=1)return XY[nodes[nodes.length-1]];
 const scaled=Math.max(0,p)*(nodes.length-1),i=Math.floor(scaled),a=XY[nodes[i]],b=XY[nodes[i+1]];
 return [mix(a[0],b[0],scaled-i),mix(a[1],b[1],scaled-i)];
}
export const NatDiagram=memo(function NatDiagram({run,phase,p}:{run:NatRun;phase:number;p:number}){
 const frame=natFrame(run,phase,p),header=frame.header,point=frame.packet.length?along(frame.packet,p):null,outbound=frame.direction==='outbound',sourceChanged=header?.source.ip===NAT_PUBLIC,destinationRestored=frame.reverseReady;
 return <>
  <rect x="14" y="11" width="1052" height="389" rx="23" fill="#f3f5e9"/><rect x="23" y="20" width="393" height="375" rx="17" fill="#e8efdd"/><rect x="434" y="20" width="623" height="375" rx="17" fill="#f8f5e8"/>
  <Label x={151} y={43} size={13} color="#72886a">私有 LAN · 192.168.10.0/24</Label>
  <rect x="320" y="24" width="721" height="106" rx="15" fill="#fffdf5" stroke="#d9dfcb"/><Label x={342} y={48} anchor="start" size={14}>当前链路上的 TCP 报文端点（简化）</Label>
  {header?<><Label x={345} y={75} anchor="start" size={12} color="#87936f">源 IP : TCP 端口</Label><Label x={760} y={75} anchor="start" size={12} color="#87936f">目的 IP : TCP 端口</Label><Label x={345} y={101} anchor="start" size={19} color={sourceChanged?'#ad853e':'#327c65'}>{endpointText(header.source)}</Label><Label x={697} y={100} size={26} color="#94a27a">→</Label><Label x={760} y={101} anchor="start" size={19} color={destinationRestored?'#327c65':'#ad853e'}>{endpointText(header.destination)}</Label></>:<Label x={680} y={94} size={16} color="#9c8150">本阶段没有可继续传送的回包</Label>}
  <g stroke="#b2c6a7" strokeWidth="5" fill="none" strokeLinejoin="round"><path d="M75 103L275 205L510 205H990"/><path d="M75 300L275 205"/></g>
  <Label x={397} y={177} size={12} color="#7e9472">inside · G0/0</Label><Label x={635} y={177} size={12} color="#9d8a55">outside · G0/1</Label>
  <ArtSprite art="laptop" x={21} y={67} w={108} h={79}/><Label x={75} y={166} size={17}>小安 A</Label><Label x={75} y={185} size={11}>{'192.168.10.10:'+run.config.portA}</Label>
  <ArtSprite art="laptop" x={21} y={264} w={108} h={79}/><Label x={75} y={363} size={17}>小白 B</Label><Label x={75} y={383} size={11}>{'192.168.10.20:'+run.config.portB}</Label>
  <ArtSprite art="switch" x={204} y={159} w={142} h={95}/><Label x={275} y={273} size={17}>交换机 S1</Label><Label x={275} y={294} size={12}>这里不改 IP 与端口</Label>
  <circle cx="510" cy="207" r={70+(phase===6?Math.sin(p*Math.PI)*5:0)} fill="#dfe8d2" opacity=".6"/><ArtSprite art="networkRouter" x={444} y={148} w={132} h={112}/><Label x={510} y={278} size={18}>边界 R1 · PAT</Label><Label x={510} y={299} size={12}>{run.config.enabled?'外网 '+NAT_PUBLIC:'当前未启用 PAT'}</Label>
  <ArtSprite art="networkRouter" x={688} y={161} w={134} h={92}/><Label x={755} y={278} size={17}>ISP 路由器</Label><Label x={755} y={299} size={11}>无回私有 LAN 的路由</Label>
  <ArtSprite art="server" x={940} y={149} w={100} h={111}/><Label x={990} y={278} size={17}>外部服务器</Label><Label x={990} y={299} size={12}>{endpointText(NAT_SERVER)}</Label>
  {point&&<g data-nat-packet={outbound?'outbound':'inbound'} transform={'translate('+point[0]+' '+point[1]+')'}><circle r="29" fill={outbound?'#76ab83':'#d2b36a'} opacity=".22"/><ArtSprite art={outbound?'parcel':'envelope'} x={-23} y={-23} w={46} h={46}/><rect x="-40" y="-42" width="80" height="22" rx="8" fill={outbound?'#4f8d68':'#b08f45'}/><Label x={0} y={-26} size={12} color="white">{outbound?(phase>=3?'B':'A')+' 访问':'回给 '+run.config.replyTo}</Label></g>}
  {frame.stop&&<g data-nat-stop={frame.stop}><circle cx={XY[frame.stop][0]} cy={XY[frame.stop][1]} r="77" fill="none" stroke="#be8a65" strokeWidth="3" strokeDasharray="7 6"/><rect x="344" y="136" width="661" height="27" rx="10" fill="#f1dfcd"/><Label x={674} y={155} size={13} color="#9f704b">{frame.stop==='ISP'?'回包停在 ISP：缺少去私有 LAN 的路由':run.outcome==='no-request'||phase===4&&!run.flows[1].outgoing?'B 没有获得教学转换名额，未送到服务器':'回包到 R1，但找不到本例需要的 B 映射'}</Label></g>}
  <rect x="318" y="323" width="722" height="65" rx="12" fill="#fffdf4" stroke="#d9dfca"/><Label x={332} y={342} anchor="start" size={12} color="#8b936c">R1 此刻的动态记录 · TCP</Label>
  {frame.bindings.length?frame.bindings.map((row,i)=><g key={row.client} data-nat-mini-binding={row.client}><Label x={332} y={361+i*19} anchor="start" size={13} color={row.client==='A'?'#407d66':'#a78340'}>{row.client+'　'+endpointText(row.inside)+'　↔　'+endpointText(row.outside)}</Label><Label x={1024} y={361+i*19} anchor="end" size={12} color="#8b9674">对端 :80</Label></g>):<Label x={680} y={369} size={14} color="#9b946f">此刻尚无动态转换记录</Label>}
 </>;
});
const normal=natExchange(NAT_DEFAULT),removed=natExchange(natPreset('removed'));
const phases=[0,1,3,4,5,6,7,6];
export default function NatStoryScene(props:SceneProps){return props.id==='dynamic'?<DynamicNatStoryScene {...props}/>:props.id==='static'?<StaticNatStoryScene {...props}/>:<NatDiagram run={props.step===7?removed:normal} phase={phases[props.step]} p={props.p}/>;}
