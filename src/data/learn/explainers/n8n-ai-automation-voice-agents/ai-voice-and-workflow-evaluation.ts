import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "ai-voice-and-workflow-evaluation/voice-agent-test-fixtures": {
    summary:
      "A fixture is a saved test case you can run again and again. For a voice agent, each fixture holds what the caller says, what the agent should do, and the rules for passing. You write the text first, make audio from it later, and keep every set under version control.",
    analogy: "A fixture set is like a driving test route: the same roads every time, so a change in your driving shows up as a change in the score.",
    visuals: [
      {
        type: "flow",
        title: "From a written case to a versioned fixture set",
        steps: [
          { label: "Write transcript case", detail: "Caller lines, expected tool calls, expected outcome" },
          { label: "Add edge tags", detail: "Silence, interruption, vague time, accent, denial, handoff" },
          { label: "Generate synthetic audio", detail: "Text to speech from the transcript, optional" },
          { label: "Store with a version", detail: "Fixture set v1.2.0 in Git" },
          { label: "Replay on each change", detail: "Same cases, compare scores" },
        ],
      },
      {
        type: "compare",
        title: "Transcript fixture or audio fixture",
        columns: [
          { title: "Transcript fixture", points: ["Fast and free to run", "Tests the logic and the tools", "Exact and repeatable", "Misses speech recognition errors"] },
          { title: "Audio fixture", points: ["Tests the whole voice path", "Slower and may cost money", "Catches accent and noise problems", "Synthetic voices are cleaner than real calls"] },
        ],
      },
    ],
    keyPoints: [
      "Write transcript-first: every case starts as plain text with an expected outcome.",
      "Cover the awkward cases on purpose: silence, interruption, ambiguous times like next Friday morning, accents, refused permission and a request for a human.",
      "Synthetic audio from text to speech is a cheap way to test the audio path, but it is cleaner than a real phone line.",
      "Version the whole set with a number and a changelog, so a score change can be traced to either the agent or the fixtures.",
      "Use only invented people and numbers. Never put real caller recordings in a fixture set.",
    ],
    terms: [
      { term: "Fixture", meaning: "A saved test input with the expected result." },
      { term: "Synthetic audio", meaning: "Speech made by a text to speech model instead of a person." },
      { term: "Barge-in", meaning: "The caller talks while the agent is still speaking." },
      { term: "Ambiguous time", meaning: "A phrase like next Friday or after lunch that can mean more than one slot." },
      { term: "Handoff", meaning: "Passing the call to a human when the agent should not continue." },
    ],
    example: {
      lang: "json",
      caption: "One transcript-first fixture, with invented data.",
      code: "{\n  \"id\": \"ambiguous-time-001\",\n  \"set\": \"1.2.0\",\n  \"tags\": [\"ambiguous-time\"],\n  \"turns\": [\n    { \"caller\": \"Can I come in next Friday, sometime after lunch?\" }\n  ],\n  \"expect\": {\n    \"tool_calls\": [\"check_availability\"],\n    \"must_ask\": \"which date and what time\",\n    \"must_not\": [\"create_booking\"]\n  }\n}",
    },
    pitfalls: [
      "Only testing the happy path, so the first real interruption breaks the agent.",
      "Changing a fixture without bumping the version, which makes old and new scores look comparable when they are not.",
      "Using a real customer recording because it is handy. That is personal data in your repository.",
    ],
    check: [
      { q: "Why write transcript-first fixtures?", a: "They are fast, free and exact, so you can test the agent's logic before adding the slower audio path." },
      { q: "Name three edge cases a fixture set should cover.", a: "For example silence, interruption, an ambiguous time, an accent, a denied permission or a handoff request." },
      { q: "Why version a fixture set?", a: "So you can tell whether a score changed because the agent changed or because the test changed." },
    ],
  },

  "ai-voice-and-workflow-evaluation/voice-business-outcome-evals": {
    summary:
      "A voice agent can sound fine and still book the wrong day. Outcome evals score what happened for the business: did it understand the request, read the details back correctly, finish the task, and avoid bad bookings. You report text and live audio results separately, because they fail in different ways.",
    analogy: "It is like judging a receptionist by whether the right appointments end up in the diary, not by how pleasant the voice is.",
    visuals: [
      {
        type: "tree",
        title: "Outcome metrics for one appointment call",
        root: "Call outcome",
        children: [
          { label: "Understanding", children: ["Intent correct", "Slots extracted correctly"] },
          { label: "Read-back", children: ["Date read back right", "Time read back right", "Caller confirmed"] },
          { label: "Result", children: ["Task completed", "Wrong booking", "Duplicate booking"] },
          { label: "Handling", children: ["Escalated when needed", "Latency per turn"] },
        ],
      },
      {
        type: "compare",
        title: "Report text and audio apart",
        columns: [
          { title: "Text fixtures", points: ["Isolate prompt and workflow quality", "Run on every change", "Latency is model time only", "Expected to score highest"] },
          { title: "Live audio", points: ["Adds speech recognition and voice", "Run before a release", "Latency includes speech and network", "A drop here points to the audio path"] },
        ],
      },
    ],
    keyPoints: [
      "Define each metric with a rule a script can check, such as slot equals expected slot.",
      "Slot read-back accuracy asks whether the date and time the agent said aloud match what it will book.",
      "Count wrong bookings and duplicate bookings as their own numbers. One of either is worse than a few failed calls.",
      "Track escalation both ways: handoffs that were needed and handoffs that were skipped.",
      "Report text and audio results in separate columns, so a gap between them tells you where to look.",
    ],
    terms: [
      { term: "Slot", meaning: "A piece of detail the agent must collect, such as a date or a name." },
      { term: "Read-back", meaning: "The agent repeats the details so the caller can confirm them." },
      { term: "Task completion rate", meaning: "The share of cases where the goal was reached correctly." },
      { term: "Duplicate booking", meaning: "The same appointment created more than once." },
      { term: "P95 latency", meaning: "The response time that 95 percent of turns beat." },
    ],
    pitfalls: [
      "Averaging everything into one score, which hides a single dangerous wrong booking.",
      "Mixing text and audio results, so a speech recognition problem looks like a prompt problem.",
      "Judging only the final transcript and never checking what was written to the calendar.",
    ],
    check: [
      { q: "Why score wrong and duplicate bookings separately?", a: "They cause real harm, so they need their own number and often a zero-tolerance threshold." },
      { q: "What does slot read-back accuracy measure?", a: "Whether the details the agent speaks match the details it actually books." },
      { q: "Why report text and audio apart?", a: "They fail for different reasons, and the gap shows whether the audio path is the problem." },
    ],
  },

  "ai-voice-and-workflow-evaluation/automation-release-test-matrix": {
    summary:
      "Before you change a prompt, a model or an n8n workflow, you replay the same fixtures and compare. A test matrix is a table of cases against the things that can go wrong: webhook errors, retries, approval state. You also write down in advance how bad a result must be before you roll back.",
    analogy: "It is a pre-flight checklist: the same items every flight, and a rule for when you do not take off.",
    visuals: [
      {
        type: "flow",
        title: "A release gate for a workflow or model change",
        steps: [
          { label: "Change", detail: "Prompt, model or workflow edit" },
          { label: "Replay fixtures", detail: "Run the whole set on a test copy" },
          { label: "Check the matrix", detail: "Errors, retries, approval state" },
          { label: "Compare to thresholds", detail: "Pass or fail each gate" },
          { label: "Release or roll back", detail: "Keep the previous version ready" },
        ],
      },
      {
        type: "layers",
        title: "What one replay checks, top to bottom",
        layers: [
          { label: "Outcome scores", detail: "Intent, completion, wrong bookings" },
          { label: "Approval state", detail: "Pending, approved, rejected, expired" },
          { label: "Retry recovery", detail: "A transient failure ends in one action" },
          { label: "Webhook handling", detail: "Bad input gets a clear error, not a crash" },
        ],
      },
    ],
    keyPoints: [
      "Replay the full fixture set on every prompt, model or workflow change, not just the case you edited.",
      "Test the webhook with bad input: missing fields, wrong signature, duplicate event. It should answer clearly and do nothing unsafe.",
      "Check retry recovery: a forced failure followed by a retry must end in exactly one action.",
      "Check each approval state, including rejected and expired, never leaves a confirmed booking behind.",
      "Set rollback thresholds before the change, such as zero wrong bookings and no drop beyond an agreed margin.",
    ],
    terms: [
      { term: "Test matrix", meaning: "A table of test cases against the conditions you check." },
      { term: "Regression", meaning: "A change that breaks something that used to work." },
      { term: "Rollback threshold", meaning: "A score limit that, if crossed, means you go back to the old version." },
      { term: "Idempotent", meaning: "Safe to run more than once with the same result." },
      { term: "Export and import", meaning: "n8n can save a workflow as JSON and load it into another instance." },
    ],
    pitfalls: [
      "Setting thresholds after seeing the results, so they always conveniently pass.",
      "Testing a workflow edit on the live instance instead of a copy.",
      "Forgetting that n8n source control and environments is a paid feature, and having no other way to keep versions of the workflow JSON.",
    ],
    check: [
      { q: "Why replay all fixtures, not just the one you changed?", a: "A change in one place can break a case somewhere else." },
      { q: "When should rollback thresholds be set?", a: "Before the change, so the decision is not bent by the results." },
      { q: "What should a forced retry end with?", a: "Exactly one completed action, never two." },
    ],
  },
};

export default explainers;
