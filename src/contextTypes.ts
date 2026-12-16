import type { ArtId } from "./storyArtData";
export type ContextNode = {
  id: string;
  label: string;
  art: ArtId;
  x: number;
  y: number;
  detail?: string;
};
export type ContextLink = {
  from: string;
  to: string;
  label?: string;
  dashed?: boolean;
  bend?: number;
};
export type ContextPhase = {
  label: string;
  start: number;
};
export type ContextMoment = {
  focus: string[];
  route?: string[];
  routes?: string[][];
  disabledLinks?: [string, string][];
  links?: ContextLink[];
  packet?: string;
  before: string;
  after: string;
  why: string;
};
export type LessonContext = {
  mission: string;
  nodes: ContextNode[];
  links: ContextLink[];
  phases: ContextPhase[];
  moments: ContextMoment[];
};
