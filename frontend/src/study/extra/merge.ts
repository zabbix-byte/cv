import type { Topic } from "../data";
import type { DomainPractice } from "../practice/types";
import type { Extra } from "./types";

/** Adds the extra content to the notes and the practice in place. New topics go to the end of their
 * domain, so the saved progress keys of the existing topics (domain-index) keep pointing to the same
 * topic; boosts append to an existing topic, never reorder it. */
export function mergeExtras(study: Record<number, Topic[]>, practice: Record<number, DomainPractice>, extras: Extra[]) {
  for (const x of extras) {
    const topics = (study[x.d] ??= []);
    const prac = (practice[x.d] ??= {});
    if (x.kind === "new") {
      if (topics.some((tp) => tp.t === x.topic.t)) continue;
      topics.push(x.topic);
      prac[x.topic.t] = x.practice;
      continue;
    }
    const tp = topics.find((t) => t.t === x.title);
    if (!tp) {
      console.warn("Boost for an unknown topic:", x.title);
      continue;
    }
    if (x.b) tp.b.push(...x.b);
    if (x.x) (tp.x ??= []).push(...x.x);
    const p = (prac[x.title] ??= {});
    if (x.r) p.r = [...(p.r ?? []), ...x.r];
    if (x.g) p.g = [...(p.g ?? []), ...x.g];
    if (x.steps && p.e) p.e = { ...p.e, steps: [...p.e.steps, ...x.steps] };
  }
}
