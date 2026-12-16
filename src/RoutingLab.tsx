import {useMemo,useState} from 'react';
import {useSignalClock} from './EncodingControls';
import {ROUTING_DEFAULT,ROUTING_PHASES,routingLesson,routingPreset,routePhaseCaption} from './routingModel';
import type {RoutingConfig,RoutingPreset,RouteId} from './routingModel';
import {RoutingDiagram} from './RoutingScene';
import RoutingNotes from './RoutingNotes';
const presets:[RoutingPreset,string][]=[['specific','三条都匹配：选 /24'],['summary','只落在 /16'],['default','使用默认路由'],['fallback','移除 /24，再比较'],['none','没有默认路由']];
export default function RoutingLab(){
 const [config,setConfig]=useState<RoutingConfig>(ROUTING_DEFAULT),[draft,setDraft]=useState(ROUTING_DEFAULT.destination),[preset,setPreset]=useState<RoutingPreset|null>('specific'),result=useMemo(()=>routingLesson(config),[config]),clock=useSignalClock(32);
 const phase=Math.min(7,Math.floor(clock.position/4)),p=clock.position>=32?1:clock.position/4-phase;
 function choose(id:RoutingPreset){const next=routingPreset(id);setConfig(next);setDraft(next.destination);setPreset(id);clock.reset();}
 return <>
  <div className="route-presets" role="group" aria-label="路由查表实验预设">{presets.map(([id,label])=><button key={id} aria-pressed={preset===id} className={preset===id?'selected':''} onClick={()=>choose(id)}>{label}</button>)}</div>
  <section className="route-inputs"><form onSubmit={e=>{e.preventDefault();setConfig(c=>({...c,destination:draft.trim()}));setPreset(null);clock.reset();}}><label htmlFor="route-destination">最终目的 IPv4 地址</label><div><input id="route-destination" aria-label="路由查表的目的 IP" value={draft} onChange={e=>setDraft(e.target.value)} autoComplete="off" spellCheck={false} inputMode="decimal"/><button type="submit" className="primary">应用目的地址</button></div></form><fieldset><legend>哪些条目仍在本轮可用表中？</legend>{result.rows.map(row=><label key={row.id}><input type="checkbox" checked={row.enabled} onChange={e=>{setConfig(c=>({...c,enabled:{...c.enabled,[row.id as RouteId]:e.target.checked}}));setPreset(null);clock.reset();}}/>{row.network+'/'+row.prefix}</label>)}</fieldset><p>勾选只改变这一条表项是否参与比较，不代表物理接口断线。省略了本机与直连记录，邻居链路预先就绪。</p></section>
  <section className="experiment route-experiment"><div className="experiment-heading"><h2>先收集匹配，再比较谁最具体</h2><span>{phase+1} / 8 步</span></div><div className="route-diagram-scroll"><svg viewBox="0 0 1080 407" role="img" aria-label={'路由查表：目的 '+config.destination+'，'+(result.selected?'选中 '+result.selected.network+'/'+result.selected.prefix:result.reason)}><RoutingDiagram result={result} phase={phase} p={phase===7?1:p}/></svg></div><div className={'route-result '+(result.status==='matched'?'':'is-warning')} aria-live="polite"><strong>{ROUTING_PHASES[phase]}</strong><p>{routePhaseCaption(result,phase)}</p><span>{result.selected?'本轮最终选中：'+result.selected.network+'/'+result.selected.prefix+' → '+result.selected.via+' / '+result.selected.port:result.reason}</span></div>
   <div className="arp-controls"><button className="primary" disabled={result.status==='invalid'||result.status==='outside'} onClick={clock.toggle}>{clock.running?'暂停过程':'播放过程'}</button><button onClick={()=>clock.seek(Math.min(32,Math.floor(clock.position/4+1)*4))} disabled={phase===7}>下一步 →</button><button onClick={clock.reset}>重新开始</button><label>速度<select aria-label="路由动画速度" value={clock.speed} onChange={e=>clock.setSpeed(+e.target.value)}><option value=".65">慢一点</option><option value="1">正常</option><option value="1.4">快一点</option></select></label></div>
   <nav className="route-stage-track" aria-label="路由查表过程步骤">{ROUTING_PHASES.map((title,i)=><button key={title} aria-current={phase===i?'step':undefined} className={phase===i?'selected':''} onClick={()=>clock.seek(i*4+3.999)}><span>{i+1}</span>{title}</button>)}</nav>
  </section>
  <details className="route-calculation"><summary>展开核对：每条记录用自己的掩码</summary><div className="route-table-scroll"><table><thead><tr><th>目的网络 / 前缀</th><th>目的 IP 按本条掩码求得</th><th>本轮比较</th><th>下一跳 / 出口</th></tr></thead><tbody>{result.rows.map(row=><tr key={row.id} className={result.selected?.id===row.id?'chosen':''}><td>{row.network+'/'+row.prefix}</td><td>{row.masked??'输入无效'}</td><td>{result.status==='outside'?'本页略过':!row.enabled?'已移除':row.matches?'匹配':'不匹配'}</td><td>{row.via+' / '+row.port}</td></tr>)}</tbody></table></div></details>
  <RoutingNotes/>
 </>;
}
