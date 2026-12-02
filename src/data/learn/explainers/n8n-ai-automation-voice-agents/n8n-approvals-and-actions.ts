import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "n8n-approvals-and-actions/ai-approval-proposal-state": {
    summary:
      "When a model drafts a booking, treat it as a proposal with a state, not as a done deal. A proposal moves through proposed, approved, rejected, expired, applied or failed. Approval applies to one exact version, so an edit means a new review.",
    analogy: "It is like a purchase order: someone signs a specific order, and changing it needs a new signature.",
    visuals: [
      {
        type: "tree",
        title: "The six proposal states",
        root: "Proposal",
        children: [
          { label: "proposed", children: ["Waiting for review"] },
          { label: "approved", children: ["Ready to apply"] },
          { label: "rejected", children: ["Final, nothing written"] },
          { label: "expired", children: ["Too old to apply"] },
          { label: "applied", children: ["Booking written once"] },
          { label: "failed", children: ["Write did not succeed"] },
        ],
      },
      {
        type: "flow",
        title: "Allowed path",
        steps: [
          { label: "proposed" },
          { label: "approved", detail: "Bound to version N" },
          { label: "Recheck permission", detail: "Still allowed? Still fresh?" },
          { label: "applied or failed" },
        ],
      },
    ],
    keyPoints: [
      "Allow only listed transitions. For example, rejected never becomes approved.",
      "Store a version number or content hash. An approval only counts for that version.",
      "Expire proposals after a set time so old slots are not booked by surprise.",
      "Recheck that the approver may still approve just before applying.",
    ],
    terms: [
      { term: "State", meaning: "Where a proposal is in its life." },
      { term: "Transition", meaning: "A move from one state to another." },
      { term: "Version", meaning: "A counter that increases when the draft changes." },
      { term: "Expiry", meaning: "The time after which a proposal can no longer be applied." },
      { term: "Terminal state", meaning: "A state with no way out, such as rejected." },
    ],
    example: {
      lang: "sql",
      caption: "Move to approved only from the right state and version",
      code: "UPDATE proposals\nSET state = 'approved', decided_by = $1, decided_at = now()\nWHERE id = $2 AND version = $3 AND state = 'proposed'\n  AND expires_at > now()\nRETURNING id;",
    },
    pitfalls: [
      "Approving by proposal id alone, so an edited draft is applied unreviewed.",
      "Checking permission once at review time and never again.",
      "Updating state in the workflow without a guard in the WHERE clause.",
    ],
    check: [
      { q: "Why bind approval to a version?", a: "So an edit after approval cannot sneak through." },
      { q: "What does the guarded UPDATE return if the state changed?", a: "No row, so the workflow knows to stop." },
      { q: "Name two states that end the proposal without a booking.", a: "Rejected and expired." },
    ],
  },
  "n8n-approvals-and-actions/ai-human-review-workflow": {
    summary:
      "A workflow can pause and wait for a person. In n8n the Wait node holds the execution until a webhook call, a form, or a time passes. The reviewer's answer comes back through a callback you must authenticate, and your workflow has to handle rejection, edits, late and duplicate answers.",
    analogy: "It is like leaving a note for a manager and going home. The note carries a numbered ticket, so only the right reply continues the job.",
    visuals: [
      {
        type: "sequence",
        title: "Pause and resume",
        actors: ["Workflow", "Reviewer", "Proposals table"],
        messages: [
          { from: 0, to: 2, label: "Save proposal as proposed" },
          { from: 0, to: 1, label: "Send draft with resume link" },
          { from: 0, to: 0, label: "Wait node pauses" },
          { from: 1, to: 0, label: "Callback: approve or reject" },
          { from: 0, to: 2, label: "Check state and version, then record decision" },
        ],
      },
    ],
    keyPoints: [
      "The Wait node can resume on a webhook call. The resume URL is unique to that execution.",
      "Protect the callback with authentication and check who decided.",
      "Ignore a callback if the proposal is no longer in the proposed state or the version differs.",
      "Record who decided and when, even for rejections.",
    ],
    terms: [
      { term: "Wait node", meaning: "An n8n node that pauses an execution until a resume condition happens." },
      { term: "Callback", meaning: "A request from the reviewer's tool back into your workflow." },
      { term: "Resume URL", meaning: "A per-execution address that continues a waiting run." },
      { term: "Late approval", meaning: "An answer that arrives after expiry or after a rejection." },
      { term: "Audit record", meaning: "A stored note of who decided what and when." },
    ],
    pitfalls: [
      "Leaving the resume link open so anyone can approve.",
      "Treating a second click on Approve as a second approval.",
      "Applying the original draft after the reviewer edited it.",
    ],
    check: [
      { q: "What happens to a duplicate callback?", a: "It is ignored because the state has already changed." },
      { q: "Why record the decider?", a: "So you can answer who approved a booking." },
      { q: "What should an edit cause?", a: "A new version and a fresh review." },
    ],
  },
  "n8n-approvals-and-actions/n8n-idempotent-booking-actions": {
    summary:
      "Idempotent means doing something twice has the same result as doing it once. Networks lose replies, so a retry can create a second booking unless the write is protected. Use a stable action key, store the outcome, and reconcile before you retry.",
    analogy: "It is like a numbered cinema ticket. Showing it twice still admits one person.",
    visuals: [
      {
        type: "sequence",
        title: "A lost acknowledgement, handled",
        actors: ["n8n", "Action log", "Mock calendar"],
        messages: [
          { from: 0, to: 1, label: "Insert action key (once)" },
          { from: 0, to: 2, label: "Create booking with the key" },
          { from: 2, to: 0, label: "Reply lost" },
          { from: 0, to: 2, label: "Retry with same key" },
          { from: 2, to: 0, label: "Returns the existing booking" },
          { from: 0, to: 1, label: "Store outcome applied" },
        ],
      },
    ],
    keyPoints: [
      "Build the key from stable facts, for example the proposal id plus version, never a random value per attempt.",
      "A unique constraint in Postgres, with INSERT ... ON CONFLICT, stops a second action row.",
      "Send the key to the calendar as an idempotency key if it supports one.",
      "After a timeout, look up the booking by key before retrying.",
    ],
    terms: [
      { term: "Idempotency key", meaning: "A unique label that lets a server recognise a repeat of the same request." },
      { term: "Action key", meaning: "Your own stable id for one approved action." },
      { term: "ON CONFLICT", meaning: "Postgres clause that decides what to do when a unique rule is hit." },
      { term: "Reconcile", meaning: "Compare your record with the other system and fix differences." },
    ],
    example: {
      lang: "sql",
      caption: "Claim the action once",
      code: "INSERT INTO actions (action_key, proposal_id, status)\nVALUES ($1, $2, 'started')\nON CONFLICT (action_key) DO NOTHING\nRETURNING action_key;\n-- no row returned: someone else already claimed it",
    },
    pitfalls: [
      "Generating a new key on every retry, which defeats the protection.",
      "Retrying blindly after a timeout without checking if the first call worked.",
      "Marking the action applied before the write is confirmed.",
    ],
    check: [
      { q: "What is idempotent in one line?", a: "Repeating it gives the same result as doing it once." },
      { q: "What do you check after a lost reply?", a: "Whether the booking already exists for that key." },
      { q: "How do you verify the outcome?", a: "Count bookings per proposal. The answer must be one." },
    ],
  },
};

export default explainers;
