import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useSignalClock } from "./EncodingControls";
import { physicalActions } from "./physicalActions";
import { networkActions } from "./networkActions";
import { upperActions } from "./upperActions";
import { teachingLessons } from "./teachingLessons";
import {
  teachingDuration,
  teachingProgress,
  teachingPhaseStart,
} from "./teachingTimeline";
import PhysicalUnifiedScene from "./PhysicalUnifiedScene";
import NetworkUnifiedScene from "./NetworkUnifiedScene";
import UpperUnifiedScene from "./UpperUnifiedScene";
import { lessonStories } from "./lessonStories";
import ClassroomQuiz from "./ClassroomQuiz";
import "./lessonOverview.css";
import DnsTheater from "./DnsTheater";
import LinkUnifiedScene from "./LinkUnifiedScene";
import { physicalContexts } from "./physicalContexts";
import { linkContexts } from "./linkContexts";
import { networkContexts } from "./networkContexts";
import { upperContexts } from "./upperContexts";
import "./actionStory.css";
import "./unifiedStory.css";

export const actionLessons = teachingLessons;

export const lessonContexts = {
  ...physicalContexts,
  ...linkContexts,
  ...networkContexts,
  ...upperContexts,
};

export default function ActionStory({
  lessonKey,
  onPractice,
  sourceNote,
}: {
  lessonKey: string;
  onPractice: () => void;
  sourceNote?: ReactNode;
}) {
  const lesson = actionLessons[lessonKey];
  const context = lessonContexts[lessonKey];
  const unifiedDns = lessonKey === "dns/resolve";
  const storyRoot = useRef<HTMLElement>(null);
  const [fullScreen, setFullScreen] = useState(false);
  const [screenNotice, setScreenNotice] = useState("");
  useEffect(() => {
    const onChange = () =>
      setFullScreen(document.fullscreenElement === storyRoot.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);
  async function toggleScreen() {
    try {
      if (document.fullscreenElement === storyRoot.current)
        await document.exitFullscreen();
      else await storyRoot.current?.requestFullscreen();
      setScreenNotice("");
    } catch {
      setScreenNotice("当前浏览器未启用全屏，可以继续使用本页演示。");
    }
  }
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const step = lesson.steps[index];
  const clock = useSignalClock(teachingDuration(step));
  const p = clock.position / clock.units;
  const sceneProgress = teachingProgress(step, p);
  const done = p >= 1,
    last = index === lesson.steps.length - 1;
  const original = lessonStories[lessonKey];
  const CustomScene = physicalActions[lessonKey]
    ? PhysicalUnifiedScene
    : networkActions[lessonKey]
      ? NetworkUnifiedScene
      : upperActions[lessonKey]
        ? UpperUnifiedScene
        : LinkUnifiedScene;
  function go(next: number) {
    setIndex(next);
    clock.replay();
  }
  function primary() {
    if (done) go(last ? 0 : index + 1);
    else clock.toggle();
  }
  const buttonLabel = clock.running
    ? "暂停动作"
    : done
      ? last
        ? "从头再演"
        : "下一步 →"
      : p === 0
        ? "演示这一步"
        : "继续动作";
  return (
    <section
      ref={storyRoot}
      className={`action-story unified-story${unifiedDns ? " dns-unified-story" : ""}`}
      data-action-lesson={lessonKey}
      data-visual-step={step.visualIndex}
      data-scene-progress={sceneProgress}
      aria-label="分步动画演示"
    >
      <p className="unified-mission">
        {unifiedDns
          ? "小安只知道网站名字。看谁负责查址、谁负责指路，以及缓存为什么能减少查询。"
          : context.mission}
      </p>
      <nav className="overview-phases" aria-label="完整过程阶段">
        {context.phases.map((phase, i) => (
          <button
            key={phase.label}
            aria-current={
              step.visualIndex >= phase.start &&
              (i === context.phases.length - 1 ||
                step.visualIndex < context.phases[i + 1].start)
                ? "step"
                : undefined
            }
            onClick={() => go(teachingPhaseStart(lesson.steps, phase.start))}
          >
            {phase.label}
          </button>
        ))}
      </nav>
      <div className="action-head">
        <span>
          第 {index + 1} / {lesson.steps.length} 步
        </span>
        <h2>{step.title}</h2>
        <button className="unified-screen-button" onClick={toggleScreen}>
          {fullScreen ? "退出全屏" : "全屏演示"}
        </button>
      </div>
      {screenNotice && <p role="status">{screenNotice}</p>}
      <div className={zoom ? "action-stage action-zoom" : "action-stage"}>
        {unifiedDns ? (
          <DnsTheater index={step.visualIndex} p={sceneProgress} />
        ) : (
          <CustomScene
            lessonKey={lessonKey}
            index={step.visualIndex}
            p={sceneProgress}
          />
        )}
      </div>
      <button
        className="action-zoom-button"
        aria-pressed={zoom}
        onClick={() => setZoom((value) => !value)}
      >
        {zoom ? "还原全图" : "放大画面，可左右滑动"}
      </button>
      <p className="action-cue">{step.cue}</p>
      <div className="action-controls">
        <button className="primary action-primary" onClick={primary}>
          {buttonLabel}
        </button>
        <button
          onClick={() => go(index)}
          disabled={clock.position === 0 && !clock.running}
        >
          重演本步
        </button>
        <button onClick={() => go(index - 1)} disabled={index === 0}>
          上一步
        </button>
        {!done && (
          <button
            onClick={() => go(Math.min(index + 1, lesson.steps.length - 1))}
            disabled={last}
          >
            下一步
          </button>
        )}
        <label className="action-progress">
          <span>进度</span>
          <input
            aria-label="本步动作进度"
            type="range"
            min="0"
            max={clock.units}
            step=".01"
            value={clock.position}
            onChange={(event) => clock.seek(Number(event.target.value))}
          />
        </label>
        <label>
          速度{" "}
          <select
            aria-label="动作播放速度"
            value={clock.speed}
            onChange={(event) => clock.setSpeed(Number(event.target.value))}
          >
            <option value=".5">慢速 0.5×</option>
            <option value="1">常速 1×</option>
            <option value="1.5">快速 1.5×</option>
          </select>
        </label>
      </div>
      <p className="action-body">{step.body}</p>
      <nav className="action-steps" aria-label="选择动画步骤">
        {lesson.steps.map((item, i) => (
          <button
            key={i}
            aria-current={i === index ? "step" : undefined}
            onClick={() => go(i)}
          >
            <span>{i + 1}</span>
            {item.title}
          </button>
        ))}
      </nav>
      <details className="popular-details action-questions">
        <summary>课堂提问与解析</summary>
        <ClassroomQuiz lessonKey={lessonKey} />
      </details>
      {original && (
        <details className="popular-details">
          <summary>专业名称与模型说明</summary>
          <div className="popular-terms">
            {original.terms.map(([term, meaning]) => (
              <div key={term}>
                <strong>{term}</strong>
                <p>{meaning}</p>
              </div>
            ))}
          </div>
          <p>{original.boundary}</p>
          {sourceNote}
        </details>
      )}
      <div className="action-practice">
        <button onClick={onPractice}>进入自由实验与 Packet Tracer →</button>
      </div>
    </section>
  );
}
