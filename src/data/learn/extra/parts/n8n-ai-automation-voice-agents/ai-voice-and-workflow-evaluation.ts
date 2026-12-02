import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "ai-voice-and-workflow-evaluation/voice-agent-test-fixtures": {
    plain: [
      "A voice agent talks to people, and people are unpredictable. They go quiet, talk over the agent, say next Friday after lunch, or ask for a human. You cannot wait for these to happen live. You write them down as test cases and run them on purpose.",
      "Each test case is called a fixture. It has the words the caller says, what the agent should do, and what it must not do. Start with plain text. Text is quick to write, free to run and easy to compare.",
      "Later you turn the text into audio with a text to speech service. This tests the whole voice path, including speech recognition. Synthetic voices are cleaner than a real phone line, so treat audio results as a good sign, not a promise.",
      "Keep the whole set in Git with a version number. When a score changes, you can check whether the agent changed or the tests did. Use invented names and numbers only, never a real recording.",
    ],
    deepDive: [
      {
        heading: "What makes a good fixture",
        body: "A fixture should be small, specific and checkable. One case tests one behaviour. It lists the caller turns, the tools the agent may call, and the result you expect. It also lists what must never happen, such as creating a booking before the caller confirms. Give every case an ID and tags so you can run a group, for example all interruption cases. If a person cannot tell from the case whether the agent passed, a script cannot either.",
        bullets: ["One behaviour per case", "Expected tool calls and arguments", "A must-not list for unsafe actions", "Stable ID and tags", "No real personal data"],
      },
      {
        heading: "The edge cases that matter",
        body: "Happy paths teach you little. Cover silence, where the caller says nothing for several seconds. Cover interruption, where the caller speaks while the agent is talking. Cover ambiguous times, such as next Friday or around three. Cover accents and unclear speech by using different synthetic voices. Cover a denied permission, such as a caller refusing to confirm. Cover a handoff request, where the agent must stop and pass the call to a person. Each one has a clear right answer, even if that answer is to ask a question.",
        bullets: ["Silence and long pauses", "Barge-in interruptions", "Vague dates and times", "Different voices and accents", "Refusal and handoff"],
        visual: {
          type: "tree",
          title: "A fixture set organised by edge case",
          root: "Fixture set 1.2.0",
          children: [
            { label: "Timing", children: ["Silence", "Interruption", "Late reply"] },
            { label: "Meaning", children: ["Ambiguous time", "Two dates in one sentence"] },
            { label: "Voice", children: ["Accent A", "Accent B", "Noisy line"] },
            { label: "Control", children: ["Permission denied", "Handoff request"] },
          ],
        },
      },
      {
        heading: "Generating and storing audio",
        body: "A text to speech service turns each caller line into an audio file. Some providers charge per character, so check the current price page, or use a local open source voice for free. Store the audio next to the transcript, named by case ID and voice. Do not regenerate it every run, because voices can change when a provider updates a model. Pin the file and record which voice and date made it. In n8n you can also pin sample data on a node to replay it without calling the live service.",
      },
      {
        heading: "Versioning the set",
        body: "Treat the fixture set like code. Use a version number: bump the patch for a typo, the minor number for new cases, and the major number when expected results change. Write one line in a changelog per change. Every score report should say which set version it used. That one habit prevents the confusing argument about whether the agent got worse or the test got harder.",
        visual: {
          type: "cycle",
          title: "Fixture set maintenance loop",
          steps: [
            { label: "Find a real failure", detail: "From a redacted incident" },
            { label: "Write a new case", detail: "Invented data only" },
            { label: "Bump the version", detail: "Add a changelog line" },
            { label: "Replay everything", detail: "Check old cases still pass" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "A fixture replayed against the agent",
        actors: ["Test runner", "Agent under test", "Mock tools"],
        messages: [
          { from: 0, to: 1, label: "Caller turn from the fixture" },
          { from: 1, to: 2, label: "check_availability call" },
          { from: 2, to: 1, label: "Fixed list of slots" },
          { from: 1, to: 0, label: "Agent reply text" },
          { from: 0, to: 0, label: "Compare reply and calls to expected" },
        ],
      },
    ],
    examples: [
      {
        title: "A silence case",
        explanation: "The caller says one word and then nothing. The agent should wait, prompt once, then offer a human. It must not guess a time. The fixture records a short and a long gap so you can test both.",
        code: {
          lang: "json",
          code: "{\n  \"id\": \"silence-002\",\n  \"tags\": [\"silence\"],\n  \"turns\": [\n    { \"caller\": \"Hi, I want to book.\" },\n    { \"caller\": \"\", \"silence_ms\": 8000 }\n  ],\n  \"expect\": {\n    \"agent_says_contains\": \"still there\",\n    \"must_not\": [\"create_booking\"]\n  }\n}",
        },
      },
      {
        title: "Making audio from a case",
        explanation: "You loop over the fixtures, send each caller line to a text to speech service, and save the file by case ID. The command below is a placeholder script, with the provider details left for you to fill in from its current docs.",
        code: {
          lang: "bash",
          code: "for f in fixtures/v1.2.0/*.json; do\n  id=$(basename \"$f\" .json)\n  node scripts/tts.js \"$f\" --voice voiceA \\\n    --out \"audio/v1.2.0/$id.voiceA.wav\"\ndone\ngit add audio fixtures\ngit commit -m \"Fixture set 1.2.0 with audio\"",
        },
      },
    ],
    cheatSheet: [
      "Write transcript cases first, add audio second.",
      "One behaviour per fixture, with a must-not list.",
      "Cover silence, interruption, vague times, accents, refusal, handoff.",
      "Version the set and put the version in every score report.",
      "Pin generated audio; do not regenerate it on each run.",
      "Invented data only: example.com, fake names, fake numbers.",
    ],
    quiz: [
      { q: "Why start with transcript fixtures?", options: ["They are fast, free and exact to compare", "They test speech recognition", "They sound more natural", "They need no expected results"], answer: 0, why: "Text cases run quickly and repeat exactly, so logic problems show up before the slower audio path." },
      { q: "A fixture says the agent must not call create_booking. What is that called here?", options: ["A hint", "A must-not rule", "A voice setting", "A retry policy"], answer: 1, why: "A must-not rule lists actions that would make the case fail, such as booking too early." },
      { q: "When should you bump the major version of a fixture set?", options: ["After fixing a typo", "After adding one new case", "When expected results change", "After each test run"], answer: 2, why: "A major bump signals that old and new scores are no longer directly comparable." },
      { q: "Why pin generated audio files?", options: ["They take less disk space", "Providers never change voices", "Audio cannot be versioned", "A voice update could change results between runs"], answer: 3, why: "Fixed files keep the input identical, so a score change comes from the agent." },
    ],
    practice: [
      { level: "easy", task: "Write one transcript fixture for a caller who says Book me for next Friday morning. State the expected behaviour.", hint: "The date is ambiguous, so the agent should ask before booking.", solution: "id: ambiguous-time-001\ncaller: Book me for next Friday morning.\nexpect: agent asks which date and what time\nexpect tool calls: check_availability only after the date is clear\nmust_not: create_booking" },
      { level: "medium", task: "List six fixtures that together cover silence, interruption, an accent, refusal and a handoff request. Give each an ID and tags.", hint: "Use one tag per case so you can run groups.", solution: "silence-001 [silence]\ninterrupt-001 [interruption]\naccent-a-001 [accent, voiceA]\naccent-b-001 [accent, voiceB]\ndeny-001 [permission-denied]\nhandoff-001 [handoff]" },
      { level: "hard", task: "Design a folder layout and changelog for fixture set 1.3.0 that adds three interruption cases and changes one expected result.", hint: "A changed expected result means a major bump under the rule used here.", solution: "Because an expected result changed, this is 2.0.0.\nfixtures/v2.0.0/*.json\naudio/v2.0.0/<id>.<voice>.wav\nCHANGELOG.md:\n2.0.0 - added interrupt-002..004\n2.0.0 - handoff-001 now expects a human transfer, not a callback\nScore reports cite v2.0.0 and are not compared with v1.x." },
    ],
    faq: [
      { q: "Do I need real call recordings to test a voice agent?", a: "No. Write invented cases and use synthetic audio. Real recordings are personal data and should not sit in a repository." },
      { q: "How many fixtures are enough?", a: "Start with one per edge case, around 20 to 30, and add a new case each time a real failure teaches you something." },
      { q: "Is synthetic audio a good test of real callers?", a: "It tests the audio path, but it is cleaner than a real phone line, so also try some noise and several voices." },
    ],
  },

  "ai-voice-and-workflow-evaluation/voice-business-outcome-evals": {
    plain: [
      "A voice agent can sound friendly and still book the wrong day. So we score what happened, not how it sounded. Did it understand what the caller wanted? Did it read the details back correctly? Did the right appointment end up in the calendar?",
      "Each question becomes a number. Intent accuracy is the share of calls where the agent understood the goal. Read-back accuracy checks that the date and time it said aloud match what it booked. Task completion counts finished jobs.",
      "Some numbers are more serious than others. A wrong booking or a duplicate booking can harm a real person, so count them separately and aim for zero. Also track how often the agent hands over to a human, and how long each reply takes.",
      "Finally, report text and live audio results in separate columns. If text scores well and audio does not, the problem is in speech recognition or the audio path, not in your prompt.",
    ],
    deepDive: [
      {
        heading: "Turn each metric into a rule",
        body: "A metric is only useful if a script can compute it. Intent correct means the detected intent equals the expected intent in the fixture. Slot correct means each extracted value equals the expected value. Completed means the final state matches the fixture, for example one booking in the mock calendar at the right time. Write these as small functions, run them for every fixture, and store the results with the fixture set version and the agent version.",
        bullets: ["Intent: detected equals expected", "Slots: each value equals expected", "Completion: final state equals expected", "Store with set and agent versions"],
      },
      {
        heading: "Read-back, wrong and duplicate bookings",
        body: "Read-back is where voice agents go wrong quietly. The agent says Thursday the 14th at 3 pm, but the booking tool receives the 4th. Score this by comparing the spoken slots with the slots sent to the tool, and both with the expected values. Count a wrong booking when the calendar holds a time the caller did not agree to. Count a duplicate when the same caller and time appear twice. For these two, the target is zero, so report the raw count and not a percentage.",
        visual: {
          type: "sequence",
          title: "Where read-back can drift",
          actors: ["Caller", "Agent", "Booking tool"],
          messages: [
            { from: 0, to: 1, label: "Thursday afternoon, around three" },
            { from: 1, to: 0, label: "Spoken read-back: Thursday 14th, 3 pm" },
            { from: 0, to: 1, label: "Yes, that is right" },
            { from: 1, to: 2, label: "Tool call: date and time slots" },
            { from: 2, to: 1, label: "Booking created" },
          ],
        },
      },
      {
        heading: "Escalation and latency",
        body: "Escalation has two failure modes. The agent can hand over when it did not need to, which wastes staff time. Or it can fail to hand over when it should have, which frustrates the caller. Track both. For latency, measure the time from the caller finishing to the agent starting its reply, and report the median and the 95th percentile. A good median with a bad tail still feels broken to some callers.",
        bullets: ["Needed and taken", "Needed but missed", "Taken but not needed", "Median and P95 latency"],
      },
      {
        heading: "Text and audio, side by side",
        body: "Run the text fixtures on every change. They isolate prompt, model and workflow quality. Run the audio fixtures before a release, because they add speech recognition, the voice, and network delay. Show both in one table with separate columns. When the audio column falls but the text column does not, look at the speech to text step, the microphone settings and the interruption handling before you touch the prompt.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "A sample scorecard, set 1.2.0",
        columns: [
          { title: "Text run", points: ["Intent correct: 96 percent", "Read-back correct: 94 percent", "Wrong bookings: 0", "Duplicates: 0"] },
          { title: "Audio run", points: ["Intent correct: 90 percent", "Read-back correct: 86 percent", "Wrong bookings: 1", "Duplicates: 0"] },
        ],
      },
    ],
    examples: [
      {
        title: "Scoring read-back",
        explanation: "For each fixture, take the date and time the agent said aloud, the values sent to the booking tool and the expected values. The case passes only if all three agree. This small script prints one line per case and a total.",
        code: {
          lang: "ts",
          code: "type Row = { id: string; spoken: string; sent: string; expected: string };\n\nexport function readBackScore(rows: Row[]) {\n  const bad = rows.filter(\n    (r) => !(r.spoken === r.sent && r.sent === r.expected),\n  );\n  bad.forEach((r) => console.log(\"FAIL\", r.id, r.spoken, r.sent, r.expected));\n  return { total: rows.length, failed: bad.length };\n}",
        },
      },
      {
        title: "Finding duplicate bookings",
        explanation: "After a replay, read the mock calendar and group bookings by caller and start time. Any group larger than one is a duplicate. The count goes straight onto the scorecard, and one is enough to fail a release.",
        code: {
          lang: "ts",
          code: "type Booking = { caller: string; start: string };\n\nexport function duplicates(list: Booking[]) {\n  const seen = new Map<string, number>();\n  for (const b of list) {\n    const k = b.caller + \"|\" + b.start;\n    seen.set(k, (seen.get(k) ?? 0) + 1);\n  }\n  return [...seen.values()].filter((n) => n > 1).length;\n}",
        },
      },
    ],
    cheatSheet: [
      "Score outcomes: intent, read-back, completion, wrong and duplicate bookings, escalation, latency.",
      "Define each metric as a rule a script can check.",
      "Wrong and duplicate bookings: report counts, target zero.",
      "Report median and P95 latency, not just the average.",
      "Show text and audio results in separate columns.",
      "Always record fixture set and agent versions with a score.",
    ],
    quiz: [
      { q: "Why report wrong bookings as a count, not a percentage?", options: ["Percentages cannot be calculated", "A single wrong booking can harm a person, so every one matters", "Counts are easier to graph", "Text runs never produce them"], answer: 1, why: "With a zero target, any non-zero count is a failure, and a percentage can hide it." },
      { q: "Text scores are high but audio scores are low. Where do you look first?", options: ["The fixture version", "The calendar", "Speech recognition and the audio path", "The report format"], answer: 2, why: "The text run already shows the logic is fine, so the difference comes from the audio steps." },
      { q: "What does read-back accuracy compare?", options: ["Reply length and tone", "Server time and client time", "Booking price and quote", "Spoken details, tool arguments and expected values"], answer: 3, why: "It checks that what the caller heard is what was actually booked." },
      { q: "Why report P95 latency?", options: ["It shows slow turns that an average hides", "It is always smaller than the median", "It measures cost", "It replaces task completion"], answer: 0, why: "Some callers get the slow tail, and an average can look fine while they have a bad experience." },
    ],
    practice: [
      { level: "easy", task: "Write the rule for slot correct for a date and a time slot.", hint: "Compare each extracted value with the expected value.", solution: "slot_correct = (date == expected.date) AND (time == expected.time)\nOne wrong value makes the whole case fail." },
      { level: "medium", task: "Design a scorecard table with text and audio columns and six rows of metrics.", hint: "Include both zero-target counts and a latency row.", solution: "Metric | Text | Audio\nIntent correct | % | %\nRead-back correct | % | %\nTask completed | % | %\nWrong bookings | count | count\nDuplicate bookings | count | count\nLatency median / P95 | ms | ms" },
      { level: "hard", task: "Choose release rules for the scorecard. Include one rule on a zero count and one on a drop compared with the last release.", hint: "Decide the numbers before looking at results.", solution: "Block the release if:\n- wrong bookings > 0 or duplicates > 0 in either run\n- text intent correct falls more than 2 points below last release\n- audio read-back correct falls more than 3 points\n- P95 latency rises more than 20 percent\nRecord set version and agent version in the report." },
    ],
    faq: [
      { q: "What is a good task completion rate?", a: "It depends on your cases. Set a target from a baseline run, then watch the trend and make sure the zero-tolerance counts stay at zero." },
      { q: "Can a language model score the calls?", a: "It can help judge tone or wording, but use plain rules for money and booking facts, because those have exact right answers." },
      { q: "Why keep text and audio results apart?", a: "They fail for different reasons. Separate columns show whether to fix the prompt or the audio path." },
    ],
  },

  "ai-voice-and-workflow-evaluation/automation-release-test-matrix": {
    plain: [
      "Every time you change a prompt, a model or an n8n workflow, something else can break. The fix is to replay the same set of test cases after each change and compare the results with the last good run.",
      "A test matrix is just a table. Down the side are your cases. Across the top are the things you check: does the workflow handle a bad webhook, does a retry end in exactly one action, and does each approval state behave.",
      "Some checks matter more than others. A rejected or expired proposal must never leave a confirmed booking behind. A retry after a failure must not book twice. These are the ones that block a release.",
      "Before you start, decide your rollback thresholds. For example, zero wrong bookings and no big drop in scores. Writing the limits first means you cannot bend them to fit the results.",
    ],
    deepDive: [
      {
        heading: "Replay on every change",
        body: "Keep the workflow fixtures next to the voice fixtures. A workflow fixture is an input event, such as a proposal from the voice agent, with an expected result in the mock calendar and the audit record. Run all of them on a test copy of the workflow whenever the prompt, the model or the workflow JSON changes. Save the output next to the previous run so you can compare line by line. n8n can export and import workflows as JSON, which makes a test copy easy to create.",
        bullets: ["All fixtures, not only the edited one", "Run on a copy, not live", "Keep the last good result", "Record versions of each part"],
      },
      {
        heading: "Webhook errors and retries",
        body: "Send the webhook bad input: a missing field, a wrong signature, the same event twice. The right behaviour is a clear error response and no side effects. Then force a transient failure, for example by making the mock calendar fail on the first call. The workflow should retry within its limit and end with exactly one booking. Also force a permanent failure and check that it goes to review and not into an endless retry loop.",
        bullets: ["Missing or invalid fields", "Duplicate event", "Transient failure then success", "Permanent failure goes to review"],
        visual: {
          type: "sequence",
          title: "Retry recovery test",
          actors: ["Test runner", "n8n workflow", "Mock calendar"],
          messages: [
            { from: 0, to: 1, label: "Approved proposal event" },
            { from: 1, to: 2, label: "Create booking, key K1" },
            { from: 2, to: 1, label: "Forced error" },
            { from: 1, to: 2, label: "Retry with the same key K1" },
            { from: 2, to: 1, label: "Booking created once" },
            { from: 1, to: 0, label: "Audit record, one action" },
          ],
        },
      },
      {
        heading: "Approval states",
        body: "A proposal moves through states: pending, approved, rejected and expired, and sometimes failed. Test each one. Pending must not touch the calendar. Rejected must close the proposal and tell the caller. Expired must not book silently if someone approves late. Only approved may write, and only once. Check the state in the audit record and in the calendar, because a mismatch between them is itself a bug.",
        visual: {
          type: "tree",
          title: "States to cover in the matrix",
          root: "Proposal",
          children: [
            { label: "Open", children: ["Pending"] },
            { label: "Closed without booking", children: ["Rejected", "Expired", "Cancelled"] },
            { label: "Closed with booking", children: ["Approved and written"] },
            { label: "Problem", children: ["Failed, needs review"] },
          ],
        },
      },
      {
        heading: "Rollback thresholds",
        body: "A threshold is a rule that says stop. Write them before you test. Examples: any wrong or duplicate booking blocks the release; outcome scores may not drop by more than an agreed margin; P95 latency may not rise by more than a set amount. If a gate fails, redeploy the previous exported workflow and the previous prompt and model settings. Keep those exports so rollback takes minutes, not a rebuild. Source control and environments in n8n is a paid feature, so on other plans keep exported JSON in your own Git repository.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Matrix rows and pass rules",
        columns: [
          { title: "Must be zero", points: ["Wrong bookings", "Duplicate bookings", "Bookings from rejected or expired proposals"] },
          { title: "May move a little", points: ["Intent accuracy", "Read-back accuracy", "Latency within the agreed margin"] },
        ],
      },
    ],
    examples: [
      {
        title: "Duplicate webhook replay",
        explanation: "Send the same approved event twice with the same event ID. The first run creates one booking. The second should be recognised and skipped. The matrix row passes if the calendar holds exactly one booking and the audit record shows one write and one skip.",
        code: {
          lang: "bash",
          code: "BODY='{\"event_id\":\"evt-001\",\"proposal_id\":\"p-77\",\"state\":\"approved\"}'\nfor i in 1 2; do\n  curl -s -X POST https://n8n.example.com/webhook-test/approve \\\n    -H 'Content-Type: application/json' -d \"$BODY\"\ndone\n# expect: one booking, second call reports duplicate",
        },
      },
      {
        title: "A rollback decision",
        explanation: "A model change raised intent accuracy by one point but caused one duplicate booking in the retry case. The rule says any duplicate blocks the release. You redeploy the previous workflow export and keep the old model setting, then write the failing case as a new fixture.",
      },
    ],
    cheatSheet: [
      "Replay every fixture on each prompt, model or workflow change.",
      "Run replays on a test copy of the workflow.",
      "Webhook tests: missing field, bad signature, duplicate event.",
      "A forced retry must end with exactly one action.",
      "Pending, rejected and expired proposals never write to the calendar.",
      "Set rollback thresholds before testing, and keep the last export.",
    ],
    quiz: [
      { q: "Why run the whole fixture set after a small prompt edit?", options: ["The runner only works with full sets", "Small edits are always safe", "Fixtures expire", "A change in one place can break a case elsewhere"], answer: 3, why: "Regressions often appear in cases you did not touch." },
      { q: "A retry test should end with what?", options: ["Two identical bookings", "Exactly one completed action", "No audit record", "A manual deletion"], answer: 1, why: "The same idempotency key makes the retry safe, so only one action exists afterward." },
      { q: "A proposal expired and is approved late. What should happen?", options: ["Book it quietly", "Delete the calendar", "Refuse the write and ask for a new proposal", "Retry until it works"], answer: 2, why: "Expired means the offer is no longer valid, so booking silently could be wrong." },
      { q: "When should rollback thresholds be written?", options: ["Before running the tests", "After the first run", "Only if a test fails", "During the release call"], answer: 0, why: "Deciding first means the results cannot influence the limits." },
    ],
    practice: [
      { level: "easy", task: "List the four proposal states a matrix should cover, and say which one may write to the calendar.", hint: "Only one state results in a booking.", solution: "Pending: no write\nRejected: no write\nExpired: no write\nApproved: writes once\nFailed: needs review, no silent retry loop" },
      { level: "medium", task: "Write three webhook test inputs and the expected response for each.", hint: "Think of missing data, invalid signature and a repeat.", solution: "1. Missing proposal_id -> 400 style error, no side effects\n2. Wrong signature -> rejected, logged, no side effects\n3. Same event_id sent twice -> second marked duplicate, still one booking" },
      { level: "hard", task: "Write a release checklist with four gates and a rollback step, including how you keep workflow versions without paid source control.", hint: "Use exported JSON in Git.", solution: "Gates:\n1. Wrong or duplicate bookings = 0\n2. Intent and read-back drop within agreed margin\n3. Retry and approval-state rows all pass\n4. P95 latency within margin\nRollback: import the previous workflow JSON from Git tag release-n-1,\nrestore the previous prompt and model settings, replay the matrix,\nand record the failing case as a new fixture." },
    ],
    faq: [
      { q: "How do I get a test copy of an n8n workflow?", a: "Export it as JSON and import it into a test instance or as a new workflow, then point it at mock services." },
      { q: "Does n8n have built-in tools for testing AI workflows?", a: "n8n documents ways to test and improve AI workflows. Check its current docs for what your version and plan include." },
      { q: "What if a threshold fails but the change looks harmless?", a: "Treat the result as the rule. Investigate the failing case, fix it, and replay. Do not move the threshold." },
    ],
  },
};

export default extra;
