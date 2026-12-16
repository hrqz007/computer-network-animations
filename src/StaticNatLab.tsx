import {useEffect,useMemo,useState} from 'react';
import {useSignalClock} from './EncodingControls';
import type {SignalClock} from './EncodingControls';
import {StaticNatDiagram} from './StaticNatScene';
import StaticNatNotes from './StaticNatNotes';
import {STATIC_NAT_DEFAULT,STATIC_NAT_PHASES,staticNatCaption,staticNatExchange,staticNatFrame,staticNatPreset} from './staticNatModel';
import type {StaticNatConfig,StaticNatPreset} from './staticNatModel';
const presets:[StaticNatPreset,string][]=[['normal','完整往返'],['no-isp-route','ISP 缺少公开地址路由'],['no-mapping','R1 没有静态映射'],['no-return-route','R1 缺少返回路由']];
const groups=[{title:'① 准备：认地址、写映射',start:0,end:2},{title:'② 请求：从外网进入内网',start:2,end:9},{title:'③ 回复：从内网返回外网',start:9,end:14}];
export default function StaticNatLab(){
 const [config,setConfig]=useState<StaticNatConfig>(STATIC_NAT_DEFAULT),[preset,setPreset]=useState<StaticNatPreset|null>('normal'),[stepMode,setStepMode]=useState(true),clock=useSignalClock(56),run=useMemo(()=>staticNatExchange(config),[config]);
 const phase=Math.min(13,Math.floor(clock.position/4)),p=clock.position>=56?1:Math.min(1,(clock.position-phase*4)/3.76),frame=staticNatFrame(run,phase,p);
 function change(next:Partial<StaticNatConfig>){setConfig(c=>({...c,...next}));setPreset(null);clock.reset();}
 function choose(id:StaticNatPreset){setConfig(staticNatPreset(id));setPreset(id);clock.reset();}
 return <>
  <div className="route-presets" role="group" aria-label="静态 NAT 对比预设">{presets.map(([id,label])=><button key={id} aria-pressed={preset===id} className={preset===id?'selected':''} onClick={()=>choose(id)}>{label}</button>)}</div>
  <section className="static-nat-conditions"><div><h2>三个条件，分别负责什么？</h2><p>公开地址 → 边界的路由、内外地址映射、边界 → 客户的返回路由。每次只拆掉一个条件，再重放观察。</p></div><fieldset><legend>本轮保留哪些条件？</legend>{([['ispRoute','ISP 有到公开服务地址的路由'],['mapping','R1 配置一对一静态映射'],['returnRoute','R1 有到外网客户的返回路由']] as const).map(([key,label])=><label key={key}><input type="checkbox" checked={config[key]} onChange={e=>change({[key]:e.target.checked})}/>{label}</label>)}</fieldset></section>
  <section className="experiment route-experiment static-nat-experiment"><div className="experiment-heading"><h2>请求进来改目的，回复出去改源</h2><span>{phase+1} / 14 步</span></div>
   <div className="nat-diagram-scroll"><svg viewBox="0 0 1080 407" role="img" aria-label={'静态 NAT 第 '+(phase+1)+' 步：'+STATIC_NAT_PHASES[phase]}><StaticNatDiagram run={run} phase={phase} p={p}/></svg></div>
   <div className={'route-result '+(frame.halted?'is-warning':'')} aria-live="polite"><strong>{STATIC_NAT_PHASES[phase]}</strong><p>{staticNatCaption(run,phase,p)}</p></div>
   <div className="nat-receipts static-nat-receipts"><span>请求到 R1：<strong>{frame.requestAtR1?'已到达':'尚未到达'}</strong></span><span>服务器收到请求：<strong>{frame.serverReceived?'已收到':'尚未收到'}</strong></span><span>回复回到 R1：<strong>{frame.replyAtR1?'已到达':'尚未到达'}</strong></span><span>外网电脑收到回复：<strong>{frame.delivered?'已收到':'尚未收到'}</strong></span></div>
   <StaticNatPlayback clock={clock} phase={phase} p={p} stepMode={stepMode} setStepMode={setStepMode}/>
   <div className="static-nat-stages">{groups.map(group=><div key={group.title}><h3>{group.title}</h3><nav aria-label={group.title}>{STATIC_NAT_PHASES.slice(group.start,group.end).map((title,i)=>{const index=group.start+i;return <button key={title} className={phase===index?'selected':''} aria-current={phase===index?'step':undefined} onClick={()=>clock.seek(index*4+3.999)}><span>{index+1}</span>{title}</button>;})}</nav></div>)}</div>
  </section>
  <section className="nat-table static-nat-table" aria-label="R1 当前静态 NAT 转换表"><div><h2>固定映射：先配置，后访问</h2><span>本表只展示一对一静态基础记录</span></div><div className="route-table-scroll"><table><thead><tr><th>Pro</th><th>Inside global · 内部全局</th><th>Inside local · 内部本地</th><th>Outside local</th><th>Outside global</th></tr></thead><tbody>{frame.mappingVisible?<tr data-static-nat-binding="server"><td>---</td><td>192.0.2.100</td><td>192.168.10.100</td><td>---</td><td>---</td></tr>:<tr><td colSpan={5}>{config.mapping?'先看第 2 步：管理员配置后，即使还没有访问也会有静态记录。':'本轮未配置一对一静态映射。'}</td></tr>}</tbody></table></div><p>“---”表示此基础静态记录未限定具体 TCP/UDP 端口与外部对端。用 HTTP 80 演示，不表示只允许 80；真实设备还可能显示流量相关的扩展记录。访问控制需单独配置。</p></section>
  <section className="static-nat-comparison" aria-label="两次改写对照"><h2>只记住这两次换标签</h2><div><article><small>请求 · outside → inside</small><h3>改目的 IP</h3><p>192.0.2.100 → 192.168.10.100</p><span>客户源 203.0.113.10:52000 保留；目的端口 80 保留</span></article><article><small>回复 · inside → outside</small><h3>改源 IP</h3><p>192.168.10.100 → 192.0.2.100</p><span>客户目的 203.0.113.10:52000 保留；源端口 80 保留</span></article></div></section>
  <StaticNatNotes/>
 </>;
}
function StaticNatPlayback({clock,phase,p,stepMode,setStepMode}:{clock:SignalClock;phase:number;p:number;stepMode:boolean;setStepMode:(value:boolean)=>void}){
 useEffect(()=>{if(stepMode&&clock.running&&p===1)clock.seek(phase*4+3.999);},[stepMode,clock.running,p,phase,clock.seek]);
 function play(){if(stepMode&&p===1)clock.seek(phase*4);clock.toggle();}
 return <div className="static-nat-playback"><div className="arp-controls"><button disabled={phase===0} onClick={()=>clock.seek(Math.max(0,phase-1)*4+3.999)}>← 上一步</button><button className="primary" onClick={play}>{clock.running?'暂停过程':stepMode&&p===1?'重播本步':'播放过程'}</button><button disabled={phase===13} onClick={()=>clock.seek((phase+1)*4)}>下一步 →</button><button onClick={()=>clock.seek(phase*4)}>重看这一步</button><button onClick={clock.reset}>重新开始</button><label>速度<select aria-label="静态 NAT 动画速度" value={clock.speed} onChange={e=>clock.setSpeed(+e.target.value)}><option value=".65">慢一点</option><option value="1">正常</option><option value="1.4">快一点</option></select></label></div><label className="static-nat-step-mode"><input type="checkbox" checked={stepMode} onChange={e=>{setStepMode(e.target.checked);clock.seek(phase*4);}}/>每步结束暂停，便于逐步讲解</label><p>默认每步动作完成就停住；点击“下一步”继续。下方任意步骤可直接查看完成状态，回看会恢复当时的地址与收件状态。</p></div>;
}
