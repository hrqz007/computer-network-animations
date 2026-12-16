import type {ReactNode} from 'react';
import type {FocusProps} from './firstLessonTypes';
import {ArtSprite} from './StoryArt';
import type {ArtId} from './storyArtData';

const ink = '#173b43';
const teal = '#096b64';
const amber = '#98551a';
const coral = '#b84636';
const green = '#d8efe7';
const sand = '#fff0cd';
const clamp = (n: number) => Math.max(0, Math.min(1, n));
const segment = (p: number, start: number, end: number) => clamp((p - start) / (end - start));

function Label({x, y, children, size = 19, color = ink, anchor = 'middle', weight = 600}: {
  x: number; y: number; children: ReactNode; size?: number; color?: string;
  anchor?: 'start' | 'middle' | 'end'; weight?: number;
}) {
  return <text x={x} y={y} textAnchor={anchor} fill={color} fontSize={size} fontWeight={weight}>{children}</text>;
}

function Board({title, children}: {title: string; children: ReactNode}) {
  return <svg viewBox="0 0 760 272" width="100%" role="img" aria-label={title} style={{display:'block'}}>
    <title>{title}</title>
    <rect x={1} y={1} width={758} height={270} rx={20} fill="#f8f7ed" stroke="#d5dfd0"/>
    <Label x={24} y={36} size={22} anchor="start">{title}</Label>
    {children}
  </svg>;
}

function Bar({x, y, w, text, fill = green, color = teal, size = 18}: {
  x: number; y: number; w: number; text: string; fill?: string; color?: string; size?: number;
}) {
  return <g><rect x={x} y={y} width={w} height={34} rx={10} fill={fill}/>
    <Label x={x+w/2} y={y+23} size={size} color={color}>{text}</Label></g>;
}

type StageProps = Pick<FocusProps, 'index' | 'p'>;
type Station = [art: ArtId, name: string];
type Hop = [from: number, to: number, message: string];
type Route = {title: string; nodes: Station[]; hops: Hop[]; timeWait?: boolean};
const routes: Record<string, Route[]> = {
  'tcp/handshake': [
    {title:'第一次 · 报出小安的起点', nodes:[['studentA','小安'],['server','服务器']], hops:[[0,1,'SYN · 我的起点是 1000']]},
    {title:'第二次 · 一封信同时做两件事', nodes:[['studentA','小安'],['server','服务器']], hops:[[1,0,'ACK 1001 · 我的 SYN 起点是 8000']]},
    {title:'第三次 · 让服务器知道小安听见了', nodes:[['studentA','小安'],['server','服务器']], hops:[[0,1,'ACK 8001 · 你的起点我收到了']]},
  ],
  'tcp/teardown': [
    {title:'先结束小安的发送方向', nodes:[['studentA','小安'],['server','服务器']], hops:[[0,1,'第 1 次 · FIN，我说完了'],[1,0,'第 2 次 · ACK，听见了']]},
    {title:'反方向还有数据可以送', nodes:[['studentA','小安'],['server','服务器']], hops:[[1,0,'剩余的 4 字节数据'],[0,1,'ACK · 收到这 4 字节'],[1,0,'第 3 次 · FIN，我也说完了']]},
    {title:'如果最后的确认丢在半路', timeWait:true, nodes:[['studentA','小安'],['server','服务器']], hops:[[0,1,'第 4 次 · 最后一个 ACK，本次假设途中丢失'],[1,0,'服务器等不到确认，重发 FIN'],[0,1,'TIME_WAIT 中的小安再回一次 ACK']]},
  ],
  'dns/resolve': [
    {title:'递归 · 帮我查好，再把答案给我', nodes:[['studentA','小安'],['server','递归解析器']], hops:[[0,1,'帮我查 www.example.com 的地址']]},
    {title:'迭代 · 解析器每次亲自问下一站', nodes:[['laptop','解析器'],['server','根'],['server','.com'],['server','权威服务器']], hops:[[0,1,'先问根服务器'],[1,0,'下一站去问 .com'],[0,2,'再问 .com 服务器'],[2,0,'下一站去问 example.com 的权威服务器'],[0,3,'最后问权威服务器'],[3,0,'A 记录 · 192.0.2.80']]},
    {title:'缓存 · 同一个名字再问一次', nodes:[['laptop','访问者'],['notebook','解析器的缓存']], hops:[[1,0,'第一次回答 · 192.0.2.80，有效 30 秒'],[0,1,'10 秒后 · 再查同一个名字'],[1,0,'缓存还剩 20 秒 · 直接返回 192.0.2.80']]},
  ],
  'dhcp/lease': [
    {title:'先找人，再收地址提议', nodes:[['laptop','新电脑'],['server','DHCP 服务器']], hops:[[0,1,'Discover · 本地广播寻找服务器'],[1,0,'Offer · 可以选 192.168.10.100']]},
    {title:'选中提议，请服务器正式登记', nodes:[['laptop','新电脑'],['server','DHCP 服务器']], hops:[[0,1,'Request · 广播我选 .100'],[1,0,'ACK · 确认地址，租期 120 秒']]},
    {title:'租期过半，向原服务器续租', nodes:[['laptop','使用 .100 的电脑'],['server','原 DHCP 服务器']], hops:[[0,1,'第 60 秒 · 单播 Request 请求续租'],[1,0,'收到 ACK · 新租期重新计时']]},
  ],
  'dhcp/relay': [
    {title:'广播止于一班的网关接口', nodes:[['studentA','一班 VLAN 10'],['switch','三层交换机'],['server','服务器 VLAN 30']], hops:[[0,1,'Discover 广播 · 留在本地，抵达 SVI 10']]},
    {title:'中继把本班来处带给远端服务器', nodes:[['studentA','一班 VLAN 10'],['switch','SVI 10'],['server','192.168.30.2']], hops:[[1,2,'单播代送 · giaddr = 192.168.10.1'],[2,1,'服务器按来处选中一班地址池']]},
    {title:'按来处分池，按原路送回', nodes:[['studentA','一班'],['switch','三层交换机'],['server','DHCP 服务器'],['studentB','二班']], hops:[[2,1,'一班的 ACK · 192.168.10.100'],[1,0,'经 SVI 10 交给一班'],[2,1,'二班的 ACK · 192.168.20.100'],[1,3,'经 SVI 20 交给二班']]},
  ],
  'email/journey': [
    {title:'第一站 · 把信提交给发件服务器', nodes:[['studentA','小安'],['server','小安的发件服务器']], hops:[[0,1,'SMTP 提交 · 收件人 bo@studio.example']]},
    {title:'第二站 · 投递到服务端邮箱', nodes:[['server','发件服务器'],['server','收件服务器'],['notebook','小白的邮箱']], hops:[[0,1,'按 MX 找到对方 · SMTP 转交'],[1,2,'邮件入箱 · 手机可以暂时关机']]},
    {title:'同一封邮件，两种收取方式', nodes:[['phone','手机'],['server','服务端邮箱'],['laptop','电脑']], hops:[[0,1,'IMAP · 手机把邮件标为已读'],[1,2,'IMAP · 电脑同步后也显示已读'],[1,2,'若用 POP3 · 下载一份到电脑，本例保留服务器副本']]},
  ],
};

function RouteScene({route, p}: {route: Route; p: number}) {
  const n = route.nodes.length;
  const x = (i: number) => n === 2 ? 145 + i*470 : 86 + i * (588/(n-1));
  const trip = route.timeWait ? segment(p,0,.76) : p;
  const current = Math.min(Math.floor(trip*route.hops.length), route.hops.length-1);
  const [from,to,message] = route.hops[current];
  const packetP = segment(trip*route.hops.length-current,.12,.87);
  const lost = route.timeWait && current===0 && packetP>.54;
  const waiting = route.timeWait && p>.76;
  const leg = lost ? .54 : packetP;
  const targetX = x(to);
  const startX = x(from);
  const point = startX+(targetX-startX)*leg;
  const distance = Math.abs(targetX-startX);
  const height = Math.min(62,distance*.2);
  const pointY = 122-4*height*leg*(1-leg);
  return <Board title={route.title}>
    <path d={`M ${startX} 122 Q ${(startX+targetX)/2} ${122-height*2} ${targetX} 122`} fill="none" stroke="#81aba5" strokeWidth={3} strokeDasharray="6 6"/>
    {route.nodes.map(([art,name],i)=><g key={name}>
      <ellipse cx={x(i)} cy={170} rx={47} ry={8} fill="#e3e7d9"/>
      <ArtSprite art={art} x={x(i)-52} y={92} w={104} h={83}/>
      <Label x={x(i)} y={201} size={n>2?18:20}>{name}</Label>
    </g>)}
    {!waiting&&<g transform={`translate(${point} ${pointY-14})`}>
      {lost?<g><circle r={16} fill="#fae1d8"/><path d="M -8 -8 L 8 8 M 8 -8 L -8 8" stroke={coral} strokeWidth={4}/></g>:<g>
      <rect x={-20} y={-16} width={40} height={28} rx={5} stroke="#9d692c" fill="#ffe6a8" strokeWidth={2}/>
      <path d="M -19 -13 L 0 0 L 19 -13" fill="none" stroke="#9d692c" strokeWidth={2}/></g>}
    </g>}
    {waiting&&<g><circle cx={380} cy={131} r={24} fill={sand} stroke={amber} strokeWidth={2}/>
      <path d="M 380 131 v -17" stroke={amber} strokeWidth={3} transform={`rotate(${360*segment(p,.76,1)} 380 131)`}/>
      <Label x={380} y={186} color={amber} size={17}>等待 2MSL</Label></g>}
    <Bar x={42} y={222} w={676} text={waiting?(p>=1?'满 2MSL，小安关闭连接':'收到重复 FIN 后重新计时，保留应答机会'):message} size={18}/>
    {route.hops.length>1&&<Label x={727} y={36} size={16} color={teal} anchor="end">{current+1} / {route.hops.length}</Label>}
  </Board>;
}

function PortScene({index,p}: StageProps) {
  const lane = p<.5 ? 0 : 1;
  const pos = segment(p*2-lane,.1,.9);
  const direction = index===2 ? 1-pos : pos;
  const activeX = 200 + direction*340;
  return <Board title={['两个网页窗口，各自保留连接','相同的服务端口，不同的本地端口','回信根据连接交还给窗口'][index]}>
    <ArtSprite art="laptop" x={35} y={87} w={118} h={104}/>
    <ArtSprite art="server" x={615} y={78} w={112} h={112}/>
    <Label x={92} y={211}>小安的电脑</Label><Label x={675} y={211}>网站</Label>
    {[0,1].map(i=>{
      const y=100+i*67;
      return <g key={i}>
        <line x1={195} y1={y} x2={545} y2={y} stroke={i===0?'#629f96':'#c39a54'} strokeWidth={3} strokeDasharray="5 5"/>
        <Bar x={152} y={y-17} w={100} text={index>0||p>i*.5+.1?String(51001+i):'取号码'} fill={i===0?green:sand}/>
        <Bar x={511} y={y-17} w={79} text="80" fill={green}/>
        {index>0&&lane===i&&<circle cx={activeX} cy={y-21} r={9} fill={i===0?teal:amber}/>}
      </g>;
    })}
    <Bar x={141} y={225} w={478} text={index===0?'网站的同一张 IP 名片可以对应许多连接':index===1?`窗口 ${lane+1} · 源 ${51001+lane} → 目的 80`:`回到窗口 ${lane+1} · 源 80 → 目的 ${51001+lane}`}/>
  </Board>;
}

function Cells({x,y,letters,w=48,filled,pending=[]}: {x:number;y:number;letters:string;w?:number;filled:number[];pending?:number[]}) {
  return <g>{Array.from(letters).map((char,i)=>{
    const has=filled.includes(i), waiting=pending.includes(i);
    return <g key={i}><rect x={x+i*w} y={y} width={w-4} height={42} rx={7} fill={waiting?sand:has?green:'#fffdf5'} stroke={waiting?'#c79448':has?'#75a99c':'#bdc9bd'} strokeDasharray={has||waiting?undefined:'4 3'}/>
      <Label x={x+i*w+(w-4)/2} y={y+29} color={waiting?amber:has?teal:'#a9b4a9'} size={22}>{has||waiting?char:'·'}</Label></g>;
  })}</g>;
}

function CompareScene({index,p}: StageProps) {
  const front = p>.37||index>0;
  const tail = index===2||index===1&&p>.52;
  const fixed = index===2&&p>.65;
  const lost = index===1&&p>.22&&p<.44;
  const token = index===0?'AB':index===1?(p<.44?'CD':'EF'):'CD';
  const fly = index===0?segment(p,0,.35):index===1?(p<.44?Math.min(.52,segment(p,0,.4)):segment(p,.44,.62)):segment(p,.27,.65);
  const seen = front?[0,1]:[];
  return <Board title={['两次实验都先送到 AB','CD 丢失，EF 越过缺口先到','TCP 把重发的 CD 填入原位'][index]}>
    {[0,1].map(i=>{
      const tcp = i===0;
      const cells = [...seen,...(tail&&(!tcp||fixed)?[4,5]:[]),...(tcp&&fixed?[2,3]:[])];
      const note = tcp?(fixed?'可按序读到 ABCDEF':tail?'EF 暂存，应用等 CD':'可先读 AB'):(tail?'已交付 AB、EF 两份数据报':'交付第一份数据报 AB');
      return <g key={i}><Label x={50} y={99+75*i} anchor="start">{tcp?'TCP':'UDP'}</Label>
        <Cells x={128} y={70+75*i} letters="ABCDEF" filled={cells} pending={tcp&&tail&&!fixed?[4,5]:[]}/>
        <Label x={437} y={98+75*i} anchor="start" size={18}>{!front?'等待 AB 到达':note}</Label>
      </g>;
    })}
    <line x1={150} y1={205} x2={596} y2={205} stroke="#c7c9b9" strokeDasharray="4 5"/>
    <g transform={`translate(${150+446*fly} 204)`}><rect x={-25} y={-12} width={50} height={24} rx={7} fill={lost?'#f9dfd3':sand}/>
      <Label x={0} y={6} size={16} color={lost?coral:amber}>{lost?'CD ×':token}</Label></g>
    <Bar x={82} y={226} w={596} text={index===0?'每个字母代表一字节，本例一次寄两个':index===1?(lost?'CD 在两次实验中都丢了':'虚线空格表示缺口，黄色格表示 TCP 暂存'):fixed?'原有 EF 接上了，UDP 应用没有安排重传':'TCP 等待超时，随后重传 CD'}/>
  </Board>;
}

function ReliableScene({index,p}: StageProps) {
  const arrived = index===0?Math.floor(segment(p,.14,.62)*4):4+(index===2&&p>.65?3:0);
  const missing = index===1&&p>.52;
  const phase = index===0?(p>.75?'回信 ACK 1005':'发送 ABCD · 首字节 1001'):index===1?(missing?'EFG 未到 · 发送方保留副本':'发送 EFG · 首字节 1005'):(p<.28?'等待超时':p<.65?'用原序号重传 EFG':'回信 ACK 1008');
  const progress=index===0?segment(p,.05,.62):index===1?Math.min(.5,segment(p,.06,.9)):segment(p,.28,.65);
  return <Board title={['确认号告诉小安，收件人下一位要什么','收件架上一直少了 EFG','重传的字节接回原来的位置'][index]}>
    <ArtSprite art="studentA" x={16} y={76} w={133} h={116}/>
    <Label x={83} y={213} size={18}>小安的副本</Label>
    <Label x={419} y={76} size={17}>收件架 · 字节序号</Label>
    <Cells x={201} y={114} w={65} letters="ABCDEFG" filled={Array.from({length:arrived},(_,i)=>i)}/>
    {Array.from({length:7},(_,i)=><Label key={i} x={231+65*i} y={103} size={15}>{1001+i}</Label>)}
    <line x1={149} y1={188} x2={611} y2={188} stroke="#bccabb" strokeDasharray="5 4"/>
    <g transform={`translate(${149+(index===0?220:462)*progress} 188)`}>
      <rect x={-34} y={-14} width={68} height={27} rx={7} fill={missing?'#f9dfd3':sand}/>
      <Label x={0} y={6} color={missing?coral:amber} size={16}>{index===0?'ABCD':missing?'EFG ×':'EFG'}</Label></g>
    <Bar x={167} y={220} w={510} text={phase} fill={missing?sand:green}/>
  </Board>;
}

function FlowScene({index,p}: StageProps) {
  const held = index===0?2*Math.floor(segment(p,.1,.82)*3):index===1?6:6-Math.floor(segment(p,.1,.54)*6);
  const allowedOld=index===0||index===1&&p<.53;
  const allowedNew=index===2&&p>.77;
  return <Board title={['接收方有六个空位，每格放一字节','架子已满，通知发送方暂缓新数据','应用腾出位置，通知抵达才开放新额度'][index]}>
    <Label x={28} y={99} anchor="start" size={17}>发送端窗口</Label>
    {Array.from('ABCDEFGHIJKL').map((char,i)=>{
      const active=allowedOld&&i<6||allowedNew&&i>=6;
      const sent=i<6&&(index>0||i<held);
      const x=165+i*46;
      return <g key={i}><rect x={x} y={68} width={42} height={38} rx={6} fill={active?green:sent?'#e7e8de':'#fffdf5'} stroke={active?teal:'#c2ccbd'}/>
        <Label x={x+21} y={94} size={19} color={active?teal:'#647670'}>{char}</Label></g>;
    })}
    {(allowedOld||allowedNew)&&<path d={`M ${allowedOld?165:441} 111 v 6 h 272 v -6`} fill="none" stroke={teal} strokeWidth={3}/>}
    <Label x={28} y={172} anchor="start" size={17}>接收端收件架</Label>
    <Cells x={165} y={145} w={52} letters="ABCDEF" filled={Array.from({length:held},(_,i)=>index===2?6-held+i:i)}/>
    <Label x={593} y={173} color={held===6?coral:teal}>空 {6-held} 格</Label>
    <Bar x={74} y={222} w={612} text={index===0?'初始通知 · ACK 1001，窗口 6':index===1?(p>.53?'小安收到通知 · ACK 1007，窗口 0，G 暂停':'准备回信 · ACK 1007，窗口 0'):p<.54?'应用正取走已收到的字节':allowedNew?'小安收到通知 · ACK 1007，窗口 6，G 到 L 获准发送':'收件架已空，窗口更新正在返回'}/>
  </Board>;
}

function RenoScene({index,p}: StageProps) {
  const values=index===0?[1,2,4]:index===1?[4,5,6,7,8]:[8,8,8,7,4];
  const step=Math.min(values.length-1,Math.floor(p*values.length));
  const labels=index===2?['丢失一段','重复 ACK ①','重复 ACK ②','重复 ACK ③','新累计确认']:values.map((_,i)=>`第 ${i+1} 轮`);
  const margin=158, dx=105;
  return <Board title={['慢开始 · 顺利确认后增大发送量','拥塞避免 · 一轮约多试一个满长段','经典 Reno · 发现缺口后先补发'][index]}>
    <ArtSprite art={index===2?'networkRouter':'parcel'} x={16} y={93} w={112} h={90}/>
    <line x1={143} y1={172} x2={707} y2={172} stroke="#9eb1a4" strokeWidth={2}/>
    {values.map((v,i)=>{
      const x=margin+i*dx, h=v*11;
      return <g key={i} opacity={i<=step?1:.2}>
        <rect x={x+10} y={172-h} width={55} height={h} rx={6} fill={index===2&&i===3?'#c18341':teal}/>
        <Label x={x+37} y={163-h} size={19}>{v}</Label><Label x={x+37} y={198} size={15}>{labels[i]}</Label>
      </g>;
    })}
    <Bar x={43} y={222} w={674} text={index===0?'柱高是拥塞窗口，本例用满长段作单位':index===1?'门限 4 · 看柱高的增量变为每轮约 1 段':step<3?'相同的确认号一次次回来，提示中间有缺口':step===3?'第 3 个重复 ACK · 快重传，门限 4，快恢复时窗口暂为 7':'整批数据已确认 · 退出快恢复，窗口取门限 4'}/>
  </Board>;
}

function HttpScene({index,p}: StageProps) {
  const gotHtml=index>1||index===1&&p>.45;
  const gotImage=index===2&&p>.8;
  const labels=index===0?['问 DNS，得到网站 IP','浏览器与网站建立 TCP 连接','GET /index.html?from=class']:index===1?['网站回 200 + HTML','读到标题与图片地址 /ship.png']:['GET /ship.png','网站回 200 + 图片字节','浏览器解码并显示'];
  const step=Math.min(labels.length-1,Math.floor(p*labels.length));
  const q=segment(p*labels.length-step,.1,.85);
  const returning=index===1||index===2&&step===1;
  const x=returning?560-q*182:378+q*182;
  return <Board title={['浏览器先去找网页文档','主文档带来标题和图片地址','图片有自己的一问一答'][index]}>
    <rect x={45} y={58} width={296} height={153} rx={12} fill="#fffdf7" stroke="#95aba0" strokeWidth={2}/>
    <path d="M 46 83 H 340" stroke="#a8b9b0"/><circle cx={59} cy={72} r={3} fill="#bd7962"/><circle cx={70} cy={72} r={3} fill="#d0a65e"/>
    <Label x={202} y={77} size={14}>www.example.com</Label>
    <Label x={192} y={115} size={18}>{gotHtml?'海底光缆课堂':'等待网页文档'}</Label>
    {gotHtml&&<g><rect x={115} y={126} width={156} height={69} rx={5} fill={gotImage?'#e3f2ef':'#f3f1e6'} stroke="#aabbb0" strokeDasharray={gotImage?undefined:'5 4'}/>
      {gotImage?<ArtSprite art="ship" x={136} y={125} w={114} h={70}/>:<Label x={193} y={167} size={15}>图片待加载</Label>}</g>}
    <ArtSprite art="server" x={580} y={76} w={119} h={112}/><Label x={638} y={207} size={18}>Web 服务器</Label>
    {(index!==0||step>0)&&!(index===2&&step===2)&&<g>
      <line x1={360} x2={574} y1={139} y2={139} stroke="#96afa3" strokeWidth={2} strokeDasharray="5 4"/>
      <circle cx={x} cy={139} r={9} fill={returning?amber:teal}/></g>}
    <Bar x={63} y={224} w={634} text={labels[step]}/>
  </Board>;
}

type FtpMove={lane:'control'|'data';right:boolean;note:string};
const ftpMoves:FtpMove[][]=[
  [{lane:'control',right:true,note:'客户端向服务器 21 端口建立 TCP 连接'},{lane:'control',right:true,note:'登录命令走控制连接'},{lane:'control',right:false,note:'服务器回信，控制线保持接通'}],
  [{lane:'control',right:false,note:'服务器答复 PASV · 数据端口是 51000'},{lane:'data',right:true,note:'被动模式 · 客户端先发 SYN'},{lane:'control',right:true,note:'下载指令 RETR lesson.pdf 走控制线'},{lane:'data',right:false,note:'lesson.pdf 沿数据线流向客户端'}],
  [{lane:'control',right:true,note:'客户端发 PORT 告知数据端口，再发 STOR 请求上传'},{lane:'data',right:false,note:'主动模式 · 服务器先发 SYN'},{lane:'data',right:true,note:'homework.txt 沿数据线流向服务器'}],
];
function FtpScene({index,p}:StageProps) {
  const moves=ftpMoves[index];
  const step=Math.min(moves.length-1,Math.floor(p*moves.length));
  const move=moves[step],q=segment(p*moves.length-step,.08,.92);
  const y=move.lane==='control'?101:168;
  const x=move.right?185+q*390:575-q*390;
  return <Board title={['只做登录，先认上面的命令线','被动下载 · 客户端建线，服务器送文件','主动上传 · 服务器建线，客户端送文件'][index]}>
    <ArtSprite art="laptop" x={30} y={81} w={122} h={104}/><ArtSprite art="server" x={606} y={70} w={122} h={117}/>
    <Label x={92} y={207} size={18}>客户端</Label><Label x={664} y={207} size={18}>服务器</Label>
    <line x1={166} y1={101} x2={595} y2={101} stroke={teal} strokeWidth={4}/>
    <Label x={380} y={85} size={17} color={teal}>控制线 · 服务器 21</Label>
    <line x1={166} y1={168} x2={595} y2={168} stroke={index===0?'#c9cec5':'#c89151'} strokeWidth={4} strokeDasharray={index===0?'5 5':undefined}/>
    <Label x={380} y={152} size={17} color={index===0?'#657873':amber}>{index===0?'数据线还没建立':'数据线 · 单独建立的 TCP 连接'}</Label>
    <g transform={`translate(${x} ${y})`}>
      <rect x={-14} y={-11} width={28} height={22} rx={4} fill={move.lane==='control'?green:sand} stroke={move.lane==='control'?teal:amber} strokeWidth={2}/>
      <path d={move.right?'M -6 0 H 5 m -4 -4 l 4 4 l -4 4':'M 6 0 H -5 m 4 -4 l -4 4 l 4 4'} stroke={ink} strokeWidth={2} fill="none"/>
    </g>
    <Bar x={34} y={223} w={692} text={move.note}/>
  </Board>;
}

function LayerParcel({opacity,mac='R1',ttl=64}: {opacity:number[];mac?:string;ttl?:number}) {
  return <g>
    <g opacity={opacity[2]}>
      <rect x={242} y={58} width={480} height={153} rx={12} fill="#f5e1bd" stroke="#bb925c" strokeWidth={2}/>
      <Label x={257} y={84} anchor="start" size={17} color={amber}>以太网帧 · 本跳收件人 {mac}</Label>
    </g>
    <g opacity={opacity[1]}>
      <rect x={264} y={92} width={434} height={102} rx={10} fill="#dceee6" stroke="#83ab9f" strokeWidth={2}/>
      <Label x={277} y={117} anchor="start" size={16} color={teal}>IP · 去 192.168.20.80　 TTL {ttl}</Label>
    </g>
    <g opacity={opacity[0]}>
      <rect x={287} y={126} width={388} height={54} rx={8} fill="#deebf0" stroke="#89a7af"/>
      <Label x={298} y={159} anchor="start" size={16}>TCP · 5000</Label>
    </g>
    <rect x={427} y={136} width={232} height={34} rx={7} fill="#fffdf6" stroke="#c8d1c1"/>
    <Label x={543} y={159} size={20}>HELLO CAMPUS</Label>
  </g>;
}

function PackScene({index,p,receive}: StageProps & {receive:boolean}) {
  if(receive&&index===2) {
    const count=Math.floor(segment(p,0,.38)*5)+Math.floor(segment(p,.58,.94)*7);
    return <Board title="应用分两次读取同一条字节流">
      <ArtSprite art="studentB" x={27} y={81} w={126} h={111}/>
      <Label x={93} y={213} size={17}>接收应用</Label>
      <g transform="translate(165 0)">
        {Array.from('HELLO CAMPUS').map((letter,i)=><g key={i}>
          <rect x={i*46} y={107} width={42} height={43} rx={5} fill={i<count?(i<5?green:sand):'#fffdf6'} stroke="#a1b2a8"/>
          <Label x={i*46+21} y={136} size={20} color={i<count?ink:'#a3afa6'}>{i<count?(letter===' '?'␣':letter):'·'}</Label>
        </g>)}
      </g>
      <Label x={277} y={183} color={teal} size={18}>第一次读取 · 5 字节</Label>
      <Label x={551} y={183} color={amber} size={18}>第二次读取 · 7 字节</Label>
      <Bar x={118} y={223} w={524} text={count<6?'先读到 HELLO':'␣ 表示空格，它也占一字节'}/>
    </Board>;
  }
  const progress=segment(p,.15,.83);
  const alpha=receive?(index===0?[1,1,1-progress]:[1-segment(p,.55,.94),1-segment(p,.12,.48),0]):[index>0?1:progress,index>1?1:index===1?progress:0,index===2?progress:0];
  const titles=receive?['网卡核对目的 MAC 和帧校验','本机 IP 收下，按 TCP 连接交给应用']:['应用数据外加上 TCP 首部','再加最终主机的 IP 地址','最后加本跳 MAC，整帧上链路'];
  const notes=receive?['帧的本跳任务结束，取出 IP 数据报','协议号 6 交给 TCP，端口 5000 对应应用连接']:['5000 指向接收端的应用服务','192.168.20.80 指向最终主机','第一程只需递给默认网关 R1'];
  return <Board title={titles[index]}>
    <ArtSprite art={receive?'server':'studentA'} x={37} y={68} w={153} h={127}/>
    <Label x={115} y={210} size={17}>{receive?'目的服务器':'小安的电脑'}</Label>
    <LayerParcel opacity={alpha} ttl={receive?62:64} mac={receive?'服务器':'R1'}/>
    <Bar x={103} y={224} w={554} text={notes[index]}/>
  </Board>;
}

function ForwardScene({index,p}:StageProps) {
  const mac=index===0?'R1':index===1?(p<.49?'R1':'R2'):(p<.49?'R2':'服务器');
  const title=['S1 只按目的 MAC 转发','R1 取出 IP 包，再装入下一跳的帧','R2 换最后一程的帧'][index];
  const wrap=index===0?1:p<.5?1-segment(p,.18,.43):segment(p,.5,.82);
  const ttl=index===0?64:index===1?(p<.49?64:63):(p<.49?63:62);
  const q=segment(p,0,.9);
  return <Board title={title}>
    <ArtSprite art={index===0?'switch':'networkRouter'} x={37} y={68} w={152} h={119}/>
    <Label x={113} y={210} size={18}>{['交换机 S1','路由器 R1','路由器 R2'][index]}</Label>
    <g transform={`translate(${index===0?7*Math.sin(Math.PI*q):0} 0)`}><LayerParcel opacity={[1,1,wrap]} mac={mac} ttl={ttl}/></g>
    <Bar x={94} y={224} w={572} text={index===0?(p<.42?'收到目的 MAC 为 R1 的帧':'S1 查表转发，原帧去往 R1'):p<.49?'取下入站帧，按最终 IP 查路由':`封装新帧，本跳交给 ${mac}`}/>
  </Board>;
}

export function UpperFocus({lessonKey,index,p}:FocusProps) {
  const step={index,p:clamp(p)};
  if(index<0||index>2) return null;
  if(routes[lessonKey]) return <RouteScene route={routes[lessonKey][index]} p={step.p}/>;
  switch(lessonKey) {
    case 'endpoints/ports': return <PortScene {...step}/>;
    case 'comparison/udp-tcp': return <CompareScene {...step}/>;
    case 'tcp/reliable': return <ReliableScene {...step}/>;
    case 'tcp/flow': return <FlowScene {...step}/>;
    case 'tcp/congestion': return <RenoScene {...step}/>;
    case 'http/page': return <HttpScene {...step}/>;
    case 'ftp/transfer': return <FtpScene {...step}/>;
    case 'journey/send': return <PackScene {...step} receive={false}/>;
    case 'journey/forward': return <ForwardScene {...step}/>;
    case 'journey/receive': return <PackScene {...step} receive/>;
    default: return null;
  }
}
