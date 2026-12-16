import {memo} from 'react';
import {ArtSprite} from './StoryArt';
import {Label} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {aclFrame,aclRun,aclAddressText,aclRuleChecks} from './aclModel';
import type {AclRun,AclNode} from './aclModel';
const P:Record<AclNode,{x:number;y:number}>={a:{x:180,y:185},b:{x:180,y:330},teacher:{x:600,y:132},server:{x:1030,y:255},g0:{x:424,y:265},g1:{x:600,y:204},g2:{x:785,y:265},router:{x:600,y:281}};
const ink='#2e4a48',green='#347d63',red='#b35b47',blue='#387b9c';
const ifaceNode=(s:string)=>s==='G0/0'?'g0':s==='G0/1'?'g1':'g2';
export const AclDiagram=memo(function AclDiagram({run,index,p}:{run:AclRun;index:number;p:number}){
 const {step:s,state:v}=aclFrame(run,index,p),q=Math.max(0,Math.min(1,p)),packet=v.packet,b=v.config.binding,gate=b?P[ifaceNode(b.iface)]:null;
 const rules=v.config.rules,active=s.ruleId??v.matched,checked=s.ruleId?rules.find(r=>r.id===s.ruleId):undefined,checks=s.motion==='inspect'&&packet&&checked?aclRuleChecks(checked,packet):v.checks;
 const pos=s.motion==='travel'&&s.from&&s.to?{x:P[s.from].x+(P[s.to].x-P[s.from].x)*q,y:P[s.from].y+(P[s.to].y-P[s.from].y)*q}:P[v.position];
 return <g className="acl-theater" data-acl-scene={s.key} data-acl-progress={q.toFixed(3)} data-acl-decision={v.decision} data-acl-delivered={v.delivered} data-acl-routed={v.routed} data-acl-dropped={v.dropped} data-acl-matched={v.matched??''}>
 <rect width="1200" height="790" rx="24" fill="#f4f2e6"/><rect x="24" y="17" width="1152" height="60" rx="16" fill="#e2e9d8"/>
 <Label x={44} y={43} anchor="start" size={20}>校园门岗 · 一份通行单，逐条核对</Label><Label x={44} y={64} anchor="start" size={13}>{s.chapter} · 第 {index+1} / {run.steps.length} 幕</Label>
 <rect x="800" y="29" width="358" height="35" rx="15" fill={b?'#fff9e9':'#ece9dd'}/><Label x={979} y={52} size={16}>{b?`CAMPUS 挂在 ${b.iface} ${b.direction}`:'规则已定义 · 尚未应用到接口'}</Label>
 <rect x="24" y="96" width="294" height="300" rx="20" fill="#e1eced" stroke="#7eabb2"/><Label x={44} y={121} anchor="start" size={16}>学生区 · 192.168.10.0/24</Label>
 <ArtSprite art="studentA" x={36} y={143} w={76} h={91}/><ArtSprite art="laptop" x={130} y={137} w={105} h={80}/><Label x={164} y={239} size={14}>小安 · 192.168.10.10</Label>
 <ArtSprite art="studentB" x={36} y={272} w={76} h={91}/><ArtSprite art="laptop" x={130} y={279} w={105} h={80}/><Label x={164} y={381} size={14}>小白 · 192.168.10.11</Label>
 <path d="M234 181H273V265H476M234 325H273V265M600 174V230M719 265H995" stroke="#9cae9b" strokeWidth="5" fill="none"/>
 <ArtSprite art="switch" x={278} y={231} w={110} h={69}/><Label x={333} y={319} size={12}>SW10 · 二层接入</Label>
 <rect x="420" y="91" width="360" height="88" rx="17" fill="#e9e7d6" stroke="#c2b999"/><ArtSprite art="studentC" x={432} y={100} w={65} h={70}/><ArtSprite art="laptop" x={505} y={108} w={70} h={52}/><Label x={672} y={124} size={15}>教师电脑 · 192.168.20.20</Label><Label x={672} y={149} size={13}>教师区 · 192.168.20.0/24</Label>
 <ArtSprite art="networkRouter" x={494} y={228} w={213} h={129}/><Label x={600} y={378} size={18}>R1 · 三层路由器</Label>
 <rect x="883" y="96" width="293" height="300" rx="20" fill="#eee8d8" stroke="#c6bb9d"/><Label x={1029} y={123} size={16}>服务区 · 192.168.30.0/24</Label><ArtSprite art="server" x={975} y={155} w={112} h={154}/><Label x={1029} y={338} size={17}>服务器 · 192.168.30.2</Label><Label x={1029} y={366} size={14}>HTTP :80　/　DNS :53</Label>
 {(['G0/0','G0/1','G0/2'] as const).map((name,i)=>{const pt=P[ifaceNode(name)],y=i===1?193:223,labelX=pt.x+(i===0?-54:i===2?54:40);return <g key={name}><rect x={labelX-42} y={y-19} width="84" height="26" rx="10" fill="#fefcf0" stroke="#adbca2"/><Label x={labelX} y={y} size={14}>{name}</Label>{i!==1&&<><Label x={pt.x} y={352} size={12}>{i===0?'in → R1　|　← out':'R1 → out　|　← in'}</Label><Label x={pt.x} y={374} size={11}>接口 IP：192.168.{i===0?10:30}.1</Label></>}</g>;})}
 <Label x={600} y={223} size={11}>G0/1：192.168.20.1</Label>
 {gate&&<g data-acl-gate={`${b!.iface}-${b!.direction}`} transform={`translate(${gate.x-11} ${gate.y-8})`}>
 <rect x="-7" y="-10" width="16" height="59" rx="4" fill="#b1a78d"/>
 <g transform={`rotate(${s.motion==='permit'?-75*q:v.decision==='permit'?-75:0},1,0)`}><rect x="1" y="-8" width="62" height="12" rx="4" fill={s.motion==='deny'||v.decision==='deny'?'#c87155':'#e6be68'}/><path d="M14 -7L22 3M32 -7L40 3M50 -7L58 3" stroke="#fff9e8" strokeWidth="5"/></g>
 <rect x="-32" y="46" width="70" height="23" rx="7" fill="#52715a"/><Label x={3} y={62} size={12} color="#fff">ACL {b!.direction}</Label></g>}
 {packet&&<g data-acl-envelope transform={`translate(${pos.x-23} ${pos.y-17})`} opacity={v.dropped?.25:1}><ArtSprite art="envelope" w={46} h={34}/>{v.dropped&&<path d="M6 0L40 34M40 0L6 34" stroke={red} strokeWidth="4"/>}</g>}
 <rect x="24" y="408" width="1152" height="34" rx="12" fill="#e5eadb"/>
 <Label x={600} y={431} size={15}>{packet?`${packet.ingress} in　→　路由查找　→　${packet.egress} out　→　${packet.destination}`:'方向以 R1 接口为参照：进入是 in，离开是 out'}</Label>
 <rect x="24" y="455" width="712" height="312" rx="18" fill="#fffdf4" stroke="#d4ddc9"/><Label x={44} y={483} anchor="start" size={18}>CAMPUS · 从上往下，第一条匹配就停</Label><Label x={713} y={482} anchor="end" size={12}>本实验命中次数</Label>
 {rules.map((r,i)=>{const y=496+i*47,isActive=active===r.id,done=v.matched===r.id,seen=v.visited.includes(r.id),fill=done?(v.decision==='permit'?'#e0efd0':'#f3dfd4'):isActive?'#f5e7b6':seen?'#ecefe4':'#f5f3e8';return <g key={r.id} data-acl-rule={r.id} data-acl-rule-checked={seen} data-acl-rule-matched={done}>
 <rect x="39" y={y} width="681" height="42" rx="9" fill={fill} stroke={isActive?(done?v.decision==='permit'?green:red:blue):'#d9dfce'} strokeWidth={isActive?2:1}/>
 <Label x={53} y={y+17} anchor="start" size={13} color={r.action==='permit'?green:red}>{(i+1)*10}　{r.action.toUpperCase()}　{r.protocol.toUpperCase()}{r.destinationPort!==undefined?' · 目的端口 '+r.destinationPort:''}{done?'　✓ 首次匹配':seen?(packet&&aclRuleChecks(r,packet).every(c=>c.pass)?'　条件均满足':'　不匹配'):''}</Label>
 <Label x={53} y={y+34} anchor="start" size={12}>源 {aclAddressText(r.source)}　→　目的 {aclAddressText(r.destination)}</Label><Label x={700} y={y+25} anchor="end" size={16}>{v.hits[r.id]??0}</Label></g>;})}
 <g data-acl-implicit><rect x="39" y={496+rules.length*47} width="681" height="35" rx="9" fill={v.matched==='implicit'?'#f2d5c8':'#ecebe1'} stroke={active==='implicit'?red:'#d6d8c8'} strokeDasharray="5 4"/><Label x={53} y={519+rules.length*47} anchor="start" size={13}>隐含　deny ip any any　·　前面全不匹配，才走到这里</Label><Label x={700} y={519+rules.length*47} anchor="end" size={15}>{v.hits.implicit??0}</Label></g>
 <g>{checks.map((c,i)=>{const reveal=s.motion!=='inspect'||q>=(i+1)/(checks.length+1);return <Label key={c.label} x={45+i*170} y={749} anchor="start" size={12} color={reveal?(c.pass?green:red):'#869181'}>{reveal?(c.pass?'✓ ':'× '):'… '}{c.label}</Label>;})}</g>
 <rect x="752" y="455" width="424" height="312" rx="18" fill="#e6eddc" stroke="#c6d8bd"/><Label x={774} y={483} anchor="start" size={18}>报文通行单 · 看清字段再决定</Label>
 {packet?<><Label x={774} y={512} anchor="start" size={16}>{packet.label}</Label><Label x={774} y={542} anchor="start" size={15}>源 IP　{packet.source}</Label><Label x={774} y={568} anchor="start" size={15}>目的 IP　{packet.destination}</Label><Label x={774} y={595} anchor="start" size={15}>协议　{packet.protocol.toUpperCase()}</Label><Label x={774} y={623} anchor="start" size={14}>{packet.sourcePort===undefined?'ICMP：无 TCP/UDP 端口字段':`端口　${packet.sourcePort} → ${packet.destinationPort}（目的）`}</Label></>:<><ArtSprite art="notebook" x={912} y={499} w={95} h={109}/><Label x={964} y={630} size={15}>规则本写好了，还要挂到正确位置</Label></>}
 <rect x="770" y="646" width="388" height="101" rx="12" fill="#fffaf0" stroke={v.dropped?red:v.delivered?green:'#ced9c4'}/><Label x={785} y={672} anchor="start" size={16} color={v.dropped?red:green}>{v.dropped?(v.decision==='deny'?'× ACL 已拒绝并丢弃':'× 缺少路由，未送达'):v.delivered?'✓ 本份报文送达':v.decision==='permit'?'✓ 本 ACL 允许，继续转发':v.decision==='bypass'?'未经过本表检查':'等待检查或转发'}</Label><Label x={785} y={699} anchor="start" size={13}>路由已选：{v.routed?'是':'否'}　　目标已收到：{v.delivered?'是':'否'}</Label><Label x={785} y={727} anchor="start" size={12}>只描述这份报文；普通 ACL 不自动跟踪会话</Label>
 {s.command&&<g><rect x="410" y="198" width="405" height={s.command.split('\n').length*25+20} rx="12" fill="#284f40" opacity={.85+.15*q}/>{s.command.split('\n').map((line,i)=><Label key={i} x={427} y={224+i*25} anchor="start" size={14} color="#fff">{line}</Label>)}</g>}
 </g>;
});
const storyRun=aclRun();
export default function AclStoryScene({step,p}:SceneProps){return <AclDiagram run={storyRun} index={step} p={p}/>;}
