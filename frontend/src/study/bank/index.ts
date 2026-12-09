// Exam-style questions added after the first 60 (data.ts). They are appended to Q in this order, so the
// saved answers ("q-<index>") of the first 60 keep pointing to the same questions: add new files at
// the END only. Each file may also bring teaching points (boosts) its questions needed.
import type { BankFile } from "./types";
import { BANK_S0A } from "./s0a";
import { BANK_S0B } from "./s0b";
import { BANK_S1A } from "./s1a";
import { BANK_S1B } from "./s1b";
import { BANK_S2 } from "./s2";
import { BANK_S3 } from "./s3";
import { BANK_S5 } from "./s5";
import { BANK_S679 } from "./s679";
import { BANK_S4S8 } from "./s4s8";
import { BANK_S1C } from "./s1c";
import { BANK_S235 } from "./s235";
import { BANK_S4678 } from "./s4678";

export const BANK: BankFile[] = [BANK_S1A, BANK_S1B, BANK_S2, BANK_S3, BANK_S5, BANK_S679, BANK_S4S8, BANK_S0A, BANK_S0B, BANK_S1C, BANK_S235, BANK_S4678];
