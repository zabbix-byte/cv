// Site-wide entry: light on purpose. Quick read, the Barcelona clock and the island loader.
// Page choreography (pages/home.ts) and heavy islands load separately.
import "./styles/app.css";
import { initClock } from "./core/clock";
import { mountIslands } from "./core/islands";
import { initMode } from "./core/mode";

initMode();
initClock();
mountIslands();
