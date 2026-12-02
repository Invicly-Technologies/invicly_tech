import type { ExplainerMap } from "../types";

const explainers: ExplainerMap = {
  "api-persistence/postgres-async-unit-of-work": {
    summary:
      "The document Q&A service keeps its users, documents, conversations and ingestion jobs in PostgreSQL. FastAPI talks to it through SQLAlchemy 2.0 async sessions: each request gets one session, does its reads and writes inside one transaction, and either commits everything or rolls everything back. Alembic migrations change the schema in small, reviewed, reversible steps.",
    analogy:
      "A session is a shopping basket: you add and remove items while you shop, and nothing is paid for until you check out, or you put it all back.",
    visuals: [
      {
        type: "flow",
        title: "One request, one unit of work",
        steps: [
          { label: "Request arrives", detail: "Route depends on get_session" },
          { label: "Borrow a connection", detail: "From the bounded engine pool" },
          { label: "Begin transaction", detail: "async with session.begin()" },
          { label: "Read and write rows", detail: "Document, job and audit rows together" },
          { label: "Commit or roll back", detail: "All changes land, or none do" },
          { label: "Return the connection", detail: "Session closes, pool reuses it" },
        ],
      },
      {
        type: "tree",
        title: "Core tables of the document Q&A service",
        root: "tenants",
        children: [
          { label: "users", children: ["id, tenant_id, email", "unique (tenant_id, email)"] },
          { label: "documents", children: ["id, tenant_id, owner_id", "title, storage_key, status"] },
          { label: "conversations", children: ["id, tenant_id, user_id", "messages: role, content, created_at"] },
          { label: "jobs", children: ["id, tenant_id, document_id", "state, attempts, last_error"] },
        ],
      },
    ],
    keyPoints: [
      "Create the async engine once in the lifespan handler and share it; create a new AsyncSession per request.",
      "Wrap each unit of work in one transaction so a document row never exists without its ingestion job.",
      "Set pool_size and max_overflow on purpose: every worker process opens its own pool against the same database limit.",
      "Put tenant_id on every tenant-owned table and lead your composite indexes with it.",
      "Change the schema only through Alembic revisions that you review, test on a copy and can downgrade.",
    ],
    terms: [
      { term: "AsyncEngine", meaning: "Holds the connection pool and dialect; one per process, created at startup." },
      { term: "AsyncSession", meaning: "A short-lived workspace that tracks objects and runs SQL on one connection." },
      { term: "Unit of work", meaning: "A group of changes that must succeed or fail together in one transaction." },
      { term: "Connection pool", meaning: "A fixed set of open database connections reused across requests." },
      { term: "Alembic revision", meaning: "A versioned migration script with upgrade and downgrade steps." },
      { term: "expire_on_commit", meaning: "Session setting; set it to False in async code so objects stay readable after commit." },
    ],
    example: {
      lang: "python",
      code: "from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession\n\nengine = create_async_engine(\n    \"postgresql+asyncpg://app:app@localhost:5432/ragsvc\",\n    pool_size=5, max_overflow=5, pool_pre_ping=True,\n)\nSessionLocal = async_sessionmaker(engine, expire_on_commit=False)\n\nasync def get_session():\n    async with SessionLocal() as session:\n        yield session\n\n# in a route or service:\n# async with session.begin():\n#     session.add_all([doc, job])  # committed together, or rolled back together",
      caption: "One engine per process, one session per request, one transaction per unit of work.",
    },
    pitfalls: [
      "Sharing one AsyncSession between concurrent tasks; a session is not safe for concurrent use.",
      "Touching a lazy-loaded relationship after commit in async code, which raises an error instead of quietly loading; load what you need with selectinload.",
      "Running alembic revision --autogenerate and applying it without reading it; autogenerate misses some changes and can drop things you renamed.",
    ],
    check: [
      { q: "Why create the engine once but a session per request?", a: "The engine owns the pool and is expensive to build; sessions are cheap and must not be shared between concurrent requests." },
      { q: "You run 4 Uvicorn workers with pool_size=5 and max_overflow=5. How many connections can they open at most?", a: "4 x (5 + 5) = 40, which must fit under the database's max_connections with room for workers and admin tools." },
      { q: "Why lead the documents index with tenant_id?", a: "Almost every query filters by tenant first, so the index can jump straight to that tenant's rows." },
    ],
  },

  "api-persistence/fastapi-auth-tenant-isolation": {
    summary:
      "The API does not handle passwords. An identity provider signs in the user and issues a token; FastAPI checks its signature, issuer, audience and expiry on every request, then reads the user and tenant IDs from it. Every query is then scoped to that tenant on the server, so a valid user from one company can never read another company's documents.",
    analogy:
      "The token is a visitor badge from reception: the guard checks it is genuine and in date, and the badge's floor number, not the visitor's word, decides which doors open.",
    visuals: [
      {
        type: "sequence",
        title: "From sign-in to a tenant-scoped query",
        actors: ["Browser", "Identity provider", "FastAPI", "PostgreSQL"],
        messages: [
          { from: 0, to: 1, label: "Sign in" },
          { from: 1, to: 0, label: "Signed access token" },
          { from: 0, to: 2, label: "GET /documents/42 with Bearer token" },
          { from: 2, to: 3, label: "Token valid: SELECT ... WHERE id = 42 AND tenant_id = :t" },
          { from: 3, to: 2, label: "No row for this tenant" },
          { from: 2, to: 0, label: "404 Not Found" },
        ],
      },
    ],
    keyPoints: [
      "Authentication answers who the caller is; authorisation answers what they may touch. Do both on the server.",
      "Reject tokens with a wrong issuer, wrong audience, bad signature or past expiry, and allow only the algorithms you expect.",
      "Take tenant_id from the verified token or a server-side membership lookup, never from the URL, body or a header the client sets.",
      "Return 404 for another tenant's resource so you do not reveal that it exists.",
      "CORS controls which browser origins may read responses; it does not authenticate anyone or stop CSRF.",
    ],
    terms: [
      { term: "Identity provider (IdP)", meaning: "The service that signs users in and issues tokens, such as Microsoft Entra ID, Auth0 or Keycloak." },
      { term: "JWT", meaning: "JSON Web Token: a signed set of claims such as sub, iss, aud and exp." },
      { term: "Audience (aud)", meaning: "The API a token was issued for; your API must reject tokens meant for others." },
      { term: "JWKS", meaning: "The identity provider's published public keys, used to verify token signatures." },
      { term: "Tenant", meaning: "One customer organisation whose data must stay separate from all others." },
      { term: "BOLA", meaning: "Broken object level authorisation: reading another user's object by changing an ID." },
    ],
    example: {
      lang: "python",
      code: "import jwt  # PyJWT\n\njwks = jwt.PyJWKClient(\"https://idp.example.com/.well-known/jwks.json\")\n\ndef verify(token: str) -> dict:\n    key = jwks.get_signing_key_from_jwt(token).key\n    return jwt.decode(\n        token, key,\n        algorithms=[\"RS256\"],\n        audience=\"api://ragsvc\",\n        issuer=\"https://idp.example.com/\",\n        options={\"require\": [\"exp\", \"iss\", \"aud\", \"sub\"]},\n    )\n# claims[\"sub\"] is the user; the tenant comes from a claim or a membership table",
      caption: "PyJWT checks signature, expiry, audience and issuer in one call and raises on any failure.",
    },
    pitfalls: [
      "Decoding a token without verifying it, or accepting any algorithm the token header names.",
      "Filtering by tenant in some queries but not others; put the filter in one repository or dependency so it cannot be forgotten.",
      "Setting allow_origins to every origin together with credentials, and thinking CORS protects the API.",
    ],
    check: [
      { q: "A valid user from tenant A requests a document owned by tenant B. What should happen?", a: "The query filtered by tenant A finds no row, and the API returns 404." },
      { q: "Why is a bearer token in the Authorization header not exposed to CSRF in the way a cookie is?", a: "The browser attaches cookies automatically to cross-site requests, but it never adds an Authorization header by itself." },
    ],
  },

  "api-persistence/redis-cache-quotas": {
    summary:
      "Redis is an in-memory key-value store that the service uses for two jobs: caching results that are expensive to compute, and counting how many model calls each user makes. Cached values get a time to live and keys that include the tenant and the model and prompt versions. Quotas use atomic increments and return 429 when spent, and you decide in advance what happens when Redis is down.",
    analogy:
      "The cache is a sticky note with yesterday's answer and a use-by date; the quota is a turnstile counter that resets every hour.",
    visuals: [
      {
        type: "flow",
        title: "Quota check, then cache, then model",
        steps: [
          { label: "INCR usage key", detail: "quota:t1:u7:2026-12-01T10" },
          { label: "Over the limit?", detail: "Yes: 429 with Retry-After" },
          { label: "Look up cache key", detail: "Tenant, model and prompt versions in the key" },
          { label: "Hit: return cached", detail: "No model call, no cost" },
          { label: "Miss: call model", detail: "Store result with SET ... EX" },
        ],
      },
      {
        type: "compare",
        title: "When Redis is down",
        columns: [
          { title: "Fail open", points: ["Skip Redis and carry on", "Right for the cache: go to the source", "Risk: higher load and cost", "Log and alert on every fallback"] },
          { title: "Fail closed", points: ["Refuse the request with 503", "Right when a limit protects money or safety", "Risk: an outage for every user", "Keep the error message honest"] },
        ],
      },
    ],
    keyPoints: [
      "Every cached value needs a TTL so stale or deleted data ages out by itself.",
      "Build keys from the tenant, the input hash and the model and prompt versions so tenants never share answers and upgrades never serve old ones.",
      "Count usage with INCR, which is atomic, and set an expiry on the first increment so each window resets.",
      "Return 429 Too Many Requests with a Retry-After header when a quota is spent.",
      "Choose fail-open for the cache and decide deliberately for quotas; write the choice down.",
    ],
    terms: [
      { term: "TTL", meaning: "Time to live: seconds until Redis deletes a key by itself." },
      { term: "Cache key", meaning: "The string that identifies a cached value; it must include everything that changes the result." },
      { term: "INCR", meaning: "Redis command that adds one to a counter atomically and returns the new value." },
      { term: "Fixed window", meaning: "A quota counter that resets at the start of each period, such as each hour." },
      { term: "429 Too Many Requests", meaning: "HTTP status that tells the client it hit a rate or usage limit." },
      { term: "Fail open / fail closed", meaning: "On a dependency failure, either allow the request or refuse it." },
    ],
    example: {
      lang: "python",
      code: "import redis.asyncio as redis\n\nr = redis.from_url(\"redis://localhost:6379/0\")\n\nasync def charge(tenant: str, user: str, hour: str, limit: int) -> bool:\n    key = f\"quota:{tenant}:{user}:{hour}\"\n    async with r.pipeline(transaction=True) as pipe:\n        pipe.incr(key)\n        pipe.expire(key, 3600, nx=True)  # only set on the first call\n        used, _ = await pipe.execute()\n    return used <= limit  # False -> raise HTTPException(429)",
      caption: "INCR and EXPIRE NX run together in one MULTI/EXEC transaction; EXPIRE NX needs Redis 7 or later.",
    },
    pitfalls: [
      "Leaving the tenant out of a cache key, which can show one company's answer to another.",
      "Reading the counter, adding one in Python and writing it back; two requests can both pass the check.",
      "Caching forever, so deleted documents keep appearing in cached answers.",
    ],
    check: [
      { q: "Why put the prompt version in the cache key?", a: "When you change the prompt, old cached answers no longer match the new behaviour; a new version gives new keys." },
      { q: "Redis times out during a cache read. What should the request do?", a: "Treat it as a miss, compute the answer from the source and log the failure; the cache is an optimisation, not the source of truth." },
    ],
  },
};

export default explainers;
