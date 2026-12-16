import {parseIPv4,formatIPv4,prefixMask,ipBits} from './ipModel';
export type AggVia='R2'|'R3';
export type AggBlock={cidr:string;network:number;last:number;prefix:number;via:AggVia;up:boolean};
export type AggConfig={text:string;destination:string;prefix:string;table:'details'|'summary';exceptions:boolean;defaultBack:boolean;discard:boolean};
export const AGG_TEXT='192.168.16.0/24 R2\n192.168.17.0/24 R2\n192.168.18.0/24 R2\n192.168.19.0/24 R2';
export const AGG_DEFAULT:AggConfig={text:AGG_TEXT,destination:'192.168.18.10',prefix:'auto',table:'summary',exceptions:false,defaultBack:false,discard:false};
export type AggRange={start:number;end:number};
export function aggBlock(text:string,via:AggVia='R2',up=true):AggBlock{
 const parts=text.trim().split('/');if(parts.length!==2||!/^\d{1,2}$/.test(parts[1]))throw Error('地址块请写成网络地址/前缀长度，例如 192.168.16.0/24。');
 const n=parseIPv4(parts[0]),prefix=Number(parts[1]);if(n===null||prefix<0||prefix>32)throw Error('IPv4 地址须为四段 0～255，前缀长度须为 0～32。');
 if(((n&prefixMask(prefix))>>>0)!==n)throw Error(`${text} 没有对齐网络边界；请填写网络地址，不能填主机地址。`);
 return {cidr:formatIPv4(n)+'/'+prefix,network:n,last:n+2**(32-prefix)-1,prefix,via,up};
}
export function aggParse(text:string){
 const lines=text.trim().split(/\r?\n/).filter(s=>s.trim());if(!lines.length||lines.length>6)throw Error('一次输入 1～6 条地址块，每行一条。');
 const blocks=lines.map((s,i)=>{const [cidr,via,...flags]=s.trim().split(/\s+/);if(!['R2','R3'].includes(via)||flags.length>1||flags.length===1&&flags[0]!=='down')throw Error(`第 ${i+1} 行：格式为“网络/前缀 R2”或“网络/前缀 R3”，可在末尾加 down 表示下游路由撤下。`);return aggBlock(cidr,via as AggVia,flags[0]!=='down');});
 const sorted=[...blocks].sort((a,b)=>a.network-b.network);for(let i=1;i<sorted.length;i++)if(sorted[i].network<=sorted[i-1].last)throw Error('本节要求输入的原始地址块互不重叠；重复或包含关系请先整理。');return blocks;
}
export function aggAnalyze(blocks:AggBlock[],prefix='auto'){
 if(!blocks.length)throw Error('至少需要一个地址块。');const sorted=[...blocks].sort((a,b)=>a.network-b.network),low=sorted[0].network,high=Math.max(...blocks.map(b=>b.last));
 const common=Math.clz32((low^high)>>>0),chosen=prefix==='auto'?common:Number(prefix);
 if(prefix!=='auto'&&!/^\d{1,2}$/.test(prefix)||!Number.isInteger(chosen)||chosen<0||chosen>common)throw Error(`候选前缀必须为 0～${common}；更长的前缀无法覆盖本次所有原始地址块。`);
 const start=(low&prefixMask(chosen))>>>0,end=start+2**(32-chosen)-1,gaps:AggRange[]=[];let cursor=start;
 for(const b of sorted){if(b.network>cursor)gaps.push({start:cursor,end:b.network-1});cursor=Math.max(cursor,b.last+1);}if(cursor<=end)gaps.push({start:cursor,end});
 const extra=gaps.reduce((n,g)=>n+g.end-g.start+1,0),sameVia=blocks.every(b=>b.via==='R2');
 return {blocks,common,prefix:chosen,start,end,cidr:formatIPv4(start)+'/'+chosen,mask:formatIPv4(prefixMask(chosen)),gaps,extra,exact:extra===0,sameVia,size:end-start+1,lowBits:ipBits(low),highBits:ipBits(high)};
}
export type AggAnalysis=ReturnType<typeof aggAnalyze>;
export type AggRoute={cidr:string;network:number;last:number;prefix:number;via:AggVia|'Null0'|'R1';kind:'detail'|'summary'|'exception'|'default'|'discard'};
const contains=(n:number,r:{network:number;last:number})=>n>=r.network&&n<=r.last;
export function aggLookup(n:number,rows:AggRoute[]){return rows.filter(r=>contains(n,r)).sort((a,b)=>b.prefix-a.prefix)[0]??null;}
export function aggTable(a:AggAnalysis,c:AggConfig):AggRoute[]{
 if(c.table==='details')return a.blocks.filter(b=>b.up).map(b=>({...b,kind:'detail'}));
 return [{cidr:a.cidr,network:a.start,last:a.end,prefix:a.prefix,via:'R2',kind:'summary'},...a.blocks.filter(b=>c.exceptions&&b.up&&b.via==='R3').map(b=>({...b,kind:'exception' as const}))];
}
export function aggTrace(a:AggAnalysis,c:AggConfig){
 const n=parseIPv4(c.destination);if(n===null)throw Error('目的 IPv4 地址无效，请输入四段 0～255。');if(c.table==='summary'&&c.exceptions&&a.blocks.some(b=>b.up&&b.via==='R3'&&b.prefix<=a.prefix))throw Error('例外必须比汇总更具体；同长度多路由优选不在本节演示范围内。');if(c.discard&&c.defaultBack&&a.prefix===0)throw Error('/0 丢弃与默认回送同长度，本节不模拟这类路由优选。');const table=aggTable(a,c),selected=aggLookup(n,table),owner=a.blocks.find(b=>b.up&&contains(n,b));
 const base={table,selected,owner,destination:n,downstream:[] as AggRoute[],path:['R1'],status:'no-route' as 'arrived'|'no-route'|'wrong-exit'|'loop'|'discard',reason:'R1 没有匹配路由；本实验没有配置 R1 默认路由。'};
 if(!selected)return base;
 const via=selected.via as AggVia,downstream:AggRoute[]=a.blocks.filter(b=>b.up&&b.via===via).map(b=>({...b,kind:'detail'}));
 if(via==='R2'&&c.discard)downstream.push({cidr:a.cidr,network:a.start,last:a.end,prefix:a.prefix,via:'Null0',kind:'discard'});
 if(via==='R2'&&c.defaultBack)downstream.push({cidr:'0.0.0.0/0',network:0,last:4294967295,prefix:0,via:'R1',kind:'default'});
 const next=aggLookup(n,downstream),path=['R1',via];
 if(next?.kind==='detail')return {...base,downstream,path:[...path,'subnet'],status:'arrived' as const,reason:`${via} 按更具体的 ${next.cidr} 转入目标网段；这还不是应用接收成功的证明。`};
 if(next?.kind==='discard')return {...base,downstream,path:[...path,'Null0'],status:'discard' as const,reason:'R2 没有更具体的有效路由，命中汇总范围的 Null0 丢弃路由；不会再沿默认路由送回 R1。'};
 if(next?.kind==='default')return {...base,downstream,path:[...path,'R1',via],status:'loop' as const,reason:'R1 的汇总把包交给 R2，R2 的默认路由又送回 R1，形成环路；真实 IP 包最终会因 TTL 耗尽停止。'};
 return {...base,downstream,path,status:owner&&owner.via!==via?'wrong-exit' as const:'no-route' as const,reason:owner&&owner.via!==via?`目标实际经 ${owner.via}，但本次只剩指向 ${via} 的汇总，${via} 没有后续路由。`:`${via} 收到包，却没有去目标的有效明细路由，也没有默认路由；在这里停止。`};
}
export type AggTrace=ReturnType<typeof aggTrace>;
const preset=(id:string,name:string,patch:Partial<AggConfig>)=>({id,name,config:{...AGG_DEFAULT,...patch}});
export const AGG_PRESETS=[
 preset('exact','四条 /24，刚好合成 /22',{}),
 preset('hole','有空洞：只包含 16 和 18',{text:'192.168.16.0/24 R2\n192.168.18.0/24 R2',destination:'192.168.17.10'}),
 preset('unaligned','相邻却没对齐：17 和 18',{text:'192.168.17.0/24 R2\n192.168.18.0/24 R2',destination:'192.168.16.10'}),
 preset('split','出口不同：19 在 R3 后面',{text:AGG_TEXT.replace('192.168.19.0/24 R2','192.168.19.0/24 R3'),destination:'192.168.19.10'}),
 preset('exception','保留 /24 例外，再汇总',{text:AGG_TEXT.replace('192.168.19.0/24 R2','192.168.19.0/24 R3'),destination:'192.168.19.10',exceptions:true}),
 preset('broad','贪大写 /21：多罩住四块',{prefix:'21',destination:'192.168.20.10'}),
 preset('loop','明细撤下，默认路由送回',{text:AGG_TEXT.replace('192.168.18.0/24 R2','192.168.18.0/24 R2 down'),defaultBack:true}),
 preset('discard','Null0 阻断来回转圈',{text:AGG_TEXT.replace('192.168.18.0/24 R2','192.168.18.0/24 R2 down'),defaultBack:true,discard:true}),
 preset('specific','有明细的包仍正常通过',{text:AGG_TEXT.replace('192.168.18.0/24 R2','192.168.18.0/24 R2 down'),defaultBack:true,discard:true,destination:'192.168.16.10'}),
 preset('outside','目的地不在汇总范围',{destination:'192.168.20.10'}),
 preset('course','课件对照：不等长块合成 /25',{text:'192.168.1.0/26 R2\n192.168.1.64/27 R2\n192.168.1.96/28 R2\n192.168.1.112/28 R2',destination:'192.168.1.100'})
];
export function aggPreset(id:string){const p=AGG_PRESETS.find(p=>p.id===id);if(!p)throw Error('未知场景');return {...p.config};}
export type AggMode='intro'|'table'|'binary'|'boundary'|'range'|'merge'|'lookup'|'send'|'downstream'|'deliver'|'stop'|'loop'|'command';
export type AggStep={key:string;chapter:string;title:string;body:string;cue:string;mode:AggMode;config:AggConfig;analysis:AggAnalysis;trace:AggTrace};
export function aggRun(config=AGG_DEFAULT,story=false){
 const steps:AggStep[]=[];
 const add=(key:string,chapter:string,title:string,body:string,cue:string,mode:AggMode,c:AggConfig=config)=>{const analysis=aggAnalyze(aggParse(c.text),c.prefix);steps.push({key,chapter,title,body,cue,mode,config:{...c},analysis,trace:aggTrace(analysis,c)});};
 const a=aggAnalyze(aggParse(config.text),config.prefix),t=aggTrace(a,config),range=`${formatIPv4(a.start)}～${formatIPv4(a.end)}`;
 if(!story){const ch='自由实验 · 从地址块到真实下一跳';
 add('map',ch,'先看各地址块位于哪一侧','路由器图标负责三层转发。R1 是观察点，R2 和 R3 是不同下一跳；每个卡片代表一个地址块，不是一台主机。','输入带 down 表示对应下游明细撤下，地址规划范围仍保留。','intro');
 add('details',ch,'先列出原始路标','先看目的网络、前缀长度与下一跳。汇总只改变对外路由表达，不修改主机 IP，也不把各子网并成一个广播域。','本页只有 R1 的相关远端路由；直连和本地记录省略。','table');
 add('bits',ch,'按完整范围寻找共同前缀',`比较最小网络地址与最大块的末地址，最左 ${a.common} 位相同。混合长度时不能只比较各块起点。`,'绿色从最左边连续延伸，到第一处不同就停止。','binary');
 add('boundary',ch,'把前缀右侧的位全部清零',`本次采用 /${a.prefix}，掩码 ${a.mask}。候选汇总是 ${a.cidr}。`,'最小覆盖前缀不一定刚好覆盖原来的块，还要检查空洞。','boundary');
 add('coverage',ch,'展开范围，检查有没有多罩住',`汇总范围 ${range}，比输入地址块多覆盖 ${a.extra} 个地址。${a.exact?'范围刚好吻合。':'金色区是额外范围，不能当作已知可达网络。'}`,'这里数的是地址数量，不是可用主机数。','range');
 add('direction',ch,'地址算对了，还要检查出口',a.sameVia?'本次原始路由均经 R2，方向一致。仍需保持 R2 内部的明细路由。':'输入中有地址块经 R3。若只保留指向 R2 的汇总，会改变这些目标的下一跳；可保留更具体例外。','数学上的覆盖，与转发上的正确，是两件事。','table');
 add('merge',ch,'观察 R1 的路由表怎样变化',config.table==='summary'?`R1 保留 ${t.table.length} 条本节相关路由：汇总${config.exceptions?'以及经 R3 的有效例外':''}。R2 内部明细仍要保留。`:'本次选择保留明细，R1 不执行合并。','路由条目变少，不等于报文合并或链路带宽增加。','merge');
 add('lookup',ch,'让一份数据包来检验路标',`目的 IP 为 ${config.destination}。${t.selected?`R1 选中 ${t.selected.cidr}，下一跳 ${t.selected.via}。`:'R1 没有可用匹配。'}`,'同时匹配汇总与例外时，前缀较长的条目优先。','lookup');
 add('send',ch,'先交给 R1 选中的邻居',t.selected?`包从 R1 走向 ${t.selected.via}，最终目的仍是 ${config.destination}。`:'没有匹配路由，包留在 R1 的丢弃位置，不画成已经发出。','下一跳地址不替换最终目的 IP。','send');
 add('downstream',ch,'下游不能只看总路标',t.reason,'R2 或 R3 还要按自己的表查找；上游有汇总不保证端到端可达。','downstream');
 add('result',ch,'看这一次实际走到了哪里',t.reason,'图中到达仅指转入目标网段；回程和应用处理另行验证。',t.status==='arrived'?'deliver':t.status==='loop'?'loop':'stop');
 add('recap',ch,'复核范围、方向和下游明细',`覆盖是否精确：${a.exact?'是':'否'}；是否全部经 R2：${a.sameVia?'是':'否'}；本次结果：${t.reason}`,'不能只背“几条 /24 就减几位”；先找共同前缀，再查范围与路径。','range');return {steps};}
 const exact=aggPreset('exact'),before={...exact,table:'details' as const},ch1='一 · 总调度台的路标太多了';
 add('welcome',ch1,'小安给四个学院送资料','小安把数据交给 R1 总调度台。四个学院分别使用 192.168.16.0/24 到 192.168.19.0/24，当前都在 R2 后面。','校园卡片是网络，路由器才负责在网络之间转发。','intro',before);
 add('four',ch1,'四张路标，都写着先去 R2','R1 原本需要四条远端明细路由。小白发现：它们目的网段不同，但下一站完全相同，能否用一张总路标概括？','先核对方向，再考虑压缩路由表达。','table',before);
 add('not-subnet',ch1,'合并路标，不搬动学院','路由聚合不会重新分配 IP，不会让四个子网变成一个广播域，也不会把四份数据装成一份。它简化的是路由信息。','路由聚合与链路聚合是不同知识点。','intro',before);
 const ch2='二 · 找到大家共有的地址开头';
 add('first16',ch2,'前两段 192.168，先贡献 16 位','四个地址的前两段完全相同。还不能立刻写成 /16，因为第三段里可能还有相同的高位；应该找能覆盖全部范围的最长共同开头。','按位比较，不按十进制数字个数比较。','binary',exact);
 add('third',ch2,'把 16、17、18、19 摊成二进制','它们分别为 00010000、00010001、00010010、00010011。第三段最左六位 000100 都一样，最后两位用于区分四块。','16 位 + 6 位 = 22 位。','binary',exact);
 add('endpoints',ch2,'把每块的完整范围也算进去','最小地址是 192.168.16.0，最大末地址是 192.168.19.255。二者前 22 位相同，说明整个范围都能装进同一个 /22。','尤其遇到不等长地址块时，要看末地址，不能只看起点。','binary',exact);
 add('mask',ch2,'写下 /22：掩码是 255.255.252.0','保留共同的前 22 位，把后 10 位清零，得到网络地址 192.168.16.0。合起来就是 192.168.16.0/22。','动画里的扫描线停在第 22 位，右边逐位归零。','boundary',exact);
 add('range',ch2,'打开总路标，看是否刚好罩住四块','这个 /22 从 192.168.16.0 到 192.168.19.255，包含 1024 个地址，刚好对应原来的四个 /24。','1024 是覆盖地址数，不是四个子网的可用主机总数。','range',exact);
 const ch3='三 · 一张总路标，里面仍需分路';
 add('fold',ch3,'四张明细路标，收成一张总路标','现在只在 R1 将四条相关明细替换为一条：192.168.16.0/22 → R2。画面中路标收拢，但学院和连接保持原样。','这是静态配置对照，不代表协议会自动完成所有汇总。','merge',exact);
 add('destination',ch3,'一份写着 192.168.18.10 的信来了','R1 读最终目的地址，发现它落在 /22 范围内，所以选中指向 R2 的总路标。','先匹配范围，再确定下一跳。','lookup',exact);
 add('to-r2',ch3,'R1 只需知道：先去 R2','数据沿链路移动到 R2。封装和下一跳会随链路处理，但 IP 最终目的仍是 192.168.18.10。','汇总不会把数据的目的地址改成网络地址。','send',exact);
 add('r2-detail',ch3,'到了分校，仍要查学院明细','R2 保留各学院的具体路由。它用 192.168.18.0/24 找到目标学院；如果连这里的明细也删了，总路标不能替它找到内部出口。','上游表可以简化，下游仍需正确的内部路径。','downstream',exact);
 add('arrive',ch3,'资料进入目标学院的网段','数据进入 18 网段，前三块学院没有合并成同一个局域网。动画仅验证单向路由选择，实际 ping 还要有回程。','地址规划不变，转发结果应保持正确。','deliver',exact);
 const ch4='四 · 看起来相邻，不一定能直接合并';
 add('gap',ch4,'只有 16 和 18，两块之间有空洞','仍能找到覆盖它们的 /22，但它还包含 17 和 19 两个 /24。数学上可以覆盖，不能因此宣称四块都已可达。','金色显示额外覆盖范围。','range',aggPreset('hole'));
 add('gap-send',ch4,'写给 17 网段的信，被总路标吸过来了','R1 把 192.168.17.10 发给 R2，而 R2 并没有该网段的路由。此例没有默认回送，包会在 R2 停止。','有汇总条目 ≠ 所有覆盖地址都存在。','send',aggPreset('hole'));
 add('gap-stop',ch4,'到达 R2，不代表找到收件人','缺少后续路由时，本例停止转发。不能把额外覆盖区画成已经建设好的学院。','检查汇总是否覆盖了不负责的地址。','stop',aggPreset('hole'));
 add('unaligned',ch4,'17 和 18 相邻，为什么不能刚好合成 /23？','/23 的第三段按偶数边界成对：16～17 或 18～19。17～18 跨越边界，最小单块覆盖反而是 16～19 的 /22。','数量是二的幂还不够，起点也要正确对齐。','range',aggPreset('unaligned'));
 add('too-wide',ch4,'为了省事写 /21，又多罩住四块','192.168.16.0/21 覆盖第三段 16～23。原来只有 16～19，新增的 20～23 也会匹配这条路由。','前缀数字越小，覆盖范围越大；不代表越正确。','range',aggPreset('broad'));
 const ch5='五 · 同一片地址，也可能走不同出口';
 add('split',ch5,'19 学院搬到了 R3 这一侧','现在 16、17、18 经 R2，19 经 R3。地址范围仍能拼成 /22，但只留下指向 R2 的总路标会改变 19 网段的路径。','汇总要从具体观察点核对下一跳。','intro',aggPreset('split'));
 add('wrong',ch5,'盲目合并，把信送错了分校','寄给 192.168.19.10 的数据被 R1 发向 R2，R2 没有对应后续路由。不是二进制算错，而是出口信息被丢掉了。','覆盖正确也可能转发错误。','send',aggPreset('split'));
 add('wrong-stop',ch5,'错误汇总的后果现在可见了','包停在 R2；真正的 19 网段位于 R3 后面。需要调整汇总边界、保留明细，或保留适当的更具体例外。','不要把“存在共同前缀”当成直接删掉全部明细的许可。','stop',aggPreset('split'));
 add('exception',ch5,'留下一张 /24 例外路标','R1 保留 /22 → R2，同时保留 192.168.19.0/24 → R3。19.10 同时匹配两条，/24 更具体，因此选择 R3。','本例例外确实更具体；同长度路由优选另讲。','lookup',aggPreset('exception'));
 add('exception-send',ch5,'最长前缀匹配，把信带回正确方向','这次数据沿 R1→R3，再转入 19 网段。R1 的相关表项从四条变成两条，而不是为了追求一条而丢失路径差异。','汇总与明细可以共存。','deliver',aggPreset('exception'));
 const ch6='六 · 汇总范围内的路失效了怎么办';
 add('withdraw',ch6,'18 学院的明细撤下，总路标还在','模拟 R2 到 18 网段的路由失效。R1 的静态 /22 仍在，R2 另有默认路由回 R1；这时同一个目的地会出现什么结果？','down 表示下游明细撤下，不是自动删除上游汇总。','table',aggPreset('loop'));
 add('loop',ch6,'一个说去分校，一个说回总校','R1 按 /22 送 R2，R2 缺少 /24，按默认路由送回 R1，形成转发环路。动画画出一次往返；真实包不会无限生存，TTL 会限制它。','默认路由不是万能的兜底。','loop',aggPreset('loop'));
 add('null',ch6,'在汇总设备放一块“到此为止”的牌','在 R2 为本汇总范围配置 Null0 丢弃路由。没有更具体路径时，/22 比默认 /0 更具体，包在 R2 丢弃，不再回送。','Null0 阻止环路，不会修复已失效的网段。','stop',aggPreset('discard'));
 add('live',ch6,'有效的学院，不会被总丢弃牌拦住','寄给 16.10 的包，在 R2 仍匹配有效 /24。它比 Null0 的 /22 更具体，数据照常转入 16 网段。','明细 /24 优先于汇总丢弃 /22，再优先于默认 /0。','deliver',aggPreset('specific'));
 const ch7='七 · 回到课件和实验设备';
 add('course',ch7,'课件中的不同大小地址块，也能汇总','课程把 192.168.1.0/25 切成 /26、/27、/28、/28。若这些块从观察点都经同一个下一跳，就能用原来的 /25 概括。','不要求所有原始条目的前缀长度都相同。','range',aggPreset('course'));
 add('command',ch7,'在 R1 把四条静态路由改成一条','使用 ip route 192.168.16.0 255.255.252.0 10.0.12.2。先核对范围与方向，再在实验副本替换明细，并查看 show ip route。','接口、下一跳和回程配置见下方 Packet Tracer 指导。','command',exact);
 add('recap',ch7,'小白的五步核对法','列原始块 → 找共同前缀 → 核对完整覆盖范围 → 检查下一跳与例外 → 验证下游明细及失效行为。每一步都有意义，不能只做前缀减法。','汇总的目标是减少路由信息，同时保持正确转发。','merge',exact);
 return {steps};
}
export const aggStoryRun=()=>aggRun(AGG_DEFAULT,true);
