import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "model-gateway/model-provider-adapter": {
    summary:
      "A model gateway is one small interface that every part of the service uses to call a language model. Behind it sit adapters: a deterministic fake for local work and tests, a remote provider reached through its SDK or HTTP API, and optionally a local model server. Routes never see provider SDKs, API keys or raw responses, only typed requests and results that record which model and prompt version produced them.",
    analogy:
      "The gateway is a wall socket: appliances plug into the same shape whether the power comes from the grid, a generator or a test bench.",
    visuals: [
      {
        type: "layers",
        title: "Who knows what in a model call",
        layers: [
          { label: "Route and services", detail: "Build a GenerateRequest; know nothing about providers" },
          { label: "ModelGateway protocol", detail: "generate(request) -> GenerateResult" },
          { label: "Adapters", detail: "FakeModel, RemoteModel, LocalModel" },
          { label: "Transport and credentials", detail: "HTTPX client and API key, set up in lifespan" },
          { label: "Provider", detail: "Remote API, local server or nothing at all" },
        ],
      },
      {
        type: "compare",
        title: "Remote API versus local model",
        columns: [
          { title: "Remote provider API", points: ["Strong models, no hardware to run", "Paid per token; needs an API key", "Data leaves your network; check retention terms", "Rate limits and outages you do not control"] },
          { title: "Local model server", points: ["Free to call once installed", "Needs RAM, ideally a GPU; slower on a laptop", "Data stays on your machine", "Smaller models, lower answer quality"] },
        ],
      },
    ],
    keyPoints: [
      "Define the interface in your own terms with typing.Protocol and Pydantic models, not a provider's SDK types.",
      "Build the fake first: same input gives the same output, with no network, cost or key.",
      "Create adapters and their credentials once in the lifespan handler and inject the gateway with Depends.",
      "Every result carries the model ID, prompt version and token usage so answers can be traced and costed.",
      "Choose the adapter from settings, so switching provider needs no code change in routes.",
    ],
    terms: [
      { term: "Adapter", meaning: "A class that translates your interface into one provider's API and back." },
      { term: "Protocol", meaning: "A Python typing feature that describes the methods a class must have, without inheritance." },
      { term: "Fake provider", meaning: "A deterministic stand-in model used for local runs and tests." },
      { term: "Prompt version", meaning: "An identifier for the exact prompt template used, stored with each answer." },
      { term: "Token usage", meaning: "Counts of input and output tokens a call consumed, the basis of cost." },
    ],
    example: {
      lang: "python",
      code: "class GenerateRequest(BaseModel):\n    system: str\n    messages: list[dict[str, str]]\n    prompt_version: str\n    max_output_tokens: int = 512\n\nclass GenerateResult(BaseModel):\n    text: str\n    model: str\n    prompt_version: str\n    input_tokens: int = 0\n    output_tokens: int = 0\n\nclass ModelGateway(Protocol):\n    async def generate(self, req: GenerateRequest) -> GenerateResult: ...",
      caption: "Imports: Protocol from typing, BaseModel from pydantic. This is the application's own contract; each adapter implements generate().",
    },
    pitfalls: [
      "Importing a provider SDK in route code, so a provider change touches every endpoint.",
      "A fake that returns random text, which makes tests flaky and hides bugs.",
      "Reading the API key from the environment inside each call instead of injecting it once from settings.",
    ],
    check: [
      { q: "Why build the fake provider before the real one?", a: "It lets you build and test the whole request path locally, for free and deterministically, and it proves the interface does not depend on one provider." },
      { q: "What should a result record besides the text?", a: "The model ID, prompt version and token usage, so you can explain, compare and cost every answer." },
    ],
  },

  "model-gateway/resilient-inference": {
    summary:
      "Model providers are slow sometimes and fail sometimes. A resilient gateway gives each request a deadline, sorts errors into retryable and permanent, retries only the retryable ones a few times with exponential backoff and jitter, and then either falls back honestly or fails with a clear error. It records usage and latency for every attempt so you can see what is happening.",
    analogy:
      "Like calling a busy shop: you wait a fixed time, try again after a pause that grows each time, and after a few tries you go to another shop or tell the customer it is closed.",
    visuals: [
      {
        type: "flow",
        title: "Life of one model call under a deadline",
        steps: [
          { label: "Start the deadline", detail: "For example 20 s for the whole call" },
          { label: "Attempt", detail: "Per-attempt timeout inside the deadline" },
          { label: "Classify the outcome", detail: "Success, retryable or permanent" },
          { label: "Back off with jitter", detail: "Only if retryable and time is left" },
          { label: "Fall back or fail", detail: "Labelled fallback or a clear 503 or 504" },
        ],
      },
      {
        type: "tree",
        title: "Which errors to retry",
        root: "Provider error",
        children: [
          { label: "Retry with backoff", children: ["429 rate limited (honour Retry-After)", "500, 502, 503, 504", "Connect or read timeout", "Connection reset"] },
          { label: "Do not retry", children: ["400 bad request", "401 or 403 credentials", "404 unknown model", "422 or content too long"] },
        ],
      },
    ],
    keyPoints: [
      "One overall deadline per request beats many independent timeouts that add up.",
      "Retry only errors that a later attempt could fix, and cap the attempts, usually at 2 or 3.",
      "Use exponential backoff with random jitter so clients do not retry in lockstep.",
      "A fallback changes answer quality; label it in the result and in logs.",
      "Record attempts, status, latency and tokens for every call, including failures.",
    ],
    terms: [
      { term: "Deadline", meaning: "The latest moment by which the whole operation must finish, retries included." },
      { term: "Exponential backoff", meaning: "Waiting longer after each failure, such as 0.5 s, 1 s, 2 s." },
      { term: "Jitter", meaning: "Randomness added to the wait so many clients spread their retries." },
      { term: "Fallback", meaning: "A planned alternative, such as a smaller model or cached answer, when the main path fails." },
      { term: "Circuit breaker", meaning: "A switch that stops calling a failing provider for a short time." },
      { term: "Retry budget", meaning: "A cap on how many retries the service may send in total, to avoid overload." },
    ],
    example: {
      lang: "python",
      code: "import asyncio, random\n\nRETRYABLE = {429, 500, 502, 503, 504}\n\nasync def call_with_retries(send, attempts=3, deadline_s=20.0):\n    async with asyncio.timeout(deadline_s):  # Python 3.11+\n        for i in range(attempts):\n            try:\n                return await send()\n            except ProviderError as e:\n                if e.status not in RETRYABLE or i == attempts - 1:\n                    raise\n                cap = min(8.0, 0.5 * 2 ** i)\n                await asyncio.sleep(e.retry_after or random.uniform(0, cap))",
      caption: "Bounded retries, full jitter and one overall deadline.",
    },
    pitfalls: [
      "Retrying 400 or 401 errors, which can never succeed and only waste time and quota.",
      "Retrying a streamed answer after tokens have already reached the user, which duplicates text.",
      "Stacking retries in the SDK, the gateway and the client, so one failure becomes dozens of calls.",
    ],
    check: [
      { q: "The provider returns 429 with Retry-After: 4. What should the gateway do?", a: "Wait about 4 seconds if that still fits within the deadline, then retry; otherwise fail or fall back." },
      { q: "Why add jitter to backoff?", a: "Without it, many clients that failed together retry together and overload the provider again." },
      { q: "Name one honest fallback.", a: "Answer with a smaller model and mark the answer as degraded, or return a clear 503 asking the user to try again." },
    ],
  },

  "model-gateway/validated-model-output": {
    summary:
      "When the service needs structured data from a model, such as an answer with citations or a request to run a tool, it parses the output into Pydantic models instead of trusting raw text. A discriminated union tells the parser which shape to expect, invalid output gets one repair attempt or a clean error, and refusals are handled as normal results. Tools come from a server-side allowlist, are read-only, check permissions with the real user's identity and run inside a loop with a hard turn limit.",
    analogy:
      "The model is a new assistant who fills in forms: you check every form against the template, and you only hand over the keys to rooms on an approved list, for rooms the customer may enter.",
    visuals: [
      {
        type: "cycle",
        title: "Bounded tool-call loop",
        steps: [
          { label: "Ask the model", detail: "Messages plus allowed tool schemas" },
          { label: "Validate the output", detail: "Answer, tool call or refusal" },
          { label: "Check the tool", detail: "Allowlisted, args valid, user permitted" },
          { label: "Run it read-only", detail: "Scoped to the caller's tenant" },
          { label: "Add the result and count the turn", detail: "Stop at the limit" },
        ],
      },
    ],
    keyPoints: [
      "Parse model output with a Pydantic discriminated union, so every reply is exactly one known type.",
      "Treat invalid output as an expected event: retry once with the validation error, then fail cleanly.",
      "A refusal is a valid result; show it to the user rather than treating it as a crash.",
      "Only run tools from a server-side allowlist, validate their arguments and take tenant and user from the request, never from the model.",
      "Cap the loop by turns and time so a confused model cannot call tools forever.",
    ],
    terms: [
      { term: "Structured output", meaning: "Model output in a fixed JSON shape that code can parse." },
      { term: "Discriminated union", meaning: "A union of models told apart by one literal field, such as type." },
      { term: "TypeAdapter", meaning: "Pydantic v2 helper that validates data against any type, including unions." },
      { term: "Tool call", meaning: "A model's request for the application to run a named function with arguments." },
      { term: "Allowlist", meaning: "The fixed set of tools the server is willing to run; anything else is rejected." },
      { term: "Refusal", meaning: "A model reply that declines the task; a normal outcome to handle." },
    ],
    example: {
      lang: "python",
      code: "class Answer(BaseModel):\n    type: Literal[\"answer\"]\n    text: str\n    citations: list[str] = Field(min_length=1)\n\nclass ToolCall(BaseModel):\n    type: Literal[\"tool_call\"]\n    name: str\n    arguments: dict\n\nclass Refusal(BaseModel):\n    type: Literal[\"refusal\"]\n    reason: str\n\nReply = TypeAdapter(Annotated[Union[Answer, ToolCall, Refusal], Field(discriminator=\"type\")])",
      caption: "Imports come from typing and pydantic. Reply.validate_json(raw) returns an Answer, ToolCall or Refusal, or raises ValidationError; the type field picks the model.",
    },
    pitfalls: [
      "Calling json.loads and reading keys by hand, so a missing field becomes a KeyError deep in the code.",
      "Letting the model choose the tenant_id or user_id argument of a tool.",
      "A while True tool loop with no turn limit or deadline.",
    ],
    check: [
      { q: "What should the service do when the output fails validation twice?", a: "Stop, log the raw output safely, and return a clear error such as 502 with a stable code, rather than guessing." },
      { q: "A tool call names delete_document, which is not on the allowlist. What happens?", a: "The server rejects it, tells the model the tool is unavailable or ends the loop, and never runs it." },
    ],
  },
};

export default explainers;
