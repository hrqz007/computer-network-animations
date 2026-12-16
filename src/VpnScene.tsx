import {memo} from 'react';
import {ArtSprite} from './StoryArt';
import {Label} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {VPN_IP,VPN_STATUS,vpnFrame,vpnHeaders,vpnStoryRun} from './vpnModel';
import type {VpnPlace,VpnStep} from './vpnModel';
const teal='#357a76',gold='#b48239',red='#b65546';
const places:Record<VpnPlace,number[]>={A:[85,266],GA:[280,266],P1:[480,266],P2:[710,266],GB:[920,266],B:[1110,266]};
function position(a:VpnPlace,b:VpnPlace,p:number){const start=places[a],end=places[b];return [start[0]+(end[0]-start[0])*p,start[1]+(end[1]-start[1])*p];}
function Lock({x,y,open=false}:{x:number;y:number;open?:boolean}){return <g transform={`translate(${x} ${y})`} aria-hidden="true"><path d={open?'M-9 0V-11A10 10 0 0 1 11-11':'M-10 0V-10A10 10 0 0 1 10-10V0'} stroke={gold} strokeWidth="5" fill="none"/><rect x="-16" width="32" height="24" rx="5" fill={gold}/><circle cy="9" r="3" fill="#fff8e2"/><path d="M0 10V16" stroke="#fff8e2" strokeWidth="3"/></g>;}
export const VpnDiagram=memo(function VpnDiagram({step:s,p,peek=false}:{step:VpnStep;p:number;peek?:boolean}){
 const q=Math.max(0,Math.min(1,p)),state=vpnFrame(s,q),c=s.config,headers=vpnHeaders(state,c),done=q>=1,ipsec=c.mode==='ipsec',at=position(s.before.place,s.after.place,q),blocked=state.status!=='pending'&&state.status!=='success',changing=s.mode==='seal'||s.mode==='outer'||s.mode==='open';
 const raw=state.reply?'乙校回复：资料已收到':'甲校请求：请发实验资料',fieldX=changing?35+(1-q)*60:35,covered=state.encrypted&&!peek;
 const outer=state.wrapped?`${headers.outerSrc} → ${headers.outerDst}`:'尚无 / 已去掉隧道外层';
 return <g data-vpn-scene={s.key} data-vpn-progress={q.toFixed(3)} data-vpn-status={state.status} data-vpn-place={state.place} data-vpn-encrypted={state.encrypted} data-vpn-wrapped={state.wrapped} data-vpn-sa={state.sa}>
 <rect width="1200" height="790" rx="24" fill="#f6f1e5"/><rect x="22" y="18" width="1156" height="58" rx="16" fill="#dfe9df"/><Label x={42} y={44} anchor="start" size={21}>异地分校互联 · 公共道路上的专用信箱</Label><Label x={42} y={65} anchor="start" size={12}>{s.chapter}</Label><Label x={1155} y={48} anchor="end" size={16}>{ipsec?'IPsec ESP 隧道模式':'基础 GRE · 不加密'}</Label>
 <rect x="22" y="91" width="323" height="284" rx="18" fill="#edf2df"/><rect x="355" y="91" width="479" height="284" rx="18" fill="#e8eef1"/><rect x="844" y="91" width="334" height="284" rx="18" fill="#f3e9d9"/>
 <Label x={43} y={120} anchor="start" size={18}>甲校 · 192.168.10.0/24</Label><Label x={595} y={120} size={17}>运营商公共网络</Label><Label x={862} y={120} anchor="start" size={18}>乙校 · {c.overlap?'192.168.10.0':'192.168.20.0'}/24</Label>
 <path d="M280 227Q600 42 920 227" fill="none" stroke={state.sa?teal:'#b1b6b0'} strokeWidth="3" strokeDasharray="8 7"/><rect x="446" y="139" width="300" height="31" rx="12" fill="#fbfaf3"/><Label x={596} y={160} size={14}>{ipsec?(state.sa?'逻辑保护关系 · 两个单向 SA':'逻辑隧道示意 · 不是物理专线'):'逻辑 GRE 隧道 · 不是一条新网线'}</Label>
 <path d="M85 266H1110" stroke="#a9bdb4" strokeWidth="5" fill="none"/>
 {!c.underlay&&<><path d="M557 266H627" stroke={red} strokeWidth="6" strokeDasharray="7 6"/><path d="M583 248L610 281M610 248L583 281" stroke={red} strokeWidth="5"/></>}
 <ArtSprite art="studentA" x={35} y={157} w={70} h={84}/><ArtSprite art="laptop" x={48} y={242} w={75} h={52}/><Label x={85} y={319} size={14}>小安 · {VPN_IP.a}</Label><ArtSprite art="switch" x={148} y={247} w={57} h={37}/><Label x={175} y={305} size={11}>SW-A</Label>
 <ArtSprite art="networkRouter" x={238} y={231} w={84} h={55}/><Label x={280} y={315} size={15}>GA 甲校网关</Label><Label x={280} y={340} size={12}>{VPN_IP.wanA}</Label>
 <ArtSprite art="networkRouter" x={440} y={230} w={80} h={56}/><Label x={480} y={317} size={15}>P1</Label><ArtSprite art="networkRouter" x={670} y={230} w={80} h={56}/><Label x={710} y={317} size={15}>P2</Label><Label x={595} y={349} size={12}>按外层 IP 选路 · 不替校区解密</Label>
 <ArtSprite art="networkRouter" x={878} y={231} w={84} h={55}/><Label x={920} y={315} size={15}>GB 乙校网关</Label><Label x={920} y={340} size={12}>{VPN_IP.wanB}</Label><ArtSprite art="switch" x={988} y={247} w={57} h={37}/><Label x={1016} y={305} size={11}>SW-B</Label><ArtSprite art="server" x={1078} y={229} w={66} h={77}/><ArtSprite art="studentB" x={1068} y={151} w={65} h={80}/><Label x={1110} y={330} size={12}>{c.overlap?'192.168.10.20':VPN_IP.b}</Label>
 {!['intro','addresses','ike'].includes(s.mode)&&<g data-vpn-packet transform={`translate(${at[0]} ${at[1]-62})`}>
 <ArtSprite art={state.wrapped||state.encrypted?'parcel':'envelope'} x={-28} y={-28} w={56} h={51}/>{state.encrypted&&<Lock x={21} y={-5}/>} {blocked&&<><rect x="-42" y="-53" width="84" height="22" rx="8" fill="#edd2c7"/><Label x={0} y={-38} size={11}>停止</Label><path d="M-23-25L25 20M25-25L-23 20" stroke={red} strokeWidth="5"/></>}</g>}
 {s.mode==='ike'&&ipsec&&<g data-vpn-negotiation transform={`translate(${280+640*(q<.5?q*2:(1-q)*2)} 198)`}><rect x="-42" y="-17" width="84" height="32" rx="10" fill="#ffedbe" stroke={gold}/><Label x={0} y={4} size={13}>IKE 协商</Label></g>}
 <rect x="22" y="389" width="1156" height="196" rx="18" fill="#fffcf4" stroke="#d4dbc9"/><Label x={42} y={416} anchor="start" size={18}>跟着同一份数据，检查包装</Label><Label x={1154} y={416} anchor="end" size={13}>{peek?'教师透视 · 显示原始对照，不代表公网可读':'按当前加密状态显示'}</Label>
 <g data-vpn-wrapper transform={`translate(${fieldX} 0)`}>
 <rect x="0" y="435" width="735" height="45" rx="10" fill={state.wrapped?'#dbe9e4':'#eceee5'} stroke={state.wrapped?teal:'#c6cdbd'}/><Label x={15} y={462} anchor="start" size={15}>外层 IP：{outer}</Label><Label x={720} y={462} anchor="end" size={14}>{headers.protocol}</Label>
 <rect x="0" y="492" width="735" height="70" rx="11" fill={state.encrypted?'#d7e1df':'#fff0cc'} stroke={state.encrypted?teal:gold} strokeWidth="2"/>
 {covered?<><Label x={22} y={519} anchor="start" size={17}>密文载荷 · 内层地址与应用内容不可直接读取</Label><Label x={22} y={544} anchor="start" size={14}>7A · 2F · 91 · …（仅为密文示意，不是计算结果）</Label><Lock x={690} y={519}/></>:<><Label x={18} y={518} anchor="start" size={16}>内层 IP：{headers.innerSrc} → {headers.innerDst}</Label><Label x={18} y={545} anchor="start" size={14}>应用内容：{raw}{state.encrypted?'（教师对照）':''}</Label></>}
 {s.mode==='seal'&&ipsec&&!done&&!peek&&<g><rect data-vpn-sealing x="0" y="492" width={735*q} height="70" rx="11" fill="#a9c7be"/>{q>.52&&<Label x={20} y={534} anchor="start" size={16}>正在生成受保护载荷……</Label>}</g>}
 </g>
 <rect x="805" y="435" width="353" height="127" rx="12" fill="#eaf0e4"/>
 <Label x={823} y={461} anchor="start" size={16}>公网观察窗</Label><Label x={823} y={489} anchor="start" size={13}>{state.wrapped?'看得到：外层地址、协议、长度与时间':'尚未形成 / 已去掉隧道外包装'}</Label><Label x={823} y={516} anchor="start" size={14} color={state.encrypted?teal:gold}>{state.encrypted?'读不到：明文内层地址和应用内容':'当前内容未被本例 VPN 加密'}</Label><Label x={823} y={545} anchor="start" size={12}>{state.encrypted?'保护取决于正确配置与密钥安全':'内网段或 GRE 对照，不能标成密文'}</Label>
 <rect x="22" y="598" width="1156" height="61" rx="14" fill={blocked?'#f2ddce':'#e4eadb'}/><Label x={42} y={623} anchor="start" size={16}>{state.forwardDelivered?'乙校请求已到达':'乙校尚未收到请求'}　｜　{state.replyDelivered?'小安回复已收到':'小安尚未收到回复'}</Label><Label x={42} y={647} anchor="start" size={13}>{blocked?VPN_STATUS[state.status]:ipsec?`ESP 计数（本次教学包）：GA 加密 ${state.encA} / 解密 ${state.decA}；GB 加密 ${state.encB} / 解密 ${state.decB}`:'GRE 不会增加 ESP 加解密计数；能 ping 通不等于已加密。'}</Label>
 <rect x="22" y="672" width="1156" height="98" rx="17" fill="#eee8d9"/><ArtSprite art="notebook" x={36} y={682} w={93} h={77}/><Label x={149} y={700} anchor="start" size={18}>这一幕，分清两个层次</Label><Label x={149} y={730} anchor="start" size={16}>{s.mode==='verify'?'到达 VPN 网关，不等于已经通过验证，更不等于内网应用成功。':state.reply?'去程成功以后，还要有反向路由、反向策略和可用的返回路径。':'内层告诉我们“最终给谁”；外层告诉公网“先送到哪个 VPN 网关”。'}</Label><Label x={149} y={754} anchor="start" size={13}>站点到站点互联 · 两地仍是不同子网与广播域 · 本动画不建立真实 VPN 连接</Label>
 </g>;
});
const story=vpnStoryRun();
export default function VpnStoryScene({step,p}:SceneProps){return <VpnDiagram step={story[Math.min(step,story.length-1)]} p={p}/>;}
