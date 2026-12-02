import type { ExplainerMap } from "./types";
import m0 from "./google-adk-python-agents/adk-foundations";
import m1 from "./google-adk-python-agents/adk-runtime-state";
import m2 from "./google-adk-python-agents/adk-tools";
import m3 from "./google-adk-python-agents/adk-orchestration";
import m4 from "./google-adk-python-agents/adk-integration";
import m5 from "./google-adk-python-agents/adk-safety-and-data";
import m6 from "./google-adk-python-agents/adk-evaluation";
import m7 from "./google-adk-python-agents/adk-deployment";
import m8 from "./google-adk-python-agents/adk-architecture-decisions";
import m9 from "./google-adk-python-agents/adk-assistant-capstone";

/** One file per module in ./google-adk-python-agents/, combined here. */
const explainers: ExplainerMap = { ...m0, ...m1, ...m2, ...m3, ...m4, ...m5, ...m6, ...m7, ...m8, ...m9 };

export default explainers;
