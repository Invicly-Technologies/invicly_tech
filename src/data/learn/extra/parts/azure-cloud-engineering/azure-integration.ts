import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "azure-integration/azure-messaging-options": {
    plain: [
      "When one part of an app needs to tell another part something, it can call it directly or leave a message. Leaving a message means the sender does not wait, and the receiver can be busy, slow or even offline for a while. Azure offers three managed services for this, and they are easy to mix up because their names sound alike.",
      "Service Bus is for messages that carry work, such as charge this order or send this invoice. It keeps each message safe until a receiver says it is done. If the receiver keeps failing, the message moves to a dead-letter queue so a person can look at it.",
      "Event Grid is for short notices that something happened, such as a file was uploaded or a resource was deleted. It pushes the notice to whoever subscribed. The sender does not care who listens or what they do with it.",
      "Event Hubs is for a large, constant stream of data, such as clicks, logs or sensor readings. It stores the stream for a set time, and several readers can each read it at their own pace, even going back to replay it. A simple rule: work goes to Service Bus, facts go to Event Grid, and floods of data go to Event Hubs.",
    ],
    deepDive: [
      {
        heading: "Commands, events and streams",
        body: "Start by naming what the message means. A command asks for something to be done and has one owner: process payment 42. If it is lost, the business loses money, so it needs a broker that stores it, hands it to one receiver at a time and keeps failures. An event announces a fact: invoice 42 was paid. The publisher does not know or care how many subscribers react. A stream is a sequence of many small events whose value is in the whole series, like temperature every second. Readers want to process it in order, in bulk, and sometimes again from the start. Once you have named the message, the service choice is usually obvious, and the edge cases are about scale, order and cost.",
        visual: {
          type: "flow",
          title: "Choosing a service in four questions",
          steps: [
            { label: "Does one owner have to do work?", detail: "Yes: Service Bus queue" },
            { label: "Do several owners each do work?", detail: "Yes: Service Bus topic with subscriptions" },
            { label: "Is it a reaction to a fact?", detail: "Yes: Event Grid subscription" },
            { label: "Is it a high-volume series to analyse?", detail: "Yes: Event Hubs with consumer groups" },
          ],
        },
      },
      {
        heading: "Service Bus in more detail",
        body: "A Service Bus namespace holds queues and topics. A queue gives each message to one of many competing receivers, which spreads load. A topic copies each message to every subscription, and each subscription can filter by message properties, so billing and shipping both get the order they care about. Receivers usually use peek-lock: the message is locked while being processed and removed only when completed. Sessions group related messages by a SessionId and deliver them in order to one receiver at a time. Duplicate detection drops a resent message with the same MessageId inside a time window. Tiers matter: Basic has queues only, Standard adds topics, sessions and duplicate detection, and Premium gives dedicated capacity, larger messages and private networking.",
        bullets: ["Basic: queues only", "Standard: topics, sessions, duplicate detection; messages up to 256 KB", "Premium: dedicated resources, larger messages, private endpoints", "Dead-letter queue exists on every queue and subscription"],
      },
      {
        heading: "Event Grid in more detail",
        body: "Event Grid routes events from sources to handlers. Sources include Azure services, such as Blob Storage raising Microsoft.Storage.BlobCreated, and your own custom topics. A subscription says which events to send where, filtered by event type and by subject prefix or suffix, such as only files ending in .jpg. Handlers include Azure Functions, webhooks, Service Bus queues, Storage queues and Event Hubs. Delivery is push and at least once. If a handler fails, Event Grid retries with growing delays, by default up to 30 attempts or 24 hours, and can then write the event to a dead-letter blob container if you configured one. Events are small and carry a reference to the data, not the data itself, so the handler reads the blob separately.",
      },
      {
        heading: "Event Hubs in more detail",
        body: "An event hub is split into partitions. Producers send events, and events with the same partition key land in the same partition, which keeps them in order. Nothing is deleted when read. Instead each reader keeps a checkpoint, an offset saying how far it got, usually stored in a blob container. A consumer group is one independent set of checkpoints, so the alerting service and the archive job read the same data without getting in each other's way. Events stay for the retention period of the tier and then age out. Event Hubs also speaks the Apache Kafka protocol on Standard and higher tiers, so many Kafka clients can connect by changing their settings. Throughput is bought as capacity units, so idle hubs still cost money.",
        visual: {
          type: "sequence",
          title: "Two consumer groups reading one partition",
          actors: ["Sensor", "Event hub partition 0", "Alerts reader", "Archive reader"],
          messages: [
            { from: 0, to: 1, label: "Send reading, partition key device-7" },
            { from: 1, to: 2, label: "Alerts group reads offset 100" },
            { from: 2, to: 1, label: "Checkpoint at offset 100" },
            { from: 1, to: 3, label: "Archive group reads offsets 1 to 100 in bulk" },
            { from: 3, to: 1, label: "Checkpoint at offset 100 in its own group" },
          ],
        },
      },
      {
        heading: "Ordering, delivery and cost side by side",
        body: "None of the three gives exactly-once processing end to end, so idempotent handlers are always part of the design. Ordering differs: Service Bus orders within a session, Event Hubs within a partition, and Event Grid not at all. Retention differs too: Service Bus keeps a message until it is settled or its time to live runs out, Event Hubs keeps everything for a fixed period, and Event Grid keeps an undelivered event only while it retries. Costs follow the model. Event Grid is charged per operation and is cheap for low volume. Service Bus Standard has a monthly base charge plus operations. Event Hubs charges for reserved capacity per hour. For learning, Microsoft publishes Docker-based emulators for Service Bus and Event Hubs, so you can practise locally first.",
        bullets: ["Service Bus: ordered per session", "Event Hubs: ordered per partition", "Event Grid: no ordering promise", "All three: at least once, so plan for duplicates"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Example scenarios mapped to a service",
        root: "Online shop messaging",
        children: [
          { label: "Service Bus queue", children: ["Charge card for order", "Generate PDF invoice"] },
          { label: "Service Bus topic", children: ["Order placed: billing, shipping and loyalty each subscribe"] },
          { label: "Event Grid", children: ["Product image uploaded", "Key Vault secret near expiry"] },
          { label: "Event Hubs", children: ["Click stream from the web shop", "Application telemetry at high volume"] },
        ],
      },
    ],
    examples: [
      {
        title: "Three messages in one shop, three services",
        explanation: "Contoso's shop has three needs. Step 1: when a customer checks out, the API sends a ChargeOrder command. Losing it is not acceptable and only the payment worker should handle it, so it goes to a Service Bus queue named orders. Step 2: product managers upload photos to Blob Storage and thumbnails must be made. Nothing has to be sent by the app at all: an Event Grid subscription on BlobCreated, filtered to the images container, pushes the event to a Function. Step 3: the web front end emits about 2,000 click events a second for analytics and fraud checks. This goes to an event hub with 4 partitions and two consumer groups, one per team. Step 4: check the choice against failure. If the payment worker is down, orders wait in the queue; if analytics falls behind, it catches up from its checkpoint.",
        code: {
          lang: "bash",
          code: "az group create --name rg-msg-lab --location westeurope\naz servicebus namespace create --resource-group rg-msg-lab \\\n  --name sb-contoso-lab --sku Standard\naz servicebus queue create --resource-group rg-msg-lab \\\n  --namespace-name sb-contoso-lab --name orders --max-delivery-count 10\naz eventhubs namespace create --resource-group rg-msg-lab \\\n  --name evh-contoso-lab --sku Standard\naz eventhubs eventhub create --resource-group rg-msg-lab \\\n  --namespace-name evh-contoso-lab --name clicks --partition-count 4\n# cleanup when finished: az group delete --name rg-msg-lab --yes",
        },
      },
      {
        title: "Routing a storage event into a queue",
        explanation: "Sometimes you want an event to become durable work. Step 1: create a storage account and the orders queue from the first example. Step 2: create an Event Grid subscription on the storage account with the Service Bus queue as the endpoint and only the BlobCreated event type. Step 3: upload a test file such as invoice-0001.csv. Step 4: check the queue's active message count; you expect 1. Now a worker can process the upload with peek-lock and dead-lettering. Step 5: delete the resource group to stop charges. This pattern keeps Event Grid for the notification and Service Bus for the reliable work.",
        code: {
          lang: "bash",
          code: "ST_ID=$(az storage account show -g rg-msg-lab -n stcontosolab --query id -o tsv)\nQ_ID=$(az servicebus queue show -g rg-msg-lab --namespace-name sb-contoso-lab \\\n  -n orders --query id -o tsv)\naz eventgrid event-subscription create --name uploads-to-orders \\\n  --source-resource-id \"$ST_ID\" --endpoint-type servicebusqueue \\\n  --endpoint \"$Q_ID\" --included-event-types Microsoft.Storage.BlobCreated\naz servicebus queue show -g rg-msg-lab --namespace-name sb-contoso-lab \\\n  -n orders --query countDetails.activeMessageCount",
        },
      },
    ],
    cheatSheet: [
      "Command with one owner: Service Bus queue",
      "Same message to several owners with filters: Service Bus topic and subscriptions",
      "Reaction to a resource or app fact: Event Grid subscription",
      "High-volume telemetry with replay: Event Hubs plus one consumer group per reader",
      "Order: Service Bus per session, Event Hubs per partition, Event Grid none",
      "Service Bus Basic has no topics; pick Standard or Premium if you may need them",
      "All three are at-least-once: make every handler idempotent",
      "Practise locally with the Service Bus and Event Hubs emulators before paying for a namespace",
    ],
    quiz: [
      {
        q: "A message says ship order 812. Only one warehouse worker may act on it, and failures must be kept for review. Which service fits?",
        options: ["Event Grid", "Service Bus queue", "Event Hubs", "Blob Storage"],
        answer: 1,
        why: "A Service Bus queue gives each message to one receiver and dead-letters messages that keep failing.",
      },
      {
        q: "Which service keeps data for a retention period and lets several independent readers replay it?",
        options: ["Event Hubs", "Service Bus queue", "Event Grid", "Service Bus Basic"],
        answer: 0,
        why: "Event Hubs is a partitioned log; consumer groups track their own offsets and can re-read.",
      },
      {
        q: "Your team needs Service Bus topics. Which tier is the cheapest that includes them?",
        options: ["Basic", "Premium", "Standard", "Any tier, topics are free"],
        answer: 2,
        why: "Basic supports queues only; Standard adds topics, sessions and duplicate detection.",
      },
      {
        q: "Where does Event Hubs guarantee ordering?",
        options: ["Across the whole event hub", "Nowhere", "Across all consumer groups", "Within a single partition"],
        answer: 3,
        why: "Events with the same partition key go to one partition and stay in order there.",
      },
      {
        q: "An Event Grid handler is down for an hour. What happens by default?",
        options: ["Events are lost immediately", "Event Grid retries with growing delays for up to 24 hours", "Events are stored for 90 days", "The publisher receives an error and must resend"],
        answer: 1,
        why: "Event Grid retries delivery on a backoff schedule, by default up to 30 attempts or 24 hours.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Classify each message: (a) password reset email must be sent, (b) a VM was deallocated, (c) 500 log lines a second from a web farm, (d) a new order must be billed and also shipped.",
        hint: "Ask whether it is work for one owner, work for several owners, a fact, or a stream.",
        solution: "(a) Service Bus queue: one sender service does the work\n(b) Event Grid: a fact about a resource, react if interested\n(c) Event Hubs: high-volume stream for analysis\n(d) Service Bus topic: billing and shipping each get a subscription",
      },
      {
        level: "medium",
        task: "Create a Standard Service Bus namespace with a queue named orders, send one test message from the Service Bus Explorer in the portal, and confirm the count with the CLI. Then clean up.",
        hint: "Service Bus Explorer is on the queue's page. The count lives under countDetails.",
        solution: "az group create -n rg-sb-lab -l westeurope\naz servicebus namespace create -g rg-sb-lab -n sb-<unique> --sku Standard\naz servicebus queue create -g rg-sb-lab --namespace-name sb-<unique> -n orders\n# Portal: queue orders > Service Bus Explorer > Send messages\naz servicebus queue show -g rg-sb-lab --namespace-name sb-<unique> \\\n  -n orders --query countDetails.activeMessageCount   # expect 1\naz group delete -n rg-sb-lab --yes",
      },
      {
        level: "hard",
        task: "A fleet of 50,000 devices sends a reading every 10 seconds. Alerts need readings per device in order; finance needs a nightly export. Design the ingestion: service, partition key, consumer groups and what happens if the alert reader stops for two hours.",
        hint: "Work out events per second, then think about ordering per device and independent readers.",
        solution: "Rate: 50,000 / 10 = 5,000 events per second -> Event Hubs\nPartition key: deviceId, so each device's readings stay ordered\nPartitions: several (for example 8) so readers can scale out\nConsumer groups: alerts and finance-export, each with own checkpoints\nAlert reader down 2 h: data stays in the hub within retention;\non restart it resumes from its last checkpoint and catches up\nFinance job reads nightly from its own group without affecting alerts",
      },
    ],
    faq: [
      {
        q: "Can I just use Storage queues instead of Service Bus?",
        a: "For simple, cheap background jobs, yes. Storage queues lack topics, sessions, duplicate detection and a built-in dead-letter queue, so use Service Bus when business messages need those guarantees.",
      },
      {
        q: "Is Event Grid the same as Event Hubs?",
        a: "No. Event Grid pushes individual notifications to handlers and forgets them once delivered. Event Hubs stores a high-volume stream that readers pull and can replay.",
      },
      {
        q: "Do any of these services give exactly-once delivery?",
        a: "Not end to end. Service Bus duplicate detection helps on the sending side, but your handler can still see a message twice after a crash, so design it to be idempotent.",
      },
      {
        q: "Can I try these without paying?",
        a: "Event Grid has a free monthly allowance of operations. Service Bus and Event Hubs have Docker-based emulators for local development, and a free trial subscription covers a short cloud lab.",
      },
    ],
  },

  "azure-integration/azure-reliable-workflows": {
    plain: [
      "Messages fail. A database is busy, a bug throws an error, or a server restarts halfway through. A reliable workflow expects this. It retries what might work next time, stops retrying what never will, and never does the same piece of work twice by accident.",
      "Service Bus helps with peek-lock. When your code receives a message, the message is hidden and locked, not deleted. If your code finishes, it completes the message and it is gone. If your code crashes or gives up, the lock runs out and the message comes back for another try.",
      "Because messages can come back, your code may see the same one twice. Idempotent code makes this harmless. For example, before charging an order, it checks a table of order IDs it has already charged. If the ID is there, it simply stops.",
      "After a set number of tries, ten by default, Service Bus moves the message to the dead-letter queue. That is a holding area for problem messages. A person looks at them, fixes the cause, and then sends them back to be processed again. That last step is called a replay.",
    ],
    deepDive: [
      {
        heading: "Settling a message: complete, abandon, dead-letter, defer",
        body: "In peek-lock mode a receiver must settle each message. Complete removes it. Abandon releases the lock at once so it can be delivered again, and the delivery count goes up. Dead-letter moves it straight to the dead-letter queue with a reason, which is right for a message that can never succeed, such as invalid JSON. Defer sets it aside to be fetched later by sequence number. If the receiver does nothing, the lock expires after the lock duration, 1 minute by default, and the effect is like an abandon. Azure Functions settles for you: with autoCompleteMessages left at its default of true, a normal return completes the message and an exception abandons it. The Functions host also renews the lock while your code runs, up to maxAutoLockRenewalDuration, 5 minutes by default.",
        bullets: ["Complete: done, remove it", "Abandon: try again, count goes up", "Dead-letter: never going to work, keep for review", "Lock expiry behaves like abandon"],
      },
      {
        heading: "Designing an idempotent handler",
        body: "Idempotent means running the handler twice gives the same result as running it once. The most dependable pattern is an inbox table. The producer sets a stable MessageId, such as the order ID. The handler opens a database transaction, inserts the MessageId into a processed_messages table with a unique constraint, does its business writes, and commits. A duplicate hits the unique constraint, so the handler rolls back and returns normally, letting the message complete. Other techniques help too: upserts instead of inserts, setting a status rather than adding to a balance, and passing an idempotency key to payment providers that support one. Service Bus duplicate detection is useful but only filters resent messages on the way in, inside a time window. It does not protect you from processing the same delivery twice after a crash.",
        visual: {
          type: "flow",
          title: "Inbox pattern inside one transaction",
          steps: [
            { label: "Begin transaction" },
            { label: "Insert MessageId", detail: "Unique constraint on processed_messages" },
            { label: "Duplicate?", detail: "Yes: roll back and return, message completes" },
            { label: "Do business writes", detail: "Order status, payment record" },
            { label: "Commit", detail: "Then the trigger completes the message" },
          ],
        },
      },
      {
        heading: "Retries: transient versus poison",
        body: "A transient failure goes away on its own: a timeout, a throttled database, a brief network error. A poison message fails every time: bad data, a missing required field, a bug. Retry transient failures inside the handler with a short backoff, using your SDK's retry settings, so one blip does not spend a delivery attempt. Let Service Bus redeliver for failures that last longer. Note that Service Bus redelivers straight away, without a delay, so ten quick failures can burn through MaxDeliveryCount in seconds during an outage. If you need longer waits, send a copy of the message scheduled for later and complete the original. For poison messages, dead-letter them yourself as soon as you can tell, with a clear reason, rather than wasting nine more attempts.",
        bullets: ["Transient: retry in code with backoff", "Long outage: let redelivery or a scheduled resend handle it", "Poison: dead-letter immediately with a reason", "Alert on the dead-letter count, not on each failure"],
      },
      {
        heading: "Reading the dead-letter queue",
        body: "Every queue and topic subscription has a dead-letter subqueue, addressed as orders/$deadletterqueue. Messages there keep their body and properties, plus DeadLetterReason and DeadLetterErrorDescription. Common reasons are MaxDeliveryCountExceeded, TTLExpiredException when expiry dead-lettering is turned on, and whatever reason your own code set. Service Bus never cleans this queue for you, and messages there count toward the namespace size. You can browse it in the portal with Service Bus Explorer, check the count with az servicebus queue show and countDetails.deadLetterMessageCount, or read it with an SDK. Treat a growing count as an incident signal and create an Azure Monitor alert on the DeadletteredMessages metric.",
      },
      {
        heading: "Logic Apps and manual replay",
        body: "Logic Apps is a low-code alternative to a Function. A workflow can start with the Service Bus trigger that receives messages in peek-lock mode, call other connectors, and then use the Complete or Dead-letter actions. Each action has a retry policy; the default is exponential backoff with up to four retries. Run history shows every input and output, and you can resubmit a failed run once the cause is fixed. Replay from the dead-letter queue is a manual decision. Read each dead-lettered message, fix the data or deploy the bug fix, send a copy back to the main queue, and complete the dead-lettered original. Keep the same MessageId so your inbox table still blocks duplicates. If duplicate detection is on, wait until its window has passed, or the resend will be silently dropped.",
        visual: {
          type: "cycle",
          title: "Dead-letter triage loop",
          steps: [
            { label: "Alert fires", detail: "Dead-letter count above zero" },
            { label: "Inspect", detail: "Read reason and a sample body" },
            { label: "Fix cause", detail: "Deploy code fix or correct data" },
            { label: "Replay", detail: "Resend copies, complete originals" },
            { label: "Verify", detail: "Main queue drains, DLQ back to zero" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Azure Functions or Logic Apps for a message handler",
        columns: [
          { title: "Azure Functions", points: ["You write code in Python, C#, JavaScript and more", "Auto-completes on success, abandons on exception", "Lock renewed automatically up to a limit", "Best for custom logic and unit tests"] },
          { title: "Logic Apps", points: ["Designer-built workflow with connectors", "Explicit Complete and Dead-letter actions", "Retry policy on each action", "Run history and resubmit for operators"] },
        ],
      },
    ],
    examples: [
      {
        title: "A synthetic poison message end to end",
        explanation: "Prerequisites: a Standard namespace with an orders queue created with --max-delivery-count 3 so the lab is quick, and the Function below, whose managed identity has the Azure Service Bus Data Receiver role. Step 1: send a good fixture, {\"orderId\": \"ord-1001\", \"amount\": 25.00}, with MessageId ord-1001. Evidence: one execution in the Function log and an active count of 0. Step 2: send it again with the same MessageId. Evidence: the log says already processed and nothing else changes. Step 3: send a poison fixture, {\"orderId\": \"ord-1002\", \"amount\": \"abc\"}. The handler raises, Service Bus redelivers it three times, then dead-letters it with MaxDeliveryCountExceeded. Evidence: deadLetterMessageCount is 1. Cleanup: delete the resource group.",
        code: {
          lang: "python",
          code: "import json, logging\nimport azure.functions as func\n\napp = func.FunctionApp()\n\n@app.service_bus_queue_trigger(arg_name=\"msg\", queue_name=\"orders\",\n                               connection=\"ServiceBusConnection\")\ndef handle(msg: func.ServiceBusMessage) -> None:\n    order = json.loads(msg.get_body())\n    if not isinstance(order.get(\"amount\"), (int, float)):\n        raise ValueError(f\"invalid amount in {msg.message_id}\")  # abandons\n    if already_processed(msg.message_id):\n        logging.info(\"already processed %s\", msg.message_id)\n        return\n    record_order(msg.message_id, order)  # inbox insert + order in one transaction",
        },
      },
      {
        title: "Replaying dead-lettered orders after a fix",
        explanation: "A bug rejected every order with a currency of CHF, and 37 messages are in the dead-letter queue. Step 1: browse a few in Service Bus Explorer and confirm they share the same DeadLetterErrorDescription. Step 2: deploy the fix and test it with one new message. Step 3: run the script below, which reads each dead-lettered message, sends a copy to the main queue with the same MessageId and properties, and completes the original. The identity needs Data Sender and Data Receiver roles on the namespace. Step 4: evidence: the dead-letter count falls to 0, the main queue drains, and 37 orders show as processed. Rollback: if the fix is wrong, the messages return to the dead-letter queue and nothing is lost.",
        code: {
          lang: "python",
          code: "from azure.identity import DefaultAzureCredential\nfrom azure.servicebus import ServiceBusClient, ServiceBusMessage, ServiceBusSubQueue\n\nNS = \"sb-contoso-lab.servicebus.windows.net\"\nwith ServiceBusClient(NS, DefaultAzureCredential()) as client:\n    dlq = client.get_queue_receiver(\"orders\", sub_queue=ServiceBusSubQueue.DEAD_LETTER,\n                                    max_wait_time=5)\n    sender = client.get_queue_sender(\"orders\")\n    with dlq, sender:\n        for m in dlq:\n            sender.send_messages(ServiceBusMessage(b\"\".join(m.body),\n                message_id=m.message_id, application_properties=m.application_properties))\n            dlq.complete_message(m)",
        },
      },
    ],
    cheatSheet: [
      "Lock duration default 1 minute, maximum 5 minutes; Functions auto-renews up to 5 minutes by default",
      "MaxDeliveryCount default 10; reaching it dead-letters with MaxDeliveryCountExceeded",
      "Dead-letter path: queue/$deadletterqueue or topic/subscriptions/name/$deadletterqueue",
      "Functions: return completes, exception abandons (autoCompleteMessages = true)",
      "Idempotency: unique MessageId in an inbox table, written in the same transaction as the work",
      "Dead-letter poison messages yourself with a clear reason instead of waiting for 10 failures",
      "Alert on the DeadletteredMessages metric; the DLQ never empties itself",
      "Replay keeps the MessageId; wait out the duplicate detection window if it is on",
    ],
    quiz: [
      {
        q: "A Function throws an exception while handling a Service Bus message with default settings. What happens to the message?",
        options: ["It is deleted", "It is abandoned and delivered again with a higher delivery count", "It goes straight to the dead-letter queue", "It is deferred for an hour"],
        answer: 1,
        why: "With auto-complete on, an exception abandons the message, so it returns to the queue for another attempt.",
      },
      {
        q: "Which design makes a payment handler safe against duplicate deliveries?",
        options: ["Turning on duplicate detection only", "Raising the lock duration to 5 minutes", "Using receive-and-delete mode", "Recording the MessageId under a unique constraint in the same transaction as the payment"],
        answer: 3,
        why: "The inbox record and the payment commit together, so a second delivery fails the unique check and does nothing.",
      },
      {
        q: "A message has invalid JSON. What is the best action?",
        options: ["Dead-letter it immediately with a reason", "Abandon it so it retries ten times", "Complete it and ignore the error", "Raise MaxDeliveryCount to 100"],
        answer: 0,
        why: "Retrying a poison message cannot succeed; dead-lettering at once saves attempts and records why.",
      },
      {
        q: "You resend a dead-lettered message with the same MessageId two minutes after it was first sent, and duplicate detection has a 10-minute window. What happens?",
        options: ["It is processed normally", "It goes back to the dead-letter queue", "Service Bus accepts the send but drops it as a duplicate", "The send fails with an error"],
        answer: 2,
        why: "Duplicate detection silently discards messages whose MessageId was seen inside the window.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Check how many active and dead-lettered messages a queue holds, using the CLI.",
        hint: "az servicebus queue show returns a countDetails object.",
        solution: "az servicebus queue show -g rg-msg-lab --namespace-name sb-contoso-lab \\\n  -n orders --query \"countDetails.{active:activeMessageCount, dead:deadLetterMessageCount}\"\n# expected: {\"active\": 0, \"dead\": 1} after the poison test",
      },
      {
        level: "medium",
        task: "Write the SQL for an inbox table and the statement a handler runs first, so a second delivery of the same message is detected.",
        hint: "A primary key on message_id gives you the unique constraint for free.",
        solution: "CREATE TABLE processed_messages (\n  message_id  text PRIMARY KEY,\n  processed_at timestamptz NOT NULL DEFAULT now()\n);\n-- inside the handler's transaction, before any business writes:\nINSERT INTO processed_messages (message_id) VALUES ($1)\nON CONFLICT (message_id) DO NOTHING;\n-- 0 rows inserted means duplicate: roll back and return normally",
      },
      {
        level: "hard",
        task: "During a 20-minute database outage every order failed and was dead-lettered within seconds. Propose two changes so the next outage does not fill the dead-letter queue, and describe the replay for this one.",
        hint: "Service Bus redelivers immediately. Think about backoff inside the handler and delaying a resend.",
        solution: "1. Retry transient DB errors in code with exponential backoff\n   (for example 3 tries over about 30 seconds) before failing.\n2. On a persistent transient error, send a copy scheduled\n   5 minutes later (scheduled_enqueue_time_utc) and complete the original,\n   tracking an attempt count in an application property.\nOptionally add a circuit breaker that pauses processing.\nReplay now: confirm DB healthy, run the DLQ replay script,\nverify DLQ count 0 and orders processed once (inbox table).",
      },
    ],
    faq: [
      {
        q: "Why did my message get processed twice?",
        a: "Most often the handler ran longer than the lock, or crashed after doing the work but before completing. The lock expired and Service Bus delivered it again. Make the handler idempotent and keep work shorter than the lock renewal limit.",
      },
      {
        q: "Does the dead-letter queue delete old messages?",
        a: "No. Messages stay there until something receives and completes them, so you need an alert and a triage routine.",
      },
      {
        q: "Should I use receive-and-delete mode to keep things simple?",
        a: "Only when losing a message is acceptable. Receive-and-delete removes the message as soon as it is handed over, so a crash loses it for good.",
      },
      {
        q: "Can I replay messages from the Azure portal?",
        a: "Service Bus Explorer lets you browse and act on dead-lettered messages, and depending on the current portal version it can resend them. For bulk or audited replays a small SDK script is easier to review and repeat.",
      },
    ],
  },

  "azure-integration/azure-api-management": {
    plain: [
      "An API is how programs talk to your service. As soon as other teams or customers use it, you need answers to new questions. Who is calling? How often may they call? What happens when you change the API? Where do you see errors?",
      "Azure API Management, often called APIM, answers those questions in one place. Callers talk to the APIM gateway instead of your service. The gateway checks who they are, counts their calls, forwards the request to your real service, and records what happened.",
      "The rules the gateway follows are called policies. A policy might say each customer can make 100 calls a minute, or add a header, or reject requests without a valid token. You change policies without touching your backend code.",
      "APIM comes in several tiers. The cheaper ones are great for learning and small apps. Features such as private networking, multiple regions or running the gateway in your own data centre need the bigger tiers. Check the tier before you promise a design.",
    ],
    deepDive: [
      {
        heading: "Parts of an APIM instance",
        body: "An instance has three parts. The gateway is the data plane: it receives every API call at a host name such as apim-contoso.azure-api.net, runs policies and forwards to the backend. The management plane is where you define APIs, operations, products, policies and subscriptions, through the portal, the CLI, Bicep or the REST API. The developer portal is an optional website where API consumers read documentation, try calls and get subscription keys. You usually import an API from an OpenAPI file, which creates its operations automatically, then set the backend URL, the URL suffix (for example orders), and the products it belongs to. A product groups APIs and controls who may subscribe and whether approval is needed.",
        visual: {
          type: "layers",
          title: "Where a policy can be attached",
          layers: [
            { label: "Global (all APIs)", detail: "Company-wide rules such as CORS or logging headers" },
            { label: "Product", detail: "Limits for a group of subscribers, such as a free plan" },
            { label: "API", detail: "Backend authentication for the orders API" },
            { label: "Operation", detail: "Caching for GET /orders/{id} only" },
          ],
        },
      },
      {
        heading: "Securing the caller side and the backend side",
        body: "There are two separate trust problems. On the caller side, a subscription key identifies which subscription is calling, which is useful for limits and billing, but it is a shared secret, not proof of a user. For real authentication add validate-jwt or validate-azure-ad-token in the inbound section to check an OAuth 2.0 access token from Microsoft Entra ID. On the backend side, the gateway must prove itself to your API. Turn on a system-assigned or user-assigned managed identity for APIM and use authentication-managed-identity to get a token for the backend's app ID. Then make sure callers cannot skip the gateway: require that token in the backend, and restrict the backend's network access to the APIM instance where the tier allows it.",
        bullets: ["Subscription key: who is calling, for limits", "validate-jwt: is the caller's token valid", "Managed identity: gateway to backend, no secrets", "Close the backend so APIM is the only way in"],
      },
      {
        heading: "Rate limits and quotas",
        body: "Rate limits protect your backend from short bursts; quotas cap total use over a longer period. rate-limit counts calls per subscription in a renewal period, such as 100 calls in 60 seconds. rate-limit-by-key counts per any key you choose, such as the caller's IP address or a claim from the token. When a caller goes over, APIM returns 429 Too Many Requests with a Retry-After header and the backend never sees the call. quota and quota-by-key work the same way over hours, days or months, and can also limit bandwidth. Counters are kept per gateway, so in multi-unit or multi-region setups the limit is approximate rather than exact. Not every policy is supported in every tier, and the policy reference lists supported gateways for each one.",
      },
      {
        heading: "Versions, revisions and change",
        body: "A version is a separate contract. Use one for breaking changes, such as renaming a field. Versions belong to a version set, and callers pick one by path (/orders/v2), header (Api-Version: v2) or query string (?api-version=v2). Old versions keep working until you retire them, which gives consumers time to move. A revision is a non-breaking change to the same version, such as adding an optional field or a policy. You create a revision, test it through its own URL with ;rev=2 after the API path, and then make it current with a change log note. If it misbehaves, make the previous revision current again. This lets you change and roll back gateway behaviour without touching callers.",
        visual: {
          type: "compare",
          title: "Version or revision",
          columns: [
            { title: "Version", points: ["For breaking changes", "Callers choose it explicitly", "Path, header or query scheme", "Old and new run side by side"] },
            { title: "Revision", points: ["For non-breaking changes", "Tested via ;rev=N before release", "Made current in one step", "Roll back by making the old one current"] },
          ],
        },
      },
      {
        heading: "Logs and tier-dependent features",
        body: "For evidence, connect APIM to Application Insights for request traces and failures, and add a diagnostic setting that sends gateway logs to a Log Analytics workspace, where each call becomes a row you can query with KQL. Be careful with sampling and with logging bodies, which may contain personal data. Tiers differ a lot. Consumption is serverless and billed per call, with a free monthly allowance, but has a smaller feature set. Developer is cheap and full-featured for testing but has no SLA and must not run production. Basic, Standard and Premium, and the newer v2 tiers, add capacity and features; Premium adds multi-region deployment, availability zones and the self-hosted gateway. Networking options also vary by tier, so check the current feature comparison page before choosing.",
        bullets: ["Consumption: pay per call, fast to create", "Developer: testing only, no SLA", "Premium: multi-region, zones, self-hosted gateway", "Check networking support per tier on the comparison page"],
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Policy sections in the order they run",
        steps: [
          { label: "inbound", detail: "Authenticate, rate limit, rewrite the request" },
          { label: "backend", detail: "Forward to the backend service" },
          { label: "outbound", detail: "Transform or filter the response" },
          { label: "on-error", detail: "Runs only if any step fails, shapes the error reply" },
        ],
      },
    ],
    examples: [
      {
        title: "Publish a test API on the Consumption tier",
        explanation: "Prerequisites: an Azure subscription and the Azure CLI. Consumption is billed per call with a free monthly allowance, so a short lab costs little; a design-only alternative is to write the policy files and review them without deploying. Step 1: create the instance; Consumption is ready in minutes, while classic tiers can take much longer. Step 2: import a public sample OpenAPI file with the path orders. Step 3: copy a subscription key from the built-in all-access subscription in the portal. Step 4: call the API with curl. Evidence: a 200 response and, after a few minutes, a row in the gateway logs. Cleanup: delete the resource group.",
        code: {
          lang: "bash",
          code: "az group create -n rg-apim-lab -l westeurope\naz apim create -n apim-contoso-lab -g rg-apim-lab \\\n  --publisher-name Contoso --publisher-email admin@contoso.com \\\n  --sku-name Consumption\naz apim api import -g rg-apim-lab --service-name apim-contoso-lab \\\n  --api-id orders --path orders --specification-format OpenApi \\\n  --specification-url https://example.com/openapi.json\ncurl -i -H \"Ocp-Apim-Subscription-Key: <key>\" \\\n  https://apim-contoso-lab.azure-api.net/orders/42\naz group delete -n rg-apim-lab --yes",
        },
      },
      {
        title: "Adding a rate limit and watching it work",
        explanation: "Step 1: in the orders API, open the inbound policy and add rate-limit-by-key with calls set to 5, renewal-period 60, and the subscription ID as the counter key. Step 2: call the API ten times in a loop. Evidence: the first five calls return 200 and the rest return 429 with a Retry-After header. Step 3: wait a minute and call again; it succeeds. Step 4: in a real system, put the limit on the product, so a free plan and a paid plan get different numbers. Rollback: remove the policy line, or, if you made the change in a new revision, make the old revision current again.",
        code: {
          lang: "bash",
          code: "for i in $(seq 1 10); do\n  curl -s -o /dev/null -w \"%{http_code}\\n\" \\\n    -H \"Ocp-Apim-Subscription-Key: <key>\" \\\n    https://apim-contoso-lab.azure-api.net/orders/42\ndone\n# expected: 200 x5 then 429 x5",
        },
      },
    ],
    cheatSheet: [
      "Policy sections run inbound, backend, outbound; on-error runs only on failure",
      "Keep base in each section unless you mean to drop parent-scope policies",
      "Caller key header: Ocp-Apim-Subscription-Key",
      "Backend without secrets: managed identity plus authentication-managed-identity",
      "Over the limit: 429 Too Many Requests with Retry-After",
      "Breaking change: new version; safe change: new revision tested with ;rev=N",
      "Developer tier has no SLA; never use it for production traffic",
      "Lock the backend down so callers cannot bypass the gateway",
    ],
    quiz: [
      {
        q: "Which part of APIM receives API calls and runs policies?",
        options: ["The developer portal", "The management plane", "The gateway", "The product"],
        answer: 2,
        why: "The gateway is the data plane that handles every call; the other parts configure or document it.",
      },
      {
        q: "You add an optional field to a response. How should you release it in APIM?",
        options: ["Create a revision, test it, then make it current", "Create a new version and force callers to move", "Create a new APIM instance", "Edit the backend only and skip APIM"],
        answer: 0,
        why: "Non-breaking changes belong in a revision, which you can test and roll back without callers changing anything.",
      },
      {
        q: "What does a subscription key prove?",
        options: ["The caller is a signed-in user", "Which subscription is calling, for limits and tracking", "The request was not modified", "The backend is healthy"],
        answer: 1,
        why: "A key is a shared secret tied to a subscription; user identity needs a validated token.",
      },
      {
        q: "Your design needs the gateway to run in your own data centre. What must you check?",
        options: ["That the API uses OpenAPI 3", "That rate limits are off", "That the developer portal is enabled", "That your chosen tier supports the self-hosted gateway"],
        answer: 3,
        why: "The self-hosted gateway is only available on some tiers, so the tier decides whether the design works.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "List the four policy sections in the order they apply, and say which one should hold a rate limit and which one should strip an internal response header.",
        hint: "Requests flow in, out to the backend, and back.",
        solution: "inbound -> backend -> outbound, with on-error on failure\nRate limit: inbound (reject before reaching the backend)\nStrip internal header: outbound (set-header with exists-action=\"delete\")",
      },
      {
        level: "medium",
        task: "Write an inbound policy that allows 50 calls per minute per client IP address and adds a header X-Request-Source with the value apim.",
        hint: "Use rate-limit-by-key with a counter-key expression on context.Request.IpAddress, and set-header.",
        solution: "<inbound>\n  <base />\n  <rate-limit-by-key calls=\"50\" renewal-period=\"60\"\n      counter-key=\"@(context.Request.IpAddress)\" />\n  <set-header name=\"X-Request-Source\" exists-action=\"override\">\n    <value>apim</value>\n  </set-header>\n</inbound>",
      },
      {
        level: "hard",
        task: "Design the change from /orders/v1 to /orders/v2, which renames customerId to accountId. Include versioning scheme, how v1 keeps working, how the backend is protected, and how you will know when v1 can be retired.",
        hint: "Think of a version set, two backends or a mapping, and logs that show who still calls v1.",
        solution: "Version set with path scheme: /orders/v1 and /orders/v2\nv1 keeps the old contract: either its own backend route,\nor a set-body outbound policy mapping accountId to customerId\nBoth versions call the backend with the APIM managed identity;\nbackend accepts only tokens for its app ID, network limited to APIM\nLogs: gateway logs in Log Analytics, count v1 calls per subscription\nAnnounce a retirement date; retire v1 when calls reach zero",
      },
    ],
    faq: [
      {
        q: "Do I need API Management for a single small API?",
        a: "Not always. If you have one internal consumer and your platform already handles authentication and limits, APIM may add cost and delay. It pays off when you have several APIs, external consumers, or need central policies and analytics.",
      },
      {
        q: "Does API Management add latency?",
        a: "Yes, a little, because each call takes an extra hop and runs policies. Placing APIM in the same region as the backend and keeping policies simple keeps the overhead small.",
      },
      {
        q: "Is the Developer tier fine for a small production app?",
        a: "No. It has no SLA and is meant for evaluation and testing. Use Consumption or a Basic or v2 tier for small production workloads.",
      },
    ],
  },
};

export default extra;
