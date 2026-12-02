import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "fastapi-foundations/http-request-lifecycle": {
    summary:
      "An HTTP request is a method, a path, headers and an optional body. Before it reaches your FastAPI function it passes through TLS termination, usually a reverse proxy, and an ASGI server such as Uvicorn, which turns raw bytes into a Python call. FastAPI then routes it, runs dependencies and validation, calls your handler and serialises the return value into a JSON response.",
    analogy:
      "It is like a parcel through a sorting centre: the security gate opens it (TLS), the front desk (proxy) forwards it, a clerk (ASGI server) logs it into the system, and the right department (route handler) deals with it and sends a reply back the same way.",
    visuals: [
      {
        type: "flow",
        title: "One request from client to handler and back",
        steps: [
          { label: "Client", detail: "Sends POST /v1/questions with headers and a JSON body" },
          { label: "TLS and proxy", detail: "HTTPS is decrypted; the proxy forwards plain HTTP" },
          { label: "ASGI server", detail: "Uvicorn parses bytes into an ASGI scope and events" },
          { label: "Router", detail: "FastAPI matches method and path to one route" },
          { label: "Dependencies", detail: "Validates input, resolves Depends, checks auth" },
          { label: "Handler", detail: "Your function runs and returns data" },
          { label: "Response", detail: "Return value is validated, serialised to JSON, sent back" },
        ],
      },
    ],
    keyPoints: [
      "Method and path pick the route; headers carry metadata such as Content-Type and Authorization; the body carries the data.",
      "TLS is usually terminated at a load balancer or reverse proxy, so your app sees plain HTTP plus forwarding headers.",
      "The ASGI server owns sockets and HTTP parsing; FastAPI only sees a scope dictionary and receive and send functions.",
      "Validation and dependencies run before your handler, so bad input is rejected with a 422 without your code running.",
      "Your return value is converted to JSON using the response model, which also filters out fields you did not declare.",
    ],
    terms: [
      { term: "ASGI", meaning: "Asynchronous Server Gateway Interface: the standard between Python async servers and frameworks." },
      { term: "Uvicorn", meaning: "A popular ASGI server that runs FastAPI apps." },
      { term: "Reverse proxy", meaning: "A server in front of your app, such as NGINX, that forwards requests and often terminates TLS." },
      { term: "TLS termination", meaning: "The point where HTTPS traffic is decrypted into plain HTTP." },
      { term: "Serialisation", meaning: "Turning Python objects into bytes, here JSON, to send over the network." },
    ],
    example: {
      lang: "bash",
      code: "# Watch every part of a request and response\ncurl -v -X POST http://127.0.0.1:8000/v1/echo \\\n  -H \"Content-Type: application/json\" \\\n  -d '{\"text\": \"hello\"}'\n# > lines: method, path, request headers\n# < lines: status line and response headers\n# last line: the JSON body",
      caption: "The -v flag prints the request line, headers and the response status.",
    },
    pitfalls: [
      "Trusting the client IP or scheme from forwarding headers sent by anyone; only trust them from your own proxy.",
      "Doing heavy work in middleware, which runs for every request including health checks.",
    ],
    check: [
      { q: "Which component turns raw TCP bytes into a call your FastAPI app can handle?", a: "The ASGI server, for example Uvicorn." },
      { q: "If a required body field is missing, does your handler run?", a: "No. FastAPI validation fails first and returns a 422 response." },
      { q: "Where is HTTPS usually decrypted in a typical deployment?", a: "At the load balancer or reverse proxy in front of the app." },
    ],
  },

  "fastapi-foundations/fastapi-first-service": {
    summary:
      "A first FastAPI service needs only a virtual environment, a few pinned packages and one Python file that creates the app. You run it with Uvicorn or the fastapi command, which reloads on code changes during development. FastAPI then serves interactive OpenAPI docs, and a curl smoke test proves the service answers correctly.",
    visuals: [
      {
        type: "flow",
        title: "From empty folder to a tested service",
        steps: [
          { label: "Create venv", detail: "python -m venv .venv and activate it" },
          { label: "Install and pin", detail: "pip install fastapi[standard], then freeze versions" },
          { label: "Write main.py", detail: "app = FastAPI() and one typed route" },
          { label: "Run with reload", detail: "fastapi dev main.py or uvicorn main:app --reload" },
          { label: "Open /docs", detail: "Swagger UI built from your type hints" },
          { label: "Smoke-test", detail: "curl the health and echo routes" },
        ],
      },
    ],
    keyPoints: [
      "A virtual environment keeps the project's packages separate from the system Python.",
      "Pin exact versions in a requirements or lock file so every machine installs the same thing.",
      "Type hints on route parameters drive validation and the generated OpenAPI schema.",
      "Reload is for development only; production runs without it.",
      "A smoke test is a tiny check that the service starts and answers, not a full test suite.",
    ],
    terms: [
      { term: "Virtual environment", meaning: "A folder with its own Python interpreter link and installed packages." },
      { term: "Pinning", meaning: "Recording exact package versions so installs are repeatable." },
      { term: "Entry point", meaning: "The module and variable that the server loads, such as main:app." },
      { term: "OpenAPI", meaning: "A standard JSON description of an HTTP API, served by FastAPI at /openapi.json." },
      { term: "Smoke test", meaning: "A quick check that the basic path works before deeper testing." },
    ],
    example: {
      lang: "python",
      code: "from fastapi import FastAPI\nfrom pydantic import BaseModel\n\napp = FastAPI(title=\"Docs Q&A\", version=\"0.1.0\")\n\nclass Echo(BaseModel):\n    text: str\n\n@app.get(\"/health\")\ndef health() -> dict[str, str]:\n    return {\"status\": \"ok\"}\n\n@app.post(\"/v1/echo\")\ndef echo(body: Echo) -> Echo:\n    return body",
      caption: "Save as main.py. Run with: fastapi dev main.py, then open http://127.0.0.1:8000/docs",
    },
    pitfalls: [
      "Installing packages globally and then wondering why another project broke.",
      "Leaving --reload on in production, which watches files and wastes resources.",
      "Binding to 0.0.0.0 on a laptop on public Wi-Fi when 127.0.0.1 is enough.",
    ],
    check: [
      { q: "What does the main:app argument to Uvicorn mean?", a: "Import the module main and use the variable app inside it as the ASGI application." },
      { q: "Where can you see the interactive docs for a running FastAPI app by default?", a: "At /docs (Swagger UI); /redoc and /openapi.json are also served." },
    ],
  },

  "fastapi-foundations/async-event-loop": {
    summary:
      "FastAPI runs async def routes on one event loop, which handles many requests at once as long as each one awaits its slow network calls. Plain def routes run in a thread pool so blocking code does not freeze the loop. CPU-heavy work belongs in separate processes or worker services, and limits on concurrency protect the service when traffic outruns capacity.",
    analogy:
      "The event loop is one waiter serving many tables: fine while each kitchen order cooks on its own, but if the waiter stops to cook a dish himself, every table waits.",
    visuals: [
      {
        type: "compare",
        title: "Where each kind of work should run",
        columns: [
          { title: "async def route", points: ["Runs on the event loop", "Use for awaited network I/O", "httpx.AsyncClient, async DB drivers", "One blocking call stalls everyone"] },
          { title: "def route", points: ["Runs in a thread pool", "Use for blocking libraries", "Thread pool has about 40 slots by default", "Fine for short blocking I/O"] },
          { title: "Worker process", points: ["Separate process or service", "Use for CPU-heavy work", "Parsing PDFs, embeddings on CPU", "Job queue gives retries and limits"] },
        ],
      },
    ],
    keyPoints: [
      "await gives control back to the event loop while waiting for I/O, so other requests can progress.",
      "A blocking call such as time.sleep or requests.get inside async def freezes every request on that worker.",
      "FastAPI runs def routes and def dependencies in a thread pool automatically.",
      "Threads do not speed up CPU-bound Python because of the GIL; use processes or a worker queue.",
      "Backpressure means saying no or waiting when busy: semaphores, connection limits and 503 or 429 responses.",
    ],
    terms: [
      { term: "Event loop", meaning: "The scheduler that runs async tasks and switches between them at each await." },
      { term: "Coroutine", meaning: "The object an async def function returns; it runs when awaited or scheduled." },
      { term: "Blocking call", meaning: "A call that holds the thread until it finishes, stopping the loop from switching." },
      { term: "Thread pool", meaning: "A fixed set of threads used to run synchronous code off the event loop." },
      { term: "CPU-bound", meaning: "Work limited by processor time rather than waiting on the network or disk." },
      { term: "Backpressure", meaning: "Slowing or refusing new work when the system is already at capacity." },
    ],
    example: {
      lang: "python",
      code: "import asyncio, httpx\nfrom fastapi import FastAPI\n\napp = FastAPI()\nlimit = asyncio.Semaphore(10)  # at most 10 upstream calls at once\n\n@app.get(\"/v1/status\")\nasync def status() -> dict:\n    async with limit:\n        async with httpx.AsyncClient(timeout=5.0) as client:\n            r = await client.get(\"https://example.com/\")\n    return {\"upstream\": r.status_code}",
      caption: "Awaited I/O plus a semaphore as simple backpressure. Later modules reuse one shared client.",
    },
    pitfalls: [
      "Calling requests.get or time.sleep inside async def; use httpx.AsyncClient and asyncio.sleep, or make the route def.",
      "Making everything async def by habit while calling only synchronous libraries.",
      "Running CPU-heavy parsing in a route, which hurts latency for every other user.",
    ],
    check: [
      { q: "Why does time.sleep(2) in an async def route hurt other requests?", a: "It blocks the event loop thread, so no other task on that worker can run for 2 seconds." },
      { q: "Where does FastAPI run a route declared with plain def?", a: "In a thread pool, so its blocking calls do not stop the event loop." },
      { q: "Where should you run CPU-heavy work such as parsing large PDFs?", a: "In a separate process or a dedicated worker fed by a job queue." },
    ],
  },
};

export default explainers;
