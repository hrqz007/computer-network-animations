import type { ActionLesson, ActionStep } from "./actionTypes";
import type { TeachingBeat } from "./teachingTypes";

export type TeachingStep = ActionStep & {
  visualIndex: number;
  from: number;
  to: number;
};

export function buildTeachingSteps(
  lesson: ActionLesson,
  refinements: Record<number, TeachingBeat[]> = {},
): TeachingStep[] {
  for (const key of Object.keys(refinements)) {
    const i = Number(key);
    if (!Number.isInteger(i) || i < 0 || i >= lesson.steps.length)
      throw new Error(`教学停顿引用了不存在的动作：${key}`);
  }
  return lesson.steps.flatMap((original, visualIndex) => {
    const beats = refinements[visualIndex];
    if (!beats) return [{ ...original, visualIndex, from: 0, to: 1 }];
    if (!beats.length || beats.at(-1)?.until !== 1)
      throw new Error(`动作 ${visualIndex} 的教学停顿必须覆盖到结束`);
    let from = 0;
    return beats.map((beat) => {
      if (!Number.isFinite(beat.until) || beat.until <= from || beat.until > 1)
        throw new Error(`动作 ${visualIndex} 的教学停顿必须严格递增`);
      if (
        ![beat.title, beat.body, beat.cue].every((text) => text.trim().length)
      )
        throw new Error(`动作 ${visualIndex} 缺少教学说明`);
      const step = {
        ...original,
        title: beat.title,
        body: beat.body,
        cue: beat.cue,
        visualIndex,
        from,
        to: beat.until,
      };
      from = beat.until;
      return step;
    });
  });
}

export function teachingProgress(
  step: Pick<TeachingStep, "from" | "to">,
  progress: number,
) {
  const p = Number.isFinite(progress) ? Math.max(0, Math.min(1, progress)) : 0;
  if (p === 0) return step.from;
  if (p === 1) return step.to;
  return step.from + (step.to - step.from) * p;
}

export function teachingDuration(step: TeachingStep) {
  const original = Math.max(4, Math.min(7, step.parts.length * 1.2 + 2));
  const duration =
    step.from === 0 && step.to === 1
      ? original
      : Math.max(2.8, Math.min(6, original * (step.to - step.from) * 1.6));
  // Match the range input's 0.01 increment so End can reach the exact stop.
  return Math.round(duration * 100) / 100;
}

export function teachingPhaseStart(steps: TeachingStep[], visualIndex: number) {
  const index = steps.findIndex((step) => step.visualIndex === visualIndex);
  if (index < 0) throw new Error(`阶段引用了不存在的动作：${visualIndex}`);
  return index;
}
