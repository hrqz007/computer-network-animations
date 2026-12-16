export type V6Parse={ok:true;groups:number[];expanded:string;shortGroups:string[];canonical:string;omitted:number;run:{start:number;length:number}|null}|{ok:false;error:string;unsupported?:boolean};
export const V6_DEFAULT='2001:0DB8:0010:0001:0000:0000:0000:000A';
export const V6_PEER='2001:db8:10:1::b';
export function v6ZeroRun(groups:number[]){let start=-1,length=0;for(let i=0;i<groups.length;){if(groups[i]!==0){i++;continue;}const at=i;while(i<groups.length&&groups[i]===0)i++;if(i-at>length){start=at;length=i-at;}}return length>=2?{start,length}:null;}
export function v6Canonical(groups:number[]){if(groups.length!==8||groups.some(n=>!Number.isInteger(n)||n<0||n>65535))throw new Error('需要 8 个有效的 16 位组');const parts=groups.map(g=>g.toString(16)),run=v6ZeroRun(groups);return run?parts.slice(0,run.start).join(':')+'::'+parts.slice(run.start+run.length).join(':'):parts.join(':');}
export function parseV6(value:string):V6Parse{
 const text=value.trim();
 if(!text)return {ok:false,error:'请先输入 IPv6 地址，不能留空。'};
 if(/[\/%\[\]]/.test(text))return {ok:false,error:'此处只填地址：/前缀长度请放到独立输入框，%接口标识和 URL 方括号不在本练习范围内。',unsupported:true};
 if(text.includes('.'))return {ok:false,error:'本练习只解析纯十六进制写法，暂不解析含 IPv4 点分尾部的混合形式；这不代表该类地址本身无效。',unsupported:true};
 if((text.match(/::/g)?.length??0)>1)return {ok:false,error:'同一个地址只能出现一次 ::；两处省略后，无法确定各处分别补几组 0。'};
 if(/[^0-9a-fA-F:]/.test(text))return {ok:false,error:'十六进制只能用 0–9 和 A–F（或 a–f）；例如 G 不是有效数字。'};
 const has=text.includes('::'),halves=has?text.split('::'):[text],left=halves[0]?halves[0].split(':'):[],right=has&&halves[1]?halves[1].split(':'):[];
 if([...left,...right].some(s=>!/^[0-9a-fA-F]{1,4}$/.test(s)))return {ok:false,error:'每个显式组必须有 1～4 个十六进制数字；单个冒号两边不能留空，也不能使用 :::。'};
 const count=left.length+right.length;
 if(!has&&count!==8)return {ok:false,error:`没有 :: 时必须写出 8 组；现在写了 ${count} 组，不能凭空补位。`};
 if(has&&count>=8)return {ok:false,error:':: 必须至少代表一组 0；显式部分已达到或超过 8 组，不能再省略。'};
 const omitted=has?8-count:0,groups=[...left.map(s=>parseInt(s,16)),...Array(omitted).fill(0),...right.map(s=>parseInt(s,16))];
 return {ok:true,groups,expanded:groups.map(n=>n.toString(16).padStart(4,'0')).join(':'),shortGroups:groups.map(n=>n.toString(16)),canonical:v6Canonical(groups),omitted,run:v6ZeroRun(groups)};
}
export function v6Prefix(groups:number[],length:number){
 if(!Number.isInteger(length)||length<0||length>128)throw new Error('前缀长度必须是 0～128 的整数');
 if(groups.length!==8||groups.some(n=>!Number.isInteger(n)||n<0||n>65535))throw new Error('地址需要 8 个有效组');
 return groups.map((g,i)=>{const kept=Math.min(16,Math.max(0,length-i*16));return kept===0?0:kept===16?g:g&((0xffff<<(16-kept))&0xffff);});
}
export function v6SamePrefix(a:number[],b:number[],length:number){const pa=v6Prefix(a,length),pb=v6Prefix(b,length);return pa.every((g,i)=>g===pb[i]);}
export function v6Bits(n:number){if(!Number.isInteger(n)||n<0||n>65535)throw new Error('组值无效');return n.toString(2).padStart(16,'0');}
export const V6_PRESETS=[
 {id:'campus',name:'校园门牌：完整写法',input:V6_DEFAULT,prefix:64,peer:V6_PEER},
 {id:'compressed',name:'把 :: 还原',input:'2001:db8:10:1::a',prefix:64,peer:V6_PEER},
 {id:'inner-zero',name:'0800 的零不能乱删',input:'2001:db8:10:1:0800:0:0:a',prefix:64,peer:V6_PEER},
 {id:'longest',name:'两段零：选最长',input:'2001:db8:0:1:0:0:0:8',prefix:64,peer:V6_PEER},
 {id:'tie',name:'一样长：选最左',input:'2001:db8:0:0:1:0:0:1',prefix:64,peer:V6_PEER},
 {id:'single',name:'单个零组：合法但不推荐压缩',input:'2001:db8::1:2:3:4:5',prefix:64,peer:V6_PEER},
 {id:'double',name:'错误：两个 ::',input:'2001:db8::1::a',prefix:64,peer:V6_PEER},
 {id:'missing',name:'错误：少写一组',input:'2001:db8:10:1:0:0:a',prefix:64,peer:V6_PEER},
 {id:'hex',name:'错误：出现 G',input:'2001:db8:10:1::G',prefix:64,peer:V6_PEER},
 {id:'different',name:'不同 /64 前缀',input:'2001:db8:10:1::a',prefix:64,peer:'2001:db8:10:2::b'},
 {id:'partial',name:'/60 切在一组内部',input:'2001:db8:10:001f::a',prefix:60,peer:'2001:db8:10:0010::b'},
 {id:'loopback',name:'::1 与 :: 不相同',input:'::1',prefix:128,peer:'::'}
] as const;
export type V6Mode='intro'|'groups'|'nibble'|'trim'|'zeros'|'fold'|'short'|'restore'|'equal'|'error'|'prefix'|'network'|'compare'|'command';
export type V6Step={key:string;chapter:string;title:string;body:string;cue:string;input:string;prefix:number;peer:string;mode:V6Mode;group:number;command?:string};
export type V6Run={steps:V6Step[]};
export function ipv6Run(input=V6_DEFAULT,prefix=64,peer=V6_PEER,story=false):V6Run{
 if(!Number.isInteger(prefix)||prefix<0||prefix>128)throw new Error('前缀长度无效');
 const steps:V6Step[]=[];let current={input,prefix,peer,group:3};
 const add=(key:string,chapter:string,title:string,body:string,cue:string,mode:V6Mode='groups',change:Partial<typeof current>={},command?:string)=>{current={...current,...change};steps.push({key,chapter,title,body,cue,mode,...current,command});};
 if(!story){
  const a=parseV6(input),b=parseV6(peer),c='独立实验 · 一张门牌完整检查';
  add('input',c,'先把本次门牌放到工作台','这里显示你提交的地址。先判断写法能否唯一还原为 128 位，再决定能不能压缩和计算前缀。错误输入不会沿用上一次的结果。','格式判断、推荐写法和前缀比较，是三个不同的任务。','intro');
  if(!a.ok){add('invalid',c,'校对员发现了问题',a.error,'先修正写法；不能靠猜测补出一个看起来像地址的结果。','error');add('fix',c,'按提示修正，再重新提交','修改上方输入后点击“应用并重新演示”。本工具只覆盖纯十六进制 IPv6 地址；不支持的混合形式和接口标识会单独说明。','非法或未支持的输入，不生成推荐地址、前缀或连通性结论。','error');return {steps};}
  add('expand',c,'先恢复成完整的八个格子',a.omitted?`原写法有 ::，显式部分共 ${8-a.omitted} 组，所以补回 ${a.omitted} 组 0000。最终恢复到 8 组，每组 16 位。`:'原写法没有 ::。补齐每组的前导零后，可以检查八组数值和组的位置是否保持原样。','只有省略的写法变短，地址的位数没有变。','restore');
  add('trim',c,'只擦掉每组开头多余的零','逐组去掉前导零，保留至少一个数字。不能把组内或末尾的零删掉，例如 0800 能写 800，却不能写成 8。','大小写不改变数值；本工具按推荐格式输出小写。','trim');
  add('choose',c,'找出要折叠的连续零组',a.run?`推荐压缩第 ${a.run.start+1}～${a.run.start+a.run.length} 组，共 ${a.run.length} 组。选最长的一段；并列时只选最左边的一段。`:'没有长度至少为 2 的连续零组。推荐格式不会用 :: 压缩单独一个零组；某些合法输入仍会被规范成显式的 0。','合法写法可能不止一种，统一推荐写法便于比较和排错。','zeros');
  add('fold',c,'把选中的一段折成 ::',a.run?'这一串连续的全零组逐渐收起，留下一个 ::。它不是删除地址，只是给同一串 128 位值换了一种写法。':'本次没有需要折叠的零段，保留八个显式组。不要为了让地址短一点而省略非零数字。','一个地址至多使用一次 ::，每次至少代表一个零组。','fold');
  add('canonical',c,'推荐门牌写好了',`规范结果为 ${a.canonical}。再展开与原输入逐组比较，八组值全部相同，才说明这次改写没有改变地址。`,'不是把字符串直接比较，而是比较还原后的地址数值。','equal');
  add('prefix',c,`用 /${prefix} 标出前缀边界`,`从完整地址的最左边数 ${prefix} 个二进制位。边界按位计算，不按压缩后的字符数，也不保证总在两个冒号之间。`,'这里只比较指定长度的前缀；不能仅凭它保证实际在链或能通信。','prefix',{group:Math.min(7,Math.floor(prefix/16))});
  add('network',c,'前缀保留，后面的位清零',`得到前缀表示 ${v6Canonical(v6Prefix(a.groups,prefix))}/${prefix}。写前缀时把边界右侧的位清零，不是把右半段当作另一条完整主机地址。`,'/0 不保留地址位；/128 保留全部 128 位。','network');
  add('compare',c,'与另一张门牌比较前缀',b.ok?`两地址按 /${prefix} 比较，前缀${v6SamePrefix(a.groups,b.groups,prefix)?'相同':'不同'}。实际在链判断和通信还需链路、路由、邻居发现等信息，这里不模拟。`:`另一张门牌尚不能参与比较：${b.error}`,prefix===128?'按 /128 比较相同，即全部地址位相同；仍不是一次成功的 ping。':'前缀相同不等于地址相同，也不是一次成功的 ping。','compare');return {steps};
 }
 const c1='一 · 给新校园做门牌';
 add('welcome',c1,'小安收到一张很长的新门牌','新校园准备使用 IPv6。小安看到一串冒号和字母，不知道从哪里读起。今天先在地址制作台认识这张门牌，不急着把自动配置和路由都塞进来。','门牌比喻网络接口的地址；一块网卡可以拥有不止一个 IPv6 地址。','intro');
 add('why',c1,'号码变多了，地址也变长了','IPv4 地址为 32 位，IPv6 地址为 128 位。扩大地址空间是重要原因，但 IPv6 也有自己的报头和配套机制，不是给 IPv4 地址前面简单补零。','本节聚焦地址的写法；不把 IPv4 与 IPv6 画成直接互认的一种报文。','intro');
 add('eight',c1,'先分八个格子，就没那么吓人','完整地址分成八组，用冒号分隔。每组写四个十六进制数字，代表 16 位；八组共同组成 128 位。','8 组 × 4 个十六进制数字 × 4 位 = 128 位。','groups');
 add('hex',c1,'A 不是装饰，它也表示一个数','十六进制用 0～9 和 a～f 表示 0～15。每个十六进制数字对应 4 个二进制位；例如 a 就是十进制 10，对应 1010。','这一幕只展开最后的 000a；不是把一个字母算成一个比特。','nibble',{group:7});
 add('complete',c1,'把完整门牌读一遍','2001:0db8:0010:0001:0000:0000:0000:000a 一共八组。先认组的位置，再认每组的数值，不要凭整串字符的视觉长短判断地址位数。','本课使用 2001:db8::/32 文档示例前缀，不把它当作真实互联网可路由地址。','groups');
 const c2='二 · 地址瘦身，数值不变';
 add('leading',c2,'先擦掉每组开头的零','例如 0db8 写成 db8，0010 写成 10，0001 写成 1。全零的一组也要先保留一个 0，不能把普通单冒号两边擦成空白。','只省略前导零；十六进制 10 的值是十进制 16，不是把地址改成十进制。','trim',{group:2});
 add('inner',c2,'0800 可以变 800，不能变 8','把第五组临时换成 0800，看看它的二进制值。开头的一个 0 可以省略，但后面两个 0 仍占有效数位，删掉会改变地址。','0800 与 800 数值相同；0800 与 8 不同。','trim',{input:'2001:0db8:0010:0001:0800:0000:0000:000a',group:4});
 add('back',c2,'回到小安原来的门牌','这一幕恢复小安原地址，第五、第六、第七组全部是 0000。接下来只处理这一段连续的全零组，不改变其他组的位置和数值。','恢复示例后再压缩，别把两个例子的地址混在一起。','zeros',{input:V6_DEFAULT,group:4});
 add('zero-run',c2,'三个全零格子，连在了一起','不是看到数字里有零就可以折叠，而是完整的 16 位组都为零，且这些组连续。当前可把第 5～7 组整体记成 ::。','一个 :: 在本例代表三组 0000，也就是 48 个零位。','zeros');
 add('fold',c2,'折起来，用 :: 留下还原线索','三个全零格子逐渐收拢，门牌变成 2001:db8:10:1::a。冒号变少、字符变短，底层地址仍然是同一串 128 位数值。','这只是文本压缩，不是压缩 IPv6 报文中的地址字段。','fold');
 add('short',c2,'短门牌完成，数值检查通过','把压缩结果再次还原，与原来的八组逐一核对。全部相同才算写对；即使两种文本看起来不一样，也可能表示同一个地址。','完整写法与压缩写法，是同一个地址的两件外衣。','equal');
 const c3='三 · 打开省略号，补回原来的格子';
 add('count',c3,'显式写了五组，还差几组？','2001、db8、10、1、a 共五组。总数必须为八组，因此 :: 表示 8−5=3 组零。省略组数取决于当前地址，不能每次都补三组。','总组数 8 − 显式组数 = :: 代表的零组数。','short',{input:'2001:db8:10:1::a'});
 add('restore',c3,'在 :: 的位置补回三组 0000','把三组零插回冒号省略处，最后的 a 仍在第八组。不能把零全部补到最前或最后，组的位置也是地址的一部分。','补回零组，然后把每组补齐四位，就能唯一还原。','restore');
 add('two',c3,'错误示范：同一地址出现两个 ::','2001:db8::1::a 在两处留下省略段。总共缺多少组还能算，但每个省略处分别补多少组却无法唯一确定，因此这种写法非法。','同一个 IPv6 地址只能有一个 ::。','error',{input:'2001:db8::1::a'});
 add('missing',c3,'错误示范：少一组，却没有 ::','2001:db8:10:1:0:0:a 只有七组，且没有声明在哪儿省略。校对员不会猜测缺失的位置；需要补全八组或正确使用 ::。','没有 :: 就必须有八个显式组。','error',{input:'2001:db8:10:1:0:0:a'});
 add('letter',c3,'错误示范：G 不是十六进制数字','在地址里写 G，不能当作 a～f 的下一位。十六进制的十六个数字到 f 为止，超过后要像十进制一样进位。','大小写 A–F 都能识别，但不能包含 G。','error',{input:'2001:db8:10:1::G'});
 const c4='四 · 合法写法和推荐写法分开说';
 add('longest',c4,'有两段零，推荐折最长的一段','当前第三组单独为零，第五到第七组连续为零。推荐选后三组，用一个 :: 压缩，不能把两段都折成两个 ::。','最长零段优先；格式是否合法与是否采用推荐规范要分开判断。','zeros',{input:'2001:db8:0:1:0:0:0:8'});
 add('long-fold',c4,'只折最长的三组，单个 0 留下来','结果是 2001:db8:0:1::8。前面那个单独的零组仍写成 0，不因为后面使用了 :: 就把它一并删掉。','规范化只改文本，不改变任何组的数值。','fold');
 add('tie',c4,'两段一样长，推荐选最左的一段','2001:db8:0:0:1:0:0:1 有两段长度都为二的零组。推荐压缩最左的一段，便于不同工具稳定地给出同一种写法。','结果为 2001:db8::1:0:0:1。','fold',{input:'2001:db8:0:0:1:0:0:1'});
 add('single',c4,':: 只代表一个零组：合法，但不采用推荐压缩','2001:db8::1:2:3:4:5 可以唯一恢复成八组，因此是合法地址。推荐写法却保留单独的 0：2001:db8:0:1:2:3:4:5。','不能把“不是推荐写法”错误地判成“不是合法地址”。','equal',{input:'2001:db8::1:2:3:4:5'});
 add('special',c4,':: 和 ::1，看起来接近却不相同',':: 还原为全零，表示未指定地址；::1 只有最后一位为 1，是本机环回地址。能写得很短，不表示它们可以随意当普通主机地址分配。','地址写法正确，还要看用途；本节不展开完整的 IPv6 地址分类。','compare',{input:'::1',peer:'::',prefix:128});
 const c5='五 · 门牌前半段，告诉你属于哪一片';
 add('prefix',c5,'回到校园：/64 从最左边数 64 位','恢复小安地址，后面的 /64 表示前 64 个二进制位属于前缀。每组 16 位，四组正好 64 位，所以本例边界在第四组之后。','不是取 64 个字符，也不是取压缩后看到的一半字符。','prefix',{input:V6_DEFAULT,prefix:64,peer:V6_PEER,group:3});
 add('iid',c5,'本例前四组是前缀，后四组是接口标识','前缀为 2001:db8:10:1::/64；后 64 位在本例中用来标识接口。接口标识可以采用多种生成或配置方式，不能一看到 IPv6 就断言它来自 MAC 地址。','这里使用常见 /64 单播示例；不是所有 IPv6 前缀长度都必须是 /64。','prefix',{group:4});
 add('network',c5,'写网络前缀时，把右边清零','将小安地址中前 64 位保留，后 64 位全部清零，得到 2001:db8:10:1::/64。末尾 :: 在这个前缀表示中省略了四组零。','主机地址末尾的 a 不属于这个 /64 前缀，应在前缀表示中清零。','network');
 add('same',c5,'小白的尾号不同，前缀却相同','小白使用 2001:db8:10:1::b。两张门牌前 64 位一致，接口标识不同；因此按本例 /64 比较，它们属于同一地址前缀。','同前缀不是同一个地址；也不能仅凭数学比较证明真实链路已经相通。','compare');
 add('different',c5,'换到另一片校园，第四组也变了','把小白地址改为 2001:db8:10:2::b。比较前 64 位时，第四组 1 与 2 不同，因此这次属于不同的 /64 前缀。','先展开再比位，不要只看两个压缩字符串是不是都含有 2001:db8。','compare',{peer:'2001:db8:10:2::b',group:3});
 add('sixty',c5,'/60 不在冒号上，要看组内的位','换一组数学例子：2001:db8:10:001f::a/60。前 48 位是前三组，剩下 12 位落在第四组；该组最后 4 位不属于 /60 前缀。','按位切分；此 /60 仅演示地址块计算，不替代下一步实验的 /64 链路配置。','prefix',{input:'2001:db8:10:001f::a',prefix:60,peer:'2001:db8:10:0010::b',group:3});
 add('sixty-network',c5,'把第四组末尾四位也清零','001f 的二进制是 0000 0000 0001 1111。保留前 12 位，把最后的 1111 清零为 0000，第四组变为 0010；前缀就是 2001:db8:10:10::/60。','不能直接删掉整组，也不能误把十六进制 0010 当成十进制十。','network');
 add('sixty-compare',c5,'两个 /64 可以包含在同一 /60 里','本例第四组的 001f 与 0010 前 12 位相同，因此 /60 前缀相同；如果改成 /64，就会把最后四位也纳入比较，得到不同结果。','地址不变，比较的前缀长度变了，分组结果也可能改变。','compare');
 const c6='六 · 把门牌装到实验设备上';
 add('configure',c6,'设备里输入短写法，检查完整含义','回到 /64 校园实验。给 R1 的接口配置 2001:db8:10:1::1/64；小安使用同一 /64 的 ::a，小白使用 ::b。命令接受的地址应与展开后的数值一致。','2001:db8:10:1::1 是接口地址；2001:db8:10:1::/64 表示地址块。','command',{input:'2001:db8:10:1::1',prefix:64,peer:V6_PEER},'interface gigabitEthernet 0/0\nipv6 address 2001:db8:10:1::1/64\nno shutdown');
 add('verify',c6,'show ipv6 interface brief：看到短写法别慌','设备可能用大写或压缩形式显示 IPv6 地址。把显示的地址还原后比较，而不是只比字符串。一个接口还可能同时显示链路本地地址，不能误认为配置重复。','本节的实验验证地址读写和简单同链路通信；邻居发现、自动配置另开一节。','equal');
 add('recap',c6,'小安终于会读这张新门牌了','先恢复八组，确认共 128 位；再按规则省略前导零和一段连续零组；最后根据前缀长度，从最左边按位划分。写法变化、地址值变化和前缀变化要分清。','会读 → 会压缩 → 会还原 → 会比较前缀，再继续学习 IPv6 通信。','equal',{input:V6_DEFAULT});
 return {steps};
}
export const ipv6StoryRun=()=>ipv6Run(V6_DEFAULT,64,V6_PEER,true);
