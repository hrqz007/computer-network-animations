import {memo} from 'react';
import {ArtSprite} from './StoryArt';
import {Label} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {wifiFrame,wifiStoryRun} from './wifiModel';
import type {WifiStep} from './wifiModel';
const teal='#337c73',gold='#ab7c32',red='#ae5348';
type Point=[number,number];
export function wifiPoint(points:Point[],p:number):Point{const lens=points.slice(1).map((v,i)=>Math.hypot(v[0]-points[i][0],v[1]-points[i][1])),total=lens.reduce((a,b)=>a+b,0);let d=Math.max(0,Math.min(1,p))*total;for(let i=0;i<lens.length;i++){if(d<=lens[i]||i===lens.length-1){const f=lens[i]?d/lens[i]:0;return [points[i][0]+(points[i+1][0]-points[i][0])*f,points[i][1]+(points[i+1][1]-points[i][1])*f];}d-=lens[i];}return points[0];}
export const WifiDiagram=memo(function WifiDiagram({step:s,p}:{step:WifiStep;p:number}){
 const q=Math.max(0,Math.min(1,p)),v=wifiFrame(s,q),m=s.motion,bad=v.status!=='pending'&&v.status!=='success';
 const air:Point[]=[[253,320],[530,295]],dns:Point[]=[[565,310],[765,310],[1017,230]],web:Point[]=[[253,320],[530,295],[765,310],[1017,440]],points=m?.path==='web'?web:m?.path==='dns'?dns:m?.path==='uplink'?dns.slice(0,2):air;
 const fraction=m?.drop?q*.3:q,xy=wifiPoint(m?.reverse?[...points].reverse():points,fraction);
 const lights=[['发现热点',v.found],['无线安全连接',v.secure],['应用 IP 配置',!!v.ip],['本次网页成功',v.page]] as const;
 return <g data-wifi-scene={s.key} data-wifi-progress={q.toFixed(3)} data-wifi-found={v.found} data-wifi-associated={v.associated} data-wifi-secure={v.secure} data-wifi-ip={v.ip} data-wifi-lease={v.lease} data-wifi-gateway={v.gatewayMac} data-wifi-resolved={v.resolved} data-wifi-tcp={v.tcp} data-wifi-tls={v.tls} data-wifi-response={v.response} data-wifi-page={v.page} data-wifi-status={v.status}>
 <rect width="1200" height="790" rx="24" fill="#f7f2e7"/>
 <rect x="22" y="17" width="1156" height="66" rx="17" fill="#e1eadd"/><Label x={42} y={45} anchor="start" size={21}>手机接入 Wi-Fi：从教室到互联网</Label><Label x={42} y={69} anchor="start" size={13}>{s.chapter}</Label><Label x={1156} y={45} anchor="end" size={12}>本幕：{s.layer}</Label>
 <rect x="22" y="98" width="276" height="503" rx="23" fill="#e5eee3"/>
 <Label x={45} y={125} anchor="start" size={18}>小安的手机</Label><ArtSprite art="phone" x={42} y={139} w={235} h={435}/>
 <rect x="71" y="190" width="169" height="302" rx="16" fill="#fcfcf5"/>
 <Label x={155} y={214} size={15} color={teal}>WLAN</Label><Label x={155} y={236} size={11}>蜂窝回退：关闭（本例）</Label>
 <rect x="80" y="248" width="151" height="45" rx="9" fill={v.found?'#d8e8d7':'#efede2'}/><Label x={155} y={267} size={13}>{v.found?'Classroom-WiFi':'正在寻找热点…'}</Label><Label x={155} y={285} size={10}>{v.found?'WPA2-Personal · 本例 2.4 GHz':'监听可用信道'}</Label>
 <Label x={155} y={316} size={11} color={bad?red:teal}>{v.phone}</Label>
 <Label x={85} y={344} anchor="start" size={11}>IP：{v.ip||'尚未配置'}</Label><Label x={85} y={367} anchor="start" size={11}>网关：{v.gateway||'尚未配置'}</Label><Label x={85} y={390} anchor="start" size={11}>DNS：{v.dns||'尚未配置'}</Label>
 {v.page?<g data-wifi-webpage><rect x="82" y="405" width="148" height="72" rx="8" fill="#d5e9d5"/><Label x={156} y={426} size={15} color={teal}>网络课堂</Label><rect x="94" y="439" width="120" height="6" rx="3" fill="#78a99c"/><rect x="94" y="452" width="88" height="6" rx="3" fill="#a8c5ae"/><Label x={156} y={472} size={10}>页面已显示 ✓</Label></g>:<><Label x={155} y={429} size={12}>网页：{v.response?'已收响应，待绘制':'尚未显示'}</Label><Label x={155} y={454} size={10}>{v.resolved?'网站 IP '+v.resolved:'learn.example 尚未解析'}</Label><Label x={155} y={477} size={10}>{v.selected?'示例密码 ••••••••':'先选网络，再建立连接'}</Label></>}
 <Label x={155} y={584} size={12}>界面文案为教学示意</Label>
 <rect x="318" y="98" width="561" height="503" rx="23" fill="#eeefdf"/>
 <Label x={338} y={125} anchor="start" size={18}>无线接入与家庭网关</Label><Label x={338} y={149} anchor="start" size={12}>SSID：Classroom-WiFi　BSSID：02:11:22:33:44:55</Label>
 <rect x="897" y="98" width="281" height="503" rx="23" fill="#eee7db"/>
 <path d="M253 320L530 295" stroke={v.secure?teal:'#a7b6a3'} strokeWidth="5" strokeDasharray="10 7"/>
 <path d="M565 310H765L1017 230M765 310L1017 440" stroke="#9db7a4" strokeWidth="6" fill="none"/>
 <ArtSprite art="router" x={458} y={171} w={191} h={155}/><Label x={551} y={350} size={17}>同一盒子，多个角色</Label>
 <ArtSprite art="networkRouter" x={722} y={249} w={88} h={75}/><Label x={766} y={346} size={13}>上游路由器</Label><Label x={705} y={216} size={12}>WAN 203.0.113.2</Label><Label x={705} y={235} size={11}>经上游转发到示例外网</Label>
 {v.secure&&<g data-wifi-air-lock transform="translate(347 272)"><rect x="-11" y="-4" width="22" height="19" rx="4" fill={teal}/><path d="M-6-4V-10A6 6 0 0 1 6-10V-4" fill="none" stroke={teal} strokeWidth="3"/><Label x={0} y={36} size={10}>无线链路保护</Label></g>}
 {!s.config.wan&&s.key.includes('wan')&&<path d="M655 295L680 325M680 295L655 325" stroke={red} strokeWidth="6"/>}
 <rect x="337" y="373" width="522" height="203" rx="15" fill="#fffdf6"/>
 {[['AP 接入',v.associated?'已有关联记录':'尚未关联'],['WPA2 安全',v.secure?'数据通道可用':`密钥握手 ${v.keyStage} / 4`],['DHCP 服务',v.lease?'租约已确认':v.offer?'提议 .100，尚未确认':'等待地址申请'],['网关路由',v.gatewayMac?'已知网关 MAC':'尚无网关 MAC 记录']].map(([label,value],i)=><g key={label}><rect x="350" y={388+i*43} width="91" height="30" rx="8" fill={i===1&&v.secure?'#cce2d2':'#e9eddd'}/><Label x={395} y={409+i*43} size={13}>{label}</Label><Label x={454} y={408+i*43} anchor="start" size={13}>{value}</Label></g>)}
 <Label x={918} y={125} anchor="start" size={18}>外部服务（示例网络）</Label>
 <ArtSprite art="server" x={978} y={154} w={83} h={101}/><Label x={1033} y={279} size={15}>DNS 203.0.113.53</Label><Label x={1033} y={302} size={12}>负责查名字对应的 IP</Label>
 <ArtSprite art="dataCenter" x={947} y={350} w={164} h={118}/><Label x={1033} y={491} size={15}>网站 198.51.100.20</Label><Label x={1033} y={514} size={12}>learn.example</Label><Label x={1033} y={541} size={12}>TCP：{v.tcp?'已建立':'未建立'}　TLS：{v.tls?'已建立':'未建立'}</Label><Label x={1033} y={568} size={11}>文档地址；不连接真实外网</Label>
 {m?.kind==='wave'&&<g data-wifi-waves>{[0,1,2].map(i=>{const f=(q+i/3)%1,cx=m.reverse?510:260;return <circle key={i} cx={cx} cy={290} r={18+f*130} fill="none" stroke={teal} strokeWidth="3" opacity={(1-f)*.45}/>;})}</g>}
 {m&&(m.kind==='frame'||m.kind==='wave')&&<g data-wifi-packet transform={`translate(${xy[0]} ${xy[1]-29})`}><ArtSprite art="envelope" x={-25} y={-19} w={50} h={38}/>{m.protected&&<rect x="16" y="0" width="13" height="14" rx="3" fill={teal}/>}<g transform={`translate(${Math.max(420,xy[0])-xy[0]} 0)`}><rect x="-107" y="-51" width="214" height="25" rx="10" fill="#fff9e7" stroke="#c5ae78"/><Label x={0} y={-34} size={11}>{m.label}</Label></g>{q>=1&&m.drop&&<path d="M-20-20L20 20M20-20L-20 20" stroke={red} strokeWidth="5"/>}</g>}
 <rect x="22" y="615" width="1156" height="64" rx="17" fill="#e3e9d9"/>{lights.map(([name,on],i)=><g key={name} data-wifi-light={i} data-on={on}><circle cx={48+i*290} cy={646} r="10" fill={on?teal:'#bac2ae'}/><Label x={68+i*290} y={651} anchor="start" size={15}>{name}：{on?'完成':'未完成'}</Label></g>)}
 <rect x="22" y="693" width="1156" height="80" rx="17" fill={bad?'#f4e3d6':'#ede6d4'}/><ArtSprite art="studentA" x={31} y={697} w={66} h={71}/><Label x={112} y={721} anchor="start" size={15} color={bad?red:teal}>{bad?'排障提示：'+s.title:v.page?'小安：原来“Wi-Fi 已连接”只是上网过程中的一步！':'小安：先看四盏状态灯，别把“发现、连接、地址、上网”混为一谈。'}</Label>
 {m?.kind==='timer'?<g><rect x="112" y="738" width="480" height="11" rx="5" fill="#dfcbb0"/><rect data-wifi-timer x="112" y="738" width={480*q} height="11" rx="5" fill={gold}/><Label x={620} y={749} anchor="start" size={12}>等待示意，不代表真实秒数</Label></g>:<Label x={112} y={750} anchor="start" size={12}>{m?.kind==='render'?`浏览器绘制进度：${Math.round(q*100)}%`:'动画只放大流程，不测速度；无线电波、加密和多次交换均有教学简化。'}</Label>}
 </g>;
});
const story=wifiStoryRun();
export default function WifiStoryScene({step,p}:SceneProps){return <WifiDiagram step={story[Math.min(step,story.length-1)]} p={p}/>;}
