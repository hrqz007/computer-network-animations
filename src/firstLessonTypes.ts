import type {ArtId} from './storyArtData';

export type FirstBeat = {
  title: string;
  body: string;
  focus: string;
  art: ArtId;
  action: 'travel' | 'split' | 'block' | 'compare' | 'assemble' | 'wait';
  from: string;
  to: string;
  token: string;
  result: string;
};

export type FirstLesson = {question: string; beats: FirstBeat[]};
export type FocusProps = {lessonKey: string; index: number; p: number};
