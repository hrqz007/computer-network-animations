import {memo} from 'react';
import {ArtSprite} from './StoryArt';
import {Label,mix} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {endpointText} from './natModel';
import {STATIC_NAT_DEFAULT,STATIC_NAT_IP,staticNatExchange,staticNatFrame} from './staticNatModel';
import type {StaticNatNode,StaticNatRun} from './staticNatModel';
const XY:Record<StaticNatNode,[number,number]>={Server:[105,223],S1:[300,223],R1:[520,223],ISP:[760,223],Client:[985,223]};
function along(path:StaticNatNode[],p:number):[number,number]{
 if(path.length===1||p>=1)return XY[path[path.length-1]];
 const scaled=Math.max(0,p)*(path.length-1),i=Math.floor(scaled),a=XY[path[i]],b=XY[path[i+1]];
 return [mix(a[0],b[0],scaled-i),mix(a[1],b[1],scaled-i)];
}
export const StaticNatDiagram=memo(function StaticNatDiagram({run,phase,p}:{run:StaticNatRun;phase:number;p:number}){
 const frame=staticNatFrame(run,phase,p),header=frame.header,request=frame.direction==='request',point=frame.path.length?along(frame.path,frame.halted?1:frame.progress):null;
 const rewrite=!frame.halted&&(phase===7||phase===12),changed=phase===7?frame.destinationChanged:frame.sourceChanged;
 const bottom=frame.halted?run.outcome==='no-isp-route'?'缺少公开地址的路由 → 请求未到 R1':run.outcome==='untranslated'?'未执行转换 · 到此暂停追踪，后续路由不展开':'缺少返回路由 → 回复未送回客户':phase===7?'只换目的 IP：'+STATIC_NAT_IP.public+' → '+STATIC_NAT_IP.server:phase===12?'只换源 IP：'+STATIC_NAT_IP.server+' → '+STATIC_NAT_IP.public:phase===4?'ISP 路由：192.0.2.100/32 → 下一跳 198.51.100.2':phase===11?'R1 默认路由：0.0.0.0/0 → 下一跳 198.51.100.1':phase<2?'预先配置的固定地址对应；不是随访问临时登记':'本例仅改服务器的 IP 表示 · TCP 52000 与 80 保留';
 return <>
  <rect x="12" y="10" width="1056" height="389" rx="22" fill="#f5f5e9"/>
  <rect x="20" y="121" width="416" height="197" rx="17" fill="#e7efde"/><rect x="442" y="121" width="618" height="197" rx="17" fill="#f5edda"/>
  <rect x="25" y="22" width="1030" height="87" rx="14" fill="#fffdf6" stroke="#d5dfc8"/>
  <Label x={46} y={45} anchor="start" size={13} color="#8a9270">{header?(request?'当前请求 · 端点字段':'当前回复 · 端点字段'):'先认地址，稍后再发送请求'}</Label>
  {header?<>
   <rect x="36" y="53" width="447" height="45" rx="10" fill={frame.sourceChanged?'#dcebd6':'#f1f3e9'} stroke={rewrite&&phase===12?'#619a70':'none'} strokeWidth="2"/>
   <rect x="586" y="53" width="457" height="45" rx="10" fill={frame.destinationChanged&&request?'#dcebd6':'#f3eedc'} stroke={rewrite&&phase===7?'#619a70':'none'} strokeWidth="2"/>
   <Label x={49} y={81} anchor="start" size={12} color="#7e8e68">源</Label><Label x={91} y={82} anchor="start" size={20} color={frame.sourceChanged?'#327354':'#627a58'}>{endpointText(header.source)}</Label>
   <Label x={533} y={85} size={28} color="#8ca171">→</Label><Label x={600} y={81} anchor="start" size={12} color="#8e8964">目的</Label><Label x={656} y={82} anchor="start" size={20} color={frame.destinationChanged&&request?'#327354':'#9b7a3f'}>{endpointText(header.destination)}</Label>
  </>:<><Label x={54} y={84} anchor="start" size={21} color="#4b7e5d">内部：192.168.10.100</Label><Label x={533} y={84} size={25} color="#8ca171">↔</Label><Label x={650} y={84} anchor="start" size={21} color="#a08043">公开：192.0.2.100</Label></>}
  <Label x={146} y={145} size={12} color="#839570">学校内网 · 192.168.10.0/24</Label><Label x={875} y={145} size={12} color="#9a8c62">隔离实验的外网一侧</Label>
  <path d="M105 223H985" fill="none" stroke="#b5c8a9" strokeWidth="5"/>
  {(phase===5||phase===8||phase===10||phase===13)&&!frame.halted&&<path d={phase===5?'M760 223H520':phase===8?'M520 223H105':phase===10?'M105 223H520':'M520 223H985'} fill="none" stroke={request?'#73a77a':'#c4a458'} strokeWidth="5" strokeDasharray="9 7" opacity=".75"/>}
  <ArtSprite art="server" x={58} y={166} w={94} h={111}/><Label x={105} y={294} size={17}>内网服务器</Label><Label x={105} y={313} size={11}>192.168.10.100:80</Label>
  <ArtSprite art="switch" x={235} y={180} w={130} h={90}/><Label x={300} y={294} size={17}>交换机 S1</Label><Label x={300} y={313} size={11}>不改 IP / 不做 NAT</Label>
  <circle cx="520" cy="221" r={68+(rewrite?Math.sin(frame.progress*Math.PI)*7:0)} fill="#d5e4c9" opacity=".8"/><ArtSprite art="networkRouter" x={455} y={166} w={130} h={110}/><Label x={520} y={294} size={17}>边界 R1</Label><Label x={520} y={313} size={11}>内 .1　|　外 198.51.100.2</Label>
  <Label x={407} y={180} size={11} color="#6a8b66">inside</Label><Label x={630} y={180} size={11} color="#a88e51">outside</Label>
  <ArtSprite art="networkRouter" x={698} y={180} w={124} h={90}/><Label x={760} y={294} size={17}>ISP 路由器</Label><Label x={760} y={313} size={11}>客户网关 203.0.113.1</Label>
  <ArtSprite art="laptop" x={934} y={180} w={102} h={83}/><Label x={985} y={294} size={17}>外网电脑</Label><Label x={985} y={313} size={11}>203.0.113.10</Label>
  {point&&<g data-static-nat-packet={frame.direction} transform={'translate('+point[0]+' '+point[1]+')'}><circle r="29" fill={request?'#72a87e':'#d3b36b'} opacity=".26"/><ArtSprite art={request?'parcel':'envelope'} x={-24} y={-24} w={48} h={48}/><rect x="-40" y="-45" width="80" height="21" rx="8" fill={request?'#5b946e':'#b3954b'}/><Label x={0} y={-30} size={12} color="white">{request?'访问请求':'服务器回复'}</Label></g>}
  {frame.halted&&run.stopNode&&<g data-static-nat-stop={run.outcome}><circle cx={XY[run.stopNode][0]} cy="223" r="75" fill="none" stroke="#bd8d65" strokeWidth="3" strokeDasharray="7 6"/><rect x="342" y="119" width="395" height="30" rx="10" fill="#f2dfc7"/><Label x={540} y={140} size={14} color="#9f7047">{run.outcome==='untranslated'?'无匹配，暂停转换追踪':'本方向缺少可用路由'}</Label></g>}
  <rect x="25" y="331" width="1030" height="57" rx="12" fill={frame.halted?'#f5e5ce':'#fffdf4'} stroke="#d6dfc8"/>
  <Label x={45} y={352} anchor="start" size={12} color="#89946f">R1 固定映射</Label><Label x={193} y={352} anchor="start" size={15} color={frame.mappingVisible?'#467a56':'#a68c5c'}>{frame.mappingVisible?'192.168.10.100  ↔  192.0.2.100':phase===0?'下一步由管理员预先配置':'本轮没有匹配的静态记录'}</Label>
  <Label x={540} y={376} size={15} color={frame.halted?'#a07649':rewrite?'#387950':'#7f8f68'}>{bottom}</Label>
  {rewrite&&<g data-static-nat-rewrite={changed?'after':'before'}><rect x="773" y="334" width="263" height="22" rx="8" fill={changed?'#d9ead0':'#f1e8cb'}/><Label x={905} y={350} size={12} color={changed?'#437a51':'#9f8950'}>{changed?'标签已换好 · 端口保留':'正在对照映射，准备换标签'}</Label></g>}
 </>;
});
const normal=staticNatExchange(STATIC_NAT_DEFAULT);
export default function StaticNatStoryScene({step,p}:SceneProps){return <StaticNatDiagram run={normal} phase={step} p={p}/>;}
