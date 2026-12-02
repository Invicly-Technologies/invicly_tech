import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "api-design/fastapi-schema-contracts": {
    summary:
      "A contract is the promise your API makes about what it accepts and what it returns. In FastAPI you write that promise as typed path, query and body parameters plus Pydantic request and response models, and FastAPI validates input, filters output and publishes it all in OpenAPI. Stable models and predictable pagination let clients build on your API without breaking when you change internals.",
    analogy:
      "A response model is like a shop window: whatever is in the stockroom, customers only ever see what you chose to put on display.",
    visuals: [
      {
        type: "flow",
        title: "Data through a typed route",
        steps: [
          { label: "Raw request", detail: "Path, query string and JSON body as text" },
          { label: "Input models", detail: "Pydantic parses types and checks constraints" },
          { label: "Handler", detail: "Works with clean Python objects" },
          { label: "Internal data", detail: "ORM rows or dicts with extra fields" },
          { label: "Response model", detail: "Keeps only declared fields, in a fixed shape" },
          { label: "JSON out", detail: "The same schema clients see in OpenAPI" },
        ],
      },
    ],
    keyPoints: [
      "Path parameters identify a resource, query parameters filter or page it, and the body carries the data to create or change.",
      "Field constraints such as min_length, max_length, ge and le turn business rules into automatic 422 errors.",
      "Use separate models for create input and for output so internal fields never leak.",
      "List endpoints should always be paginated with a hard maximum page size.",
      "Adding optional fields is safe; renaming, removing or retyping fields breaks clients.",
    ],
    terms: [
      { term: "Pydantic model", meaning: "A class whose typed fields are parsed and validated from input data." },
      { term: "Field constraint", meaning: "A rule on one field, such as a maximum length or a minimum value." },
      { term: "Response model", meaning: "The model FastAPI uses to validate, filter and document what a route returns." },
      { term: "Pagination", meaning: "Returning a list in pages using a limit plus an offset or a cursor." },
      { term: "Breaking change", meaning: "A change that makes existing clients fail, such as removing a field." },
    ],
    example: {
      lang: "python",
      code: "from typing import Annotated\nfrom fastapi import FastAPI, Query\nfrom pydantic import BaseModel, Field\n\napp = FastAPI()\nclass QuestionIn(BaseModel):\n    text: str = Field(min_length=3, max_length=2000)\n    top_k: int = Field(default=5, ge=1, le=20)\n\nclass AnswerOut(BaseModel):\n    question_id: str\n    answer: str\n\n@app.post(\"/v1/collections/{collection_id}/questions\", status_code=201)\ndef ask(collection_id: str, body: QuestionIn, lang: Annotated[str, Query(max_length=8)] = \"en\") -> AnswerOut: ...",
      caption: "collection_id comes from the path, lang from the query string, body from JSON.",
    },
    pitfalls: [
      "Returning ORM objects with no response model, which can leak fields like owner IDs or hashes.",
      "Letting clients ask for limit=100000 because the page size has no upper bound.",
      "Reusing one model for input and output, so a field added for output becomes writable by clients.",
    ],
    check: [
      { q: "Where should a filter like status=ready go: path, query or body?", a: "In the query string; it narrows a list rather than identifying one resource." },
      { q: "What happens if your handler returns extra fields not in the response model?", a: "FastAPI drops them from the response." },
      { q: "Is adding a new optional response field a breaking change?", a: "Usually not; well-behaved clients ignore fields they do not know." },
    ],
  },

  "api-design/fastapi-dependencies": {
    summary:
      "As an app grows you split routes into APIRouter modules and give them what they need through dependencies declared with Depends. Settings come from the environment through a typed settings class, and expensive shared objects such as an HTTP client or database pool are created once in the lifespan handler and closed on shutdown. Because everything arrives through dependencies, tests can swap in fakes without touching route code.",
    analogy:
      "Dependencies are like a hotel's room service: the route asks for a towel or a coffee by name, and the hotel decides where it comes from, so a test hotel can hand over a fake one.",
    visuals: [
      {
        type: "layers",
        title: "How a well-wired FastAPI app is layered",
        layers: [
          { label: "main.py", detail: "Creates FastAPI(lifespan=...) and includes routers" },
          { label: "Routers", detail: "APIRouter per area: documents, questions, health" },
          { label: "Dependencies", detail: "get_settings, get_http_client, get_session, get_current_user" },
          { label: "Services", detail: "Plain classes with business logic, no FastAPI imports" },
          { label: "Shared resources", detail: "HTTP client and DB pool opened in lifespan" },
        ],
      },
    ],
    keyPoints: [
      "APIRouter groups related routes with a shared prefix, tags and dependencies; app.include_router mounts them.",
      "Depends lets FastAPI build an argument for you, and dependencies can depend on other dependencies.",
      "A pydantic-settings class reads and validates environment variables once, so bad config fails at startup.",
      "Open shared clients and pools in the lifespan function before yield and close them after it.",
      "app.dependency_overrides replaces any dependency in tests with a fake.",
    ],
    terms: [
      { term: "APIRouter", meaning: "A mini-app of routes you can mount on the main app with a prefix." },
      { term: "Depends", meaning: "Marks a parameter as provided by a dependency function rather than the request." },
      { term: "Dependency injection", meaning: "Giving code the objects it needs from outside instead of creating them inside." },
      { term: "Lifespan", meaning: "An async context manager that runs code at startup, before yield, and at shutdown, after it." },
      { term: "BaseSettings", meaning: "The pydantic-settings class that loads typed settings from environment variables." },
    ],
    example: {
      lang: "python",
      code: "from contextlib import asynccontextmanager\nimport httpx\nfrom fastapi import Depends, FastAPI, Request\n@asynccontextmanager\nasync def lifespan(app: FastAPI):\n    app.state.http = httpx.AsyncClient(timeout=10.0)\n    yield\n    await app.state.http.aclose()\n\napp = FastAPI(lifespan=lifespan)\ndef get_http(request: Request) -> httpx.AsyncClient:\n    return request.app.state.http\n\n@app.get(\"/v1/upstream\")\nasync def upstream(http: httpx.AsyncClient = Depends(get_http)) -> dict: ...",
      caption: "One client for the whole process, handed to routes through a dependency.",
    },
    pitfalls: [
      "Creating a new HTTP client or database engine inside every request, which wastes connections.",
      "Reading os.environ all over the code instead of one validated settings object.",
      "Using the old on_event startup and shutdown hooks; lifespan replaces them, and on_event handlers are ignored once lifespan is set.",
    ],
    check: [
      { q: "Where should you create a shared httpx.AsyncClient?", a: "In the lifespan handler before yield, closing it with aclose after yield." },
      { q: "How do you give a route a fake model provider in a test?", a: "Set app.dependency_overrides[get_provider] to a function that returns the fake." },
      { q: "What happens at startup if a required setting is missing from the environment?", a: "The settings class raises a validation error, so the app fails fast instead of failing later." },
    ],
  },

  "api-design/fastapi-errors": {
    summary:
      "An error contract tells clients exactly what failures look like: which status code, which JSON shape, and which fields they can rely on. Good FastAPI services use the right status codes, return one consistent error body, map internal exceptions to safe messages, and attach a request ID to every response so support can find the logs. Stable OpenAPI operation IDs keep generated clients working as the API evolves.",
    visuals: [
      {
        type: "tree",
        title: "Choosing a status code for a failure",
        root: "Who caused the failure?",
        children: [
          { label: "Client input", children: ["400 malformed request", "422 failed validation", "413 body too large", "415 wrong content type"] },
          { label: "Identity and access", children: ["401 not authenticated", "403 not allowed", "404 hide resources of other tenants"] },
          { label: "State and limits", children: ["409 conflict with current state", "429 quota or rate limit spent"] },
          { label: "Server or upstream", children: ["500 bug in our code", "502 bad upstream reply", "503 overloaded or down", "504 upstream timed out"] },
        ],
      },
    ],
    keyPoints: [
      "4xx means the client can fix something; 5xx means the server or an upstream failed.",
      "Use one error body shape everywhere, for example RFC 9457 problem details with a stable code field.",
      "Never send stack traces, SQL or provider error text to clients; log them with the request ID instead.",
      "Return a request ID header on every response, including errors, and include it in logs.",
      "Set explicit operation IDs so generated client method names do not change when you rename a function.",
    ],
    terms: [
      { term: "HTTPException", meaning: "FastAPI exception you raise to return a given status code and detail." },
      { term: "Exception handler", meaning: "A function registered with @app.exception_handler that turns an exception into a response." },
      { term: "Problem details", meaning: "RFC 9457 JSON error format with type, title, status, detail and instance." },
      { term: "Request ID", meaning: "A unique ID per request, returned in a header and logged, to trace one call." },
      { term: "Operation ID", meaning: "The unique name of a route in OpenAPI, used as a method name by client generators." },
    ],
    example: {
      lang: "python",
      code: "from fastapi import FastAPI, Request\nfrom fastapi.responses import JSONResponse\n\napp = FastAPI()\n\nclass QuotaExceeded(Exception): ...\n\n@app.exception_handler(QuotaExceeded)\nasync def quota_handler(request: Request, exc: QuotaExceeded) -> JSONResponse:\n    return JSONResponse(\n        status_code=429,\n        media_type=\"application/problem+json\",\n        headers={\"Retry-After\": \"60\"},\n        content={\"type\": \"https://example.com/errors/quota\", \"title\": \"Quota exceeded\", \"status\": 429, \"code\": \"quota_exceeded\"},\n    )",
      caption: "A domain exception mapped to a safe, stable problem details response.",
    },
    pitfalls: [
      "Returning 200 with an error message in the body, which breaks retries, caching and monitoring.",
      "Returning 403 for another tenant's document, which confirms that it exists; 404 is safer.",
      "Letting clients match on the human-readable message instead of a stable code.",
    ],
    check: [
      { q: "A user is logged in but asks for a document owned by another tenant. Which status is safest?", a: "404, so the response does not reveal that the document exists." },
      { q: "Why add a request ID to error responses?", a: "So the client can quote it and you can find the exact logs and trace for that failure." },
      { q: "What breaks if a route's operation ID changes?", a: "Generated clients, because their method names come from operation IDs." },
    ],
  },
};

export default explainers;
