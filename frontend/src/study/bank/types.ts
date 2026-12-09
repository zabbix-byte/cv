import type { Question } from "../data";
import type { Extra } from "../extra/types";

/** A bank question written after the first 60, tied to the topic (exact title in STUDY) it checks.
 * Same shape as Question: q is the English stem, es its Spanish translation, o is [English option,
 * Spanish why] with the right one first, k a short Spanish concept. */
export type BankQ = Question & { t: string };

/** One file per author: the questions and any teaching points they needed (boosts). */
export type BankFile = { questions: BankQ[]; extras: Extra[] };
