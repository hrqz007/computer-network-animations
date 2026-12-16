import {useMemo,useState} from 'react';
import {useSignalClock} from './EncodingControls';
import {ArpDiagram} from './ArpScene';
import {ARP_DEFAULT,arpExchange,arpSnapshot} from './arpModel';
import type {ArpConfig,ArpTarget,ArpCache} from './arpModel';
import ArpNotes from './ArpNotes';
export default function ArpLab(){
 const [config,setConfig]=useState<ArpConfig>(ARP_DEFAULT),run=useMemo(()=>arpExchange(config),[config]),clock=useSignalClock(run.steps.length*4);
 const index=Math.min(run.steps.length-1,Math.floor(clock.position/4)),p=clock.position>=clock.units?1:clock.position/4-index,state=arpSnapshot(run,index,p);
 function change(next:ArpConfig){setConfig(next);clock.reset();}
 const frame=state.frame;
 return <>
  <section className="arp-setup" aria-label="ARP 实验条件"><label>先选发送对象<select aria-label="ARP 发送对象" value={config.target} onChange={e=>change({...config,target:e.target.value as ArpTarget})}><option value="local">同网：小白 B · 192.168.1.3</option><option value="remote">异网：服务器 · 192.168.2.8</option></select></label><label>A 的下一跳缓存<select aria-label="ARP 缓存状态" value={config.cache} onChange={e=>change({...config,cache:e.target.value as ArpCache})}><option value="empty">空表：第一次询问</option><option value="valid">已有有效记录：直接使用</option><option value="expired">记录已过期：重新询问</option></select></label><label>被询问的下一跳<select aria-label="ARP 目标设备状态" value={config.responderOnline?'online':'offline'} onChange={e=>change({...config,responderOnline:e.target.value==='online'})}><option value="online">在线，可以回答</option><option value="offline">离线，观察会发生什么</option></select></label></section>
  <div className="arp-focus-strip"><span>最终目的 IP <strong>{run.destination}</strong></span><span>本地要找谁 <strong>{run.nextHopIp}</strong></span><span>{config.target==='local'?'同网 → 找 B 的 MAC':'异网 → 找 G 的 MAC'}</span></div>
  <div className="arp-lab-layout"><section className="experiment arp-lab-stage"><div className="experiment-heading"><h2>一问一答，找到下一站</h2><span>{index+1} / {run.steps.length} 步</span></div><div className="arp-diagram-scroll"><svg viewBox="0 0 1080 407" role="img" aria-label={'ARP 实验：'+state.step.title+'；最终目的 IP '+run.destination+'，下一跳 '+run.nextHopIp}><ArpDiagram run={run} index={index} p={p}/></svg></div><div className="arp-live-caption" aria-live="polite"><strong>{state.step.title}</strong><p>{state.step.body}</p></div>
   <div className="arp-controls"><button className="primary" onClick={clock.toggle}>{clock.running?'暂停过程':'播放过程'}</button><button onClick={()=>clock.seek(Math.min(clock.units,Math.floor(clock.position/4+1)*4))} disabled={index===run.steps.length-1}>下一步 →</button><button onClick={clock.reset}>重新开始</button><label>速度<select aria-label="ARP 动画速度" value={clock.speed} onChange={e=>clock.setSpeed(+e.target.value)}><option value=".65">慢一点</option><option value="1">正常</option><option value="1.4">快一点</option></select></label></div>
   <nav className="arp-stage-track" aria-label="ARP 过程步骤">{run.steps.map((step,i)=><button key={step.phase} aria-current={i===index?'step':undefined} className={i===index?'selected':''} onClick={()=>clock.seek(Math.min(clock.units,i*4+3.999))}><span>{i+1}</span>{step.title}</button>)}</nav><p className="hint">点击步骤看该步结束的状态；“播放过程”可观察信封沿真实连接逐段移动。小屏可左右滑动完整拓扑。</p>
  </section><aside className="inspector arp-inspector"><h2>小安电脑里的通讯录</h2><p>ARP 表在主机里，记录 IP → MAC。这里仅展示本次下一跳。</p><table className="arp-cache-table"><thead><tr><th>IP 地址</th><th>MAC 地址</th></tr></thead><tbody><tr className={state.learned?'learned':''}><td>{state.cacheIp??(config.cache==='expired'?run.nextHopIp:'暂无')}</td><td>{state.cacheMac??(config.cache==='expired'?'旧记录已失效':'等待应答后写入')}</td></tr></tbody></table><p className="arp-cache-state" role="status">{state.learned?'有效记录 · 可以用于本地封装':config.cache==='expired'?'过期记录不可直接使用':'尚无可用映射'}</p>
   <button className="arp-resend" disabled={!state.learned} onClick={()=>change({...config,cache:'valid'})}>保留缓存，再发送一次</button><button onClick={()=>change({...config,cache:'empty'})}>清空缓存，重新观察</button>
   <details className="arp-fields"><summary>展开看看：帧里写了什么？</summary>{frame?<dl><dt>当前内容</dt><dd>{frame.kind==='request'?'ARP Request':frame.kind==='reply'?'ARP Reply':'IPv4 数据报'}</dd><dt>以太网类型</dt><dd>{frame.etherType}</dd><dt>源 MAC</dt><dd>{frame.sourceMac}</dd><dt>帧的目的 MAC</dt><dd>{frame.destinationMac}</dd><dt>{frame.kind==='ipv4'?'数据报的目的 IP':'ARP 目标 IP'}</dt><dd>{frame.targetIp}</dd>{frame.kind==='request'&&<><dt>报文内目标硬件地址</dt><dd>{frame.targetHardware}（未知）</dd></>}</dl>:<p>此步没有帧在链路上传输。</p>}</details>
   <p className="arp-warning">{state.timedOut?'解析失败，本次没有 IP 数据帧发出。':!config.responderOnline&&run.hit?'有效缓存仍会用于发送尝试，但下一跳离线，不能认为已经交付。':config.target==='remote'?'ARP 广播只在本 VLAN 内；网关不会把这份询问广播到远端网络。':'同网发送直接找 B，默认网关不用替 B 回答。'}</p>
  </aside></div><ArpNotes/>
 </>;
}
