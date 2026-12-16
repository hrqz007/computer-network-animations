import {memo} from 'react';
import {ArtSprite} from './StoryArt';
import {Label} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {IV_GW,interVlanRun,interVlanFrame,ivRoutes,ivSviState} from './interVlanModel';
import type {IvNode,IvRun} from './interVlanModel';
const points:Record<IvNode,{x:number;y:number}>={a:{x:268,y:190},c:{x:268,y:340},b:{x:932,y:190},d:{x:932,y:340},v10:{x:465,y:290},v20:{x:735,y:290},core:{x:600,y:290}};
function flightPoint(from:IvNode,to:IvNode,p:number){
 const paths:Record<string,{x:number;y:number}[]>={
  'a-c':[points.a,{x:374,y:190},{x:600,y:190},{x:410,y:225},{x:370,y:225},{x:370,y:340},points.c],
  'a-v10':[points.a,{x:374,y:190},{x:465,y:190},points.v10],
  'v20-b':[points.v20,{x:735,y:190},{x:830,y:190},points.b],
  'v20-d':[points.v20,{x:735,y:225},{x:830,y:225},{x:830,y:340},points.d]
 };
 const direct=paths[from+'-'+to],reverse=paths[to+'-'+from],path=direct??(reverse?[...reverse].reverse():[points[from],points[to]]);
 const lengths=path.slice(1).map((b,i)=>Math.hypot(b.x-path[i].x,b.y-path[i].y));let distance=lengths.reduce((a,b)=>a+b,0)*p;
 for(let i=0;i<lengths.length;i++){if(distance<=lengths[i]){const t=lengths[i]?distance/lengths[i]:0;return {x:path[i].x+(path[i+1].x-path[i].x)*t,y:path[i].y+(path[i+1].y-path[i].y)*t};}distance-=lengths[i];}return path.at(-1)!;
}
const blue='#4d83a6',red='#b4794d',ink='#254d4c';
const shortMac=(m:string)=>m==='FF:FF:FF:FF:FF:FF'?'广播 FF:FF:FF:FF:FF:FF':m===IV_GW[10].mac?'GW10 · …10:01':m===IV_GW[20].mac?'GW20 · …20:01':m.endsWith('10:0A')?'A · …10:0A':m.endsWith('10:0B')?'C · …10:0B':m.endsWith('20:14')?'B · …20:14':'D · …20:15';
const defaultRun=interVlanRun();
export const InterVlanDiagram=memo(function InterVlanDiagram({run,index,p}:{run:IvRun;index:number;p:number}){
 const f=interVlanFrame(run,index,p),s=f.step,v=f.state,c=v.config,q=f.p,routes=ivRoutes(c),packet=s.motion==='broadcast'?s.after.packet:v.packet;
 const flights=s.motion==='broadcast'?s.targets??[]:s.motion==='flight'&&s.to?[s.to]:[];
 const traffic=s.after.packet??packet,packetColor=(traffic?.vlan??10)===10?blue:red;
 const changing=s.motion==='configure'&&q<1;
 return <g className="intervlan-theater" data-iv-scene={s.key} data-iv-progress={q} data-iv-status={v.status} data-iv-request={v.requestArrived} data-iv-reply={v.replyArrived}>
 <rect width="1200" height="790" rx="24" fill="#f6f1df"/>
 <Label x={25} y={35} size={23} anchor="start">两个班级的跨 VLAN 通信 · {s.chapter}</Label><Label x={1174} y={35} size={14} anchor="end">蓝色 / 红色 = VLAN 归属，不是线上的标签</Label>
 <rect x="24" y="61" width="310" height="382" rx="22" fill="#e6eff4" stroke="#bdcfda"/><rect x="866" y="61" width="310" height="382" rx="22" fill="#f3e9d9" stroke="#d8c8b0"/>
 <Label x={179} y={91} size={22} color={blue}>网络实验一班 · VLAN 10</Label><Label x={179} y={116} size={15}>192.168.10.0/24</Label><Label x={1021} y={91} size={22} color={red}>网络实验二班 · VLAN 20</Label><Label x={1021} y={116} size={15}>192.168.20.0/24</Label>
 <path d="M268 190 H410 M268 340 H370 V225 H410" stroke={blue} strokeWidth="4" fill="none"/><path d="M932 190 H790 M932 340 H830 V225 H790" stroke={c.active20?red:'#b9b9af'} strokeDasharray={c.active20?undefined:'7 6'} strokeWidth="4" fill="none"/>
 <Label x={345} y={179} size={12}>Fa0/1</Label><Label x={345} y={364} size={12}>Fa0/2</Label><Label x={855} y={179} size={12}>Fa0/3</Label><Label x={855} y={364} size={12}>Fa0/4</Label>
 <ArtSprite art="studentA" x={40} y={134} w={109} h={96}/><ArtSprite art="laptop" x={161} y={143} w={98} h={75}/><Label x={177} y={244} size={19}>小安 A · 192.168.10.10</Label><Label x={177} y={264} size={13}>{c.wideMask?'错误掩码 /16': '/24'} · {c.gatewayA?'网关 192.168.10.1':'没有网关'}</Label>
 <ArtSprite art="studentC" x={40} y={283} w={109} h={96}/><ArtSprite art="laptop" x={161} y={292} w={98} h={75}/><Label x={177} y={394} size={18}>同班 C · 192.168.10.11</Label><Label x={177} y={416} size={13}>同 VLAN、同 /24，可直接二层交付</Label>
 <ArtSprite art="studentB" x={1050} y={134} w={109} h={96}/><ArtSprite art="laptop" x={940} y={143} w={98} h={75}/><Label x={1020} y={244} size={19}>小白 B · 192.168.20.20</Label><Label x={1020} y={264} size={13}>/24 · {c.gatewayB?'网关 192.168.20.1':'没有回程网关'}</Label>
 <ArtSprite art="notebook" x={1070} y={292} w={76} h={77}/><ArtSprite art="laptop" x={940} y={292} w={98} h={75}/><Label x={1020} y={394} size={18}>同班 D · 192.168.20.21</Label><Label x={1020} y={416} size={13}>{c.active20?'广播会听见，别人地址不认领':'本对照：VLAN20 全部成员链路断开'}</Label>
 <rect x="386" y="62" width="428" height="380" rx="24" fill="#e8eddf" stroke="#b7cbb4" strokeWidth="2"/>
 <Label x={600} y={91} size={21}>MLS1 · 三层交换机</Label><ArtSprite art="switch" x={499} y={100} w={202} h={94}/><rect x="690" y="118" width="63" height="39" rx="10" fill="#367e6b"/><Label x={722} y={144} size={22} color="white">L3</Label>
 <Label x={600} y={210} size={14}>同一个机箱内：二层交换 + 三层转发能力</Label>
 <path d="M465 290 H735" stroke={c.routing?'#398878':'#b0bba8'} strokeDasharray="7 5" strokeWidth="5"/>
 {[10,20].map(vlan=>{const n=vlan as 10|20,status=ivSviState(c,n),x=n===10?399:651,color=n===10?blue:red;return <g key={n} data-iv-svi={n} data-iv-svi-status={status}><path d={'M'+x+' 346 V264 Q'+(x+75)+' 216 '+(x+150)+' 264 V346Z'} fill={status==='up/up'?n===10?'#d1e5f0':'#efdbc0':'#e1e1d6'} stroke={color} strokeWidth={v.focus===(n===10?'v10':'v20')?3:1.5}/><Label x={x+75} y={274} size={19} color={color}>SVI {n}</Label><Label x={x+75} y={298} size={14}>{n===10?c.svi10?IV_GW[10].ip:'尚未配置':c.svi20?IV_GW[20].ip:'尚未配置'}</Label><Label x={x+75} y={323} size={16}>{status}</Label><Label x={x+75} y={367} size={13}>逻辑接口 Vlan{n}</Label></g>;})}
 <circle cx="600" cy="290" r="39" fill={c.routing?'#398878':'#a7b19d'}/><Label x={600} y={285} size={15} color="white">{c.routing?'查路由':'转发'}</Label><Label x={600} y={305} size={15} color="white">{c.routing?'换信封':'未开启'}</Label>
 {s.motion==='lookup'&&<circle cx="600" cy="290" r={41+12*q} fill="none" stroke="#c99b48" strokeWidth="3" opacity={1-q*.7}/>}
 <Label x={600} y={396} size={16}>ip routing：{c.routing?'已启用':'未启用'}</Label><Label x={600} y={420} size={12}>窗口和虚线是机箱内部逻辑，不是外接网线</Label>
 {flights.length>0&&q<1&&s.from&&flights.map(to=>{const point=flightPoint(s.from!,to,q);return <g key={to} data-iv-flight={to} data-iv-vlan={traffic?.vlan??10} transform={'translate('+point.x+' '+point.y+')'}><circle r="25" fill={packetColor} opacity=".18"/><ArtSprite art={traffic?.kind==='ARP'?'envelope':'parcel'} x={-25} y={-23} w={50} h={46}/><rect x="-37" y="-43" width="74" height="20" rx="7" fill={packetColor}/><Label x={0} y={-29} size={12} color="white">{traffic?.kind==='ARP'?'ARP':traffic?.direction==='reply'?'回复':'请求'}</Label></g>;})}
 {s.motion==='ttl'&&<g opacity={.5+.5*Math.sin(Math.PI*q)}><rect x="558" y="154" width="84" height="37" rx="11" fill="#fff1c9" stroke="#b98b3a"/><Label x={600} y={179} size={19}>TTL − 1</Label></g>}
 {v.status==='blocked'&&<g data-iv-blocked><circle cx="600" cy="170" r="24" fill="#fff5e3" stroke="#b25e4b" strokeWidth="3"/><path d="M585 155 L615 185 M615 155 L585 185" stroke="#b25e4b" strokeWidth="4"/></g>}
 <rect x="24" y="461" width="365" height="306" rx="20" fill="#fffaf0" stroke="#d8deca"/><Label x={43} y={490} anchor="start" size={20}>三张表，分工认路</Label>
 <Label x={43} y={519} anchor="start" size={15} color="#398878">① 路由表：网络 → 逻辑出接口</Label>
 {routes.length?routes.map((r,i)=><Label key={r.via} x={45} y={542+i*21} anchor="start" size={14}>C　{r.network}　→ {r.via}</Label>):<Label x={45} y={544} anchor="start" size={14}>{c.routing?'没有本例所需的有效直连网段':'尚未启用本例的 IP 路由转发'}</Label>}
 <Label x={43} y={590} anchor="start" size={15} color="#398878">② ARP 表：下一跳 IP → MAC</Label>
 {v.arp.length?v.arp.slice(-5).map((a,i)=><Label key={a.owner+a.ip} x={45} y={610+i*18} anchor="start" size={12}>{a.owner} · V{a.vlan} · {a.ip} → {shortMac(a.mac).split(' · ')[0]}</Label>):<Label x={45} y={615} anchor="start" size={14}>本次实验尚未学到地址</Label>}
 <Label x={43} y={714} anchor="start" size={15} color="#398878">③ MAC 表：VLAN + MAC → 物理口</Label>
 {v.mac.length?v.mac.map((m,i)=><Label key={m.mac} x={45} y={736+i*18} anchor="start" size={13}>V{m.vlan} · {shortMac(m.mac)} → {m.port}</Label>):<Label x={45} y={738} anchor="start" size={14}>等待收到源 MAC 后学习</Label>}
 <rect x="407" y="461" width="385" height="306" rx="20" fill="#fffaf0" stroke="#d8deca"/><Label x={427} y={490} anchor="start" size={20}>{packet?.kind==='ARP'?'现在看 ARP 查址信':'现在看数据的两层地址'}</Label>
 {packet?<g data-iv-packet={packet.kind} data-iv-ttl={packet.ttl??''} data-iv-packet-vlan={packet.vlan}>
 <rect x="423" y="507" width="353" height="49" rx="12" fill={packet.vlan===10?'#e1edf4':'#f1e5d2'} stroke={packet.vlan===10?blue:red}/><Label x={438} y={529} anchor="start" size={15}>{packet.label} · {packet.wrapped?'VLAN '+packet.vlan+' 上下文':'IP 数据报（旧帧已拆）'}</Label><Label x={438} y={548} anchor="start" size={12}>{packet.kind==='ARP'?'ARP 字段，不是 IPv4 数据报里的源/目的 IP':'本例经过路由时最终 IP 不变；TTL 会变'}</Label>
 <Label x={427} y={583} anchor="start" size={14}>{packet.kind==='ARP'?'发送者 IP':'源 IP'}　{packet.srcIP}</Label><Label x={427} y={610} anchor="start" size={14}>{packet.kind==='ARP'?'目标 IP':'目的 IP'}　{packet.dstIP}</Label>
 <g opacity={s.motion==='unwrap'?1-q:packet.wrapped?1:.4} transform={s.motion==='wrap'?'translate(0 '+(-12*(1-q))+')':undefined}><Label x={427} y={645} anchor="start" size={14}>源 MAC　{packet.wrapped?shortMac(packet.srcMac):'旧帧包装已移除'}</Label><Label x={427} y={672} anchor="start" size={14}>目的 MAC　{packet.wrapped?shortMac(packet.dstMac):'等待出口重新封装'}</Label></g>
 <Label x={427} y={709} anchor="start" size={15}>{packet.kind==='ARP'?'ARP 无 IPv4 TTL 字段':'TTL '+packet.ttl+'　·　IP 首部校验和 '+packet.checksum!.toString(16).toUpperCase().padStart(4,'0')}</Label><Label x={427} y={739} anchor="start" size={13}>{packet.kind==='ARP'?'广播只到当前 VLAN；单播回复按目标交付':'MAC 显示教学简写；完整地址见自由实验'}</Label>
 </g>:<><ArtSprite art="parcel" x={519} y={533} w={154} h={116}/><Label x={600} y={685} size={17}>还没有本幕要发送的帧</Label><Label x={600} y={713} size={14}>先作判断，再构造正确的报文</Label></>}
 <rect x="810" y="461" width="366" height="306" rx="20" fill="#e9efdf" stroke="#cbd8c0"/><Label x={830} y={490} anchor="start" size={20}>老师的观察窗</Label>
 <Label x={830} y={526} anchor="start" size={16}>请求到 B / C：{v.requestArrived?'✓ 已到达':'尚未到达'}</Label><Label x={830} y={555} anchor="start" size={16}>回复回到 A：{v.replyArrived?'✓ 已收到':'尚未收到'}</Label>
 <rect x="826" y="577" width="334" height="133" rx="12" fill="#fffaf0" stroke="#d0dcc4"/>
 {s.command?<>{s.command.split('\n').slice(0,4).map((line,i)=><Label x={839} y={603+i*23} anchor="start" size={line.length>40?10:line.length>30?12:14} key={i}>{line}</Label>)}<Label x={840} y={734} size={13} anchor="start">{changing?'演示配置动作中，结束后更新状态':'参考命令 / 配置摘要，完整步骤见 PT'}</Label></>:<><Label x={842} y={604} size={15} anchor="start">{v.status==='success'?'往返完成，广播域仍然隔离':v.status==='blocked'?'找到故障位置，先解释再修复':'这一幕结束后再提交接收与处理结果'}</Label><Label x={842} y={638} size={14} anchor="start">{packet?.kind==='ARP'?'分清：这是谁发起的 ARP？':'分清：最终目的地和本段下一跳'}</Label><Label x={842} y={672} size={14} anchor="start">{c.wideMask?'本对照已关闭 Proxy ARP':'SVI 不是一根新网线，也不是另一台设备'}</Label><Label x={840} y={734} size={13} anchor="start">蓝红颜色只作教学标记；Access 不带标签。</Label></>}
 </g>;
});
export default function InterVlanStoryScene({step,p}:SceneProps){return <InterVlanDiagram run={defaultRun} index={step} p={p}/>;}
