import {memo,type ComponentType} from 'react';
import type {FocusProps} from './firstLessonTypes';
import {ArtSprite} from './StoryArt';
import {artItems} from './storyArtData';
import {C, CoaxScene, Dot, FiberScene, Label, mix, RadioScene, Trail, TwistedScene, wave} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {CommunicationScene, DelayScene, EncodingScene, MultiplexScene} from './StoryTopicVisuals';
import {orders,wires} from './course';
import cableData from './data/cables.json';

// Keep the technical drawing for each physical medium. Each first-view beat
// selects one shot, rather than advancing through the full lesson timeline.
const shots: Record<string, [number, number, number]> = {
  'twisted/wiring': [0, 1, 2], 'twisted/crimp': [1, 4, 5],
  'coax/structure': [1, 2, 3], 'coax/signal': [1, 2, 3],
  'fiber/reflection': [1, 2, 3], 'fiber/structure': [1, 2, 3], 'fiber/signal': [0, 1, 3],
  'fiber/sea-structure': [0, 2, 4], 'fiber/sea-laying': [0, 3, 4], 'fiber/global-map': [0, 2, 3],
  'radio/interference': [0, 1, 2], 'radio/satellite': [1, 2, 3],
  'encoding/baseband': [0, 2, 3], 'encoding/modulation': [1, 2, 3], 'encoding/rates': [0, 1, 2],
  'multiplex/tdm': [0, 2, 3], 'multiplex/wdm': [0, 2, 3],
  'delay/transmission': [0, 2, 3], 'delay/propagation': [0, 2, 3], 'delay/arrival': [1, 2, 3],
  'communication/directions': [0, 1, 3], 'communication/serial': [1, 2, 3], 'communication/skew': [1, 2, 3],
};

const illustrators: Record<string, ComponentType<SceneProps>> = {
  twisted: TwistedScene, coax: CoaxScene, fiber: FiberScene, radio: RadioScene, encoding: EncodingScene,
  multiplex: MultiplexScene, delay: DelayScene, communication: CommunicationScene,
};

type BeatProps = Pick<FocusProps, 'index' | 'p'>;
const ink = C.ink, teal = C.teal, blue = C.blue, gold = '#ab6a12', rose = '#b94d5a';

function WireOrder({index,p}: BeatProps) {
  const center=(pin:number)=>289+90*pin;
  const rows: ('A'|'B')[]=index===2?['B','A']:['B'];
  return <>
    <ArtSprite art="plug" x={6} y={100} w={164} h={143}/>
    <Label x={540} y={39} size={23}>{index===2?'蓝、棕留在原位，追踪橙、绿两对':'金属触点朝自己，线缆朝下，卡扣在背面'}</Label>
    {index===2&&orders.B.map((wire,i)=>{
      const j=orders.A.indexOf(wire),moving=i!==j;
      return <path key={wire} d={`M${center(i)} 146 C${center(i)} 192 ${center(j)} 192 ${center(j)} 235`}
        stroke={wires[wire].color} strokeWidth={moving?5:2} strokeDasharray={moving?undefined:'5 6'}
        fill="none" pathLength="1" style={moving?{strokeDasharray:'1',strokeDashoffset:1-p}:undefined}
        opacity={moving?1:.33}/>;
    })}
    {rows.map((standard,row)=>{
      const y=index===2?(row===0?77:241):126;
      return <g key={standard}>
        <Label x={181} y={y+43} size={22}>T568{standard}</Label>
        {orders[standard].map((wire,i)=>{
          const {color,name,stripe}=wires[wire], x=center(i);
          const current=index===0 ? i===Math.min(7,Math.floor(p*8)) : index===1 ? (p<.5?i<2:i===2||i===5) : false;
          return <g key={wire}><rect x={x-40} y={y} width="80" height="65" rx="9" fill={current?'#f6e6bd':'#f5f5ec'}
            stroke={current?gold:'#cbd4cd'} strokeWidth={current?4:1.5}/>
            <rect x={x-28} y={y+10} width="56" height="13" rx="4" fill={color}/>
            {stripe&&<path d={`M${x-26} ${y+16}h52`} stroke="white" strokeWidth="6" strokeDasharray="7 5"/>}
            <Label x={x} y={y+51} size={22}>{name}</Label>
            <Label x={x} y={row===1?y+93:y-8} size={18}>{i+1}</Label>
          </g>;
        })}
      </g>;
    })}
    <Label x={540} y={370} size={23} color={teal}>{index===0?'左端为 1 号脚，从左向右依次数到 8':index===1?'B：白橙、橙占 1、2；白绿、绿占 3、6':'A：白绿、绿占 1、2；蓝色与棕色线对均保留原位'}</Label>
  </>;
}

function SeaCrossSection({index,p}: BeatProps) {
  const rings=[['#60737b',121],['#314b5d',101],['#bd8345',83],['#b2c3c9',68],['#ecf1ed',51]] as const;
  const fibers=[[321,175],[348,165],[347,192],[323,207],[300,193]];
  return <>
    <ArtSprite art="seaCable" x={9} y={118} w={151} h={141}/>
    {rings.map(([color,r],i)=><circle key={r} cx="325" cy="188" r={r} fill={color} stroke="#fafaf7" strokeWidth="3"
      opacity={index===0&&i<4?.28:index===1&&i<2?.28:1}/>)}
    {fibers.map(([x,y],i)=><circle key={i} cx={x} cy={y} r="7" fill={[teal,blue,rose,gold,'#7463a0'][i]}/>)}
    {index===0&&<><circle cx="321" cy="175" r={8+7*p} stroke={teal} strokeWidth="3" fill="none"/>
      <path d="M331 170L490 90H546" stroke={teal} fill="none" strokeWidth="3"/><Label x={665} y={98} size={24}>放大其中一根光纤</Label>
      <rect x="563" y="151" width="388" height="73" rx="27" fill="#e1efed"/><path d="M568 187H944" stroke="#acd6c8" strokeWidth="25"/>
      <Dot x={mix(574,939,p)} y={187} color={gold}/><Label x={754} y={272} size={22}>光沿纤芯前行</Label></>}
    {index===1&&<><path d="M389 143L504 87H590" stroke={gold} fill="none" strokeWidth="4"/><Label x={742} y={94} color={gold} size={24}>金属导电层</Label>
      <path d="M574 179H906" stroke="#cfaa72" strokeWidth="8"/><Dot x={mix(574,906,p)} y={179} color={gold}/>
      <Label x={743} y={244} size={22}>为沿线放大设备供电</Label></>}
    {index===2&&<><circle cx="717" cy="188" r="92" fill="#314b5d"/><circle cx="717" cy="188" r="69" fill="#bd8345"/>
      <circle cx="717" cy="188" r="55" fill="#ecf1ed"/>{fibers.map(([x,y],i)=><circle key={i} cx={x+392} cy={y} r="7" fill={[teal,blue,rose,gold,'#7463a0'][i]}/>)}
      <circle cx="325" cy="188" r="115" fill="none" stroke={gold} strokeWidth="8" strokeDasharray="13 7" opacity={.3+.7*p}/>
      <Label x={321} y={342} size={21}>近岸加强铠装示例</Label><Label x={717} y={342} size={21}>深海轻型示例</Label></>}
    {index!==2&&<Label x={540} y={369} size={21}>典型结构剖面 · 横向小窗表示沿缆长度方向</Label>}
  </>;
}

function Differential({index,p}: BeatProps) {
  const noise = index === 0 ? 0 : index === 1 ? 3 * p : 3;
  const x = (voltage: number) => 355 + (voltage + 1) * 90;
  return <>
    <ArtSprite art="twisted" x={18} y={96} w={157} h={147}/>
    <Label x={540} y={42} size={25}>两根导线，同一把电压尺</Label>
    {[-1,0,1,2,3,4].map(v => <g key={v}><path d={`M${x(v)} 93V252`} stroke="#c2cfd0" strokeDasharray="5 5"/>
      <Label x={x(v)} y={84} size={18}>{v > 0 ? '+' : ''}{v}</Label></g>)}
    {[{name:'上导线',base:1,color:teal},{name:'下导线',base:-1,color:blue}].map(({name,base,color},i) =>
      <g key={name}><Label x={242} y={140+88*i} size={24} color={color}>{name}</Label>
        <path d={`M330 ${132+88*i}H850`} stroke="#d0dcdb" strokeWidth="5"/>
        <circle cx={x(base)} cy={132+88*i} r="13" fill="white" stroke={color} strokeWidth="2"/>
        <circle cx={x(base+noise)} cy={132+88*i} r="16" fill={color} stroke="white" strokeWidth="3"/>
      </g>)}
    <path d={`M${x(noise-1)} 265v12h180v-12`} stroke={gold} fill="none" strokeWidth="4"
      pathLength="1" strokeDasharray="1" strokeDashoffset={index===1?0:1-p}/>
    {index!==1&&<circle cx={mix(x(noise-1),x(noise+1),p)} cy="277" r="7" fill={gold}/>}
    <Label x={x(noise-1)+90} y={314} size={24} color={gold}>两格</Label>
    <Label x={540} y={374} size={25}>{index===0?'原信号：1 − (−1) = 2':index===1?'两枚实心点一起右移，空心圈保留原读数':'接收器读差值：4 − 2 = 2'}</Label>
  </>;
}

function Tester({index,p}: BeatProps) {
  // Hold on the suspected pin. A novice can see the missing/misnumbered lamp
  // even if the animation is paused exactly at the end of the beat.
  const source = index===0 ? (p<.5?1:2) : index===1 ? 3 : 1;
  const target = index===2 ? 2 : source;
  const flight = index===0 ? (p===1?1:(2*p)%1) : p;
  const y = (n:number) => 72 + (n-1)*46;
  const xEnd = index===1 ? 507 : 744, yEnd = index===1 ? y(source) : y(target);
  return <>
    <ArtSprite art="testerMain" x={40} y={82} w={157} h={174}/>
    <ArtSprite art="testerRemote" x={871} y={82} w={153} h={174}/>
    <Label x={119} y={289}>主机</Label><Label x={951} y={289}>远端</Label>
    {[1,2,3,4].map(n=>{
      const dest=index===2 && n<=2?3-n:n;
      const broken=index===1 && n===3, active=n===source;
      return <g key={n}>
        <path d={broken?`M306 ${y(n)}H507M572 ${y(n)}H744`:`M306 ${y(n)}L744 ${y(dest)}`} fill="none"
          stroke={active?teal:'#c5d3d4'} strokeWidth={active?5:2}/>
        <circle cx="290" cy={y(n)} r="16" fill={active?gold:'#d9e3e3'}/>
        <circle cx="761" cy={y(dest)} r="16" fill={active&&!broken&&flight>.88?teal:'#d9e3e3'}/>
        <Label x={251} y={y(n)+6} size={19}>{n}</Label><Label x={799} y={y(dest)+6} size={19}>{dest}</Label>
        {broken&&<Label x={540} y={y(n)+8} size={30} color={rose}>×</Label>}
      </g>;
    })}
    <Dot x={mix(306,xEnd,flight)} y={mix(y(source),yEnd,flight)}/>
    <Label x={540} y={288} size={23}>{index===1?'主机亮 3，远端 3 熄灭':index===2?'主机 1 号 → 远端 2 号':'同号逐一接通'}</Label>
    <Label x={540} y={355} size={19}>放大 1 至 4 号引脚 · 完整实验可观察全部八脚</Label>
  </>;
}

function CodeCards({index,p}: BeatProps) {
  const rows = index===0 ? [['A 的码','+1','+1'],['B 的码','+1','−1']]
    : index===1 ? [['A 发 +1','+1','+1'],['B 发 −1','−1','+1'],['信道相加','0','+2']]
    : [['信道收到','0','+2'],['乘 A 的码','× (+1)','× (+1)'],['逐拍乘积','0','+2']];
  return <>
    <ArtSprite art={index===2?'scope':'studentA'} x={15} y={87} w={163} h={145}/>
    <Label x={540} y={38} size={24}>一人两拍 · 从左向右读</Label>
    {[0,1].map(j=><Label key={j} x={500+j*190} y={84} size={22}>第 {j+1} 拍</Label>)}
    {rows.map((r,i)=><g key={r[0]}><Label x={317} y={138+i*70} size={23}>{r[0]}</Label>
      {[0,1].map(j=><g key={j}><rect x={424+j*190} y={99+i*70} width="152" height="54" rx="11"
        fill={j===(p<.5?0:1)?['#d8eee8','#dce7f8','#f5e6c9'][i]:'#f6f7f4'} stroke="#a7bcb9"/>
        <Label x={500+j*190} y={136+i*70} size={26}>{r[j+1]}</Label></g>)}</g>)}
    <Label x={540} y={350} size={25} color={teal}>{index===0?'发 +1 保留原码；发 −1 把自己的两拍反过来':index===1?'第一拍抵消，第二拍相加':'两拍取平均：(0 + 2) ÷ 2 = +1'}</Label>
  </>;
}

function FrequencyBand({index,p}: BeatProps) {
  const colors=[teal,blue,rose];
  return <>
    <Label x={540} y={44} size={25}>{['先分给每位主播一段频率','在同一时刻观察三段频带','收音机调到 B 的频带'][index]}</Label>
    <path d="M85 267H995" stroke={ink} strokeWidth="3"/><Label x={941} y={307}>频率 →</Label>
    {colors.map((color,i)=>{
      const x=132+i*278, keep=index!==2||i===1;
      return <g key={color} opacity={keep?1:1-.73*p}>
        <rect x={x} y={104} width="218" height="158" rx="14" fill={`${color}14`} stroke={color} strokeWidth={index===2&&i===1?5:2}/>
        <Label x={x+109} y={145} size={24} color={color}>主播 {'ABC'[i]}</Label>
        {index>0&&<path d={wave(x+15,207,188,28,2+i,4*Math.PI*p)} fill="none" stroke={color} strokeWidth="4"/>}
        {index===0&&<Dot x={mix(x+27,x+188,p)} y={202} color={color}/>}
      </g>;
    })}
    <Label x={540} y={365} size={22} color={index===2?blue:ink}>{index===2?'调谐后：只选中 B 所在的中间频段':'横轴按频率分区，格内小图示意信号随时间振荡'}</Label>
  </>;
}

function TimeSlots({index,p}: BeatProps) {
  const names='ABCABC', colors=[teal,blue,rose];
  const slot=Math.min(5,Math.floor(6*p));
  return <>
    <Label x={540} y={52} size={25}>{['固定时刻表','按表放行，每次一人','B 没数据，时钟照常走'][index]}</Label>
    {['studentA','studentB','studentC'].map((art,i)=><g key={art} opacity={index===0||slot%3===i?1:.4}>
      <ArtSprite art={art as 'studentA'|'studentB'|'studentC'} x={40+i*132} y={80} w={104} h={92}/>
      <Label x={94+i*132} y={192} size={21} color={colors[i]}>{'ABC'[i]}</Label></g>)}
    {index>0&&<g>
      <path d="M461 142H972" stroke="#d0dcd8" strokeWidth="22" strokeLinecap="round"/>
      {index===2&&slot%3===1?<Label x={715} y={119} color={gold}>B 的位置空着</Label>:
        <Dot x={mix(474,959,p===1?1:(6*p)%1)} y={142} color={colors[slot%3]} label={names[slot]}/>}
      <Label x={723} y={198} size={18}>同一条链路</Label>
    </g>}
    {[...names].map((name,i)=>{
      const x=125+i*145, empty=index===2&&name==='B', active=i===slot;
      return <g key={i}><rect x={x} y="230" width="129" height="67" rx="11" fill={empty?'#fff':active?colors[i%3]:'#eff2ea'}
        stroke={colors[i%3]} strokeWidth={active?4:2} strokeDasharray={empty?'7 6':undefined}/>
        <Label x={x+64} y={273} color={active&&!empty?'#fff':ink} size={25}>{empty?'空':name}</Label>
        <Label x={x+64} y={324} size={16}>第 {i+1} 格</Label></g>;
    })}
    <Label x={540} y={374} size={22}>时间从左向右 →</Label>
  </>;
}

function SymbolCards({index,p}: BeatProps) {
  const m=Math.min(4,Math.floor(4*p));
  const cards=index===0?['0','1']:['00','01','10','11'];
  const sample=index===0?['0','1','0','1']:['00','11','01','10'];
  return <>
    <Label x={540} y={47} size={26}>{['每次举一张 0 或 1','每次可从四种牌中选一张','同一秒，分别数符号和比特'][index]}</Label>
    {index<2 ? cards.map((card,i)=>{
      const x=540+(i-(cards.length-1)/2)*145;
      return <g key={card}><rect x={x-55} y="80" width="110" height="78" rx="12" fill={['#d7ece6','#dce5f6','#f1e1bf','#edd8df'][i]} stroke="#adc1bc"/>
        <Label x={x} y={130} size={29}>{card}</Label></g>;
    }):<g><Label x={295} y={122} size={25}>符号数　{m} 个</Label><Label x={758} y={122} size={25} color={teal}>比特数　{m*2} 位</Label></g>}
    {sample.map((v,i)=>{
      const x=175+186*i, shown=index===1?i===Math.min(3,Math.floor(p*4)):i<m;
      return <g key={i}><rect x={x} y="205" width="149" height="83" rx="11" fill={shown?'#dbeee9':'#f5f5ef'} stroke="#b4c6c2"/>
        <Label x={x+75} y={235} size={18}>第 {i+1} 次</Label><Label x={x+75} y={268} size={27}>{shown?v:'·'}</Label></g>;
    })}
    <Label x={540} y={359} size={23}>{index===0?'每次一位，一秒共四位':index===1?'每次只举一张，每张写着两位':'4 个符号/秒 × 2 比特/符号 = 8 比特/秒'}</Label>
  </>;
}

const atlasCable = cableData.cables.find(c=>c.id==='teaching-atlantic'||c.id==='marea')!;
const atlanticPoints = Array.from(atlasCable.paths[0].matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g),
  match=>[Number(match[1]),Number(match[2])] as [number,number]);
const atlanticLengths=[0];
for(let i=1;i<atlanticPoints.length;i++){
  const a=atlanticPoints[i-1],b=atlanticPoints[i];
  atlanticLengths.push(atlanticLengths[i-1]+Math.hypot(b[0]-a[0],b[1]-a[1]));
}
function atlanticPosition(p:number) {
  const target=p*atlanticLengths[atlanticLengths.length-1];
  const i=Math.max(1,atlanticLengths.findIndex(value=>value>=target));
  const a=atlanticPoints[i-1],b=atlanticPoints[i];
  const t=(target-atlanticLengths[i-1])/(atlanticLengths[i]-atlanticLengths[i-1]||1);
  return [mix(a[0],b[0],t),mix(a[1],b[1],t)];
}

const AtlasBase=memo(function AtlasBase({all}:{all:boolean}) {
  return <><g fill="#d4dfd9" stroke="#9eafa8" strokeWidth=".65">{cableData.coast.map((d,i)=><path key={i} d={d}/>)}</g>
    {all&&<g stroke="#287f86" strokeWidth={cableData.cables.length>100?.85:2.8} fill="none" opacity=".75">
      {cableData.cables.filter(c=>!c.planned).flatMap(c=>c.paths.map((d,i)=><path key={c.id+i} d={d}/>))}</g>}</>;
});

function OceanTrip({index,p}: BeatProps) {
  if(index===0)return <>
    <ArtSprite art="laptop" x={69} y={101} w={209} h={143}/><ArtSprite art="landing" x={754} y={80} w={245} h={169}/>
    <Trail points={[[286,180],[739,180]]} p={p} color={teal}/>
    <Label x={178} y={287} size={24}>校园网络</Label><Label x={878} y={287} size={24}>本岸登陆站</Label>
    <Label x={540} y={359} size={23}>先走陆地光纤，到海岸再换跨洋通道</Label>
  </>;
  const zoom=index===1, [cx,cy]=atlanticPosition(p),first=atlanticPoints[0],last=atlanticPoints[atlanticPoints.length-1];
  const radius=zoom?2.8:5;
  return <>
    <svg x="31" y="11" width="1018" height="292" viewBox={zoom?'262 69 328 132':'0 32 1080 390'} preserveAspectRatio="xMidYMid meet">
      <AtlasBase all={!zoom}/>
      {atlasCable.paths.map((d,i)=><path key={i} d={d} stroke={gold} fill="none" strokeWidth={zoom?1.8:3.7}/>)}
      {[first,last].map(([x,y],i)=><g key={i}><circle cx={x} cy={y} r={radius} fill="#fff" stroke={gold} strokeWidth={zoom?1.2:2}/>
        {zoom&&<text x={x} y={y+14} fontSize="9" textAnchor="middle" fill={ink}>{i?'欧洲岸':'北美岸'}</text>}</g>)}
      <circle cx={cx} cy={cy} r={radius+1} fill="#ffd25e" stroke="#784c14" strokeWidth={zoom?1.1:2.1}/>
    </svg>
    <Label x={540} y={342} size={23}>{zoom?'北美登陆点 → 跨大西洋 → 欧洲登陆点':'跨洋海缆连起不同海岸，两端再接陆地网络'}</Label>
    <Label x={540} y={381} size={16}>{atlasCable.id==='marea'?'线路取自课程地图快照，光点模拟教学流动':'本地为自绘教学通道，真实海缆分布见完整演示中的在线地图'}</Label>
  </>;
}

function PulseReadout({index,p}: BeatProps) {
  const y=259, w=index===2?mix(22,66,p):22, h=index===1?mix(92,39,p):92;
  function path(width:number,height:number,end:number){
    const samples=Math.max(2,Math.ceil(end/3));
    return Array.from({length:samples+1},(_,i)=>{
      const x=218+i*end/samples;
      const power=Math.exp(-(((x-440)/width)**2))+Math.exp(-(((x-570)/width)**2));
      return `${i===0?'M':'L'}${x} ${y-height*power}`;
    }).join(' ');
  }
  return <>
    <ArtSprite art="scope" x={18} y={115} w={147} h={138}/>
    <Label x={540} y={53} size={25}>{['接收端看见两次亮起','只看损耗，保留原来的峰作参照','只看拖尾，原始窄峰用虚线保留'][index]}</Label>
    <path d="M211 110V261H928" stroke="#a1b4b2" strokeWidth="3" fill="none"/>
    <Label x={923} y={301} size={19}>时间 →</Label>
    {index>0&&<path d={path(22,92,675)} fill="none" stroke="#a7b9b7" strokeDasharray="6 6" strokeWidth="3"/>}
    <path d={path(w,h,675*(index===0?p:1))} fill="none" stroke={index===2?rose:teal} strokeWidth="6"/>
    {[440,570].map((x,i)=><g key={x}><path d={`M${x} 263v16`} stroke={ink}/><Label x={x} y={311} size={20}>{i?'第二次':'第一次'}</Label></g>)}
    <Label x={540} y={366} size={22}>{index===0?'横轴是接收时间，从左到右读':index===1?'峰顶降低，时间位置和宽度相同':'两次闪光的时间分布展宽，谷底抬高'}</Label>
  </>;
}

function SatellitePower({p}: BeatProps) {
  return <>
    <ArtSprite art="starlinkRender" x={41} y={35} w={475} h={249}/>
    <Label x={281} y={322} size={17}>{artItems.starlinkRender[2]}</Label>
    <Label x={775} y={70} size={24}>展开的太阳翼为设备供电</Label>
    {['阳光','太阳翼','星上设备'].map((label,i)=><g key={label}>
      <rect x={563+150*i} y="157" width="113" height="71" rx="13" stroke={i===1?blue:teal} strokeWidth="2" fill={i===1?'#dce6f6':'#e4efe9'}/>
      <Label x={619+150*i} y={201} size={21}>{label}</Label></g>)}
    <path d="M617 125H923" stroke="#c9baa3" fill="none" strokeWidth="3"/><Dot x={mix(617,923,p)} y={125} color={gold}/>
    <Label x={801} y={289} size={18}>{p<.5?'太阳翼接收太阳能':'电能送给通信等设备'}</Label>
  </>;
}

function SendingQueueIntro({p}: BeatProps) {
  const bits='10110100';
  return <>
    <ArtSprite art="laptop" x={10} y={94} w={184} h={157}/><Label x={105} y={282}>发送端</Label>
    <path d="M191 187H945" stroke="#cddcda" strokeWidth="29" strokeLinecap="round"/>
    <path d="M819 115V258" stroke={gold} strokeWidth="10"/><Label x={819} y={92} size={22}>发送口</Label>
    {[...bits].map((v,i)=>{
      const progress=Math.max(0,Math.min(1,(p*1.65-i*.083)));
      const x=mix(205,778-i*66,progress);
      return <g key={i} opacity={progress===0?.1:1}><rect x={x-24} y="161" width="48" height="53" rx="8"
        fill={i===0?'#c9e6db':'#fafbf6'} stroke={teal} strokeWidth="2"/><Label x={x} y={198} size={25}>{v}</Label></g>;
    })}
    <Label x={540} y={309} size={23}>八位数据在门内排好队</Label><Label x={540} y={367} size={19}>开门送出第一位时，才开始计算发送时延</Label>
  </>;
}

function SampleNow({p}: BeatProps) {
  return <>
    <Label x={540} y={49} size={24}>定格在 0.50 T，同时取样四路当前值</Label>
    {[1,1,1,0].map((v,i)=>{
      const y=103+i*56;
      return <g key={i}><Label x={242} y={y+6} size={21}>通路 {i+1}</Label>
        <path d={`M331 ${y}H687`} fill="none" stroke="#c4d5d0" strokeWidth="4"/>
        <Label x={364} y={y-9} color={i===3?rose:teal} size={18}>{i===3?'仍是旧值':'已是新值'}</Label>
        <Dot x={mix(444,690,p)} y={y} label={String(v)} color={i===3?rose:teal}/></g>;
    })}
    <rect x="716" y="111" width="178" height="152" rx="15" fill="#f5e6df" stroke="#cc9f92"/>
    <Label x={805} y={163} size={22}>采样寄存器</Label><Label x={805} y={220} size={34} color={rose}>{p>=.94?'1110':'····'}</Label>
    <Label x={540} y={365} size={22}>前三路是新的一组，最后一路仍保留上一组的 0</Label>
  </>;
}

function RadioDistance({index,p}: BeatProps) {
  const rx=index===2?mix(592,830,p):624;
  const strength=index===2?1-.68*p:1;
  return <>
    <ArtSprite art="router" x={53} y={114} w={156} h={134}/><ArtSprite art="laptop" x={rx} y={119} w={162} h={125}/>
    {[0,1,2,3].map(i=>{const t=(i*.25+p*.72)%1,x=210+520*t;return <path key={i} d={`M${x} ${171-t*93}q${21+42*t} ${17+76*t} 0 ${34+152*t}`} stroke={teal} strokeWidth="4" fill="none" opacity={.85-t*.5}/>;})}
    <Label x={133} y={275}>接入点</Label><Label x={rx+81} y={275}>笔记本</Label>
    {index>0&&<g><Label x={322} y={350} size={22}>接收强弱示意</Label><rect x="435" y="327" width="276" height="25" rx="12" fill="#dce4e3"/>
      <rect x="435" y="327" width={276*strength} height="25" rx="12" fill={teal}/></g>}
    <Label x={540} y={49} size={24}>{['无线电波向外传播','接收天线感受到电磁场变化','只拉远笔记本，观察接收强度'][index]}</Label>
  </>;
}

type NodeArt = 'phone'|'router'|'laptop'|'terminal'|'airplane'|'satellite'|'gateway'|'dataCenter';
function SatelliteHop({lessonKey,index,p}: FocusProps) {
  const air=lessonKey==='radio/aviation';
  const legs: [NodeArt,string,NodeArt,string][] = [
    air?['phone','乘客手机','router','机舱接入点']:['laptop','电脑与本地网络','terminal','屋外专用终端'],
    [air?'airplane':'terminal',air?'机身卫星终端':'地面专用终端','satellite','服务卫星'],
    ['satellite','服务卫星','gateway','地面网关'],
  ];
  const [left,leftName,right,rightName]=legs[index];
  const firstY=index===2?85:142,secondY=index===1?85:142;
  return <>
    <ArtSprite art={left} x={69} y={firstY-41} w={218} h={150}/>
    <Label x={178} y={firstY+145} size={25}>{leftName}</Label>
    <ArtSprite art={right} x={index===2?526:771} y={secondY-41} w={218} h={150}/>
    <Label x={index===2?635:880} y={secondY+145} size={25}>{rightName}</Label>
    <Trail points={[[299,firstY+41],[index===2?518:754,secondY+41]]} p={index===2?Math.min(1,2*p):p} color={teal}/>
    {index===2&&<><ArtSprite art="dataCenter" x={850} y={125} w={175} h={100}/><Label x={938} y={287}>互联网服务</Label>
      {p>=.5&&<Trail points={[[745,secondY+41],[849,178]]} p={2*p-1} color={blue}/>}</>}
    <Label x={540} y={352} size={24} color={teal}>{index===0?'先把消息送到本地接入设备':index===1?'上行：从专用终端到卫星':'本例路径：由地面网关接入地面互联网'}</Label>
  </>;
}

const custom: Record<string,ComponentType<BeatProps>>={
    'twisted/wiring':WireOrder, 'fiber/sea-structure':SeaCrossSection,
    'fiber/global-map':OceanTrip, 'fiber/signal':PulseReadout, 'encoding/rates':SymbolCards, 'multiplex/tdm':TimeSlots,
    'twisted/signal':Differential, 'twisted/tester':Tester, 'multiplex/cdm':CodeCards,
    'multiplex/fdm':FrequencyBand, 'radio/propagation':RadioDistance,
};

export function PhysicalFocus({lessonKey,index,p}: FocusProps) {
  const [group,id]=lessonKey.split('/');
  const props={index,p:Math.max(0,Math.min(1,p))};
  const Custom=custom[lessonKey], Renderer=illustrators[group], selected=shots[lessonKey];
  let drawing;
  if (Custom) drawing=<Custom {...props}/>;
  else if (lessonKey==='radio/starlink'||lessonKey==='radio/aviation') drawing=<SatelliteHop lessonKey={lessonKey} {...props}/>;
  else if (lessonKey==='radio/satellite' && index===0) drawing=<SatellitePower {...props}/>;
  else if (lessonKey==='delay/transmission' && index===0) drawing=<SendingQueueIntro {...props}/>;
  else if (lessonKey==='communication/skew' && index===1) drawing=<SampleNow {...props}/>;
  else if (selected && Renderer) {
    let step=selected[index], progress=props.p;
    // Make both turns of a walkie-talkie conversation visible in one short shot.
    if (lessonKey==='communication/directions' && index===1) {
      step=progress<.5?1:2;
      progress=progress===1?1:(progress*2)%1;
    }
    drawing=<Renderer id={id} step={step} p={progress}/>;
  } else return null;
  return <svg data-physical-focus={lessonKey} width="100%" viewBox="0 0 1080 407"
    style={{display:'block',maxHeight:380}} role="img" aria-label="本幕物理过程示意">
    {drawing}
  </svg>;
}
