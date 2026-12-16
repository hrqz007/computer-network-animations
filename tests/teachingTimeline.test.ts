import test from "node:test";
import assert from "node:assert/strict";
import {
  buildTeachingSteps,
  teachingDuration,
  teachingProgress,
  teachingPhaseStart,
} from "../src/teachingTimeline";
import {
  baseLessons,
  teachingLessons,
  teachingRefinements,
} from "../src/teachingLessons";
import { catalogLessons } from "../src/catalogModel";
import { physicalContexts } from "../src/physicalContexts";
import { linkContexts } from "../src/linkContexts";
import { networkContexts } from "../src/networkContexts";
import { upperContexts } from "../src/upperContexts";
const contexts = {
  ...physicalContexts,
  ...linkContexts,
  ...networkContexts,
  ...upperContexts,
};
const original = {
  steps: [
    { title: "原动作", body: "原因", cue: "观察", parts: [{ scene: 0 }] },
  ],
};
const beat = (until: number) => ({
  until,
  title: "先收到，再处理",
  body: "保持同一条因果链",
  cue: "观察到达位置",
});

test("teaching pauses preserve the full original timeline without gaps, resets, or dropped actions", () => {
  assert.equal(Object.keys(teachingLessons).length, catalogLessons.length);
  for (const [key, lesson] of Object.entries(teachingLessons)) {
    for (let i = 0; i < baseLessons[key].steps.length; i++) {
      const steps = lesson.steps.filter((s) => s.visualIndex === i);
      assert.ok(steps.length, `${key} lost ${i}`);
      assert.equal(steps[0].from, 0);
      assert.equal(steps.at(-1)!.to, 1);
      steps.forEach((s, j) => {
        assert.equal(teachingProgress(s, 0), s.from);
        assert.equal(teachingProgress(s, 1), s.to);
        assert.ok(s.to > s.from);
        if (j)
          assert.equal(
            teachingProgress(steps[j - 1], 1),
            teachingProgress(s, 0),
          );
        assert.deepEqual(s.parts, baseLessons[key].steps[i].parts);
      });
    }
  }
});
test("phase navigation lands at the first teaching beat of the original stage", () => {
  for (const [key, lesson] of Object.entries(teachingLessons)) {
    for (const phase of contexts[key].phases) {
      const i = teachingPhaseStart(lesson.steps, phase.start);
      assert.equal(lesson.steps[i].visualIndex, phase.start);
      assert.equal(lesson.steps[i].from, 0);
    }
  }
});
test("invalid pauses fail visibly instead of silently skipping protocol actions", () => {
  for (const group of [
    [],
    [beat(0.8)],
    [beat(0.6), beat(0.4), beat(1)],
    [beat(NaN), beat(1)],
    [beat(0), beat(1)],
  ])
    assert.throws(() => buildTeachingSteps(original, { 0: group }));
  assert.throws(() => buildTeachingSteps(original, { 1: [beat(1)] }));
  assert.throws(() =>
    buildTeachingSteps(original, { 0: [{ ...beat(1), body: " " }] }),
  );
});
test("seek and replay retain the paused scene boundary and clamp malformed progress", () => {
  const steps = buildTeachingSteps(original, { 0: [beat(0.4), beat(1)] });
  assert.equal(teachingProgress(steps[1], 0), 0.4);
  assert.equal(teachingProgress(steps[1], 0.5), 0.7);
  assert.equal(teachingProgress(steps[1], -1), 0.4);
  assert.equal(teachingProgress(steps[1], Infinity), 0.4);
  assert.equal(teachingProgress(steps[1], 2), 1);
});
test("teaching refinements refer to existing lessons and keep a manageable number of pauses", () => {
  for (const key of Object.keys(teachingRefinements))
    assert.ok(baseLessons[key], key);
  for (const [key, lesson] of Object.entries(teachingLessons)) {
    assert.ok(
      lesson.steps.length <= 24,
      `${key}: ${lesson.steps.length} is too fragmented`,
    );
    for (const step of lesson.steps) {
      assert.ok(teachingDuration(step) >= 2.8 && teachingDuration(step) <= 7);
      assert.ok(
        Math.abs(
          teachingDuration(step) * 100 -
            Math.round(teachingDuration(step) * 100),
        ) < 1e-8,
      );
      assert.ok(step.title.length && step.body.length && step.cue.length);
    }
  }
});
