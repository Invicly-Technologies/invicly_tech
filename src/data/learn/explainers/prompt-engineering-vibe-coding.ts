import type { ExplainerMap } from "./types";
import m0 from "./prompt-engineering-vibe-coding/prompt-first-steps";
import m1 from "./prompt-engineering-vibe-coding/prompt-repeatability";
import m2 from "./prompt-engineering-vibe-coding/vibe-coding-orientation";
import m3 from "./prompt-engineering-vibe-coding/prompt-evaluation";
import m4 from "./prompt-engineering-vibe-coding/coding-assistant-specs";
import m5 from "./prompt-engineering-vibe-coding/coding-assistant-testing";
import m6 from "./prompt-engineering-vibe-coding/coding-assistant-permissions";
import m7 from "./prompt-engineering-vibe-coding/agent-assisted-tooling";
import m8 from "./prompt-engineering-vibe-coding/assisted-release-engineering";
import m9 from "./prompt-engineering-vibe-coding/vibe-coding-capstone";

/** One file per module in ./prompt-engineering-vibe-coding/, combined here. */
const explainers: ExplainerMap = { ...m0, ...m1, ...m2, ...m3, ...m4, ...m5, ...m6, ...m7, ...m8, ...m9 };

export default explainers;
