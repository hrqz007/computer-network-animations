import {memo} from 'react';
import {ArtSprite} from './StoryArt';
import {Label} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {dhcpRelayRun,dhcpRelayFrame,RELAY_CLIENTS,RELAY_SERVER,relayGateway} from './dhcpRelayModel';
import type {RelayNode,RelayRun} from './dhcpRelayModel';
const points:Record<RelayNode,{x:number;y:number}>={a:{x:190,y:174},b:{x:190,y:351},peer10:{x:331,y:181},peer20:{x:331,y:358},v10:{x:530,y:184},v20:{x:530,y:354},server:{x:994,y:251}};
const colors={a:'#367da0',b:'#b07638'};
function point(from:RelayNode,to:RelayNode,p:number){
 const a=points[from],b=points[to];
 const path=from==='server'?[a,{x:720,y:251},{x:650,y:b.y},b]:to==='server'?[a,{x:650,y:a.y},{x:720,y:251},b]:[a,{x:(a.x+b.x)/2,y:a.y-30},b];
 const t=Math.min(.999999,Math.max(0,p))*(path.length-1),i=Math.floor(t),f=t-i;
 return {x:path[i].x+(path[i+1].x-path[i].x)*f,y:path[i].y+(path[i+1].y-path[i].y)*f};
}
export const DhcpRelayDiagram=memo(function DhcpRelayDiagram({run,index,p}:{run:RelayRun;index:number;p:number}){
 const {step:s,state:v,packet}=dhcpRelayFrame(run,index,p),q=Math.max(0,Math.min(1,p)),client=packet?.client??v.focus,c=RELAY_CLIENTS[client],color=colors[client];
 const targets=s.targets??(s.to?[s.to]:[]),travel=s.motion==='unicast'||s.motion==='broadcast';
 return <g className="relay-theater" data-relay-scene={s.key} data-relay-progress={q.toFixed(3)}>
 <rect width="1200" height="790" rx="24" fill="#f4f2e6"/>
 <rect x="24" y="18" width="1152" height="61" rx="16" fill="#e0e8d7"/><Label x={45} y={44} anchor="start" size={18}>校园地址代办处</Label><Label x={45} y={65} anchor="start" size={13}>{s.chapter} · 第 {index+1} / {run.steps.length} 幕</Label>
 {['发现 D','提供 O','请求 R','确认 A'].map((name,i)=><g key={name} opacity={packet&&['DISCOVER','OFFER','REQUEST','ACK'][i]!==packet.kind?0.48:1}><rect x={690+i*117} y="31" width="106" height="33" rx="15" fill={packet?.kind===['DISCOVER','OFFER','REQUEST','ACK'][i]?color:'#fffdf3'}/><Label x={743+i*117} y={53} size={15} color={packet?.kind===['DISCOVER','OFFER','REQUEST','ACK'][i]?'#fff':'#405b52'}>{name}</Label></g>)}
 {(['a','b'] as const).map((id,i)=>{const pc=RELAY_CLIENTS[id],y=98+i*177;return <g key={id}>
 <rect x="24" y={y} width="390" height="150" rx="20" fill={i?'#f1e5d0':'#e3edf0'} stroke={colors[id]} strokeWidth="1.3"/>
 <Label x={44} y={y+25} anchor="start" size={17} color={colors[id]}>VLAN{pc.vlan} · {i?'二班':'一班'}的广播范围</Label>
 <ArtSprite art={id==='a'?'studentA':'studentB'} x={36} y={y+32} w={81} h={90}/><ArtSprite art="laptop" x={126} y={y+30} w={116} h={79}/><ArtSprite art="laptop" x={287} y={y+48} w={67} h={48}/>
 <Label x={183} y={y+133} size={15}>{pc.name} · {v.clients[id].phase}</Label><Label x={328} y={y+117} size={12}>同班其他电脑</Label>
 </g>;})}
 <rect x="435" y="98" width="366" height="327" rx="24" fill="#e5eadb" stroke="#9bafa0"/>
 <Label x={618} y={126} size={17}>一台三层交换机 MLS1 · L3</Label>
 <path d="M414 184H461M414 354H461M600 184H648V251H838M600 354H648V251" stroke="#8ca797" strokeWidth="5" fill="none"/>
 <ArtSprite art="switch" x={611} y={229} w={166} h={108}/><rect x="708" y="306" width="52" height="28" rx="12" fill="#386a58"/><Label x={734} y={326} size={17} color="#fff">L3</Label>
 <Label x={706} y={360} size={13}>交换 + 路由 + 中继</Label><Label x={706} y={381} size={12}>{v.config.routing?'ip routing 已开启':'ip routing 未开启'}</Label>
 <path d="M716 205V251" stroke="#8ca797" strokeWidth="3"/><rect x="650" y="149" width="133" height="55" rx="11" fill="#fffaf0" stroke="#8d9e80"/><Label x={716} y={171} size={14}>SVI30 · 逻辑接口</Label><Label x={716} y={192} size={13}>192.168.30.1</Label>
 {([10,20] as const).map((vlan,i)=><g key={vlan}>
 <rect x="452" y={145+i*170} width="153" height="78" rx="12" fill="#fffaf0" stroke={i?colors.b:colors.a} strokeWidth="2"/>
 <Label x={529} y={166+i*170} size={16}>SVI{vlan} · 逻辑接口</Label><Label x={529} y={187+i*170} size={13}>{relayGateway(vlan)}</Label>
 <Label x={529} y={208+i*170} size={12} color={v.config.helpers[vlan]===RELAY_SERVER?'#28765c':'#a55745'}>{v.config.helpers[vlan]?`helper → ${v.config.helpers[vlan]?.split('.').slice(-2).join('.')}`:'尚未配置 helper'}</Label></g>)}
 <Label x={618} y={413} size={12}>窗口是 SVI；不是三台独立设备</Label>
 <rect x="820" y="98" width="356" height="327" rx="24" fill="#eee8d9" stroke="#c5bda9"/>
 <Label x={998} y={126} size={17}>VLAN30 · 统一服务中心</Label><path d="M820 251H963" stroke="#8ca797" strokeWidth="5"/>
 <ArtSprite art="server" x={944} y={145} w={112} h={161}/><ArtSprite art="notebook" x={1060} y={192} w={91} h={79}/>
 <Label x={998} y={327} size={16}>DHCP + DNS · {RELAY_SERVER}</Label><Label x={998} y={350} size={14}>SVI30 / 服务器网关：192.168.30.1</Label>
 <Label x={998} y={375} size={14} color={v.config.returnRoute?'#416b59':'#aa5342'}>{v.config.returnRoute?'服务器已配置回程网关':'服务器没有网关，也没有其他回程路由'}</Label>
 <Label x={998} y={401} size={12}>{v.config.serverHelper?'helper 只在 VLAN30：听不到两班的发现广播':'服务器网卡固定 /24；地址池服务另外两个子网'}</Label>
 {s.motion==='blocked'&&<g><circle cx="646" cy="198" r="27" fill="#fcf1dc" stroke="#b6614d" strokeWidth="3"/><path d="M632 184L660 212M660 184L632 212" stroke="#b6614d" strokeWidth="4"/></g>}
 {travel&&s.from&&targets.map(to=>{const a=point(s.from!,to,0),b=point(s.from!,to,1),pos=point(s.from!,to,q);return <g key={to} data-relay-target={to}><path d={`M${a.x} ${a.y} Q${(a.x+b.x)/2} ${Math.min(a.y,b.y)-40} ${b.x} ${b.y}`} fill="none" stroke={color} strokeDasharray="5 6" opacity=".45"/><g data-relay-envelope={to} transform={`translate(${pos.x-25} ${pos.y-18})`} opacity={q===1?.75:1}><ArtSprite art="envelope" w={50} h={36}/><rect x="-5" y="-21" width="80" height="23" rx="7" fill={color}/><Label x={35} y={-5} size={12} color="#fff">{packet?.kind}</Label></g></g>;})}
 <rect x="24" y="445" width="472" height="322" rx="18" fill="#fffdf4" stroke="#d4dccb"/>
 <Label x={44} y={475} anchor="start" size={19}>拆开当前信件 · {packet?.kind??'尚未寄出'}</Label>
 {packet?<g data-relay-packet={packet.kind} data-relay-leg={packet.leg}>
 <Label x={44} y={502} anchor="start" size={14}>IP / UDP　源：{packet.src}:{packet.sport}</Label><Label x={44} y={526} anchor="start" size={14}>　　　　　目的：{packet.dst}:{packet.dport}</Label>
 <rect x="39" y="543" width="441" height="42" rx="10" fill="#e3eddd" stroke={s.motion==='stamp'?color:'#c5d4c0'} strokeWidth={s.motion==='stamp'?2:1}/>
 <g transform={s.motion==='stamp'?`translate(0 ${-12*(1-q)})`:undefined} opacity={s.motion==='stamp'?.25+.75*q:1}><Label x={54} y={570} anchor="start" size={17}>来源印章 giaddr：{packet.giaddr}</Label></g>
 <Label x={44} y={609} anchor="start" size={14}>候选 yiaddr：{packet.yiaddr}　·　hops：{packet.hops}</Label>
 <Label x={44} y={634} anchor="start" size={13}>事务 {packet.xid}　·　网卡 {packet.chaddr}</Label>
 <Label x={44} y={659} anchor="start" size={13}>ciaddr = 0.0.0.0　·　广播标志 flags = {packet.flags}</Label>
 <Label x={44} y={685} anchor="start" size={13}>{packet.requested?`Requested IP：${packet.requested}`:'服务器分配地址，不由中继挑号码'}</Label>
 <Label x={44} y={710} anchor="start" size={13}>{packet.serverId?`Server Identifier：${packet.serverId}`:'giaddr 初始为 0，中继收到后再填写'}</Label>
 <Label x={44} y={745} anchor="start" size={13} color={color}>{packet.leg.startsWith('local')?'本地一段：广播范围仅限该 VLAN':'跨网一段：单播找到指定服务器 / 中继'}</Label>
 </g>:<><ArtSprite art="envelope" x={191} y={520} w={128} h={102}/><Label x={260} y={669} size={17}>先认识拓扑，再一封一封寄信</Label><Label x={260} y={702} size={14}>广播边界和单播去路将分别亮起</Label></>}
 <rect x="512" y="445" width="298" height="322" rx="18" fill="#fffdf4" stroke="#d4dccb"/><Label x={532} y={475} anchor="start" size={19}>管理员的号码盒与账本</Label>
 {([10,20] as const).map((n,i)=>{const selected=v.pool===n;return <g key={n}><rect x="529" y={492+i*85} width="264" height="72" rx="12" fill={selected?'#dceaca':'#f1efdf'} stroke={selected?'#518555':'#d7dcc9'} strokeWidth={selected?2:1}/><Label x={543} y={516+i*85} anchor="start" size={16}>{n===10?'一班池':'二班池'} · 192.168.{n}.0/24</Label><Label x={543} y={539+i*85} anchor="start" size={13}>{n===20&&v.config.pool20!=='ready'?(v.config.pool20==='missing'?'× 未配置对应地址池':'× 所有可分配地址已被占用'):`.100 起 · 网关 ${n}.1`}</Label><Label x={543} y={557+i*85} anchor="start" size={11}>{selected?'← 本次 giaddr 匹配到的子网':'等待来源子网匹配'}</Label></g>;})}
 <Label x={532} y={679} anchor="start" size={13}>已收到：A {v.seen.a} 封 / B {v.seen.b} 封请求</Label>
 {v.leases.length?v.leases.map((l,i)=><Label key={l.client} x={532} y={706+i*25} anchor="start" size={13}>{RELAY_CLIENTS[l.client].name} → {l.ip} · 已登记</Label>):<Label x={532} y={715} anchor="start" size={14}>尚未建立本次两位同学的租约</Label>}
 <rect x="826" y="445" width="350" height="322" rx="18" fill="#e6eddc" stroke="#c7d7bd"/><Label x={846} y={475} anchor="start" size={19}>客户端证件 · 到达后才改变</Label>
 {(['a','b'] as const).map((id,i)=>{const pc=RELAY_CLIENTS[id],st=v.clients[id],y=492+i*124;return <g key={id} data-relay-client={id} data-relay-usable={st.usable} data-relay-accepted={st.accepted}>
 <rect x="841" y={y} width="320" height="112" rx="12" fill={st.usable?'#f8ffe9':'#fffaf0'} stroke={st.usable?'#79a05a':'#d2d9c4'} strokeWidth={s.motion==='celebrate'&&client===id?1+3*q:1}/><Label x={856} y={y+24} anchor="start" size={16}>{pc.name} · VLAN{pc.vlan}　{st.usable?'✓ 可使用':st.accepted?'待冲突检查':'尚未启用'}</Label>
 <Label x={856} y={y+47} anchor="start" size={13}>候选：{st.offer??'空白'}</Label><Label x={856} y={y+70} anchor="start" size={14}>正式：{st.usable?`${pc.ip}/24`:'空白'}</Label><Label x={856} y={y+94} anchor="start" size={12}>{st.usable?`网关 ${relayGateway(pc.vlan)} · 租期 1 天`:'OFFER、收到 ACK、启用，分三步看'}</Label>
 </g>;})}
 {s.command&&<g><rect x="415" y="236" width="390" height="67" rx="10" fill="#244c40" opacity={.7+.3*q}/>{s.command.split('\n').map((line,i)=><Label key={line} x={430} y={260+i*25} anchor="start" size={14} color="#fff">{line}</Label>)}</g>}
 </g>;
});
const storyRun=dhcpRelayRun();
export default function DhcpRelayStoryScene({step,p}:SceneProps){return <DhcpRelayDiagram run={storyRun} index={step} p={p}/>;}
