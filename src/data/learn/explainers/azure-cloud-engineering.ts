import type { ExplainerMap } from "./types";
import m0 from "./azure-cloud-engineering/azure-getting-started";
import m1 from "./azure-cloud-engineering/azure-governance";
import m2 from "./azure-cloud-engineering/azure-networking";
import m3 from "./azure-cloud-engineering/azure-compute";
import m4 from "./azure-cloud-engineering/azure-storage-data";
import m5 from "./azure-cloud-engineering/azure-integration";
import m6 from "./azure-cloud-engineering/azure-delivery";
import m7 from "./azure-cloud-engineering/azure-observability";
import m8 from "./azure-cloud-engineering/azure-reliability";
import m9 from "./azure-cloud-engineering/azure-data-ai";
import m10 from "./azure-cloud-engineering/azure-cloud-capstone";

/** One file per module in ./azure-cloud-engineering/, combined here. */
const explainers: ExplainerMap = { ...m0, ...m1, ...m2, ...m3, ...m4, ...m5, ...m6, ...m7, ...m8, ...m9, ...m10 };

export default explainers;
