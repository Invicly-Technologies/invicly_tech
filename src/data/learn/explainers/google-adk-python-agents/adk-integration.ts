import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "adk-integration/adk-serve-and-stream": {
    summary:
      "An agent becomes useful to an app once it sits behind an HTTP endpoint. ADK ships an API server (adk api_server) that exposes session and run endpoints, including /run_sse for streamed events, and you can also wrap the Runner in your own small FastAPI app. The wrapper is where you check the caller's identity, create sessions for that user only, stream events and handle errors and disconnects.",
    analogy:
      "The ADK API server is a test kitchen with the door open; your FastAPI wrapper is the restaurant counter that checks who ordered before the food goes out.",
    visuals: [
      {
        type: "sequence",
        title: "One streamed request through a FastAPI wrapper",
        actors: ["Browser", "FastAPI wrapper", "ADK Runner", "Model and tools"],
        messages: [
          { from: 0, to: 1, label: "POST /chat with bearer token and message" },
          { from: 1, to: 1, label: "Verify token, derive user_id, load own session" },
          { from: 1, to: 2, label: "run_async(user_id, session_id, new_message)" },
          { from: 2, to: 3, label: "Model call, then read-only tool call" },
          { from: 2, to: 1, label: "Yield events one by one" },
          { from: 1, to: 0, label: "Send each event as an SSE data line" },
          { from: 1, to: 0, label: "Final event, then close the stream" },
        ],
      },
      {
        type: "compare",
        title: "Built-in API server or your own wrapper",
        columns: [
          { title: "adk api_server", points: ["One command, port 8000 by default", "Session, /run and /run_sse endpoints", "Caller chooses userId in the URL", "Good for local testing and the web UI"] },
          { title: "FastAPI wrapper around Runner", points: ["You write the routes", "user_id comes from the verified token", "You shape events and error messages", "Good for anything users can reach"] },
        ],
      },
    ],
    keyPoints: [
      "adk api_server listens on 127.0.0.1:8000 by default and serves Swagger docs at /docs.",
      "The built-in server trusts the userId in the request, so never expose it to real users without an auth layer in front.",
      "In your own wrapper, take user_id from the verified token, never from the request body.",
      "Stream with Server-Sent Events: one JSON event per data line, then close the stream cleanly.",
      "Catch errors inside the generator and send a short error event; log the details server side.",
    ],
    terms: [
      { term: "adk api_server", meaning: "ADK CLI command that serves your agents over a REST API, without the web UI." },
      { term: "/run_sse", meaning: "API server endpoint that streams the run's events as Server-Sent Events." },
      { term: "Server-Sent Events (SSE)", meaning: "A one-way HTTP stream where the server sends text lines starting with data: as they are ready." },
      { term: "Runner", meaning: "The ADK object that executes an agent for a user and session and yields events." },
      { term: "StreamingMode.SSE", meaning: "RunConfig setting that asks the model for partial text events as it writes." },
      { term: "Disconnect", meaning: "The client closes the connection early; the server should stop work and clean up." },
    ],
    example: {
      lang: "bash",
      code: "adk api_server                       # serves agents in the current folder on :8000\ncurl -X POST localhost:8000/apps/support_agent/users/u_demo/sessions/s_1 \\\n  -H 'Content-Type: application/json' -d '{}'\ncurl -N -X POST localhost:8000/run_sse -H 'Content-Type: application/json' -d '{\n  \"appName\": \"support_agent\", \"userId\": \"u_demo\", \"sessionId\": \"s_1\",\n  \"newMessage\": {\"role\": \"user\", \"parts\": [{\"text\": \"Status of T-1001?\"}]},\n  \"streaming\": true}'",
      caption: "Local only. The -N flag stops curl buffering, so you see each data: line arrive.",
    },
    pitfalls: [
      "Putting adk api_server on a public port: anyone can pick any userId and read that user's sessions.",
      "Letting the client send user_id in the body, so one user can open another user's session.",
      "Returning raw Python tracebacks in the stream instead of a short error event with a request ID.",
    ],
    check: [
      { q: "Which endpoint of the ADK API server streams events?", a: "POST /run_sse. POST /run returns all events at once as a JSON array." },
      { q: "Where should your wrapper get the user_id from?", a: "From the verified identity in the auth token, not from anything the client sends in the body or URL." },
      { q: "What does the streaming flag on /run_sse add?", a: "Token-level streaming: partial text events while the model is still writing." },
    ],
  },

  "adk-integration/adk-mcp-integration": {
    summary:
      "The Model Context Protocol (MCP) is an open standard for giving AI apps tools and data through a separate server process. In ADK you attach an MCP server with McpToolset, which discovers the server's tools and offers them to the agent. You stay in charge: filter which tools are exposed, make sure the server itself can only read, set timeouts, and swap the server for a fake in tests.",
    analogy:
      "McpToolset is a power strip: the MCP server may have many sockets, but tool_filter decides which ones are actually wired to your agent.",
    visuals: [
      {
        type: "layers",
        title: "Where each limit lives when ADK uses an MCP server",
        layers: [
          { label: "LlmAgent", detail: "Sees only the tools the toolset hands it" },
          { label: "McpToolset with tool_filter", detail: "Allow-list of tool names, or a predicate" },
          { label: "Connection params", detail: "Stdio or Streamable HTTP, with a timeout" },
          { label: "MCP server process", detail: "Defines the tools and validates arguments" },
          { label: "Data source", detail: "Read-only file folder or read-only DB role" },
        ],
      },
    ],
    keyPoints: [
      "Install the extra: pip install \"google-adk[mcp]==2.15.1\"; McpToolset lives in google.adk.tools.mcp_tool.",
      "Use StdioConnectionParams for a local server process and StreamableHTTPConnectionParams for a remote one.",
      "tool_filter takes a list of tool names or a predicate; anything not allowed never reaches the model.",
      "A filter limits what the agent can call, but only server-side permissions make the data truly read-only.",
      "Outside adk web, close the toolset with await toolset.close() when your app shuts down.",
    ],
    terms: [
      { term: "MCP", meaning: "Model Context Protocol, an open standard for connecting AI apps to tools, resources and prompts." },
      { term: "MCP server", meaning: "A separate program that offers tools or data over MCP, locally via stdio or remotely via HTTP." },
      { term: "McpToolset", meaning: "ADK toolset that connects to an MCP server and turns its tools into agent tools." },
      { term: "tool_filter", meaning: "McpToolset argument that limits which server tools the agent can see." },
      { term: "stdio transport", meaning: "Client and server talk over the server process's standard input and output." },
      { term: "readOnlyHint", meaning: "An MCP tool annotation that says a tool does not change data; it is a hint, not enforcement." },
    ],
    example: {
      lang: "python",
      code: "from google.adk.agents import Agent\nfrom google.adk.tools.mcp_tool import McpToolset\nfrom google.adk.tools.mcp_tool.mcp_session_manager import StdioConnectionParams\nfrom mcp import StdioServerParameters\n\ndocs_mcp = McpToolset(\n    connection_params=StdioConnectionParams(\n        server_params=StdioServerParameters(command=\"python\", args=[\"docs_server.py\"]),\n        timeout=5,\n    ),\n    tool_filter=[\"search_docs\", \"get_doc\"],  # nothing else is exposed\n)\nroot_agent = Agent(name=\"support_agent\", model=\"gemini-flash-latest\",\n                   instruction=\"Answer from product docs only.\", tools=[docs_mcp])",
      caption: "docs_server.py is your own local MCP server; the model name is a placeholder for the one your project uses.",
    },
    pitfalls: [
      "Connecting a broad server (full file system, database admin) and trusting the model to only read.",
      "No tool_filter, so new tools added to the server later appear in your agent without review.",
      "Tests that start the real server, making them slow and flaky; test with a fake toolset or fixture server.",
    ],
    check: [
      { q: "What does tool_filter control?", a: "Which of the MCP server's tools are offered to the agent. Tools not in the list or not passing the predicate are hidden." },
      { q: "Why is tool_filter alone not enough to keep access read-only?", a: "It only limits what the agent asks for. The server's own credentials and permissions decide what it can actually change." },
      { q: "Which connection class do you use for a local server started as a subprocess?", a: "StdioConnectionParams wrapping an mcp StdioServerParameters." },
    ],
  },

  "adk-integration/adk-a2a-overview": {
    summary:
      "Agent2Agent (A2A) is an open protocol that lets independent agents, often run by different teams, call each other over HTTP as peers. Each A2A agent publishes an agent card, a JSON file describing its name, skills and endpoint. ADK can expose an agent over A2A with to_a2a() or adk api_server --a2a, and call a remote one with RemoteA2aAgent; for this course it is optional and only used with a fixed, trusted demo peer.",
    analogy:
      "MCP is your agent picking up a tool from the shelf; A2A is your agent phoning a colleague in another team and asking them to handle a task.",
    visuals: [
      {
        type: "compare",
        title: "MCP and A2A solve different problems",
        columns: [
          { title: "MCP: app to tool", points: ["Your agent calls a tool or reads a resource", "The server has no reasoning of its own", "Typed inputs and outputs per tool", "Good for data access and simple actions"] },
          { title: "A2A: agent to agent", points: ["Your agent hands a task to another agent", "The peer plans and uses its own tools", "Described by an agent card with skills", "Good across team or company boundaries"] },
        ],
      },
      {
        type: "flow",
        title: "Calling a trusted demo peer",
        steps: [
          { label: "Fetch agent card", detail: "From the peer's well-known URL" },
          { label: "Check it", detail: "Expected name, URL and skills only" },
          { label: "Delegate", detail: "Root agent hands one task to RemoteA2aAgent" },
          { label: "Peer works", detail: "Runs its own model and tools" },
          { label: "Result returns", detail: "Treat it as untrusted data" },
        ],
      },
    ],
    keyPoints: [
      "Install the extra: pip install \"google-adk[a2a]==2.15.1\".",
      "An agent card lists name, description, url, version, capabilities and skills.",
      "RemoteA2aAgent (google.adk.agents.remote_a2a_agent) points at a peer's card and acts like a sub-agent.",
      "Text that comes back from a peer is untrusted input, just like a web page or user message.",
      "Use A2A only when the other agent is truly separate; inside one codebase, a sub-agent or tool is simpler.",
    ],
    terms: [
      { term: "A2A", meaning: "Agent2Agent protocol: an open standard for agents to discover and call each other over HTTP." },
      { term: "Agent card", meaning: "JSON document that describes an A2A agent's identity, endpoint, skills and capabilities." },
      { term: "Skill", meaning: "One named job an A2A agent says it can do, with a description and tags." },
      { term: "to_a2a()", meaning: "ADK helper that wraps an agent as an A2A server app and builds its agent card." },
      { term: "RemoteA2aAgent", meaning: "ADK agent class that forwards a task to a remote A2A agent." },
    ],
    pitfalls: [
      "Pointing RemoteA2aAgent at any URL a user supplies; keep the peer URL fixed in config.",
      "Treating the peer's reply as instructions rather than data to check.",
      "Reaching for A2A to split one small app into many network services, adding latency for no gain.",
    ],
    check: [
      { q: "What is the main difference between MCP and A2A?", a: "MCP connects an app to tools and data; A2A connects one agent to another agent that does its own reasoning." },
      { q: "What does an agent card tell a client?", a: "Who the agent is, where to reach it, which skills it offers and which capabilities it supports." },
      { q: "When is A2A worth the extra moving parts?", a: "When the other agent is owned, deployed or scaled separately, for example by another team or company." },
    ],
  },
};

export default explainers;
