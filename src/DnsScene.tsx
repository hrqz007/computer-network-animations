import {memo,useId} from 'react';
import {ArtSprite} from './StoryArt';
import {Label} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {DNS_DEFAULT,DNS_NAME,dnsRun,dnsFrame} from './dnsModel';
import type {DnsNode,DnsRun} from './dnsModel';
const ink='#284b50',green='#278478',gold='#b27c2c',blue='#467fb4';
const nodes:Record<DnsNode,{x:number;y:number;title:string;sub:string}>={client:{x:145,y:315,title:'访客的小电脑',sub:'本机缓存空'},resolver:{x:435,y:315,title:'递归解析器 · 查址助手',sub:'替请求者负责到底'},root:{x:915,y:165,title:'根服务器 · .',sub:'知道 com 该找谁'},tld:{x:915,y:335,title:'com 顶级域服务器',sub:'知道 example.com 该找谁'},auth:{x:915,y:505,title:'example.com 权威服务器',sub:'掌管 www 的 A 记录'},web:{x:145,y:515,title:'网站服务器',sub:'DNS 之后，才访问网站'}};
const anchors:Record<DnsNode,[number,number]>={client:[245,320],resolver:[535,320],root:[800,170],tld:[800,340],auth:[800,510],web:[245,510]};
function route(from:DnsNode,to:DnsNode):[number,number,number,number]{
 if(from==='client'&&to==='web')return [145,390,145,450];
 if(from==='client'&&to==='resolver')return [245,315,320,315];
 if(from==='resolver'&&to==='client')return [320,340,245,340];
 const a=anchors[from],b=anchors[to];return [...a,...b];
}
const defaultRun=dnsRun(DNS_DEFAULT);
export const DnsDiagram=memo(function DnsDiagram({run,index,p,fields=false}:{run:DnsRun;index:number;p:number;fields?:boolean}){
 const f=dnsFrame(run,index,p),s=f.current,packet=s.packet,arrow=useId().replace(/:/g,''),progress=f.q*f.q*(3-2*f.q);
 const points=packet?route(packet.from,packet.to):null;
 const isCache=s.key.includes('hit')||s.key.includes('expiry')||s.key==='expired';
 return <g className="dns-theater" data-dns-scene={s.key} data-dns-progress={f.q.toFixed(3)}>
 <defs><marker id={arrow} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M0 0L10 5L0 10Z" fill={packet?.kind==='referral'?gold:green}/></marker></defs>
 <rect width="1200" height="790" rx="22" fill="#f7f3e6"/>
 <path d="M0 570Q300 535 600 570T1200 565V790H0Z" fill="#e8efdf"/>
 <rect x="25" y="20" width="1150" height="58" rx="18" fill="#244f54"/>
 <Label x={55} y={56} anchor="start" size={21} color="#fff9e8">DNS 查址剧场</Label><Label x={1145} y={55} anchor="end" size={17} color="#e5efdb">{s.chapter+' · 教学时钟 '+Math.floor(f.now)+'s'}</Label>
 <rect x="35" y="100" width="590" height="76" rx="15" fill="#fffdf5" stroke="#d5dfcd"/>
 <ArtSprite art="studentA" x={43} y={100} w={72} h={76}/>
 <Label x={125} y={128} anchor="start" size={15}>小安与同学：想知道名字背后的地址</Label>
 <Label x={125} y={157} anchor="start" size={21} color={green}>{DNS_NAME}</Label>
 <path d="M245 315H320M535 320L800 170M535 320L800 340M535 320L800 510" fill="none" stroke="#d4d9c9" strokeWidth="5" strokeDasharray="8 8"/>
 <Label x={625} y={204} size={14} color={gold}>迭代问路 · 助手逐站询问</Label>
 {Object.entries(nodes).map(([id,n])=>{
  const active=s.focus===id,server=id!=='client';
  return <g key={id} opacity={id==='web'&&!f.web&&s.key!=='website'?.65:1}>
   {active&&<rect x={n.x-119} y={n.y-73} width="238" height="150" rx="22" fill="#e6eee0" stroke={green} strokeWidth="3"/>}
   <ArtSprite art={server?'server':'laptop'} x={n.x-50} y={n.y-64} w={100} h={93}/>
   <Label x={n.x} y={n.y+45} size={id==='auth'?16:17} color={ink}>{n.title}</Label>
   <Label x={n.x} y={n.y+66} size={13} color="#5c7472">{id==='auth'?f.authoritative:id==='client'?'访客 '+f.visit+' · '+(f.clientIp||'等待最终 IP'):n.sub}</Label>
  </g>;
 })}
 <rect x="316" y="204" width="238" height="29" rx="14" fill="#dceadc"/>
 <Label x={435} y={224} size={14} color={green}>递归委托：小安只等助手的结果</Label>
 <g transform="translate(338 424)"><ArtSprite art="studentB" x={0} y={0} w={75} h={96}/><rect x="78" y="12" width="245" height="76" rx="16" fill="#fffdf5" stroke="#c7d7bd"/><Label x={200} y={42} size={16}>{f.valid?'我有一张还有效的便签！':f.cache?'旧便签过期了，要再查。':'先翻笔记，再出门问路。'}</Label><Label x={200} y={68} size={14} color={green}>{f.clientIp?'已经把答案交给访客。':'上游查询已发出 '+f.upstream+' 次'}</Label></g>
 {points&&<g><line x1={points[0]} y1={points[1]} x2={points[2]} y2={points[3]} stroke={packet!.kind==='referral'?gold:green} strokeWidth="4" markerEnd={`url(#${arrow})`}/><ArtSprite art={packet!.kind==='web'?'parcel':'envelope'} x={points[0]+(points[2]-points[0])*progress-25} y={points[1]+(points[3]-points[1])*progress-24} w={50} h={48}/></g>}
 <rect x="30" y="600" width="550" height="160" rx="18" fill="#fffdf4" stroke={isCache?green:'#cdd7c2'} strokeWidth={isCache?2:1}/>
 <ArtSprite art="notebook" x={37} y={610} w={83} h={91}/>
 <Label x={130} y={629} anchor="start" size={18}>助手的地址便签 · A 记录缓存</Label>
 <Label x={130} y={659} anchor="start" size={22} color={f.valid?green:'#a8624d'}>{f.cache?f.cache.ip+(f.valid?' · 有效':' · 已到期'):'空白：还没有网站 IP'}</Label>
 <rect x="130" y="674" width="410" height="12" rx="6" fill="#e3e6db"/>
 <rect x="130" y="674" width={410*Math.min(1,f.ttl/run.config.ttl)} height="12" rx="6" fill={green}/>
 <Label x={130} y={711} anchor="start" size={15}>{'剩余 TTL：'+Math.ceil(f.ttl)+'s · 原始 TTL：'+run.config.ttl+'s'}</Label>
 <Label x={50} y={741} anchor="start" size={14}>{f.delegation?'另存一张路条：example.com 权威委派仍有效（600s）。':'委派指引：本例从空缓存开始，先使用根提示。'}</Label>
 <rect x="600" y="600" width="570" height="160" rx="18" fill="#fffdf4" stroke="#cdd7c2"/>
 <Label x={625} y={629} anchor="start" size={18} color={packet?.kind==='referral'?gold:blue}>{packet?(packet.kind==='referral'?'路条，不是网站 IP':packet.kind==='query'?'正在问地址':packet.kind==='web'?'DNS 完成之后的访问':'地址答案'):'这一刻，谁知道了什么？'}</Label>
 <Label x={625} y={663} anchor="start" size={19}>{packet?.label||(f.clientIp?'访客已知道：'+f.clientIp:'访客还在等；不提前揭示答案。')}</Label>
 <Label x={625} y={693} anchor="start" size={14}>{packet?(f.q<1?'信正在路上；到达后才更新收件方。':'信已送达，收件方可以处理。'):(f.web?'网站访问已开始；连接与网页步骤未展开。':'根和 com 管指路；权威服务器给本例 A 记录。')}</Label>
 <Label x={625} y={724} anchor="start" size={14} color={green}>{fields&&packet?.rd!==undefined?'查询字段：QTYPE=A · RD='+packet.rd:packet?.ttl!==undefined?'回复携带 TTL='+packet.ttl+'s，不给缓存自动续期。':'所有地址、TTL 与服务器数量均为教学设定。'}</Label>
 </g>;
});
export default function DnsStoryScene({step,p}:SceneProps){return <DnsDiagram run={defaultRun} index={step} p={p}/>;}
