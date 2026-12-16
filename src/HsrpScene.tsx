import {memo} from 'react';
import {ArtSprite} from './StoryArt';
import {Label} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {HSRP_IP,hsrpFrame,hsrpForward,hsrpStoryRun} from './hsrpModel';
import type {HsrpStep} from './hsrpModel';
const green='#347569',red='#b65043',gold='#af7931';
function along(points:number[][],p:number){const lengths=points.slice(1).map((n,i)=>Math.hypot(n[0]-points[i][0],n[1]-points[i][1]));let d=p*lengths.reduce((a,b)=>a+b,0);for(let i=0;i<lengths.length;i++){if(d<=lengths[i]){const t=lengths[i]?d/lengths[i]:1;return [points[i][0]+(points[i+1][0]-points[i][0])*t,points[i][1]+(points[i+1][1]-points[i][1])*t];}d-=lengths[i];}return points.at(-1)!;}
export const HsrpDiagram=memo(function HsrpDiagram({step:s,p}:{step:HsrpStep;p:number}){
 const q=Math.max(0,Math.min(1,p)),state=hsrpFrame(s,q),c=s.config,result=hsrpForward(s.after,c),done=q>=1,virtual=c.gateway==='virtual',moving=s.mode==='data',timer=s.mode==='timer'||s.mode==='takeover',elapsed=s.before.elapsed+(s.after.elapsed-s.before.elapsed)*q;
 const ry=result.router==='R2'?365:205,points=result.status==='unresolved'?[[130,292],[215,292]]:result.status==='gateway-down'?[[130,292],[355,292],[645,ry]]:result.status==='upstream-down'?[[130,292],[355,292],[645,ry],[790,246]]:[[130,292],[355,292],[645,ry],[900,292],[1080,292]],packet=along(points,q);
 const roleY=(r:string|null)=>r==='R2'?392:232,badgeY=roleY(s.before.active)+(roleY(s.after.active)-roleY(s.before.active))*q;
 const switchPort=state.fdb==='R2'?'Fa0/24 → R2':state.fdb==='R1'?'Fa0/23 → R1':'尚未学习';
 const outcome=result.status==='delivered'?'新信到达资料站':result.status==='gateway-down'?'网关不可用，本次未送达':result.status==='upstream-down'?'到达 R1，但上联不通':'尚未解析下一跳 MAC';
 return <g className="hsrp-theater" data-hsrp-scene={s.key} data-hsrp-mode={s.mode} data-hsrp-progress={q.toFixed(3)} data-hsrp-active={state.active??'none'} data-hsrp-status={moving&&done?result.status:'pending'}>
 <rect width="1200" height="790" rx="24" fill="#f7f1e5"/><rect x="22" y="18" width="1156" height="55" rx="16" fill="#dfeadd"/>
 <Label x={42} y={44} anchor="start" size={21}>校园服务窗口 · HSRP 主备接替</Label><Label x={42} y={64} anchor="start" size={12}>{s.chapter}</Label><Label x={1154} y={49} anchor="end" size={15}>HSRPv1 · 组 1 · 同一 LAN</Label>
 <rect x="22" y="85" width="1156" height="350" rx="18" fill="#fffaf0" stroke="#d9d7c7"/>
 <rect x="455" y="96" width="407" height="67" rx="15" fill="#edf2df" stroke={green} strokeDasharray="7 5"/>
 <Label x={658} y={121} size={18}>共用窗口：{HSRP_IP.vip}</Label><Label x={658} y={145} size={14}>虚拟 MAC：{HSRP_IP.mac}</Label>
 <Label x={1015} y={126} size={13}>虚拟身份，不是额外设备</Label><Label x={1015} y={149} size={12}>两台路由器各有真实接口地址</Label>
 {moving&&<><Label x={42} y={119} anchor="start" size={14}>IP 目的：{HSRP_IP.server}（资料站）</Label><Label x={42} y={146} anchor="start" size={13}>首跳帧的目的 MAC：{virtual?HSRP_IP.mac:'R1 真实 MAC'}</Label></>}
 <path d="M130 292H355" stroke="#96b9ab" strokeWidth="6" fill="none"/>
 {[['R1',205,state.up1,state.wan1],['R2',365,state.up2,true]].map(([id,y,up,wan])=><g key={String(id)}><path d={`M355 292 L645 ${y}`} stroke={up?'#96b9ab':'#c4b6b0'} strokeWidth="5" strokeDasharray={up?'':'8 6'} fill="none"/><path d={`M645 ${y} L900 292`} stroke={up&&wan?'#96b9ab':red} strokeWidth="5" strokeDasharray={up&&wan?'':'8 6'} fill="none"/></g>)}
 <path d="M900 292H1080" stroke="#96b9ab" strokeWidth="5"/>
 <ArtSprite art="studentA" x={30} y={168} w={83} h={102}/><ArtSprite art="laptop" x={91} y={252} w={96} h={69}/><Label x={134} y={342} size={16}>小安的电脑</Label><Label x={134} y={364} size={13}>{HSRP_IP.pc}/24</Label>
 <ArtSprite art="switch" x={301} y={262} w={110} h={62}/><Label x={355} y={346} size={16}>SW1 二层交换机</Label><Label x={355} y={369} size={12}>同一 VLAN · 只转发帧</Label>
 {(['R1','R2'] as const).map((id,i)=>{const y=i?365:205,up=i?state.up2:state.up1;return <g key={id} opacity={up?1:.48} data-hsrp-router={id}><ArtSprite art="networkRouter" x={594} y={y-40} w={104} h={67}/><Label x={736} y={y-14} anchor="start" size={15}>{id} · {i?HSRP_IP.r2:HSRP_IP.r1}</Label><Label x={736} y={y+8} anchor="start" size={13}>优先级 {i?100:state.priority1}</Label><Label x={548} y={y-15} anchor="end" size={13} color={!up?red:state.active===id?green:gold}>{!up?'断电':state.active===id?'Active · 转发':'Standby · 待命'}</Label>{!up&&<path d={`M613 ${y-28}L677 ${y+18}M677 ${y-28}L613 ${y+18}`} stroke={red} strokeWidth="7"/>}</g>;})}
 {state.active&&<g data-hsrp-badge transform={`translate(578 ${badgeY})`}><rect width="135" height="25" rx="12" fill={green}/><Label x={67} y={18} size={13} color="white">{s.before.active!==s.after.active&&!done?'交接窗口身份':'虚拟窗口责任人'}</Label></g>}
 <ArtSprite art="networkRouter" x={856} y={254} w={92} h={61}/><Label x={900} y={340} size={14}>R3 校外路由器</Label><ArtSprite art="server" x={1045} y={225} w={79} h={101}/><Label x={1085} y={350} size={15}>资料站</Label><Label x={1085} y={371} size={12}>{HSRP_IP.server}</Label>
 {!state.wan1&&<g><path d="M786 230L809 255M809 230L786 255" stroke={red} strokeWidth="5"/><Label x={865} y={213} size={12} color={red}>R1 上联中断</Label></g>}
 {s.mode==='election'&&<g data-hsrp-hello transform={`translate(${along([[645,205],[355,292],[645,365]],q)[0]} ${along([[645,205],[355,292],[645,365]],q)[1]})`}><circle r="25" fill="#e3efd7" stroke={green}/><Label x={0} y={4} size={12}>Hello</Label></g>}
 {s.mode==='arp'&&<g data-hsrp-arp transform={`translate(${along([[130,292],[355,292],[645,205],[355,292],[130,292]],q)[0]} ${along([[130,292],[355,292],[645,205],[355,292],[130,292]],q)[1]})`}><rect x="-35" y="-16" width="70" height="32" rx="9" fill="#f6dd9f"/><Label x={0} y={5} size={13}>{q<.5?'ARP 问':'ARP 答'}</Label></g>}
 {s.mode==='learn'&&s.after.active&&<g data-hsrp-learning transform={`translate(${along([[645,s.after.active==='R2'?365:205],[355,292]],q)[0]} ${along([[645,s.after.active==='R2'?365:205],[355,292]],q)[1]})`}><rect x="-44" y="-18" width="88" height="36" rx="10" fill="#f6dd9f" stroke={gold}/><Label x={0} y={5} size={13}>源帧 · 学习</Label></g>}
 {moving&&<g data-hsrp-packet transform={`translate(${packet[0]-24} ${packet[1]-20})`}><ArtSprite art="envelope" x={0} y={0} w={48} h={40}/>{done&&result.status!=='delivered'&&<path d="M4 3L44 38M44 3L4 38" stroke={red} strokeWidth="5"/>}</g>}
 <rect x="22" y="449" width="1156" height="59" rx="14" fill={timer?'#f9e7b8':'#e7eddd'}/>
 {timer?<><Label x={40} y={473} anchor="start" size={15}>距最后一次收到 R1 Hello：{elapsed.toFixed(1)} 秒</Label><rect x="480" y="468" width="450" height="16" rx="8" fill="#ded7bf"/><rect x="480" y="468" width={450*Math.min(1,elapsed/10)} height="16" rx="8" fill={elapsed>=10?red:gold}/><Label x={1140} y={480} anchor="end" size={14}>Hold = 10 秒</Label><Label x={42} y={497} anchor="start" size={12}>{s.after.up1?'R1 仍有 Hello；上联故障靠跟踪判别，不靠 LAN Hello 超时。':'示例假定故障紧随最后一次 Hello；实际等待时间取决于最后一次收到消息的时刻。'}</Label></>:<><Label x={42} y={473} anchor="start" size={15}>{moving?(done?outcome:'信件正在沿本次实际路径前进'):'记住：身份稳定，责任可以交接'}</Label><Label x={42} y={497} anchor="start" size={12}>单向路径示意 · R1/R2 的上游路由与 R3 回程须另行配置 · HSRP 不负责把丢失的数据重传</Label></>}
 {[
 {x:22,title:'① 电脑的默认网关',a:virtual?HSRP_IP.vip:HSRP_IP.r1,b:virtual?'不随 R1 / R2 换班而修改':'真实地址只属于 R1',color:virtual?green:red},
 {x:413,title:'② 电脑 ARP 表：IP → MAC',a:state.arp?(virtual?HSRP_IP.vip:HSRP_IP.r1)+' →':'尚未解析',b:state.arp?(virtual?HSRP_IP.mac:'R1 真实 MAC'):'播放 ARP 这一步后写入',color:green},
 {x:804,title:'③ SW1 的表：MAC → 端口',a:state.arp?(virtual?HSRP_IP.mac:'R1 真实 MAC'):'尚未学习',b:state.arp?(virtual?switchPort:'Fa0/23 → R1'):'收到帧后学习源 MAC',color:gold}
 ].map((card,i)=><g key={card.x} data-hsrp-card={i}><rect x={card.x} y="523" width="374" height="113" rx="16" fill="#fffdf8" stroke={card.color} strokeWidth="2"/><Label x={card.x+18} y={549} anchor="start" size={15}>{card.title}</Label><Label x={card.x+18} y={580} anchor="start" size={17} color={card.color}>{card.a}</Label><Label x={card.x+18} y={610} anchor="start" size={15}>{card.b}</Label></g>)}
 <rect x="22" y="652" width="1156" height="118" rx="18" fill="#e8ecdc"/><ArtSprite art="studentB" x={34} y={657} w={94} h={105}/>
 <Label x={151} y={682} anchor="start" size={18}>小白的观察笔记</Label>
 <Label x={151} y={713} anchor="start" size={16}>{virtual?'电脑继续找同一个窗口；背后换的是负责转发的路由器。':'这台电脑选了 R1 的真实地址，R2 接替虚拟窗口也帮不了这张错误门牌。'}</Label>
 <Label x={151} y={742} anchor="start" size={14}>{s.mode==='learn'?'注意：ARP 映射可以不变，交换机通向虚拟 MAC 的端口要更新。':s.mode==='preempt'?'维修后是否抢回，要看恢复设备的优先级与 preempt 配置。':s.mode==='fault'?'对比断电与断上联：前者停止 Hello，后者可能仍在发 Hello。':'比喻只解释身份交接：两台设备没有合体，也没有自动共享所有会话状态。'}</Label>
 </g>;
});
const story=hsrpStoryRun();
export default function HsrpStoryScene({step,p}:SceneProps){return <HsrpDiagram step={story[Math.min(step,story.length-1)]} p={p}/>;}
