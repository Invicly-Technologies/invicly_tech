import type { ExplainerMap } from "./types";
import m0 from "./aws-cloud-engineering/aws-sandbox";
import m1 from "./aws-cloud-engineering/aws-workload-access";
import m2 from "./aws-cloud-engineering/aws-app-networking";
import m3 from "./aws-cloud-engineering/aws-runtime-platforms";
import m4 from "./aws-cloud-engineering/aws-storage-and-data";
import m5 from "./aws-cloud-engineering/aws-application-integration";
import m6 from "./aws-cloud-engineering/aws-data-analytics";
import m7 from "./aws-cloud-engineering/aws-infrastructure-releases";
import m8 from "./aws-cloud-engineering/aws-service-operations";
import m9 from "./aws-cloud-engineering/aws-reliability-migration";
import m10 from "./aws-cloud-engineering/aws-applied-ml";
import m11 from "./aws-cloud-engineering/aws-cloud-capstone";

/** One file per module in ./aws-cloud-engineering/, combined here. */
const explainers: ExplainerMap = { ...m0, ...m1, ...m2, ...m3, ...m4, ...m5, ...m6, ...m7, ...m8, ...m9, ...m10, ...m11 };

export default explainers;
