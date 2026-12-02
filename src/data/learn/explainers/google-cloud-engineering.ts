import type { ExplainerMap } from "./types";
import m0 from "./google-cloud-engineering/gcp-foundations";
import m1 from "./google-cloud-engineering/gcp-identity-governance";
import m2 from "./google-cloud-engineering/gcp-networking";
import m3 from "./google-cloud-engineering/gcp-compute";
import m4 from "./google-cloud-engineering/gcp-storage-databases";
import m5 from "./google-cloud-engineering/gcp-messaging-integration";
import m6 from "./google-cloud-engineering/gcp-data-engineering";
import m7 from "./google-cloud-engineering/gcp-infrastructure-delivery";
import m8 from "./google-cloud-engineering/gcp-operations";
import m9 from "./google-cloud-engineering/gcp-ai-platform";
import m10 from "./google-cloud-engineering/gcp-cloud-capstone";

/** One file per module in ./google-cloud-engineering/, combined here. */
const explainers: ExplainerMap = { ...m0, ...m1, ...m2, ...m3, ...m4, ...m5, ...m6, ...m7, ...m8, ...m9, ...m10 };

export default explainers;
