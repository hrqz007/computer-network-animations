export type ActionPart = {
  scene: number;
  from?: number;
  to?: number;
  weight?: number;
};
export type ActionStep = {
  title: string;
  body: string;
  cue: string;
  parts: ActionPart[];
};
export type ActionLesson = {
  steps: ActionStep[];
  customVisual?: boolean;
};
export type ActionSceneProps = { lessonKey: string; index: number; p: number };
