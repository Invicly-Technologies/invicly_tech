import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "azure-integration/azure-messaging-options": {
    summary:
      "Azure has three main messaging services and each one solves a different problem. Service Bus is a broker for commands and business messages that must not be lost, Event Grid pushes small notifications that something happened, and Event Hubs ingests large streams of telemetry that many readers replay. Picking the right one starts with asking what the message means and who must act on it.",
    analogy: "Service Bus is a registered letter, Event Grid is a doorbell, and Event Hubs is a CCTV recording you can rewind.",
    visuals: [
      {
        type: "compare",
        title: "Three services, three jobs",
        columns: [
          { title: "Service Bus", points: ["Commands and business messages", "Receiver pulls with peek-lock", "Queues and topics with subscriptions", "Dead-letter queue built in", "FIFO per session when enabled"] },
          { title: "Event Grid", points: ["Discrete event notifications", "Pushes to subscribers (handlers)", "Filters by event type and subject", "Retries for up to 24 hours by default", "No ordering guarantee"] },
          { title: "Event Hubs", points: ["High-volume telemetry streams", "Readers pull and track offsets", "Ordered within one partition", "Data kept for a retention period", "Many consumer groups replay the same data"] },
        ],
      },
    ],
    keyPoints: [
      "A command expects one owner to do work; an event only states a fact.",
      "Service Bus keeps each message until a receiver settles it or it expires.",
      "Event Grid is push-based and lightweight; handlers must respond quickly.",
      "Event Hubs is a log: readers move through it, nothing is deleted on read.",
      "All three deliver at least once, so every handler must cope with duplicates.",
    ],
    terms: [
      { term: "Queue", meaning: "A Service Bus entity where each message goes to exactly one competing receiver." },
      { term: "Topic and subscription", meaning: "A Service Bus entity that copies each message to every subscription, each with its own filter." },
      { term: "Event", meaning: "A small record that something happened, such as a blob being created." },
      { term: "Partition", meaning: "An ordered slice of an event hub; ordering holds only inside one partition." },
      { term: "Consumer group", meaning: "An independent view of an event hub with its own read positions." },
      { term: "At-least-once delivery", meaning: "A message may arrive more than once but should not be lost." },
    ],
    pitfalls: [
      "Using Event Grid for work that must be processed exactly in order; it does not promise order.",
      "Treating Event Hubs like a queue and expecting messages to disappear once read.",
      "Choosing Service Bus Basic and later needing topics, which Basic does not include.",
    ],
    check: [
      { q: "An order must be charged once by the billing service. Which service fits best?", a: "Service Bus, because it holds the command until one receiver completes it and dead-letters failures." },
      { q: "Ten thousand sensors send readings every second and two teams analyse them separately. Which service fits?", a: "Event Hubs, with one consumer group per team so each reads the stream independently." },
      { q: "You want to resize every image uploaded to a storage container. What reacts to the upload?", a: "An Event Grid subscription on the storage account's BlobCreated event, which pushes to a Function or a queue." },
    ],
  },

  "azure-integration/azure-reliable-workflows": {
    summary:
      "A reliable message handler finishes the work once, even when the same message arrives twice, the process crashes, or a dependency is down. On Azure that means a Function or Logic App reading Service Bus with peek-lock, an idempotent handler, bounded retries, and a dead-letter queue that someone actually checks. When the cause is fixed, failed messages are replayed by hand.",
    analogy: "Peek-lock is like borrowing a library book: you hold it for a while, and if you do not return it in time it goes back on the shelf for someone else.",
    visuals: [
      {
        type: "flow",
        title: "Life of one Service Bus message",
        steps: [
          { label: "Sent", detail: "Producer sends with a MessageId" },
          { label: "Locked", detail: "Function receives it in peek-lock mode" },
          { label: "Processed", detail: "Handler checks whether it already did this work" },
          { label: "Completed", detail: "Success removes the message" },
          { label: "Retried or dead-lettered", detail: "Failures return it; after MaxDeliveryCount it moves to the DLQ" },
        ],
      },
    ],
    keyPoints: [
      "Peek-lock hides a message for the lock duration; it reappears if not settled.",
      "Every failed attempt raises the delivery count; at the limit (10 by default) it is dead-lettered.",
      "Idempotency means repeating a message has the same effect as running it once.",
      "The dead-letter queue is a subqueue that never empties by itself; alert on its count.",
      "Replay only after the root cause is fixed, and keep the original MessageId.",
    ],
    terms: [
      { term: "Peek-lock", meaning: "Receive mode where a message is locked, not deleted, until the receiver completes it." },
      { term: "Lock duration", meaning: "How long a received message stays hidden; 1 minute by default, at most 5 minutes." },
      { term: "MaxDeliveryCount", meaning: "Attempts allowed before Service Bus dead-letters a message; default 10." },
      { term: "Dead-letter queue (DLQ)", meaning: "A subqueue that holds messages that could not be processed or expired." },
      { term: "Idempotency key", meaning: "A unique value, often the MessageId, used to detect work already done." },
    ],
    example: {
      lang: "python",
      code: "import azure.functions as func\n\napp = func.FunctionApp()\n\n@app.service_bus_queue_trigger(arg_name=\"msg\", queue_name=\"orders\",\n                               connection=\"ServiceBusConnection\")\ndef handle_order(msg: func.ServiceBusMessage) -> None:\n    order_id = msg.message_id\n    if already_processed(order_id):   # look up in your database\n        return                        # duplicate: do nothing, let it complete\n    charge_and_record(order_id, msg.get_body())  # one transaction\n    # raising an exception abandons the message so Service Bus retries it",
      caption: "Python v2 programming model. The helper functions stand for your own data access code.",
    },
    pitfalls: [
      "Writing to the database and then failing before completion, without a duplicate check, so the retry charges twice.",
      "Letting work run longer than the lock (and the Functions auto-renew limit) so another instance receives the same message.",
      "Nobody watching the dead-letter count, so failed orders sit there for weeks.",
    ],
    check: [
      { q: "What happens if a Function crashes halfway through handling a peek-locked message?", a: "The lock expires, the message becomes visible again with a higher delivery count, and it is retried." },
      { q: "Why is a message's MessageId useful for idempotency?", a: "It stays the same on every redelivery, so the handler can record it and skip work already done." },
      { q: "When should you replay messages from the dead-letter queue?", a: "After you understand and fix why they failed, otherwise they fail again and return to the DLQ." },
    ],
  },

  "azure-integration/azure-api-management": {
    summary:
      "Azure API Management (APIM) is a gateway that sits between API callers and your backend. It gives one public front door where you apply policies for authentication, rate limits, transformation and logging, and where you publish versions without changing the backend. Which features you get, such as virtual network support or a self-hosted gateway, depends on the pricing tier.",
    analogy: "APIM is the reception desk of an office: it checks who you are, how often you have visited, and sends you to the right room.",
    visuals: [
      {
        type: "sequence",
        title: "One call through API Management",
        actors: ["Client", "APIM gateway", "Microsoft Entra ID", "Backend API"],
        messages: [
          { from: 0, to: 1, label: "GET /orders/v2/42 with subscription key" },
          { from: 1, to: 2, label: "Key and rate limit pass; request token with managed identity" },
          { from: 2, to: 1, label: "Access token for the backend" },
          { from: 1, to: 3, label: "Forward request with bearer token" },
          { from: 3, to: 1, label: "200 response" },
          { from: 1, to: 0, label: "Outbound policies, then reply; log the call" },
        ],
      },
    ],
    keyPoints: [
      "Policies are XML statements in inbound, backend, outbound and on-error sections.",
      "Policies apply at global, product, API and operation scope; base pulls in the parent scope.",
      "A managed identity lets the gateway call the backend without stored secrets.",
      "Versions are for breaking changes callers choose; revisions are for safe, non-breaking edits.",
      "Tiers differ in SLA, scale, networking and gateway options; check before you design.",
    ],
    terms: [
      { term: "Gateway", meaning: "The APIM component that receives calls, runs policies and forwards to the backend." },
      { term: "Policy", meaning: "A configured step, such as rate-limit or set-header, run on a request or response." },
      { term: "Product", meaning: "A bundle of APIs that callers subscribe to, often with its own limits." },
      { term: "Subscription key", meaning: "A key a caller sends in the Ocp-Apim-Subscription-Key header to identify itself." },
      { term: "Version set", meaning: "A group of API versions chosen by path, header or query string." },
      { term: "Revision", meaning: "A non-breaking change to an API that you can test and then make current." },
    ],
    example: {
      lang: "xml",
      code: "<policies>\n  <inbound>\n    <base />\n    <rate-limit-by-key calls=\"100\" renewal-period=\"60\"\n        counter-key=\"@(context.Subscription.Id)\" />\n    <authentication-managed-identity resource=\"api://<backend-app-id>\" />\n  </inbound>\n  <backend><base /></backend>\n  <outbound><base /></outbound>\n  <on-error><base /></on-error>\n</policies>",
      caption: "Limit each subscription to 100 calls a minute and call the backend with the gateway's managed identity.",
    },
    pitfalls: [
      "Leaving the backend reachable directly from the internet, so callers bypass every policy.",
      "Removing base from a policy section and silently dropping the global policies.",
      "Designing around virtual network injection or a self-hosted gateway on a tier that does not offer it.",
    ],
    check: [
      { q: "What is the difference between an API version and a revision in APIM?", a: "A version is a separate, possibly breaking contract that callers select; a revision is a non-breaking change to the same version." },
      { q: "How can APIM call a backend protected by Microsoft Entra ID without a client secret?", a: "Enable a managed identity on the APIM instance and use the authentication-managed-identity policy to get a token for the backend." },
      { q: "A rate limit returns 429 to callers. Which policy section runs it?", a: "The inbound section, before the request reaches the backend." },
    ],
  },
};

export default explainers;
