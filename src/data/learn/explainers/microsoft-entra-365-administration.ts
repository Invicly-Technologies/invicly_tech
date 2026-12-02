import type { ExplainerMap } from "./types";
import m0 from "./microsoft-entra-365-administration/entra-foundations";
import m1 from "./microsoft-entra-365-administration/entra-user-lifecycle";
import m2 from "./microsoft-entra-365-administration/entra-strong-auth";
import m3 from "./microsoft-entra-365-administration/entra-application-identity";
import m4 from "./microsoft-entra-365-administration/m365-core-admin";
import m5 from "./microsoft-entra-365-administration/intune-endpoint-admin";
import m6 from "./microsoft-entra-365-administration/microsoft-security-compliance";
import m7 from "./microsoft-entra-365-administration/entra-governance";
import m8 from "./microsoft-entra-365-administration/graph-powershell-admin";
import m9 from "./microsoft-entra-365-administration/entra-admin-capstone";

/** One file per module in ./microsoft-entra-365-administration/, combined here. */
const explainers: ExplainerMap = { ...m0, ...m1, ...m2, ...m3, ...m4, ...m5, ...m6, ...m7, ...m8, ...m9 };

export default explainers;
