export type AclInterface='G0/0'|'G0/1'|'G0/2';
export type AclDirection='in'|'out';
export type AclBinding={iface:AclInterface;direction:AclDirection}|null;
export type AclAddress={address:string;wildcard:string};
export type AclRule={id:string;action:'permit'|'deny';protocol:'ip'|'tcp'|'udp'|'icmp';source:AclAddress;destination:AclAddress;destinationPort?:number};
export type AclTraffic='a-web'|'b-web'|'b-dns'|'b-ping'|'teacher-web'|'reply';
export type AclPacket={id:AclTraffic;label:string;source:string;destination:string;protocol:'tcp'|'udp'|'icmp';sourcePort?:number;destinationPort?:number;ingress:AclInterface;egress:AclInterface;sourceNode:AclNode;destinationNode:AclNode};
export type AclNode='a'|'b'|'teacher'|'server'|'g0'|'g1'|'g2'|'router';
export type AclConfig={rules:AclRule[];binding:AclBinding;routeAvailable:boolean};
export type AclState={config:AclConfig;packet:AclPacket|null;position:AclNode;visited:string[];decision:'pending'|'permit'|'deny'|'bypass';matched:string|null;checks:{label:string;pass:boolean}[];routed:boolean;delivered:boolean;dropped:boolean;status:string;hits:Record<string,number>};
export type AclStep={key:string;chapter:string;title:string;body:string;cue:string;before:AclState;after:AclState;motion:'hold'|'travel'|'inspect'|'permit'|'deny'|'configure'|'lookup';from?:AclNode;to?:AclNode;ruleId?:string;command?:string};
export type AclRun={steps:AclStep[]};
export const ACL_ANY:AclAddress={address:'0.0.0.0',wildcard:'255.255.255.255'};
const host=(address:string):AclAddress=>({address,wildcard:'0.0.0.0'});
const students:AclAddress={address:'192.168.10.0',wildcard:'0.0.0.255'};
export const ACL_RULES:AclRule[]=[
 {id:'allow-a',action:'permit',protocol:'tcp',source:host('192.168.10.10'),destination:host('192.168.30.2'),destinationPort:80},
 {id:'block-web',action:'deny',protocol:'tcp',source:students,destination:host('192.168.30.2'),destinationPort:80},
 {id:'allow-dns',action:'permit',protocol:'udp',source:students,destination:host('192.168.30.2'),destinationPort:53}
];
export const ACL_ALLOW_ALL:AclRule={id:'allow-all',action:'permit',protocol:'ip',source:ACL_ANY,destination:ACL_ANY};
export const ACL_TRAFFIC:Record<AclTraffic,AclPacket>={
 'a-web':{id:'a-web',label:'小安访问网站',source:'192.168.10.10',destination:'192.168.30.2',protocol:'tcp',sourcePort:49152,destinationPort:80,ingress:'G0/0',egress:'G0/2',sourceNode:'a',destinationNode:'server'},
 'b-web':{id:'b-web',label:'小白访问网站',source:'192.168.10.11',destination:'192.168.30.2',protocol:'tcp',sourcePort:49153,destinationPort:80,ingress:'G0/0',egress:'G0/2',sourceNode:'b',destinationNode:'server'},
 'b-dns':{id:'b-dns',label:'小白查询 DNS',source:'192.168.10.11',destination:'192.168.30.2',protocol:'udp',sourcePort:53001,destinationPort:53,ingress:'G0/0',egress:'G0/2',sourceNode:'b',destinationNode:'server'},
 'b-ping':{id:'b-ping',label:'小白发出 ping',source:'192.168.10.11',destination:'192.168.30.2',protocol:'icmp',ingress:'G0/0',egress:'G0/2',sourceNode:'b',destinationNode:'server'},
 'teacher-web':{id:'teacher-web',label:'教师电脑访问网站',source:'192.168.20.20',destination:'192.168.30.2',protocol:'tcp',sourcePort:49200,destinationPort:80,ingress:'G0/1',egress:'G0/2',sourceNode:'teacher',destinationNode:'server'},
 reply:{id:'reply',label:'服务器回给小安的 TCP 报文',source:'192.168.30.2',destination:'192.168.10.10',protocol:'tcp',sourcePort:80,destinationPort:49152,ingress:'G0/2',egress:'G0/0',sourceNode:'server',destinationNode:'a'}
};
export const ACL_PRESETS=[['story','完整门岗故事'],['a-web','小安访问网站'],['b-web','小白访问网站'],['dns','DNS 可以通过'],['implicit','ping 遇到隐含拒绝'],['deny-first','把大范围拒绝放到前面'],['permit-first','把全部允许放到前面'],['server-out','移到服务器出口：教师来访'],['wrong-direction','G0/0 out：请求没被检查'],['return','请求通过，回程被拦'],['unbound','规则写好了，却没应用'],['no-route','ACL 允许，但缺少路由']] as const;
export type AclPreset=typeof ACL_PRESETS[number][0];
export function aclPreset(p:AclPreset):{config:AclConfig;traffic:AclTraffic;reply:boolean}{
 const config:AclConfig={rules:structuredClone(ACL_RULES),binding:{iface:'G0/0',direction:'in'},routeAvailable:true};let traffic:AclTraffic='b-web';
 if(p==='a-web'||p==='no-route')traffic='a-web';if(p==='dns')traffic='b-dns';if(p==='implicit')traffic='b-ping';
 if(p==='deny-first'){config.rules=[config.rules[1],config.rules[0],config.rules[2]];traffic='a-web';}
 if(p==='permit-first')config.rules.unshift(structuredClone(ACL_ALLOW_ALL));
 if(p==='server-out'){config.binding={iface:'G0/2',direction:'out'};traffic='teacher-web';}
 if(p==='wrong-direction'||p==='return'){config.binding={iface:'G0/0',direction:'out'};traffic='a-web';}
 if(p==='unbound')config.binding=null;if(p==='no-route')config.routeAvailable=false;
 return {config,traffic,reply:p==='return'};
}
function ipNumber(ip:string):number{const parts=ip.split('.');if(parts.length!==4||parts.some(s=>!/^\d{1,3}$/.test(s)||+s>255))throw new Error('无效 IPv4 地址');return parts.reduce((a,b)=>(a*256+Number(b))>>>0,0);}
export function aclAddressMatches(ip:string,condition:AclAddress){const care=(~ipNumber(condition.wildcard))>>>0;return ((ipNumber(ip)^ipNumber(condition.address))&care)===0;}
export function aclRuleChecks(rule:AclRule,p:AclPacket){return [{label:`协议 ${rule.protocol.toUpperCase()}`,pass:rule.protocol==='ip'||rule.protocol===p.protocol},{label:'源地址',pass:aclAddressMatches(p.source,rule.source)},{label:'目的地址',pass:aclAddressMatches(p.destination,rule.destination)},...(rule.destinationPort===undefined?[]:[{label:`目的端口 ${rule.destinationPort}`,pass:p.destinationPort===rule.destinationPort&&(p.protocol==='tcp'||p.protocol==='udp')}])];}
export function aclEvaluate(rules:AclRule[],p:AclPacket){const visited:string[]=[];for(const r of rules){visited.push(r.id);if(aclRuleChecks(r,p).every(c=>c.pass))return {action:r.action,matched:r.id,visited};}return {action:'deny' as const,matched:'implicit',visited:[...visited,'implicit']};}
export function aclAddressText(c:AclAddress){return c.wildcard==='255.255.255.255'?'any':c.wildcard==='0.0.0.0'?`host ${c.address}`:`${c.address} ${c.wildcard}`;}
export function aclRuleText(r:AclRule){return `${r.action} ${r.protocol} ${aclAddressText(r.source)} ${aclAddressText(r.destination)}${r.destinationPort!==undefined?' eq '+r.destinationPort:''}`;}
const portNode=(i:AclInterface):AclNode=>i==='G0/0'?'g0':i==='G0/1'?'g1':'g2';
export function aclRun(preset:AclPreset='story',custom?:{config:AclConfig;traffic:AclTraffic;reply:boolean}):AclRun{
 const selection=custom??aclPreset(preset),story=preset==='story'&&!custom;
 let state:AclState={config:structuredClone(selection.config),packet:null,position:'a',visited:[],decision:'pending',matched:null,checks:[],routed:false,delivered:false,dropped:false,status:'先认识门岗与通行规则',hits:{}};
 const steps:AclStep[]=[];
 const add=(key:string,chapter:string,title:string,body:string,cue:string,extra:Partial<Pick<AclStep,'motion'|'from'|'to'|'ruleId'|'command'>>={},done?:(s:AclState)=>void)=>{const before=structuredClone(state);done?.(state);steps.push({key,chapter,title,body,cue,before,after:structuredClone(state),motion:'hold',...extra});};
 function process(id:AclTraffic,prefix:string,chapter:string){
  const p=ACL_TRAFFIC[id],inNode=portNode(p.ingress),outNode=portNode(p.egress);
  const act=(key:string,title:string,body:string,cue:string,extra:Parameters<typeof add>[5]={},done?:Parameters<typeof add>[6])=>add(prefix+'-'+key,chapter,`${story?chapter.split(' · ')[0]+' · ':''}${p.label} · ${title}`,body,cue,extra,done);
  act('ticket','先亮出这张通行单',`源 ${p.source} → 目的 ${p.destination}，协议 ${p.protocol.toUpperCase()}${p.destinationPort===undefined?'，ICMP 没有 TCP/UDP 端口':`，源端口 ${p.sourcePort} → 目的端口 ${p.destinationPort}`}。ACL 检查报文头字段，不会识别人脸，也不读取网页内容。`,'这是一份待转发报文；通过一份报文，不等于完整应用连接已成功。',{},s=>{s.packet={...p};s.position=p.sourceNode;s.visited=[];s.matched=null;s.decision='pending';s.checks=[];s.routed=false;s.delivered=false;s.dropped=false;s.status='准备进入路由器';});
  act('enter',`从 ${p.ingress} 进入设备`,`报文从 ${p.sourceNode==='server'?'服务器':'客户端'}一侧走向 R1 的 ${p.ingress}。in 是相对路由器接口而言的“进入”，不是相对用户，也不等于固定的上网方向。`,'先看报文实际从哪一个接口进入，再找该接口的 in 检查。',{motion:'travel',from:p.sourceNode,to:inNode},s=>{s.position=inNode;});
  function gate(direction:AclDirection):boolean{
   const iface=direction==='in'?p.ingress:p.egress,b=state.config.binding;
   if(!b||b.iface!==iface||b.direction!==direction){act(direction+'-skip',`${iface} ${direction} 没有本表检查`,b?`CAMPUS 绑定在 ${b.iface} ${b.direction}，不是此刻经过的 ${iface} ${direction}。规则写得再严格，也不能检查没经过绑定位置的报文。`:'ACL 已定义，但没有通过 ip access-group 绑定到接口。本例没有其他过滤策略，不能把“未应用规则”当成“隐含拒绝生效”。','未经过 ACL 的检查，与命中 permit，是两种不同原因。',{},s=>{if(s.decision==='pending')s.decision='bypass';});return true;}
   act(direction+'-gate',`来到 ${iface} ${direction} 门岗`,direction==='in'?'先检查入方向 ACL。只有这道检查允许，才继续后面的路由查找；在这里拒绝的报文不会再去挑出口。':'路由已经选定出口。离开这个接口前，检查出方向 ACL；不同来源的报文可能汇集到同一个出口。','从第一条开始，依次比较；本条所有条件都满足才算匹配。',{},s=>{s.decision='pending';s.visited=[];s.matched=null;s.checks=[];});
   for(let i=0;i<state.config.rules.length;i++){
    const r=state.config.rules[i],checks=aclRuleChecks(r,p),match=checks.every(c=>c.pass),no=(i+1)*10;
    act(direction+'-check-'+r.id,`核对第 ${i+1} 条（序号 ${no}）`,match?`协议、源地址、目的地址${r.destinationPort===undefined?'':'和目的端口'}全部符合。这条规则的动作是 ${r.action}；不会因为后面还有其他规则，就继续寻找更“合适”的答案。`:`本条不匹配：${checks.filter(c=>!c.pass).map(c=>c.label).join('、')}不符合。注意，“没有匹配到 deny”不等于“已经允许”，还要继续看下一条。`,'一条规则内部是“同时满足”；多条规则之间是“顺序寻找第一条匹配”。',{motion:'inspect',ruleId:r.id},s=>{s.visited.push(r.id);s.checks=checks;});
    if(match){act(direction+'-'+r.action,`${r.action==='permit'?'抬杆放行':'落杆拦截'}，停止看后面的规则`,r.action==='permit'?'第一条匹配规则作出允许决定。后面的 deny 不会再推翻它；但后续仍需有路由、可用出口，并通过其他可能的检查。':'第一条匹配规则作出拒绝决定。这份报文在当前检查位置被丢弃，后面的 permit 不会把它救回来。','首条匹配即停止；不是“拒绝永远优先”，也不是“最后一条说了算”。',{motion:r.action,ruleId:r.id},s=>{s.decision=r.action;s.matched=r.id;s.hits[r.id]=(s.hits[r.id]??0)+1;s.dropped=r.action==='deny';s.status=r.action==='permit'?'本 ACL 已允许，尚待完成转发':'报文已被当前 ACL 丢弃';});return r.action==='permit';}
   }
   act(direction+'-implicit','走到表尾：隐含拒绝兜底','所有显式条目都不匹配。扩展 IPv4 ACL 的表尾有隐含 deny ip any any；它不需要手工写出，报文也不会因此被默认放行。','隐含拒绝只在报文实际经过这张已应用的 ACL、且前面均未匹配时发生。',{motion:'deny',ruleId:'implicit'},s=>{s.visited.push('implicit');s.matched='implicit';s.decision='deny';s.dropped=true;s.checks=[];s.hits.implicit=(s.hits.implicit??0)+1;s.status='未命中任何显式规则，落入隐含拒绝';});return false;
  }
  if(!gate('in'))return;
  act('route','再查路由表，寻找下一程',state.config.routeAvailable?`R1 查目的 ${p.destination}，选中 ${p.egress}。ACL 的 permit 不是路由条目，不能代替目的网段的可达信息。`:'本实验移除了到目标网段的有效路由。即使入方向 ACL 已 permit，也找不到可用出口，报文仍然不能送达。','入方向检查 → 路由选择 → 出方向检查，是本例转发报文的教学顺序。',{motion:'lookup',from:inNode,to:'router'},s=>{s.position='router';s.routed=s.config.routeAvailable;if(!s.config.routeAvailable){s.dropped=true;s.status='ACL 允许，但没有目标路由，未送达';}});
  if(!state.config.routeAvailable)return;
  act('exit-gate',`到达 ${p.egress} 的出口前`,`报文已经选好 ${p.egress}，现在向这个接口的外侧发送。out 表示离开这台设备的该接口，而不是“来自外网”。`,'同一份报文：一个接口 in，另一个接口 out。',{motion:'travel',from:'router',to:outNode},s=>{s.position=outNode;});
  if(!gate('out'))return;
  act('arrive','这份报文到达目的主机','本例其余链路与配置正常，报文离开路由器并到达目标主机。如果这是请求，服务器的回复仍然是另一份报文，需要沿回程重新判断接口和规则。','普通静态 ACL 不会因为前向请求通过，就自动记住并放行所有回程。',{motion:'travel',from:outNode,to:p.destinationNode},s=>{s.position=p.destinationNode;s.delivered=true;s.status='本份报文已送达；不等于完整会话一定成功';});
 }
 if(story){
  state.config.binding=null;
  const c='一 · 认识校园门岗';
  add('welcome',c,'连得通的校园，也需要通行规则','两台学生电脑经交换机连接 R1 的 G0/0；教师电脑接 G0/1；网站与 DNS 服务器接 G0/2。路由和各主机网关已配置，先明确哪些流量应该允许。','圆盘箭头是路由器；学生区的小盒子才是二层交换机。');
  add('policy',c,'门岗任务：一个例外，两类服务','允许小安访问服务器的 HTTP；拒绝其他同班电脑访问该 HTTP；允许本班向服务器查询 UDP DNS。没有被列入允许范围的其他流量，在本表末尾拒绝。','实验只用明文 HTTP TCP80 与 UDP DNS53 作为可观察的例子。');
  add('fields',c,'不是看人脸，而是看报文通行单','ACL 从源地址、目的地址、协议和端口等字段判断。标准 IPv4 ACL 主要匹配源 IP；本节要区分网站和 DNS，因此用扩展 IPv4 ACL。','扩展 ACL 能看三、四层字段；本入口归入网络层的转发控制。');
  add('order',c,'规则按顺序排队：小范围例外在前','第一条只允许小安去网站，第二条拒绝学生网段去同一网站，第三条允许学生网段查询 DNS。小安同时符合前两条的地址范围，但第一条匹配就会停止。','动画每次只点亮正在核对的一条；未检查的条目保持灰色。');
  add('wildcard',c,'0.0.0.255：前三段核对，末段不管','源条件 192.168.10.0 0.0.0.255 匹配 192.168.10.*。通配符位 0 要比较，位 1 忽略；host 只匹配一个地址，any 匹配任意地址。','通配符不要求连续；这里只选 /24 对应的简单例子，不把它当子网掩码。');
  add('apply',c,'把规则本挂到 G0/0 的入方向','先创建完整 CAMPUS，再在学生侧接口应用。仅写规则不生效；本次绑定 G0/0 in，检查从学生区进入 R1 的 IPv4 报文。','判断方向时，把自己站在路由器里面，看包进入还是离开。',{motion:'configure',command:'interface gigabitEthernet 0/0\nip access-group CAMPUS in'},s=>{s.config.binding={iface:'G0/0',direction:'in'};});
  process('a-web','a','二 · 小安先来：第一条允许就停止');
  process('b-web','b','三 · 小白来访：不匹配就往下找');
  process('b-dns','dns','四 · 换成 DNS：同一个人，不同结果');
  process('b-ping','ping','五 · 没人认领：表尾的隐含拒绝');
  add('swap','六 · 规则换位，结果也会变','把大范围拒绝搬到例外前面','教学对照：把“拒绝学生网段去网站”移到第一行。小安也属于学生网段，下一次来访将先撞上这条拒绝，后面的特别允许不再有机会。','调整顺序会改变策略含义；恢复前先预测哪些流量受影响。',{motion:'configure'},s=>{s.config.rules=[s.config.rules[1],s.config.rules[0],s.config.rules[2]];s.hits={};});
  process('a-web','reorder','六 · 规则换位，结果也会变');
  add('move','七 · 同一规则本，挂在另一道门','恢复规则顺序，改挂服务器侧 out','现在恢复小安例外在前，把 CAMPUS 从 G0/0 in 移到 G0/2 out。教师虽然不走学生入口，但访问服务器时也会经过这个共同出口。','绑定位置改变了受检查的流量范围；in/out 不改变规则里的源、目的含义。',{motion:'configure',command:'interface g0/0\nno ip access-group CAMPUS in\ninterface g0/2\nip access-group CAMPUS out'},s=>{s.config=structuredClone(aclPreset('server-out').config);s.hits={};});
  process('teacher-web','teacher','七 · 同一规则本，挂在另一道门');
  add('return-intro','八 · 把方向写反，会拦住谁？','改挂 G0/0 out，观察请求和回信','这次将同一张表移到 G0/0 out。小安的请求走 G0/0 in、G0/2 out，绕过本表；服务器回小安时却要从 G0/0 out 离开。','这是错误配置对照，不是推荐策略；回程源、目的地址和端口会交换。',{motion:'configure',command:'interface g0/2\nno ip access-group CAMPUS out\ninterface g0/0\nip access-group CAMPUS out'},s=>{s.config=structuredClone(aclPreset('return').config);s.hits={};});
  process('a-web','forward','八 · 把方向写反，会拦住谁？');
  process('reply','reply','八 · 把方向写反，会拦住谁？');
 }else{
  add('setup','独立实验 · 先预测再验证','本次实验从独立起点开始','先看当前规则顺序、接口方向和报文类型。每次切换都清空本次轨迹与命中统计；界面里的结果由这些条件重新计算。','可以改变接口位置、报文或规则顺序，观察哪一步开始不同。');
  process(selection.traffic,'test','独立实验 · 逐步经过检查点');
  if(selection.reply&&state.delivered)process('reply','reply','独立实验 · 回程需要单独判断');
 }
 add('recap','收束 · 用三句话解释结果','顺序、动作、位置：三个问题一起问','先问报文有没有经过这个接口的这个方向，再从第一条开始寻找首个匹配。匹配则执行 permit 或 deny；全部不匹配才隐含拒绝。允许后，还要完成后续转发。','试着解释：为什么小安可能被拒绝、教师可能被检查、请求通过而回程仍失败？');
 return {steps};
}
export function aclFrame(run:AclRun,index:number,p:number){const step=run.steps[Math.max(0,Math.min(index,run.steps.length-1))];return {step,state:p>=1?step.after:step.before};}
