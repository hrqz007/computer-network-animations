export type DnsPreset='journey'|'cold'|'hit'|'expiry';
export type DnsNode='client'|'resolver'|'root'|'tld'|'auth'|'web';
export type DnsConfig={preset:DnsPreset;ttl:30|60};
export const DNS_DEFAULT:DnsConfig={preset:'journey',ttl:30};
export const DNS_NAME='www.example.com';
export const DNS_OLD='192.0.2.80',DNS_NEW='192.0.2.81';
export type DnsPacket={from:DnsNode;to:DnsNode;kind:'query'|'referral'|'answer'|'web';label:string;detail:string;rd?:0|1;ip?:string;ttl?:number};
type Action={type:'visit';visit:number}|{type:'cache';ip:string;ttl:number}|{type:'delegation'}|{type:'answer';ip:string;ttl:number}|{type:'change'}|{type:'web'};
export type DnsStep={key:string;title:string;body:string;cue:string;focus:DnsNode;chapter:string;packet?:DnsPacket;action?:Action;wait?:number};
export type DnsRun={config:DnsConfig;steps:DnsStep[]};
export function dnsRun(config:DnsConfig=DNS_DEFAULT):DnsRun{
 if(!['journey','cold','hit','expiry'].includes(config.preset)||![30,60].includes(config.ttl))throw new Error('DNS 教学参数无效');
 const steps:DnsStep[]=[];
 const add=(key:string,title:string,body:string,cue:string,focus:DnsNode,chapter:string,extra:Partial<DnsStep>={})=>steps.push({key,title,body,cue,focus,chapter,...extra});
 const packet=(key:string,title:string,body:string,cue:string,chapter:string,p:DnsPacket,action?:Action)=>add(key,title,body,cue,p.to,chapter,{packet:p,action});
 const ask=(from:DnsNode,to:DnsNode,rd:0|1):DnsPacket=>({from,to,kind:'query',rd,label:rd?'请帮我查到答案':'你知道这个名字吗？',detail:`QNAME=${DNS_NAME} · QTYPE=A · RD=${rd}`});
 const answer=(to:DnsNode,ip:string,ttl:number):DnsPacket=>({from:to==='resolver'?'auth':'resolver',to,kind:'answer',label:ip,detail:`${DNS_NAME} → ${ip} · A · TTL=${ttl}s`,ip,ttl});
 const ch='第一次 · 完整查址';
 add('intro','小安想打开一个网站','小安只记得 www.example.com。浏览器需要先找到服务器的 IP 地址，才知道把后续连接发给谁。','DNS 像查址服务：名字进去，地址出来。','client',ch,{action:{type:'visit',visit:1}});
 add('name','把网址拆开，只拿主机名去问','https://www.example.com/course 中，https 是访问方式，/course 是网页路径。此处 DNS 查询只带 www.example.com 这个主机名。','查询对象不是整条网址。','client',ch);
 add('hierarchy','从右往左，认清地址簿层级','完整域名可写作 www.example.com.。最右边的点表示根；下面依次有 com、example.com，以及其中的主机名 www。','根 → com → example.com → www。','root',ch);
 add('local-empty','先翻本机的小本子：这次没记过','实际浏览器和操作系统可能缓存答案。为把全过程看清，本例设定本机没有可用记录，接下来才向配置的递归解析器求助。','本机已有有效答案时，可以连解析器都不问。','client',ch);
 packet('recursive-request','委托查址助手：请替我查到底','小安向递归解析器发出请求，并设置 RD=1，请它代为解析。助手接受递归服务后，负责给请求者最终答案或错误。','递归：我委托你继续查，不让我逐站奔波。',ch,ask('client','resolver',1));
 add('resolver-miss','助手先翻自己的缓存：也没有','递归解析器又叫本地 DNS 服务器，但不一定在本机或同一局域网。第一次查询时，它的目标记录和相关委派缓存都为空。','递归解析器是服务角色，不是物理位置。','resolver',ch);
 add('hints','拿出根提示，找到第一站','助手预先知道一些根服务器的地址，也就是根提示。它无需先解析根服务器的名字，就能发出第一次查询。','本图每类只画一台代表，真实服务有很多实例。','root',ch);
 packet('root-query','第一站：问根服务器','助手亲自向根服务器询问 www.example.com 的 A 记录。它没有要求根替自己一路查完，这次查询设置 RD=0。','迭代从助手出发，问题仍是完整主机名。',ch,ask('resolver','root',0));
 add('root-thinks','根说：我知道 com 归谁管理','根服务器不保存每个网站的 IP。它知道 com 的委派信息，准备告诉助手下一站该去找哪些名字服务器。','下一站的服务器 ≠ 网站服务器。','root',ch);
 packet('root-referral','根递回路条：去找 com','这封回复携带 com 的 NS 委派信息，并附本例需要的服务器地址线索。根没有替助手联系 com，也没有给出网站 IP。','这是 referral（转介），不是最终 A 答案。',ch,{from:'root',to:'resolver',kind:'referral',label:'下一站：com 服务器',detail:'Authority: com 的 NS；Additional: 所需地址线索'});
 packet('tld-query','第二站：助手自己去问 com','收到根的指引后，助手发起另一份查询，目的地变成 com 顶级域服务器；问题仍然是 www.example.com 的 A 记录。','每一次继续询问，都由助手发起。',ch,ask('resolver','tld',0));
 add('tld-thinks','com 说：example.com 由它负责','com 服务器知道 example.com 的权威名字服务器。它准备提供更接近目标的委派信息，而不是随便猜一个网站地址。','负责一个区域的服务器，叫权威服务器。','tld',ch);
 packet('tld-referral','com 递回路条：找权威服务器','助手收到 example.com 的 NS 委派和本例所需地址线索，并暂存这条有效 600 秒的指引。此时仍没有网站的 A 记录。','记住“找谁问”和记住“网站 IP”是两回事。',ch,{from:'tld',to:'resolver',kind:'referral',label:'下一站：example.com 权威',detail:'example.com 的 NS 与地址线索；教学 TTL=600s'},{type:'delegation'});
 packet('auth-query','第三站：问真正管这本地址簿的人','助手根据委派联系 example.com 权威服务器。前两站提供路条，这一站拥有本例 www 的 A 记录。','仍是 RD=0；这次能得到最终记录。',ch,ask('resolver','auth',0));
 add('auth-record','打开权威地址簿，找到 A 记录',`权威服务器查到 ${DNS_NAME} 对应 ${DNS_OLD}，记录的 TTL 为 ${config.ttl} 秒。A 记录存 IPv4 地址，AAAA 记录才存 IPv6 地址。`,'地址和允许缓存的时间，一起交给助手。','auth',ch);
 packet('auth-answer','权威答案送到助手手里',`A 记录从权威服务器传回助手。只有收到完整有效的回复后，助手才能把 ${DNS_OLD} 放进缓存，并开始计算它的剩余 TTL。`,'飞行中的信还没到，缓存不能提前出现。',ch,answer('resolver',DNS_OLD,config.ttl),{type:'cache',ip:DNS_OLD,ttl:config.ttl});
 add('cached','助手做笔记：答案有保质期',`助手记录网站 IP 和到期时间。TTL=${config.ttl}s 表示本例可缓存多久，不是 DNS 查询花费多久，也不是 IP 数据报的跳数限制。`,'把 TTL 想成这张地址便签的保质期。','resolver',ch);
 packet('client-answer','把最终答案交还小安','助手将 A 记录交回请求端，小安收到后才知道网站 IP。面对小安，助手履行递归委托；面对上游，它完成了多次迭代查询。','同一次解析里，递归和迭代可以同时出现。',ch,answer('client',DNS_OLD,config.ttl),{type:'answer',ip:DNS_OLD,ttl:config.ttl});
 add('two-modes','对照两句台词，分清两种责任','递归请求的意思是“请你替我查出结果”；非递归查询中，服务器可能给最终答案，也可能只给转介，由询问者继续查。','迭代不等于层层服务器互相代查；递归也不等于一定走遍所有层。','resolver',ch);
 packet('website','有了 IP，才去联系网站','DNS 的工作到地址答案为止。浏览器随后向网站发起连接，再进行 TLS / HTTP 等交互；图中合并成一次访问动作。','DNS 服务器不代替网站提供网页。',ch,{from:'client',to:'web',kind:'web',label:'连接网站并请求网页',detail:`目的地址 ${DNS_OLD}；后续连接过程简化`},{type:'web'});
 const again=(prefix:string,visit:number,chapter:string)=>{
  add(prefix+'-visitor',`第 ${visit} 位访客也想找这个网站`,'换一位使用同一递归解析器的访客，本机没有答案。这样能单独观察助手缓存的作用，不会被浏览器自己的缓存挡住查询。','不同访客可以共享递归解析器的缓存。','client',chapter,{action:{type:'visit',visit}});
  packet(prefix+'-request',`第 ${visit} 次委托仍然交给助手`,'新访客提出相同主机名、相同记录类型的请求。此时先检查缓存是否有效，不能因为是递归请求就机械地从根重新查询。','先查缓存，再决定是否需要访问上游。',chapter,ask('client','resolver',1));
 };
 const hit=config.preset==='journey'||config.preset==='hit';
 if(hit){const c='第二次 · 缓存命中';
  add('wait-hit','十秒过去，便签还在有效期内','教学时钟前进 10 秒。缓存剩余时间随之减少；暂停动画时教学时钟也暂停，其他报文飞行动作不额外扣减时间。','TTL 只会减少，读取缓存不会自动续期。','resolver',c,{wait:10});
  again('hit',2,c);
  add('cache-hit','助手直接翻到答案，不用再跑三站','名称、类型都相同，而且 A 记录尚未到期。助手可以直接使用缓存回答，让后续访问更快，也减少上游 DNS 服务器的查询负担。','根、com、权威服务器这次都没有收到新查询。','resolver',c);
  packet('hit-answer','送出便签，保质期不能重置',`助手返回旧 IP，但 TTL 只有 ${config.ttl-10}s，不会重新变回 ${config.ttl}s。下游若再缓存，也应按收到的剩余 TTL 使用。`,'缓存命中减少查询量；不能把旧答案无限续期。',c,answer('client',DNS_OLD,config.ttl-10),{type:'answer',ip:DNS_OLD,ttl:config.ttl-10});
 }
 if(config.preset==='journey'||config.preset==='expiry'){const c='更新地址 · 缓存到期';
  add('record-change','网站换地址：权威地址簿先改了',`管理员把权威 A 记录改为 ${DNS_NEW}。已经缓存的旧记录不会自动收到这次修改通知，所以 TTL 到期前，各处看到的答案可能不同。`,'本图不模拟主动清缓存，也不模拟过期数据兜底。','auth',c,{action:{type:'change'}});
  add('before-expiry','两本地址簿，暂时写着不同答案','权威服务器已经保存新 IP，助手仍持有有效旧缓存。这不是权威修改失败，而是先前分发的便签还没有过期。','缓存让查询更省力，也带来更新延迟。','resolver',c);
  add('wait-expiry','让便签到期，再发起新查询','教学时钟前进到原 A 记录到期之后。过期记录不能作为本例的新答案继续使用，但有效 600 秒的委派指引仍可用。','A 记录到期，不代表所有层级的缓存同时清空。','resolver',c,{wait:config.ttl-(hit?10:0)+1});
  again('expiry',hit?3:2,c);
  add('expired','旧地址失效，沿仍有效的路条去更新','助手发现 A 记录已经过期，但还知道 example.com 的权威服务器该怎么联系。这次可以直接问权威服务器，不必重走根与 com。','缓存也能保存委派，解析路径因此可以缩短。','resolver',c);
  packet('refresh-query','带着原问题，再问权威服务器','助手向仍有效委派指向的权威服务器查询同一 A 记录。这是一次新的上游查询，不能把旧便签改个到期时间当成新记录。','没有新的有效答案，就不能更新缓存。',c,ask('resolver','auth',0));
  packet('refresh-answer','新地址到达，替换过期便签',`权威服务器返回 ${DNS_NEW} 和 TTL=${config.ttl}s。收到新回复后，助手才替换旧记录，并根据这份新答案建立新的到期时间。`,'新的 TTL 来自新答案，而不是读取旧缓存。',c,answer('resolver',DNS_NEW,config.ttl),{type:'cache',ip:DNS_NEW,ttl:config.ttl});
  packet('refresh-client','这位访客终于收到新 IP','新地址由助手交回访客；请求端收到回复后才可以使用它。其他设备自己的缓存是否到期，还要看它们各自保留的记录。','DNS 更新不是所有终端同时瞬间切换。',c,answer('client',DNS_NEW,config.ttl),{type:'answer',ip:DNS_NEW,ttl:config.ttl});
 }
 add('recap','把整趟查址之旅讲给同桌听','先查可用缓存；需要时由解析器逐站询问；转介是指路，A 记录才是本例答案。缓存按 TTL 使用，最终拿到 IP 后才开始后续网站通信。','递归看责任，迭代看谁继续问，缓存看是否仍有效。','client','回顾');
 return {config:{...config},steps};
}
export function dnsFrame(run:DnsRun,index:number,p:number){
 if(!Number.isFinite(index)||!Number.isFinite(p))throw new Error('动画位置无效');
 index=Math.max(0,Math.min(run.steps.length-1,Math.floor(index)));const q=Math.max(0,Math.min(1,p));
 let now=0,visit=1,authoritative=DNS_OLD,clientIp='',clientTtl=0,web=false,delegationUntil=0;
 let cache:{ip:string;expires:number}|null=null;
 const received:string[]=[],sent:string[]=[];
 for(let i=0;i<=index;i++){
  const s=run.steps[i],done=i<index||q===1;
  if(s.packet)sent.push(s.key);
  if(s.wait)now+=s.wait*(i<index?1:q);
  if(!done)continue;
  if(s.packet)received.push(s.key);
  const a=s.action;if(!a)continue;
  if(a.type==='visit'){visit=a.visit;clientIp='';clientTtl=0;web=false;}
  if(a.type==='cache')cache={ip:a.ip,expires:now+a.ttl};
  if(a.type==='delegation')delegationUntil=now+600;
  if(a.type==='answer'){clientIp=a.ip;clientTtl=a.ttl;}
  if(a.type==='change')authoritative=DNS_NEW;
  if(a.type==='web')web=true;
 }
 const ttl=cache?Math.max(0,cache.expires-now):0;
 const upstream=sent.filter(key=>{const p=run.steps.find(s=>s.key===key)!.packet!;return p.from==='resolver'&&p.kind==='query';}).length;
 return {current:run.steps[index],q,now,visit,authoritative,clientIp,clientTtl,web,cache,ttl,valid:ttl>0,delegation:delegationUntil>now,received,sent,upstream};
}
