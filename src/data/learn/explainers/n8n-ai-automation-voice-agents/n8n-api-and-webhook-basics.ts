import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "n8n-api-and-webhook-basics/n8n-webhook-intake": {
    summary:
      "A webhook is a URL that n8n listens on. Another system sends it an HTTP request, and a workflow starts. For booking requests you want the production URL, a caller check, validation, and a saved copy of the request before you answer with a clear status code.",
    analogy: "A webhook is like a letterbox with a lock: anyone can post a letter, but you only open the ones with the right key, and you write the letter in a ledger before you tell the sender it arrived.",
    visuals: [
      {
        type: "sequence",
        title: "Accept a booking request safely",
        actors: ["Caller", "n8n Webhook node", "Data table"],
        messages: [
          { from: 0, to: 1, label: "POST /webhook/bookings with a secret header" },
          { from: 1, to: 1, label: "Check header, fields and size" },
          { from: 1, to: 2, label: "Insert the request with its request ID" },
          { from: 2, to: 1, label: "Row saved" },
          { from: 1, to: 0, label: "202 Accepted with the request ID" },
        ],
      },
      {
        type: "compare",
        title: "Test URL and production URL",
        columns: [
          { title: "Test URL", points: ["Path starts with /webhook-test/", "Listens only while you click Listen for test event", "Shows incoming data in the editor", "Use it while building"] },
          { title: "Production URL", points: ["Path starts with /webhook/", "Works only when the workflow is active", "Runs appear in the Executions list", "Give this one to the real caller"] },
        ],
      },
    ],
    keyPoints: [
      "The test URL and the production URL are different. Give the caller the production URL and activate the workflow.",
      "Turn on authentication on the Webhook node (Basic, Header or JWT) so strangers cannot start your workflow.",
      "Check required fields, types and size first. Reject bad input with a 4xx code, not a crash.",
      "Save the request before you answer. Then a 2xx reply means the request is safe even if later steps fail.",
      "Use Respond to Webhook when you need to choose the status code and body yourself.",
    ],
    terms: [
      { term: "Webhook", meaning: "A URL that receives an HTTP request from another system and starts a workflow." },
      { term: "Production URL", meaning: "The /webhook/ address that works while the workflow is active." },
      { term: "Header auth", meaning: "A credential that checks a secret header value on every incoming call." },
      { term: "202 Accepted", meaning: "A status code meaning the request was received and will be processed later." },
      { term: "Idempotent", meaning: "Safe to receive twice: the second copy does not create a second booking." },
    ],
    example: {
      lang: "json",
      code: "{\n  \"requestId\": \"req-1042\",\n  \"name\": \"Alex Example\",\n  \"email\": \"alex@example.com\",\n  \"service\": \"consultation\",\n  \"start\": \"2027-03-02T09:30:00+01:00\",\n  \"timezone\": \"Europe/Berlin\"\n}",
      caption: "A synthetic booking request. Reject it with 400 if any field is missing or start is not an RFC 3339 date.",
    },
    pitfalls: [
      "Testing with the test URL and then giving it to the caller. It stops working as soon as you stop listening.",
      "Replying 200 first and saving later. If n8n stops in between, the request is lost and the caller thinks it worked.",
      "Leaving the webhook open with no authentication, so anyone who guesses the path can fill your queue.",
    ],
    check: [
      { q: "Which URL does the real caller use?", a: "The production URL that starts with /webhook/, with the workflow active." },
      { q: "Why save the request before replying?", a: "So a success reply means the request is stored. A later failure can then be retried from your copy." },
      { q: "Which status code fits a missing field?", a: "A 4xx code such as 400, because the caller sent something wrong and should fix it." },
    ],
  },

  "n8n-api-and-webhook-basics/n8n-connectors-credentials": {
    summary:
      "n8n has ready-made connector nodes for many services and a generic HTTP Request node for the rest. Both use credentials, which n8n stores encrypted so secrets stay out of node fields. Pick the connector when it does what you need, and use scoped credentials so a leak does little harm.",
    analogy: "A connector is a ready-made key cut for one door. The HTTP Request node is a blank you cut yourself: more flexible, but you take care of the fit.",
    visuals: [
      {
        type: "compare",
        title: "Connector node or HTTP Request node",
        columns: [
          { title: "Connector node", points: ["Fields and options already named", "Handles that service's paging and auth", "Updated by n8n when the API changes", "Limited to the actions it offers"] },
          { title: "HTTP Request node", points: ["Works with any REST API", "You set method, URL, query and body", "You read the API docs yourself", "Needed when no connector has your endpoint"] },
        ],
      },
      {
        type: "flow",
        title: "Rotate a credential without downtime",
        steps: [
          { label: "Create new key", detail: "In the service, with the same minimal scope" },
          { label: "Add to a new credential", detail: "Keep the old one for now" },
          { label: "Test the node", detail: "Run one safe call" },
          { label: "Switch nodes over", detail: "Select the new credential" },
          { label: "Revoke old key", detail: "Then delete the old credential" },
        ],
      },
    ],
    keyPoints: [
      "Use a connector node first. Use HTTP Request when the connector lacks the endpoint you need.",
      "Create one credential per purpose with the smallest scope, for example read-only calendar access.",
      "Never paste an API key into a node parameter, an expression or a Set node. Use the credential field.",
      "Test failure cases: a 401, a 404 and a 429. Decide what the workflow does with each.",
      "Rotate by adding the new credential first, testing it, switching, and only then revoking the old key.",
    ],
    terms: [
      { term: "Credential", meaning: "A saved, encrypted login or key that nodes can use without showing it." },
      { term: "Scope", meaning: "The list of things a key is allowed to do." },
      { term: "Least privilege", meaning: "Give a key only the access the workflow needs." },
      { term: "Rotation", meaning: "Replacing a key with a new one on a regular basis or after a leak." },
      { term: "Rate limit", meaning: "The most calls a service lets you make in a period; going over returns 429." },
    ],
    pitfalls: [
      "Using an admin key because it was quick. A leaked admin key can read and change everything.",
      "Copying a key into a Set node or expression so it shows up in execution data and exports.",
      "Revoking the old key before every workflow uses the new one, which breaks live runs.",
    ],
    check: [
      { q: "When is HTTP Request better than a connector?", a: "When the connector has no node or option for the endpoint you need." },
      { q: "Where should a secret live?", a: "In an n8n credential, never in node parameters or expressions." },
      { q: "What is the safe rotation order?", a: "Create and test the new credential, switch the nodes, then revoke the old key." },
    ],
  },

  "n8n-api-and-webhook-basics/n8n-schedules-and-cursors": {
    summary:
      "Polling means asking a source for new items on a timer, using the Schedule Trigger. A webhook pushes events to you, while polling pulls them. Polling needs a saved cursor (the last item seen) and an explicit time zone, so you skip duplicates and catch up after downtime.",
    analogy: "A cursor is a bookmark. When you come back after a break, you open the book at the bookmark instead of rereading from page one.",
    visuals: [
      {
        type: "flow",
        title: "One polling run with a cursor",
        steps: [
          { label: "Schedule fires", detail: "Every 15 minutes in the set time zone" },
          { label: "Read cursor", detail: "From a data table" },
          { label: "Fetch items since cursor", detail: "Ask the source for newer items" },
          { label: "Process new items", detail: "Skip keys already done" },
          { label: "Save new cursor", detail: "Only after processing worked" },
        ],
      },
      {
        type: "compare",
        title: "Polling or webhook",
        columns: [
          { title: "Polling", points: ["You control when it runs", "Works when the source cannot call you", "Delay up to one interval", "Needs a cursor and catch-up"] },
          { title: "Webhook", points: ["Near real time", "Needs a reachable public URL", "Source may retry and send duplicates", "Missed events if you were down"] },
        ],
      },
    ],
    keyPoints: [
      "Choose a webhook when the source can push. Choose polling when it cannot, or when you want control over timing.",
      "Save a cursor, such as the last updated time or last ID, in a data table or another store that survives restarts.",
      "Set the time zone in workflow settings. Otherwise the instance default decides when 09:00 happens.",
      "Skip items you already handled with a processed key or the Remove Duplicates node.",
      "A Schedule Trigger does not replay missed runs. Catch-up happens because the cursor asks for everything since last time.",
    ],
    terms: [
      { term: "Cursor", meaning: "A saved marker of where the last run stopped." },
      { term: "Schedule Trigger", meaning: "The n8n node that starts a workflow at set times or intervals." },
      { term: "Time zone", meaning: "The region whose clock decides when a time like 09:00 occurs, such as Europe/Berlin." },
      { term: "Deduplication", meaning: "Removing items you have already processed." },
      { term: "Catch-up", meaning: "Handling items that arrived while the workflow was not running." },
    ],
    pitfalls: [
      "Saving the cursor before processing. If a run fails halfway, those items are skipped forever.",
      "Assuming the schedule uses your local time when the server and workflow use another zone.",
      "Using only now minus 15 minutes as the window. A late run or downtime leaves a gap.",
    ],
    check: [
      { q: "Why persist a cursor?", a: "So each run starts where the last one stopped, even after a restart or downtime." },
      { q: "When should the cursor be saved?", a: "After the new items have been processed successfully." },
      { q: "Does n8n replay schedules missed during downtime?", a: "No. The next run catches up only if it queries everything since the saved cursor." },
    ],
  },
};

export default explainers;
