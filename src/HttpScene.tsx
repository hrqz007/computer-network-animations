import {memo,useId} from 'react';
import {ArtSprite} from './StoryArt';
import {Label} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {httpRun,httpFrame,httpPath,httpReply,HTTP_HOST,HTTP_IP} from './httpModel';
import type {HttpRun,HttpResource} from './httpModel';
const ink='#294d50',green='#268473',blue='#477fa7',gold='#b47f2d',red='#ac5c4d';
const names:Record<HttpResource,string>={html:'HTML · 结构',css:'CSS · 样式',js:'JS · 行为',image:'PNG · 插画'};
const defaultRun=httpRun();
export const HttpDiagram=memo(function HttpDiagram({run,index,p,clicked=false}:{run:HttpRun;index:number;p:number;clicked?:boolean}){
 const f=httpFrame(run,index,p),s=f.current,pk=s.packet,t=f.q*f.q*(3-2*f.q),id=useId().replace(/:/g,''),https=run.config.preset==='https',error=run.config.preset==='page404';
 const from=pk?.from==='dns'?[390,255]:pk?.from==='server'?[470,370]:[190,370],to=pk?.to==='dns'?[390,255]:pk?.to==='server'?[470,370]:[190,370];
 const actualImage=f.imagePainted&&f.decoded,brokenImage=f.imagePainted&&f.resources.image.status===404;
 const res=pk?.res??'html',reply=httpReply(res,run.config),showRequest=pk?.kind==='request'||['request-line','request-fields'].includes(s.key),showHead=pk?.kind==='headers'||pk?.kind==='response';
 const line1=showRequest?'GET '+httpPath(res,run.config)+' HTTP/1.1':showHead?'HTTP/1.1 '+reply.status+(reply.status===200?' OK':' Not Found'):pk?.label??f.stage;
 const line2=showRequest?'Host: '+HTTP_HOST:showHead?'Content-Type: '+reply.type:pk?(f.q<1?'还在途中；不能提前改变收件方的结果。':'本幕传递已完成，收件方可以继续处理。'):'每幕只突出一个动作，下面记录材料是否到齐。';
 const line3=showRequest?'首部之后是空行；本例 GET 无请求正文。':showHead?'Content-Length: '+reply.bytes+'（正文的字节数）':pk?.res?'当前资源：'+httpPath(pk.res,run.config):'信 / 包裹代表协议消息或资源，不对应一个 TCP 段。';
 return <g className="http-theater" data-http-scene={s.key} data-http-progress={f.q.toFixed(3)}>
 <defs><marker id={id} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill={green}/></marker></defs>
 <rect width="1200" height="790" rx="22" fill="#f7f3e6"/><path d="M0 570Q350 530 600 575T1200 550V790H0Z" fill="#e6efdf"/>
 <rect x="25" y="20" width="1150" height="54" rx="17" fill="#254f55"/><Label x={50} y={55} anchor="start" size={23} color="#fff9e8">HTTP 网页组装剧场</Label><Label x={1140} y={55} anchor="end" size={16} color="#e8f1df">{s.chapter}</Label>
 <g><rect x="30" y="94" width="1140" height="62" rx="15" fill="#fffdf4" stroke="#cdd8c3"/><Label x={48} y={119} anchor="start" size={14}>网址拆解</Label>{[[https?'https://':'http://',green,132],[HTTP_HOST,blue,230],[httpPath('html',run.config),ink,430],['#voyage',gold,880]].map(([v,color,x])=><Label key={String(x)} x={Number(x)} y={133} anchor="start" size={19} color={String(color)}>{v}</Label>)}<Label x={1110} y={117} size={13} color={gold}>片段不进请求</Label></g>
 <rect x="30" y="176" width="250" height="94" rx="18" fill="#fffdf5" stroke="#d1dac8"/><ArtSprite art="studentA" x={34} y={181} w={70} h={80}/><Label x={110} y={204} anchor="start" size={15}>想看铺缆船。</Label><Label x={110} y={230} anchor="start" size={13} color={green}>先查址，再取材料。</Label><Label x={110} y={253} anchor="start" size={12}>小安的浏览器</Label>
 <rect x="295" y="176" width="245" height="94" rx="18" fill="#eaf0e3" stroke="#c7d7c0"/><ArtSprite art="server" x={310} y={186} w={58} h={62}/><Label x={450} y={205} size={15}>DNS 解析器</Label><Label x={450} y={231} size={13}>{f.resolved?HTTP_IP:'先只回答地址'}</Label><Label x={450} y={255} size={12}>完整查址过程见 DNS 节</Label>
 <path d="M190 370H470" stroke={f.connected?green:'#c7d4c5'} strokeWidth="5" strokeDasharray={f.connected?undefined:'7 8'}/>
 <ArtSprite art="laptop" x={45} y={295} w={150} h={127}/><Label x={120} y={440} size={18}>浏览器所在电脑</Label><Label x={120} y={464} size={13} color={green}>{f.resolved?'DNS 已知 '+HTTP_IP:'DNS 尚未返回地址'}</Label>
 <ArtSprite art="server" x={440} y={300} w={95} h={110}/><Label x={475} y={440} size={18}>Web 服务器</Label><Label x={475} y={464} size={13}>{'端口 '+(https?443:80)}</Label>
 <rect x="245" y="290" width="160" height="39" rx="16" fill="#e1eadd"/><Label x={325} y={315} size={14} color={green}>{f.secure?'TLS 已保护 HTTP':f.connected?'TCP 连接已建立':'准备运输通道'}</Label>
 <Label x={315} y={414} size={13}>{'TCP：'+f.clientTcp+' / '+f.serverTcp}</Label>
 {pk&&<g><line x1={from[0]} y1={from[1]} x2={to[0]} y2={to[1]} stroke={green} strokeWidth="3" markerEnd={`url(#${id})`}/><g data-http-flight transform={`translate(${from[0]+(to[0]-from[0])*t} ${from[1]+(to[1]-from[1])*t})`}><ArtSprite art={['body','response'].includes(pk.kind)?'parcel':'envelope'} x={-24} y={-23} w={48} h={46}/></g></g>}
 <rect x="30" y="488" width="510" height="86" rx="17" fill="#fffdf5" stroke="#ccd8c4"/><Label x={48} y={517} anchor="start" size={18} color={blue}>{line1}</Label><Label x={48} y={544} anchor="start" size={14}>{line2}</Label><Label x={48} y={564} anchor="start" size={12}>{line3}</Label>
 <rect x="565" y="178" width="605" height="396" rx="18" fill="#fffdf5" stroke="#7b9a8f" strokeWidth="2"/>
 <rect x="565" y="178" width="605" height="42" rx="18" fill="#dce8d7"/><circle cx="584" cy="199" r="4" fill="#ba8067"/><circle cx="598" cy="199" r="4" fill="#c7aa6a"/><circle cx="612" cy="199" r="4" fill="#7ba78c"/><Label x={640} y={205} anchor="start" size={15}>{https?'HTTPS':'HTTP'} · 网络小站 {f.load?'· 加载结束':'· 正在加载'}</Label>
 {!f.painted?<g><Label x={865} y={258} size={19} color={green}>{f.dom?'浏览器内部结构草图':'浏览器窗口：页面尚未绘制'}</Label>{f.dom?<><Label x={865} y={291} size={14}>DOM 结构 ≠ 屏幕上的最终网页</Label>{(error?['h1 · 404 页面不在这里','p · 请检查网址路径。']:['h1 · 海缆的一天','p · 一艘船，把世界连起来。','img · /ship.png（还没有像素）','button · 我看懂了']).map((v,i)=><g key={v}><rect x="650" y={312+i*48} width="430" height="36" rx="9" fill={f.styled?'#e4efdc':'#f2f1e8'} stroke={f.layout?green:'#d8dfd0'} strokeDasharray={f.layout?undefined:'5 4'}/><Label x={668} y={336+i*48} anchor="start" size={15}>{error&&i===0?'h1 · 404 页面不在这里':v}</Label></g>)}</>:<><ArtSprite art="notebook" x={795} y={310} w={130} h={115}/><Label x={865} y={464} size={15}>等待资源，然后由浏览器解析和绘制</Label><Label x={865} y={498} size={14} color={gold}>服务器不会直接送来这张窗口截图</Label></>}</g>:error?<g><Label x={865} y={327} size={34} color={red}>404</Label><Label x={865} y={370} size={24}>页面不在这里</Label><Label x={865} y={410} size={16}>请检查网址路径。</Label><Label x={865} y={469} size={14}>这是服务器返回的错误 HTML，也能被绘制。</Label></g>:<g>
 <rect x="585" y="237" width="565" height="315" rx="12" fill="#eef3e7"/><Label x={615} y={271} anchor="start" size={25} color={green}>海缆的一天</Label><Label x={615} y={300} anchor="start" size={17}>一艘船，把世界连起来。</Label>
 <rect x="615" y="318" width="505" height="125" rx="12" fill={actualImage?'#dcece8':'#e5e9df'} stroke="#cbd7c5" strokeDasharray={actualImage?undefined:'6 6'}/>
 {actualImage?<><path d="M620 415Q690 400 760 416T910 416T1115 415" fill="none" stroke="#8bb6b7" strokeWidth="3"/><ArtSprite art="ship" x={717} y={323} w={300} h={114}/></>:<><Label x={865} y={368} size={19} color={brokenImage?red:'#647f76'}>{brokenImage?'图片未找到 · 404':f.decoded?'已解码，等待下一次绘制':'图片位置已经留好，像素还没画上来'}</Label><Label x={865} y={400} size={14}>{brokenImage?'替代说明：铺缆船插画':'标题已出现，并不表示所有资源都已加载。'}</Label></>}
 <rect x="615" y="457" width="145" height="37" rx="10" fill={green}/><Label x={687} y={482} size={17} color="white">我看懂了</Label><Label x={778} y={481} anchor="start" size={14} color={f.executed?green:gold}>{f.executed?'点击行为已绑定':'按钮可见，脚本行为尚未绑定'}</Label>
 <Label x={615} y={526} anchor="start" size={16}>{clicked&&f.executed?'我看懂了：网页由多种资源组成！':'点击按钮，留下你的回应。'}</Label>
 </g>}
 <rect x="30" y="594" width="1140" height="170" rx="18" fill="#fffdf4" stroke="#cbd6c2"/>
 <Label x={50} y={621} anchor="start" size={18}>本次资源清单</Label><Label x={1140} y={621} anchor="end" size={14}>{'HTTP 请求 '+f.requestCount+' 次 · 正文接收完成 '+f.completeCount+' 项'}</Label>
 {(Object.keys(names) as HttpResource[]).map((res,i)=>{const r=f.resources[res],color=r.status===404?red:green;return <g key={res}><rect x={50+i*280} y="637" width="260" height="81" rx="12" fill="#f0f4e9"/><Label x={65+i*280} y={660} anchor="start" size={17}>{names[res]}</Label><Label x={290+i*280} y={660} anchor="end" size={14} color={color}>{r.status??(r.requested?'请求中':'未请求')}</Label><rect x={65+i*280} y="674" width="230" height="9" rx="4" fill="#dbe3d3"/><rect x={65+i*280} y="674" width={230*r.progress} height="9" rx="4" fill={color}/><Label x={65+i*280} y={704} anchor="start" size={13}>{r.downloaded?'正文已收齐':r.progress?'正文接收 '+Math.floor(r.progress*100)+'%':r.status?'首部已收，等待正文':'尚无可用正文'}</Label></g>;})}
 <Label x={50} y={744} anchor="start" size={14}>{'DOMContentLoaded：'+(f.domContentLoaded?'已发生':'未发生')+'　｜　load：'+(f.load?'已发生（含成功或失败结果）':'未发生')+'　｜　'+(f.secure?'当前 HTTP 字段来自端点解密视角':'本例教学时序不代表所有浏览器的固定调度。')}</Label>
 </g>;
});
export default function HttpStoryScene({step,p}:SceneProps){return <HttpDiagram run={defaultRun} index={step} p={p}/>;}
