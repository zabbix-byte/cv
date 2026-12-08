// Site-wide entry: light on purpose. Quick read, the Barcelona clock, highlighter marks, the
// language switcher, the way back to the menu and the island loader.
// Page choreography (pages/home.ts) and heavy islands load separately.
import "./styles/app.css";
import { initClock } from "./core/clock";
import { initLanguage } from "./core/lang";
import { mountIslands } from "./core/islands";
import { initMarks } from "./core/marks";
import { initMode } from "./core/mode";
import { initToTop } from "./core/to-top";

initMode();
initLanguage();
initClock();
initToTop();
mountIslands();
initMarks();
