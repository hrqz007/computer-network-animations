import {memo,useId} from 'react';
import {ArtSprite} from './StoryArt';
import {Label} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {ftpRun,ftpFrame,FTP_CLIENT,FTP_SERVER,ftpLocalCommand,ftpDataHandshake} from './ftpModel';
import type {FtpRun} from './ftpModel';
const ink='#294d50',green='#268473',gold='#bd832c',red='#b35749',blue='#477fa7';
const mainRun=ftpRun();
export const FtpDiagram=memo(function FtpDiagram({run,index,p}:{run:FtpRun;index:number;p:number}){
 const f=ftpFrame(run,index,p),s=f.current,t=f.transfer,v=f.active,q=f.p,id=useId().replaceAll(':',''),isOpen=s.effect==='data-open',segment=Math.min(2,Math.floor(q*3)),segmentP=q===1?1:q*3-segment,hand=ftpDataHandshake(t)[segment];
 const packet=isOpen?{lane:'data',from:hand.from,text:hand.flag}:s.packet;
 const moving=!!packet&&q<1,from=packet?.from??'client',lane=packet?.lane==='data'?'data':'control',y=lane==='data'?402:198,blocked=s.effect==='blocked',flightP=isOpen?segmentP:blocked?Math.min(.76,q):q,x=from==='client'?290+620*flightP:910-620*flightP;
 const currentText=isOpen?'数据握手 '+(segment+1)+'/3 · '+hand.flag+' · '+hand.sourcePort+' → '+hand.destinationPort:s.packet?.text??(s.effect==='data-close'?'本轮数据连接关闭，控制连接保留':s.key==='compare'?'看底部：第一只 SYN 由谁发起？':s.key==='direction'?'看底部：内容方向与建连方向分开':'服务台沟通 + 文件搬运');
 const localHasPdf=run.transfers.some(a=>a.op==='download'&&f.state[a.id].closed),serverHasWork=run.config.preset==='listing'||run.transfers.some(a=>a.op==='upload'&&f.state[a.id].closed);
 const percent=Math.floor(v.bytes/t.bytes*100),log=run.steps.filter(a=>a.packet?.lane==='control'&&f.received.includes(a.key)).slice(-2),comparison=['compare','direction'].includes(s.key),alpha=q<1?Math.sin(q*Math.PI)*4:0;
 return <g className="ftp-theater" data-ftp-scene={s.key} data-ftp-progress={q}>
 <defs><marker id={id+'arrow'} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill={gold}/></marker></defs>
 <rect width="1200" height="790" rx="25" fill="#f6f1df"/><rect x="18" y="16" width="1164" height="60" rx="16" fill="#e3ebda"/>
 <Label x={40} y={43} anchor="start" size={22}>文件服务站 · {s.chapter}</Label><Label x={1160} y={43} anchor="end" size={18}>{run.mode==='passive'?'被动 PASV':'主动 PORT'} · {t.op==='upload'?'上传作业':t.op==='download'?'下载讲义':'查看目录'}</Label><Label x={40} y={65} anchor="start" size={14}>逻辑上两条 TCP 连接，可以经过同一网卡、同一网线</Label>
 {[22,913].map((a,i)=><g key={a}><rect x={a} y="92" width="265" height="503" rx="22" fill={i?'#e9ecdd':'#e6eee3'} stroke="#c8d7c4"/><Label x={a+132} y={121} size={22}>{i?'老师的文件服务站':'小安的电脑'}</Label><Label x={a+132} y={147} size={15}>{i?FTP_SERVER:FTP_CLIENT}</Label></g>)}
 <g transform={'translate(0 '+alpha+')'}><ArtSprite art="studentA" x={28} y={169} w={103} h={155}/><ArtSprite art="laptop" x={119} y={196} w={150} h={113}/></g>
 <ArtSprite art="server" x={927} y={169} w={115} h={160}/><ArtSprite art="studentB" x={1055} y={167} w={105} h={158}/>
 <Label x={154} y={334} size={17}>{f.loggedIn?'已登录 · student':'客户端 FTP 程序'}</Label><Label x={1045} y={334} size={17}>{f.loggedIn?'已验证账号，逐项查权限':'FTP 服务器进程'}</Label>
 <rect x="38" y="351" width="233" height="65" rx="12" fill="#fffdf2"/><rect x="929" y="351" width="233" height="65" rx="12" fill="#fffdf2"/>
 <Label x={154} y={376} size={16}>控制端口 50000</Label><Label x={1045} y={376} size={16}>控制端口 21</Label>
 <Label x={154} y={400} size={16} color={gold}>数据端口 {v.listening||v.negotiated?t.clientPort:'待准备'}{v.listening&&run.mode==='active'?' · 等敲门':''}</Label><Label x={1045} y={400} size={16} color={gold}>数据端口 {run.mode==='active'?20:v.negotiated?t.serverPort:'待协商'}{v.listening&&run.mode==='passive'?' · 等敲门':''}</Label>
 <Label x={600} y={117} size={21} color={green}>① 服务台线路 · 控制连接</Label><Label x={600} y={143} size={15}>命令与回复走这里 · {f.control?'保持接通':'尚未接通 / 已关闭'}</Label>
 <path d="M287 198 H913" stroke={f.control?green:'#bacabc'} strokeWidth="8" strokeDasharray={f.control?undefined:'9 10'}/><circle cx="300" cy="198" r="10" fill={f.control?green:'#bacabc'}/><circle cx="900" cy="198" r="10" fill={f.control?green:'#bacabc'}/>
 <Label x={600} y={305} size={21} color={gold}>② 搬运通道 · 数据连接</Label><Label x={600} y={332} size={15}>{v.failed?'本次未能传输':v.connected?'数据连接已接通':v.closed?'本轮已关闭，控制连接可继续':'等待协商与建连'} · {run.mode==='passive'?'客户端发起':'服务器发起'}</Label>
 <path d="M287 402 H913" stroke={v.connected?gold:'#d8caaa'} strokeWidth="12" strokeDasharray={v.connected?undefined:'10 12'}/>
 <Label x={600} y={440} size={15} color={gold}>内容方向：{t.op==='upload'?'客户端 → 服务器':'服务器 → 客户端'} · 与建连方向分开看</Label>
 {[308,875].map((a,i)=><g key={a}><rect x={a-13} y="369" width="30" height="65" rx="5" fill="#fffaf0" stroke={gold} strokeWidth="3"/><path d={v.connected?'M'+(a-10)+' 371 l-15 -10 v62 l15 9':'M'+(a-8)+' 374 v54'} stroke={gold} strokeWidth="4" fill="#e8cd96"/><circle cx={a+7} cy="403" r="3" fill={gold}/>{v.listening&&(run.mode==='passive'?i===1:i===0)&&<Label x={a} y={358} size={14} color={gold}>监听</Label>}</g>)}
 {blocked&&<g><ArtSprite art="wall" x={324} y={349} w={92} h={95}/><Label x={370} y={463} color={red} size={16}>客户端防火墙</Label></g>}
 {moving&&<g data-ftp-flight data-ftp-from={from} data-ftp-lane={lane} transform={'translate('+x+' '+y+')'}><ArtSprite art={s.effect==='chunk'?'parcel':'envelope'} x={-32} y={-33-Math.sin(flightP*Math.PI)*9} w={64} h={60}/></g>}
 <rect x="322" y="233" width="556" height="42" rx="12" fill="#fffdf5" stroke="#d9ddc9"/><Label x={600} y={260} size={currentText.length>43?13:16} color={lane==='data'?gold:green}>{currentText}</Label>
 <Label x={600} y={475} size={16}>接收进度：{v.bytes.toLocaleString()} / {t.bytes.toLocaleString()} 字节</Label><rect x="353" y="491" width="494" height="17" rx="8" fill="#e4dcc6"/><rect x="353" y="491" width={494*percent/100} height="17" rx="8" fill={gold}/><Label x={600} y={534} size={18} color={v.failed?red:green}>{v.failed?'本次失败 · 没有文件到达':v.success?'226 已到达 · 本次成功':percent===100?'字节已到齐，继续看收尾与回执':percent?'正在搬运 · '+percent+'%':'尚无内容字节'}</Label>
 <Label x={600} y={565} size={15}>本地操作：{ftpLocalCommand(t)} · {f.binary?'按字节原样复制':'登录后选择 TYPE I'}</Label>
 <FileShelf x={38} label="本地文件夹" pdf={localHasPdf} work/><FileShelf x={929} label="服务器文件夹" pdf work={serverHasWork}/>
 {comparison?<g><rect x="22" y="611" width="1156" height="156" rx="18" fill="#fffdf4" stroke="#d0d9c7"/>
 <Label x={310} y={641} size={20}>{s.key==='compare'?'主动：服务器先发 SYN':'下载：服务器发送文件'}</Label><Label x={890} y={641} size={20}>{s.key==='compare'?'被动：客户端先发 SYN':'上传：客户端发送文件'}</Label>
 {[0,1].map(i=>{const cx=i*580;const left=i===1;const px=cx+(left?170+280*q:450-280*q);return <g key={i}><Label x={cx+90} y={694} size={16}>客户端</Label><Label x={cx+510} y={694} size={16}>服务器</Label><path d={left?'M'+(cx+155)+' 687 H'+(cx+448):'M'+(cx+448)+' 687 H'+(cx+155)} stroke={gold} strokeWidth="4" markerEnd={'url(#'+id+'arrow)'}/><ArtSprite art={s.key==='compare'?'envelope':'parcel'} x={px-20} y={648} w={40} h={36}/><Label x={cx+300} y={738} size={15}>{s.key==='compare'?'只比较发起建连；两种模式均可上传、下载':'只比较内容方向；主动、被动模式均适用'}</Label></g>;})}</g>:<g>
 <rect x="22" y="611" width="1156" height="65" rx="16" fill="#e7eadb"/>{[['协商端点',v.negotiated],['数据建连',v.connected||v.closed],['内容到齐',percent===100],['226 成功',v.success]].map(([label,done],i)=><g key={i}><circle cx={68+i*287} cy="643" r="18" fill={done?green:'#c5cbbb'}/><Label x={68+i*287} y={649} color="#fff" size={17}>{i+1}</Label><Label x={101+i*287} y={649} anchor="start" size={19}>{label}</Label></g>)}
 <Label x={35} y={707} anchor="start" size={15}>控制连接 · 最近收到</Label>{log.map((a,i)=><Label key={a.key} x={248} y={707+i*29} anchor="start" size={16} color={green}>{(a.packet!.from==='client'?'服务器收到：':'客户端收到：')+a.packet!.text}</Label>)}
 </g>}
 </g>;
});
function FileShelf({x,label,pdf,work}:{x:number;label:string;pdf:boolean;work:boolean}){return <g><rect x={x} y="433" width="233" height="145" rx="13" fill="#fffdf3" stroke="#c8d7c4"/><ArtSprite art="notebook" x={x+6} y={441} w={43} h={42}/><Label x={x+58} y={465} anchor="start" size={17}>{label}</Label><Label x={x+18} y={507} anchor="start" size={16} color={pdf?green:'#8b9486'}>{pdf?'✓ lesson.pdf':'— 尚无讲义副本'}</Label><Label x={x+18} y={540} anchor="start" size={16} color={work?green:'#8b9486'}>{work?'✓ homework.txt':'— 尚无作业副本'}</Label><Label x={x+18} y={564} anchor="start" size={12}>源文件保留；成功结果另看 226</Label></g>;}
export default function FtpStoryScene({step,p}:SceneProps){return <FtpDiagram run={mainRun} index={step} p={p}/>;}
