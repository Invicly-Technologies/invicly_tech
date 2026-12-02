import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "n8n-approvals-and-actions/ai-approval-proposal-state": {
    plain: [
      "When a model drafts something, such as a booking for Tuesday at 10:00, nothing has happened yet. It is only a proposal. Treating it that way keeps your system safe, because a proposal can be checked, changed or thrown away.",
      "A proposal has a state, which is a label for where it is in its life. Six are enough. Proposed means waiting for a person. Approved means a person said yes. Rejected means a person said no. Expired means it waited too long. Applied means the booking was written. Failed means the write did not work.",
      "Not every move is allowed. A proposal can go from proposed to approved, but never from rejected to approved. Writing these rules down, and enforcing them in the database, stops odd bugs such as a booking appearing from a proposal someone refused.",
      "Approval must point at an exact version. If the draft changes from 10:00 to 11:00, the earlier yes does not count. A new version needs a new review. Just before applying, the workflow also checks that the approver is still allowed to approve.",
    ],
    deepDive: [
      {
        heading: "The transition table",
        body: "A state machine is a list of allowed moves. Keep it as data or in one place in code so every workflow uses the same rules. From proposed you may go to approved, rejected or expired. From approved you may go to applied, failed or expired. Rejected, expired and applied are final. Failed may move to approved again only if a retry policy says so. Anything else is an error you log and ignore. This table is your main protection against late or duplicate messages.",
        bullets: ["proposed to approved, rejected or expired", "approved to applied, failed or expired", "rejected, expired, applied are final", "Everything else is refused and logged"],
        visual: {
          type: "compare",
          title: "Moves that are allowed and moves that are not",
          columns: [
            { title: "Allowed", points: ["proposed to approved", "approved to applied", "approved to failed", "proposed to expired"] },
            { title: "Refused", points: ["rejected to approved", "applied to proposed", "expired to applied", "failed to applied without a retry rule"] },
          ],
        },
      },
      {
        heading: "Bind approval to a version",
        body: "Give every proposal a version number that goes up each time its content changes. Store the version in the approval message and send it back in the callback. When the answer arrives, update only if the stored version still matches. This is called optimistic concurrency: you do not lock the row, you just make the update fail if someone changed it. A zero-row result means the state or version moved on, so the workflow tells the reviewer their view is out of date. A content hash of the draft works the same way.",
        bullets: ["Version goes up on every edit", "Callback carries the version", "UPDATE has version in the WHERE clause", "Zero rows updated means stale"],
      },
      {
        heading: "Expiry and the recheck before applying",
        body: "A slot that was free yesterday may not be free now. Give every proposal an expires_at time and check it both when approving and when applying. Also recheck authorisation at apply time, because the approver may have left or lost rights between the click and the write. A scheduled workflow can mark old proposals expired so dashboards stay honest. Record the reason for every state change, so later you can explain why a booking did or did not happen.",
        bullets: ["expires_at on every proposal", "Check expiry at approve and at apply", "Recheck the approver's rights before writing", "Log a reason for each change"],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "A stale approval is refused",
        actors: ["Reviewer", "Workflow", "Database"],
        messages: [
          { from: 1, to: 0, label: "Draft v1 sent for review" },
          { from: 2, to: 1, label: "Draft edited, now v2" },
          { from: 0, to: 1, label: "Approve v1" },
          { from: 1, to: 2, label: "UPDATE where version = 1" },
          { from: 2, to: 1, label: "0 rows updated" },
          { from: 1, to: 0, label: "Draft changed, please review v2" },
        ],
      },
    ],
    examples: [
      {
        title: "Table and guarded update",
        explanation: "A proposals table holds the state, version and expiry. The update only succeeds from the right state and version, and only if not expired.",
        code: {
          lang: "sql",
          code: "CREATE TABLE proposals (\n  id uuid PRIMARY KEY,\n  version int NOT NULL DEFAULT 1,\n  state text NOT NULL DEFAULT 'proposed'\n    CHECK (state IN ('proposed','approved','rejected','expired','applied','failed')),\n  expires_at timestamptz NOT NULL,\n  decided_by text, decided_at timestamptz\n);\nUPDATE proposals SET state='approved', decided_by=$1, decided_at=now()\nWHERE id=$2 AND version=$3 AND state='proposed' AND expires_at>now();",
        },
      },
      {
        title: "Walking one proposal through its life",
        explanation: "A caller asks for Tuesday 10:00. The workflow saves proposal v1 as proposed. The reviewer edits the time to 11:00, which creates v2. They approve v2. Before applying, the workflow confirms the reviewer still has the right and the proposal has not expired. The booking is written and the state becomes applied. If the calendar had refused, the state would be failed with the error stored.",
      },
    ],
    cheatSheet: [
      "Six states: proposed, approved, rejected, expired, applied, failed",
      "Final states: rejected, expired, applied",
      "Approve with WHERE state and version match, check rows updated",
      "Every proposal carries expires_at",
      "Recheck approver rights right before applying",
      "A CHECK constraint stops bad state values",
    ],
    quiz: [
      { q: "A reviewer approves version 1, but the draft is now version 2. What should happen?", options: ["Apply version 2", "Reject silently", "Apply version 1", "Refuse the approval and ask for a new review"], answer: 3, why: "An approval only covers the exact version the reviewer saw." },
      { q: "Which of these is a final state?", options: ["proposed", "approved", "rejected", "failed always"], answer: 2, why: "Rejected has no way out, while the others can still move on." },
      { q: "What does an UPDATE returning zero rows tell you?", options: ["The state or version changed, so the update is stale", "The database is down", "The booking was created", "The proposal was approved twice"], answer: 0, why: "The WHERE guard did not match any row." },
      { q: "Why recheck authorisation just before applying?", options: ["To slow things down", "Because the approver's rights may have changed since the click", "Because models forget", "To reset the version"], answer: 1, why: "Time passes between approval and the write, and rights can change." },
    ],
    practice: [
      { level: "easy", task: "List the allowed transitions for the six states in a small table.", hint: "Start with the three final states.", solution: "proposed -> approved | rejected | expired\napproved -> applied | failed | expired\nfailed -> approved (only with a retry rule)\nrejected, expired, applied -> none" },
      { level: "medium", task: "Create the proposals table with a CHECK constraint, insert one row, and approve it with a guarded UPDATE.", hint: "Use RETURNING to see whether a row changed.", solution: "Use the CREATE TABLE from the example.\nINSERT INTO proposals (id, expires_at) VALUES (gen_random_uuid(), now() + interval '1 hour');\nRun the UPDATE with the right version: one row returned.\nRun it again: no row returned.\nCleanup: DROP TABLE proposals;" },
      { level: "hard", task: "In n8n, build a workflow that approves a proposal via the Postgres node, and branches on whether a row came back.", hint: "Use the Execute Query operation with query parameters, then an If node on the item count.", solution: "1. Webhook receives id, version, decider.\n2. Postgres Execute Query runs the guarded UPDATE with RETURNING id, using query replacement values.\n3. If node: {{ $json.id }} is not empty.\n4. true: respond approved. false: respond stale.\nEvidence: first call approved, repeat call stale.\nUse a test database only." },
    ],
    faq: [
      { q: "Why not just use a yes or no flag?", a: "Flags cannot show expiry, failure or what was applied. States describe the full story." },
      { q: "Do I need a database for this?", a: "You need somewhere durable. A Postgres table is a good fit because of constraints and guarded updates." },
      { q: "What is optimistic concurrency?", a: "Letting several actors work freely, but making an update fail if the row changed since it was read." },
    ],
  },
  "n8n-approvals-and-actions/ai-human-review-workflow": {
    plain: [
      "Sometimes a workflow should stop and ask a person before doing something. In n8n the Wait node does this. The run pauses, n8n saves it, and it carries on later when a condition is met, such as a time passing or a webhook being called.",
      "To let a reviewer answer, you send them a message with a link or button. That link is a callback: a request that goes back into your workflow. The Wait node can generate a resume address that belongs to that one paused run. Only the right reply can continue the right run.",
      "Real life is messier than one click. A reviewer might reject the draft, change the time, answer after the proposal expired, or click Approve twice. Your workflow must treat each case on purpose, not by accident.",
      "Finally, keep a record. Store who decided, what they decided and when. If someone later asks why a booking exists, you can show the decision.",
    ],
    deepDive: [
      {
        heading: "Pausing with the Wait node",
        body: "The Wait node can resume after a time interval, at a set time, when a webhook is called, or when a form is submitted. For reviews, the webhook option fits: n8n provides a resume URL for the execution, available in the workflow as $execution.resumeUrl. Put that URL in the message to the reviewer. While waiting, the execution is stored and does not hold a worker busy. Set a time limit so a forgotten review does not wait forever, and handle the timeout path by marking the proposal expired. Some app nodes also offer a send and wait for response action that sends a message and waits for the answer.",
        bullets: ["Resume on webhook, form, interval or time", "Use $execution.resumeUrl in the message", "Always set a time limit", "Timeout means expired"],
      },
      {
        heading: "Authenticate the callback",
        body: "A resume link is a secret. Anyone holding it could answer. Reduce the risk in layers: keep the link out of logs and public places, use the authentication options the webhook offers, and also check the decider's identity inside your workflow. A common design has the reviewer open a page in your own app where they are logged in, and that page calls n8n with a signed token containing the proposal id, version and user. The workflow verifies the signature and checks the user's rights before recording a decision.",
        bullets: ["Treat the resume URL as a secret", "Use webhook authentication", "Verify a signed token with id, version and user", "Check the user's rights"],
      },
      {
        heading: "Edge cases to test",
        body: "Rejection: record it, tell the caller or staff, and write nothing downstream. Edit: create a new version, invalidate the old approval, and ask again. Late approval: the proposal is expired, so refuse and say why. Duplicate callback: the state is already approved, so return the same answer without doing anything twice. Test every one of these with fixtures, because the happy path will always work.",
        bullets: ["Reject: record, notify, stop", "Edit: new version, new review", "Late: refuse with a clear reason", "Duplicate: same answer, no second action"],
        visual: {
          type: "tree",
          title: "What a callback can be and what you do",
          root: "Incoming callback",
          children: [
            { label: "Valid approve", children: ["Update state with guard", "Continue to apply"] },
            { label: "Reject", children: ["Record decision", "Notify and stop"] },
            { label: "Stale or duplicate", children: ["Return current state", "Do nothing else"] },
            { label: "Unauthenticated", children: ["Reject request", "Log the attempt"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Timeline of a review with a timeout",
        steps: [
          { label: "Proposal saved", detail: "State proposed, expires in 2 hours" },
          { label: "Message sent", detail: "Includes the callback link" },
          { label: "Wait node", detail: "Paused with a time limit" },
          { label: "Decision or timeout", detail: "Approve, reject or expire" },
          { label: "Audit record", detail: "Who, what, when" },
        ],
      },
    ],
    examples: [
      {
        title: "Two clicks on Approve",
        explanation: "A reviewer double-clicks. The first call updates the proposal to approved and the workflow continues. The second call finds the state is already approved and the guarded update returns no row. The workflow answers already decided and does nothing more, so only one booking is made later.",
      },
      {
        title: "Recording the decision",
        explanation: "A short query stores the audit data together with the state change.",
        code: {
          lang: "sql",
          code: "WITH upd AS (\n  UPDATE proposals SET state = $4\n  WHERE id = $1 AND version = $2 AND state = 'proposed' AND expires_at > now()\n  RETURNING id\n)\nINSERT INTO decisions (proposal_id, decided_by, decision, decided_at)\nSELECT id, $3, $4, now() FROM upd;",
        },
      },
    ],
    cheatSheet: [
      "Wait node resumes on webhook, form, interval or time",
      "$execution.resumeUrl is the per-run resume address",
      "Always set a wait time limit and handle the timeout",
      "Resume links are secrets: authenticate and verify the user",
      "Duplicate or late callback: no second action",
      "Store who decided, what and when",
    ],
    quiz: [
      { q: "What does a Wait node do?", options: ["Deletes the execution", "Pauses a run until a condition such as a webhook call or time", "Retries failed nodes", "Runs nodes in parallel"], answer: 1, why: "It holds the execution until its resume condition is met." },
      { q: "A reviewer clicks Approve twice. What is right?", options: ["Create two bookings", "Reject the second as an attack", "Delete the proposal", "Ignore the second without repeating the action"], answer: 3, why: "A guarded state update makes the second click harmless." },
      { q: "A reviewer edits the draft. What follows?", options: ["A new version and a new review", "Apply the old version", "Approve automatically", "Expire the proposal"], answer: 0, why: "Approval is tied to an exact version." },
      { q: "Why record the decider?", options: ["To speed up the workflow", "To reduce token use", "To answer who approved a booking later", "To avoid using a database"], answer: 2, why: "An audit record gives accountability." },
    ],
    practice: [
      { level: "easy", task: "Write the four callback cases you must test and the expected result of each.", hint: "Think reject, late, duplicate, edited.", solution: "Reject: state rejected, nothing written.\nLate: refused, state stays expired.\nDuplicate: same answer, no second action.\nEdited: old approval refused, new version needs review." },
      { level: "medium", task: "Build Webhook, Wait (resume on webhook, 10 minute limit) and a Set node. Call the resume URL with curl.", hint: "Show $execution.resumeUrl in an earlier Set node during testing.", solution: "1. Manual Trigger, Set node: url = {{ $execution.resumeUrl }}.\n2. Wait node: resume On Webhook Call, limit 10 minutes.\n3. Set node: decision = {{ $json.body.decision }}.\n4. Run, copy the URL, then: curl -X POST <resume-url> -H 'Content-Type: application/json' -d '{\"decision\":\"approve\"}'\nEvidence: the execution finishes with decision = approve.\nCleanup: delete test executions." },
      { level: "hard", task: "Add the guarded UPDATE and test duplicate, late and edited callbacks with fixtures.", hint: "Make a fixture list of five calls and the expected outcomes.", solution: "Fixtures:\n1 approve v1 -> approved\n2 approve v1 again -> already decided\n3 approve v1 after expiry -> refused (expired)\n4 edit to v2, approve v1 -> refused (stale)\n5 approve v2 -> approved\nRun them in order against a test table and compare actual outcomes with expected.\nRollback: TRUNCATE the test tables." },
    ],
    faq: [
      { q: "Does a waiting execution use a lot of resources?", a: "No. n8n saves the state and does not keep it running while it waits." },
      { q: "Can I use Slack or email for the approval?", a: "Yes. Several app nodes have a send and wait for response action, or you can send a link to your own callback." },
      { q: "Is the Wait node enough for security?", a: "No. Add authentication on the callback and verify who decided inside the workflow." },
    ],
  },
  "n8n-approvals-and-actions/n8n-idempotent-booking-actions": {
    plain: [
      "Computers retry things. If a request times out, the sender does not know if it worked, so it tries again. For a booking this is dangerous: the first call may have worked and only the reply was lost, and the retry makes a second booking.",
      "Idempotent is the word for fixing this. An operation is idempotent if doing it twice leaves the same result as doing it once. Setting a light switch to on is idempotent. Adding a booking is not, unless you protect it.",
      "The protection is a key. Before you write, you claim an action key that comes from stable facts, such as the proposal id and version. A database rule says each key can exist only once. A second attempt with the same key finds the first and stops.",
      "Also keep the outcome. Store whether the action started, applied or failed. After a timeout you look up the booking by key. If it exists, mark it applied. If not, retry safely. Then check that every approved proposal has exactly one booking.",
    ],
    deepDive: [
      {
        heading: "Stable keys",
        body: "The key must be the same for every attempt of the same action and different for different actions. Good: proposal id plus version, for example prop_42:v2:create_booking. Bad: a random id made on each run, or the execution id, because a retry may be a new execution. Keep the key in your actions table with a unique constraint. If the calendar supports an idempotency key header on writes, send the same value so the calendar also recognises repeats. This idea is described in an IETF draft for an Idempotency-Key header, but check whether your target API supports it.",
        bullets: ["Same action, same key, every attempt", "Built from proposal id and version", "Unique constraint in your database", "Send it to the calendar if supported"],
      },
      {
        heading: "Persist the outcome with ON CONFLICT",
        body: "Insert the action row first with status started, using INSERT ... ON CONFLICT DO NOTHING. If a row comes back, you own the action and may call the calendar. If nothing comes back, another attempt already claimed it, so you read the stored status instead of writing again. After the calendar answers, update the row to applied with the booking id, or to failed with the error. This gives you a durable record that survives crashes.",
        bullets: ["Claim before you write", "No row returned means already claimed", "Update to applied with booking id", "Record the error on failure"],
        visual: {
          type: "flow",
          title: "Claim, write, record",
          steps: [
            { label: "Insert action key", detail: "ON CONFLICT DO NOTHING" },
            { label: "Row returned?", detail: "No means already claimed" },
            { label: "Call calendar with key" },
            { label: "Update action row", detail: "applied or failed" },
          ],
        },
      },
      {
        heading: "Reconcile a lost acknowledgement",
        body: "A timeout leaves you unsure. Do not retry blindly and do not assume failure. Ask the calendar whether a booking with your key exists. If yes, record applied and move on. If the calendar says no, retry with the same key. If the calendar cannot be asked, mark the action unknown and queue it for a person. Reconciliation can also run on a schedule, comparing your applied actions with the calendar and listing differences, which catches problems nobody noticed.",
        bullets: ["Look up by key after a timeout", "Exists: record applied", "Missing: retry with the same key", "Unknown: send to a person"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Retry without and with an action key",
        columns: [
          { title: "No key", points: ["Timeout then retry", "Calendar creates a second booking", "Customer gets two slots", "Hard to detect later"] },
          { title: "With a stable key", points: ["Timeout then lookup by key", "Existing booking is found", "Only one booking exists", "Outcome stored in the actions table"] },
        ],
      },
    ],
    examples: [
      {
        title: "The lost reply, step by step",
        explanation: "n8n claims key prop_42:v2 and calls the mock calendar. The calendar creates booking b-7 but the reply never arrives. n8n times out and looks up key prop_42:v2. The calendar returns b-7. n8n updates the action row to applied with b-7. A final check counts one booking for proposal 42.",
      },
      {
        title: "Claim the key and verify",
        explanation: "The claim query and a verification query that must return one for each applied proposal.",
        code: {
          lang: "sql",
          code: "CREATE TABLE actions (\n  action_key text PRIMARY KEY,\n  proposal_id uuid NOT NULL,\n  status text NOT NULL,\n  booking_id text\n);\nINSERT INTO actions (action_key, proposal_id, status)\nVALUES ($1, $2, 'started')\nON CONFLICT (action_key) DO NOTHING RETURNING action_key;\n-- verify: should be 1 for each applied proposal\nSELECT proposal_id, count(*) FROM actions\nWHERE status = 'applied' GROUP BY proposal_id;",
        },
      },
    ],
    cheatSheet: [
      "Idempotent: doing it twice equals doing it once",
      "Key = stable facts, such as proposal id plus version",
      "Never make a new random key per retry",
      "INSERT ... ON CONFLICT DO NOTHING claims the action once",
      "After a timeout: look up by key before retrying",
      "Verify: one booking per approved proposal",
    ],
    quiz: [
      { q: "Which key is best?", options: ["A random id made on each attempt", "The current time", "The execution id", "Proposal id plus version"], answer: 3, why: "It stays the same across retries of the same action." },
      { q: "A timeout happens after you called the calendar. What first?", options: ["Retry blindly", "Look up whether a booking with the key exists", "Mark the action failed", "Delete the proposal"], answer: 1, why: "The first call may have succeeded and only the reply was lost." },
      { q: "What does ON CONFLICT DO NOTHING returning no row mean?", options: ["The action key was already claimed", "The insert failed with an error", "The database is full", "The booking was deleted"], answer: 0, why: "Another attempt owns the action, so you read its status instead." },
      { q: "How do you confirm the result?", options: ["Trust the HTTP status", "Count messages sent", "Count bookings per proposal and expect one", "Check the model output"], answer: 2, why: "A count of one per approved proposal is direct evidence." },
    ],
    practice: [
      { level: "easy", task: "Write the action key for proposal 42, version 3, action create_booking.", hint: "Join stable parts with a separator.", solution: "prop_42:v3:create_booking\nThe same text every time that action is attempted." },
      { level: "medium", task: "Create the actions table and run the claim query twice with the same key.", hint: "The second run should return no row.", solution: "Create the table from the example.\nRun INSERT ... ON CONFLICT with key prop_42:v3:create_booking: one row returned.\nRun again: no row returned.\nSELECT count(*) FROM actions: 1.\nCleanup: DROP TABLE actions;" },
      { level: "hard", task: "Simulate a lost reply: a mock calendar that creates a booking but fails the response once. Show your workflow ends with one booking.", hint: "Make the mock return an error on the first call per key but still store the booking.", solution: "1. Mock calendar stores bookings keyed by key, and drops the first reply per key.\n2. n8n claims the key, calls the mock, gets a timeout.\n3. n8n GETs /bookings?key=<key>: returns the stored booking.\n4. n8n updates the action to applied.\n5. Run the verification query: count = 1.\nRepeat with a fresh key and a normal reply: count = 1 too.\nCleanup: clear mock data and the actions table." },
    ],
    faq: [
      { q: "Is a database unique constraint enough?", a: "It protects your records. The downstream system also needs an idempotency key or a lookup, or it may still create two bookings." },
      { q: "Does n8n's own retry setting cause duplicates?", a: "It can, if the write is not idempotent. Retry On Fail repeats the call, so protect the write first." },
      { q: "What if the calendar has no lookup and no idempotency key?", a: "Mark ambiguous outcomes as unknown and let a person check, rather than guessing." },
    ],
  },
};

export default extra;
