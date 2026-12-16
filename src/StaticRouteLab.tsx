import {useMemo,useState} from 'react';
import {useSignalClock} from './EncodingControls';
import {STATIC_DEFAULT,STATIC_PHASES,STATIC_ROUTES,staticExchange,staticFrame,staticPreset,staticCaption} from './staticRouteModel';
import type {StaticConfig,StaticPreset,StaticRouteId} from './staticRouteModel';
import {StaticRouteDiagram} from './StaticRouteScene';
import StaticRouteNotes from './StaticRouteNotes';
const presets:[StaticPreset,string][]=[['direct','只有直连记录'],['outbound','只配去程'],['edge-return','R3 缺回程'],['middle-return','R2 缺回程'],['complete','去程回程齐全']];
export default function StaticRouteLab(){
 const [config,setConfig]=useState<StaticConfig>(STATIC_DEFAULT),[preset,setPreset]=useState<StaticPreset|null>('complete'),run=useMemo(()=>staticExchange(config),[config]),clock=useSignalClock(32);
 const phase=Math.min(7,Math.floor(clock.position/4)),p=clock.position>=32?1:Math.min(1,(clock.position/4-phase)/.94),frame=staticFrame(run,phase,p);
 function choose(id:StaticPreset){setConfig(staticPreset(id));setPreset(id);clock.reset();}
 return <>
  <div className="route-presets" role="group" aria-label="静态路由往返预设">{presets.map(([id,label])=><button key={id} aria-pressed={preset===id} className={preset===id?'selected':''} onClick={()=>choose(id)}>{label}</button>)}</div>
  <section className="static-config" aria-label="逐条配置静态路由"><div><h2>亲自补一块指路牌</h2><p>切换后从头重放；勾选表示本设备已配置该记录。接口、ARP 和端点应答预设正常。</p></div><div className="static-route-options">{STATIC_ROUTES.map(row=><label key={row.id} className={row.id.endsWith('out')?'outbound':'inbound'}><input type="checkbox" aria-label={row.owner+(row.id.endsWith('out')?' 去 B 网段':' 回 A 网段')} checked={config[row.id as StaticRouteId]} onChange={e=>{setConfig(c=>({...c,[row.id]:e.target.checked}));setPreset(null);clock.reset();}}/><span><strong>{row.owner+(row.id.endsWith('out')?' · 去 B':' · 回 A')}</strong><small>{row.network+'/24 → '+row.via}</small></span></label>)}</div></section>
  <section className="experiment route-experiment"><div className="experiment-heading"><h2>绿色跟请求，金色跟回复</h2><span>{phase+1} / 8 步</span></div><div className="static-diagram-scroll"><svg viewBox="0 0 1080 407" role="img" aria-label={'静态路由往返过程，第 '+(phase+1)+' 步：'+STATIC_PHASES[phase]}><StaticRouteDiagram run={run} phase={phase} p={p}/></svg></div>
   <div className={'route-result '+(frame.stoppedAt?'is-warning':'')} aria-live="polite"><strong>{STATIC_PHASES[phase]}</strong><p>{staticCaption(run,phase)}</p></div>
   <div className="static-status" aria-label="本轮已经发生的状态"><span>A 发出请求：<strong>{phase>=2||phase===1&&p>=1?'已交给 R1':'尚未完成'}</strong></span><span>B 收到请求：<strong>{frame.requestAtB?'已收到':'尚未收到'}</strong></span><span>B 生成回复：<strong>{frame.replyCreated?'已生成':'尚未生成'}</strong></span><span>A 收到回复：<strong>{frame.replyAtA?'已收到':'尚未收到'}</strong></span></div>
   <div className="arp-controls"><button className="primary" onClick={clock.toggle}>{clock.running?'暂停过程':'播放过程'}</button><button disabled={phase===7} onClick={()=>clock.seek(Math.min(32,Math.floor(clock.position/4+1)*4))}>下一步 →</button><button onClick={clock.reset}>重新开始</button><label>速度<select aria-label="静态路由动画速度" value={clock.speed} onChange={e=>clock.setSpeed(+e.target.value)}><option value=".65">慢一点</option><option value="1">正常</option><option value="1.4">快一点</option></select></label></div>
   <nav className="route-stage-track" aria-label="静态路由往返步骤">{STATIC_PHASES.map((title,i)=><button key={title} aria-current={phase===i?'step':undefined} className={phase===i?'selected':''} onClick={()=>clock.seek(i*4+3.999)}><span>{i+1}</span>{title}</button>)}</nav>
  </section>
  <details className="route-calculation static-paths"><summary>展开预测：本轮完整路径与各设备的表</summary><p>这里是根据当前配置提前算出的整轮结论；上方状态条只在播放到相应阶段后揭示已发生的接收。</p><div className="static-path-pair"><p><strong>去程：</strong>{run.outbound.nodes.join(' → ')}{!run.outbound.delivered?' · 停在 '+run.outbound.stoppedAt:''}</p><p><strong>回程：</strong>{run.inbound?run.inbound.nodes.join(' → ')+(!run.inbound.delivered?' · 停在 '+run.inbound.stoppedAt:''):'未生成 Echo Reply'}</p></div><p className="static-verdict">{run.reason}</p><div className="static-table-grid">{Object.entries(run.tables).map(([owner,entries])=><div key={owner}><h3>{owner+' 的教学表（节选）'}</h3><div className="route-table-scroll"><table><thead><tr><th>类型 / 网络</th><th>下一跳 / 出口</th><th>状态</th></tr></thead><tbody>{entries.map(row=><tr key={row.id}><td>{row.kind+' '+row.network+'/'+row.prefix}</td><td>{row.via+' · '+row.port}</td><td>{row.enabled?'参与查找':'未配置'}</td></tr>)}</tbody></table></div></div>)}</div><p>本机 /32 记录未画出，目的均为两个 LAN 的远端普通主机；没有默认路由或其他备用路径。</p></details>
  <StaticRouteNotes/>
 </>;
}
