import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "client-integration/nextjs-fastapi-contract": {
    plain: [
      "A typical AI app has two parts: a Next.js frontend that runs in the browser and a FastAPI backend that holds the data and calls the model. During development they run on two ports, such as 3000 and 8000. To the browser, those are two different websites.",
      "Browsers protect users by blocking a page from reading responses from another origin unless that origin agrees. This agreement is called CORS. FastAPI can send CORS headers that say which frontend origins are allowed. The other choice is a proxy: the browser only talks to the Next.js site, and Next.js passes calls on to FastAPI.",
      "Both sides must agree on what each request and response looks like. FastAPI already describes its API in a file called openapi.json. A tool can turn that file into TypeScript types, so your editor warns you when the frontend sends the wrong shape.",
      "Users also need to see what is happening. An upload goes from choosing a file, to uploading, to processing, to ready or failed. If each step has its own clear message, people trust the app and know when to try again.",
    ],
    deepDive: [
      {
        heading: "How the browser decides on CORS",
        body: "For simple requests, such as a GET without custom headers, the browser sends the request and then checks the Access-Control-Allow-Origin header on the response. For anything else, such as a POST with a JSON body or an Authorization header, it first sends a preflight OPTIONS request asking which methods and headers are allowed. FastAPI's CORSMiddleware answers both.\n\nCORS is enforced by the browser only. It does not protect your API from curl or other servers, so it is not an access control. Real protection is authentication and authorization on every route. If you send cookies cross-origin, set allow_credentials=True, list exact origins, and use fetch with credentials: 'include'.",
        visual: {
          type: "sequence",
          title: "A preflighted cross-origin POST",
          actors: ["Browser", "FastAPI"],
          messages: [
            { from: 0, to: 1, label: "OPTIONS /chat, Origin: localhost:3000" },
            { from: 1, to: 0, label: "204 with Allow-Origin, Allow-Methods, Allow-Headers" },
            { from: 0, to: 1, label: "POST /chat with JSON and Authorization" },
            { from: 1, to: 0, label: "200 with Access-Control-Allow-Origin" },
          ],
        },
      },
      {
        heading: "Base URLs and the same-origin proxy",
        body: "Keep the API address in one place. In the browser, the simplest choice is a relative path such as /api, then a Next.js rewrite in next.config.ts forwards /api/:path* to the FastAPI address held in a server-only variable like API_ORIGIN. The browser never sees the backend URL and there is no CORS to configure.\n\nIf the browser must call FastAPI directly, read the URL from NEXT_PUBLIC_API_URL. Remember that Next.js copies NEXT_PUBLIC_ values into the JavaScript bundle during next build, so changing the variable later needs a rebuild. Server components and route handlers can read normal environment variables at runtime and call FastAPI over a private network.",
        bullets: ["Browser code: relative /api or NEXT_PUBLIC_API_URL", "Server code: API_ORIGIN, read at runtime", "Rewrite: /api/:path* to the FastAPI origin", "No secrets in NEXT_PUBLIC_ variables"],
      },
      {
        heading: "Typed requests from OpenAPI",
        body: "FastAPI builds openapi.json from your Pydantic models and route signatures. The openapi-typescript package turns that file into TypeScript types, and openapi-fetch gives a small typed fetch wrapper that uses them. When a backend field is renamed, regenerating the types makes the TypeScript build fail exactly where the frontend uses the old name.\n\nGive each route a stable operation ID and clear response models so the generated names read well. Regenerate types in CI and fail the build if the committed file differs, so the contract can never drift silently.",
      },
      {
        heading: "Sending authentication safely",
        body: "Tokens kept in localStorage can be read by any script on the page, so one cross-site scripting bug leaks them. Prefer an HttpOnly, Secure, SameSite=Lax cookie set by your own site. With the same-origin proxy, the cookie goes to Next.js, which can pass it on or swap it for a bearer token when calling FastAPI from the server.\n\nIf the browser calls FastAPI directly with a bearer token, keep the token in memory, send it in the Authorization header and refresh it with a short-lived flow. Cookie-based auth across origins also needs CSRF protection for state-changing requests, such as a SameSite cookie plus a CSRF token or an Origin check.",
        visual: {
          type: "tree",
          title: "Where the credential travels",
          root: "Browser session",
          children: [
            { label: "Same-origin proxy", children: ["HttpOnly cookie to Next.js", "Next.js adds bearer token", "FastAPI validates token"] },
            { label: "Direct bearer token", children: ["Token held in memory", "Authorization header", "CORS allows the header"] },
            { label: "Avoid", children: ["Tokens in localStorage", "Secrets in NEXT_PUBLIC_", "Tokens in query strings"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "flow",
        title: "Upload and polling states in the UI",
        steps: [
          { label: "Idle", detail: "File picker enabled" },
          { label: "Uploading", detail: "Progress shown, button disabled" },
          { label: "Queued", detail: "202 received, job ID stored" },
          { label: "Processing", detail: "Polling GET /jobs/{id}" },
          { label: "Ready or failed", detail: "Show document, or the error and a retry" },
        ],
      },
    ],
    examples: [
      {
        title: "Proxying /api to FastAPI with a Next.js rewrite",
        explanation: "Step 1: FastAPI runs on port 8000 and Next.js on 3000. Step 2: add a rewrite so the browser calls /api/documents on its own origin. Step 3: set API_ORIGIN=http://localhost:8000 locally and the internal service URL in production. Step 4: open the browser network tab: requests go to localhost:3000/api/..., there are no OPTIONS preflights and no CORS errors. Rollback: remove the rewrite and point the client at NEXT_PUBLIC_API_URL with CORS enabled.",
        code: {
          lang: "typescript",
          code: "// next.config.ts\nimport type { NextConfig } from 'next';\n\nconst nextConfig: NextConfig = {\n  async rewrites() {\n    return [\n      { source: '/api/:path*', destination: `${process.env.API_ORIGIN}/:path*` },\n    ];\n  },\n};\n\nexport default nextConfig;",
        },
      },
      {
        title: "Generating a typed client from openapi.json",
        explanation: "Run the generator against the running API, then create a client. The call below is fully typed: the path must exist, the body must match the request model, and data has the response model's shape. If FastAPI renames job_id, the TypeScript build fails at every use.",
        code: {
          lang: "typescript",
          code: "// npx openapi-typescript http://localhost:8000/openapi.json -o src/api/schema.d.ts\nimport createClient from 'openapi-fetch';\nimport type { paths } from './schema';\n\nexport const api = createClient<paths>({ baseUrl: '/api' });\n\nconst { data, error } = await api.GET('/jobs/{job_id}', {\n  params: { path: { job_id: jobId } },\n});\nif (error) showError(error);\nelse setStatus(data.status);",
        },
      },
    ],
    cheatSheet: [
      "Origin = scheme + host + port; different ports are different origins.",
      "CORSMiddleware: list exact origins; no '*' when allow_credentials=True.",
      "Next.js rewrite: { source: '/api/:path*', destination: API_ORIGIN + '/:path*' }.",
      "NEXT_PUBLIC_ values are inlined at build time and visible to everyone.",
      "npx openapi-typescript http://localhost:8000/openapi.json -o schema.d.ts for typed clients.",
      "Prefer HttpOnly, Secure, SameSite cookies over tokens in localStorage.",
      "UI states: idle, uploading, queued, processing, ready, failed.",
    ],
    quiz: [
      {
        q: "Which pair of URLs counts as the same origin?",
        options: ["http://localhost:3000 and http://localhost:8000", "https://app.example.com/a and https://app.example.com/b", "http://example.com and https://example.com", "https://example.com and https://api.example.com"],
        answer: 1,
        why: "Only the path differs; scheme, host and port are the same.",
      },
      {
        q: "What does CORS protect against?",
        options: ["Any client calling your API without a token", "SQL injection", "A web page in a user's browser reading responses from another origin without permission", "Large uploads"],
        answer: 2,
        why: "CORS is a browser rule; servers and tools like curl ignore it, so it is not authentication.",
      },
      {
        q: "You set NEXT_PUBLIC_API_URL after running next build. What happens?",
        options: ["The browser bundle still uses the old value until you rebuild", "Next.js picks it up on the next request", "The rewrite updates automatically", "FastAPI reads it instead"],
        answer: 0,
        why: "NEXT_PUBLIC_ values are inlined into the bundle at build time.",
      },
      {
        q: "Why generate TypeScript types from openapi.json?",
        options: ["It makes the API faster", "It replaces authentication", "It removes the need for Pydantic", "The frontend build fails when the backend contract changes"],
        answer: 3,
        why: "Generated types turn contract drift into compile errors instead of runtime bugs.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Start FastAPI on 8000 and Next.js on 3000, call GET /health from a client component and read the exact CORS error in the browser console. Then fix it with CORSMiddleware.",
        hint: "Add only http://localhost:3000 to allow_origins.",
        solution: "Console before: blocked by CORS policy: No 'Access-Control-Allow-Origin' header\napp.add_middleware(CORSMiddleware,\n    allow_origins=['http://localhost:3000'],\n    allow_methods=['GET'])\nEvidence after: response header access-control-allow-origin: http://localhost:3000\nCleanup: none; keep the origin list exact",
      },
      {
        level: "medium",
        task: "Replace the CORS setup with a Next.js rewrite and show in the network tab that no preflight requests remain.",
        hint: "Change the client base URL to /api and add API_ORIGIN to .env.local.",
        solution: "# .env.local\nAPI_ORIGIN=http://localhost:8000\n# next.config.ts rewrites: /api/:path* -> ${API_ORIGIN}/:path*\n# client: createClient<paths>({ baseUrl: '/api' })\nEvidence: requests show localhost:3000/api/..., no OPTIONS rows\nRollback: remove the rewrite and restore CORSMiddleware",
      },
      {
        level: "hard",
        task: "Build an upload component that posts a file, stores the job ID, polls GET /jobs/{id} every two seconds and stops on succeeded or failed, showing a distinct message for each state.",
        hint: "Use a status union type and clear the interval in a cleanup function.",
        solution: "type State = 'idle'|'uploading'|'queued'|'processing'|'ready'|'failed';\nconst res = await fetch('/api/documents', { method: 'POST', body: form });\nconst { job_id } = await res.json(); setState('queued');\nconst t = setInterval(async () => {\n  const { data } = await api.GET('/jobs/{job_id}', { params: { path: { job_id } } });\n  if (data?.status === 'running') setState('processing');\n  if (data?.status === 'succeeded') { setState('ready'); clearInterval(t); }\n  if (data?.status === 'failed') { setState('failed'); clearInterval(t); }\n}, 2000);\n// also clearInterval(t) when the component unmounts",
      },
    ],
    faq: [
      { q: "Should I use CORS or a proxy?", a: "If your frontend is a Next.js app you deploy anyway, a same-origin proxy is simpler and keeps cookies first-party. Use CORS when other sites or a separately hosted frontend must call the API directly." },
      { q: "Why do I see an OPTIONS request before my POST?", a: "That is the CORS preflight. The browser sends it for cross-origin requests with JSON bodies or custom headers like Authorization." },
      { q: "Does CORS stop people from calling my API?", a: "No. It only limits what browser pages can read. Anyone can still call the API with curl, so every route needs real authentication." },
      { q: "Can I call FastAPI from a Next.js server component?", a: "Yes. Server components run on the server, so they can call FastAPI over a private URL with a server-only token and no CORS at all." },
    ],
  },

  "client-integration/streaming-fastapi-sse": {
    plain: [
      "AI models produce answers a few words at a time. If the server waits for the whole answer, the user stares at a spinner for several seconds. Streaming sends each new piece as soon as it exists, so text appears as it is written.",
      "Server-sent events, or SSE, is a simple way to stream. The server keeps one HTTP response open and writes short text messages into it. Each message can have a type, such as delta for new text or done for the end, and data, usually a small piece of JSON.",
      "FastAPI sends a stream with StreamingResponse. You give it a generator, a function that yields one piece at a time, and it sends each piece straight away. The content type text/event-stream tells the browser it is getting events.",
      "Browsers have a built-in EventSource object for SSE, but it can only send GET requests without custom headers. A chat question needs a POST with a JSON body, so most AI apps use fetch and read the response body piece by piece instead.",
    ],
    deepDive: [
      {
        heading: "The SSE wire format",
        body: "An SSE stream is UTF-8 text. Each event is one or more lines of the form field: value, followed by an empty line. The fields are event (the type name), data (the payload), id (a position the client can resume from) and retry (a reconnect delay in milliseconds, used by EventSource). A line starting with a colon is a comment and is ignored, which makes it useful for heartbeats.\n\nIf a data value contains a newline, it must be split into several data lines, which the client joins back with newlines. Encoding the payload as JSON avoids this, because json.dumps writes newlines as the two characters backslash and n. Lines can end with LF, CR or CRLF, so a robust parser handles all three.",
        visual: {
          type: "layers",
          title: "Anatomy of one event",
          layers: [
            { label: "event: citation", detail: "Type the client switches on" },
            { label: "id: 7", detail: "Optional position in the stream" },
            { label: "data: {\"doc\":\"handbook\",\"page\":12}", detail: "JSON payload on one line" },
            { label: "(empty line)", detail: "Ends the event; now it is dispatched" },
          ],
        },
      },
      {
        heading: "Producing events with StreamingResponse",
        body: "StreamingResponse takes an async generator and sends each yielded string as soon as it is produced. Inside the generator, start the model stream, yield a delta event for every token, then a citation event for each source and a done event with the finish reason and token usage. Add the header Cache-Control: no-cache so caches do not hold the response.\n\nDo slow checks before the first yield, not inside the stream. Authentication, validation and retrieval should run in the route itself, where a failure can still return a proper 401, 404 or 422. Once the generator yields its first event, the status is fixed at 200.",
        bullets: ["delta: {\"text\": \"...\"}", "citation: {\"n\": 1, \"document_id\": \"...\", \"page\": 12}", "done: {\"finish_reason\": \"stop\", \"usage\": {...}}", "error: {\"code\": \"provider_unavailable\", \"retryable\": true}"],
      },
      {
        heading: "Reading the stream in the browser with fetch",
        body: "Call fetch with method POST and a JSON body. If response.ok is false, read the error as normal JSON. Otherwise get a reader from response.body, decode bytes with a TextDecoder in streaming mode, and append them to a buffer. Network chunks do not line up with events: one chunk can hold half an event or three events. Split the buffer on the blank line, keep the last unfinished part for the next read, and parse each complete event.\n\nUpdate the UI per event type: append delta text, collect citations, and on done stop the typing indicator. Libraries such as @microsoft/fetch-event-source wrap this loop if you prefer not to write the parser yourself.",
      },
      {
        heading: "When WebSockets fit better",
        body: "SSE is one-way: the server talks, the client listens. That matches a chat answer exactly, works over plain HTTP, passes through most proxies and is easy to test with curl. A new question is simply a new POST.\n\nWebSockets give a two-way channel on one long-lived connection. They make sense when the client must send messages during the stream, such as live audio, collaborative editing or interrupting a voice agent mid-sentence. The cost is a separate protocol with its own authentication, reconnect logic, message framing and load balancer settings. FastAPI supports both, with @app.websocket for WebSockets.",
        visual: {
          type: "compare",
          title: "Polling, SSE and WebSockets",
          columns: [
            { title: "Polling", points: ["Client asks every few seconds", "Simple and cache friendly", "Delay equals the interval", "Good for job status"] },
            { title: "SSE", points: ["Server pushes over one response", "Plain HTTP, text only", "One direction", "Good for streamed answers"] },
            { title: "WebSockets", points: ["Two-way messages", "Own protocol after upgrade", "More moving parts", "Good for voice and live collaboration"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Event types in a chat stream",
        root: "Chat stream",
        children: [
          { label: "delta", children: ["New text to append", "Sent many times"] },
          { label: "citation", children: ["Number, document, page", "Sent once per source"] },
          { label: "done", children: ["Finish reason", "Token usage", "Ends the stream"] },
          { label: "error", children: ["Safe error code", "Retryable flag", "Ends the stream"] },
        ],
      },
    ],
    examples: [
      {
        title: "Watching a stream with curl",
        explanation: "The -N flag turns off curl's output buffering so events print as they arrive. You should see several delta events within the first second, then citation events, then done. If everything appears at once at the end, something between curl and your generator is buffering. This works against a local fake model, so it costs nothing.",
        code: {
          lang: "bash",
          code: "curl -N -X POST http://localhost:8000/chat/stream \\\n  -H 'Content-Type: application/json' \\\n  -H 'Authorization: Bearer <demo-token>' \\\n  -d '{\"question\": \"How many leave days do I get?\"}'\n\n# event: delta\n# data: {\"text\": \"Staff get \"}\n#\n# event: citation\n# data: {\"n\": 1, \"document_id\": \"7f3c...\", \"page\": 12}",
        },
      },
      {
        title: "A small SSE reader for fetch",
        explanation: "This function reads the body, buffers partial events and calls onEvent with the type and parsed data. It splits on blank lines and keeps any unfinished tail in the buffer for the next chunk. For brevity it assumes LF line endings and one data line per event.",
        code: {
          lang: "typescript",
          code: "async function readSse(res: Response, onEvent: (type: string, data: any) => void) {\n  const reader = res.body!.pipeThrough(new TextDecoderStream()).getReader();\n  let buf = '';\n  for (let r = await reader.read(); !r.done; r = await reader.read()) {\n    buf += r.value;\n    const parts = buf.split('\\n\\n');\n    buf = parts.pop() ?? '';\n    for (const part of parts) {\n      const type = part.match(/^event: (.*)$/m)?.[1] ?? 'message';\n      const data = part.match(/^data: (.*)$/m)?.[1];\n      if (data) onEvent(type, JSON.parse(data));\n    }\n  }\n}",
        },
      },
    ],
    cheatSheet: [
      "Event = field lines (event, data, id, retry) + one empty line.",
      "Comment line = starts with a colon; clients ignore it.",
      "StreamingResponse(gen(), media_type='text/event-stream')",
      "Set Cache-Control: no-cache on streaming responses.",
      "EventSource = GET only; use fetch + response.body reader for POST.",
      "Buffer bytes and split on blank lines; chunks do not match events.",
      "curl -N shows events live and reveals buffering.",
      "Need two-way messages during the stream? Use WebSockets.",
    ],
    quiz: [
      {
        q: "What ends a single SSE event?",
        options: ["A closing brace", "An empty line", "The word END", "Closing the HTTP connection"],
        answer: 1,
        why: "The client dispatches an event when it reads a blank line.",
      },
      {
        q: "Why do most AI chat frontends read SSE with fetch rather than EventSource?",
        options: ["EventSource cannot parse JSON", "fetch is faster", "EventSource only supports GET without custom headers", "EventSource is deprecated"],
        answer: 2,
        why: "A chat request needs a POST body and often an Authorization header.",
      },
      {
        q: "Where should authentication fail for a streaming route?",
        options: ["In the route before the generator starts, so it can return 401", "Inside the first delta event", "After the done event", "In the browser only"],
        answer: 0,
        why: "Once streaming begins the status is 200, so checks must run first.",
      },
      {
        q: "Your reader parses each network chunk as one event and sometimes gets JSON errors. Why?",
        options: ["The server sends invalid JSON", "TextDecoder is broken", "SSE does not allow JSON", "Chunks can contain partial or multiple events"],
        answer: 3,
        why: "Network chunks have no relation to event boundaries, so you must buffer and split on blank lines.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write by hand the exact text of a stream that sends two deltas, one citation and a done event.",
        hint: "Every event ends with an empty line.",
        solution: "event: delta\ndata: {\"text\": \"Staff get \"}\n\nevent: delta\ndata: {\"text\": \"25 days.\"}\n\nevent: citation\ndata: {\"n\": 1, \"document_id\": \"7f3c\", \"page\": 12}\n\nevent: done\ndata: {\"finish_reason\": \"stop\"}\n",
      },
      {
        level: "medium",
        task: "Build POST /chat/stream with a fake model that yields words with a 100 ms delay, and confirm with curl -N that words arrive one by one.",
        hint: "A fake model is an async generator with asyncio.sleep between yields.",
        solution: "async def fake_stream(text: str):\n    for word in text.split():\n        await asyncio.sleep(0.1)\n        yield word + ' '\n\n@app.post('/chat/stream')\nasync def chat_stream(req: ChatRequest):\n    async def events():\n        async for w in fake_stream('Staff get 25 days of leave.'):\n            yield sse('delta', {'text': w})\n        yield sse('done', {'finish_reason': 'stop'})\n    return StreamingResponse(events(), media_type='text/event-stream')",
      },
      {
        level: "hard",
        task: "Render the stream in a React component: append deltas, show citations as numbered links under the answer, and show an error banner on an error event.",
        hint: "Reuse readSse and keep text, citations and error in state.",
        solution: "const [text, setText] = useState('');\nconst [cites, setCites] = useState<Citation[]>([]);\nconst [err, setErr] = useState<string | null>(null);\nasync function ask(q: string) {\n  const res = await fetch('/api/chat/stream', { method: 'POST',\n    headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question: q }) });\n  await readSse(res, (type, data) => {\n    if (type === 'delta') setText((t) => t + data.text);\n    if (type === 'citation') setCites((c) => [...c, data]);\n    if (type === 'error') setErr(data.code);\n  });\n}",
      },
    ],
    faq: [
      { q: "Is SSE supported in all browsers?", a: "EventSource and streaming fetch bodies are supported in all current major browsers. Very old browsers may lack response.body streaming." },
      { q: "Can SSE send binary data?", a: "No, SSE is UTF-8 text only. Send JSON, or base64-encode small binary pieces, or use a separate download URL." },
      { q: "Does HTTP/2 change anything for SSE?", a: "It helps: over HTTP/1.1 browsers allow about six connections per host, and each open stream uses one. HTTP/2 multiplexes many streams over one connection." },
      { q: "Do I need a library to send SSE from FastAPI?", a: "No. StreamingResponse plus a small function that formats event and data lines is enough. Helper packages exist if you want extras such as automatic pings." },
    ],
  },

  "client-integration/streaming-cancellation": {
    plain: [
      "Streaming works nicely on your laptop. In production, the response passes through load balancers, reverse proxies and sometimes a CDN. Some of them collect the whole response before passing it on. That is called buffering, and it turns your live stream back into one late blob.",
      "Long silences cause a second problem. A model may think for many seconds before the first word. Many proxies close connections that stay quiet for too long. A heartbeat, a tiny message sent every few seconds, keeps the line busy without showing anything to the user.",
      "Users also leave. They press Stop, close the tab or lose signal on a train. If your server keeps asking the model for tokens after that, you pay for text nobody reads. The server should notice the disconnect and stop the model call too.",
      "Finally, errors behave differently mid-stream. The status code 200 goes out with the first bytes. If the model fails after that, you cannot switch to 500. Instead you send an error event, and the UI keeps the partial answer and offers a retry.",
    ],
    deepDive: [
      {
        heading: "Finding and disabling buffering",
        body: "Any hop between the generator and the screen can buffer. NGINX buffers proxied responses by default; turn this off for the streaming location with proxy_buffering off, or send the response header X-Accel-Buffering: no, which NGINX honours per response. Compression middleware such as GZipMiddleware can hold data until it has enough to compress, so exclude text/event-stream from compression. CDNs and some managed load balancers have their own streaming settings; check their documentation.\n\nTest from the outside in. Run curl -N directly against Uvicorn, then against the proxy, then against the public URL. The first hop where events stop arriving one by one is the one buffering.",
        visual: {
          type: "layers",
          title: "Places where a stream can get stuck",
          layers: [
            { label: "Browser", detail: "Reads chunks as they arrive" },
            { label: "CDN or edge", detail: "May buffer or cut long responses" },
            { label: "Load balancer", detail: "Idle timeout closes quiet connections" },
            { label: "Reverse proxy", detail: "NGINX buffers by default" },
            { label: "App middleware", detail: "Compression can hold small chunks" },
            { label: "Generator", detail: "Yields each event straight away" },
          ],
        },
      },
      {
        heading: "Time to first token and heartbeats",
        body: "Time to first token (TTFT) is the gap between receiving the request and sending the first delta. It covers authentication, retrieval, prompt building and the model's own start-up, and it is the number users feel most. Record it as a separate metric with the total duration and token count, and look at the 95th percentile, not just the average.\n\nWhile waiting, send heartbeats. An SSE comment such as : ping followed by a blank line every 10 to 15 seconds stays well under typical idle timeouts (NGINX proxy_read_timeout defaults to 60 seconds). Sending an early comment as soon as the response starts also pushes the headers out, so the client knows the request was accepted.",
        bullets: ["TTFT = first delta sent minus request received", "Track p50 and p95 TTFT, total time and tokens", "Heartbeat every 10 to 15 seconds", "Comments start with a colon and never reach the UI"],
      },
      {
        heading: "Propagating cancellation upstream",
        body: "In the browser, pass an AbortController's signal to fetch and call abort() when the user presses Stop or the component unmounts. On the server, what happens next depends on your Starlette and server versions: either the streaming task is cancelled at its current await, raising CancelledError inside the generator, or the next write fails because the socket is closed. Checking await request.is_disconnected() between tokens catches the case early.\n\nIn every case, wrap the model stream in try/finally or async with, so the upstream HTTP stream is closed and the provider stops generating. Do not swallow CancelledError; let it propagate after cleanup. Log the cancellation with tokens produced so far, and save the partial answer marked as stopped if your chat history needs it.",
        visual: {
          type: "sequence",
          title: "Stop pressed mid-answer",
          actors: ["Browser", "FastAPI", "Model provider"],
          messages: [
            { from: 1, to: 0, label: "delta, delta, delta" },
            { from: 0, to: 1, label: "abort() closes the connection" },
            { from: 1, to: 2, label: "finally: close upstream stream" },
            { from: 2, to: 1, label: "Generation stops, usage so far" },
          ],
        },
      },
      {
        heading: "Errors after the headers are sent",
        body: "HTTP sends the status line and headers before the body. The moment the first event leaves, the client has a 200. If the model provider fails 40 tokens later, raising HTTPException does nothing useful; the server can only close the connection, which looks like a network drop.\n\nSo plan two error paths. Before streaming, return normal error statuses. During streaming, catch failures, send an error event with a safe code and a retryable flag, then end the stream. The client treats a stream that closes without done or error as an interrupted connection, keeps the partial text visible, and offers Retry or Continue.",
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Errors before and after the first byte",
        columns: [
          { title: "Before streaming starts", points: ["Status can be 401, 404, 422, 503", "Body is a normal JSON error", "Client checks response.ok", "Nothing to show yet"] },
          { title: "After the first event", points: ["Status is already 200", "Send event: error, then close", "Client keeps partial text", "No done or error means interrupted"] },
        ],
      },
    ],
    examples: [
      {
        title: "A stream that works locally but not in production",
        explanation: "Step 1: curl -N against Uvicorn on port 8000 shows deltas every 100 ms. Step 2: the same call through NGINX shows nothing for six seconds, then the full answer. Step 3: the NGINX location has default buffering. Step 4: add proxy_buffering off for /chat/stream, or have FastAPI send X-Accel-Buffering: no, and reload. Step 5: repeat the curl through NGINX; deltas arrive live. Rollback: remove the directive and reload NGINX.",
        code: {
          lang: "nginx",
          code: "location /chat/stream {\n    proxy_pass http://api:8000;\n    proxy_http_version 1.1;\n    proxy_set_header Connection '';\n    proxy_buffering off;\n    proxy_read_timeout 300s;\n}",
        },
      },
      {
        title: "Heartbeats while waiting for the first token",
        explanation: "This generator races the next token against a 15-second timer. If the timer wins, it sends a comment and keeps waiting on the same pending task. The client sees nothing new, but proxies see traffic, and the connection stays open through a slow start.",
        code: {
          lang: "python",
          code: "async def with_heartbeat(tokens, every: float = 15.0):\n    it = tokens.__aiter__()\n    nxt = asyncio.ensure_future(it.__anext__())\n    try:\n        while True:\n            done, _ = await asyncio.wait({nxt}, timeout=every)\n            if not done:\n                yield ': ping\\n\\n'\n                continue\n            if isinstance(nxt.exception(), StopAsyncIteration):\n                return\n            yield sse('delta', {'text': nxt.result()})\n            nxt = asyncio.ensure_future(it.__anext__())\n    finally:\n        nxt.cancel()",
        },
      },
    ],
    cheatSheet: [
      "NGINX: proxy_buffering off for stream routes, or send X-Accel-Buffering: no.",
      "Exclude text/event-stream from gzip or other compression middleware.",
      "Heartbeat: ': ping' plus a blank line every 10 to 15 seconds.",
      "TTFT = time to first delta; track p95, not only the average.",
      "Browser stop: AbortController.abort(); server: try/finally closes upstream.",
      "Check await request.is_disconnected() between tokens.",
      "After the first byte the status is fixed; send event: error instead.",
      "No done or error event received = treat as interrupted, keep partial text.",
    ],
    quiz: [
      {
        q: "A stream arrives all at once behind NGINX but live from Uvicorn. What is the most likely cause?",
        options: ["The model is slow", "NGINX is buffering the proxied response", "SSE does not work over HTTP/1.1", "The browser is caching the response"],
        answer: 1,
        why: "NGINX buffers proxied responses by default; turn it off for the streaming route.",
      },
      {
        q: "Why is an SSE heartbeat sent as a comment line?",
        options: ["Comments are ignored by clients, so nothing shows in the UI", "Comments are compressed better", "Proxies only forward comments", "The spec requires one every second"],
        answer: 0,
        why: "A line starting with a colon keeps the connection active without creating an event.",
      },
      {
        q: "The user presses Stop. What should the server do?",
        options: ["Keep generating so the answer can be cached", "Return HTTP 499", "Close the upstream model stream so generation stops", "Send a done event and continue"],
        answer: 2,
        why: "Stopping the provider call saves cost and capacity once nobody is reading.",
      },
      {
        q: "The provider fails after 30 deltas. How should the API report it?",
        options: ["Raise HTTPException(502)", "Restart the stream from the beginning silently", "Change the status header to 502", "Send an error event with a safe code, then end the stream"],
        answer: 3,
        why: "The 200 status is already sent, so the error must travel inside the stream.",
      },
      {
        q: "Which metric best reflects how fast a streamed answer feels to users?",
        options: ["Total tokens", "Time to first token", "Database size", "Number of citations"],
        answer: 1,
        why: "Users judge speed mostly by how quickly text starts to appear.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Add a Stop button to your chat UI that aborts the fetch, and confirm in the server logs that the stream ended early.",
        hint: "Create one AbortController per request and pass its signal to fetch.",
        solution: "const ctrl = useRef<AbortController | null>(null);\nasync function ask(q: string) {\n  ctrl.current = new AbortController();\n  const res = await fetch('/api/chat/stream', { method: 'POST',\n    body: JSON.stringify({ question: q }), signal: ctrl.current.signal });\n  await readSse(res, handle).catch((e) => { if (e.name !== 'AbortError') throw e; });\n}\n// <button onClick={() => ctrl.current?.abort()}>Stop</button>\n// Evidence: server log shows 'stream cancelled after N tokens'",
      },
      {
        level: "medium",
        task: "Measure TTFT and total duration for the streaming route and log them with the token count for each request.",
        hint: "Take time.perf_counter() at the start, again at the first delta and at the end.",
        solution: "start = time.perf_counter(); first = None; n = 0\ntry:\n    async for token in stream:\n        if first is None:\n            first = time.perf_counter() - start\n        n += 1\n        yield sse('delta', {'text': token})\nfinally:\n    log.info('stream', extra={'ttft_s': first, 'total_s': time.perf_counter() - start,\n                              'tokens': n})",
      },
      {
        level: "hard",
        task: "Prove that cancellation reaches the model provider: use a fake provider that counts tokens generated, abort the client after one second, and show the count stops growing.",
        hint: "Make the fake provider log every token and increment a counter; close it in finally.",
        solution: "class FakeProvider:\n    generated = 0\n    async def stream(self, q: str):\n        for i in range(1000):\n            await asyncio.sleep(0.05)\n            FakeProvider.generated += 1\n            yield f'w{i} '\n# route: async with aclosing(provider.stream(q)) as s: ... yield deltas\n# test: start the request, abort after 1 s, wait 2 s, read generated\n# Evidence: generated stays near 20, far below 1000\n# Cleanup: stop the server; the fake provider holds no state",
      },
    ],
    faq: [
      { q: "How do I know if the client disconnected in FastAPI?", a: "Call await request.is_disconnected() in your loop, and put cleanup in a finally block, because the server may also cancel the generator or fail the next write when the client goes away." },
      { q: "Can I change the status code if streaming fails?", a: "No. The status is sent with the first bytes. Send an error event inside the stream and let the client handle it." },
      { q: "How often should I send heartbeats?", a: "Every 10 to 15 seconds is common. It only needs to be shorter than the smallest idle timeout on the path, such as a 60-second proxy read timeout." },
      { q: "Should the client reconnect automatically after a drop?", a: "For chat answers, usually not blindly, because it would start a new generation and cost again. Show the partial answer and let the user choose to retry or continue." },
    ],
  },
};

export default extra;
