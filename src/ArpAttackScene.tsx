import {memo} from 'react';
import {ArtSprite} from './StoryArt';
import {Label,mix,part} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {ARP_HOSTS} from './arpModel';
import {ATTACK_DEFAULT,arpAttack,attackSnapshot} from './arpAttackModel';
import type {AttackNode,AttackRun} from './arpAttackModel';
type Point=[number,number];
const pos:Record<AttackNode,Point>={A:[142,196],S:[445,196],M:[445,317],G:[787,196]};
function along(nodes:AttackNode[],p:number):Point{if(nodes.length<2)return pos[nodes[0]??'S'];const t=Math.min(.999999,Math.max(0,p))*(nodes.length-1),i=Math.floor(t),a=pos[nodes[i]],b=pos[nodes[i+1]];return [mix(a[0],b[0],t-i),mix(a[1],b[1],t-i)];}
function Letter({nodes,p,tone,text}:{nodes:AttackNode[];p:number;tone:string;text:string}){const [x,y]=along(nodes,p);return <g transform={'translate('+x+' '+y+')'} data-spoof-packet={text}><circle r={24+3*Math.sin(p*Math.PI*2)} fill={tone} opacity=".15"/><ArtSprite art="envelope" x={-24} y={-20} w={48} h={40}/><rect x="-45" y="-36" width="90" height="21" rx="8" fill={tone}/><Label x={0} y={-21} size={12} color="white">{text}</Label></g>;}
function CacheCard({x,title,ip,mac,wrong}:{x:number;title:string;ip:string;mac:string;wrong:boolean}){return <g><rect x={x} y="79" width="285" height="61" rx="13" fill={wrong?'#f9dedb':'#e4eee2'} stroke={wrong?'#cb796f':'#b6cdb6'} strokeWidth={wrong?2:1}/><Label x={x+142} y={101} size={14} color="#58735b">{title}</Label><Label x={x+142} y={126} size={17} color={wrong?'#b44f54':'#3a785b'}>{ip+' → …:'+mac.slice(-2)+(wrong?'  ⚠':'  ✓')}</Label></g>;}
export const AttackDiagram=memo(function AttackDiagram({run,phase,p}:{run:AttackRun;phase:number;p:number}){
 const state=attackSnapshot(run,phase,p),attempted=run.claims.length>0,red='#b95465',green='#398169',blue='#497fa0';
 const outbound:AttackNode[]=run.poisonedA?['A','S','M']:['A','S','G'];
 return <>
  <rect x="15" y="13" width="1050" height="390" rx="22" fill="#f4f5e9"/><rect x="25" y="20" width="1030" height="47" rx="15" fill="#e4ecde"/>
  <ArtSprite art="studentA" x={35} y={17} w={54} h={52}/><Label x={100} y={49} anchor="start" size={17}>同一 VLAN · A / S1 / G / M</Label><Label x={748} y={49} size={16}>真正的网关：.254 / MAC …:FE</Label>
  <rect x="28" y="72" width="869" height="303" rx="18" fill="#eef1e3"/>
  <g stroke="#afc1ac" strokeWidth="5" fill="none" strokeLinecap="round"><path d="M188 196H731"/><path d="M445 210V280"/></g>
  <path d="M851 196H905V133H952" fill="none" stroke="#b8c4b8" strokeWidth="3" strokeDasharray="7 6"/>
  <ArtSprite art="laptop" x={67} y={148} w={150} h={105}/><ArtSprite art="switch" x={374} y={150} w={143} h={91}/><ArtSprite art="networkRouter" x={718} y={150} w={143} h={91}/>
  <ArtSprite art="laptop" x={374} y={269} w={143} h={88}/><ArtSprite art="studentC" x={524} y={281} w={60} h={62}/>
  <ArtSprite art="server" x={945} y={85} w={79} h={96}/><Label x={984} y={205} size={15}>远端服务器</Label><Label x={984} y={228} size={13}>192.168.2.8</Label>
  <Label x={141} y={270} size={17}>小安 A · .1</Label><Label x={141} y={293} size={13}>真实 MAC …:01</Label><Label x={445} y={258} size={16}>交换机 S1</Label><Label x={787} y={269} size={17}>网关 G · .254</Label><Label x={787} y={291} size={13}>真实 MAC …:FE</Label>
  <rect x="334" y="349" width="222" height="24" rx="10" fill={attempted?'#f2dce2':'#e1e7e0'}/><Label x={445} y={367} size={14} color={red}>实验设备 M · .66 / …:66</Label>
  <CacheCard x={47} title="A 的 ARP 表：网关是谁？" ip=".254" mac={state.clientMac} wrong={state.aChanged}/>
  <CacheCard x={597} title="G 的 ARP 表：A 在哪里？" ip=".1" mac={state.gatewayMac} wrong={state.gChanged}/>
  {phase===0&&<Letter nodes={['A','S','G']} p={p} tone={green} text="正常请求"/>}
  {phase===1&&attempted&&<><rect x="345" y="82" width="234" height="54" rx="12" fill="#fae5df"/><Label x={462} y={104} size={14} color={red}>M 的假名片</Label><Label x={462} y={126} size={14} color={red}>“网关 .254 → 我的 …:66”</Label><Letter nodes={run.blocked?['M','S']:['M','S','A']} p={p} tone={red} text="伪造声明"/></>}
  {(phase===2||phase===3)&&state.aChanged&&<path d="M334 113H555" stroke={red} strokeWidth="2" strokeDasharray="5 6"/>}
  {phase===3&&<Letter nodes={outbound} p={p} tone={run.poisonedA?red:green} text={run.poisonedA?'目的 MAC …:66':'目的 MAC …:FE'}/>}
  {phase===4&&run.poisonedA&&(run.forwards?<Letter nodes={['M','S','G']} p={p} tone={blue} text="M 继续中转"/>:<g><path d="M424 304L465 344M465 304L424 344" stroke={red} strokeWidth="4"/><Label x={646} y={322} size={19} color={red}>M 丢弃 → G 收不到请求</Label></g>)}
  {phase===4&&!run.poisonedA&&<Letter nodes={['A','S','G']} p={p} tone={green} text="正常到网关"/>}
  {phase===5&&run.poisonedG&&run.delivered&&p<.42&&<Letter nodes={['M','S','G']} p={part(p,0,.42)} tone={red} text="冒充 A 的声明"/>}
  {phase===5&&run.delivered&&(!run.poisonedG||p>=.42)&&<Letter nodes={run.inbound} p={run.poisonedG?part(p,.42,1):p} tone={blue} text={run.poisonedG?'回程也经 M':'回程直接到 A'}/>}
  {phase===5&&!run.delivered&&<Label x={674} y={324} size={19} color={red}>请求被丢弃，本例无响应回程</Label>}
  {phase===6&&<g><rect x="602" y="303" width="426" height="60" rx="13" fill={run.config.encrypted?'#e3edf0':'#fae7d1'}/><Label x={815} y={325} size={15} color={run.config.encrypted?blue:'#9d6d37'}>{run.onPath?(run.config.encrypted?'HTTPS/TLS · 正确认证条件下':'未加密的 HTTP 教学消息'):'本例数据未经过 M'}</Label><Label x={815} y={350} size={16}>{state.content}</Label></g>}
  {(run.blocked&&(phase===1||phase===2||phase===7))&&<g><path d="M445 152l29 12v22q0 24-29 37q-29-13-29-37v-22Z" fill="#d7eddb" stroke={green} strokeWidth="2"/><Label x={445} y={191} size={16} color={green}>DAI</Label><Label x={635} y={320} size={17} color={green}>假映射在 S1 入口被拒绝</Label></g>}
  {phase===7&&!run.blocked&&<g><rect x="595" y="307" width="433" height="56" rx="12" fill="#f6e9d7"/><Label x={811} y={330} size={15}>核对实际接口、ARP 记录和信任边界</Label><Label x={811} y={352} size={14}>处理异常来源后，再安全恢复正确映射</Label></g>}
  <rect x="29" y="380" width="1022" height="19" rx="8" fill="#e1e9d8"/><Label x={540} y={394} size={12} color="#647a5c">{phase===7&&run.blocked?'防护对照从正确缓存重新开始 · DAI 不代表自动修复旧记录':'浏览器内虚构模型 · 无 NAT · 红色假声明 / 蓝色中转 / 绿色正常数据'}</Label>
 </>;
});
const storyAttack=arpAttack(ATTACK_DEFAULT),storyDefense=arpAttack({...ATTACK_DEFAULT,mode:'dai'});
export default function ArpAttackStoryScene({step,p}:SceneProps){return <AttackDiagram run={step===7?storyDefense:storyAttack} phase={step} p={p}/>;}
