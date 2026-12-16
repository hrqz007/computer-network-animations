export type FtpPreset='journey'|'active'|'upload'|'listing'|'blocked'|'denied';
export type FtpMode='passive'|'active';
export type FtpOperation='download'|'upload'|'list';
export type FtpConfig={preset:FtpPreset};
export const FTP_DEFAULT:FtpConfig={preset:'journey'};
export const FTP_CLIENT='192.0.2.10',FTP_SERVER='192.0.2.80';
export const FTP_PRESETS:[FtpPreset,string][]=[['journey','完整故事 · 被动下载再上传'],['active','对照一 · 主动下载再上传'],['upload','对照二 · 被动上传'],['listing','对照三 · 目录也走数据连接'],['blocked','对照四 · 主动连接被拦住'],['denied','对照五 · 有登录却无写权限']];
export type FtpTransfer={id:string;op:FtpOperation;mode:FtpMode;name:string;bytes:number;clientPort:number;serverPort:number};
export type FtpPacket={lane:'control'|'data'|'tcp';from:'client'|'server';text:string};
type FtpEffect='control-open'|'login'|'binary'|'listen'|'negotiate'|'data-open'|'command'|'preliminary'|'chunk'|'data-close'|'success'|'blocked'|'denied'|'control-close';
export type FtpStep={key:string;chapter:string;title:string;body:string;cue:string;packet?:FtpPacket;transfer?:string;effect?:FtpEffect;fraction?:number};
export type FtpRun={config:FtpConfig;mode:FtpMode;transfers:FtpTransfer[];steps:FtpStep[]};
export const ftpTuple=(ip:string,port:number)=>ip.replaceAll('.',',')+','+Math.floor(port/256)+','+port%256;
export const ftpWireCommand=(t:FtpTransfer)=>t.op==='download'?'RETR '+t.name:t.op==='upload'?'STOR '+t.name:'LIST';
export const ftpLocalCommand=(t:FtpTransfer)=>t.op==='download'?'get '+t.name:t.op==='upload'?'put '+t.name:'dir';
export function ftpDataHandshake(t:FtpTransfer){
 const starter:'client'|'server'=t.mode==='passive'?'client':'server';
 return ['SYN','SYN + ACK','ACK'].map((flag,i)=>{const from=i===1?(starter==='client'?'server':'client'):starter;return {flag,from,sourcePort:from==='client'?t.clientPort:t.serverPort,destinationPort:from==='client'?t.serverPort:t.clientPort};});
}
export function ftpRun(config:FtpConfig=FTP_DEFAULT):FtpRun{
 if(!FTP_PRESETS.some(([id])=>id===config.preset))throw new Error('未知 FTP 场景');
 const mode:FtpMode=['active','blocked','denied'].includes(config.preset)?'active':'passive';
 const ops:FtpOperation[]=config.preset==='listing'?['list']:['upload','denied'].includes(config.preset)?['upload']:config.preset==='blocked'?['download']:['download','upload'];
 const transfers=ops.map((op,i):FtpTransfer=>({id:'t'+(i+1),op,mode,name:op==='download'?'lesson.pdf':op==='upload'?'homework.txt':'目录清单',bytes:op==='list'?240:op==='upload'?8000:12000,clientPort:50001+i,serverPort:mode==='active'?20:51000+i}));
 const steps:FtpStep[]=[];
 const add=(key:string,chapter:string,title:string,body:string,cue:string,extra:Partial<FtpStep>={})=>steps.push({key,chapter,title,body,cue,...extra});
 const control=(from:'client'|'server',text:string):FtpPacket=>({lane:'control',from,text});
 add('intro','开场','小安去文件服务站','小安想下载老师的讲义，再上传自己的作业。把 FTP 想成文件服务站：先与服务台交谈，再开一条搬运通道。','人物、信件和包裹是比喻；实际传送的是字节。');
 add('two-lanes','开场','说话的线，搬文件的线','绿色服务台线路只处理命令和答复；金色搬运线路传文件或目录内容。它们是两条独立 TCP 连接，不是两根实体网线。','控制连接负责沟通，数据连接负责传内容。');
 add('control-syn','登录','先敲服务器的 21 号门','网络地址与路由已经就绪。客户端从临时端口 50000 主动发起 TCP 连接，目的端口是服务器的 21。此时还没有登录。','控制连接由客户端发起，与主动或被动数据模式无关。',{packet:{lane:'tcp',from:'client',text:'SYN · 50000 → 21'}});
 add('control-synack','登录','服务台回应敲门声','服务器返回 SYN + ACK，告诉客户端它已经听到了连接请求。握手属于 TCP，还不是 FTP 欢迎消息或登录成功。','先建立运输通路，再交换 FTP 消息。',{packet:{lane:'tcp',from:'server',text:'SYN + ACK · 21 → 50000'}});
 add('control-ack','登录','第三次确认，控制通道接通','客户端的第三次 ACK 到达服务器，本例控制连接建立完成。接下来用户名、密码、传输命令与回复都沿这条连接交谈。','绿色通道会跨越多次文件传输保持存在。',{packet:{lane:'tcp',from:'client',text:'ACK · 50000 → 21'},effect:'control-open'});
 add('welcome','登录','220：欢迎来到文件服务站','服务器通过控制连接发来欢迎回复。220 表示服务已准备好，不能把欢迎当作身份认证已经通过。','220 欢迎，不等于 230 登录成功。',{packet:control('server','220 Service ready')});
 add('user','登录','USER：先报用户名','小安在客户端输入用户名 student。客户端把它变成 USER 命令发给服务端；这时还没有权限传文件。','USER student 走控制连接。',{packet:control('client','USER student')});
 add('password-needed','登录','331：请继续提供密码','服务器要求密码。动画用省略标记遮住示例密码，但这只是展示处理；传统 FTP 本身不提供加密保护。','不显示密码字符，不代表链路上已经加密。',{packet:control('server','331 Password required')});
 add('password','登录','PASS：提交本次示例密码','客户端通过同一控制连接发送 PASS。本演示不采集任何真实密码，也不连接外部 FTP 服务器。','这里演示传统明文 FTP，课堂只用专用测试账号。',{packet:control('client','PASS <示例密码已隐去>')});
 add('login-ok','登录','230：身份验证通过了','登录成功后，服务器仍会按账号权限检查后续操作。能登录不意味着一定能读、写、删除全部文件。','登录成功与操作许可是两件事。',{packet:control('server','230 User logged in'),effect:'login'});
 add('type','登录','TYPE I：按原来的字节搬运','客户端选择二进制传输类型 TYPE I，让本例 PDF 和文本按字节原样传输。它是传输表示选择，不是开一条新的 TCP 连接。','本节使用 TYPE I、流模式与文件结构。',{packet:control('client','TYPE I')});
 add('type-ok','登录','200：这条设置命令接受了','服务器确认 TYPE I 设置。200 表示这条命令处理成功，不是所有 FTP 命令的统一回复，更不表示文件已经传完。','设置可回 200；传输还会看到 125 / 150、226 或错误。',{packet:control('server','200 Type set to I'),effect:'binary'});
 for(const t of transfers){
  const ch=t.op==='download'?'下载讲义':t.op==='upload'?'上传作业':'查看目录';
  const a=(suffix:string,title:string,body:string,cue:string,extra:Partial<FtpStep>={})=>add(t.id+'-'+suffix,ch,ch+' · '+title,body,cue,{transfer:t.id,...extra});
  a('choose',ch+'：先确认文件在哪里',t.op==='download'?'讲义 lesson.pdf 已在服务器，小安的本地还没有。输入 get 时，客户端会把取文件的要求翻译成 RETR，文件内容往本地走。':t.op==='upload'?'作业 homework.txt 已在本地，服务器还没有。输入 put 时，客户端会发 STOR，要求服务端接收并保存，文件内容往服务器走。':'小安输入 dir 查看服务器目录。LIST 命令走控制连接，但目录里的文件名等列表正文也要另开数据连接传回。','本地命令 '+ftpLocalCommand(t)+' → 协议命令 '+ftpWireCommand(t));
  if(mode==='passive'){
   a('pasv','PASV：请服务器准备收接连接','客户端在控制通道说：请告诉我能连接的数据端口。被动的意思是服务器等待客户端来建立数据连接，不表示只能下载。','PASV 仍在绿色控制通道上。',{packet:control('client','PASV')});
   a('listen','服务器开门，227 告诉客户端','服务器监听数据端口 '+t.serverPort+'，返回自己的地址与端口。括号末两项按 高位 × 256 + 低位 得到端口，不能把它们当作两个端口。','227 ('+ftpTuple(FTP_SERVER,t.serverPort)+') → '+t.serverPort,{packet:control('server','227 ('+ftpTuple(FTP_SERVER,t.serverPort)+')'),effect:'negotiate'});
   a('open','客户端走向服务器的数据门','客户端 '+t.clientPort+' 向服务器 '+t.serverPort+' 发起另一次 TCP 三次握手。本幕用三个小动作概括建连，完成后金色线路才接通。','第一只 SYN：客户端 → 服务器。文件还没有开始传。',{effect:'data-open'});
   a('command',ftpWireCommand(t)+'：说明这次搬什么','数据线路准备好后，客户端仍通过控制连接发出传输命令。命令和文件内容不会因为目标相同就混进一条连接。','命令走绿色线路；内容稍后走金色线路。',{packet:control('client',ftpWireCommand(t)),effect:'command'});
   a('ready','125：数据连接已开，开始传输','本例先建立了数据连接，因此服务器返回 125，准备传送内容。实际实现的建连与预备回复顺序可能不同，也可能见到 150。','125 是准备开始，不能当作文件成功完成。',{packet:control('server','125 Data connection already open'),effect:'preliminary'});
  }else{
   a('listen','主动模式：客户端先准备接连接','客户端在本地端口 '+t.clientPort+' 等待服务器来连接。这里先让客户端听着，再告诉服务器门牌；控制连接仍然保持。','主动 / 被动描述数据 TCP 连接由谁先发 SYN。',{effect:'listen'});
   a('port','PORT：把客户端的门牌告诉服务器','客户端通过控制连接报告自己的地址和监听端口。本例 PORT 末两项换算为 '+t.clientPort+'；这一步只是约定端点，还没有数据连接。','PORT '+ftpTuple(FTP_CLIENT,t.clientPort),{packet:control('client','PORT '+ftpTuple(FTP_CLIENT,t.clientPort)),effect:'negotiate'});
   a('port-ok','200：服务器记住了这个门牌','服务器接受 PORT 参数。收到 200 只说明端点设置被接受，不保证随后能穿过客户端防火墙建立数据连接。','地址协商成功 ≠ 数据连接已经成功。',{packet:control('server','200 PORT command successful')});
   a('command',ftpWireCommand(t)+'：现在请求传输','客户端在原来的控制连接发出操作请求。服务器随后检查资源和权限；只有允许这次操作，才继续准备数据传输。','上传也是客户端先发 STOR 命令。',{packet:control('client',ftpWireCommand(t)),effect:'command'});
   if(config.preset==='denied'){
    a('denied','550：可以登录，但不允许写入','本场景账号没有写权限，服务器拒绝 STOR 并返回 550。数据连接没有建立，作业没有上传；本地源文件仍在。','本例 550 原因是权限；实际也可能是文件不可用等原因。',{packet:control('server','550 Permission denied'),effect:'denied'});continue;
   }
   a('ready','150：准备打开数据连接','服务器接受本次传输，返回 150，准备开数据通道。150 是初步回复，此刻文件既没到达，也不能判定整次传输已成功。','150：准备执行；226：成功收尾。',{packet:control('server','150 Opening data connection'),effect:'preliminary'});
   if(config.preset==='blocked'){
    a('blocked','服务器来敲门，却被防火墙拦住','传统主动模式中，服务器从本例源端口 20 向客户端监听端口发 SYN。本例客户端防火墙拒绝这次入站数据连接，绿色控制连接仍在。','只开放服务器 21，不保证数据线路畅通。',{packet:{lane:'data',from:'server',text:'SYN · 被客户端防火墙阻挡'},effect:'blocked'});
    a('error','425：谈得通，文件搬不过去','等待失败后，服务器沿控制连接报告 425，表示本次无法打开数据连接。没有文件字节到达；可比较被动模式，并检查端口与防火墙策略。','被动模式常减轻客户端入站问题，但服务器被动端口仍须可达。',{packet:control('server',"425 Can't open data connection")});continue;
   }
   a('open','服务器主动连接客户端的数据门','服务器从本例传统数据端口 20 向客户端 '+t.clientPort+' 发起 TCP 三次握手。即使这一轮要上传，建立数据连接的第一步仍由服务器发起。','第一只 SYN：服务器 → 客户端，与文件方向无关。',{effect:'data-open'});
  }
  for(const [i,fraction] of [.25,.6,1].entries())a('chunk'+(i+1),(i===0?'第一批':i===1?'继续搬运':'最后一批')+'：'+(t.op==='upload'?'本地 → 服务器':'服务器 → 本地'),t.op==='list'?'目录正文从服务器沿数据连接返回。把这些包裹想成文件名列表的字节，不是控制连接上的 226 回执。':'金色通道正在搬运 '+t.name+'。进度条表示本例接收方已经接收的字节；源文件仍然保留，FTP 传输是复制而不是把原文件搬走。','本轮内容共 '+t.bytes+' 字节；包裹分组是教学示意，不对应固定 TCP 分段。',{packet:{lane:'data',from:t.op==='upload'?'client':'server',text:t.op==='list'?'lesson.pdf · homework.txt':t.name+' · 内容字节'},effect:'chunk',fraction});
  a('close','文件到齐，收起这一条搬运通道','本例采用流模式，一次传输结束后关闭数据连接以结束数据流。关闭握手在本幕概括；绿色控制连接依然存在，不需要重新登录。','数据连接关了 ≠ FTP 会话退出了。',{effect:'data-close'});
  a('done','226：服务台发来完成回执','服务器在控制连接回复 226，告诉客户端本次传输已成功完成。数据到齐、数据连接结束、收到完成回复是分开的观察点。','226 走绿色控制连接；成功状态到回执抵达才揭示。',{packet:control('server','226 Transfer complete'),effect:'success'});
 }
 add('compare','归纳','主动和被动，只问谁先敲数据门','看两种数据建连方向：主动是服务器发 SYN 到客户端；被动是客户端发 SYN 到服务器。控制连接在两种模式下都由客户端发起。','金色箭头表示发起建连，不表示文件只能沿箭头流动。');
 add('direction','归纳','上传下载，另问内容往哪边走','不管主动还是被动，下载时文件从服务器到客户端，上传时文件从客户端到服务器。连接发起方向与内容流动方向是两个问题。','主动也能上传；被动也能下载。');
 add('quit','退出','QUIT：所有工作结束，再告别','小安退出 FTP 会话，客户端发 QUIT。先前关闭的是每轮数据连接，这次才请求结束跨越整个登录与传输过程的控制连接。','QUIT 也走绿色控制连接。',{packet:control('client','QUIT')});
 add('goodbye','退出','221：服务台说再见','服务器回复 221。这里展示的是应用层告别，接下来还会释放底层 TCP 控制连接，动画将关闭握手概括为下一幕。','221 回复不是 TCP FIN，也不是文件字节。',{packet:control('server','221 Goodbye')});
 add('end','退出','控制连接关闭，回看两条线路','本次会话结束。记住：控制连接传命令和回复；数据连接传文件和目录；模式决定谁建立数据连接，操作决定内容方向。','返回自由实验，切换模式、上传、目录与失败场景作比较。',{effect:'control-close'});
 return {config:{...config},mode,transfers,steps};
}
export type FtpTransferState={listening:boolean;negotiated:boolean;connected:boolean;command:boolean;preliminary:boolean;bytes:number;closed:boolean;success:boolean;failed:boolean};
export function ftpFrame(run:FtpRun,index:number,p:number){
 if(!Number.isFinite(index)||!Number.isFinite(p))throw new Error('无效 FTP 进度');
 index=Math.max(0,Math.min(run.steps.length-1,Math.floor(index)));p=Math.max(0,Math.min(1,p));
 const state:Record<string,FtpTransferState>=Object.fromEntries(run.transfers.map(t=>[t.id,{listening:false,negotiated:false,connected:false,command:false,preliminary:false,bytes:0,closed:false,success:false,failed:false}]));
 let control=false,loggedIn=false,binary=false;const sent:string[]=[],received:string[]=[];
 for(let i=0;i<=index;i++){
  const s=run.steps[i],q=i===index?p:1,t=run.transfers.find(t=>t.id===s.transfer),v=t?state[t.id]:undefined;
  if(s.packet){sent.push(s.key);if(q===1&&s.effect!=='blocked')received.push(s.key);}
  if(s.effect==='chunk'&&t&&v){const start=v.bytes;v.bytes=Math.round(start+(t.bytes*s.fraction!-start)*q);}
  if(q<1)continue;
  if(s.effect==='control-open')control=true;if(s.effect==='login')loggedIn=true;if(s.effect==='binary')binary=true;
  if(s.effect==='control-close'){control=false;loggedIn=false;}
  if(v){switch(s.effect){case 'listen':v.listening=true;break;case 'negotiate':v.listening=true;v.negotiated=true;break;case 'data-open':v.connected=true;v.listening=false;break;case 'command':v.command=true;break;case 'preliminary':v.preliminary=true;break;case 'data-close':v.connected=false;v.closed=true;break;case 'success':v.success=true;break;case 'blocked':case 'denied':v.failed=true;v.listening=false;break;}}
 }
 const current=run.steps[index],transfer=run.transfers.find(t=>t.id===current.transfer)??run.transfers.filter(t=>run.steps.findIndex(s=>s.transfer===t.id)<=index).at(-1)??run.transfers[0];
 return {current,index,p,control,loggedIn,binary,state,transfer,active:state[transfer.id],sent,received,successes:Object.values(state).filter(v=>v.success).length};
}
