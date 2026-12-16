import type {ReactNode} from 'react';
import {ArtSprite} from './StoryArt';
import type {FocusProps} from './firstLessonTypes';
import type {ArtId} from './storyArtData';

const ink = '#183f48';
const muted = '#496572';
const green = '#087565';
const light = '#dcf3e9';
const red = '#a93f31';
const amber = '#ae5b11';
const paper = '#fffdf6';

function Frame({title, height, children, art}: {title: string; height: number; children: ReactNode; art?:ArtId}) {
  const h = art ? Math.max(height + 14, 146) : height;
  const w = art ? 722 : 600;
  return <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label={title}
    style={{display:'block', maxWidth:760, margin:'0 auto', fontFamily:'inherit'}}>
    <title>{title}</title>
    {art && <g>
      <ellipse cx={65} cy={h/2+39} rx={42} ry={6} fill="#d9e2d3"/>
      <ArtSprite art={art} x={9} y={h/2-52} w={110} h={102}/>
    </g>}
    <g transform={`translate(${art ? 117 : 0},${(h-height)/2})`}>{children}</g>
  </svg>;
}

function Line({x, y, children, color = ink, size = 18, anchor = 'middle'}: {
  x:number; y:number; children:ReactNode; color?:string; size?:number; anchor?:'start'|'middle'|'end';
}) {
  return <text x={x} y={y} fill={color} textAnchor={anchor} fontSize={size} fontWeight={650}>{children}</text>;
}

const weights = [128, 64, 32, 16, 8, 4, 2, 1];
function BitLesson({lessonKey, index, p}: FocusProps) {
  const reveal = Math.min(8, Math.floor(p * 9));
  const isAddress = lessonKey === 'ipv4/address';
  const isMask = lessonKey === 'ipv4/mask';
  const label = isAddress ? 'IP 第四段' : isMask ? '掩码第四段' : 'IP 第四段';
  const first = isAddress ? (index === 0 ? '00001010' : index === 1 ? '00001000' : '00001010')
    : isMask ? (index === 0 ? '00000000' : '10000000') : '01101100';
  const row = (labelText:string, line:string, y:number, role:'source'|'mask'|'result') => <g>
    <Line x={91} y={y + 23} anchor="end" size={15}>{labelText}</Line>
    {weights.map((weight, i) => {
      let val = line[i];
      let hidden = index===0 && i>=reveal;
      if (isAddress && index > 0 && (index === 1 ? weight === 8 : weight === 2) && p < .45) val = '0';
      if (isMask && index === 1 && p < .45) val = '0';
      if (role === 'result') hidden = index === 0 || (index === 1 ? i >= Math.min(3,reveal) : i >= Math.max(3,reveal));
      const active = !hidden && val === '1';
      return <g key={weight}>
        <rect x={106+i*60} y={y} width={50} height={34} rx={5} fill={active ? light : paper} stroke={active ? green : '#b7c8bf'} strokeWidth={active ? 2 : 1}/>
        <Line x={131+i*60} y={y+24} color={active ? green : muted}>{hidden ? '·' : val}</Line>
      </g>;
    })}
  </g>;
  const simple = isAddress || isMask;
  const conclusion = isMask ? ['前三段全为 1 ｜ 最后一段全为 0','分界移入第四段一位','10000000 ＝ 128'][index]
    : (index === 0 ? '10 的位置在地址的第四段' : index === 1 ? '8 ＋ 0 ＝ 8' : '8 ＋ 2 ＝ 10');
  return <Frame title={isMask ? '掩码分界变化' : isAddress ? '八位权值灯' : '108 与 224 的逐列 AND'} height={simple ? 108 : 177} art="laptop">
    <Line x={91} y={23} size={15} anchor="end">位权</Line>
    {weights.map((weight,i)=><Line key={weight} x={131+i*60} y={23} size={16} color={muted}>{weight}</Line>)}
    {row(label,first,33,'source')}
    {simple ? <Line x={340} y={93} size={18} color={muted}>{p >= .45 || index === 0 ? conclusion : '先看哪一格发生变化'}</Line> : <>
      {row('掩码末段','11100000',77,'mask')}
      {row('逐列 AND','01100000',124,'result')}
    </>}
  </Frame>;
}

type NodeXY = readonly [number,number];
const chain:Record<string,NodeXY> = {R1:[100,74],R2:[300,74],R3:[500,74]};
const campus:Record<string,NodeXY> = {R1:[58,101],R2:[295,47],R3:[175,165],R4:[410,165],R5:[539,101]};
const ospf:Record<string,NodeXY> = {R1:[47,115],R2:[184,40],R3:[162,194],R4:[424,194],R5:[550,104],R6:[258,80],R7:[325,104],R8:[408,121]};
const campusEdges = ['12','25','13','34','45'];
const ospfEdges = [...campusEdges,'26','67','78','84'];

function RouteGraph({lessonKey,index,p}:FocusProps) {
  const isOspf = lessonKey === 'routing/ospf';
  const isCampus = lessonKey === 'routing/rip-campus';
  const nodes = isOspf ? ospf : isCampus ? campus : chain;
  const edges = isOspf ? ospfEdges : isCampus ? campusEdges : ['12','23'];
  let path: string[];
  let broken = '';
  let description: string;
  let message = false;
  if (isOspf) {
    path = [['R3','R1'],['R1','R3','R4','R5'],['R1','R2','R5']][index];
    broken = index === 2 ? '34' : '';
    message = index === 0;
    description = ['R3 把连接信息转告邻居，这里跟一路到 R1','到服务器网段 ｜ 下路 7，上路 21，中路 29','R3—R4 断开 ｜ 更新后新包经 R2'][index];
  } else if (isCampus) {
    path = [['R1','R2','R5'],['R1','R2'],['R1','R3','R4','R5']][index];
    broken = index >= 1 ? '25' : '';
    description = ['服务器网段在 R5 后 ｜ 上路 2 跳，下路 3 跳','R1 暂按旧表送向 R2，R2—R5 已中断','更新传开后，新包改走 R3、R4'][index];
  } else {
    path = [['R3','R2'],['R2','R1'],['R1','R2','R3']][index];
    description = ['R3 告诉 R2 ｜ R2 到小白网段为 1 跳','R2 告诉 R1 ｜ R1 到小白网段为 2 跳','R1 → R2 → R3 ｜ 这次移动的是用户数据'][index];
    message = index < 2;
  }
  const active = new Set(path.slice(1).map((to,i)=>[path[i],to].sort().join('')));
  const pos = p * (path.length - 1);
  const seg = Math.min(path.length-2,Math.max(0,Math.floor(pos)));
  const a = nodes[path[seg]], b = nodes[path[seg+1]];
  const px = a[0]+(b[0]-a[0])*(pos-seg), py = a[1]+(b[1]-a[1])*(pos-seg);
  const height = isOspf ? 260 : isCampus ? 232 : 154;
  const routeColor = message ? amber : green;
  return <Frame title={description} height={height}>
    {edges.map(edge=>{
      const from='R'+edge[0],to='R'+edge[1], [x1,y1]=nodes[from],[x2,y2]=nodes[to];
      const cut = edge===broken;
      const lit = active.has([from,to].sort().join(''));
      return <g key={edge}>
        <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={cut ? red : lit ? routeColor : '#aebfb9'} strokeWidth={lit ? 5 : 3} strokeDasharray={cut ? '7 6' : undefined}/>
        {cut && <g transform={`translate(${(x1+x2)/2},${(y1+y2)/2})`}>
          <circle r={11} fill={paper}/><path d="M-6 -6L6 6 M6 -6L-6 6" stroke={red} strokeWidth={3}/>
        </g>}
      </g>;
    })}
    {Object.entries(nodes).map(([id,[x,y]])=><g key={id}>
      <ArtSprite art="networkRouter" x={x-25} y={y-22} w={50} h={42}/>
      <text x={x} y={y+25} fill={ink} textAnchor="middle" fontSize={17} fontWeight={750}
        paintOrder="stroke" stroke={paper} strokeWidth={4}>{id}</text>
    </g>)}
    <g transform={`translate(${px},${py-15})`}>
      <rect x={-11} y={-7} width={22} height={15} rx={3} fill={routeColor} stroke="white" strokeWidth={2}/>
      <path d="M-8 -4L0 1L8 -4" fill="none" stroke="white" strokeWidth={1.75}/>
    </g>
    <Line x={300} y={height-9} size={16}>{description}</Line>
  </Frame>;
}

function AclRules({index,p}:FocusProps) {
  const rules = ['仅小安访问网站（TCP 80）','学生网访问网站（TCP 80）','学生网查询域名（UDP 53）'];
  const selected = Math.min(index,Math.floor(p*(index+1)));
  const done = p >= .83;
  return <Frame title="从上往下遇到第一条匹配就停" height={141} art={index===0 ? 'studentA' : 'studentB'}>
    {rules.map((rule,i)=>{
      const y=8+i*43, active=i===selected, passed=i<selected;
      const color=i===1 ? red : green;
      return <g key={rule}>
        <rect x={40} y={y} width={520} height={36} rx={6} fill={active ? (i===1 ? '#fbe7e0' : light) : paper} stroke={active ? color : '#cbd6ce'} strokeWidth={active ? 2 : 1}/>
        <Line x={63} y={y+24} anchor="start" size={16} color={muted}>{(i+1)*10}</Line>
        <Line x={113} y={y+24} anchor="start" size={17}>{rule}</Line>
        <Line x={540} y={y+24} anchor="end" size={16} color={active ? color : muted}>
          {passed ? '未匹配 ↓' : active ? (done ? (i===1 ? '✕ 拒绝，停' : '✓ 允许，停') : '正在核对') : '待查'}
        </Line>
      </g>;
    })}
  </Frame>;
}

function VpnEnvelope({index,p}:FocusProps) {
  const wrapped = index===1 ? p >= .33 : index===2 && p < .5;
  const outer = wrapped ? '外层 IP　198.51.100.1 → 203.0.113.2' : index===0 ? '甲校电脑写下原始 IP 包' : index===1 ? '甲校网关正在封装' : '乙校网关已解封';
  return <Frame title="区分隧道外层目的和内层目的" height={138} art={index===0 ? 'studentA' : index===1 ? 'envelope' : 'studentB'}>
    <rect x={34} y={6} width={532} height={121} rx={13} fill={wrapped ? '#dceaf5' : paper} stroke={wrapped ? '#3b617f' : '#c3d4c7'} strokeWidth={2}/>
    <Line x={300} y={35} size={18}>{outer}</Line>
    <rect x={62} y={50} width={476} height={54} rx={7} fill={wrapped ? '#214854' : light}/>
    <Line x={300} y={83} color={wrapped ? '#fffdf6' : green} size={19}>{wrapped ? 'ESP 保护的原 IP 包 · 公网途中' : index===0 && p<.5 ? '内层源　192.168.10.10　　目的待填' : '内层 IP　192.168.10.10 → 192.168.20.20'}</Line>
  </Frame>;
}

function NatMap({lessonKey,index,p}:FocusProps) {
  const isPat = lessonKey === 'nat/pat';
  const dynamic = lessonKey === 'nat/dynamic';
  const complete = p >= .48;
  const rows = dynamic
    ? [[index===2 && complete ? 'C　192.168.10.30' : 'A　192.168.10.10','192.0.2.100'],['B　192.168.10.20','192.0.2.101']]
    : isPat ? [['A　192.168.10.10:51000','198.51.100.2:51000'],['B　192.168.10.20:51000','198.51.100.2:51001']]
    : [['服务器　192.168.10.100','192.0.2.100']];
  const hideRow = (i:number) => (isPat && ((index===0 && i===1) || (index===i && !complete))) ||
    (dynamic && index===0 && p < .28+i*.42) || (!dynamic && !isPat && index===0 && !complete);
  const backward = (isPat && index === 2) || (!dynamic && !isPat && index===1);
  const description = dynamic ? ['两台电脑各借一个完整的外部地址','C 请求时，两张号码牌都在使用','A 的映射释放后，C 的新请求获得 .100'][index]
    : isPat ? ['R1 记录 A 的对应项','同一公网 IP，靠端口区分 A 与 B','回包目的端口 51001，倒查第二行'][index]
    : ['先登记固定的地址对应关系','入站：按公开目的 IP 查回私有地址','出站：按私有源 IP 查回公开地址'][index];
  const motion = dynamic ? (index===1 ? Math.min(.5,p) : p) : backward ? 1-p : p;
  return <Frame title={description} height={rows.length*40+92} art={dynamic && index>0 ? 'studentC' : 'networkRouter'}>
    <Line x={155} y={22} size={16} color={muted}>内侧</Line>
    <Line x={451} y={22} size={16} color={muted}>外侧</Line>
    {rows.map(([inside,outside],i)=>{
      const y=31+i*40;
      const selected = dynamic ? (index===2 && i===0) : isPat ? i===Math.min(index,1) : true;
      if (hideRow(i)) return <g key={i}><rect x={17} y={y} width={566} height={34} rx={6} fill={paper} stroke="#cdd8cc" strokeDasharray="5 5"/><Line x={300} y={y+22} size={15} color={muted}>空闲</Line></g>;
      return <g key={i}>
        <rect x={17} y={y} width={566} height={34} rx={6} fill={selected ? light : paper} stroke={selected ? green : '#cdd8cc'}/>
        <Line x={153} y={y+23} size={17}>{inside}</Line>
        <Line x={300} y={y+23} color={green}>{dynamic || (index===0 && !isPat) ? '↔' : backward ? '←' : '→'}</Line>
        <Line x={449} y={y+23} size={17}>{outside}</Line>
      </g>;
    })}
    <line x1={161} y1={rows.length*40+46} x2={439} y2={rows.length*40+46} stroke="#afc0b4" strokeWidth={2}/>
    <circle cx={161+278*motion} cy={rows.length*40+46} r={6} fill={dynamic && index===1 && p>=.5 ? red : green}/>
    <Line x={300} y={rows.length*40+77} size={16} color={dynamic && index===1 ? red : ink}>{description}</Line>
  </Frame>;
}

function FragmentStrip({index,p}:FocusProps) {
  const pieces = [{start:0,bytes:600,offset:0},{start:600,bytes:600,offset:75},{start:1200,bytes:180,offset:150}];
  const visible = (i:number)=>index!==2 || p > .12+i*.29;
  const scale = .36;
  return <Frame title="1380 字节数据的切片与按位还原" height={145} art={index===0 ? 'networkRouter' : index===1 ? 'parcel' : 'studentB'}>
    <Line x={300} y={25} size={17}>{['620 字节出口 − 20 字节首部 ＝ 每片最多装 600 字节数据','三片的数据长度（字节）','B 的重组区按原数据位置收齐三片'][index]}</Line>
    {index===0 ? <>
      <rect x={40} y={46} width={520} height={47} rx={7} fill={light} stroke={green}/>
      <rect x={40} y={46} width={65} height={47} rx={7} fill="#fbe6bb"/>
      <Line x={72} y={76} size={15}>首部</Line>
      <Line x={325} y={76}>数据</Line>
      <Line x={300} y={124} size={16} color={muted}>{p>.4 ? '本例原包：20 字节首部 ＋ 1380 字节数据' : '先区分首部与数据'}</Line>
    </> : <>
      {pieces.map((piece,i)=>{
        const x=40+piece.start*scale+i*(index===1 ? p*9 : (1-p)*9);
        return <g key={piece.start}>
          <rect x={x} y={47} width={piece.bytes*scale} height={44} rx={4}
            fill={visible(i) ? [light,'#ddecf4','#fbe6bb'][i] : paper} stroke={visible(i) ? green : '#bdc9c2'} strokeDasharray={visible(i) ? undefined : '4 3'}/>
          <Line x={x+piece.bytes*scale/2} y={76} size={19}>{visible(i) ? piece.bytes : '…'}</Line>
          <Line x={x+piece.bytes*scale/2} y={115} size={15} color={muted}>{'偏移 '+piece.offset}</Line>
        </g>;
      })}
    </>}
  </Frame>;
}

function AddressBlocks({lessonKey,index,p}:FocusProps) {
  const divide = lessonKey==='ipv4/division';
  const aggregate = lessonKey==='routing/aggregate';
  const same = lessonKey==='ipv4/same-network';
  const domain = same || divide ? 256 : aggregate ? 4 : 32;
  const start = aggregate ? 16 : same || divide ? 0 : 96;
  const slots = aggregate ? 4 : same ? (index===0 ? 1 : 2) : divide ? (index===0 ? 2 : 4) : 1;
  const note = aggregate ? ['192.168.16.0/24 到 192.168.19.0/24','共同前缀 192.168.16.0/22','192.168.18.10 属于第三块'][index]
    : same ? ['A 的 /24 下，.10 与 .200 属于同一组','A 的 /25 下，.10 与 .200 分属两组','A 先找本地网关，再送往 .200'][index]
    : divide ? ['两个 /25，每块 128 个地址','四个 /26，每块 64 个地址','第一块中，.1 到 .62 可分配给主机'][index]
    : ['固定前三位 011，主机位全 0 为 .96','主机位全 1 为 .127','网络地址 .96 ｜ 可用 .97～.126 ｜ 广播地址 .127'][index];
  const x = (value:number) => 35+(value-start+.5)*530/domain;
  return <Frame title={note} height={128} art={divide ? 'laptop' : same ? 'studentA' : 'notebook'}>
    <Line x={300} y={24} size={17}>{note}</Line>
    {Array.from({length:slots},(_,i)=>{
      const size=domain/slots, left=35+i*530/slots, low=start+i*size, high=low+size-1;
      let label=aggregate ? '第三段 '+low : '.'+low+'～.'+high;
      if (!divide && !aggregate && !same) label='192.168.10.96/27';
      const accent = aggregate && index===2 ? i===2 : divide && index===2 ? i===0 : true;
      const progress=Math.min(1,p*slots-i);
      return <g key={i}>
        <rect x={left} y={43} width={530/slots-2} height={43} rx={6} fill={!accent ? paper : progress<0 ? '#eef0e9' : (i%2 ? '#dcebf2' : light)} stroke={accent?green:'#b9cabe'}/>
        <Line x={left+530/slots/2} y={71} size={16}>{label}</Line>
      </g>;
    })}
    {same ? [10,200].map((n,i)=><g key={n} opacity={p < .15+i*.38 ? .18 : 1}><path d={`M${x(n)} 86 l-5 7 h10z`} fill={i===0?green:amber}/><Line x={x(n)} y={115} size={15}>{i===0?'A .10':'D .200'}</Line></g>)
      : aggregate && index===1 ? <path d={`M35 89v10h${530*p}v-10`} fill="none" stroke={amber} strokeWidth={3}/>
      : divide && index===2 ? <g><rect x={x(1)} y={92} width={(x(61)-x(1))*p} height={9} rx={3} fill={green}/>
        <Line x={35} y={122} anchor="start" size={15}>{Math.floor(60*p)+' / 60 台电脑已分配'}</Line></g>
      : !divide && !aggregate ? (index===2 ? [97,Math.round(97+29*p)] : [Math.round(108+(index===0 ? -12 : 19)*p)]).map((n,i)=><g key={i}>
        <path d={`M${x(n)} 86 l-5 7 h10z`} fill={amber}/><Line x={x(n)} y={114} size={15}>{'.'+n}</Line></g>)
      : null}
  </Frame>;
}

export function NetworkFocus(props:FocusProps) {
  const {lessonKey} = props;
  if (['ipv4/address','ipv4/mask','ipv4/and'].includes(lessonKey)) return <BitLesson {...props}/>;
  if (['ipv4/same-network','ipv4/range','ipv4/division','routing/aggregate'].includes(lessonKey)) return <AddressBlocks {...props}/>;
  if (['routing/rip','routing/rip-campus','routing/ospf'].includes(lessonKey)) return <RouteGraph {...props}/>;
  if (lessonKey==='acl/filter') return <AclRules {...props}/>;
  if (lessonKey==='vpn/tunnel') return <VpnEnvelope {...props}/>;
  if (lessonKey==='datagram/fragment') return <FragmentStrip {...props}/>;
  if (lessonKey.startsWith('nat/')) return <NatMap {...props}/>;
  if (lessonKey==='ipv4/gateway' || lessonKey==='intervlan/svi') return <GatewayFields {...props}/>;
  if (lessonKey.startsWith('arp/')) return <ArpEntry {...props}/>;
  if (lessonKey==='hsrp/failover') return <VirtualGateway {...props}/>;
  if (lessonKey==='ipv6/address') return <V6Groups {...props}/>;
  if (lessonKey==='routing/lookup') return <PrefixRows {...props}/>;
  if (lessonKey==='routing/static' || lessonKey==='icmp/trace') return <ProbePath {...props}/>;
  return null;
}


function GatewayFields({lessonKey,index,p}:FocusProps) {
  const svi = lessonKey==='intervlan/svi';
  const rows = svi ? [
    ['VLAN 10 的 ARP 请求','广播 MAC','目标 IP　192.168.10.1'],
    ['A → VLAN 10 网关','VLAN 10 网关 MAC','192.168.20.20'],
    ['VLAN 20 网关 → B','小白 B 的 MAC','192.168.20.20'],
  ] : [
    ['同网直接交付','B 的 MAC','192.168.1.20'],
    ['A → 本地网关','网关左接口的 MAC','192.168.1.200'],
    ['网关 → 异网的 D','D 的 MAC','192.168.1.200'],
  ];
  const [leg,mac,ip]=rows[index];
  const arp=svi && index===0;
  return <Frame title={leg+'的帧与包'} height={119} art={svi ? (index===0 ? 'studentA' : index===1 ? 'switch' : 'studentB') : index===2 ? 'networkRouter' : 'laptop'}>
    <rect x={30} y={8} width={540} height={98} rx={10} fill={paper} stroke={green} strokeWidth={2}/>
    <Line x={300} y={33} size={17}>{leg}</Line>
    <Line x={53} y={76} anchor="start" size={16} color={muted}>{'帧交给　'+mac}</Line>
    <rect x={297} y={46} width={248} height={46} rx={6} fill={light}/>
    <Line x={421} y={75} size={16} color={green}>{p < .32 ? (arp ? '打开 ARP 请求' : '打开里面的 IP 包') : (arp ? ip : 'IP 目的　'+ip)}</Line>
  </Frame>;
}

function ArpEntry({lessonKey,index,p}:FocusProps) {
  const attack=lessonKey==='arp/spoofing';
  const mac=attack ? (index===0 || (index===1 && p < .5) ? 'FE' : '66') : (index===0 || (index===1 && p < .6) ? '待查' : '03');
  const note=attack ? (mac==='FE' ? 'FE 对应真正的网关 G' : '66 对应发出虚假答复的 M') : (mac==='待查' ? '本地记录还缺一个 MAC 地址' : '03 对应小白 B 的网卡');
  const inspecting=index===0 && !attack;
  const tracking=attack ? index!==1 : index===2;
  const target=attack ? (index===0 ? '网关 G' : '陌生主机 M') : '小白 B';
  return <Frame title={'A 的 ARP 缓存，'+note} height={tracking || inspecting ? 148 : 115} art={index===0 ? 'laptop' : index===1 ? 'notebook' : 'envelope'}>
    <Line x={148} y={21} size={16} color={muted}>A 要找的同网 IP</Line><Line x={443} y={21} size={16} color={muted}>本地记录的 MAC 尾号</Line>
    <rect x={26} y={35} width={252} height={40} rx={5} fill={paper} stroke="#a6bcad"/>
    <rect x={318} y={35} width={252} height={40} rx={5} fill={mac==='66' ? '#fbe7e0' : light} stroke={mac==='66' ? red : green}/>
    <Line x={152} y={62}>{attack ? '192.168.1.254' : '192.168.1.3'}</Line>
    <Line x={297} y={62}>→</Line><Line x={444} y={62} color={mac==='66' ? red : green}>{mac}</Line>
    <Line x={300} y={101} size={16} color={muted}>{note}</Line>
    {tracking && <g>
      <Line x={42} y={135} size={16} anchor="start">A 发帧</Line>
      <line x1={112} y1={131} x2={447} y2={131} stroke="#aabcb2" strokeWidth={2}/>
      <rect x={103+335*p} y={124} width={18} height={13} rx={2} fill={mac==='66' ? red : green}/>
      <Line x={558} y={135} size={16} anchor="end">{target}</Line>
    </g>}
    {inspecting && <Line x={300} y={134} size={16} color={p>.6 ? amber : green}>{p>.6 ? '未命中：准备广播提问' : '正在检查 A 的缓存…'}</Line>}
  </Frame>;
}

function VirtualGateway({index,p}:FocusProps) {
  const switched=index===2 || (index===1 && p>=.75);
  const failed=index>0;
  return <Frame title="同一个虚拟门牌由值班路由器接手" height={143}>
    <rect x={17} y={42} width={242} height={67} rx={9} fill={light} stroke={green}/>
    <Line x={138} y={68} size={16} color={green}>电脑始终填写</Line>
    <Line x={138} y={94}>192.168.1.254</Line>
    {[false,true].map((backup,i)=>{
      const y=35+i*75;
      const connected=backup ? switched : !failed;
      const label=backup ? (switched ? '主用' : '备用') : (failed ? '停机' : '主用');
      const color=connected ? green : '#a6b7b0';
      return <g key={i}>
        <line x1={259} y1={75} x2={409} y2={y} stroke={color} strokeWidth={connected ? 5 : 2} strokeDasharray={connected ? undefined : '6 5'}/>
        {connected && index!==1 && <circle cx={259+150*p} cy={75+(y-75)*p} r={7} fill={amber} stroke="white" strokeWidth={1.5}/>}
        <ArtSprite art="networkRouter" x={397} y={y-24} w={54} h={48}/>
        <Line x={465} y={y+5} size={17} anchor="start" color={connected ? green : muted}>{(backup ? 'R2' : 'R1')+' · '+label}</Line>
      </g>;
    })}
    {index===1 && !switched && <Line x={335} y={136} size={15} color={amber}>R2 等待保持计时器到期</Line>}
  </Frame>;
}

function V6Groups({index,p}:FocusProps) {
  const full=['2001','0db8','0010','0001','0000','0000','0000','000a'];
  const compact=['2001','db8','10','1','0','0','0','a'];
  const zipped=index===2 && p>=.5;
  return <Frame title="八个十六进制组折起其中三个全零组" height={104} art="notebook">
    {full.map((part,i)=>{
      const zero=i>=4 && i<=6;
      const x=8+i*73;
      if (zipped && zero && i!==4) return null;
      const width=zipped && zero ? 211 : 65;
      return <g key={i}>
        <rect x={x} y={13} width={width} height={44} rx={6} fill={zero ? light : paper} stroke={zero ? green : '#c5d0c5'}/>
        <Line x={x+width/2} y={42}>{index===0 && i/8>p ? '·' : zipped && zero ? '::' : index===0 || (index===1 && i/8>p) ? part : compact[i]}</Line>
      </g>;
    })}
    <Line x={300} y={86} size={16} color={muted}>{['完整写法：每组四位，一共八组','只消去每组开头的零，全零的一组仍占一格','数得到五组，双冒号补回另外三组'][index]}</Line>
  </Frame>;
}

function PrefixRows({index,p}:FocusProps) {
  const rows=[['0.0.0.0/0','默认，前缀 0 位'],['192.168.0.0/16','前缀 16 位'],['192.168.10.0/24','前缀 24 位']];
  const last=index===0 ? (p>.5 ? 1 : 0) : (index===1 && p<.4 ? 1 : 2);
  return <Frame title="192.168.10.42 与三条路由逐行比较" height={index===2 ? 158 : 129} art="networkRouter">
    {rows.map(([cidr,label],i)=>{
      const chosen=last===2 && i===2;
      return <g key={cidr}>
        <rect x={22} y={4+i*40} width={556} height={34} rx={5} fill={chosen ? light : paper} stroke={chosen ? green : '#c8d4c7'}/>
        <Line x={40} y={26+i*40} size={16} anchor="start">{cidr}</Line>
        <Line x={305} y={26+i*40} size={16} color={muted}>{label}</Line>
        <Line x={557} y={26+i*40} size={16} anchor="end" color={chosen ? green : muted}>{i>last ? '待查' : chosen ? (index===2 ? '从 G0/1 送出' : '匹配最具体') : '匹配'}</Line>
      </g>;
    })}
    {index===2 && <g><Line x={33} y={144} size={15} anchor="start">R1 · G0/1</Line>
      <line x1={129} y1={139} x2={424} y2={139} stroke="#adc0b1" strokeWidth={3}/>
      <circle cx={129+295*p} cy={139} r={7} fill={green}/><Line x={560} y={144} size={15} anchor="end">10.0.12.2</Line></g>}
  </Frame>;
}

function ProbePath({lessonKey,index,p}:FocusProps) {
  const trace=lessonKey==='icmp/trace';
  const labels=['A','R1','R2','R3','B'];
  const moving = trace ? index===0 ? [0,1,0] : index===1 ? [0,1,2,1,0] : [0,1,2,3,4,3,2,1,0] : index===0 ? [0,1,2,3,4] : index===1 ? [4,3] : [4,3,2,1,0];
  const end=trace ? (index===2 ? 4 : index+1) : 4;
  const pos=p*(moving.length-1);
  const i=Math.min(Math.floor(pos),moving.length-2);
  const dx=46+127*(moving[i]+(moving[i+1]-moving[i])*(pos-i));
  const reply=trace ? p>=.5 : index>0;
  const note=trace ? (reply ? index===2 ? 'B 创建 Echo Reply 回给 A' : labels[end]+' 创建 ICMP 超时报文回给 A' : 'A 发一封新的探测包，目的始终是 B')
    : ['请求经 R1、R2、R3 到 B','R3 查不到去 A 网段的路，回复停下','补齐 R3 与 R2 后，新回复送达 A'][index];
  return <Frame title={note} height={124}>
    <line x1={46} y1={54} x2={554} y2={54} stroke="#afc0b4" strokeWidth={3}/>
    {labels.map((id,j)=><g key={id}>
      <ArtSprite art={j===0 || j===4 ? 'laptop' : 'networkRouter'} x={46+j*127-25} y={30} w={50} h={42}/>
      <Line x={46+j*127} y={86} size={16}>{id}</Line>
    </g>)}
    <circle cx={dx} cy={31} r={9} fill={reply ? amber : green} stroke="white" strokeWidth={2}/>
    <Line x={300} y={116} size={16} color={reply ? amber : green}>{note}</Line>
  </Frame>;
}
