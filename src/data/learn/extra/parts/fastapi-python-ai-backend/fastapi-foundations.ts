import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "fastapi-foundations/http-request-lifecycle": {
    plain: [
      "When a browser or app talks to your API, it sends an HTTP request. Every request has a method, such as GET to read or POST to send data, and a path, such as /v1/questions. It also carries headers, which are small name and value pairs like Content-Type: application/json, and sometimes a body, which holds the actual data.",
      "The request rarely goes straight to your Python code. On the internet it travels over HTTPS, which is HTTP wrapped in TLS encryption. A load balancer or reverse proxy, such as NGINX or a cloud load balancer, usually decrypts it and forwards a plain HTTP request to your app on a private network.",
      "Your app runs inside an ASGI server, most often Uvicorn. The server listens on a port, reads the raw bytes, works out where the headers end and the body starts, and then calls your FastAPI application with a tidy Python description of the request.",
      "FastAPI then finds the route that matches the method and path, checks the input against your type hints, runs any dependencies such as an authentication check, and finally calls your function. Whatever your function returns is turned into JSON and sent back with a status code, like 200 for success.",
      "Knowing these steps helps you debug. A 502 error usually comes from the proxy, a 404 or 405 from the router, a 422 from validation, and a 500 from your own code. Each step leaves different clues.",
    ],
    deepDive: [
      {
        heading: "The parts of an HTTP request and response",
        body: "A request starts with a request line: method, path with an optional query string, and protocol version, for example POST /v1/questions?lang=en HTTP/1.1. Headers follow, one per line. Host says which site is wanted, Content-Type says how the body is encoded, Content-Length says how many bytes it has, and Authorization carries credentials such as a bearer token. A blank line separates headers from the body.\n\nThe response mirrors this shape: a status line such as HTTP/1.1 201 Created, response headers like Content-Type and Location, then the body. Status codes group by their first digit: 2xx success, 3xx redirect, 4xx the client got something wrong, 5xx the server failed. HTTP/2 and HTTP/3 send the same information in a binary format, but your FastAPI code sees the same method, path, headers and body either way.",
        bullets: ["GET reads, POST creates or triggers, PUT replaces, PATCH updates part, DELETE removes", "Query strings are for filters and options, the body for data", "Headers are case-insensitive by name", "A blank line ends the headers in HTTP/1.1"],
      },
      {
        heading: "TLS termination and the reverse proxy",
        body: "In production the client connects with HTTPS. Someone must hold the certificate and decrypt the traffic. Usually that is a managed load balancer or a reverse proxy like NGINX or Caddy, so your app receives plain HTTP from a trusted hop on a private network. This is called TLS termination.\n\nBecause the proxy makes the real connection to your app, your app would otherwise think every request came from the proxy over plain HTTP. Proxies fix this with forwarding headers: X-Forwarded-For carries the original client IP and X-Forwarded-Proto the original scheme. Uvicorn reads these headers by default, but only trusts them from addresses listed in --forwarded-allow-ips, which defaults to 127.0.0.1. Set it to your proxy's address, never to everyone on a public port, or any client could fake its IP.",
        visual: {
          type: "layers",
          title: "What sits between the internet and your function",
          layers: [
            { label: "Client", detail: "Browser, mobile app or script using HTTPS" },
            { label: "Load balancer or reverse proxy", detail: "Holds the certificate, decrypts TLS, adds X-Forwarded headers" },
            { label: "ASGI server (Uvicorn)", detail: "Listens on a port, parses HTTP, manages connections" },
            { label: "FastAPI application", detail: "Middleware, router, validation, dependencies" },
            { label: "Your handler", detail: "Business logic that returns data" },
          ],
        },
      },
      {
        heading: "What the ASGI server does",
        body: "ASGI is a small contract between servers and frameworks. The server accepts TCP connections, parses HTTP, and for each request calls the application with three things: a scope, a receive function and a send function. The scope is a dictionary with the method, path, query string, headers as byte pairs, client address and scheme. receive returns events with chunks of the body. send takes events that start the response (status and headers) and then deliver the body.\n\nThis split is why FastAPI never touches sockets. The server handles keep-alive connections, timeouts, HTTP/1.1 parsing and graceful shutdown. Uvicorn can also run several worker processes, each with its own event loop. Starlette, the toolkit underneath FastAPI, turns the scope and events into the Request object you can use in your code.",
        bullets: ["scope: request metadata as a dict", "receive: pulls body chunks in", "send: pushes response start and body out", "Lifespan events also travel over ASGI at startup and shutdown"],
      },
      {
        heading: "Inside FastAPI: middleware, routing, dependencies, handler",
        body: "Middleware wraps the whole application, so it sees every request first and every response last. It is the place for request IDs, timing and CORS. Next the router compares the method and path against each route in the order they were added. No path match gives a 404; a path match with the wrong method gives a 405.\n\nFor the matched route, FastAPI reads path, query, header and body parameters and validates them with Pydantic. It also resolves the route's dependencies, which may themselves need other dependencies, and caches each one per request by default. If any value is invalid, FastAPI raises a validation error and answers 422 without calling your function. Only when everything is ready does your handler run with clean, typed arguments.",
        visual: {
          type: "sequence",
          title: "How FastAPI handles one matched request",
          actors: ["Middleware", "Router", "Dependencies", "Handler"],
          messages: [
            { from: 0, to: 1, label: "Pass request on after adding a request ID" },
            { from: 1, to: 2, label: "Route matched: resolve and validate inputs" },
            { from: 2, to: 3, label: "Call handler with typed arguments" },
            { from: 3, to: 1, label: "Return a Pydantic model or dict" },
            { from: 1, to: 0, label: "Serialised JSON response with status code" },
          ],
        },
      },
      {
        heading: "How the response is serialised",
        body: "Your handler usually returns a Pydantic model, a dict or a list. FastAPI checks it against the response model, taken from the return type annotation or the response_model argument. Fields not declared in that model are dropped, which stops internal data such as password hashes leaking by accident. The result is converted to JSON and wrapped in a JSONResponse with Content-Type: application/json.\n\nThe status code is 200 unless you set status_code on the route, for example 201 for a create. If you return a Response object yourself, FastAPI sends it as it is and skips this step, which is useful for files and streams. If your return value does not match the response model, FastAPI raises a server error, because that is a bug in your code, not the client's fault.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Which step produced this error?",
        root: "Error seen by the client",
        children: [
          { label: "502 or 504", children: ["Proxy could not reach the app", "App too slow, proxy timed out"] },
          { label: "404 or 405", children: ["No route matched the path", "Path matched, method did not"] },
          { label: "422", children: ["Body, query or path failed validation", "Handler never ran"] },
          { label: "401 or 403", children: ["Auth dependency rejected the request"] },
          { label: "500", children: ["Unhandled exception in handler", "Return value broke the response model"] },
        ],
      },
    ],
    examples: [
      {
        title: "See exactly what FastAPI receives",
        explanation: "This route returns the parts of the request FastAPI exposes. Run it locally and call it with curl -X POST, adding a header and a JSON body. You will see the method, the path, the header (names arrive in lower case) and the parsed body. If you put a proxy in front, the client host and scheme change, which shows why forwarding headers matter.",
        code: {
          lang: "python",
          code: "from fastapi import FastAPI, Request\n\napp = FastAPI()\n\n@app.post(\"/v1/inspect\")\nasync def inspect(request: Request) -> dict:\n    body = await request.json()\n    return {\n        \"method\": request.method,\n        \"path\": request.url.path,\n        \"scheme\": request.url.scheme,\n        \"client\": request.client.host if request.client else None,\n        \"content_type\": request.headers.get(\"content-type\"),\n        \"body\": body,\n    }",
        },
      },
      {
        title: "Prove that validation runs before the handler",
        explanation: "Add a print call as the first line of a POST route that takes a Pydantic model with a required text field. Send a valid body: the print appears in the server log and you get 200. Send an empty object {} instead: the client receives 422 with a detail list naming the missing field, and nothing is printed. That evidence shows FastAPI rejected the request at the validation step, before your code. Remove the print when you are done.",
        code: {
          lang: "bash",
          code: "curl -s -X POST http://127.0.0.1:8000/v1/echo \\\n  -H \"Content-Type: application/json\" -d '{}'\n# {\"detail\":[{\"type\":\"missing\",\"loc\":[\"body\",\"text\"],\"msg\":\"Field required\",...}]}",
        },
      },
    ],
    cheatSheet: [
      "Request = method + path (+ query) + headers + optional body.",
      "TLS is usually terminated at the load balancer or reverse proxy, not in Uvicorn.",
      "Uvicorn trusts X-Forwarded-* only from --forwarded-allow-ips (default 127.0.0.1).",
      "ASGI app = async callable(scope, receive, send).",
      "Order: middleware, router, validation and dependencies, handler, serialisation.",
      "404 no route, 405 wrong method, 422 invalid input, 500 bug in your code.",
      "The response model filters out any field it does not declare.",
      "curl -v shows request headers (>) and response headers (<).",
    ],
    quiz: [
      {
        q: "A client sends POST to a path that only has a GET route. What status does FastAPI return?",
        options: ["404 Not Found", "405 Method Not Allowed", "422 Unprocessable", "400 Bad Request"],
        answer: 1,
        why: "The path matched, but no route accepts that method, so the router answers 405.",
      },
      {
        q: "Which component normally holds the TLS certificate in a production setup?",
        options: ["The FastAPI app", "Pydantic", "The load balancer or reverse proxy", "The database"],
        answer: 2,
        why: "TLS is usually terminated in front of the app so the app receives plain HTTP from a trusted hop.",
      },
      {
        q: "What three things does an ASGI server pass to the application?",
        options: ["Request, response and session", "Scope, receive and send", "Headers, body and cookies", "Socket, thread and loop"],
        answer: 1,
        why: "ASGI applications are called with a scope dictionary plus receive and send functions.",
      },
      {
        q: "Your handler returns a user object with a password_hash field, but the response model does not declare it. What happens?",
        options: ["The field is removed from the response", "FastAPI returns 500", "The field is sent anyway", "The client gets 422"],
        answer: 0,
        why: "Serialisation through the response model keeps only declared fields.",
      },
      {
        q: "Why should --forwarded-allow-ips not be set to * on an app exposed directly to the internet?",
        options: ["It disables HTTPS", "It slows down routing", "It turns off validation", "Any client could fake its IP and scheme with headers"],
        answer: 3,
        why: "Forwarding headers are only trustworthy when they come from your own proxy.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Run any FastAPI app locally and call one route with curl -v. Label the request line, two request headers, the status line and the response Content-Type.",
        hint: "Lines starting with > are what curl sent; lines starting with < are what came back.",
        solution: "curl -v http://127.0.0.1:8000/health\n# > GET /health HTTP/1.1        request line\n# > Host: 127.0.0.1:8000         request header\n# > User-Agent: curl/8.x         request header\n# < HTTP/1.1 200 OK              status line\n# < content-type: application/json\n# {\"status\":\"ok\"}                body",
      },
      {
        level: "medium",
        task: "Add a GET /v1/whoami route that returns the method, the path, the query parameters and the value of a custom X-Client-Name header, or null if it is missing.",
        hint: "Use request.query_params and request.headers.get. Convert query_params to a dict.",
        solution: "from fastapi import FastAPI, Request\n\napp = FastAPI()\n\n@app.get(\"/v1/whoami\")\nasync def whoami(request: Request) -> dict:\n    return {\n        \"method\": request.method,\n        \"path\": request.url.path,\n        \"query\": dict(request.query_params),\n        \"client_name\": request.headers.get(\"x-client-name\"),\n    }",
      },
      {
        level: "hard",
        task: "Write HTTP middleware that times every request and adds an X-Process-Time header in milliseconds. Then call a route that returns 422 and confirm the header is still present.",
        hint: "Middleware wraps the whole app, so it also sees validation errors. Use time.perf_counter.",
        solution: "import time\nfrom fastapi import FastAPI, Request\n\napp = FastAPI()\n\n@app.middleware(\"http\")\nasync def timing(request: Request, call_next):\n    start = time.perf_counter()\n    response = await call_next(request)\n    ms = (time.perf_counter() - start) * 1000\n    response.headers[\"X-Process-Time\"] = f\"{ms:.1f}\"\n    return response",
      },
    ],
    faq: [
      {
        q: "Is FastAPI a web server?",
        a: "No. FastAPI is a framework that builds an ASGI application. A server such as Uvicorn runs it and handles the network side.",
      },
      {
        q: "Do I need NGINX in front of FastAPI?",
        a: "Not for local development. In production something usually terminates TLS and balances load, which can be NGINX, Caddy or a managed cloud load balancer.",
      },
      {
        q: "Why do I get 422 instead of 400 for bad input?",
        a: "FastAPI uses 422 by default to say the request was well formed HTTP but the data failed validation. You can change this with a custom exception handler, covered in the errors topic.",
      },
      {
        q: "What is the difference between ASGI and WSGI?",
        a: "WSGI is the older synchronous standard used by Flask and classic Django. ASGI supports async code, long-lived connections and streaming, which FastAPI relies on.",
      },
    ],
  },

  "fastapi-foundations/fastapi-first-service": {
    plain: [
      "To build your first FastAPI service you need Python 3, a terminal and a code editor. First you create a virtual environment. This is a private folder of packages just for this project, so installing FastAPI here does not change anything else on your computer.",
      "Next you install FastAPI and record the exact versions you got. That record, often a requirements.txt file, lets a teammate or a server install the very same versions later. Without it, a new release could change behaviour without warning.",
      "Then you write one Python file, usually main.py, that creates the app with app = FastAPI() and adds a route or two. Type hints on your function parameters tell FastAPI what input to expect and what to check.",
      "You start the service with fastapi dev main.py or uvicorn main:app --reload. Reload means the server restarts by itself whenever you save a file. Open http://127.0.0.1:8000/docs in a browser and you will see interactive documentation built from your code.",
      "Finally you run a smoke test: a quick curl command that calls a route and checks the answer. If the status is 200 and the JSON looks right, your service works. When you are done, stop the server with Ctrl+C.",
    ],
    deepDive: [
      {
        heading: "Virtual environments and pinned packages",
        body: "Create the environment inside the project with python -m venv .venv, then activate it: source .venv/bin/activate on Linux and macOS, or .venv\\Scripts\\activate on Windows. Your prompt changes to show (.venv), and python and pip now point into that folder. Add .venv/ to .gitignore; you commit the list of packages, never the folder.\n\nInstall with pip install \"fastapi[standard]\". The standard extra brings Uvicorn, the fastapi command line tool and a few helpers. Then write the exact versions to a file with pip freeze > requirements.txt. Anyone can rebuild the same set with pip install -r requirements.txt. Tools such as pip-tools, Poetry or uv produce lock files that do the same job with hashes and clearer upgrade steps. Whatever you choose, upgrade on purpose, run your tests, and commit the new lock file.",
        bullets: ["python -m venv .venv", "source .venv/bin/activate", "pip install \"fastapi[standard]\"", "pip freeze > requirements.txt", "deactivate leaves the environment"],
      },
      {
        heading: "The app entry point",
        body: "A server needs to know which object is your application. You tell it with module:variable. For a file main.py containing app = FastAPI(), that is main:app. In a package layout such as app/main.py it becomes app.main:app, and you run the command from the project root so Python can import the package.\n\nKeep the entry point small. It should create the FastAPI object, set the title and version that appear in the docs, and include routers. Business logic lives in other modules. This makes the app easy to import in tests, where you build a TestClient around the same app object. Avoid doing work at import time, such as connecting to a database, because importing the module should be cheap and safe. Startup work belongs in the lifespan handler, which the next module covers.",
      },
      {
        heading: "Running it: fastapi dev, fastapi run and uvicorn",
        body: "The fastapi command finds your app and starts Uvicorn for you. fastapi dev main.py is for development: it turns on auto-reload and listens on 127.0.0.1, which only your own machine can reach. fastapi run main.py is the production style: no reload, and it listens on 0.0.0.0 so it is reachable inside a container. Both default to port 8000.\n\nYou can also call Uvicorn directly: uvicorn main:app --reload --port 8000. Uvicorn on its own listens on 127.0.0.1 unless you pass --host 0.0.0.0. Reload works by watching your files and restarting the process on every save. That is great while coding but wastes resources and can hide startup problems in production, so never use it there.",
        visual: {
          type: "compare",
          title: "Three ways to start the same app",
          columns: [
            { title: "fastapi dev main.py", points: ["Auto-reload on", "Listens on 127.0.0.1", "Port 8000", "For local development"] },
            { title: "fastapi run main.py", points: ["No reload", "Listens on 0.0.0.0", "Port 8000", "Production style, for example in a container"] },
            { title: "uvicorn main:app", points: ["You choose every flag", "127.0.0.1 unless --host is set", "--reload only if asked", "Useful when you need fine control"] },
          ],
        },
      },
      {
        heading: "OpenAPI and the interactive docs",
        body: "FastAPI builds an OpenAPI document from your routes, parameters, Pydantic models and return types. It serves the raw JSON at /openapi.json, an interactive Swagger UI at /docs, and a reading view at /redoc. In /docs you can expand a route, press Try it out, fill in parameters and send a real request.\n\nThe docs are only as good as your code. Set title and version on FastAPI(), add a summary and tags to routes, and use clear model and field names. Because clients can generate typed code from /openapi.json, treat it as a contract: changing a field name breaks those clients. If a service must not expose its schema publicly, pass docs_url=None, redoc_url=None and openapi_url=None, or protect them behind authentication.",
      },
      {
        heading: "A smoke test you can trust",
        body: "A smoke test answers one question: does the service start and answer correctly? Start the server in one terminal. In another, call the health route with curl -i so you see the status line and headers as well as the body. Then call a route with real input, such as POST /v1/echo with a JSON body, and confirm the body comes back.\n\nUse curl --fail in scripts so curl exits with an error code when the status is 400 or higher; that lets a script or CI job stop on failure. Expected evidence: HTTP/1.1 200 OK, content-type: application/json, and the JSON you sent. Cleanup is simple: Ctrl+C stops the server, deactivate leaves the virtual environment, and deleting .venv removes everything you installed.",
        bullets: ["curl -i shows status and headers", "curl --fail exits non-zero on 4xx and 5xx", "Check status, content type and body", "Ctrl+C, deactivate, rm -rf .venv to clean up"],
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "A small, tidy project layout",
        root: "docs-qa/",
        children: [
          { label: ".venv/", children: ["Local packages", "Listed in .gitignore, never committed"] },
          { label: "app/", children: ["__init__.py", "main.py (creates app)", "routes/ for routers later"] },
          { label: "requirements.txt", children: ["Exact pinned versions"] },
          { label: "tests/", children: ["test_smoke.py"] },
          { label: ".gitignore" },
        ],
      },
    ],
    examples: [
      {
        title: "Bootstrap a service from an empty folder",
        explanation: "Prerequisites: Python 3.10 or newer and curl. These commands create the environment, install and pin FastAPI, and start the example app from the explainer in development mode. Expected evidence: the server log shows it is serving at http://127.0.0.1:8000, and the health check prints {\"status\":\"ok\"}. Rollback is deleting the folder.",
        code: {
          lang: "bash",
          code: "mkdir docs-qa && cd docs-qa\npython3 -m venv .venv\nsource .venv/bin/activate\npip install \"fastapi[standard]\"\npip freeze > requirements.txt\necho \".venv/\" > .gitignore\n# write main.py from the explainer, then:\nfastapi dev main.py\n# in a second terminal:\ncurl -i http://127.0.0.1:8000/health",
        },
      },
      {
        title: "Typed path and query parameters in the docs",
        explanation: "Here document_id is a path parameter typed as int and limit is an optional query parameter with a default. Open /docs and the route shows both with their types. GET /v1/documents/7?limit=3 returns 200. GET /v1/documents/abc returns 422 because abc is not an integer. That one type hint gave you validation, docs and a clear error for free.",
        code: {
          lang: "python",
          code: "from fastapi import FastAPI\n\napp = FastAPI(title=\"Docs Q&A\", version=\"0.1.0\")\n\n@app.get(\"/v1/documents/{document_id}\", tags=[\"documents\"])\ndef get_document(document_id: int, limit: int = 10) -> dict:\n    return {\"id\": document_id, \"limit\": limit}",
        },
      },
    ],
    cheatSheet: [
      "python -m venv .venv then source .venv/bin/activate (Windows: .venv\\Scripts\\activate).",
      "pip install \"fastapi[standard]\" installs FastAPI, Uvicorn and the fastapi CLI.",
      "pip freeze > requirements.txt pins exact versions; pip install -r requirements.txt restores them.",
      "fastapi dev main.py: reload on, 127.0.0.1:8000. fastapi run main.py: no reload, 0.0.0.0:8000.",
      "uvicorn main:app --reload runs module main, variable app.",
      "Docs: /docs (Swagger UI), /redoc, raw schema at /openapi.json.",
      "curl -i --fail URL shows headers and fails the script on 4xx or 5xx.",
      "Never commit .venv; commit the requirements or lock file.",
    ],
    quiz: [
      {
        q: "What is the main reason to use a virtual environment?",
        options: ["It makes Python run faster", "It keeps this project's packages separate from others", "It is required by FastAPI", "It encrypts your code"],
        answer: 1,
        why: "A virtual environment isolates installed packages per project.",
      },
      {
        q: "Your app object is called api in the file service/server.py. What do you pass to Uvicorn?",
        options: ["service/server.py", "server:service", "service.server:api", "api:service.server"],
        answer: 2,
        why: "The format is dotted.module.path:variable.",
      },
      {
        q: "Which command is meant for production use?",
        options: ["fastapi run main.py", "fastapi dev main.py", "uvicorn main:app --reload", "python main.py --debug"],
        answer: 0,
        why: "fastapi run starts without auto-reload and listens on all interfaces.",
      },
      {
        q: "A route has document_id: int. What does GET /v1/documents/abc return?",
        options: ["404", "500", "200 with id null", "422"],
        answer: 3,
        why: "abc cannot be parsed as an integer, so validation fails with 422.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Create a virtual environment, install FastAPI with the standard extra, pin the versions, and run a main.py that has a /health route. Show the evidence that it works.",
        hint: "Follow the bootstrap example; the evidence is a 200 status and the JSON body.",
        solution: "python3 -m venv .venv && source .venv/bin/activate\npip install \"fastapi[standard]\"\npip freeze > requirements.txt\nfastapi dev main.py\ncurl -i http://127.0.0.1:8000/health\n# HTTP/1.1 200 OK\n# content-type: application/json\n# {\"status\":\"ok\"}",
      },
      {
        level: "medium",
        task: "Add GET /v1/search with a required q string and an optional page integer that defaults to 1. Check in /docs that q is marked required, then call it without q and note the status.",
        hint: "Parameters that are not in the path become query parameters. A parameter without a default is required.",
        solution: "@app.get(\"/v1/search\")\ndef search(q: str, page: int = 1) -> dict:\n    return {\"q\": q, \"page\": page}\n\n# curl -i \"http://127.0.0.1:8000/v1/search?q=refund\"  -> 200\n# curl -i \"http://127.0.0.1:8000/v1/search\"           -> 422, q missing",
      },
      {
        level: "hard",
        task: "Write a shell script that starts the app in the background with fastapi run, waits until /health answers, posts to /v1/echo, checks the body, and always stops the server at the end.",
        hint: "Use trap to kill the server on exit, a loop with curl --silent --fail to wait, and grep to check the body.",
        solution: "#!/usr/bin/env bash\nset -euo pipefail\nfastapi run main.py --port 8010 & PID=$!\ntrap 'kill $PID' EXIT\nfor i in $(seq 1 30); do curl -sf localhost:8010/health >/dev/null && break; sleep 0.5; done\nout=$(curl -sf -X POST localhost:8010/v1/echo \\\n  -H 'Content-Type: application/json' -d '{\"text\":\"hi\"}')\necho \"$out\" | grep -q '\"text\":\"hi\"' && echo \"SMOKE OK\"",
      },
    ],
    faq: [
      {
        q: "Should I use pip, Poetry or uv?",
        a: "Any of them works if you pin versions and commit the lock or requirements file. Pick one per project and use it everywhere, including in CI and Docker.",
      },
      {
        q: "Why can my phone not reach the app running on my laptop?",
        a: "fastapi dev and plain uvicorn listen on 127.0.0.1, which only accepts connections from the same machine. Use --host 0.0.0.0 on a trusted network if you really need outside access.",
      },
      {
        q: "Can I hide the /docs page in production?",
        a: "Yes. Pass docs_url=None, redoc_url=None and openapi_url=None to FastAPI(), or put the docs behind authentication.",
      },
      {
        q: "Which Python version should I use?",
        a: "Use a currently supported Python 3 release that your FastAPI version supports; check the FastAPI release notes. Use the same version locally, in CI and in production.",
      },
    ],
  },

  "fastapi-foundations/async-event-loop": {
    plain: [
      "A web service spends most of its time waiting: for the database, for another API, for a model to answer. Async Python lets one process use that waiting time to work on other requests instead of sitting idle.",
      "In FastAPI, a route written with async def runs on the event loop. The event loop is a scheduler. Every time your code says await, for example await client.get(url), the loop parks that request and moves on to another one until the answer arrives.",
      "The catch is that the loop can only switch at an await. If your async code calls something slow that does not await, such as time.sleep or the requests library, the whole loop stops. Every other user waits too. This is called blocking the event loop.",
      "If you must use a blocking library, write the route with plain def. FastAPI then runs it in a pool of threads, so the loop stays free. For heavy calculation, such as parsing big PDFs, use separate processes or a background worker.",
      "Even async code has limits. If too many requests arrive at once, you should queue them, slow them down or politely refuse some. That is called backpressure, and it keeps the service healthy instead of letting it fall over.",
    ],
    deepDive: [
      {
        heading: "What await really does",
        body: "An async def function returns a coroutine, an object that can pause and resume. When it reaches await on a network call, it hands control back to the event loop and says wake me when this socket has data. The loop then runs any other task that is ready. When the data arrives, the loop resumes the first task right after the await.\n\nThis is cooperative multitasking. No task is interrupted; each one must give control back by awaiting. That is efficient, since thousands of requests can wait on one thread, but it means one task that never awaits can starve all the rest. It also means await only helps when the thing you await is real asynchronous I/O. Wrapping a slow synchronous function in async def does not make it non-blocking.",
        visual: {
          type: "cycle",
          title: "The event loop's work cycle",
          steps: [
            { label: "Run a ready task", detail: "Execute until it reaches an await" },
            { label: "Park the task", detail: "Register the socket or timer it waits on" },
            { label: "Pick the next task", detail: "Run any other task that is ready" },
            { label: "Check I/O", detail: "Ask the OS which sockets have data" },
            { label: "Wake waiting tasks", detail: "Mark them ready to resume after await" },
          ],
        },
      },
      {
        heading: "How FastAPI decides where to run your code",
        body: "FastAPI looks at how each route and dependency is declared. async def functions are awaited directly on the event loop. Plain def functions are sent to a thread pool, managed by AnyIO underneath Starlette, so they can block without stopping the loop. By default that pool allows about 40 threads at once per process; extra sync calls wait for a free slot.\n\nInside an async route you sometimes need one blocking call, for example a library with no async version. Wrap it with await asyncio.to_thread(func, arg) or Starlette's run_in_threadpool so it runs in a thread while the loop keeps going. A good rule: use async def when every slow call inside can be awaited; use def when you rely on blocking libraries; never mix blocking calls into async def.",
        bullets: ["async def: runs on the loop, must await I/O", "def: runs in the thread pool", "Same rules apply to dependencies", "asyncio.to_thread offloads one blocking call"],
      },
      {
        heading: "Spotting blocking calls",
        body: "Common offenders inside async def are time.sleep, the requests library, synchronous database drivers such as psycopg2, reading large files with open, and big loops doing calculation or JSON parsing. The symptom is distinctive: one slow request makes unrelated fast requests slow too, and latency rises in steps under load.\n\nTo find them, run the app with asyncio debug mode. Setting the environment variable PYTHONASYNCIODEBUG=1 makes asyncio log a warning whenever a single step holds the loop longer than 100 milliseconds by default. Another simple test: call a slow route and a fast health route at the same time. If health waits for the slow one, something is blocking. Swap in async libraries such as httpx.AsyncClient, asyncpg or psycopg 3 async, and asyncio.sleep, or move the call to a thread.",
      },
      {
        heading: "CPU-bound work and dedicated workers",
        body: "Threads help with blocking I/O because the waiting thread releases the GIL, the global interpreter lock that lets only one thread run Python bytecode at a time in the standard build. For pure calculation, threads do not add speed: they take turns on one core. Python 3.13 added an optional free-threaded build, but most deployments still use the standard build.\n\nFor short CPU bursts, use a ProcessPoolExecutor through loop.run_in_executor, which runs the function in another process with its own interpreter. For long or heavy jobs, such as extracting text from hundreds of PDFs or computing embeddings on a CPU, do not do the work in the API at all. Store a job, return 202 Accepted, and let a separate worker process it from a queue. That keeps API latency predictable and lets you scale workers independently.",
        visual: {
          type: "flow",
          title: "Choosing where a piece of work should run",
          steps: [
            { label: "Mostly waiting on I/O?", detail: "Yes with an async library: await it in async def" },
            { label: "Blocking library only?", detail: "Use def or asyncio.to_thread" },
            { label: "Short CPU burst?", detail: "ProcessPoolExecutor via run_in_executor" },
            { label: "Long or heavy job?", detail: "Queue it; a separate worker processes it" },
          ],
        },
      },
      {
        heading: "Backpressure: saying not now",
        body: "Async makes it cheap to accept requests, so without limits a service happily starts more work than its dependencies can handle. The database pool runs dry, the model provider returns 429, memory grows and everything times out together. Backpressure means limiting work at each layer and telling callers when you are full.\n\nUseful tools: an asyncio.Semaphore around expensive calls such as model requests; connection limits on your HTTP client with httpx.Limits; a bounded database pool; Uvicorn's --limit-concurrency, which answers 503 once a set number of connections or tasks is reached; and per-user quotas that return 429 with a Retry-After header. Pick limits from measured capacity, not guesses, and prefer failing fast with a clear error over making users wait for a timeout.",
        bullets: ["Semaphore around model and upstream calls", "httpx.Limits on outgoing connections", "Bounded DB connection pool", "uvicorn --limit-concurrency returns 503 when full", "429 with Retry-After for per-user quotas"],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Two requests sharing one event loop",
        actors: ["Request A", "Event loop", "Request B", "Model API"],
        messages: [
          { from: 0, to: 3, label: "A awaits a slow model call" },
          { from: 0, to: 1, label: "A yields control at await" },
          { from: 1, to: 2, label: "Loop runs B while A waits" },
          { from: 2, to: 1, label: "B finishes its quick work and returns" },
          { from: 3, to: 1, label: "Model answer arrives for A" },
          { from: 1, to: 0, label: "Loop resumes A after its await" },
        ],
      },
    ],
    examples: [
      {
        title: "Measure the cost of a blocking call",
        explanation: "Run this app, then fire five requests at /bad at once and time them; repeat for /good. With time.sleep inside async def the requests run one after another, taking about 5 seconds in total. With asyncio.sleep they overlap and finish in about 1 second. The same evidence appears for any blocking call. Expected output from the timing loop: roughly 5 s for bad and 1 s for good.",
        code: {
          lang: "python",
          code: "import asyncio, time\nfrom fastapi import FastAPI\n\napp = FastAPI()\n\n@app.get(\"/bad\")\nasync def bad() -> dict:\n    time.sleep(1)          # blocks the loop\n    return {\"ok\": True}\n\n@app.get(\"/good\")\nasync def good() -> dict:\n    await asyncio.sleep(1)  # yields to the loop\n    return {\"ok\": True}\n# time (for i in 1 2 3 4 5; do curl -s localhost:8000/bad & done; wait)",
        },
      },
      {
        title: "Offload CPU work to a process pool",
        explanation: "Hashing many times stands in for any heavy calculation. Running it in a ProcessPoolExecutor keeps the event loop free, so /health still answers instantly while fingerprints are computed. Two processes cap how much CPU this route can take. For long-running jobs you would go further and use a queue and worker, which the ingestion module builds.",
        code: {
          lang: "python",
          code: "import asyncio, hashlib\nfrom concurrent.futures import ProcessPoolExecutor\nfrom fastapi import FastAPI\napp = FastAPI()\npool = ProcessPoolExecutor(max_workers=2)\n\ndef heavy_hash(data: bytes) -> str:\n    for _ in range(200_000):\n        data = hashlib.sha256(data).digest()\n    return data.hex()\n\n@app.post(\"/v1/fingerprint\")\nasync def fingerprint(text: str) -> dict:\n    loop = asyncio.get_running_loop()\n    return {\"digest\": await loop.run_in_executor(pool, heavy_hash, text.encode())}",
        },
      },
    ],
    cheatSheet: [
      "async def + await for network I/O; def for blocking libraries.",
      "FastAPI runs def routes and def dependencies in a thread pool (about 40 threads by default).",
      "Never call time.sleep or requests inside async def; use asyncio.sleep and httpx.AsyncClient.",
      "await asyncio.to_thread(fn, arg) runs one blocking call off the loop.",
      "CPU-heavy work: ProcessPoolExecutor or a separate worker, not threads.",
      "PYTHONASYNCIODEBUG=1 logs steps that hold the loop over 100 ms.",
      "Backpressure: Semaphore, httpx.Limits, bounded pools, 503 or 429 with Retry-After.",
    ],
    quiz: [
      {
        q: "An async def route calls requests.get(url). What is the effect under load?",
        options: ["Nothing, FastAPI makes it async", "It blocks the event loop and slows every request on that worker", "FastAPI moves it to a thread automatically", "It raises an error at startup"],
        answer: 1,
        why: "requests is synchronous, and inside async def it runs on the loop thread, blocking it.",
      },
      {
        q: "You must use a synchronous SDK with no async version. What is the simplest safe choice?",
        options: ["Declare the route with plain def", "Wrap it in async def", "Add more Uvicorn reload", "Call it from middleware"],
        answer: 0,
        why: "FastAPI runs def routes in its thread pool, so blocking calls do not stop the loop.",
      },
      {
        q: "Why do threads not speed up pure CPU-bound Python code in the standard interpreter?",
        options: ["Threads are disabled in FastAPI", "The event loop forbids them", "The GIL lets only one thread run Python bytecode at a time", "Threads only run on startup"],
        answer: 2,
        why: "With the GIL, CPU-bound threads take turns on one core, so you need processes for parallel CPU work.",
      },
      {
        q: "What does uvicorn --limit-concurrency do when the limit is reached?",
        options: ["Queues requests forever", "Restarts the worker", "Returns 429 for each user", "Returns 503 for new requests"],
        answer: 3,
        why: "Uvicorn answers 503 once the configured number of concurrent connections or tasks is reached.",
      },
      {
        q: "Which is the best home for extracting text from 500 uploaded PDFs?",
        options: ["An async def route", "A separate worker that takes jobs from a queue", "A middleware function", "The lifespan handler"],
        answer: 1,
        why: "Long CPU-heavy jobs belong in a worker so API latency stays predictable.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Find the blocking calls in this route and rewrite it so it no longer blocks: async def route that calls time.sleep(0.5) then requests.get(\"https://example.com\").",
        hint: "There is an async replacement for each call.",
        solution: "import asyncio, httpx\n\n@app.get(\"/v1/check\")\nasync def check() -> dict:\n    await asyncio.sleep(0.5)\n    async with httpx.AsyncClient(timeout=5.0) as client:\n        r = await client.get(\"https://example.com\")\n    return {\"status\": r.status_code}",
      },
      {
        level: "medium",
        task: "A route must call legacy_report(customer_id), a slow blocking function, and also await an async lookup. Keep the route async and run the blocking part off the loop.",
        hint: "asyncio.to_thread takes the function and its arguments.",
        solution: "import asyncio\n\n@app.get(\"/v1/customers/{customer_id}/report\")\nasync def report(customer_id: int) -> dict:\n    profile = await fetch_profile(customer_id)          # async I/O\n    data = await asyncio.to_thread(legacy_report, customer_id)  # blocking\n    return {\"profile\": profile, \"report\": data}",
      },
      {
        level: "hard",
        task: "Allow at most 5 concurrent model calls. If a request cannot get a slot within 0.5 seconds, return 503 with a Retry-After header of 1 instead of waiting.",
        hint: "Wrap sem.acquire() in asyncio.wait_for with a timeout, and release the semaphore in finally.",
        solution: "sem = asyncio.Semaphore(5)  # import asyncio; from fastapi import HTTPException\n@app.post(\"/v1/ask\")\nasync def ask() -> dict:\n    try:\n        await asyncio.wait_for(sem.acquire(), timeout=0.5)\n    except TimeoutError:\n        raise HTTPException(503, \"Busy, retry shortly\", headers={\"Retry-After\": \"1\"})\n    try:\n        await asyncio.sleep(2)  # stand-in for the model call\n        return {\"answer\": \"stub\"}\n    finally:\n        sem.release()",
      },
    ],
    faq: [
      {
        q: "Should every FastAPI route be async def?",
        a: "No. Use async def when everything slow inside it can be awaited. If you call blocking libraries, plain def is safer because FastAPI runs it in a thread pool.",
      },
      {
        q: "Is async Python faster than sync Python?",
        a: "Not per request. Async lets one process handle many waiting requests at once, which raises throughput for I/O-heavy services. It does nothing for CPU-heavy work.",
      },
      {
        q: "How many Uvicorn workers should I run?",
        a: "Each worker is a separate process with its own event loop. A common start is one per CPU core, then adjust from load tests; in Kubernetes or Cloud Run you often run one worker per container and scale containers instead.",
      },
      {
        q: "What is the difference between 429 and 503?",
        a: "429 Too Many Requests means this caller has gone over its limit. 503 Service Unavailable means the service as a whole is overloaded or down right now.",
      },
    ],
  },
};

export default extra;
