import type {FirstBeat, FirstLesson, FocusProps} from './firstLessonTypes';
import {ArtSprite} from './StoryArt';
import type {ArtId} from './storyArtData';

function beat(title:string, body:string, focus:string, result:string, art:ArtId, from:string, to:string, token:string, action:FirstBeat['action']='travel'): FirstBeat {
  return {title, body, focus, result, art, from, to, token, action};
}

export const linkFirst: Record<string, FirstLesson> = {
  'ethernet/frame': {question:'一份 IP 数据报上了网线，收件地址写在哪里？', beats:[
    beat('装进信封','小安的电脑要把一份 IP 数据报交给同一条链路上的下一站。看它滑进以太网帧的数据区。','盯住绿色的 IP 数据报。','数据报进入了帧的数据区。','laptop','小安','数据区','IP 数据报','assemble'),
    beat('贴上地址','在数据前面贴上目的 MAC、源 MAC 和类型。发往下一站的地址排在最前面。','找出收件地址和寄件地址各在哪里。','目的 MAC 指定本链路的接收者，类型 0800 表示 IPv4。','switch','发送网卡','帧首部','地址','assemble'),
    beat('验完拆封','发送网卡在帧尾写入 FCS。接收网卡收到帧后核验，检查通过，再按类型把数据交给 IPv4。','跟随绿色数据报离开信封。','上交的是原来的 IP 数据报。','laptop','接收网卡','IPv4','IP 数据报','assemble')
  ]},
  'ethernet/crc': {question:'发送前留的三个 0，最后到底填什么？', beats:[
    beat('先留三格','双方约好用 1011 做除数。它有四位，发送端先在数据 1101 后留三格，填 000 用来计算。','分清原始数据和三个临时空位。','本次计算从 1101000 开始。','laptop','原数据','计算草稿','000','assemble'),
    beat('对齐再落位','看高亮的四位与 1011 做异或：相同写 0，不同写 1。划去左边的 0，拖下草稿中的下一位，继续算。','放慢或拖动进度，看每轮最后的 0 从哪里来。','最后一轮得到 0001，取低三位，余数为 001。','laptop','当前四位','余数','001','compare'),
    beat('换尾再验','发送端用 001 换掉临时的 000。接收端用同一除数检验完整码字，再看看最后一位翻转会发生什么。','对照收到的最后一位和各自的余数。','余数非零就检出差错。余数为零表示本次未检出。','laptop','发送端','接收端','1101001','compare')
  ]},
  'switching/learning': {question:'小安第一次寄给小白，交换机怎么记住回来的路？', beats:[
    beat('记住来处','小安 A 的帧从 1 号口进入。交换机看源地址，把「A 在 1 号口」写进地址表。','看记录是在帧进入时写下的。','地址表先有 A。','switch','小安 A','交换机','A → B'),
    beat('分送副本','表里还没有 B。交换机向同一 VLAN 的其他可转发端口各送一份，B 收下，C 看到目的地址后丢弃。','看副本有没有走回 1 号口。','两个出口都有副本，目的地址仍是 B。','switch','交换机','小白 B','找 B','split'),
    beat('回信认路','B 主动回信给 A，帧从 2 号口进来。交换机记下 B，再按已有的 A 表项，从 1 号口送出。','先看新写下的 B，再看回信的唯一出口。','现在表里有 A 和 B，两边都能定向转发。','switch','小白 B','小安 A','B → A')
  ]},
  'wifi/connect': {question:'手机已经显示 Wi-Fi 信号，网页还要等什么？', beats:[
    beat('找到热点','打开手机的 Wi-Fi 列表，接入点会定期报出网络名。手机听到示例热点 Classroom-WiFi，名单上便多了它。','跟着从接入点飞向手机的广播。','能搜到热点了，手机还在选择网络。','phone','接入点','手机','网络名'),
    beat('建立安全链路','点选热点后，手机和接入点完成关联。在本例 WPA2 个人网络中，双方再用握手验证密钥并建立加密链路。','看锁扣合的时刻，随后再看手机地址栏。','无线链路已就绪，手机还需要取得 IP 配置。','router','手机','接入点','密钥','assemble'),
    beat('拿地址再上网','本例的无线路由器也提供 DHCP，给手机分配地址、网关和 DNS。接着解析网页域名，借网关访问远端网站，收到响应才显示网页。','看手机先收到配置，再收到网页。','接入热点、取得地址、访问网站，是三个可以分开检验的结果。','phone','手机','网站','网页')
  ]},
  'vlan/isolation': {question:'同一台交换机上的同学，为什么有人收不到广播？', beats:[
    beat('给端口分班','A、B 的接入口划入 VLAN 10，C 的接入口划入 VLAN 20。A 发一封广播，先看看谁和它同班。','追踪从 A 进入的广播。','广播只送到同一 VLAN 的 B。','switch','A','B','广播','split'),
    beat('过桥带班牌','把 B 搬到第二台交换机，两台交换机之间配置 Trunk。本例中 VLAN 10 的帧经过这段共用线路时带上标签 10。','只看中间这段线上的标签。','第二台交换机知道这帧属于 VLAN 10。','switch','S1','S2','VID 10'),
    beat('到站摘班牌','S2 找到属于 VLAN 10 的普通接入口，去掉标签再送给 B。同在 S2 的 C 属于 VLAN 20。','看 B 收到的帧和 C 的端口。','两组可以共用一条 Trunk，各自的广播仍有边界。','switch','S2','B','广播')
  ]},
  'stp/tree': {question:'三台交换机连成三角形，哪条路应该先等一等？', beats:[
    beat('看广播绕圈','三台交换机围成一圈。假设关闭生成树，广播的副本沿不同方向转发，又绕回刚经过的交换机。','追踪绕一圈回来的两份广播。','环路让同一广播反复出现。','switch','S2','S3','广播','split'),
    beat('让备用口等候','开启 STP，三台交换机算出一棵树。本例以 S1 为根，S3 在下面的备用端口暂停转发普通数据。','看底边还连着，上面的数据能否到 S3。','线路物理连通，数据转发路径已经无环。','switch','S2','S3','帧','block'),
    beat('断线改走备用路','S1 到 S3 断开。交换机检测故障，等生成树重新稳定，S3 的备用端口进入转发状态。','等端口放行，再看第一份新数据。','S2 可以借底边把新数据送到 S3。','switch','S2','S3','新帧')
  ]},
  'etherchannel/bundle': {question:'两根网线编成一组，一次下载就能快一倍吗？', beats:[
    beat('两线编队','两台交换机把匹配的两条成员链路加入同一通道。上层把它们作为一条逻辑连接使用。','看两根独立的线怎样被同一个通道圈住。','Po1 是逻辑接口，两条物理成员都在。','switch','S1','S2','Po1','assemble'),
    beat('同组走一根','这里按源 MAC 分配。A 的两帧走成员 1，B 的一帧走成员 2；看同一个发送者的后续帧跟谁走。','追踪 A1 和 A2 的落点。','多组流量可分担，一组流量通常只占一条成员。','switch','S1','S2','数据帧','compare'),
    beat('少一根继续送','成员 1 出故障，通道检测到它退出。本例允许单成员运行，随后 A 的新帧改从成员 2 发送。','先看故障，再看新到达的帧走哪条线。','剩余成员可继续工作，通道总容量下降。','switch','S1','S2','A3')
  ]}
};

const ink='#183c42', teal='#087c71', orange='#a35418';
function label(x:number,y:number,s:string,size=20,color=ink){
  return <text x={x} y={y} textAnchor="middle" fontSize={size} fill={color} fontWeight="650">{s}</text>;
}
function wire(x1:number,y1:number,x2:number,y2:number,color='#96b9b4',dash?:string){
  return <line {...{x1,y1,x2,y2}} stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray={dash}/>;
}
function actor(art:ArtId,x:number,y:number,name:string,w=92){
  return <g><ArtSprite art={art} x={x-w/2} y={y-w/2} w={w} h={w}/>{label(x,y+w/2+15,name,17)}</g>;
}
function tag(x:number,y:number,s:string,c=teal,w=80){
  return <g transform={`translate(${x} ${y})`}><rect x={-w/2} y="-16" width={w} height="32" rx="10" fill={c}/>{label(0,7,s,18,'white')}</g>;
}
const clamp=(p:number)=>Math.max(0,Math.min(1,p));
function travel(p:number,x1:number,y1:number,x2:number,y2:number,s:string,c=teal,w=66){
  const t=clamp(p);
  return tag(x1+(x2-x1)*t,y1+(y2-y1)*t,s,c,w);
}
function Frame({i,p}:{i:number;p:number}){
  const pieces=[{x:50,w:120,s:'目的 MAC'},{x:174,w:120,s:'源 MAC'},{x:298,w:83,s:'类型'},{x:385,w:197,s:'数据区'},{x:586,w:92,s:'FCS'}];
  return <>{pieces.map((a,n)=><g key={a.s} opacity={i===0&&n!==3?.2:1}><rect x={a.x} y="136" width={a.w} height="64" rx="6" fill={n===3?'#d6f0e6':'#eaf1ed'} stroke="#71958d"/>{label(a.x+a.w/2,178,a.s,n===3?20:17)}</g>)}
  {i===0&&travel(p,160,68,482,144,'IP 数据报',teal,115)}
  {i===1&&pieces.slice(0,3).map((a,n)=><g key={a.x} opacity={.25+.75*clamp(3*p-n)}>{tag(a.x+a.w/2,102,['下一站','本机','0800'][n],n===0?orange:teal,a.w-8)}</g>)}
  {i===2&&<>{tag(630,108,p<.35?'核验中':'通过',p<.35?orange:teal)}{travel((p-.35)/.65,482,144,370,57,'IP 数据报',teal,115)}{label(370,27,'交给 IPv4',17)}</>}
  </>;
}
function Crc({i,p}:{i:number;p:number}){
  const rounds=[['1101','0110','1100'],['1100','0111','1110'],['1110','0101','1010'],['1010','0001','001']];
  if(i===0)return <>{label(360,52,'约定的除数 1011')}{tag(280,139,'1 1 0 1',teal,147)}{travel(p,560,70,434,139,'0 0 0',orange,134)}{label(281,202,'原始数据')}{label(434,202,'计算占位')}</>;
  if(i===2)return <>{label(183,57,'原样到达')}{label(537,57,'末位翻转')}{tag(183,105,'1101001',teal,152)}{tag(537,105,p>.35?'1101000':'1101001',p>.35?orange:teal,152)}{label(360,157,'各自用 1011 做模 2 除法',18)}<g opacity={clamp((p-.4)*3)}>{tag(183,210,'余数 000',teal,131)}{tag(537,210,'余数 001',orange,131)}</g></>;
  const r=Math.min(3,Math.floor(p*4)), local=p===1?1:p*4-r, [top,out,next]=rounds[r];
  return <>{label(130,55,`第 ${r+1} / 4 轮`,18)}{label(130,115,'当前四位')}{label(130,151,'异或 1011')}{label(130,206,'结果',20,teal)}
    {[...top].map((digit,n)=><g key={n}>{label(235+n*45,115,digit,30)}{label(235+n*45,151,'1011'[n],30)}<g opacity={local>.24?1:.14}>{label(235+n*45,206,out[n],30,teal)}</g></g>)}
    {wire(210,166,398,166)}{label(555,82,r===3?'取右侧三位':'保留右三位，再落一位',17)}
    {label(468,37,'草稿',15)}{[...'1101000'].map((digit,n)=><g key={n}>{n===r+4&&<rect x={491+n*23} y="16" width="22" height="29" rx="4" fill="#f4d9ac"/>}{label(502+n*23,38,digit,19,n===r+4?orange:ink)}</g>)}
    {local>.45&&wire(225,203,245,194,orange)}
    <g opacity={clamp((local-.4)*4)}>{tag(526,143,r===3?next:out.slice(1),teal,94)}{r!==3&&travel((local-.48)*2.2,502+(4+r)*23,45,597,143,'0',orange,34)}{label(550,204,r===3?'最终余数':'下一轮的四位',18)}</g></>;
}
function Switching({i,p}:{i:number;p:number}){
  return <>{wire(130,133,338,133)}{wire(384,126,552,69)}{wire(384,139,552,199)}
    {actor('studentA',85,129,'小安 A · 1 号口')}{actor('switch',360,127,'交换机')}{actor('studentB',600,62,'小白 B · 2 号口',66)}{actor('laptop',600,191,'C · 另一出口',66)}
    {i===0&&travel(p,128,120,335,120,'A → B')}
    {i===1&&<>{travel(p,383,112,554,58,'给 B')}{travel(p,383,142,554,188,'给 B',orange)}</>}
    {i===2&&(p<.5?travel(p*2,554,58,383,112,'B → A'):travel((p-.5)*2,335,120,128,120,'B → A'))}
    {label(306,237,i===0&&p<.65?'地址表 · 空':i===2&&p>=.48?'地址表 · A 在 1 号口，B 在 2 号口':'地址表 · A 在 1 号口',19)}</>;
}
function Wifi({i,p}:{i:number;p:number}){
  return <>{actor('phone',93,124,'手机')}{actor('router',i===2?320:580,122,i===2?'无线路由器':'接入点')}
    {i===2?<>{wire(365,120,549,120)}{actor('server',622,124,'远端网站')}
      {p<.4?travel(p/.4,285,96,138,96,'IP 配置',orange,84):p<.7?travel((p-.4)/.3,138,89,568,89,'网页请求',teal,90):travel((p-.7)/.3,568,89,138,89,'网页响应',teal,90)}
      {label(354,227,p<.4?'等待租约':p<.7?'已有地址，访问网站':'手机收到了网页响应',19)}</>:
    <>{wire(148,130,526,130,'#8ab8ad','6 12')}
      {i===0?travel(p,520,112,150,112,'Classroom-WiFi',teal,160):p<.5?travel(2*p,155,112,521,112,'关联',teal):tag(348,110,p<.75?'握手中':'已加密',p<.75?orange:teal,105)}
      {i===1&&p>=.5&&<g transform="translate(347 71)"><path d={p<.75?'M-11 -2v-9a11 11 0 0 1 22 0':'M-11 -1v-8a11 11 0 0 1 22 0v8'} fill="none" stroke={p<.75?orange:teal} strokeWidth="5"/><rect x="-16" y="-2" width="32" height="22" rx="5" fill={p<.75?orange:teal}/><circle cy="7" r="3" fill="white"/></g>}
      {label(360,221,i===0?(p>.88?'手机列表 · Classroom-WiFi':'正在扫描附近热点'):(p>.75?'无线链路已就绪 · 尚未取地址':'建立无线链路'),18)}</>}</>;
}
function Vlan({i,p}:{i:number;p:number}){
  if(i===0)return <>{actor('laptop',77,122,'A · VLAN 10')}{actor('switch',347,121,'交换机')}{actor('laptop',605,62,'B · VLAN 10',66)}{actor('laptop',605,185,'C · VLAN 20',66)}{wire(121,126,300,126)}{wire(392,111,556,64)}{wire(392,139,556,188,'#dbbfa6','6 9')}{p<.45?travel(p/.45,125,114,305,114,'广播'):travel((p-.45)/.55,393,108,555,65,'广播')}</>;
  return <>{actor('switch',95,123,'S1')}{actor('switch',390,123,'S2')}{actor('laptop',620,123,'B · VLAN 10')}{wire(146,131,336,131)}{wire(438,131,568,131)}{label(238,184,'Trunk',17)}{label(502,184,'接入口',17)}
    {i===1?travel(p,143,111,338,111,'VID 10',orange,83):travel(p,434,111,568,111,'广播')}{label(367,233,i===1?'两台交换机之间带标签':'主机收到普通的无标签帧',18)}</>;
}
function Stp({i,p}:{i:number;p:number}){
  const left=[115,160],top=[360,50],right=[605,160];
  const broken=i===2, bottom=i===0||i===2&&p>.45;
  return <>{wire(140,154,333,58)}{wire(388,58,580,153,broken?'#b5674c':'#84a9a1',broken?'9 13':undefined)}
    {wire(155,164,565,164,bottom?'#679e92':'#b9b5a5',bottom?undefined:'6 9')}
    {actor('switch',left[0],left[1],'S2',74)}{actor('switch',top[0],top[1],i===0?'S1':'S1 · 根桥',70)}{actor('switch',right[0],right[1],'S3',74)}
    {i===0&&[1,-1].map(dir=>{const t=dir===1?p:1-p, pts=[left,top,right,left],j=Math.min(2,Math.floor(t*3));return <g key={dir}>{travel(t*3-j,pts[j][0],pts[j][1]-14,pts[j+1][0],pts[j+1][1]-14,'广播',dir===1?teal:orange,58)}</g>})}
    {i===1&&<>{tag(490,181,'等候',orange,58)}{p<.5?travel(2*p,145,146,332,50,'帧'):travel(2*p-1,383,50,568,147,'帧')}</>}
    {i===2&&<>{tag(500,98,'断线',orange,60)}{p<.45?tag(525,164,'等候',orange,60):travel((p-.45)/.55,150,151,568,151,'新帧')}</>}</>;
}
function Channel({i,p}:{i:number;p:number}){
  return <>{actor('switch',88,128,'S1')}{actor('switch',630,128,'S2')}
    <rect x="138" y="65" width="437" height="121" rx="36" fill="none" stroke="#8eb7ac" strokeWidth="3" strokeDasharray="6 6" opacity={i===0?p:1}/>
    {wire(129,103,585,103,i===2?'#bd7d61':'#8fb9ae',i===2?'9 13':undefined)}{wire(129,150,585,150)}
    {label(365,48,'Po1 · 一个逻辑通道',19)}{i===1&&<>{travel(p,144,95,537,95,'A1')}{p>.24&&travel((p-.24)/.9,143,95,536,95,'A2',orange)}{travel(p,144,144,537,144,'B1',teal)}</>}
    {i===2&&<>{tag(366,101,'成员 1 断开',orange,123)}{p>.35&&travel((p-.35)/.65,149,143,551,143,'A3')}</>}
    {label(360,228,['两条成员链路','本例按源 MAC 选择成员','剩余一条可用成员'][i],19)}</>;
}
export function LinkFocus({lessonKey,index,p}:FocusProps){
  const visuals:Record<string,typeof Frame>={'ethernet/frame':Frame,'ethernet/crc':Crc,'switching/learning':Switching,'wifi/connect':Wifi,'vlan/isolation':Vlan,'stp/tree':Stp,'etherchannel/bundle':Channel};
  const Visual=visuals[lessonKey];
  return <svg viewBox="0 0 720 255" role="img" aria-label={linkFirst[lessonKey].beats[index].focus}><Visual i={index} p={p}/></svg>;
}
