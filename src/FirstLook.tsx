import {useState} from 'react';
import {useSignalClock} from './EncodingControls';
import {physicalFirst, PhysicalFocus} from './PhysicalFirst';
import {linkFirst, LinkFocus} from './LinkFirst';
import {networkFirst, NetworkFocus} from './NetworkFirst';
import {upperFirst, UpperFocus} from './UpperFirst';
import type {FirstLesson} from './firstLessonTypes';
import {ArtSprite} from './StoryArt';
import ClassroomQuiz from './ClassroomQuiz';
import './firstLook.css';

export type LearningMode='first'|'story'|'lab';
const modes: {key:LearningMode; name:string}[]=[
  {key:'first',name:'三步看懂'},
  {key:'story',name:'完整故事'},
  {key:'lab',name:'自由实验与 Packet Tracer'}
];
export function LearningModes({mode,onChange}:{mode:LearningMode;onChange:(mode:LearningMode)=>void}){
  return <div className="switch-mode lesson-mode first-modes" role="group" aria-label="学习方式">{modes.map(item=>
    <button key={item.key} aria-pressed={mode===item.key} className={mode===item.key?'active':''} onClick={()=>onChange(item.key)}>{item.name}</button>
  )}</div>;
}
const lessons:Record<string,FirstLesson>={...physicalFirst,...linkFirst,...networkFirst,...upperFirst};

export default function FirstLook({lessonKey,onStory}:{lessonKey:string;onStory:()=>void}){
  const lesson=lessons[lessonKey];
  const [index,setIndex]=useState(0);
  const clock=useSignalClock(5);
  const [zoom,setZoom]=useState(false);
  const beat=lesson.beats[index];
  const p=clock.position/clock.units;
  const Focus=physicalFirst[lessonKey]?PhysicalFocus:linkFirst[lessonKey]?LinkFocus:networkFirst[lessonKey]?NetworkFocus:UpperFocus;
  const last=index===lesson.beats.length-1;
  function go(i:number){
    clock.replay();
    setIndex(i);
  }
  return <section className="first-look" data-first-lesson={lessonKey} aria-label="三步看懂">
    <header className="first-heading"><div className="first-object" aria-hidden="true"><ArtSprite art={beat.art} w={88} h={66}/></div><h2 className="first-question">{lesson.question}</h2></header>
    <nav className="first-steps" aria-label="三个学习步骤">{lesson.beats.map((item,i)=>
      <button key={item.title} aria-current={index===i?'step':undefined} onClick={()=>go(i)}><span>{i+1}</span>{item.title}</button>)}</nav>
    <div className={zoom?"first-figure first-zoomed":"first-figure"}><Focus lessonKey={lessonKey} index={index} p={p}/></div>
    <button className="first-mobile-zoom" aria-pressed={zoom} onClick={()=>setZoom(value=>!value)}>{zoom?'还原全图':'放大画面，可左右滑动'}</button>
    {lessonKey==='ethernet/crc'&&index===1&&<div className="first-rounds" role="group" aria-label="停在一轮异或的结果"><span>定格验算</span>{[0,1,2,3].map(round=><button key={round} aria-pressed={Math.min(3,Math.floor(p*4))===round} onClick={()=>clock.seek(clock.units*(round+.995)/4)}>第 {round+1} 轮</button>)}</div>}
    <div className="first-observe"><strong>{p>=1?'看到的结果':'观察'}</strong><span aria-live="polite">{p>=1?beat.result:beat.focus}</span></div>
    <p className="first-explain">{beat.body}</p>
    <div className="first-play">
      <button className="primary" onClick={clock.toggle}>{clock.running?'暂停':p>=1?'重播这一步':'播放这一步'}</button>
      <label className="first-range"><span className="first-sr">本步播放进度</span><input aria-label="本步播放进度" type="range" min="0" max={clock.units} step=".01" value={clock.position} onChange={event=>clock.seek(Number(event.target.value))}/></label>
      <label><span className="first-sr">播放速度</span><select aria-label="三步动画播放速度" value={clock.speed} onChange={event=>clock.setSpeed(Number(event.target.value))}><option value=".5">慢速 0.5×</option><option value="1">常速 1×</option><option value="1.5">快速 1.5×</option></select></label>
      <button onClick={()=>go(index-1)} disabled={index===0}>上一步</button>
      <button onClick={()=>last?onStory():go(index+1)}>{last?'进入完整故事':'下一步 →'}</button>
    </div>
    <details className="popular-details first-quiz"><summary>课堂提问与解析</summary><ClassroomQuiz lessonKey={lessonKey}/></details>
  </section>;
}
