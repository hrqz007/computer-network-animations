export type EmailPreset='journey'|'imap'|'popKeep'|'popDelete'|'popAbort'|'retry'|'reject';
export type EmailConfig={preset:EmailPreset};
export const EMAIL_DEFAULT:EmailConfig={preset:'journey'};
export const EMAIL_PRESETS:[EmailPreset,string][]=[['journey','完整故事 · 一封邮件的旅行'],['imap','对照一 · IMAP 多设备同步'],['popKeep','对照二 · POP3 保留副本'],['popDelete','对照三 · POP3 下载后删除'],['popAbort','对照四 · 删除标记后意外断线'],['retry','对照五 · 暂时失败，排队重试'],['reject','对照六 · 收件人不存在']];
export type EmailNode='alice'|'outgoing'|'dns'|'incoming'|'phone'|'laptop';
export type MailProtocol='SMTP'|'DNS'|'IMAP'|'POP3'|'通知概括';
export type MailPacket={from:EmailNode;to:EmailNode;protocol:MailProtocol;text:string;content?:boolean};
type Effect='compose'|'submit-connect'|'submit-body'|'submit-ok'|'mx'|'host'|'relay-body'|'relay-ok'|'deliver'|'retry'|'reject'|'bounce'|'baseline'|'imap-connect'|'imap-list'|'imap-body'|'phone-read'|'server-seen'|'phone-seen-ok'|'laptop-list'|'laptop-body'|'move'|'phone-move-ok'|'laptop-move'|'pop-connect'|'pop-list'|'pop-body'|'pop-read'|'mark'|'pop-quit'|'pop-abort'|'pop-second';
export type EmailStep={key:string;chapter:string;title:string;body:string;cue:string;packet?:MailPacket;effect?:Effect;access?:'imap'|'pop3'};
export type EmailRun={config:EmailConfig;steps:EmailStep[]};
export const EMAIL_FROM='an@campus.example',EMAIL_TO='bo@studio.example';
export const EMAIL_SUBJECT='周五一起做网络实验';
export const EMAIL_TEXT='小白你好：周五 14:00 在实验室见。附件是实验安排。——小安';
export function emailRun(config:EmailConfig=EMAIL_DEFAULT):EmailRun{
 if(!EMAIL_PRESETS.some(([id])=>id===config.preset))throw new Error('未知邮件场景');
 const steps:EmailStep[]=[];
 const add=(key:string,chapter:string,title:string,body:string,cue:string,extra:Partial<EmailStep>={})=>steps.push({key,chapter,title,body,cue,...extra});
 const msg=(from:EmailNode,to:EmailNode,protocol:MailProtocol,text:string,content=false):MailPacket=>({from,to,protocol,text,content});
 const smtp=['journey','retry','reject'].includes(config.preset);
 if(smtp){
 add('intro','写信','小安写了一封实验邀请','小安想约小白周五一起做网络实验。邮件先经过双方的邮件服务，再进入小白的邮箱；不用等小白的手机此刻在线。','先认识四个角色：发件人、发件服务、收件服务、收件人。');
 add('compose','写信','在客户端写好信，还没有寄出','小安填收件地址、主题和正文，再加一份实验安排附件。写好草稿只发生在本地，这时邮件还没有到任何收件服务器。','草稿 → 提交 → 服务器投递 → 客户端取信，是不同阶段。',{effect:'compose'});
 add('address','写信','邮箱地址拆成两部分','bo@studio.example 中，bo 是本例邮箱的本地部分，studio.example 是域名。查收件域的邮件服务器时，DNS 查询后半部分，不把整个邮箱地址当域名查。','邮箱地址不是网页网址，也不是一台电脑的 IP 地址。');
 add('envelope','写信','信封地址，与信纸上的抬头','SMTP 用 MAIL FROM 和 RCPT TO 表达信封发件人与收件人。From、To、Subject 等属于邮件内容的头字段。本例两组地址一致，但概念不同。','实际投递依据 SMTP 信封收件人；To 头不是投递命令。');
 add('mime','写信','附件装进同一封邮件','邮件客户端用 MIME 等格式组织正文与附件。附件可以编码成适合邮件传输的内容，一起交给 SMTP，不需要额外开 FTP 来搬。','本节用一个包裹代表组织好的邮件内容，不展开 MIME 编码。');
 add('submit-connect','提交','先连接自己的发件服务','客户端使用已经配置的提交服务器。这里概括 TCP、服务问候、EHLO、STARTTLS、再次 EHLO 与认证成功：本例提交端口 587，随后展示端点解密后的 SMTP 字段。','提交服务器来自账号配置，不是收件域 MX；不展示真实密码。',{effect:'submit-connect'});
 add('submit-mail','提交','MAIL FROM：报出信封发件人','客户端沿提交连接说明本次信封发件人。这个命令不是正文，也不能仅凭地址文字证明身份；本例前面已完成账号认证。','MAIL FROM:<'+EMAIL_FROM+'>',{packet:msg('alice','outgoing','SMTP','MAIL FROM:<'+EMAIL_FROM+'>')});
 add('submit-mail-ok','提交','250：接受这个发件人','发件服务接受本次信封发件人。SMTP 同一个回复码可能出现在不同阶段，不能把这里的 250 当作整封邮件已寄达。','要看 250 回答的是哪一条命令。',{packet:msg('outgoing','alice','SMTP','250 Sender accepted')});
 add('submit-rcpt','提交','RCPT TO：告诉服务台寄给谁','客户端指定信封收件人 bo@studio.example。发件服务将负责按该目标继续投递；本例只演示一个收件人。','RCPT TO:<'+EMAIL_TO+'>',{packet:msg('alice','outgoing','SMTP','RCPT TO:<'+EMAIL_TO+'>')});
 add('submit-rcpt-ok','提交','服务台接受这项投递任务','发件服务允许这名已认证用户向该地址发送邮件。此时它还未取得完整内容，也未证明远端邮箱一定存在或收件人已经阅读。','本地服务接受收件人，不等于远端最终投递完成。',{packet:msg('outgoing','alice','SMTP','250 Recipient accepted')});
 add('submit-data','提交','DATA：接下来我要交信纸','客户端发 DATA，请求发送邮件头与正文。先等服务端允许，再交内容；本例不展开分块发送等扩展。','DATA 命令本身没有带来正文。',{packet:msg('alice','outgoing','SMTP','DATA')});
 add('submit-ready','提交','354：现在可以提交内容','发件服务返回 354，让客户端开始传邮件内容。它是继续发送的提示，不是成功送达或已读回执。','354：请发内容；最后还要等内容后的成功回复。',{packet:msg('outgoing','alice','SMTP','354 Start mail input')});
 add('submit-body','提交','信纸和附件，交到发件服务','邮件头、正文与附件内容沿提交连接到达发件服务。DATA 以独占一行的句点结束，实际协议还处理点透明；动画只展示简化内容，不模拟逐字节编码。','内容尚在途中时，不能提前显示服务器已经完整收下。',{packet:msg('alice','outgoing','SMTP','From / To / Subject + 正文 + MIME 附件\r\n.\r\n',true),effect:'submit-body'});
 add('submit-ok','提交','250：我收好了，接下来由我投递','发件服务已接收邮件并承担后续投递责任，向客户端报告成功。小安可以结束这次提交连接；小白是否收到、读过，还不能据此判断。','客户端显示已提交 ≠ 对方已收到 ≠ 对方已读。',{packet:msg('outgoing','alice','SMTP','250 Message accepted for delivery'),effect:'submit-ok'});
 add('mx-query','找邮局','发件服务器查收件域的 MX','发件服务向 DNS 查询 studio.example 的 MX 记录，寻找负责收件的邮件交换主机。这里是跨域投递，和同服务器内部邮箱互发的课堂简化实验不同。','DNS：studio.example 的邮件交给谁？',{packet:msg('outgoing','dns','DNS','MX studio.example')});
 add('mx-answer','找邮局','MX 给出邮件服务器的名字','DNS 返回优先级 10 与主机名 mx.studio.example。本例只有一个 MX；若有多个，通常先尝试数值较小的优先级。MX 不是邮件正文，也不是邮箱用户名。','MX 10 mx.studio.example',{packet:msg('dns','outgoing','DNS','MX 10 mx.studio.example'),effect:'mx'});
 add('host-query','找邮局','再把邮局主机名查成地址','发件服务继续取得 mx.studio.example 的地址。本例单独展示 A 查询，真实解析可能从附加信息或缓存获得地址，也可使用 AAAA。','查的是 MX 主机名，不是整封邮件的主题。',{packet:msg('outgoing','dns','DNS','A mx.studio.example')});
 add('host-answer','找邮局','地址到手，准备跨域送信','本例 DNS 返回教学地址 192.0.2.80。发件服务现在知道应该连接哪个主机；本演示不访问真实邮箱或公网服务器。','找到服务器地址，还不等于邮件已经进了邮箱。',{packet:msg('dns','outgoing','DNS','A 192.0.2.80'),effect:'host'});
 add('relay-connect','投递','两家邮件服务器用 SMTP 接力','发件服务作为 SMTP 客户端，连接收件服务的 TCP 25。本幕概括建连、问候与 EHLO，下一幕逐条交换信封信息。服务器间的 TLS 与策略协商未在本节展开。','客户端提交用本例 587；服务器之间投递用 25。');
 add('relay-envelope','投递','再次交代信封，而不是直接找小白手机','发件服务通过新的 SMTP 会话发送 MAIL FROM，收到相应成功回复后，再发送 RCPT TO。本幕概括前一个往返，只动画展示收件人命令。','本轮接收方是小白的邮件服务，不是小白的手机。',{packet:msg('outgoing','incoming','SMTP','RCPT TO:<'+EMAIL_TO+'>')});
 if(config.preset==='retry'){
  add('temporary','投递','451：暂时忙，请稍后再试','本场景收件服务暂时无法处理收件人请求，返回 451。发件服务保留队列，等待后重试；此时不能在收件邮箱画出一封已到邮件。','4xx 通常是暂时失败；重试等待为教学时间跳转。',{packet:msg('incoming','outgoing','SMTP','451 Temporary local problem'),effect:'retry'});
  add('wait','投递','邮件在队列里等，不会凭空消失','发件服务暂存邮件，按实际系统策略等待再尝试。小安不必一直开着客户端；等待也不保证永久成功，超出策略期限仍可能最终失败。','队列在发件服务上，不是收件人收件箱。');
  add('retry-envelope','投递','稍后重新建会话，再试一次','本例时间跳转后故障恢复。发件服务重新建立 SMTP 会话，重复问候与信封步骤；不是在断掉的连接上直接把正文硬塞过去。','本例只模拟一次重试成功，不指定所有服务器的重试间隔。',{packet:msg('outgoing','incoming','SMTP','RCPT TO:<'+EMAIL_TO+'> · 重试会话')});
 }
 if(config.preset==='reject'){
  add('reject','投递','550：这个收件人不存在','远端明确拒绝收件人，返回 550。本例原因是目标邮箱不存在，发件服务不会继续 DATA 或把内容投到这个邮箱。','5xx 表示本次永久失败；不要对同样条件无限重试。',{packet:msg('incoming','outgoing','SMTP','550 No such user'),effect:'reject'});
  add('bounce','投递','通知小安：这一封投递失败','因为之前已经接受小安的邮件，发件服务在本例生成投递失败通知，并让小安查看错误。本幕概括通知生成与送回过程，未逐跳模拟另一封退信。','发送按钮点成功，不是对方地址永远有效的保证。',{packet:msg('outgoing','alice','通知概括','投递失败通知 · 收件人不存在（过程概括）'),effect:'bounce'});
 }else{
  add('relay-rcpt-ok','投递','250：远端愿意接收这个邮箱的邮件','收件服务接受 bo 这个目标。本例接下来发送 DATA；实际系统也可能在内容检查后再拒绝，不能把 RCPT 的 250 当作最终完成。','接受收件人，只是这一轮投递的中间步骤。',{packet:msg('incoming','outgoing','SMTP','250 Recipient accepted')});
  add('relay-data','投递','再用 DATA，请求交付邮件内容','发件服务向收件服务发出 DATA。刚才客户端到发件服务的提交已经结束，这里是另一个 SMTP 会话中的内容交付。','SMTP 既参与提交，也参与服务器间传递。',{packet:msg('outgoing','incoming','SMTP','DATA')});
  add('relay-ready','投递','354：收件服务准备好接内容','收件服务允许继续传内容，发件服务才把队列中的那封邮件送过去。此刻收件人设备可以仍然离线。','354 不是“用户已经收信”。',{packet:msg('incoming','outgoing','SMTP','354 Send message content')});
  add('relay-body','投递','邮件到达收件服务，还没打开阅读','发件服务把邮件内容完整交给收件服务。服务器接受责任、存入个人邮箱、客户端获取与用户阅读仍是几个不同动作。','看信件落在收件服务，不要提前画在小白屏幕里。',{packet:msg('outgoing','incoming','SMTP','邮件头 + 正文 + 附件 · DATA 结束',true),effect:'relay-body'});
  add('relay-ok','投递','250：收件服务接下了责任','收件服务成功回复内容后的 250，发件服务收到后结束本例队列任务。本例随后由本地投递组件把邮件放入 bo 的邮箱。','这里的 250 仍然不代表人已阅读。',{packet:msg('incoming','outgoing','SMTP','250 Message accepted'),effect:'relay-ok'});
  add('deliver','入邮箱','把信放进小白的服务器邮箱','本地投递组件把邮件存入小白的 INBOX。图上的信箱属于邮件服务端，即使手机关闭，也可以留着这封新邮件等以后访问。','SMTP 投递之后，邮件存储与客户端访问各有职责。',{effect:'deliver'});
  add('offline','入邮箱','小白不在线，邮件照样等在邮箱','现在邮件已经投递，但小白的设备还没有取得内容。发件人通常不能仅凭 SMTP 成功回复知道小白何时点开阅读。','已投递、已下载、已读，三个标签分别观察。');
 }
 }
 function imap(){
  const a=(key:string,title:string,body:string,cue:string,extra:Partial<EmailStep>={})=>add(key,'IMAP 同步',title,body,cue,{access:'imap',...extra});
  a('imap-connect','IMAP：打开服务器上的邮箱','小白手机连到已经配置好的 IMAP 服务。本例概括 TCP 993 隐式 TLS、认证及 SELECT INBOX；下面的协议字段属于端点解密视角。','客户端访问服务器邮箱；IMAP 不负责替用户发送新邮件。',{effect:'imap-connect'});
  a('imap-list','先取得列表，正文未必都下载','手机取得这封邮件的 UID、主题与 FLAGS。列表出现在手机上并不说明附件和完整正文已经缓存，更不代表用户已经阅读。','本例只显示一封邮件；UID 与 FLAGS 是观察要点。',{packet:msg('incoming','phone','IMAP','UID 101 · Subject · FLAGS ()'),effect:'imap-list'});
  a('imap-fetch','BODY.PEEK：请求内容，先不改已读','手机用 UID FETCH 101 BODY.PEEK[] 请求内容。PEEK 不会因为取内容就自动设置已读标志；本例随后在用户打开时显式更新已读。','获取内容与标记已读分开做，便于看清状态变化。',{packet:msg('phone','incoming','IMAP','A1 UID FETCH 101 BODY.PEEK[]')});
  a('imap-body','正文到手机，服务器仍有原件','手机收到内容并保留一份本地缓存。IMAP 可以缓存，不能把它理解成“只在服务器看，永远不下载”。本例尚未打开阅读。','手机有缓存；服务器邮箱仍保留邮件。',{packet:msg('incoming','phone','IMAP','UID 101 · BODY[] 内容（响应概括）',true),effect:'imap-body'});
  a('imap-read','小白点开信，先发生本地阅读','小白在手机上打开正文，看到周五实验的邀请。手机此刻知道自己已读，但服务器和另一台离线设备尚未自动变成相同状态。','本地动作与状态同步，要有通信才能衔接。',{effect:'phone-read'});
  a('imap-store','把已读标志告诉服务器','手机发送 STORE，为这封邮件增加 \\Seen 标志。标记到达并由服务端处理后，服务器邮箱状态才改变。','A2 UID STORE 101 +FLAGS.SILENT (\\Seen)',{packet:msg('phone','incoming','IMAP','A2 UID STORE 101 +FLAGS.SILENT (\\Seen)'),effect:'server-seen'});
  a('imap-store-ok','服务器确认：已读状态保存了','服务器返回本条 STORE 的成功结果。其他设备仍需重新连接、查询或接收更新，不能在离线状态瞬间知道变化。','服务器状态是多设备同步的共同依据。',{packet:msg('incoming','phone','IMAP','A2 OK STORE completed'),effect:'phone-seen-ok'});
  a('imap-second','另一台电脑上线，重新同步','小白的电脑连接并认证同一 IMAP 账号，选择邮箱、请求列表。本幕概括前置往返，展示服务器把已读 FLAGS 返回电脑。','电脑现在才看到服务器保存的已读状态。',{packet:msg('incoming','laptop','IMAP','UID 101 · FLAGS (\\Seen)'),effect:'laptop-list'});
  a('imap-second-body','电脑也可以取内容，再保留自己的缓存','电脑请求同一邮件内容，服务器返回后它也能打开正文。两台设备都有本地缓存并不等于服务器那封邮件被删除。','正文下载可以按需要发生，不一定与列表同步同时完成。',{packet:msg('incoming','laptop','IMAP','UID 101 · BODY[] 内容（请求已概括）',true),effect:'laptop-body'});
  a('imap-move','手机把这封信归入 Archive','本例 Archive 文件夹已经存在，手机用 UID MOVE 移动邮件。服务端处理后，邮件从 INBOX 转到 Archive；不是把所有副本都物理搬到手机。','移动改变服务器文件夹位置；目标文件夹 UID 可能不同。',{packet:msg('phone','incoming','IMAP','A3 UID MOVE 101 Archive'),effect:'move'});
  a('imap-move-ok','手机收到归档成功，更新自己的列表','服务器确认移动成功；本例把新文件夹的信息更新到手机。电脑暂时仍显示旧列表，要等下一次同步更新。','本地缓存视图可能短暂滞后，不能假装瞬间全球同步。',{packet:msg('incoming','phone','IMAP','A3 OK MOVE completed · 列表更新概括'),effect:'phone-move-ok'});
  a('imap-sync','电脑同步后，也在归档文件夹看到它','电脑重新取得服务器邮箱变化，更新到 Archive。下面同步的是文件夹与状态，正文可直接使用此前已缓存的副本。','IMAP 支持多设备同步；同步需要网络与客户端处理。',{packet:msg('incoming','laptop','IMAP','同步结果：INBOX 移除，Archive 中存在（概括）'),effect:'laptop-move'});
 }
 function pop(){
  const remove=['popDelete','popAbort'].includes(config.preset),abort=config.preset==='popAbort';
  const a=(key:string,title:string,body:string,cue:string,extra:Partial<EmailStep>={})=>add(key,'POP3 取信',title,body,cue,{access:'pop3',...extra});
  a('pop-connect','POP3：把服务器里的信取一份下来','小白手机用 POP3 访问邮箱。本例概括 TCP 995 隐式 TLS、认证和列表请求；接着展示 POP3 的取信与可选删除过程。','POP3 主要面向取信，不提供 IMAP 式文件夹与已读标志同步。',{effect:'pop-connect'});
  a('pop-list','LIST：当前邮箱有一封可取的信','服务端列出本例会话中的第 1 封邮件。这个序号用于当前 POP3 会话，不应当成永不改变的全局邮件 ID。','支持时客户端可用 UIDL 辅助识别已下载邮件，本节未展开。',{packet:msg('incoming','phone','POP3','+OK · LIST: 1 封邮件（大小略）'),effect:'pop-list'});
  a('pop-retr','RETR 1：请把这封信给我','手机发 RETR 1，要求取回邮件。RETR 的含义是获取内容，不会自动替你执行 DELE 删除命令。','先看下载本身：服务器原件是否还在？',{packet:msg('phone','incoming','POP3','RETR 1')});
  a('pop-body','下载完一份，原件仍在服务器','正文到达手机并保存为本地副本。此时没有发出删除命令，服务器的邮件仍保留；下载和删除不是同一个动作。','本地副本 + 服务器原件，可以同时存在。',{packet:msg('incoming','phone','POP3','+OK · 邮件内容 · 结束句点',true),effect:'pop-body'});
  a('pop-read','手机读过了，电脑不因此知道已读','小白打开本地副本。基础 POP3 不同步 IMAP 的 \\Seen 标志；另一台电脑取信时不会仅凭 POP3 自动继承手机的已读状态。','两台设备可以各自保存邮件，但阅读状态不按 IMAP 方式共享。',{effect:'pop-read'});
  if(remove){
   a('pop-dele','DELE 1：先做删除标记','本场景选择下载后删除服务器副本。客户端发 DELE 1，服务端给邮件加删除标记，但此时还没有执行最终移除。','DELE 的标记属于本次会话；不能提前把服务器信件画没。',{packet:msg('phone','incoming','POP3','DELE 1'),effect:'mark'});
   a('pop-dele-ok','+OK：确认标记，不等于已彻底移除','服务端接受删除标记。在本次会话后续列表里该邮件会被排除，但物理移除要到正常 QUIT 引发的更新阶段；本例未模拟存储错误。','看到标记，继续观察正常退出与意外断线的差别。',{packet:msg('incoming','phone','POP3','+OK message marked for deletion')});
  }else a('pop-keep','选择保留服务器副本，不发送 DELE','这一轮客户端只下载，不请求删除。保留多久还受客户端设置和服务端保留策略影响；本例设定没有自动清理。','不能把 POP3 一概说成“下载就删除”。');
  if(abort)a('pop-abort','意外断线：这次删除标记取消','本例客户端没有发 QUIT 就异常断开。按 POP3 协议不会进入更新阶段，因此不能提交这次删除；服务器原件保留。','正常退出和异常断线，不是同一个删除结果。',{effect:'pop-abort'});
  else{
   a('pop-quit','QUIT：正常结束本次取信会话',remove?'服务端收到正常 QUIT，进入更新阶段。本例没有存储错误，移除已标记的服务器副本；手机已下载的本地副本不会跟着消失。':'服务端收到正常 QUIT，进入更新阶段。本例没有删除标记，因此服务器副本保留，结束会话后另一台设备仍可再取。','QUIT 更新阶段只移除已标记邮件；不是清空整个邮箱。',{packet:msg('phone','incoming','POP3','QUIT'),effect:'pop-quit'});
   a('pop-bye','+OK：本次取信会话正常结束','服务器报告会话正常结束。本地是否有邮件、服务器是否保留、其他设备能否再取，需要分别看刚才的下载与删除步骤。','一台设备上的本地副本，不等于共享服务器邮箱。',{packet:msg('incoming','phone','POP3','+OK Goodbye')});
  }
  a('pop-second','换到电脑，再查服务器邮箱',remove&&!abort?'电脑建立自己的 POP3 会话并查列表。因为手机那次已经正常提交删除，本例服务器邮箱为空；手机的本地副本却仍然存在。':'电脑建立自己的 POP3 会话并查列表。服务器副本仍在，所以电脑还能取信，但不会经基础 POP3 自动继承手机的已读状态。','本幕概括电脑的连接、认证与 LIST 往返。',{packet:msg('incoming','laptop','POP3',remove&&!abort?'+OK · LIST: 0 封邮件':'+OK · LIST: 1 封邮件'),effect:'pop-second'});
 }
 if(config.preset==='journey'||config.preset==='imap'){
  if(!smtp)add('baseline','对照起点','从同一封邮件已投递开始','本实验直接从邮件已经进入服务器 INBOX、设备尚未取信开始。它是取信方式对照，不重复前面的 SMTP 投递过程。','服务器一封新邮件；手机与电脑均未同步。',{effect:'baseline',access:'imap'});
  imap();
 }
 if(config.preset==='journey'||config.preset.startsWith('pop')){
  add('pop-baseline','对照起点',config.preset==='journey'?'时间回到刚投递：改用 POP3 看同一封信':'从已投递邮件开始，观察 POP3 策略','为公平比较，把服务器恢复为刚收到这一封邮件的状态，并清空本次对照的设备副本。这是教学重置，不是协议自动撤销刚才的操作。','时间回放：同一封邮件、独立对照，不是重复投递。',{effect:'baseline',access:'pop3'});
  pop();
 }
 add('recap','归纳','SMTP 负责送，POP3 / IMAP 负责访问','SMTP 提交并转送邮件；POP3 取回邮件，可按策略保留或删除服务器副本；IMAP 访问和管理服务器邮箱，支持状态、文件夹与多设备同步。','“已提交、已投递、已下载、已读”不是同一件事。');
 return {config:{...config},steps};
}
export type MailboxFolder='INBOX'|'Archive';
export type MailDevice={listed:boolean;body:boolean;read:boolean;folder:MailboxFolder;ack:boolean};
export function emailFrame(run:EmailRun,index:number,p:number){
 if(!Number.isFinite(index)||!Number.isFinite(p))throw new Error('无效邮件进度');
 index=Math.max(0,Math.min(run.steps.length-1,Math.floor(index)));p=Math.max(0,Math.min(1,p));
 const device=():MailDevice=>({listed:false,body:false,read:false,folder:'INBOX',ack:false});
 const f={composed:false,submitReady:false,submitted:false,queue:false,mx:false,host:false,remoteAccepted:false,relayConfirmed:false,delivered:false,retry:false,rejected:false,bounced:false,access:'none' as 'none'|'imap'|'pop3',server:{present:false,seen:false,folder:'INBOX' as MailboxFolder,marked:false},phone:device(),laptop:device(),popClosed:false,reset:false,sent:[] as string[],received:[] as string[]};
 for(let i=0;i<=index;i++){
  const s=run.steps[i],q=i===index?p:1;
  if(s.packet){f.sent.push(s.key);if(q===1)f.received.push(s.key);}if(q<1)continue;
  if(s.access)f.access=s.access;
  switch(s.effect){
   case 'compose':f.composed=true;break;case 'submit-connect':f.submitReady=true;break;case 'submit-body':f.queue=true;break;case 'submit-ok':f.submitted=true;break;case 'mx':f.mx=true;break;case 'host':f.host=true;break;
   case 'relay-body':f.remoteAccepted=true;break;case 'relay-ok':f.queue=false;f.relayConfirmed=true;f.retry=false;break;
   case 'deliver':f.delivered=true;f.server.present=true;break;case 'retry':f.retry=true;break;case 'reject':f.rejected=true;f.queue=false;break;case 'bounce':f.bounced=true;break;
   case 'baseline':f.delivered=true;f.server={present:true,seen:false,folder:'INBOX',marked:false};f.phone=device();f.laptop=device();f.popClosed=false;f.reset=true;break;
   case 'imap-connect':f.access='imap';break;case 'imap-list':f.phone.listed=true;break;case 'imap-body':f.phone.body=true;break;case 'phone-read':f.phone.read=true;break;case 'server-seen':f.server.seen=true;break;case 'phone-seen-ok':f.phone.ack=true;break;
   case 'laptop-list':f.laptop.listed=true;f.laptop.read=f.server.seen;break;case 'laptop-body':f.laptop.body=true;break;
   case 'move':f.server.folder='Archive';break;case 'phone-move-ok':f.phone.folder=f.server.folder;break;case 'laptop-move':f.laptop.folder=f.server.folder;break;
   case 'pop-connect':f.access='pop3';break;case 'pop-list':f.phone.listed=f.server.present;break;case 'pop-body':f.phone.body=true;break;case 'pop-read':f.phone.read=true;break;
   case 'mark':f.server.marked=true;break;case 'pop-quit':if(f.server.marked)f.server.present=false;f.server.marked=false;f.popClosed=true;break;
   case 'pop-abort':f.server.marked=false;f.popClosed=true;break;case 'pop-second':f.laptop.listed=f.server.present;break;
  }
 }
 return {...f,index,p,current:run.steps[index]};
}
