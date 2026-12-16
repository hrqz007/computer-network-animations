import {memo} from 'react';
import {ArtSprite} from './StoryArt';
import {Label,mix} from './StoryVisuals';
import type {SceneProps} from './StoryVisuals';
import {endpointText} from './natModel';
import {DYNAMIC_NAT_DEFAULT,POOL_CLIENT_IP,dynamicNatRun,dynamicNatFrame} from './dynamicNatModel';
import type {DynamicNatRun,PoolNode} from './dynamicNatModel';
const XY:Record<PoolNode,[number,number]>={A:[75,90],B:[75,210],C:[75,330],S1:[264,220],R1:[500,220],ISP:[746,220],Server:[994,220]};
function along(path:PoolNode[],p:number):[number,number]{
 if(path.length===1||p>=1)return XY[path[path.length-1]];
 const scaled=Math.max(0,p)*(path.length-1),i=Math.floor(scaled),a=XY[path[i]],b=XY[path[i+1]];
 return [mix(a[0],b[0],scaled-i),mix(a[1],b[1],scaled-i)];
}
const colors={A:'#598b6b',B:'#b09150',C:'#668da9'};
export const DynamicNatDiagram=memo(function DynamicNatDiagram({run,phase,p}:{run:DynamicNatRun;phase:number;p:number}){
 const frame=dynamicNatFrame(run,phase,p),header=frame.header,point=frame.path.length?along(frame.path,frame.motionProgress):null;
 const focus=phase===3?'A':phase===6?'B':phase===9||phase===14?'C':null;
 const allocation=phase===3?run.a:phase===6?run.b:phase===9?run.firstC:phase===14?run.retryC:null;
 const transfer=allocation?.binding&&allocation.reason==='allocated'&&frame.progress<.55?{kind:'allocate',ip:allocation.binding.outside,t:frame.progress/.55}:phase===12&&run.config.releaseA&&frame.progress<1?{kind:'release',ip:run.a.binding!.outside,t:frame.progress}:null;
 const slotCenter=transfer?310+(run.pool.indexOf(transfer.ip as typeof run.pool[number])+.5)*(728/run.pool.length)-4.5:0;
 const cardPoint=transfer?(transfer.kind==='allocate'?[mix(slotCenter,500,transfer.t),mix(367,145,transfer.t)]:[mix(500,slotCenter,transfer.t),mix(145,367,transfer.t)]):null;
 return <>
  <rect x="12" y="10" width="1056" height="389" rx="22" fill="#f5f5e9"/><rect x="20" y="19" width="390" height="372" rx="17" fill="#e8efdd"/><rect x="427" y="19" width="633" height="372" rx="17" fill="#f7f0dc"/>
  <rect x="286" y="25" width="759" height="92" rx="13" fill="#fffdf5" stroke="#d5dfc7"/><Label x={306} y={46} anchor="start" size={12} color="#89936e">{header?(frame.direction==='outbound'?frame.client+' 的请求 · 当前端点':'给 '+frame.client+' 的回包 · 当前端点'):'地址池中的卡片，只代表报文的外部地址'}</Label>
  {header?<><Label x={307} y={70} anchor="start" size={11} color="#8b9474">源 IP : TCP 端口</Label><Label x={307} y={98} anchor="start" size={18} color={header.source.ip.startsWith('192.0.2.')?'#ab8742':'#4f835f'}>{endpointText(header.source)}</Label><Label x={680} y={96} size={26} color="#8fa276">→</Label><Label x={739} y={70} anchor="start" size={11} color="#8b9474">目的 IP : TCP 端口</Label><Label x={739} y={98} anchor="start" size={18} color={header.destination.ip.startsWith('192.168.')?'#4f835f':'#ab8742'}>{endpointText(header.destination)}</Label></>:<><Label x={307} y={79} anchor="start" size={19} color="#4b7f57">{phase===12?(frame.released?'A 的旧映射已释放，地址回到空闲池':'A 的记录尚未释放，不能提前分配给别人'):'每个有效内部映射，占用一个完整外部 IP'}</Label><Label x={307} y={101} anchor="start" size={12} color="#8e946f">{phase===12?'跳过等待：不对应真实设备的超时秒数':'本节不启用 overload；动态 NAT 地址池不是 DHCP 地址池'}</Label></>}
  <g fill="none" stroke="#b3c7a7" strokeWidth="5" strokeLinejoin="round"><path d="M75 90L264 220H994"/><path d="M75 210L264 220"/><path d="M75 330L264 220"/></g>
  {(['A','B','C'] as const).map(client=>{const y=XY[client][1],binding=frame.table.find(row=>row.client===client);return <g key={client} data-pool-client={client}><ArtSprite art="laptop" x={27} y={y-38} w={96} h={73}/><Label x={75} y={y+48} size={15} color={colors[client]}>{client+(binding?' · 已有映射':' · 私有网卡')}</Label><Label x={75} y={y+65} size={10}>{POOL_CLIENT_IP[client]}</Label></g>;})}
  <ArtSprite art="switch" x={197} y={173} w={134} h={95}/><Label x={264} y={286} size={17}>交换机 S1</Label><Label x={264} y={305} size={11}>不做 NAT</Label>
  <circle cx="500" cy="219" r={67+(focus?Math.sin(frame.progress*Math.PI)*5:0)} fill="#d8e5cd" opacity=".7"/><ArtSprite art="networkRouter" x={434} y={162} w={132} h={111}/><Label x={500} y={286} size={17}>R1 · 动态 NAT</Label><Label x={500} y={305} size={11}>WAN 198.51.100.2 · 无 overload</Label>
  <Label x={383} y={181} size={11} color="#7e9368">inside</Label><Label x={620} y={181} size={11} color="#a78c50">outside</Label>
  <ArtSprite art="networkRouter" x={680} y={174} w={132} h={93}/><Label x={746} y={286} size={17}>ISP 路由器</Label><Label x={746} y={305} size={11}>有返回地址池的路由</Label>
  <ArtSprite art="server" x={949} y={164} w={90} h={108}/><Label x={994} y={286} size={17}>外部服务器</Label><Label x={994} y={305} size={11}>203.0.113.80:80</Label>
  {point&&<g data-dynamic-nat-packet={frame.direction} data-client={frame.client} transform={'translate('+point[0]+' '+point[1]+')'}><circle r="29" fill={colors[frame.client]} opacity=".23"/><ArtSprite art={frame.direction==='outbound'?'parcel':'envelope'} x={-24} y={-24} w={48} h={48}/><rect x="-38" y="-45" width="76" height="22" rx="8" fill={colors[frame.client]}/><Label x={0} y={-29} size={12} color="white">{frame.client+(frame.direction==='outbound'?' 请求':' 回包')}</Label></g>}
  {frame.blocked&&<g data-dynamic-nat-blocked={frame.blocked}><circle cx="500" cy="220" r="74" fill="none" stroke="#be8b65" strokeWidth="3" strokeDasharray="7 6"/><rect x="389" y="128" width="510" height="30" rx="9" fill="#f1dfc6"/><Label x={644} y={149} size={14} color="#a17546">{frame.blocked+' 没有可用转换地址 · 这次访问尚未完成'}</Label></g>}
  <Label x={310} y={337} anchor="start" size={13} color="#7e936b">{'R1 地址池 · 空闲 '+frame.free.length+' / '+run.pool.length}</Label><Label x={1035} y={337} anchor="end" size={11} color="#93966f">一张卡 = 一个完整 IP；电脑网卡不改</Label>
  {run.pool.map((ip,i)=>{const width=728/run.pool.length-9,x=310+i*(width+9),binding=frame.table.find(row=>row.outside===ip),active=focus&&binding?.client===focus;return <g key={ip} data-dynamic-nat-slot={ip} data-owner={binding?.client??'free'}><rect x={x} y="346" width={width} height="43" rx="10" fill={binding?'#e4ecd8':'#fffdf4'} stroke={active?'#5d9570':binding?'#c2d0b0':'#c4d4ba'} strokeWidth={active?2:1}/><Label x={x+13} y={365} anchor="start" size={15} color={binding?colors[binding.client]:'#7f9870'}>{ip}</Label><Label x={x+13} y={381} anchor="start" size={11} color="#83916e">{binding?'使用中 → '+binding.client+' · '+binding.inside:'空闲 · 可以分配'}</Label></g>;})}
  {transfer&&cardPoint&&<g data-pool-transfer={transfer.kind} transform={'translate('+cardPoint[0]+' '+cardPoint[1]+')'}><rect x="-88" y="-21" width="176" height="43" rx="10" fill="#fff9df" stroke="#9eb789" strokeWidth="2"/><Label x={0} y={-3} size={14} color="#4d805d">{transfer.ip}</Label><Label x={0} y={13} size={11} color="#9c8950">{transfer.kind==='allocate'?'分配完整地址 → '+focus:'释放后归还空闲池'}</Label></g>}
 </>;
});
const normal=dynamicNatRun(DYNAMIC_NAT_DEFAULT);
export default function DynamicNatStoryScene({step,p}:SceneProps){return <DynamicNatDiagram run={normal} phase={step} p={p}/>;}
