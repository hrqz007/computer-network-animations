import {useEffect,useMemo,useState} from 'react';
import {useSignalClock} from './EncodingControls';
import {FTP_DEFAULT,FTP_PRESETS,ftpRun,ftpFrame} from './ftpModel';
import type {FtpConfig,FtpPreset} from './ftpModel';
import {FtpDiagram} from './FtpScene';
import FtpNotes from './FtpNotes';
export default function FtpLab(){
 const [config,setConfig]=useState<FtpConfig>(FTP_DEFAULT),[stepMode,setStepMode]=useState(true),[showLog,setShowLog]=useState(false);
 const run=useMemo(()=>ftpRun(config),[config]),clock=useSignalClock(run.steps.length*4),index=Math.min(run.steps.length-1,Math.floor(clock.position/4)),p=clock.position>=run.steps.length*4?1:Math.min(1,(clock.position-index*4)/3.76),f=ftpFrame(run,index,p);
 useEffect(()=>{if(stepMode&&clock.running&&p===1)clock.seek(index*4+3.999);},[stepMode,clock.running,p,index,clock.seek]);
 const change=(preset:FtpPreset)=>{setConfig({preset});clock.reset();};
 const jumps=run.steps.filter((s,i)=>i===0||s.chapter!==run.steps[i-1].chapter);
 return <><div className="route-presets" role="group" aria-label="FTP 场景选择">{FTP_PRESETS.map(([id,name])=><button key={id} aria-pressed={config.preset===id} className={config.preset===id?'selected':''} onClick={()=>change(id)}>{name}</button>)}</div>
 <div className="ftp-settings"><label><input type="checkbox" checked={showLog} onChange={e=>setShowLog(e.target.checked)}/>展开控制连接会话记录</label><p>先预测：谁发送数据连接的第一只 SYN？再看：文件实际往哪里传？切换场景会重新开始；所有文件和地址均为教学示例。</p></div>
 <section className="experiment"><div className="experiment-heading"><h2>文件服务站：一条线交谈，一条线搬运</h2><span>{index+1} / {run.steps.length} 步</span></div><div className="handshake-diagram-scroll"><svg viewBox="0 0 1200 790" role="img" aria-label={'FTP 第 '+(index+1)+' 步：'+f.current.title}><FtpDiagram run={run} index={index} p={p}/></svg></div><p className="ftp-scroll-hint">小屏幕可左右滑动画面；课堂建议全屏播放。开门与搬运时间均已放慢。</p>
 <div className="route-result" aria-live="polite"><strong>{f.current.title}</strong><p>{f.current.body}</p><small>{f.current.cue}</small></div><div className="ports-status"><span>控制连接<b data-ftp-control>{f.control?'已接通':'未连接 / 已关闭'}</b></span><span>本轮数据连接<b data-ftp-data>{f.active.failed?'本次失败':f.active.connected?'已接通':f.active.closed?'已关闭':'未建立'}</b></span><span>本轮收到字节<b data-ftp-bytes>{f.active.bytes+' / '+f.transfer.bytes}</b></span><span>收到 226 的成功次数<b data-ftp-success>{f.successes}</b></span></div>
 <div className="arp-controls"><button disabled={index===0} onClick={()=>clock.seek((index-1)*4+3.999)}>← 上一步</button><button className="primary" onClick={()=>{if(stepMode&&p===1)clock.seek(index*4);clock.toggle();}}>{clock.running?'暂停过程':stepMode&&p===1?'重播本步':'播放过程'}</button><button disabled={index===run.steps.length-1} onClick={()=>clock.seek((index+1)*4)}>下一步 →</button><button onClick={()=>clock.seek(index*4)}>重看这一步</button><button onClick={clock.reset}>重新开始</button><label>速度 <select aria-label="FTP 动画速度" value={clock.speed} onChange={e=>clock.setSpeed(+e.target.value)}><option value=".65">慢一点</option><option value="1">正常</option><option value="1.4">快一点</option></select></label></div><label className="ports-step-toggle"><input type="checkbox" checked={stepMode} onChange={e=>{setStepMode(e.target.checked);clock.seek(index*4);}}/>每步结束暂停</label>
 <div className="handshake-jumps" role="group" aria-label="FTP 章节直达">{jumps.map(s=><button key={s.key} onClick={()=>clock.seek(run.steps.indexOf(s)*4+3.999)}>{s.chapter}</button>)}</div><nav className="ports-stages" aria-label="FTP 实验步骤">{run.steps.map((s,i)=><button key={s.key} data-ftp-step={s.key} aria-current={index===i?'step':undefined} className={index===i?'selected':''} onClick={()=>clock.seek(i*4+3.999)}><span>{i+1}</span>{s.title}</button>)}</nav></section>
 {showLog&&<section className="ftp-notes"><h3>绿色控制连接的会话记录</h3><p>只显示当前进度之前已经发出的控制消息。命令、初步回复、成功与错误回复都在这里；文件和目录正文不在这里。</p><ol className="ftp-log" data-ftp-log>{run.steps.filter(s=>s.packet?.lane==='control'&&f.sent.includes(s.key)).map(s=><li key={s.key}><span>{s.packet!.from==='client'?'客户端 → 服务器':'服务器 → 客户端'}</span><code>{s.packet!.text}</code><small>{f.received.includes(s.key)?'已到达':'在途'}</small></li>)}</ol></section>}
 <FtpNotes/></>;
}
