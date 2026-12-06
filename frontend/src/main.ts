// Site-wide entry: light on purpose. Quick read, the Barcelona clock, highlighter marks, the
// language switcher and the island loader.
// Page choreography (pages/home.ts) and heavy islands load separately.
import "./styles/app.css";
import { initClock } from "./core/clock";
import { initLanguage } from "./core/lang";
import { mountIslands } from "./core/islands";
import { initMarks } from "./core/marks";
import { initMode } from "./core/mode";

initMode();
initLanguage();
initClock();
mountIslands();
initMarks();
