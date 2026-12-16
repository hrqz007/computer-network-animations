import {useMemo,useState} from 'react';
import {useSignalClock} from './EncodingControls';
import {ARP_HOSTS} from './arpModel';
import {ATTACK_DEFAULT,ATTACK_PHASES,arpAttack,attackSnapshot,attackCaption} from './arpAttackModel';
import type {AttackMode} from './arpAttackModel';
import {AttackDiagram} from './ArpAttackScene';
import ArpAttackNotes from './ArpAttackNotes';
const presets:[AttackMode,string][]=[['normal','正常通信'],['oneway','只改 A 的记录'],['relay','双向中转'],['drop','丢弃导致断网'],['dai','DAI 防护对照']];
export default function ArpAttackLab(){
 const [config,setConfig]=useState(ATTACK_DEFAULT),run=useMemo(()=>arpAttack(config),[config]),clock=useSignalClock(32);
 const phase=Math.min(7,Math.floor(clock.position/4)),p=clock.position>=32?1:clock.position/4-phase,state=attackSnapshot(run,phase,p);
 function mode(value:AttackMode){setConfig(c=>({...c,mode:value}));clock.reset();}
 return <>
  <div className="attack-presets" role="group" aria-label="ARP 欺骗对照场景">{presets.map(([id,label])=><button key={id} aria-pressed={config.mode===id} className={config.mode===id?'selected':''} onClick={()=>mode(id)}>{label}</button>)}</div>
  <div className="attack-settings"><label>应用内容<select aria-label="ARP 欺骗实验的应用协议" value={config.encrypted?'tls':'http'} onChange={e=>{setConfig(c=>({...c,encrypted:e.target.value==='tls'}));clock.reset();}}><option value="tls">HTTPS / TLS · 正确认证</option><option value="http">未加密 HTTP · 虚构消息</option></select></label>{config.mode==='dai'&&<label className="attack-trust"><input type="checkbox" checked={config.attackerTrusted} onChange={e=>{setConfig(c=>({...c,attackerTrusted:e.target.checked}));clock.reset();}}/>故意把 M 接入口误设为 trusted，观察差别</label>}<p>切换场景从正确缓存重新开始；不会演示“开启 DAI 自动修好历史缓存”。</p></div>
  <div className="attack-main"><section className="experiment"><div className="experiment-heading"><h2>一张假名片，改变了哪条路？</h2><span>{phase+1} / 8 步</span></div><div className="arp-diagram-scroll"><svg viewBox="0 0 1080 407" role="img" aria-label={'ARP 欺骗实验：'+ATTACK_PHASES[phase]}><AttackDiagram run={run} phase={phase} p={p}/></svg></div><div className="arp-live-caption" aria-live="polite"><strong>{ATTACK_PHASES[phase]}</strong><p>{attackCaption(run,phase)}</p></div>
   <div className="arp-controls"><button className="primary" onClick={clock.toggle}>{clock.running?'暂停过程':'播放过程'}</button><button onClick={()=>clock.seek(Math.min(32,Math.floor(clock.position/4+1)*4))} disabled={phase===7}>下一步 →</button><button onClick={clock.reset}>重新开始</button><label>速度<select aria-label="ARP 欺骗动画速度" value={clock.speed} onChange={e=>clock.setSpeed(+e.target.value)}><option value=".65">慢一点</option><option value="1">正常</option><option value="1.4">快一点</option></select></label></div>
   <nav className="arp-stage-track" aria-label="ARP 欺骗过程步骤">{ATTACK_PHASES.map((title,i)=><button key={title} aria-current={phase===i?'step':undefined} className={phase===i?'selected':''} onClick={()=>clock.seek(i*4+3.999)}><span>{i+1}</span>{title}</button>)}</nav>
  </section><aside className="inspector attack-inspector"><h2>两张通讯录，分别核对</h2><div className={'attack-cache '+(state.aChanged?'wrong':'')}><h3>A 记下的网关</h3><p>192.168.1.254 →</p><strong>{state.clientMac}</strong><small>{state.aChanged?'错误：指向设备 M':'正确：指向网关 G'}</small></div><div className={'attack-cache '+(state.gChanged?'wrong':'')}><h3>G 记下的电脑 A</h3><p>192.168.1.1 →</p><strong>{state.gatewayMac}</strong><small>{state.gChanged?'错误：指向设备 M':'正确：指向电脑 A'}</small></div><p className="attack-real">核对真实 G 接口：<br/><code>{ARP_HOSTS.G.ip}</code><br/><code>{ARP_HOSTS.G.mac}</code><br/>假声明不会改写这里的真实接口配置。</p><details className="attack-route"><summary>本轮条件与完整路径结论</summary><dl><dt>去程（请求）</dt><dd>{run.outbound.join(' → ')}</dd><dt>回程（若请求已送到）</dt><dd>{run.inbound.length?run.inbound.join(' → '):'本例请求被丢弃，无服务器响应'}</dd><dt>最终目的 IP</dt><dd>{run.destinationIp}</dd><dt>M 能否看到应用明文</dt><dd>{run.onPath?(run.payloadReadable?'本例未加密消息可见':'正确 TLS 条件下不展示应用明文'):'本例数据未经过 M'}</dd></dl><p>这是所选条件完成后的结论；上方通讯录按当前步骤逐渐变化。S 代表交换机，中转时会再次经过 S。</p></details>
  </aside></div><ArpAttackNotes/>
 </>;
}
