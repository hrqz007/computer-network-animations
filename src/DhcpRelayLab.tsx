import {useMemo,useState} from 'react';
import {useSignalClock} from './EncodingControls';
import {dhcpRelayFrame,dhcpRelayRun,RELAY_PRESETS} from './dhcpRelayModel';
import type {RelayPreset} from './dhcpRelayModel';
import {DhcpRelayDiagram} from './DhcpRelayScene';
import DhcpRelayNotes from './DhcpRelayNotes';
import ClassroomQuiz from './ClassroomQuiz';
export default function DhcpRelayLab(){
 const [preset,setPreset]=useState<RelayPreset>('story'),[index,setIndex]=useState(0),clock=useSignalClock(4),run=useMemo(()=>dhcpRelayRun(preset),[preset]),f=dhcpRelayFrame(run,index,clock.position/4);
 function change(p:RelayPreset){setPreset(p);setIndex(0);clock.reset();}function go(i:number){setIndex(i);clock.reset();}
 const chapters=run.steps.filter((s,i)=>!i||s.chapter!==run.steps[i-1].chapter);
 return <div className="relay-lab"><section className="relay-notes"><h2>先预测：两班都能领到地址吗？</h2><div className="route-presets" role="group" aria-label="DHCP 中继实验场景">{RELAY_PRESETS.map(([id,name])=><button key={id} aria-pressed={preset===id} className={preset===id?'selected':''} onClick={()=>change(id)}>{name}</button>)}</div><p>每个场景独立重置租约。先预测故障停在哪封信，再播放验证；“看本步结果”只完成当前步骤。可以直接跳到小白的章节，对比两个 VLAN。</p></section>
 <section className="experiment"><div className="experiment-heading"><h2>{f.step.title}</h2><span>{index+1} / {run.steps.length} 步</span></div><div className="relay-diagram-scroll"><svg viewBox="0 0 1200 790" role="img" aria-label={f.step.title}><DhcpRelayDiagram run={run} index={index} p={clock.position/4}/></svg></div><p className="relay-scroll-hint">小屏幕可左右滑动舞台。实线表示接入关系，移动信件表示本次逻辑投递；广播只复制到本 VLAN 的成员。</p><div className="route-result" aria-live="polite"><strong>{f.step.title}</strong><p>{f.step.body}</p><small>{f.step.cue}</small><p data-relay-status>{f.state.status}</p></div>
 <div className="arp-controls"><button disabled={!index} onClick={()=>go(index-1)}>← 上一步</button><button className="primary" onClick={clock.toggle}>{clock.running?'暂停过程':clock.position>=4?'重播本步':'播放过程'}</button><button disabled={index===run.steps.length-1} onClick={()=>go(index+1)}>下一步 →</button><button onClick={clock.reset}>重看这一步</button><button onClick={()=>clock.seek(4)}>看本步结果</button><button onClick={()=>go(0)}>重新开始</button><label>速度 <select aria-label="DHCP 中继动画速度" value={clock.speed} onChange={e=>clock.setSpeed(+e.target.value)}><option value=".5">慢一点</option><option value="1">正常</option><option value="1.5">快一点</option></select></label></div>
 <label className="relay-timeline">本步进度<input type="range" aria-label="DHCP 中继本步进度" min="0" max="4" step=".01" value={clock.position} onChange={e=>clock.seek(+e.target.value)}/><span>{Math.round(clock.position*25)}%</span></label>
 <div className="handshake-jumps" role="group" aria-label="DHCP 中继章节">{chapters.map(s=><button key={s.key} onClick={()=>go(run.steps.indexOf(s))}>{s.chapter}</button>)}</div><nav className="ports-stages" aria-label="DHCP 中继实验步骤">{run.steps.map((s,i)=><button key={s.key} data-relay-step={s.key} aria-current={i===index?'step':undefined} className={i===index?'selected':''} onClick={()=>go(i)}><span>{i+1}</span>{s.title}</button>)}</nav></section><DhcpRelayNotes/><details className="relay-notes"><summary>课堂提问 · 16 题（含解析）</summary><ClassroomQuiz lessonKey="dhcp/relay"/></details></div>;
}
