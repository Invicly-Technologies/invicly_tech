import type { ExplainerMap } from "./types";
import m0 from "./ai-machine-learning/ml-orientation";
import m1 from "./ai-machine-learning/ml-math-data";
import m2 from "./ai-machine-learning/ml-regression-classification";
import m3 from "./ai-machine-learning/ml-model-evaluation";
import m4 from "./ai-machine-learning/ml-unsupervised";
import m5 from "./ai-machine-learning/ml-specialised-workloads";
import m6 from "./ai-machine-learning/ml-deep-learning";
import m7 from "./ai-machine-learning/ml-generative-fundamentals";
import m8 from "./ai-machine-learning/ml-experiment-engineering";
import m9 from "./ai-machine-learning/mlops-monitoring";
import m10 from "./ai-machine-learning/ml-project-capstone";

/** One file per module in ./ai-machine-learning/, combined here. */
const explainers: ExplainerMap = { ...m0, ...m1, ...m2, ...m3, ...m4, ...m5, ...m6, ...m7, ...m8, ...m9, ...m10 };

export default explainers;
