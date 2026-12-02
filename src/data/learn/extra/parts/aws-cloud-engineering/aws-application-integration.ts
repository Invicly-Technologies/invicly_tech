import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "aws-application-integration/aws-sqs-reliable-processing": {
    plain: [
      "A queue is a waiting line for work. In our file service, each upload creates a message saying which file to process. A worker takes messages from the queue one batch at a time. If uploads arrive faster than the worker can handle, they simply wait in the queue instead of being lost.",
      "When a worker receives a message, SQS hides it for a while, called the visibility timeout. If the worker finishes, it deletes the message. If it crashes or takes too long, the message becomes visible again and another try happens. That is how SQS retries without any extra code.",
      "Some messages will never succeed, for example a corrupt file. Without a limit, they would loop forever. A dead-letter queue catches them: after a set number of tries, SQS moves the message aside so the rest of the work keeps flowing, and a person can look at it.",
      "Standard queues may deliver the same message twice, rarely but really. So the worker must be idempotent: doing the same job twice gives the same result as doing it once. Once a bug is fixed, you move the dead-lettered messages back to the main queue, which is called a redrive.",
    ],
    deepDive: [
      {
        heading: "Choosing the visibility timeout",
        body: "The visibility timeout starts when a consumer receives a message. Default is 30 seconds, and you can set 0 seconds to 12 hours on the queue, or change it for one message with ChangeMessageVisibility. If processing takes longer than the timeout, the message reappears and a second worker starts the same job while the first is still running. Set it comfortably above your slowest normal processing time. With a Lambda event source mapping, AWS recommends at least six times the function timeout, because Lambda may retry on throttling and the batching window also counts. Long polling, with WaitTimeSeconds up to 20, cuts empty receives and cost for consumers you write yourself.",
        bullets: ["Default 30 s, maximum 12 hours", "Lambda: at least 6x the function timeout", "Extend per message for long jobs", "Long polling: WaitTimeSeconds up to 20"],
      },
      {
        heading: "Batches and partial failures",
        body: "Lambda polls SQS for you and calls your function with a batch, by default up to 10 messages for a standard queue. If the function throws an error, every message in the batch becomes visible again, including the nine that worked. Partial batch responses fix this. Add ReportBatchItemFailures to the event source mapping's FunctionResponseTypes, then return a batchItemFailures list with the messageId of each failed record. Lambda deletes the rest. An empty list means all succeeded. If you return an invalid response, Lambda treats the whole batch as failed. For FIFO queues, stop at the first failure and return it plus every message after it, to keep order.",
        visual: {
          type: "sequence",
          title: "A batch of three with one failure",
          actors: ["SQS queue", "Lambda service", "Your function"],
          messages: [
            { from: 1, to: 0, label: "Poll and receive messages m1, m2, m3" },
            { from: 1, to: 2, label: "Invoke with batch of 3" },
            { from: 2, to: 1, label: "Return batchItemFailures: [m2]" },
            { from: 1, to: 0, label: "Delete m1 and m3" },
            { from: 0, to: 1, label: "m2 visible again after the timeout" },
          ],
        },
      },
      {
        heading: "Dead-letter queues and redrive",
        body: "A redrive policy on the source queue names the DLQ ARN and maxReceiveCount. Each receive increments the message's ApproximateReceiveCount; once it exceeds the limit, SQS moves the message to the DLQ. The DLQ must be the same type as the source, standard or FIFO, in the same account and Region. Give the DLQ a longer retention than the source, up to the 14-day maximum, because the enqueue timestamp is kept when a message moves. A maxReceiveCount of 5 or more leaves room for throttles and brief outages. Alarm on ApproximateNumberOfMessagesVisible for the DLQ being above zero. After fixing the cause, start a redrive from the console or with StartMessageMoveTask, optionally with a rate limit so you do not flood the worker.",
        bullets: ["Same queue type, account and Region", "Longer retention on the DLQ", "maxReceiveCount of at least 5", "Alarm when the DLQ is not empty", "Redrive with a velocity limit"],
      },
      {
        heading: "Making the handler idempotent",
        body: "Duplicates come from at-least-once delivery, from visibility timeouts that end too early and from redrives of messages that partly succeeded. The cure is to make repeats harmless. Use a stable idempotency key: the S3 object key plus version ID or ETag is better than the SQS message ID, because a re-sent event gets a new message ID. Before doing work, record the key in DynamoDB with a conditional put, attribute_not_exists(pk). If the put fails, the job was already claimed or done, so skip it. Write outputs to deterministic places, such as a results path built from the same key, so a second run overwrites with identical data. Powertools for AWS Lambda has an idempotency utility that wraps this pattern. FIFO queues also deduplicate, but only within a 5-minute window.",
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Where reliability comes from",
        layers: [
          { label: "Handler logic", detail: "Idempotent, deterministic outputs" },
          { label: "Partial batch response", detail: "Only failed messages retried" },
          { label: "Visibility timeout", detail: "Long enough for the slowest normal job" },
          { label: "Redrive policy and DLQ", detail: "Poison messages parked after N tries" },
          { label: "Alarms and redrive", detail: "Humans notified, messages replayed after a fix" },
        ],
      },
    ],
    examples: [
      {
        title: "Set up a queue with a DLQ and trigger Lambda",
        explanation: "Prerequisites: a sandbox account with a budget alert and a Lambda function named process-file whose role can read SQS. Step 1: create the DLQ with 14-day retention. Step 2: create the main queue with a 180-second visibility timeout (function timeout 30 s times six) and a redrive policy with maxReceiveCount 5. Step 3: connect Lambda with batch size 10 and partial batch responses. Evidence: send a message with a body your code rejects and watch it appear in the DLQ after five receives. SQS and Lambda costs for this lab are tiny. Cleanup: delete the event source mapping and both queues.",
        code: {
          lang: "bash",
          code: "DLQ=$(aws sqs create-queue --queue-name files-dlq \\\n  --attributes MessageRetentionPeriod=1209600 --query QueueUrl --output text)\nDLQ_ARN=$(aws sqs get-queue-attributes --queue-url $DLQ \\\n  --attribute-names QueueArn --query Attributes.QueueArn --output text)\naws sqs create-queue --queue-name files-work --attributes '{\"VisibilityTimeout\":\"180\",\n  \"RedrivePolicy\":\"{\\\"deadLetterTargetArn\\\":\\\"'$DLQ_ARN'\\\",\\\"maxReceiveCount\\\":\\\"5\\\"}\"}'\naws lambda create-event-source-mapping --function-name process-file \\\n  --event-source-arn arn:aws:sqs:eu-west-1:<account-id>:files-work \\\n  --batch-size 10 --function-response-types ReportBatchItemFailures",
        },
      },
      {
        title: "Fix a bug and replay the DLQ",
        explanation: "Situation: a release could not parse PDFs with spaces in their names, and 40 messages are in files-dlq. Step 1: read a few messages without deleting them to confirm the cause. Step 2: deploy the fix and test it with one new upload. Step 3: start a redrive back to the source queue at 10 messages per second. Step 4: watch list-message-move-tasks until it reports COMPLETED and check that the DLQ is empty and 40 results exist. Because the handler is idempotent, any file that had partly succeeded is safe to run again.",
        code: {
          lang: "bash",
          code: "aws sqs receive-message --queue-url $DLQ --max-number-of-messages 3 \\\n  --visibility-timeout 0\naws sqs start-message-move-task \\\n  --source-arn arn:aws:sqs:eu-west-1:<account-id>:files-dlq \\\n  --max-number-of-messages-per-second 10\naws sqs list-message-move-tasks \\\n  --source-arn arn:aws:sqs:eu-west-1:<account-id>:files-dlq",
        },
      },
    ],
    cheatSheet: [
      "Visibility timeout: default 30 s, max 12 h; with Lambda use at least 6x the function timeout",
      "Retention: default 4 days, 1 minute to 14 days; give the DLQ the longest",
      "Enable ReportBatchItemFailures and return batchItemFailures with failed messageIds",
      "RedrivePolicy = deadLetterTargetArn + maxReceiveCount (start at 5 or more)",
      "Redrive: console DLQ redrive or aws sqs start-message-move-task",
      "Idempotency key: S3 key plus version or ETag, claimed with attribute_not_exists",
      "Maximum message size is 1 MiB; put large payloads in S3 and send a pointer",
    ],
    quiz: [
      {
        q: "A job takes about 90 seconds, but the queue's visibility timeout is 30 seconds. What happens?",
        options: ["SQS cancels the worker", "The message goes straight to the DLQ", "The message reappears and another worker may start the same job", "Nothing, the timeout only applies to FIFO queues"],
        answer: 2,
        why: "When the timeout ends before deletion, the message becomes visible and is delivered again.",
      },
      {
        q: "One record in a Lambda batch of 10 fails and the function raises an exception. Without partial batch responses, what is retried?",
        options: ["All 10 messages", "Only the failed message", "Nothing, Lambda drops the batch", "Only messages after the failed one"],
        answer: 0,
        why: "An error fails the whole invocation, so every message in the batch returns to the queue.",
      },
      {
        q: "Which is the best idempotency key for processing an uploaded S3 object?",
        options: ["The SQS message ID", "The current timestamp", "A random UUID made by the worker", "The bucket, object key and version ID"],
        answer: 3,
        why: "It identifies the actual work, so re-sent or redriven messages for the same object share it.",
      },
      {
        q: "What moves messages from a DLQ back to the source queue?",
        options: ["Increasing maxReceiveCount", "A message move task (DLQ redrive)", "Purging the DLQ", "Changing the visibility timeout"],
        answer: 1,
        why: "StartMessageMoveTask, or the console's DLQ redrive, moves the messages back.",
      },
      {
        q: "Why is maxReceiveCount set to 5 rather than 1 for a Lambda consumer?",
        options: ["The DLQ refuses counts below 5", "It makes messages process faster", "So brief throttles or timeouts do not send healthy messages to the DLQ", "FIFO queues require it"],
        answer: 2,
        why: "A little headroom lets transient problems recover through normal retries.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "A Lambda consumer has a 45-second timeout. What visibility timeout should the source queue have, and why?",
        hint: "Use the AWS guidance for Lambda event source mappings.",
        solution: "At least 6 x 45 s = 270 seconds.\nThis leaves room for Lambda retries on throttling and the batching\nwindow, so a message is not redelivered while still being processed.",
      },
      {
        level: "medium",
        task: "Write a Python handler that processes SQS records, skips records whose idempotency key is already claimed in DynamoDB, and reports only failures.",
        hint: "Use a conditional put with attribute_not_exists and catch ConditionalCheckFailedException.",
        solution: "import json, boto3\nt = boto3.resource(\"dynamodb\").Table(\"Processed\")\ndef handler(event, context):\n    fails = []\n    for r in event[\"Records\"]:\n        o = json.loads(r[\"body\"])[\"detail\"][\"object\"]\n        try:\n            t.put_item(Item={\"pk\": o[\"key\"] + \"#\" + o[\"etag\"]}, ConditionExpression=\"attribute_not_exists(pk)\")\n            process(o)\n        except Exception as e:\n            if getattr(e, \"response\", {}).get(\"Error\", {}).get(\"Code\") != \"ConditionalCheckFailedException\": fails.append({\"itemIdentifier\": r[\"messageId\"]})\n    return {\"batchItemFailures\": fails}",
      },
      {
        level: "hard",
        task: "The claim-then-process pattern above has a gap: if process fails after the claim, a retry will skip the job forever. Describe a fix.",
        hint: "Store a status and an expiry with the claim, and only skip completed jobs.",
        solution: "Write the claim with status IN_PROGRESS and a lease time (now + timeout).\nCondition: attribute_not_exists(pk) OR (status = IN_PROGRESS AND lease < :now).\nOn success, update status to COMPLETED.\nOn failure, delete the claim (or let the lease expire) and report the\nmessage as failed so SQS retries it.\nA retry then skips only COMPLETED jobs or live leases.\nPowertools for AWS Lambda idempotency implements this pattern.",
      },
    ],
    faq: [
      { q: "Does SQS guarantee exactly-once delivery?", a: "Standard queues give at-least-once delivery. FIFO queues deduplicate messages within a 5-minute window, but your handler should still be idempotent." },
      { q: "What is the difference between a DLQ and retries?", a: "Retries happen automatically when a message becomes visible again. The DLQ is where a message goes once it has failed more times than maxReceiveCount allows." },
      { q: "Can I test SQS consumers locally?", a: "Yes. You can unit test the handler with a sample event JSON, and an AWS emulator can stand in for SQS; check its licence terms. A real sandbox queue also costs very little at lab volumes." },
    ],
  },

  "aws-application-integration/aws-sns-eventbridge-routing": {
    plain: [
      "Often one thing that happens matters to several parts of a system. When a user uploads a file, the processor must handle it, a thumbnail service may want a preview, and an audit log should record it. The upload is one event, and you want to deliver it to many consumers without each one asking S3 all the time.",
      "AWS gives you two main tools. Amazon SNS is a broadcaster: you publish one message to a topic, and every subscriber gets its own copy. Amazon EventBridge is a router: events arrive on a bus, and rules decide, by looking at the event's content, where each one goes.",
      "S3 can send its events to either. For EventBridge you switch on one bucket setting; S3 then sends events such as Object Created to the default event bus. You write rules that match, for example, files under uploads/ ending in .jpg.",
      "Consumers are not all equally fast or reliable. Putting an SQS queue in front of each one means a slow or broken consumer only fills its own queue. The others carry on, and the waiting messages are processed once it recovers.",
    ],
    deepDive: [
      {
        heading: "Three ways S3 can announce a new object",
        body: "S3 event notifications can go directly to an SQS queue, an SNS topic or a Lambda function, configured per event type with optional prefix and suffix filters. This is simple, but rules for the same event type cannot overlap in prefix and suffix across destinations, which makes several consumers of the same files awkward. The second way is SNS: S3 publishes to one topic, and the topic fans out to many queues. The third way is EventBridge: you enable it on the bucket and S3 sends every event to the default bus, where any number of rules can match, each with up to five targets. EventBridge events also include more detail and support archive and replay.",
        bullets: ["Direct: simplest, but overlapping filters are not allowed", "SNS: one topic, many subscribers", "EventBridge: rules match on content, many rules per event", "All three deliver at least once"],
      },
      {
        heading: "Event patterns in EventBridge",
        body: "An event pattern is JSON with the same shape as the event, listing values that must match. Matching is exact unless you use content filters such as prefix, suffix, anything-but, numeric ranges or exists. Fields not mentioned are ignored. An S3 Object Created event has source aws.s3, detail-type Object Created, and a detail object with bucket.name, object.key, object.size and more. A target can receive the whole event or a transformed version built by an input transformer. EventBridge retries failed deliveries with backoff, by default for up to 24 hours and 185 attempts, and a per-target DLQ, which is an SQS queue, can catch events that still fail. Test a pattern before deploying it with aws events test-event-pattern.",
        visual: {
          type: "flow",
          title: "How EventBridge handles one event",
          steps: [
            { label: "Event arrives", detail: "S3 puts Object Created on the default bus" },
            { label: "Rules evaluated", detail: "Every rule's pattern is checked" },
            { label: "Input shaped", detail: "Whole event or an input transformer" },
            { label: "Delivered", detail: "To each target of each matching rule" },
            { label: "Retried or dead-lettered", detail: "Up to 24 hours, then the target's DLQ" },
          ],
        },
      },
      {
        heading: "SNS fan-out and filter policies",
        body: "An SNS standard topic pushes each message to all subscriptions: SQS queues, Lambda functions, HTTPS endpoints, email and others. A subscription filter policy narrows what it receives. By default the policy matches message attributes; setting FilterPolicyScope to MessageBody makes it match fields in the JSON body, which suits S3 events. For SQS subscribers, turn on raw message delivery if you want the original body without the SNS envelope. SNS is a good fit when many subscribers need the same messages and filtering is simple. EventBridge suits routing by rich content, many event sources, schema discovery, archive and replay.",
      },
      {
        heading: "Permissions and buffering",
        body: "Every hop needs permission. S3 needs a topic or queue policy allowing s3.amazonaws.com to publish, limited with aws:SourceArn to your bucket. EventBridge needs an SQS queue policy allowing events.amazonaws.com with aws:SourceArn set to the rule's ARN. SNS needs a queue policy for sns.amazonaws.com with the topic's ARN. If a queue uses SSE-KMS with a customer managed key, the sending service also needs permission on that key; the AWS managed SQS key will not work for these senders. Missing permissions are the most common reason events vanish, so check the rule's FailedInvocations metric. Each consumer queue then gets its own visibility timeout, redrive policy and DLQ, so their failures stay separate.",
        bullets: ["Restrict with aws:SourceArn on every policy", "Watch FailedInvocations on EventBridge rules", "KMS-encrypted queues need key permissions too", "One queue and DLQ per consumer"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "SNS vs EventBridge vs SQS",
        columns: [
          { title: "SNS", points: ["Push to all subscribers", "Filter policies on attributes or body", "Very high throughput, low latency", "No storage of messages"] },
          { title: "EventBridge", points: ["Route by event content", "Many AWS and SaaS sources", "Archive and replay", "Up to five targets per rule"] },
          { title: "SQS", points: ["Stores messages up to 14 days", "Consumers pull at their own pace", "Retries and DLQ", "One consumer group per queue"] },
        ],
      },
    ],
    examples: [
      {
        title: "Route new uploads to a processing queue with EventBridge",
        explanation: "Prerequisites: the uploads bucket and an SQS queue files-work. Step 1: turn on EventBridge notifications for the bucket. Step 2: create a rule on the default bus with a pattern for Object Created under uploads/. Step 3: add the queue as a target and give it a queue policy that allows events.amazonaws.com from this rule's ARN. Step 4: upload a test file. Evidence: aws sqs receive-message shows an event whose detail.object.key is the file you uploaded. Cleanup: remove targets, delete the rule and turn the bucket setting off.",
        code: {
          lang: "bash",
          code: "aws s3api put-bucket-notification-configuration --bucket invicly-lab-uploads \\\n  --notification-configuration '{\"EventBridgeConfiguration\": {}}'\naws events put-rule --name uploads-to-work --event-pattern file://pattern.json\naws events put-targets --rule uploads-to-work \\\n  --targets Id=work,Arn=arn:aws:sqs:eu-west-1:<account-id>:files-work\n# queue policy: allow sqs:SendMessage for events.amazonaws.com\n#   with aws:SourceArn = arn:aws:events:eu-west-1:<account-id>:rule/uploads-to-work\naws s3 cp test.pdf s3://invicly-lab-uploads/uploads/test.pdf\naws sqs receive-message --queue-url <files-work-url> --wait-time-seconds 10",
        },
      },
      {
        title: "Trace one event to three consumers",
        explanation: "A user uploads photo.jpg to uploads/. Step 1: S3 sends one Object Created event to the default bus. Step 2: rule A matches the uploads/ prefix and sends it to the processing queue. Step 3: rule B matches the .jpg suffix and sends it to the thumbnail queue. Step 4: rule C matches every object in the bucket and sends it to a CloudWatch Logs log group for audit. Step 5: the thumbnail worker is down; its queue grows, but processing and audit continue. When it is back, it drains its queue. Test the suffix rule offline first with test-event-pattern.",
        code: {
          lang: "bash",
          code: "aws events test-event-pattern \\\n  --event-pattern '{\"source\":[\"aws.s3\"],\"detail\":{\"object\":{\"key\":[{\"suffix\":\".jpg\"}]}}}' \\\n  --event file://sample-object-created.json\n# expect: {\"Result\": true}",
        },
      },
    ],
    cheatSheet: [
      "Enable S3 to EventBridge with EventBridgeConfiguration {} on the bucket notification config",
      "S3 events land on the default bus: source aws.s3, detail-type Object Created",
      "Content filters: prefix, suffix, anything-but, numeric, exists",
      "EventBridge rule: up to 5 targets; retries up to 24 hours; per-target DLQ",
      "SNS filter policies match attributes by default; set FilterPolicyScope to MessageBody for JSON bodies",
      "Every target queue needs a policy for the sending service, limited by aws:SourceArn",
      "Test patterns with aws events test-event-pattern before deploying",
    ],
    quiz: [
      {
        q: "You created an EventBridge rule for S3 Object Created events, but nothing ever matches. What is the most likely cause?",
        options: ["EventBridge cannot read S3 events", "The bucket's EventBridge notification setting is off", "Rules only work on custom buses", "The bucket is versioned"],
        answer: 1,
        why: "S3 sends events to EventBridge only after you enable it on the bucket.",
      },
      {
        q: "Which service pushes one copy of each message to every subscriber?",
        options: ["Amazon SNS", "Amazon SQS", "AWS Step Functions", "Amazon S3"],
        answer: 0,
        why: "SNS topics fan out each published message to all subscriptions.",
      },
      {
        q: "Why put an SQS queue between EventBridge and a slow consumer?",
        options: ["To change the event format", "To make delivery exactly-once", "To store events so the consumer can work at its own pace and retry", "Because EventBridge cannot call Lambda"],
        answer: 2,
        why: "The queue buffers bursts and failures for that consumer alone.",
      },
      {
        q: "Events reach the rule but not the SQS target, and FailedInvocations is rising. What should you check first?",
        options: ["The bucket's lifecycle rules", "The rule's description", "The S3 storage class", "The queue's access policy for events.amazonaws.com"],
        answer: 3,
        why: "Missing permission for EventBridge to send to the queue is the usual cause.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write an EventBridge pattern that matches Object Created events in bucket invicly-lab-uploads for keys ending in .pdf.",
        hint: "Use source, detail-type and a suffix filter on detail.object.key.",
        solution: "{\n  \"source\": [\"aws.s3\"],\n  \"detail-type\": [\"Object Created\"],\n  \"detail\": {\n    \"bucket\": {\"name\": [\"invicly-lab-uploads\"]},\n    \"object\": {\"key\": [{\"suffix\": \".pdf\"}]}\n  }\n}",
      },
      {
        level: "medium",
        task: "Write the SQS queue policy statement that lets one EventBridge rule send messages to files-work.",
        hint: "Principal is the events service; restrict with aws:SourceArn.",
        solution: "{\"Sid\": \"AllowUploadsRule\",\n \"Effect\": \"Allow\",\n \"Principal\": {\"Service\": \"events.amazonaws.com\"},\n \"Action\": \"sqs:SendMessage\",\n \"Resource\": \"arn:aws:sqs:eu-west-1:<account-id>:files-work\",\n \"Condition\": {\"ArnEquals\": {\"aws:SourceArn\":\n   \"arn:aws:events:eu-west-1:<account-id>:rule/uploads-to-work\"}}}",
      },
      {
        level: "hard",
        task: "Choose SNS, EventBridge or direct S3 notifications for: (a) one Lambda processes every upload, (b) six teams subscribe to uploads with different key filters and want replay, (c) the same message must reach 50 SQS queues with minimal latency. Justify each.",
        hint: "Weigh simplicity, content routing, replay and fan-out scale.",
        solution: "(a) Direct S3 notification to SQS, then Lambda: one consumer, simplest.\n(b) EventBridge: rules per team with prefix or suffix filters,\n    archive and replay, no overlapping-filter limit.\n(c) SNS: a topic with 50 SQS subscriptions fans out with low latency;\n    use filter policies on the body if some queues need a subset.",
      },
    ],
    faq: [
      { q: "Should I use SNS or EventBridge?", a: "Use SNS for simple, fast fan-out of the same message to many subscribers. Use EventBridge when you route on event content, need many sources, or want archive and replay." },
      { q: "Does EventBridge cost money for S3 events?", a: "AWS service events delivered to the default bus are free to publish, while custom events and some features are billed. Check the current EventBridge pricing page for your use." },
      { q: "Can SNS and EventBridge deliver an event twice?", a: "Yes. Both deliver at least once, so consumers should be idempotent." },
    ],
  },

  "aws-application-integration/aws-step-functions-workflows": {
    plain: [
      "Some jobs are not one step but several. To process an upload, you might check the file, reserve some of the user's quota, process it, save the result and notify the user. If step four fails, you may need to undo step two. Keeping track of that in your own code gets messy fast.",
      "AWS Step Functions keeps track for you. You draw the steps as a state machine, written in a JSON format called Amazon States Language. Step Functions runs each state, passes data along, waits when told and records every step in an execution history you can inspect.",
      "Errors are handled in the definition. A Retry block says which errors to try again, how many times and how long to wait. A Catch block says where to go when an error cannot be fixed, such as a step that releases the reserved quota. Undoing earlier work like this is called compensation.",
      "Step Functions is not always the answer. If the job is one step that can simply be run again, a queue and a worker are cheaper and easier. Choose a workflow when you have several steps, branches, long waits, human approvals or undo steps to manage.",
    ],
    deepDive: [
      {
        heading: "States and how data flows",
        body: "A state machine has a StartAt state and a set of named states. Task states do work. Choice states branch on data. Wait states pause for a time or until a timestamp. Parallel runs branches at once, and Map runs the same steps for each item in a list. Pass, Succeed and Fail shape data or end the run. Each state gets JSON input and produces JSON output. With the classic JSONPath style, InputPath, Parameters, ResultSelector, ResultPath and OutputPath choose which parts go in and out; newer definitions can use JSONata expressions instead. Optimized integrations let a Task call services such as DynamoDB, SQS, SNS, ECS or Lambda directly, so you often need no glue Lambda function at all.",
        bullets: ["Task: call a service", "Choice: branch", "Wait: pause", "Parallel and Map: run several at once", "Succeed and Fail: end"],
      },
      {
        heading: "Retry and Catch in detail",
        body: "A Retry entry lists ErrorEquals and how to retry: IntervalSeconds (default 1), MaxAttempts (default 3) and BackoffRate (default 2.0), plus optional MaxDelaySeconds and JitterStrategy FULL to spread retries out. Retriers are checked in order and the first match is used. When retries run out, or for errors with no retrier, Catch entries are checked; the first match moves the run to its Next state. Use ResultPath such as $.error to keep the original input and add the error to it. Built-in error names include States.ALL, States.Timeout, States.TaskFailed and States.Permissions. Only retry errors that might go away, such as throttling or timeouts. Validation errors should go straight to Catch.",
        visual: {
          type: "flow",
          title: "What happens when a task fails",
          steps: [
            { label: "Task error", detail: "For example Lambda.TooManyRequestsException" },
            { label: "Match a retrier", detail: "First Retry entry whose ErrorEquals fits" },
            { label: "Wait and retry", detail: "1 s, 2 s, 4 s with BackoffRate 2.0" },
            { label: "Retries exhausted", detail: "Check Catch entries in order" },
            { label: "Go to fallback", detail: "Compensate, then Fail or continue" },
          ],
        },
      },
      {
        heading: "Compensation: the saga pattern",
        body: "Distributed steps cannot share one database transaction. The saga pattern gives each step that changes something an opposite step that undoes it. Reserve quota is paired with release quota, charge card with refund, create record with mark cancelled. If a later step fails, the Catch path runs the compensating steps for everything that already succeeded, in reverse order, and then ends in Fail so the failure stays visible. Compensations must be idempotent and should have their own Retry, because they can fail too. Durable state matters here: Step Functions remembers exactly which steps finished, even if a run lasts days, so the right undo steps run.",
      },
      {
        heading: "Standard vs Express, and when a queue is simpler",
        body: "Standard workflows can run for up to one year, execute each workflow exactly once, keep a full visual history and support waiting for callbacks such as human approval. They are billed per state transition. Express workflows run for up to five minutes, are billed by number of requests and duration, suit high-volume event processing, and send their history to CloudWatch Logs if you enable it. Asynchronous Express runs are at-least-once, and synchronous ones at-most-once. A queue-driven worker beats both when the job is a single idempotent step: SQS gives retries and a DLQ, and there is no extra service to learn or pay for.",
        bullets: ["Standard: up to 1 year, exactly-once, per transition pricing", "Express: up to 5 minutes, per request and duration", "Callbacks with .waitForTaskToken for approvals", "Single idempotent step: use SQS and a worker"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Queue worker vs Step Functions",
        columns: [
          { title: "SQS and a worker", points: ["One step, retried as a whole", "Retries and DLQ from the queue", "State lives in your database", "Cheapest and simplest"] },
          { title: "Step Functions", points: ["Many steps, branches and waits", "Retry and Catch per step", "Workflow state kept for you", "Visual history for debugging"] },
        ],
      },
    ],
    examples: [
      {
        title: "A file workflow with retry and compensation",
        explanation: "The machine reserves quota in DynamoDB, and processes the file with Lambda. ProcessFile retries throttling and timeouts with backoff. Any error after the reservation goes to ReleaseQuota, which adds the quota back, then to a Fail state. Evidence: start an execution with a broken file key and see, in the console graph, ProcessFile retried three times, then ReleaseQuota and Failed. Step Functions Standard has a small monthly free allowance of state transitions; check current pricing. For a design-only run, validate the definition and use the TestState API on single states.",
        code: {
          lang: "json",
          code: "{\"StartAt\": \"ReserveQuota\", \"States\": {\n \"ReserveQuota\": {\"Type\": \"Task\", \"Resource\": \"arn:aws:states:::dynamodb:updateItem\",\n   \"Parameters\": {\"TableName\": \"Quota\", \"Key\": {\"pk\": {\"S.$\": \"$.user\"}},\n     \"UpdateExpression\": \"SET used = used + :one\", \"ConditionExpression\": \"used < #lim\",\n     \"ExpressionAttributeNames\": {\"#lim\": \"limit\"},\n     \"ExpressionAttributeValues\": {\":one\": {\"N\": \"1\"}}},\n   \"ResultPath\": null, \"Next\": \"ProcessFile\"},\n \"ProcessFile\": {\"Type\": \"Task\", \"Resource\": \"arn:aws:states:::lambda:invoke\",\n   \"Parameters\": {\"FunctionName\": \"process-file\", \"Payload.$\": \"$\"},\n   \"Retry\": [{\"ErrorEquals\": [\"Lambda.TooManyRequestsException\", \"States.Timeout\"], \"MaxAttempts\": 3, \"BackoffRate\": 2.0}],\n   \"Catch\": [{\"ErrorEquals\": [\"States.ALL\"], \"ResultPath\": \"$.error\", \"Next\": \"ReleaseQuota\"}],\n   \"End\": true},\n \"ReleaseQuota\": {\"Type\": \"Task\", \"Resource\": \"arn:aws:states:::dynamodb:updateItem\", \"Parameters\": {\"TableName\": \"Quota\", \"Key\": {\"pk\": {\"S.$\": \"$.user\"}}, \"UpdateExpression\": \"SET used = used - :one\", \"ExpressionAttributeValues\": {\":one\": {\"N\": \"1\"}}}, \"ResultPath\": null, \"Next\": \"Failed\"},\n \"Failed\": {\"Type\": \"Fail\", \"Error\": \"ProcessingFailed\"}}}",
        },
      },
      {
        title: "Deciding: workflow or queue for thumbnails",
        explanation: "Requirement: make a thumbnail for every uploaded image. Step 1: count the steps. There is one: read image, resize, write thumbnail. Step 2: can it be retried as a whole? Yes, writing the same thumbnail twice is harmless. Step 3: are there waits, approvals or undo steps? No. Decision: an SQS queue with a Lambda consumer and a DLQ. Contrast: publishing a video needs transcode, human review that may take days, and removal of the draft if rejected. That has waits and compensation, so it becomes a Standard workflow with a callback task for the review.",
      },
    ],
    cheatSheet: [
      "Retry defaults: IntervalSeconds 1, MaxAttempts 3, BackoffRate 2.0",
      "Catch with ResultPath $.error keeps the input and adds the error",
      "States.ALL matches every error; put it last",
      "Standard: up to 1 year, exactly-once; Express: up to 5 minutes, high volume",
      "Optimized integrations call DynamoDB, SQS, SNS, ECS and Lambda without glue code",
      "Saga: each changing step gets an idempotent undo step run from Catch",
      "One idempotent step? Use SQS and a worker instead",
    ],
    quiz: [
      {
        q: "A Retry has IntervalSeconds 2, MaxAttempts 3 and BackoffRate 2.0. How long are the waits before each retry?",
        options: ["2, 2 and 2 seconds", "2, 4 and 8 seconds", "1, 2 and 4 seconds", "2, 4 and 6 seconds"],
        answer: 1,
        why: "Each wait is the previous one multiplied by BackoffRate, starting from IntervalSeconds.",
      },
      {
        q: "What happens to the state's input when a Catch has no ResultPath?",
        options: ["It is kept and the error is added", "The workflow restarts", "The error output replaces it", "It is written to S3"],
        answer: 2,
        why: "The default ResultPath is $, so the error object becomes the whole output; use $.error to keep the input.",
      },
      {
        q: "A workflow waits up to three days for a human approval. Which type fits?",
        options: ["Standard workflow", "Express workflow", "Synchronous Express workflow", "An SQS FIFO queue"],
        answer: 0,
        why: "Only Standard workflows can run longer than five minutes, up to one year.",
      },
      {
        q: "Which error should normally go straight to Catch rather than be retried?",
        options: ["Lambda.TooManyRequestsException", "States.Timeout on a flaky API", "A temporary network error", "A validation error for a malformed file"],
        answer: 3,
        why: "Bad input will fail the same way every time, so retrying only wastes time.",
      },
      {
        q: "In the saga pattern, what should a compensating step be?",
        options: ["Idempotent and retried if it fails", "Skipped when the run fails", "Run before the original step", "Always a manual task"],
        answer: 0,
        why: "Undo steps can also fail or run twice, so they must be safe to repeat.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a Retry block that retries only States.Timeout and Lambda.ServiceException up to 4 times, starting at 3 seconds, doubling, with full jitter.",
        hint: "ErrorEquals, IntervalSeconds, MaxAttempts, BackoffRate, JitterStrategy.",
        solution: "\"Retry\": [{\n  \"ErrorEquals\": [\"States.Timeout\", \"Lambda.ServiceException\"],\n  \"IntervalSeconds\": 3,\n  \"MaxAttempts\": 4,\n  \"BackoffRate\": 2.0,\n  \"JitterStrategy\": \"FULL\"\n}]",
      },
      {
        level: "medium",
        task: "A workflow does: create order record, charge card, reserve stock, send email. List the compensating step for each changing step and the order they run if reserving stock fails.",
        hint: "Undo only what succeeded, newest first. Sending email has not happened yet.",
        solution: "Create order -> mark order cancelled\nCharge card -> refund payment\nReserve stock -> release stock (not needed: it failed)\nSend email -> none (not reached)\nOn failure at reserve stock: refund payment, then mark order\ncancelled, then end in a Fail state so the error is visible.",
      },
      {
        level: "hard",
        task: "Your Express workflow processes 2 million short events a day but some must wait 10 minutes for an external system. Propose a design.",
        hint: "Express cannot exceed 5 minutes. Consider splitting, nesting or a queue delay.",
        solution: "Keep the fast path in Express, which stays under 5 minutes.\nFor events that must wait, either:\n- send them to an SQS queue with DelaySeconds up to 900 (15 min),\n  then start a new Express run when they become visible; or\n- start a Standard workflow only for those events, with a Wait\n  state or a .waitForTaskToken callback from the external system.\nBoth keep the high-volume path cheap and the long waits durable.",
      },
    ],
    faq: [
      { q: "Do I need Lambda to use Step Functions?", a: "No. Optimized and SDK integrations let tasks call many AWS services directly, such as DynamoDB, SQS, SNS, ECS and Glue." },
      { q: "How much does Step Functions cost?", a: "Standard workflows are priced per state transition and Express workflows per request and duration. There is a small monthly free allowance; check the current pricing page." },
      { q: "Can I test a state machine without running the whole thing?", a: "Yes. The TestState API runs a single state with input you supply, which is useful for checking data paths, retries and error handling." },
      { q: "Is Step Functions the same as a message queue?", a: "No. A queue stores messages for workers to pull. Step Functions coordinates several steps and keeps the state of each run." },
    ],
  },
};

export default extra;
