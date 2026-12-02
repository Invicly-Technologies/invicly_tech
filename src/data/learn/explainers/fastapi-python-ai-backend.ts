import type { ExplainerMap } from "./types";
import m0 from "./fastapi-python-ai-backend/fastapi-foundations";
import m1 from "./fastapi-python-ai-backend/api-design";
import m2 from "./fastapi-python-ai-backend/api-persistence";
import m3 from "./fastapi-python-ai-backend/model-gateway";
import m4 from "./fastapi-python-ai-backend/document-ingestion";
import m5 from "./fastapi-python-ai-backend/client-integration";
import m6 from "./fastapi-python-ai-backend/backend-verification";
import m7 from "./fastapi-python-ai-backend/ai-service-operations";
import m8 from "./fastapi-python-ai-backend/backend-security";
import m9 from "./fastapi-python-ai-backend/fastapi-backend-capstone";

/** One file per module in ./fastapi-python-ai-backend/, combined here. */
const explainers: ExplainerMap = { ...m0, ...m1, ...m2, ...m3, ...m4, ...m5, ...m6, ...m7, ...m8, ...m9 };

export default explainers;
