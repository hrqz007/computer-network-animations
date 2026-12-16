import {memo,useId} from 'react';
import {ArtSprite} from './StoryArt';
import {Label} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {dhcpRun,dhcpFrame,DHCP_IP,DHCP_A} from './dhcpModel';
import type {DhcpRun} from './dhcpModel';
const green='#267e70',ink='#284b50',gold='#b67f30',red='#ad594a',blue='#487fa5';
const labels=['发现 DISCOVER','提供 OFFER','请求 REQUEST','确认 ACK'];
const storyRun=dhcpRun();
export const DhcpDiagram=memo(function DhcpDiagram({run,index,p,fields=false}:{run:DhcpRun;index:number;p:number;fields?:boolean}){
 const f=dhcpFrame(run,index,p),s=f.current,pkt=s.packet,t=f.q*f.q*(3-2*f.q),arrow=useId().replace(/:/g,''),two=run.config.preset==='offers';
 const expired=!!f.lease&&!f.remaining,stage=s.dora??(f.confirmations?5:s.key==='intro'||s.key==='desk'||s.key==='empty'?0:1);
 const packetColor=pkt?.kind==='OFFER'?gold:pkt?.kind==='ACK'?green:blue;
 const motion=(points:[number,number][],fraction:number)=>{const pos=Math.min(points.length-1-1e-6,fraction*(points.length-1)),i=Math.floor(pos),k=pos-i;return [points[i][0]+(points[i+1][0]-points[i][0])*k,points[i][1]+(points[i+1][1]-points[i][1])*k];};
 const path:[number,number][]=!pkt?[]:pkt.from==='client'?[[245,345],[555,345],[875,265]]:pkt.from==='a'?[[875,265],[555,345],[245,345]]:[[875,460],[555,345],[245,345]];
 const travel=pkt?motion(path,t):[0,0],age=f.lease?Math.min(run.config.lease,Math.max(0,f.now-f.lease.start)):0;
 const bubble=expired?['租约到期了，旧地址不能再用。','重新申请，不能自己给自己续期。']:f.phase==='RENEWING'?['先问原柜台：我能继续用吗？','当前租约没过期，还可以使用。']:f.phase==='REBINDING'?['原柜台没答复，向大家求助！','我还在等待有效的确认。']:f.usable?['网络配置卡生效了！','地址是租用的，时间到前要续租。']:f.confirmations?['确认收到了，再检查地址冲突。','不是拿到 OFFER 就直接上网。']:f.offers.length?['建议收到了，还不是正式证件。','我要先选择，再等 ACK。']:['刚连上网，我还没有 IP 地址。','谁能给我一份网络配置？'];
 return <g className="dhcp-theater" data-dhcp-scene={s.key} data-dhcp-progress={f.q.toFixed(3)}>
 <defs><marker id={arrow} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill={packetColor}/></marker></defs>
 <rect width="1200" height="790" rx="22" fill="#f7f3e6"/><path d="M0 570Q350 535 600 575T1200 550V790H0Z" fill="#e6eedf"/>
 <rect x="25" y="20" width="1150" height="52" rx="16" fill="#264f54"/><Label x={50} y={54} anchor="start" color="#fff9e8" size={23}>DHCP 地址领取处</Label><Label x={1145} y={53} anchor="end" color="#e6efdb" size={16}>{s.chapter+' · '+Math.floor(f.now)+'s'}</Label>
 {labels.map((v,i)=><g key={v}><rect x={35+i*290} y="88" width="267" height="53" rx="14" fill={stage===i+1?'#d6e8d7':'#fffdf4'} stroke={stage===i+1?green:'#d5dccb'} strokeWidth={stage===i+1?2:1}/><circle cx={62+i*290} cy="114" r="14" fill={stage>=i+1?green:'#b5c1b0'}/><Label x={62+i*290} y={120} size={16} color="white">{i+1}</Label><Label x={90+i*290} y={120} anchor="start" size={18}>{v}</Label></g>)}
 <rect x="35" y="178" width="380" height="76" rx="17" fill="#fffdf4" stroke="#cbd8bf"/>{bubble.map((v,i)=><Label key={v} x={225} y={208+i*25} size={16}>{v}</Label>)}<path d="M145 254l15 18 15-18" fill="#fffdf4"/>
 <ArtSprite art="studentA" x={25} y={290} w={100} h={120}/><ArtSprite art="laptop" x={135} y={285} w={125} h={110}/><Label x={170} y={424} size={20}>小安的电脑</Label><Label x={170} y={449} size={16} color={f.usable?green:red}>{f.ip||'尚无可用租约地址'}</Label>
 <path d="M245 345H555L875 265M555 345L875 460M555 345V430" fill="none" stroke="#c9d4c5" strokeWidth="5"/>
 <ArtSprite art="switch" x={490} y={275} w={130} h={98}/><Label x={555} y={396} size={18}>二层交换机 · 同一 VLAN</Label>
 <ArtSprite art="laptop" x={512} y={430} w={86} h={64}/><Label x={650} y={465} anchor="start" size={14}>其他主机：不提供 DHCP</Label>
 <rect x="840" y="162" width="320" height="41" rx="14" fill={f.online?'#e1eddc':'#f0d9cf'}/><Label x={1000} y={189} size={16} color={f.online?green:red}>{f.online?'柜台 A：我负责分配网络参数':'柜台 A 暂时失联 · 未收到请求'}</Label>
 <g opacity={f.online?1:.4}><ArtSprite art="server" x={940} y={216} w={115} h={102}/></g><Label x={1000} y={340} size={19}>{'DHCP 服务器 A · '+DHCP_A}</Label>
 <Label x={1000} y={365} size={14} color={green}>{f.binding?(expired?'保留历史记录；旧租约已到期':'租约登记：.100 → 小安'):'池 A：排除固定地址，候选 .100'}</Label>
 {two?<><ArtSprite art="server" x={951} y={400} w={95} h={82}/><Label x={1000} y={496} size={15}>{f.offerBReleased?'B：未被选中，撤回 .150 提议':'DHCP 服务器 B · 池 B .150 起'}</Label></>:<><ArtSprite art="networkRouter" x={951} y={408} w={96} h={65}/><Label x={1000} y={496} size={14}>网关 .1 · 此处不提供 DHCP</Label></>}
 {pkt&&<g>
  <polyline points={path.map(v=>v.join(',')).join(' ')} fill="none" stroke={pkt.lost?red:packetColor} strokeWidth="4" markerEnd={`url(#${arrow})`}/>
  {pkt.broadcast&&<><circle cx={555} cy={345} r={25+90*t} fill="none" stroke={packetColor} opacity={.5*(1-t)} strokeWidth="3"/><path d="M555 345V430M555 345L875 460" fill="none" stroke={packetColor} strokeDasharray="6 7" strokeWidth="2" opacity={.6}/></>}
  <g data-dhcp-flight transform={`translate(${travel[0]} ${travel[1]})`} opacity={pkt.lost&&t>.83?Math.max(.12,1-(t-.83)*4):1}><ArtSprite art="envelope" x={-28} y={-30} w={56} h={55}/><rect x="-55" y="-50" width="110" height="22" rx="11" fill={packetColor}/><Label x={0} y={-34} size={14} color="white">{pkt.kind}</Label></g>
  {pkt.lost&&f.q===1&&<Label x={820} y={288} size={26} color={red}>× 未处理</Label>}
 </g>}
 <rect x="30" y="485" width="365" height="278" rx="20" fill="#fffdf4" stroke={expired?red:f.usable?green:'#c8d4c0'} strokeWidth="2"/>
 <ArtSprite art="notebook" x={40} y={498} w={66} h={69}/><Label x={115} y={521} anchor="start" size={20}>小安的网络配置卡</Label>
 <Label x={115} y={549} anchor="start" size={16} color={expired?red:green}>{expired?'已过期 · 禁止继续使用':f.usable?'已生效 · 可以使用':f.confirmations?'ACK 已收 · 待冲突检查':f.offers.length?'仅有 OFFER · 尚未启用':'空白 · 等待分配'}</Label>
 {['IP 地址','子网掩码','默认网关','DNS 服务器'].map((v,i)=><g key={v}><Label x={52} y={588+i*32} anchor="start" size={16}>{v}</Label><Label x={372} y={588+i*32} anchor="end" size={17} color={f.usable?green:'#839184'}>{f.usable?[DHCP_IP,'255.255.255.0','192.168.10.1','192.168.10.53'][i]:'—'}</Label></g>)}
 <Label x={52} y={733} anchor="start" size={14}>{'客户端状态：'+f.phase}</Label>
 <rect x="425" y="518" width="745" height="77" rx="16" fill="#fffdf4" stroke="#ced8c6"/>
 <Label x={445} y={545} anchor="start" size={18} color={packetColor}>{pkt?pkt.kind+' · '+(pkt.broadcast?'本地广播':'单播')+(pkt.lost&&f.q===1?' · 无回应':f.q===1?' · 已送达':' · 正在传递'):f.offers.length?'收到过的提供：A .100'+(f.offers.includes('b')?' / B .150':''):'四张信，把一张空白配置卡填完整'}</Label>
 <Label x={445} y={574} anchor="start" size={14}>{pkt?(fields?pkt.src+' → '+pkt.dst+' · UDP '+(pkt.from==='client'?'68 → 67':'67 → 68'):'信到达并被处理，才更新收件方；发送不等于收到。'):'租约倒计时只在等待幕推进；画面中的网络时延省略。'}</Label>
 <rect x="425" y="610" width="745" height="153" rx="18" fill="#fffdf4" stroke="#ced8c6"/>
 <Label x={445} y={638} anchor="start" size={18}>租约时钟 · 本轮从 {f.lease?.start??'—'}s 起算</Label><Label x={1140} y={638} anchor="end" size={19} color={expired?red:green}>{f.lease?'剩余 '+Math.ceil(f.remaining)+' 秒':'尚未获得租约'}</Label>
 <rect x="450" y="660" width="680" height="15" rx="7" fill="#e0e5d6"/><rect x="450" y="660" width={680*age/run.config.lease} height="15" rx="7" fill={expired?red:age>=run.config.lease*7/8?gold:green}/>
 {[0,.5,.875,1].map((v,i)=><g key={v}><path d={`M${450+680*v} 653v29`} stroke={i===3?red:'#789083'} strokeWidth="2"/><Label x={450+680*v} y={703} anchor={i===0?'start':i===3?'end':'middle'} size={14}>{['开始','T1 · 50%','T2 · 87.5%','到期'][i]}</Label></g>)}
 <Label x={445} y={739} anchor="start" size={14}>{f.lease?`本轮 T1=${f.lease.t1}s，T2=${f.lease.t2}s，截止=${f.lease.end}s（绝对教学时间）`:`教学租期 ${run.config.lease}s；比例采用常见默认值，不是所有服务器的固定设置。`}</Label>
 </g>;
});
export default function DhcpStoryScene({step,p}:SceneProps){return <DhcpDiagram run={storyRun} index={step} p={p}/>;}
