// Content added after checking the study kit against the official exam guide (Oct 9, 2026):
// new topics for objectives that had none, and boosts for topics that covered an objective thinly.
// New topics go at the end of their domain and boosts add at the end of a topic's lists, so the
// keys of saved answers (c-<domain>-<topic>-<challenge>) don't move.
import type { Topic } from "../data";
import type { Challenge, Diagram, Practice } from "../practice/types";

/** A new topic: its notes (as in data.ts) and its practice (as in practice/sN.ts). */
export type NewTopic = { kind: "new"; d: number; topic: Topic; practice: Practice };

/** More for an existing topic (by its exact title): key points, traps, challenges, diagrams,
 * experiment steps, appended at the end. */
export type Boost = {
  kind: "boost";
  d: number;
  title: string;
  b?: string[];
  x?: string[];
  r?: Challenge[];
  g?: Diagram[];
  steps?: string[];
};

export type Extra = NewTopic | Boost;
