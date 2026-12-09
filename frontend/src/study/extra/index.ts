// Content added after the first version: new topics (appended to their domain) and boosts to existing
// ones, merged into STUDY and PRACTICE when the practice module loads. See merge.ts.
import type { Extra } from "./types";
import { EXTRA_S1 } from "./s1";
import { EXTRA_S2S6 } from "./s2s6";
import { EXTRA_S4S9 } from "./s4s9";
import { EXTRA_AUDIT_B } from "./audit-b";
import { EXTRA_AUDIT_S1 } from "./audit-s1";
import { EXTRA_AUDIT_C } from "./audit-c";
import { EXTRA_AUDIT_LAB_A } from "./audit-lab-a";
import { EXTRA_AUDIT_LAB_B } from "./audit-lab-b";

export const EXTRAS: Extra[] = [...EXTRA_S1, ...EXTRA_S2S6, ...EXTRA_S4S9, ...EXTRA_AUDIT_B, ...EXTRA_AUDIT_S1, ...EXTRA_AUDIT_C, ...EXTRA_AUDIT_LAB_A, ...EXTRA_AUDIT_LAB_B];
