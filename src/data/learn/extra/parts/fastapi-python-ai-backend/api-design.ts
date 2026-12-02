import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "api-design/fastapi-schema-contracts": {
    plain: [
      "An API contract is a promise. It says: send me data in this shape and I will answer in that shape. Mobile apps, web pages and other services are written against that promise, so it needs to be clear and it must not change by surprise.",
      "FastAPI lets you write the promise in Python. You describe the data with Pydantic models, which are classes with typed fields like text: str or top_k: int. FastAPI reads the request, checks it against the model and gives your function clean Python objects. Bad input gets an automatic 422 error that names the field.",
      "Input arrives in three places. The path names one thing, like the 42 in /documents/42. The query string adds options, like ?status=ready&limit=20. The body carries the main data, usually JSON, for creating or changing something.",
      "Output deserves the same care. A response model lists exactly which fields the client gets. Even if your database row holds a tenant ID or a secret, only the declared fields are sent. For long lists you return one page at a time, never everything at once.",
    ],
    deepDive: [
      {
        heading: "Path, query and body: how FastAPI decides",
        body: "FastAPI sorts parameters by simple rules. A name that appears in the route path, such as {document_id}, is a path parameter. A plain type like str, int or bool that is not in the path becomes a query parameter. A Pydantic model becomes the JSON body. You can be explicit with Annotated and the Path, Query, Header and Body helpers, which also take constraints and descriptions for the docs.\n\nPath parameters should identify a resource and are always required. Query parameters are for optional filters, sorting and paging, and should have sensible defaults. The body is for the data being created or changed. Avoid GET requests with bodies; many proxies and clients drop them. Recent FastAPI versions can also group related query parameters into one Pydantic model, which keeps long filter lists tidy.",
        bullets: ["In the path: identifies one resource", "Simple type not in the path: query parameter", "Pydantic model: JSON body", "Annotated[int, Query(ge=1, le=100)] adds rules and docs"],
      },
      {
        heading: "Validating fields with Pydantic v2",
        body: "Most rules fit in Field: min_length and max_length for strings and lists, ge, gt, le and lt for numbers, pattern for regular expressions. Literal[\"asc\", \"desc\"] or an Enum restricts a value to a fixed set. When a rule needs code, add a method decorated with @field_validator(\"name\") and @classmethod; it receives the value and returns the cleaned value or raises ValueError. Rules that compare two fields, such as end date after start date, belong in a @model_validator(mode=\"after\").\n\nModel behaviour is set with model_config = ConfigDict(...). str_strip_whitespace=True trims strings; extra=\"forbid\" rejects unknown fields, which catches client typos but means old servers reject new client fields, so use it deliberately. Every failure becomes part of one 422 response listing each bad field with its location, so clients can show precise messages.",
        visual: {
          type: "compare",
          title: "Three places to put a validation rule",
          columns: [
            { title: "Field constraints", points: ["max_length=2000, ge=1, le=20", "No code to write", "Shown in OpenAPI", "First choice for simple limits"] },
            { title: "field_validator", points: ["Python code for one field", "Normalise or check format", "Raise ValueError to reject", "Runs after type parsing by default"] },
            { title: "model_validator", points: ["Sees the whole model", "Rules across fields", "mode=\"after\" gets the built model", "Use for start before end checks"] },
          ],
        },
      },
      {
        heading: "Filtering output with response models",
        body: "Give each resource a small family of models. DocumentCreate holds what clients may send. DocumentOut holds what clients may see. Internal data, such as an ORM row with tenant_id, storage_key and checksum, stays out of both. Declare the output with a return type annotation or response_model, and FastAPI validates the return value against it and drops undeclared fields.\n\nTo build an output model from an ORM object, set model_config = ConfigDict(from_attributes=True) and call DocumentOut.model_validate(row), or simply return the row and let FastAPI do it. response_model_exclude_unset=True leaves out fields that were never set, which suits partial updates. Keep one output model per resource where you can, so a document looks the same in a list, in a detail view and inside other responses.",
        bullets: ["Create model: what clients send", "Out model: what clients see", "Internal fields live only in the database layer", "from_attributes=True reads ORM objects"],
      },
      {
        heading: "Paginating list endpoints",
        body: "Any list that can grow must be paged, with a default page size and a hard maximum, for example limit defaulting to 20 with le=100. Offset pagination, ?limit=20&offset=40, is simple and lets users jump to page 3, but the database still walks past skipped rows, and items shift when rows are inserted, so users see duplicates or gaps.\n\nCursor pagination, also called keyset pagination, returns an opaque next_cursor that encodes the last row seen, such as its created_at and id. The next query asks for rows after that point using an index, so it stays fast on deep pages and stable while data changes. Always sort by a unique key, adding id as a tie-breaker. Wrap results in an envelope like {items: [...], next_cursor: \"...\"} so you can add fields later without breaking clients.",
      },
      {
        heading: "Keeping response schemas stable",
        body: "Once clients depend on a field, treat it as permanent. Safe changes are additive: a new optional response field, a new optional query parameter, a new endpoint. Breaking changes include renaming or removing a field, changing its type, making an optional input required, narrowing allowed values, or changing a status code.\n\nWhen you must break something, add a new version, for example /v2/questions, run both for a while, and mark the old route deprecated=True so OpenAPI shows it. A cheap safety net is a contract test: export /openapi.json in CI and compare it with a committed copy, so any change to the schema shows up in review. Clients should be tolerant readers too, ignoring fields they do not know.",
        bullets: ["Additive changes are safe", "Rename, remove or retype is breaking", "Version the path for breaking changes", "Snapshot openapi.json in CI"],
      },
    ],
    moreVisuals: [
      {
        type: "compare",
        title: "Offset versus cursor pagination",
        columns: [
          { title: "Offset (limit and offset)", points: ["Easy to build and to jump to page N", "Slower on deep pages", "Duplicates or gaps when data changes", "Fine for small admin lists"] },
          { title: "Cursor (keyset)", points: ["Opaque next_cursor from the last row", "Uses an index, fast at any depth", "Stable while rows are added", "Best for feeds, jobs and documents"] },
        ],
      },
      {
        type: "tree",
        title: "One resource, a family of models",
        root: "Document",
        children: [
          { label: "DocumentCreate (input)", children: ["title", "source_url"] },
          { label: "DocumentOut (output)", children: ["id", "title", "status", "created_at"] },
          { label: "Database row (internal)", children: ["tenant_id", "storage_key", "checksum", "plus every output field"] },
          { label: "DocumentPage (list)", children: ["items: list of DocumentOut", "next_cursor"] },
        ],
      },
    ],
    examples: [
      {
        title: "Internal fields never leave the server",
        explanation: "The handler returns a dict that, like a real database row, holds tenant_id and storage_key. Because the return type is DocumentOut, FastAPI keeps only id, title and status. Call GET /v1/documents/doc_1 and the JSON has exactly those three fields. Add a field to the dict later and it still will not leak; add it to DocumentOut and it appears on purpose.",
        code: {
          lang: "python",
          code: "from fastapi import FastAPI\nfrom pydantic import BaseModel\n\napp = FastAPI()\n\nclass DocumentOut(BaseModel):\n    id: str\n    title: str\n    status: str\n\n@app.get(\"/v1/documents/{document_id}\")\ndef get_document(document_id: str) -> DocumentOut:\n    row = {\"id\": document_id, \"title\": \"Refund policy\", \"status\": \"ready\",\n           \"tenant_id\": \"contoso\", \"storage_key\": \"s3://bucket/contoso/doc_1\"}\n    return DocumentOut.model_validate(row)",
        },
      },
      {
        title: "A cursor-paginated list",
        explanation: "The client asks for a page with limit and an optional cursor. The server returns items plus next_cursor, which is null on the last page. Here the cursor is simply the last ID, with rows sorted by ID. DOCS is an in-memory list of dicts and DocumentOut comes from the previous example. In production you would encode created_at and id and query an indexed column. limit is capped at 100 by the Query constraint, so limit=5000 gets a 422.",
        code: {
          lang: "python",
          code: "from typing import Annotated\nfrom fastapi import Query\nfrom pydantic import BaseModel\n\nclass DocumentPage(BaseModel):\n    items: list[DocumentOut]\n    next_cursor: str | None\n\n@app.get(\"/v1/documents\")\ndef list_documents(limit: Annotated[int, Query(ge=1, le=100)] = 20,\n                   cursor: str | None = None) -> DocumentPage:\n    rows = [r for r in sorted(DOCS, key=lambda r: r[\"id\"]) if cursor is None or r[\"id\"] > cursor]\n    page = rows[:limit]\n    nxt = page[-1][\"id\"] if len(rows) > limit else None\n    return DocumentPage(items=page, next_cursor=nxt)",
        },
      },
    ],
    cheatSheet: [
      "Path identifies, query filters and pages, body carries the data.",
      "Field(min_length=3, max_length=2000), Field(ge=1, le=20) for simple rules.",
      "@field_validator for one field, @model_validator(mode=\"after\") for cross-field rules.",
      "Return type or response_model filters out undeclared fields.",
      "ConfigDict(from_attributes=True) + Model.model_validate(orm_row) builds output from ORM objects.",
      "Cap page size: Annotated[int, Query(ge=1, le=100)] = 20.",
      "Prefer cursor pagination for growing lists; sort by a unique key.",
      "Additive changes are safe; rename, remove or retype needs a new version.",
    ],
    quiz: [
      {
        q: "In GET /v1/documents/{document_id}?status=ready, where does status come from?",
        options: ["The path", "The query string", "The body", "A header"],
        answer: 1,
        why: "status is after the question mark, so it is a query parameter.",
      },
      {
        q: "Which change to a response model is normally safe for existing clients?",
        options: ["Renaming title to name", "Changing id from string to integer", "Adding an optional summary field", "Removing created_at"],
        answer: 2,
        why: "Adding an optional field is additive; clients ignore fields they do not know.",
      },
      {
        q: "Your rule is that end_date must be after start_date. Where should it go?",
        options: ["A model_validator", "Field(max_length=...)", "A path parameter", "The response model"],
        answer: 0,
        why: "Rules that compare fields need the whole model, which model_validator provides.",
      },
      {
        q: "Why is cursor pagination better than offset for a fast-growing job list?",
        options: ["It needs no database index", "It lets users jump to any page number", "It returns all rows at once", "It stays fast on deep pages and stable as rows are added"],
        answer: 3,
        why: "Keyset queries seek from the last row using an index instead of skipping rows.",
      },
      {
        q: "A handler returns an ORM object that has a password_hash attribute. How do you make sure it is never sent?",
        options: ["Delete the column", "Declare an output model without that field", "Use a GET instead of POST", "Set status_code=200"],
        answer: 1,
        why: "The response model only sends fields it declares.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a QuestionIn model: text is 3 to 2000 characters, top_k is an integer from 1 to 20 with default 5, and language is either en or de with default en.",
        hint: "Use Field for the limits and Literal for the fixed choices.",
        solution: "from typing import Literal\nfrom pydantic import BaseModel, Field\n\nclass QuestionIn(BaseModel):\n    text: str = Field(min_length=3, max_length=2000)\n    top_k: int = Field(default=5, ge=1, le=20)\n    language: Literal[\"en\", \"de\"] = \"en\"",
      },
      {
        level: "medium",
        task: "Add a field_validator to QuestionIn that trims the text and rejects it if it is only whitespace. Then send {\"text\": \"   \"} and check the 422 response names the text field.",
        hint: "Validators are class methods that return the cleaned value or raise ValueError.",
        solution: "from pydantic import field_validator\n\nclass QuestionIn(BaseModel):\n    text: str = Field(min_length=3, max_length=2000)\n\n    @field_validator(\"text\")\n    @classmethod\n    def not_blank(cls, v: str) -> str:\n        v = v.strip()\n        if not v:\n            raise ValueError(\"text must not be blank\")\n        return v",
      },
      {
        level: "hard",
        task: "Write a CI check that fails when the API schema changes without review: export app.openapi() to JSON and compare it with a committed tests/openapi.snapshot.json.",
        hint: "Sort keys when dumping so the comparison is stable. Update the snapshot on purpose when a change is intended.",
        solution: "import json\nfrom pathlib import Path\nfrom app.main import app\n\nSNAPSHOT = Path(\"tests/openapi.snapshot.json\")\n\ndef test_openapi_unchanged():\n    current = json.dumps(app.openapi(), indent=2, sort_keys=True)\n    assert current == SNAPSHOT.read_text(), (\n        \"OpenAPI changed. Review it, then refresh the snapshot.\"\n    )",
      },
    ],
    faq: [
      {
        q: "Why does FastAPI return 422 and not 400 for bad input?",
        a: "422 means the request was readable but its content failed validation. You can switch to 400 with a custom RequestValidationError handler, but keep one choice across the whole API.",
      },
      {
        q: "Should I use the same Pydantic model for input and output?",
        a: "Usually not. Separate models stop clients from setting server-owned fields like id or status and stop internal fields from leaking out.",
      },
      {
        q: "Should my API reject unknown fields?",
        a: "extra=\"forbid\" catches typos, but it also rejects newer clients that send fields an older server does not know. Many public APIs ignore unknown input fields and forbid only on sensitive endpoints.",
      },
      {
        q: "Is offset pagination ever fine?",
        a: "Yes, for small lists that rarely change, such as an admin table of a few hundred rows. For feeds, logs, jobs and documents, prefer cursors.",
      },
    ],
  },

  "api-design/fastapi-dependencies": {
    plain: [
      "A small FastAPI app can live in one file. A real service quickly grows: document routes, question routes, health checks, admin tools. APIRouter lets you put each group in its own file and plug it into the main app with a shared prefix like /v1/documents.",
      "Most routes need things: settings, a database session, an HTTP client, the current user. Instead of creating them inside each route, you declare them as dependencies with Depends. FastAPI calls the dependency function and passes the result in. This is called dependency injection.",
      "Settings, such as a database URL or an API key, come from environment variables. A settings class from pydantic-settings reads them once, checks their types and refuses to start if something required is missing. That is much safer than finding out at 2 a.m. when the first request fails.",
      "Some things are expensive to create, like a pool of database connections. You make them once when the app starts and close them when it stops. FastAPI's lifespan function is the place for that. And because routes only ask for dependencies, tests can swap in fakes easily.",
    ],
    deepDive: [
      {
        heading: "Splitting routes with APIRouter",
        body: "Create one router per area in its own module: router = APIRouter(prefix=\"/v1/documents\", tags=[\"documents\"]). Add routes to it exactly as you would to the app, then mount it in main.py with app.include_router(documents.router). The prefix keeps paths consistent, tags group routes in /docs, and router-level dependencies run for every route in that router, which is ideal for authentication on a whole area.\n\nYou can also pass a prefix and dependencies to include_router, which helps when one router is mounted twice, for example under /v1 and /v2 during a migration. Keep routers thin: they parse input, call a service, and shape the output. Business logic lives in plain service classes that do not import FastAPI, so you can reuse and test them anywhere.",
        bullets: ["APIRouter(prefix=..., tags=[...], dependencies=[...])", "app.include_router(router)", "Router-level dependencies guard a whole area", "Keep routers thin, services plain"],
      },
      {
        heading: "Depends in practice",
        body: "A dependency is any callable: a function, an async function or a class. FastAPI inspects its parameters too, so a dependency can take query parameters, headers or other dependencies. Within one request each dependency runs once and its result is reused, so get_settings asked for by three dependencies is called a single time.\n\nA dependency that uses yield can clean up after the request: open a database session, yield it, and close it after the response work is done. Write the type once with Annotated and reuse it: SessionDep = Annotated[AsyncSession, Depends(get_session)] lets every route write session: SessionDep. Dependencies are also how you express policy, for example a require_role(\"admin\") factory that returns a dependency checking the current user.",
        bullets: ["Function, async function or class", "Results cached once per request", "yield for setup and cleanup", "Annotated aliases keep signatures short"],
      },
      {
        heading: "Loading settings from the environment",
        body: "Install pydantic-settings and define class Settings(BaseSettings) with typed fields: database_url: str, model_timeout_s: float = 30.0, provider_api_key: SecretStr. Set model_config = SettingsConfigDict(env_prefix=\"APP_\", env_file=\".env\") and the class reads APP_DATABASE_URL and friends from the environment, falling back to a local .env file during development.\n\nWrap creation in a function decorated with @lru_cache so it is built once, and expose it as a dependency. If a required variable is missing or has the wrong type, a validation error is raised the first time settings load; call get_settings() in lifespan so that happens at startup. SecretStr hides the value in logs and reprs; call get_secret_value() only where the key is used. Never commit .env files; in production inject variables from a secret manager.",
      },
      {
        heading: "Startup and shutdown with lifespan",
        body: "The lifespan function is an async context manager passed to FastAPI(lifespan=lifespan). Code before yield runs once per worker process, before the first request: load settings, create the HTTP client, create the database engine, warm caches. Code after yield runs on shutdown: close clients, dispose of the engine, flush telemetry.\n\nStore the shared objects on app.state, or yield a dict of state that Starlette exposes on request.state, and read them through small dependencies. On shutdown Uvicorn first stops accepting new connections and lets in-flight requests finish, bounded by --timeout-graceful-shutdown if you set it, and then the lifespan exit code runs. Each Uvicorn worker is its own process, so each one runs lifespan and gets its own pool; size pools with that in mind.",
        visual: {
          type: "sequence",
          title: "Lifespan of one worker process",
          actors: ["Uvicorn", "Lifespan", "Shared resources", "Routes"],
          messages: [
            { from: 0, to: 1, label: "Startup: enter lifespan" },
            { from: 1, to: 2, label: "Load settings, open HTTP client and DB pool" },
            { from: 1, to: 0, label: "yield: ready for traffic" },
            { from: 3, to: 2, label: "Requests borrow client and sessions via dependencies" },
            { from: 0, to: 1, label: "Shutdown: in-flight requests done, exit lifespan" },
            { from: 1, to: 2, label: "aclose client, dispose engine" },
          ],
        },
      },
      {
        heading: "Swapping dependencies in tests",
        body: "Because routes never build their own clients, a test can replace any dependency: app.dependency_overrides[get_model_provider] = lambda: FakeProvider(). Every route that depends on get_model_provider, directly or through another dependency, now gets the fake. Clear the overrides after each test, for example with app.dependency_overrides.clear() in a fixture, so tests do not leak into each other.\n\nUse TestClient as a context manager, with TestClient(app) as client, to run the lifespan, so startup and shutdown code is tested too. When lifespan opens real connections you do not want in unit tests, have it read settings that point at local services, or keep lifespan small and override the dependencies that hand out those resources.",
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Dependency graph for POST /v1/questions",
        root: "ask_question route",
        children: [
          { label: "get_current_user", children: ["reads Authorization header", "get_settings for issuer and audience"] },
          { label: "get_session", children: ["session from the pool on app.state", "closed after the response"] },
          { label: "get_model_provider", children: ["get_http_client from app.state", "get_settings for model name and timeout"] },
          { label: "get_settings", children: ["built once with lru_cache", "shared by every branch in this request"] },
        ],
      },
    ],
    examples: [
      {
        title: "Typed settings with a cached dependency",
        explanation: "Settings reads APP_DATABASE_URL, APP_PROVIDER_API_KEY and an optional APP_MODEL_TIMEOUT_S. Start the app without APP_DATABASE_URL and it stops with a validation error naming the missing field, which is the evidence you want: bad config fails fast. Routes receive settings through the SettingsDep alias, and a test can override get_settings with different values.",
        code: {
          lang: "python",
          code: "from functools import lru_cache\nfrom typing import Annotated\nfrom fastapi import Depends\nfrom pydantic import SecretStr\nfrom pydantic_settings import BaseSettings, SettingsConfigDict\n\nclass Settings(BaseSettings):\n    model_config = SettingsConfigDict(env_prefix=\"APP_\", env_file=\".env\")\n    database_url: str\n    provider_api_key: SecretStr\n    model_timeout_s: float = 30.0\n@lru_cache\ndef get_settings() -> Settings:\n    return Settings()\nSettingsDep = Annotated[Settings, Depends(get_settings)]",
        },
      },
      {
        title: "A database pool opened at startup, one session per request",
        explanation: "The engine owns the connection pool and is created once in lifespan, then disposed on shutdown. get_session is a yield dependency: each request gets its own session from the pool, and the async with block closes it afterwards even if the route raised. pool_size and max_overflow bound how many connections one worker can open. The persistence module builds on this.",
        code: {
          lang: "python",
          code: "from contextlib import asynccontextmanager\nfrom fastapi import FastAPI, Request\nfrom sqlalchemy.ext.asyncio import async_sessionmaker, create_async_engine\n\n@asynccontextmanager\nasync def lifespan(app: FastAPI):\n    engine = create_async_engine(get_settings().database_url, pool_size=5, max_overflow=5)\n    app.state.sessions = async_sessionmaker(engine, expire_on_commit=False)\n    yield\n    await engine.dispose()\n\nasync def get_session(request: Request):\n    async with request.app.state.sessions() as session:\n        yield session",
        },
      },
    ],
    cheatSheet: [
      "router = APIRouter(prefix=\"/v1/documents\", tags=[\"documents\"]); app.include_router(router).",
      "def route(x: Annotated[T, Depends(get_x)]) or x: T = Depends(get_x).",
      "Dependencies run once per request; yield dependencies clean up afterwards.",
      "pydantic-settings: BaseSettings + SettingsConfigDict(env_prefix=\"APP_\", env_file=\".env\").",
      "@lru_cache on get_settings builds settings once; SecretStr hides keys in logs.",
      "FastAPI(lifespan=lifespan): open before yield, close after yield.",
      "One pool per worker process: total connections = workers x (pool_size + max_overflow).",
      "app.dependency_overrides[dep] = fake; clear it after each test.",
    ],
    quiz: [
      {
        q: "Three dependencies in one request each depend on get_settings. How many times is it called in that request?",
        options: ["Three times", "Once", "Never, settings are global", "Once per router"],
        answer: 1,
        why: "FastAPI caches each dependency's result for the duration of a request by default.",
      },
      {
        q: "Where should a shared httpx.AsyncClient be closed?",
        options: ["At the end of every route", "In a middleware", "After yield in the lifespan function", "It never needs closing"],
        answer: 2,
        why: "Code after yield in lifespan runs once at shutdown, which is where shared clients are closed.",
      },
      {
        q: "You run 4 Uvicorn workers, each with pool_size=5 and max_overflow=5. What is the maximum number of database connections?",
        options: ["40", "10", "20", "5"],
        answer: 0,
        why: "Each worker process has its own pool of up to 10 connections, so 4 x 10 = 40.",
      },
      {
        q: "What is the cleanest way to give routes a fake model provider in a test?",
        options: ["Edit the route code", "Set an environment variable at runtime", "Monkeypatch the httpx module", "Set app.dependency_overrides[get_model_provider]"],
        answer: 3,
        why: "Overrides swap a dependency for every route that uses it without changing the routes.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Move a GET /v1/documents route from main.py into app/routes/documents.py using an APIRouter with prefix /v1/documents and tag documents, and include it in the app.",
        hint: "The route path inside the router becomes \"\" or \"/\" because the prefix supplies /v1/documents.",
        solution: "# app/routes/documents.py\nfrom fastapi import APIRouter\nrouter = APIRouter(prefix=\"/v1/documents\", tags=[\"documents\"])\n\n@router.get(\"\")\ndef list_documents() -> list[dict]:\n    return []\n# app/main.py\nfrom fastapi import FastAPI\nfrom app.routes import documents\napp = FastAPI()\napp.include_router(documents.router)",
      },
      {
        level: "medium",
        task: "Write a dependency require_api_key that reads the X-API-Key header, compares it with a key from settings, and raises 401 if it does not match. Apply it to a whole router.",
        hint: "Use Header for the parameter and secrets.compare_digest for a constant-time comparison.",
        solution: "import secrets\nfrom typing import Annotated\nfrom fastapi import APIRouter, Depends, Header, HTTPException\n\ndef require_api_key(settings: SettingsDep, x_api_key: Annotated[str, Header()] = \"\") -> None:\n    expected = settings.provider_api_key.get_secret_value()\n    if not secrets.compare_digest(x_api_key, expected):\n        raise HTTPException(401, \"Invalid API key\")\n\nrouter = APIRouter(prefix=\"/v1/admin\", dependencies=[Depends(require_api_key)])",
      },
      {
        level: "hard",
        task: "Write a pytest test that runs the app's lifespan, overrides get_model_provider with a fake that always answers stub, calls POST /v1/questions and checks the answer. Make sure the override is removed afterwards.",
        hint: "Use TestClient as a context manager to run lifespan, and try and finally to remove the override.",
        solution: "from fastapi.testclient import TestClient\nfrom app.main import app, get_model_provider\nclass FakeProvider:\n    async def complete(self, prompt: str) -> str: return \"stub\"\ndef test_ask_uses_fake():\n    app.dependency_overrides[get_model_provider] = lambda: FakeProvider()\n    try:\n        with TestClient(app) as client:  # runs lifespan\n            r = client.post(\"/v1/questions\", json={\"text\": \"What is the refund policy?\"})\n        assert r.status_code == 200 and r.json()[\"answer\"] == \"stub\"\n    finally:\n        app.dependency_overrides.clear()",
      },
    ],
    faq: [
      {
        q: "Is @app.on_event(\"startup\") still OK?",
        a: "It is deprecated. Use the lifespan parameter instead; once you set lifespan, on_event startup and shutdown handlers are not called.",
      },
      {
        q: "Should I put the database session on app.state?",
        a: "No. Put the engine or session factory on app.state, and create one session per request in a yield dependency. Sessions are not safe to share between concurrent requests.",
      },
      {
        q: "Do I need a dependency injection library?",
        a: "Usually not. FastAPI's Depends covers per-request wiring, and lifespan covers process-wide resources. Plain constructor arguments handle the rest inside services.",
      },
      {
        q: "Should .env files be used in production?",
        a: "Avoid it. Use .env for local development only, keep it out of Git, and inject real values as environment variables from your platform's secret manager.",
      },
    ],
  },

  "api-design/fastapi-errors": {
    plain: [
      "Things go wrong in every API: bad input, missing permissions, a slow model provider, a bug. Clients cannot avoid errors, but they can handle them well if every error looks the same and means one clear thing.",
      "The status code is the first signal. Codes in the 400s mean the client should change something, like fixing a field or logging in. Codes in the 500s mean the server or something behind it failed, and trying again later might work.",
      "The body gives detail. Pick one JSON shape for every error, with a short title, the status, a stable code a program can check, and a request ID. Never put stack traces, SQL or secret values in it. Those go into your logs, where only your team can see them.",
      "A request ID is a unique label for each request. You send it back in a header and write it in every log line. When a user reports a problem and quotes the ID, you can find exactly what happened in seconds.",
    ],
    deepDive: [
      {
        heading: "Picking the right status code",
        body: "Start with who can fix the problem. Malformed JSON is 400; well-formed data that breaks rules is 422 in FastAPI. A body that is too big is 413, and the wrong media type is 415. Missing or invalid credentials are 401, which should include a WWW-Authenticate header; valid credentials without permission are 403. For a resource that belongs to another tenant, answer 404 so you do not confirm it exists.\n\nState problems get 409 Conflict, for example asking a question on a document that is still processing. Quotas and rate limits get 429 with a Retry-After header. On the server side, 500 means a bug, 502 means an upstream such as the model provider returned something unusable, 503 means you are overloaded or in maintenance, and 504 means an upstream timed out. Accurate codes let clients, proxies and dashboards react correctly without parsing text.",
        bullets: ["401 needs WWW-Authenticate", "404 instead of 403 across tenants", "409 for state conflicts", "429 and 503 with Retry-After", "502 bad upstream reply, 504 upstream timeout"],
      },
      {
        heading: "Shaping validation errors",
        body: "By default FastAPI answers invalid input with 422 and a body like {\"detail\": [{\"type\": \"missing\", \"loc\": [\"body\", \"text\"], \"msg\": \"Field required\", \"input\": ...}]}. That is useful, but it does not match the rest of your errors, and the input field echoes what the client sent, which may include a password or personal data.\n\nRegister a handler for RequestValidationError to reshape it. Build a list from exc.errors() with the field path joined from loc, the error type as a stable code, and the message, and leave out input. Return it inside your standard error body with status 422. Clients can now highlight the exact fields, and every error your API returns, validation or not, has the same top-level shape.",
      },
      {
        heading: "Mapping exceptions to safe messages",
        body: "Inside services, raise your own exceptions that describe what happened in domain terms: DocumentNotFound, DocumentNotReady, QuotaExceeded, ProviderTimeout. Services should not know about HTTP. At the edge, register one exception handler per type that turns it into a status code and a safe body. HTTPException remains fine for simple cases directly in routes.\n\nAnything you did not plan for is a bug. Catch it at the outermost layer, log the full stack trace with the request ID, and send a generic 500 body: Internal error, plus the request ID. Never forward a provider's raw error text or a database message to clients; it can leak table names, prompts or keys, and it changes whenever the provider changes. Translate upstream failures into your own stable codes such as model_timeout or model_unavailable.",
        visual: {
          type: "flow",
          title: "From an exception to a safe response",
          steps: [
            { label: "Exception raised", detail: "In a route, dependency or service" },
            { label: "Known domain error?", detail: "Its handler picks status and stable code" },
            { label: "Unknown error?", detail: "Log stack trace with request ID" },
            { label: "Build body", detail: "Title, status, code, request ID; no internals" },
            { label: "Send response", detail: "With X-Request-ID header" },
          ],
        },
      },
      {
        heading: "Request IDs on every response",
        body: "Add middleware that runs first for every request. If a trusted proxy already sent an X-Request-ID, reuse it so the ID follows the request across services; otherwise generate a UUID. Check incoming IDs for a sane length and character set, because clients can send anything. Store the ID in a contextvar so every log line in that request can include it, and set it as a response header.\n\nThere is one trap. An unhandled exception escapes through call_next in HTTP middleware, and a 500 produced by a catch-all handler is built outside your middleware, so the header can go missing exactly when you need it. Wrap call_next in try and except inside the middleware, log the error there, and build the 500 response yourself. Then put the same ID in error bodies, for example as instance or request_id.",
      },
      {
        heading: "Stable operation IDs and compatibility",
        body: "Every route in OpenAPI has an operationId. FastAPI generates it from the function name, path and method, giving names like get_document_v1_documents__document_id__get. Client generators turn these into method names, so renaming a Python function or moving a route silently renames methods in every generated client.\n\nSet IDs on purpose. Pass operation_id=\"getDocument\" on a route, or give FastAPI a generate_unique_id_function that builds IDs from the router tag and function name. Then guard them: a test that lists all operation IDs and compares them with a committed file catches accidental changes. The same compatibility rules apply to errors: keep status codes and code values for existing failures, add new codes rather than reusing old ones, and document each code clients may receive.",
        bullets: ["Default IDs depend on function name and path", "operation_id=... per route", "generate_unique_id_function for the whole app", "Test that IDs and error codes do not drift"],
      },
    ],
    moreVisuals: [
      {
        type: "sequence",
        title: "Tracing a failed request with its ID",
        actors: ["Client", "Request ID middleware", "Route and service", "Logs"],
        messages: [
          { from: 0, to: 1, label: "POST /v1/questions" },
          { from: 1, to: 2, label: "Assign request_id req_8f2c and call route" },
          { from: 2, to: 1, label: "Unexpected exception raised" },
          { from: 1, to: 3, label: "Log stack trace with request_id req_8f2c" },
          { from: 1, to: 0, label: "500 problem body and X-Request-ID: req_8f2c" },
          { from: 0, to: 3, label: "Support searches logs for req_8f2c" },
        ],
      },
    ],
    examples: [
      {
        title: "Validation errors as problem details",
        explanation: "This handler replaces FastAPI's default 422 body. Send {\"text\": \"\"} to a route that needs text with min_length=3 and the response has Content-Type application/problem+json, status 422, code validation_failed and an errors list such as {\"field\": \"body.text\", \"code\": \"string_too_short\"}. The client's input is not echoed back.",
        code: {
          lang: "python",
          code: "from fastapi import FastAPI, Request\nfrom fastapi.exceptions import RequestValidationError\nfrom fastapi.responses import JSONResponse\n\napp = FastAPI()\n\n@app.exception_handler(RequestValidationError)\nasync def on_validation(request: Request, exc: RequestValidationError) -> JSONResponse:\n    errors = [{\"field\": \".\".join(str(p) for p in e[\"loc\"]), \"code\": e[\"type\"], \"message\": e[\"msg\"]}\n              for e in exc.errors()]\n    return JSONResponse(status_code=422, media_type=\"application/problem+json\", content={\n        \"type\": \"https://example.com/errors/validation\", \"title\": \"Invalid request\",\n        \"status\": 422, \"code\": \"validation_failed\", \"errors\": errors})",
        },
      },
      {
        title: "Request ID middleware that survives crashes",
        explanation: "Every response, including an unexpected 500, carries X-Request-ID, and the stack trace is logged with the same ID. To test it, add a route that raises RuntimeError and call it with curl -i: you should see status 500, a generic body with request_id, the header, and one log line with the traceback and that ID. In production, also validate an incoming ID's length and characters.",
        code: {
          lang: "python",
          code: "import logging, uuid\nfrom fastapi import FastAPI, Request\nfrom fastapi.responses import JSONResponse\napp = FastAPI()\nlog = logging.getLogger(\"api\")\n@app.middleware(\"http\")\nasync def request_id(request: Request, call_next):\n    rid = request.headers.get(\"x-request-id\") or str(uuid.uuid4())\n    try:\n        response = await call_next(request)\n    except Exception:\n        log.exception(\"unhandled error request_id=%s\", rid)\n        response = JSONResponse({\"title\": \"Internal error\", \"status\": 500, \"request_id\": rid}, status_code=500)\n    response.headers[\"X-Request-ID\"] = rid\n    return response",
        },
      },
    ],
    cheatSheet: [
      "4xx: client can fix it. 5xx: server or upstream failed; retry may help.",
      "401 not authenticated, 403 not allowed, 404 for other tenants' resources.",
      "429 and 503 should include Retry-After.",
      "502 bad upstream reply, 504 upstream timed out.",
      "One error shape everywhere, e.g. RFC 9457: type, title, status, detail, instance + code.",
      "@app.exception_handler(RequestValidationError) reshapes 422s; drop the echoed input.",
      "Log stack traces with the request ID; send clients only a generic message.",
      "Pin operation IDs with operation_id=... or generate_unique_id_function.",
    ],
    quiz: [
      {
        q: "The model provider took too long and your gateway gave up waiting. Which status fits best?",
        options: ["500 Internal Server Error", "422 Unprocessable", "504 Gateway Timeout", "408 Request Timeout"],
        answer: 2,
        why: "504 means an upstream the server depends on did not answer in time.",
      },
      {
        q: "Why should a validation error handler usually drop the input field?",
        options: ["It may contain passwords or personal data", "It makes responses slower", "OpenAPI does not allow it", "Clients cannot parse it"],
        answer: 0,
        why: "The default error echoes what the client sent, which can include sensitive values.",
      },
      {
        q: "What should clients match on to handle a specific error in code?",
        options: ["The human-readable message", "The order of fields", "The length of the body", "A stable code field and the status"],
        answer: 3,
        why: "Messages change for readability; stable codes are part of the contract.",
      },
      {
        q: "What happens to generated clients if you rename a route function and rely on default operation IDs?",
        options: ["Nothing changes", "Their method names change, breaking callers", "The route returns 404", "OpenAPI stops being served"],
        answer: 1,
        why: "Default IDs include the function name, and generators use IDs as method names.",
      },
      {
        q: "A logged-in user from tenant fabrikam requests a document that belongs to contoso. What is the safest response?",
        options: ["404 Not Found", "403 Forbidden with the owner name", "200 with an empty body", "500 Internal Server Error"],
        answer: 0,
        why: "404 does not confirm that another tenant's document exists.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Choose a status code for each case: a missing bearer token; text longer than the limit; a document still processing; a user over their daily quota; an unexpected KeyError in a route.",
        hint: "Ask who can fix each problem and whether retrying later could help.",
        solution: "Missing bearer token: 401 with WWW-Authenticate\nText longer than the limit: 422\nDocument still processing: 409 Conflict\nOver daily quota: 429 with Retry-After\nUnexpected KeyError: 500 with a generic body and request ID",
      },
      {
        level: "medium",
        task: "Create a DocumentNotFound exception raised by a service, and a handler that returns a 404 problem details body with code document_not_found and the document ID in detail.",
        hint: "Store the ID on the exception so the handler can use it.",
        solution: "class DocumentNotFound(Exception):\n    def __init__(self, document_id: str):\n        self.document_id = document_id\n\n@app.exception_handler(DocumentNotFound)\nasync def on_not_found(request: Request, exc: DocumentNotFound) -> JSONResponse:\n    return JSONResponse(status_code=404, media_type=\"application/problem+json\", content={\n        \"type\": \"https://example.com/errors/not-found\", \"title\": \"Document not found\",\n        \"status\": 404, \"code\": \"document_not_found\", \"detail\": f\"No document {exc.document_id}\"})",
      },
      {
        level: "hard",
        task: "Make operation IDs come from the router tag plus the function name, then add a test that fails if any operation ID changes compared with a committed tests/operation_ids.json.",
        hint: "generate_unique_id_function receives an APIRoute; app.openapi() returns paths with operations inside.",
        solution: "import json\nfrom pathlib import Path\nfrom fastapi.routing import APIRoute\n\ndef route_id(route: APIRoute) -> str:\n    return f\"{route.tags[0]}-{route.name}\" if route.tags else route.name\napp = FastAPI(generate_unique_id_function=route_id)\n\ndef test_operation_ids_stable():\n    ops = app.openapi()[\"paths\"].values()\n    ids = sorted(op[\"operationId\"] for path in ops for op in path.values())\n    assert ids == json.loads(Path(\"tests/operation_ids.json\").read_text())",
      },
    ],
    faq: [
      {
        q: "Should I use RFC 9457 problem details?",
        a: "It is a good default because it is a published standard with a known media type, application/problem+json. What matters most is using one shape everywhere and adding a stable code field.",
      },
      {
        q: "Should I return 200 with success: false?",
        a: "No. Use real status codes so clients, proxies, retries and monitoring can tell success from failure without reading the body.",
      },
      {
        q: "Can I send the exception message to the client in development?",
        a: "You can show more detail behind a debug setting that is off by default, but never enable it in production. Logs are the right place for details.",
      },
      {
        q: "Where should the request ID come from?",
        a: "Reuse one set by your own proxy or gateway if present, after checking its format; otherwise generate a UUID in the first middleware.",
      },
    ],
  },
};

export default extra;
