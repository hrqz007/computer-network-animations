import {useRef,useState} from 'react';
import type {ReactNode} from 'react';
import LearningModes from './LearningModes';
import type {LearningMode} from './LearningModes';
import ActionStory from './ActionStory';

export default function LessonStory({lessonKey,children}:{lessonKey:string;children:ReactNode}){
 const [mode,setMode]=useState<LearningMode>('story');
 const start=useRef<HTMLDivElement>(null);
 const id=lessonKey.split('/')[1];
 function changeMode(next:LearningMode){
  setMode(next);
  requestAnimationFrame(()=>start.current?.scrollIntoView({block:'start',behavior:'instant'}));
 }
 const sourceNote=<>{(lessonKey==='radio/satellite'||lessonKey==='radio/aviation'||lessonKey==='fiber/global-map')&&<p className="popular-source">{lessonKey==='fiber/global-map'?<>本地路线为自主绘制的教学通道，不是实际海缆分布。<a href="https://www.submarinecablemap.com/" target="_blank" rel="noreferrer">打开 TeleGeography 全球真实海缆地图 ↗</a>；陆地轮廓 Natural Earth（公共领域）。</>:<>外部真实影像：<a href={id==='aviation'?'https://starlink.com/business/aviation':'https://starlink.com/technology'} target="_blank" rel="noreferrer">SpaceX / Starlink</a>。开源包使用明确标注的教学插画；官方照片与渲染请通过链接在线查看，原图链接见自由实验。</>}</p>}</>;
 return <div ref={start} className="lesson-story-host">
  <LearningModes mode={mode} onChange={changeMode}/>
  {mode==='lab'?children:<ActionStory lessonKey={lessonKey} onPractice={()=>changeMode('lab')} sourceNote={sourceNote}/>}
 </div>;
}
