import { physicalActions } from "./physicalActions";
import { linkActions } from "./linkActions";
import { networkActions } from "./networkActions";
import { upperActions } from "./upperActions";
import { linkTeaching } from "./linkTeaching";
import { dnsTeaching } from "./dnsTeaching";
import { networkTeaching } from "./networkTeaching";
import { upperTeaching } from "./upperTeaching";
import { physicalTeaching } from "./physicalTeaching";
import { buildTeachingSteps } from "./teachingTimeline";
import type { TeachingRefinements } from "./teachingTypes";

export const baseLessons = {
  ...physicalActions,
  ...linkActions,
  ...networkActions,
  ...upperActions,
};
export const teachingRefinements: TeachingRefinements = {
  ...physicalTeaching,
  ...linkTeaching,
  ...dnsTeaching,
  ...networkTeaching,
  ...upperTeaching,
};
export const teachingLessons = Object.fromEntries(
  Object.entries(baseLessons).map(([key, lesson]) => [
    key,
    { ...lesson, steps: buildTeachingSteps(lesson, teachingRefinements[key]) },
  ]),
);
