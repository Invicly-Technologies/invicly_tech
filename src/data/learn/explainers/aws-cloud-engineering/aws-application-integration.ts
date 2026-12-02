import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "aws-application-integration/aws-sqs-reliable-processing": {
    summary:
      "Amazon SQS holds messages until a worker is ready, so a burst of uploads does not overwhelm the processing code. Standard queues deliver every message at least once, which means sometimes twice, and a failing message comes back again and again. A reliable consumer sets the right visibility timeout, reports only the failed messages in a batch, ignores duplicates and parks poison messages in a dead-letter queue that you can replay later.",
    analogy: "SQS is a ticket rail in a restaurant kitchen: a cook takes a ticket, it is hidden while they cook, and if they never mark it done it goes back on the rail.",
    visuals: [
      {
        type: "flow",
        title: "Life of one message",
        steps: [
          { label: "Sent", detail: "Producer calls SendMessage" },
          { label: "Received", detail: "Hidden for the visibility timeout" },
          { label: "Processed", detail: "Worker deletes it on success" },
          { label: "Retried", detail: "Reappears if not deleted in time" },
          { label: "Dead-lettered", detail: "Moved after maxReceiveCount receives" },
          { label: "Redriven", detail: "Sent back to the source after a fix" },
        ],
      },
    ],
    keyPoints: [
      "The visibility timeout must be longer than processing takes; with Lambda, AWS recommends at least six times the function timeout.",
      "With Lambda, return batchItemFailures so only failed messages are retried, not the whole batch.",
      "A redrive policy moves a message to the DLQ after maxReceiveCount failed receives.",
      "Standard queues can deliver a message more than once, so the handler must be idempotent.",
      "After fixing the bug, redrive messages from the DLQ back to the source queue.",
    ],
    terms: [
      { term: "Visibility timeout", meaning: "How long a received message stays hidden from other consumers; default 30 seconds, maximum 12 hours." },
      { term: "Dead-letter queue (DLQ)", meaning: "A separate queue that collects messages that failed too many times." },
      { term: "maxReceiveCount", meaning: "Number of receives allowed before SQS moves a message to the DLQ." },
      { term: "Idempotent", meaning: "Safe to run more than once with the same result as running it once." },
      { term: "Partial batch response", meaning: "A Lambda reply listing only the message IDs that failed." },
      { term: "Redrive", meaning: "Moving messages from a DLQ back to a source queue for another try." },
    ],
    example: {
      lang: "python",
      code: "def handler(event, context):\n    failures = []\n    for record in event[\"Records\"]:\n        try:\n            process(record[\"body\"])  # must be idempotent\n        except Exception:\n            failures.append({\"itemIdentifier\": record[\"messageId\"]})\n    return {\"batchItemFailures\": failures}\n# needs FunctionResponseTypes = ReportBatchItemFailures on the event source mapping",
      caption: "Without ReportBatchItemFailures enabled, Lambda ignores this response and retries the whole batch.",
    },
    pitfalls: [
      "A visibility timeout shorter than the work, so a second worker picks up a message that is still being processed.",
      "Raising an exception for one bad record, which sends all ten messages in the batch back to the queue.",
      "Setting maxReceiveCount to 1, so a single throttle or timeout dead-letters a healthy message.",
    ],
    check: [
      { q: "Why might the same message be processed twice even when nothing failed?", a: "Standard queues guarantee at-least-once delivery, and a message can also reappear if the visibility timeout ends before it is deleted." },
      { q: "What does a message need to reach the DLQ?", a: "A redrive policy on the source queue, and more failed receives than its maxReceiveCount." },
      { q: "How do you replay dead-lettered messages after a fix?", a: "Start a DLQ redrive in the console or with StartMessageMoveTask, which moves them back to the source queue." },
    ],
  },

  "aws-application-integration/aws-sns-eventbridge-routing": {
    summary:
      "When a file lands in S3, several parts of the system may care: the processor, a thumbnail maker and an audit log. S3 can send that object-created event to EventBridge, which matches it against rules, or to SNS, which copies it to every subscriber. Putting an SQS queue in front of each consumer lets each one work at its own pace and retry on its own.",
    visuals: [
      {
        type: "tree",
        title: "One S3 event, many consumers",
        root: "S3: Object Created in uploads/",
        children: [
          { label: "EventBridge default bus", children: ["Rule: prefix uploads/ to processing queue", "Rule: suffix .jpg to thumbnail queue", "Rule: all objects to audit log group"] },
          { label: "Or SNS topic", children: ["SQS queue: processor", "SQS queue: thumbnails", "Email: operations, for alerts only"] },
        ],
      },
    ],
    keyPoints: [
      "EventBridge routes by content: a rule's event pattern can match bucket name, key prefix, suffix and more.",
      "SNS fans out: every subscription gets a copy, optionally narrowed by a filter policy.",
      "An SQS buffer per consumer isolates failures, absorbs bursts and gives each consumer its own DLQ.",
      "S3 must be told to send events to EventBridge; it is a bucket setting, off by default.",
      "Each target needs a resource policy that lets the sending service deliver to it.",
    ],
    terms: [
      { term: "Event bus", meaning: "An EventBridge channel that receives events; AWS service events go to the default bus." },
      { term: "Rule", meaning: "An EventBridge event pattern plus up to five targets." },
      { term: "Event pattern", meaning: "JSON that describes which events a rule matches." },
      { term: "Topic", meaning: "An SNS channel that pushes each message to all its subscriptions." },
      { term: "Filter policy", meaning: "JSON on an SNS subscription that limits which messages it receives." },
      { term: "Fan-out", meaning: "Sending one message to many independent consumers." },
    ],
    example: {
      lang: "json",
      code: "{\n  \"source\": [\"aws.s3\"],\n  \"detail-type\": [\"Object Created\"],\n  \"detail\": {\n    \"bucket\": { \"name\": [\"invicly-lab-uploads\"] },\n    \"object\": { \"key\": [{ \"prefix\": \"uploads/\" }] }\n  }\n}",
      caption: "An EventBridge rule pattern that matches new objects under uploads/ in one bucket.",
    },
    pitfalls: [
      "Creating the rule but forgetting to turn on EventBridge notifications for the bucket, so nothing arrives.",
      "Pointing a rule or SNS subscription at an SQS queue whose access policy does not allow that service.",
      "Sending events straight to a slow consumer with no queue, so a burst causes throttling and lost work.",
    ],
    check: [
      { q: "You need to send only .jpg uploads to the thumbnail service. EventBridge or SNS?", a: "Either can filter, but EventBridge rules can match the object key suffix directly in the S3 event, so it is the simpler choice." },
      { q: "Why give each consumer its own SQS queue?", a: "So one slow or broken consumer cannot block or lose messages for the others, and each can retry and dead-letter independently." },
    ],
  },

  "aws-application-integration/aws-step-functions-workflows": {
    summary:
      "AWS Step Functions runs a workflow defined as a state machine in Amazon States Language, a JSON format. Each state does one thing, such as calling Lambda or writing to DynamoDB, and Step Functions keeps the workflow's state, retries failed steps and can run compensation steps when something cannot be fixed. For a single step, a queue and a worker are often simpler.",
    analogy: "A state machine is a recipe card with a checklist: the kitchen manager ticks each step, retries what burnt, and knows how to undo a half-made dish.",
    visuals: [
      {
        type: "flow",
        title: "A file-processing workflow with compensation",
        steps: [
          { label: "Validate file", detail: "Task: Lambda, retry on throttling" },
          { label: "Reserve quota", detail: "Task: DynamoDB conditional update" },
          { label: "Process file", detail: "Task: Lambda or ECS, retry with backoff" },
          { label: "Save result", detail: "Task: DynamoDB PutItem" },
          { label: "On failure: release quota", detail: "Catch runs the compensating step, then Fail" },
        ],
      },
    ],
    keyPoints: [
      "Retry handles transient errors with IntervalSeconds, MaxAttempts and BackoffRate.",
      "Catch sends unrecoverable errors to a fallback state, where you undo earlier steps.",
      "Standard workflows run up to one year with exactly-once workflow execution and a full history.",
      "Express workflows run up to five minutes, cost less at high volume and have at-least-once or at-most-once semantics.",
      "Choose a queue worker for one step; choose Step Functions when several steps, waits or rollbacks must be tracked.",
    ],
    terms: [
      { term: "State machine", meaning: "The workflow definition: states and the transitions between them." },
      { term: "Task state", meaning: "A state that does work by calling a service, such as Lambda or DynamoDB." },
      { term: "Retrier", meaning: "A Retry rule naming errors and how often and how long to retry them." },
      { term: "Catcher", meaning: "A Catch rule that moves the workflow to another state on matching errors." },
      { term: "Compensation", meaning: "A step that undoes earlier work when a later step fails, also called the saga pattern." },
    ],
    example: {
      lang: "json",
      code: "\"ProcessFile\": {\n  \"Type\": \"Task\",\n  \"Resource\": \"arn:aws:states:::lambda:invoke\",\n  \"Parameters\": { \"FunctionName\": \"process-file\", \"Payload.$\": \"$\" },\n  \"Retry\": [{\n    \"ErrorEquals\": [\"Lambda.TooManyRequestsException\", \"States.Timeout\"],\n    \"IntervalSeconds\": 2, \"MaxAttempts\": 3, \"BackoffRate\": 2.0\n  }],\n  \"Catch\": [{ \"ErrorEquals\": [\"States.ALL\"], \"ResultPath\": \"$.error\", \"Next\": \"ReleaseQuota\" }],\n  \"Next\": \"SaveResult\"\n}",
      caption: "Retries wait 2, 4 and 8 seconds; anything still failing goes to the compensating ReleaseQuota state.",
    },
    pitfalls: [
      "Retrying every error, including bad input that will never succeed, which wastes time and money.",
      "Forgetting ResultPath on Catch, so the error object replaces the workflow's input data.",
      "Using a Standard workflow for millions of tiny, short events where Express is far cheaper.",
    ],
    check: [
      { q: "What is the difference between Retry and Catch?", a: "Retry tries the same state again for listed errors; Catch moves to a different state when retries run out or for errors you do not retry." },
      { q: "When is a queue-driven worker simpler than Step Functions?", a: "When the job is one step that can be retried as a whole, with no waits, branches or undo steps to track." },
    ],
  },
};

export default explainers;
