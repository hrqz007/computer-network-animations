/** A teacher-controlled pause within one continuous scene action. */
export type TeachingBeat = {
  until: number;
  title: string;
  body: string;
  cue: string;
};

export type TeachingRefinements = Record<
  string,
  Record<number, TeachingBeat[]>
>;
