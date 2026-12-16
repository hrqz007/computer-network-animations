export type HttpPreset='normal'|'slow'|'image404'|'page404'|'https';
export type HttpConfig={preset:HttpPreset};
export const HTTP_DEFAULT:HttpConfig={preset:'normal'};
export type HttpResource='html'|'css'|'js'|'image';
export const HTTP_HOST='www.example.com',HTTP_IP='192.0.2.80';
export const HTTP_HTML=`<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8">
<title>网络小站</title><link rel="stylesheet" href="/style.css">
<script defer src="/app.js"></script></head><body>
<h1 id="voyage">海缆的一天</h1><p>一艘船，把世界连起来。</p>
<img src="/ship.png" width="280" height="100" alt="铺缆船插画">
<button id="learn">我看懂了</button><p id="note">点击按钮，留下你的回应。</p>
</body></html>`;
export const HTTP_CSS='body{background:#eef3e7;color:#23584e;font-family:sans-serif}h1{color:#237f71}img{object-fit:contain}button{background:#237f71;color:white}';
export const HTTP_JS="document.querySelector('#learn').addEventListener('click',()=>{document.querySelector('#note').textContent='我看懂了：网页由多种资源组成！';});";
const ERROR_HTML='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>没有找到</title><h1>404：页面不在这里</h1><p>请检查网址路径。</p></html>';
const ERROR_IMAGE='Image not found';
export const byteLength=(s:string)=>new TextEncoder().encode(s).length;
export type HttpReply={status:200|404;type:string;bytes:number;body:string};
export const httpPath=(res:HttpResource,config:HttpConfig)=>res==='html'?(config.preset==='page404'?'/missing.html?from=class':'/index.html?from=class'):res==='css'?'/style.css':res==='js'?'/app.js':'/ship.png';
export const httpUrl=(config:HttpConfig)=>(config.preset==='https'?'https':'http')+'://'+HTTP_HOST+httpPath('html',config)+'#voyage';
export function httpReply(res:HttpResource,config:HttpConfig):HttpReply{
 if(res==='html'&&config.preset==='page404')return {status:404,type:'text/html; charset=utf-8',bytes:byteLength(ERROR_HTML),body:ERROR_HTML};
 if(res==='image'&&config.preset==='image404')return {status:404,type:'text/plain; charset=utf-8',bytes:byteLength(ERROR_IMAGE),body:ERROR_IMAGE};
 const body=res==='html'?HTTP_HTML:res==='css'?HTTP_CSS:res==='js'?HTTP_JS:'[PNG 二进制正文省略；教学长度 12000 字节]';
 return {status:200,type:res==='html'?'text/html; charset=utf-8':res==='css'?'text/css; charset=utf-8':res==='js'?'text/javascript; charset=utf-8':'image/png',bytes:res==='image'?12000:byteLength(body),body};
}
export function httpRequestText(res:HttpResource,config:HttpConfig){return `GET ${httpPath(res,config)} HTTP/1.1\r\nHost: ${HTTP_HOST}\r\nAccept: ${res==='html'?'text/html':res==='css'?'text/css':res==='image'?'image/png':'*/*'}\r\n\r\n`;}
export function httpResponseHead(res:HttpResource,config:HttpConfig){const r=httpReply(res,config);return `HTTP/1.1 ${r.status} ${r.status===200?'OK':'Not Found'}\r\nContent-Type: ${r.type}\r\nContent-Length: ${r.bytes}\r\n\r\n`;}
export type HttpPacket={kind:'dns-query'|'dns-answer'|'syn'|'synack'|'ack'|'tls'|'request'|'headers'|'body'|'response';from:'browser'|'server'|'dns';to:'browser'|'server'|'dns';label:string;res?:HttpResource};
type HttpAction='resolved'|'syn-received'|'synack-received'|'connected'|'secure'|'dom'|'style'|'layout'|'paint'|'execute'|'decode'|'repaint'|'load'|'error-paint';
export type HttpStep={key:string;title:string;body:string;cue:string;chapter:string;packet?:HttpPacket;done?:HttpAction;res?:HttpResource};
export type HttpRun={config:HttpConfig;steps:HttpStep[]};
export function httpRun(config:HttpConfig=HTTP_DEFAULT):HttpRun{
 if(!['normal','slow','image404','page404','https'].includes(config.preset))throw new Error('HTTP 场景无效');
 const steps:HttpStep[]=[];const add=(key:string,title:string,body:string,cue:string,chapter:string,extra:Partial<HttpStep>={})=>steps.push({key,title,body,cue,chapter,...extra});
 const send=(kind:HttpPacket['kind'],from:HttpPacket['from'],to:HttpPacket['to'],label:string,res?:HttpResource)=>({kind,from,to,label,res});
 const c='第一章 · 从网址找到入口';
 add('intro','小安输入网址：想看一艘铺缆船','浏览器收到一条网址，要做的不只是把名字交给服务器。本次先找到服务，再索取页面资源，最后由浏览器把它们组合成可见网页。','右侧会逐步长出网页；服务器不直接寄来一张屏幕截图。',c);
 add('url','拆开网址，分清每一部分',`本例采用 ${config.preset==='https'?'https':'http'} 协议，主机名是 ${HTTP_HOST}；路径指定页面，?from=class 是查询部分，#voyage 是浏览器使用的片段标识。`,'HTTP 请求目标含路径和查询，不包含 # 后面的片段。',c);
 add('ready','先确认电脑已经具备网络配置','假定电脑已有有效 IP、掩码、网关与 DNS 设置，链路可用。DHCP 可以帮助获得这些配置，但不是每输入一次网址就重新获取租约。','接上前一节 DHCP；本例不重演 ARP、路由和重传。',c);
 add('dns-query','先问 DNS：这个主机名对应哪个地址？','本例没有可用 DNS 缓存，所以请求解析器查询主机名。DNS 不负责寻找网页路径，更不会把 HTML、图片一起返回。','DNS 只查 www.example.com，不查整条网址。',c,{packet:send('dns-query','browser','dns','查询主机名的 A 记录')});
 add('dns-answer','地址答案回来了，才知道去哪里连接','解析器返回教学地址 192.0.2.80。收到回答后，浏览器才知道本例连接的目标 IP；解析器内部的根、顶级域、权威查询见上一节。','DNS 答案 ≠ HTTP 响应；这里只拿到了地址。',c,{packet:send('dns-answer','dns','browser',HTTP_IP),done:'resolved'});
 add('connection','把应用协议与运输通道分开','本节选择 HTTP/1.1，经一条 TCP 持久连接传输；本例未复用既有连接。先建立连接，才在其上交换请求和响应。','不是所有 HTTP 版本都依赖 TCP；HTTP/3 使用 QUIC。',c);
 add('syn','握手第一步：客户端请求建立 TCP 连接',`客户端向服务器 ${config.preset==='https'?'443':'80'} 端口发 SYN。本步只建立运输通道的条件，还没有发出 GET，也没有传网页。`,'端口帮助找到 Web 服务，IP 帮助找到主机。',c,{packet:send('syn','browser','server','TCP SYN'),done:'syn-received'});
 add('synack','握手第二步：服务器回复 SYN + ACK','服务器回应连接请求，报文到达后客户端知道对端可以响应。此时这个 ACK 属于 TCP，不是网站处理请求后返回的 200 OK。','别把 TCP ACK 和 HTTP 状态码混成同一件事。',c,{packet:send('synack','server','browser','TCP SYN + ACK'),done:'synack-received'});
 add('tcp-ack','握手第三步：确认到达，连接就绪','客户端的确认到达服务器，本例两端连接建立完成。随后同源 HTML、样式、脚本和图片请求都复用这一条连接，便于观察。','一次连接可以承载多组 HTTP 请求与响应。',c,{packet:send('ack','browser','server','TCP ACK'),done:'connected'});
 if(config.preset==='https'){
  add('tls-start','HTTPS 多一步：先建立受保护的通道','本例在 TCP 连接上协商 TLS，验证服务器证书中的域名与信任链等信息，并建立加密保护。此幕将复杂的握手细节合并说明。','不是把协议名改成 https，明文就自动变安全。',c);
  add('tls-ready','TLS 校验通过后，再传 HTTP 内容','教学设定证书校验和握手成功，之后请求与响应由 TLS 保护。为讲解字段，动画展示端点解密后的内容，不表示旁观者能直接读到明文。','HTTPS 保护传输与身份验证，不保证网站内容本身可信。',c,{packet:send('tls','server','browser','TLS 就绪 · 端点解密观察'),done:'secure'});
 }
 const c2='第二章 · 一问一答，先取 HTML';
 add('request-line','写请求第一行：请给我这条路径','请求方法 GET 表示获取资源，本例请求目标是路径加查询部分；HTTP/1.1 表示消息格式版本。片段 #voyage 留在浏览器，不发给服务器。','GET '+httpPath('html',config)+' HTTP/1.1 是本例请求行。',c2);
 add('request-fields','补上 Host，空行之后才是正文位置','Host 表明要访问哪个主机，可用于同一 IP 上区分站点。首部结束用空行分隔；本例 GET 没有请求正文，不要把空行误读成网页内容。','请求行、首部、空行，与响应中的内容分开看。',c2);
 add('html-request','GET 出发：服务器收到后才开始处理','浏览器把请求交给已建立的连接。本幕用一封信表示 HTTP 消息，并不表示它恰好等于一个 TCP 段或一个以太网帧。','服务器还没收到时，不能提前显示“处理完成”。',c2,{packet:send('request','browser','server','GET 页面','html')});
 add('server-work','服务器查找目标资源，决定怎样回答','服务器根据请求选择站点与资源，也可能执行应用程序动态生成内容。本例用静态教学页面，让请求和响应的对应关系更容易看清。','能连上服务器，不代表每个路径都存在。',c2);
 add('html-headers',config.preset==='page404'?'响应先到：404，不是没有回信':'响应先到：200 OK，正文类型是 HTML',config.preset==='page404'?'服务器找不到目标页面，仍发回一份 HTTP 响应：404 Not Found。状态码描述这一请求的处理结果，后面可以附带错误说明页面。':'服务器先返回响应首部：200 OK 表示本次请求成功，Content-Type 说明正文是 HTML，Content-Length 表示本例正文长度（字节）。','收到首部不等于正文全部收到，更不等于图片已加载。',c2,{packet:send('headers','server','browser',config.preset==='page404'?'HTTP/1.1 404 Not Found':'HTTP/1.1 200 OK','html')});
 add('html-body','HTML 正文传来：一份结构说明书',config.preset==='page404'?'本次返回错误说明的 HTML，只含标题和段落，不含外部资源引用。它仍是一份响应正文，并非空白的网络超时。':'正文是 HTML 字节，其中写着标题、段落和其他资源引用。服务器并没有在这份正文中把外部图片、CSS、JavaScript 的文件内容都塞进来。','本文档与它引用的外部资源是不同对象。',c2,{packet:send('body','server','browser','HTML 正文','html')});
 if(config.preset==='page404'){
  add('error-parse','这份 HTML 描述的是错误说明页','浏览器收到 404 的正文仍可以解析 HTML。本例错误页只有标题和说明，没有引用外部样式、脚本或图片，所以不会发出那些附属请求。','404 响应可以有正文；不能把它当成网络完全没回应。','对照 · 主文档不存在',{done:'dom'});
  add('error-render','把错误说明画出来，提示检查路径','浏览器完成本例错误页的样式处理、布局与绘制，呈现“页面不在这里”。TCP 连接和 HTTP 交换都发生过，只是目标资源没有找到。','本场景只有 1 次 HTTP 请求，网页内容与正常场景不同。','对照 · 主文档不存在',{done:'error-paint'});
  add('error-load','加载结束，也不等于业务成功','错误文档也可以完成加载流程。浏览器结束等待只说明这次加载走到了终点，不意味着服务器返回了成功状态，或用户达成了访问目的。','加载事件与 HTTP 状态、业务结果，是不同层面的概念。','对照 · 主文档不存在',{done:'load'});
 }else{
  const c3='第三章 · 浏览器把材料装成网页';
  add('parse-dom','浏览器读标签，先整理结构树','HTML 解析得到 DOM：标题是一块，段落是一块，图片和按钮也各有位置关系。此时右侧显示的是结构草图，尚不是已经绘制到屏幕的网页。','浏览器真实可边接收边解析；这里分幕放慢展示。',c3,{done:'dom'});
  add('discover-resources','顺着标签找到三件待取的材料','link 引用 /style.css，script defer 引用 /app.js，img 引用 /ship.png。本例三件资源都在同一主机上，因此沿用已知地址和现有连接。','一份 HTML 可以引出多次 HTTP 请求。',c3);
  add('css-request','再发 GET：请给我样式文件','浏览器请求 /style.css。为了看清顺序，本例使用一条 HTTP/1.1 连接串行取资源；现实浏览器可能并行调度，HTTP/2、HTTP/3 还有多路复用。','不是每张图片都必须重新 DNS 查询和三次握手。',c3,{packet:send('request','browser','server','GET /style.css','css')});
  add('css-response','CSS 到达：拿到颜色、字体等规则','服务器对样式请求给出自己的 200 响应和 CSS 正文。浏览器收齐之后，还要解析和应用规则；网络接收与页面绘制并不是同一步。','每个资源都有自己的请求、响应和状态。',c3,{packet:send('response','server','browser','200 · text/css','css')});
  add('style','把结构与样式配对','浏览器解析 CSS，再结合 DOM 计算元素样式。本例头部外链样式参与首次渲染，在它准备好之前，不把结构草图伪装成已显示的最终页面。','HTML 管结构，CSS 提供样式规则。',c3,{done:'style'});
  add('layout','量尺寸、排位置：哪块放在哪儿？','布局阶段确定盒子的大小与位置。本例图片标签预留宽高，即使图片还没下载，页面也可以给它留下位置，减少到图后的跳动。','知道有一个图片元素，不等于已经有它的像素。',c3,{done:'layout'});
  add('first-paint','第一笔画到屏幕：文字先出现了','浏览器绘制已就绪的文字和样式；图片还在等待。此时页面可以出现部分内容，并不要求所有资源都下载完才允许用户看到东西。','右侧从结构草图切换为网页；图片仍是占位区。',c3,{done:'paint'});
  add('js-request','接着取脚本：给按钮准备动作','本例外部 defer 脚本 app.js 为按钮注册点击行为。它也是独立资源，浏览器要发请求取回脚本；本次安排在样式处理之后传输。','下载脚本和执行脚本，是两件事。',c3,{packet:send('request','browser','server','GET /app.js','js')});
  add('js-response','脚本文件到了，按钮还没绑定行为','收到 JavaScript 正文后，浏览器还要执行代码。本例暂时停在执行之前，让学生看清“文件已下载”与“功能已生效”的区别。','浏览器接收代码，不等于已经运行完代码。',c3,{packet:send('response','server','browser','200 · text/javascript','js')});
  add('execute','执行脚本，按钮现在知道该做什么','HTML 已解析、依赖样式已就绪，本例 defer 脚本执行并绑定按钮事件。随后可触发 DOMContentLoaded；它不必等这张普通图片加载结束。','在自由实验里可点网页按钮；这个本地动作不发新请求。',c3,{done:'execute'});
  add('image-request','最后取插画：请给我铺缆船图片','浏览器为 /ship.png 发送 GET。页面中的标题与按钮仍可显示，不能因为图片还没返回，就把整个页面都画成尚未收到 HTML。','主文档 200，不保证图片请求也返回 200。',c3,{packet:send('request','browser','server','GET /ship.png','image')});
  add('image-headers',config.preset==='image404'?'图片回应 404：路径没有找到':'图片回应 200，但图像数据还没收齐',config.preset==='image404'?'服务器对图片路径返回 404 和纯文本错误说明。这不会把此前已成功返回的主文档状态改成 404，也不代表其他资源一起丢失。':'图片响应首部显示 image/png。此刻只知道类型与长度，还不能拿一个首部凭空绘出完整图像，正文仍需要传输和解码。','同一个页面，不同资源可能有不同状态码。',c3,{packet:send('headers','server','browser',config.preset==='image404'?'404 · 图片路径不存在':'200 · image/png','image')});
  if(config.preset==='slow')add('image-wait','图片慢一点：先看见的内容仍然留着','把图片响应正文的等待时间单独拉长。页面已有文字和按钮，DOMContentLoaded 已发生；普通图片尚未完成，因此本例 load 事件还不能触发。','慢资源会延后完整加载，但不必抹掉已绘制内容。',c3);
  add('image-body',config.preset==='image404'?'收完错误说明，它仍然不是一张 PNG':'图片正文逐渐收齐，先放入接收区',config.preset==='image404'?'浏览器收到的是这次 404 的说明文本，不把错误正文当图片解码。图片元素进入错误结果，其他已成功的页面部分仍可保留。':'图片正文分批传来，接收进度条逐渐填满。本例选择收齐后再展示解码，图片还不能在收件进度未完成时提前变成完整插画。','信件和进度条表示资源传输，不按真实 TCP 分段绘制。',c3,{packet:send('body','server','browser',config.preset==='image404'?'404 正文':'PNG 正文 · 教学 12000 B','image')});
  if(config.preset!=='image404')add('decode','解码图片：把文件字节变成可绘制像素','浏览器对收到的 PNG 数据进行解码。解码完成后图像可用于绘制，但“下载完成”“解码完成”“显示出来”仍是不同阶段。','不是服务器把屏幕像素直接摆在浏览器窗口里。',c3,{done:'decode'});
  add('repaint',config.preset==='image404'?'图片处显示替代说明，其余页面保留':'重新绘制：把船放进预留的位置',config.preset==='image404'?'本例用“图片未找到”和 alt 说明表现失败状态。标题、文字和按钮仍然工作；修复图片路径后可以再请求，而不必说整张网页从未加载。':'浏览器把已解码的插画画入预留区域。屏幕上的网页由结构、样式、图像和脚本行为共同组成，不是某一个 HTTP 响应独自完成全部工作。','收到资源后，还需要浏览器处理与绘制。',c3,{done:'repaint'});
  add('load','本次加载结束，回看每一项资源','本例非懒加载图片也已有成功或失败结果，load 可以触发。四次 HTTP 请求分别服务 HTML、CSS、JavaScript 和图片；错误结果也可能结束等待。','load 发生不保证所有资源都返回 200，也不保证业务成功。',c3,{done:'load'});
 }
 add('recap','把输入网址后的旅程串成一条线','网络配置准备好 → DNS 找地址 → 本例建立 TCP 连接 → 请求与响应 → 浏览器解析、布局、绘制。外部资源继续取回，网页逐渐变完整。','HTTP 传资源；浏览器把资源变成我们看到和操作的网页。','回顾');
 return {config:{...config},steps};
}
export type HttpResourceState={requested:boolean;serverReceived:boolean;status:200|404|null;downloaded:boolean;progress:number};
export function httpFrame(run:HttpRun,index:number,p:number){
 if(!Number.isFinite(index)||!Number.isFinite(p))throw new Error('动画位置无效');
 index=Math.max(0,Math.min(run.steps.length-1,Math.floor(index)));const q=Math.max(0,Math.min(1,p));
 let resolved=false,serverTcp='LISTEN',clientTcp='CLOSED',connected=false,secure=false,dom=false,styled=false,layout=false,painted=false,executed=false,decoded=false,imagePainted=false,load=false;
 const resources=Object.fromEntries((['html','css','js','image'] as HttpResource[]).map(r=>[r,{requested:false,serverReceived:false,status:null,downloaded:false,progress:0}])) as Record<HttpResource,HttpResourceState>;
 const sent:string[]=[],received:string[]=[];
 for(let i=0;i<=index;i++){
  const s=run.steps[i],done=i<index||q===1,pk=s.packet;
  if(pk){sent.push(s.key);if(pk.kind==='syn')clientTcp='SYN-SENT';if(pk.kind==='synack')serverTcp='SYN-RECEIVED';
   if(pk.res){const r=resources[pk.res];if(pk.kind==='request')r.requested=true;if(pk.kind==='body'||pk.kind==='response')r.progress=i<index?1:q;
    if(done){if(pk.kind==='request')r.serverReceived=true;if(['headers','response'].includes(pk.kind))r.status=httpReply(pk.res,run.config).status;if(['body','response'].includes(pk.kind))r.downloaded=true;}}
  }
  if(!done)continue;if(pk)received.push(s.key);
  switch(s.done){case 'resolved':resolved=true;break;case 'syn-received':serverTcp='SYN-RECEIVED';break;case 'synack-received':clientTcp='ESTABLISHED';break;case 'connected':connected=true;serverTcp='ESTABLISHED';break;case 'secure':secure=true;break;case 'dom':dom=true;break;case 'style':styled=true;break;case 'layout':layout=true;break;case 'paint':painted=true;break;case 'execute':executed=true;break;case 'decode':decoded=true;break;case 'repaint':imagePainted=true;break;case 'load':load=true;break;case 'error-paint':styled=true;layout=true;painted=true;break;}
 }
 const requestCount=Object.values(resources).filter(r=>r.requested).length,completeCount=Object.values(resources).filter(r=>r.downloaded).length;
 const stage=load?'加载结束':imagePainted?'图片区域已更新':decoded?'图片已解码':executed?'脚本已执行':painted?'文字与样式已绘制':layout?'布局已计算':styled?'样式已计算':dom?'结构已解析':resources.html.downloaded?'HTML 已收到':connected?'连接已建立':resolved?'DNS 已回答':'等待查址';
 return {current:run.steps[index],q,resolved,serverTcp,clientTcp,connected,secure,dom,styled,layout,painted,executed,decoded,imagePainted,load,domContentLoaded:run.config.preset==='page404'?dom:executed,resources,requestCount,completeCount,stage,sent,received};
}
