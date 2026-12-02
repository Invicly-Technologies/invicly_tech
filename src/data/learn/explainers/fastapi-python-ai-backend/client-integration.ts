import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "client-integration/nextjs-fastapi-contract": {
    summary:
      "A Next.js frontend and a FastAPI backend usually run on different origins, so the browser applies CORS rules to every call between them. You either allow the frontend's origin in FastAPI or route calls through a same-origin proxy such as Next.js rewrites. Generate TypeScript types from FastAPI's OpenAPI schema so the client and server agree on every request and response.",
    analogy: "CORS is a guest list at the door of the API; a same-origin proxy is a friend inside who carries messages in for you.",
    visuals: [
      {
        type: "compare",
        title: "CORS or a same-origin proxy",
        columns: [
          { title: "Direct with CORS", points: ["Browser calls api.example.com", "FastAPI lists allowed origins", "Preflight OPTIONS for many requests", "Cookies need allow_credentials and exact origins"] },
          { title: "Same-origin proxy", points: ["Browser calls /api on the site", "Next.js forwards to FastAPI", "No CORS needed in the browser", "Cookies stay first-party"] },
        ],
      },
    ],
    keyPoints: [
      "An origin is scheme, host and port; localhost:3000 and localhost:8000 are different origins.",
      "With CORS, list exact origins; wildcards are not allowed when credentials are sent.",
      "NEXT_PUBLIC_ variables are baked into the browser bundle at build time, so never put secrets in them.",
      "Generate client types from /openapi.json instead of writing them by hand.",
      "Model every request as idle, loading, success or error, and show each state in the UI.",
    ],
    terms: [
      { term: "Origin", meaning: "The scheme, host and port of a URL, such as https://app.example.com:443." },
      { term: "CORS", meaning: "Cross-Origin Resource Sharing: response headers that tell the browser which other origins may read a response." },
      { term: "Preflight", meaning: "An OPTIONS request the browser sends first to ask whether a cross-origin call is allowed." },
      { term: "Rewrite", meaning: "A Next.js rule that forwards a path such as /api/:path* to another server without changing the browser URL." },
      { term: "OpenAPI", meaning: "The machine-readable API description FastAPI publishes at /openapi.json." },
    ],
    example: {
      lang: "python",
      code: "from fastapi.middleware.cors import CORSMiddleware\n\napp.add_middleware(\n    CORSMiddleware,\n    allow_origins=['http://localhost:3000', 'https://app.example.com'],\n    allow_credentials=True,\n    allow_methods=['GET', 'POST', 'DELETE'],\n    allow_headers=['Authorization', 'Content-Type'],\n)",
      caption: "Only needed when the browser calls FastAPI directly from another origin.",
    },
    pitfalls: [
      "Using allow_origins=['*'] with credentials; Starlette then echoes any origin, so every site can call with cookies.",
      "Putting an API secret in a NEXT_PUBLIC_ variable, where anyone can read it in the bundle.",
      "Hard-coding http://localhost:8000 in components, which breaks in every other environment.",
    ],
    check: [
      { q: "Why does a call from localhost:3000 to localhost:8000 need CORS?", a: "The ports differ, so they are different origins and the browser blocks reading the response unless the API allows it." },
      { q: "What does a Next.js rewrite change for CORS?", a: "The browser only talks to its own origin, so no CORS check happens; Next.js forwards the request to FastAPI on the server side." },
      { q: "Where should the browser keep a session token?", a: "Preferably in an HttpOnly, Secure, SameSite cookie that scripts cannot read, not in localStorage." },
    ],
  },

  "client-integration/streaming-fastapi-sse": {
    summary:
      "Server-sent events (SSE) let a server push a stream of small text events over one HTTP response. FastAPI can produce them with a StreamingResponse of media type text/event-stream, and the browser reads them with fetch so it can send a POST with a JSON body. Typed events such as delta, citation, done and error let the UI show text as it is generated.",
    analogy: "Instead of waiting for a whole letter, you get a run of postcards, each saying what kind of news it carries.",
    visuals: [
      {
        type: "sequence",
        title: "One chat answer as a stream of events",
        actors: ["Browser", "FastAPI", "Model"],
        messages: [
          { from: 0, to: 1, label: "POST /chat/stream (JSON body)" },
          { from: 1, to: 0, label: "200, text/event-stream headers" },
          { from: 1, to: 2, label: "Start streaming completion" },
          { from: 2, to: 1, label: "Token chunks" },
          { from: 1, to: 0, label: "event: delta (repeated)" },
          { from: 1, to: 0, label: "event: citation" },
          { from: 1, to: 0, label: "event: done with usage" },
        ],
      },
    ],
    keyPoints: [
      "Each SSE event is lines of field: value (event, data, id, retry) ending with a blank line.",
      "Return StreamingResponse(generator, media_type='text/event-stream') from FastAPI.",
      "EventSource only sends GET without custom headers, so read POST streams with fetch and a reader.",
      "Put JSON in the data field and use the event field to say what kind of message it is.",
      "Use WebSockets only when the client must also send messages during the stream.",
    ],
    terms: [
      { term: "SSE", meaning: "Server-sent events: a text format for one-way server-to-client streams over HTTP." },
      { term: "text/event-stream", meaning: "The content type that marks a response as an SSE stream." },
      { term: "StreamingResponse", meaning: "A FastAPI response that sends chunks from a generator as they are produced." },
      { term: "ReadableStream", meaning: "The browser object behind response.body that you read chunk by chunk." },
      { term: "Delta", meaning: "A small piece of new text added to the answer so far." },
    ],
    example: {
      lang: "python",
      code: "def sse(event: str, data: dict) -> str:\n    return f'event: {event}\\ndata: {json.dumps(data)}\\n\\n'\n\n@app.post('/chat/stream')\nasync def chat_stream(req: ChatRequest, user: User = Depends(current_user)):\n    async def events():\n        async for token in model.stream(req.question):\n            yield sse('delta', {'text': token})\n        yield sse('done', {'finish_reason': 'stop'})\n    return StreamingResponse(events(), media_type='text/event-stream',\n                             headers={'Cache-Control': 'no-cache'})",
      caption: "json.dumps escapes newlines, so each data field stays on one line.",
    },
    pitfalls: [
      "Forgetting the blank line after each event, so the client never sees an event end.",
      "Splitting incoming bytes on newlines without buffering, which breaks events split across chunks.",
      "Putting raw multi-line text in one data line; encode it as JSON or use several data lines.",
    ],
    check: [
      { q: "Why use fetch instead of EventSource for a chat endpoint?", a: "EventSource can only make GET requests without custom headers; a chat call needs a POST with a JSON body and often an Authorization header." },
      { q: "What marks the end of one SSE event?", a: "A blank line, so the event text ends with two newline characters." },
      { q: "When are WebSockets a better fit than SSE?", a: "When both sides must send messages at any time on the same connection, such as live collaboration or voice." },
    ],
  },

  "client-integration/streaming-cancellation": {
    summary:
      "Streams fail in ways normal requests do not: proxies buffer them, idle connections are closed, and users leave mid-answer. A healthy stream disables buffering, sends heartbeats during long pauses and measures time to first token. When the client goes away, the server should stop the model call too, and once the 200 status is sent, errors must travel as events.",
    visuals: [
      {
        type: "flow",
        title: "What happens when the user presses Stop",
        steps: [
          { label: "Browser aborts", detail: "AbortController.abort() closes the fetch" },
          { label: "Server sees disconnect", detail: "Generator is cancelled or next write fails" },
          { label: "Cleanup runs", detail: "finally block closes the upstream stream" },
          { label: "Model call stops", detail: "No more tokens billed" },
          { label: "Partial answer kept", detail: "Saved and marked as stopped" },
        ],
      },
    ],
    keyPoints: [
      "Turn off proxy buffering for streams, for example X-Accel-Buffering: no or proxy_buffering off in NGINX.",
      "Send an SSE comment line such as : ping every 15 seconds so idle timeouts do not close the stream.",
      "Measure time to first token separately from total duration; it is what users feel.",
      "Close the upstream model stream when the client disconnects, using try/finally.",
      "After headers are sent the status cannot change, so report late failures as an error event.",
    ],
    terms: [
      { term: "Proxy buffering", meaning: "A proxy collecting a response before passing it on, which hides streaming." },
      { term: "Time to first token (TTFT)", meaning: "Time from request to the first piece of generated text reaching the client." },
      { term: "Heartbeat", meaning: "A small message sent during silence to keep the connection open and show the server is alive." },
      { term: "AbortController", meaning: "A browser object whose abort() method cancels a fetch and its stream." },
      { term: "Cancellation propagation", meaning: "Passing a stop signal on from the client, through the API, to the model provider." },
    ],
    example: {
      lang: "python",
      code: "async def events(request: Request, question: str):\n    stream = await model.open_stream(question)\n    try:\n        async for token in stream:\n            if await request.is_disconnected():\n                break\n            yield sse('delta', {'text': token})\n        yield sse('done', {})\n    except ProviderError as e:\n        yield sse('error', {'code': e.code, 'retryable': e.retryable})\n    finally:\n        await stream.aclose()  # stop the upstream call either way",
      caption: "Cleanup runs whether the stream ends, fails or is cancelled.",
    },
    pitfalls: [
      "Testing only on localhost, then finding that the production proxy delivers the whole answer at once.",
      "Letting the model call run to the end after the user left, paying for tokens nobody reads.",
      "Raising HTTPException in the middle of a stream and expecting the client to see a 500.",
    ],
    check: [
      { q: "Why does a stream appear all at once behind some proxies?", a: "The proxy buffers the response before forwarding it; disable buffering for the streaming route." },
      { q: "What is an SSE heartbeat and why is it a comment?", a: "A line starting with a colon, such as : ping, that keeps the connection busy; clients ignore comments, so it never shows in the UI." },
      { q: "The model fails after 40 tokens. Can the API still return 502?", a: "No. The 200 status and headers were already sent, so send an error event and let the client show a partial answer with a retry option." },
    ],
  },
};

export default explainers;
