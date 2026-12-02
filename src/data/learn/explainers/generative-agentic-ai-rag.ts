import type { ExplainerMap } from "./types";
import m0 from "./generative-agentic-ai-rag/genai-foundations";
import m1 from "./generative-agentic-ai-rag/genai-task-contracts";
import m2 from "./generative-agentic-ai-rag/rag-corpus-ingestion";
import m3 from "./generative-agentic-ai-rag/rag-search-and-ranking";
import m4 from "./generative-agentic-ai-rag/rag-answer-generation";
import m5 from "./generative-agentic-ai-rag/agentic-ai-foundations";
import m6 from "./generative-agentic-ai-rag/rag-agent-design";
import m7 from "./generative-agentic-ai-rag/agentic-architecture-and-safety";
import m8 from "./generative-agentic-ai-rag/agentic-rag-evaluation";
import m9 from "./generative-agentic-ai-rag/rag-agent-production-operations";
import m10 from "./generative-agentic-ai-rag/agentic-rag-capstone";

/** One file per module in ./generative-agentic-ai-rag/, combined here. */
const explainers: ExplainerMap = { ...m0, ...m1, ...m2, ...m3, ...m4, ...m5, ...m6, ...m7, ...m8, ...m9, ...m10 };

export default explainers;
