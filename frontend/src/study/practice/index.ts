import type { DomainPractice } from "./types";
import { STUDY } from "../data";
import { EXTRAS } from "../extra";
import { mergeExtras } from "../extra/merge";
import { S1 } from "./s1";
import { S2 } from "./s2";
import { S3 } from "./s3";
import { S4 } from "./s4";
import { S5 } from "./s5";
import { S6 } from "./s6";
import { S7 } from "./s7";
import { S8 } from "./s8";
import { S9 } from "./s9";

/** Practice per domain number, keyed by topic title. */
export const PRACTICE: Record<number, DomainPractice> = { 1: S1, 2: S2, 3: S3, 4: S4, 5: S5, 6: S6, 7: S7, 8: S8, 9: S9 };

// Topics and boosts added later (../extra): new topics go to the end of their domain.
mergeExtras(STUDY, PRACTICE, EXTRAS);
