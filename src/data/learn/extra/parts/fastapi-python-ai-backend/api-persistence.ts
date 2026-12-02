import type { ExtraMap } from "../../types";

const extra: ExtraMap = {
  "api-persistence/postgres-async-unit-of-work": {
    plain: [
      "Until now the document Q&A service forgot everything when it restarted. A database fixes that. PostgreSQL stores rows in tables, keeps them safe on disk and lets many requests read and write at the same time without corrupting each other. We need four kinds of rows: users, documents, conversations and ingestion jobs.",
      "Python talks to PostgreSQL through a driver. For async FastAPI code we use asyncpg as the driver and SQLAlchemy 2.0 on top of it. SQLAlchemy lets you describe tables as Python classes and write queries with Python objects, while still showing you the SQL it runs.",
      "Opening a database connection is slow, so the app keeps a small set of open connections called a pool. Each request borrows one connection through a session, does its work and hands it back. If all connections are busy, the next request waits for a free one rather than opening more.",
      "A transaction groups changes so they all happen or none do. When a user uploads a file, we create a document row and a job row. If saving the job fails, we do not want an orphaned document, so both writes sit in one transaction. That group of changes is called a unit of work.",
      "Tables change as the product grows. Alembic is a migration tool: each change to the schema is a small Python script with an upgrade step and a downgrade step, stored in Git. Every environment runs the same scripts in the same order, so the schema never drifts.",
    ],
    deepDive: [
      {
        heading: "Modelling the core tables",
        body: "Start with the questions the API must answer: list my documents, show this job, continue this conversation. Each table gets a UUID primary key so IDs are hard to guess and safe to generate before the insert. Every tenant-owned table carries tenant_id, even when it could be reached through a join, because the API filters by tenant on every query and a direct column keeps that filter simple and indexable.\n\nUse SQLAlchemy 2.0 typed models: a DeclarativeBase subclass, Mapped[...] annotations and mapped_column(). Store status values such as queued, running, done and failed as text with a CHECK constraint or a PostgreSQL enum, and add created_at and updated_at columns with server defaults. Keep large data out of rows: the file lives in object storage and the row holds its storage_key.",
        bullets: [
          "UUID primary keys, generated in Python or with gen_random_uuid()",
          "tenant_id NOT NULL on every tenant-owned table",
          "Foreign keys with ON DELETE rules you chose on purpose",
          "Unique (tenant_id, email) rather than a global unique email",
          "File bytes in object storage, only the key in PostgreSQL",
        ],
      },
      {
        heading: "One session per request, one transaction per unit of work",
        body: "Create the engine in the lifespan handler and dispose of it on shutdown with await engine.dispose(). Create an async_sessionmaker with expire_on_commit=False. Without that setting, every attribute of an object is expired after commit, and reading one later would need another query, which async code cannot do implicitly and so raises an error.\n\nA dependency with yield opens a session for the request and closes it afterwards. Inside the route or a service function, wrap the writes in async with session.begin(). If the block finishes, SQLAlchemy commits; if any exception escapes, it rolls back. Commit before you return the response, so a client never sees 201 Created for a row that later failed to commit. Never share a session across concurrent tasks, such as several coroutines started with asyncio.gather; give each its own session.",
        visual: {
          type: "sequence",
          title: "Upload creates a document and a job atomically",
          actors: ["Client", "Route", "AsyncSession", "PostgreSQL"],
          messages: [
            { from: 0, to: 1, label: "POST /documents" },
            { from: 1, to: 2, label: "session.begin()" },
            { from: 2, to: 3, label: "BEGIN" },
            { from: 1, to: 2, label: "add(document), add(job)" },
            { from: 2, to: 3, label: "INSERT documents; INSERT jobs" },
            { from: 2, to: 3, label: "COMMIT (or ROLLBACK on error)" },
            { from: 1, to: 0, label: "202 with job_id, only after COMMIT" },
          ],
        },
      },
      {
        heading: "Sizing the connection pool",
        body: "SQLAlchemy's default pool keeps up to pool_size connections open (default 5) and may open max_overflow extra ones under load (default 10). When all are in use, a request waits up to pool_timeout seconds (default 30) and then fails. Each Uvicorn worker process has its own pool, and so does each ingestion worker, so the real total is processes times (pool_size plus max_overflow).\n\nPostgreSQL's max_connections defaults to 100, and some is reserved for superusers and tools. Add up every process before you choose numbers. A smaller pool with a short pool_timeout, such as 5 seconds, often behaves better than a big one: requests fail fast with a clear error instead of piling up. Set pool_pre_ping=True so a connection dropped by a restart or firewall is replaced before use. On managed databases with a connection pooler in front, such as PgBouncer, follow that pooler's guidance on prepared statements.",
        bullets: [
          "Total connections = processes x (pool_size + max_overflow)",
          "Keep the total well under max_connections",
          "Short pool_timeout makes overload visible quickly",
          "pool_pre_ping replaces dead connections",
        ],
      },
      {
        heading: "Indexes that match your queries",
        body: "An index is a sorted copy of some columns that lets PostgreSQL find rows without scanning the whole table. The service's common queries are list documents for a tenant, newest first, and find queued jobs. Matching indexes are (tenant_id, created_at DESC) on documents and a partial index on jobs (state) WHERE state = 'queued'. Foreign key columns are not indexed automatically in PostgreSQL, so add indexes on columns such as conversation_id in messages when you join or delete by them.\n\nCheck your guess with EXPLAIN ANALYZE on realistic data. If you see Seq Scan on a large table for a selective query, the index is missing or does not match the filter order. Each index slows writes a little and takes disk, so add the ones your queries use, not every column.",
      },
      {
        heading: "Alembic migrations you can trust",
        body: "Run alembic init -t async migrations to get an env.py that works with an async engine. Point target_metadata at your Base.metadata so alembic revision --autogenerate -m \"add jobs table\" can compare models with the live schema and draft a script. Always read the draft: autogenerate cannot detect a column rename (it sees a drop and an add), and it does not notice every change to constraints or server defaults.\n\nApply with alembic upgrade head and step back with alembic downgrade -1. On a busy table, prefer additive steps: add a nullable column, backfill in batches, then add NOT NULL in a later release. Build large indexes with CREATE INDEX CONCURRENTLY, which cannot run inside a transaction; in Alembic, wrap it in op.get_context().autocommit_block() and pass postgresql_concurrently=True to op.create_index. Run migrations as a separate release step, not from every app instance at startup.",
        bullets: [
          "alembic init -t async migrations",
          "alembic revision --autogenerate -m \"message\"",
          "alembic upgrade head, alembic downgrade -1",
          "alembic current and alembic history to see where you are",
        ],
      },
    ],
    moreVisuals: [
      {
        type: "layers",
        title: "Where each database concern lives",
        layers: [
          { label: "Route", detail: "Validates input, calls a service" },
          { label: "Service", detail: "Owns the transaction boundary" },
          { label: "Repository", detail: "Queries, always filtered by tenant" },
          { label: "AsyncSession", detail: "Tracks objects, one per request" },
          { label: "AsyncEngine and pool", detail: "One per process, created in lifespan" },
          { label: "PostgreSQL", detail: "Schema owned by Alembic revisions" },
        ],
      },
    ],
    examples: [
      {
        title: "Run PostgreSQL locally and apply the first migration",
        explanation: "Prerequisites: Docker, Python 3.11 or newer, and a venv with sqlalchemy, asyncpg and alembic installed. Step 1: start PostgreSQL in a container with a throwaway password. Step 2: create the Alembic folder with the async template and set sqlalchemy.url in alembic.ini to the same URL. Step 3: generate a revision from your models, read it, then upgrade. Evidence: psql lists the tables and alembic current prints the revision ID marked head. Cleanup: alembic downgrade base removes the tables, and docker rm -f ragsvc-db removes the database.",
        code: {
          lang: "bash",
          code: "docker run -d --name ragsvc-db -e POSTGRES_USER=app -e POSTGRES_PASSWORD=app \\\n  -e POSTGRES_DB=ragsvc -p 5432:5432 postgres:16\nalembic init -t async migrations\n# set sqlalchemy.url = postgresql+asyncpg://app:app@localhost:5432/ragsvc\nalembic revision --autogenerate -m \"core tables\"\nalembic upgrade head\nalembic current\ndocker exec -it ragsvc-db psql -U app -d ragsvc -c \"\\dt\"\n# cleanup\nalembic downgrade base && docker rm -f ragsvc-db",
        },
      },
      {
        title: "Create a document and its job in one transaction",
        explanation: "The upload endpoint must never leave a document without a job. Step 1: the route gets a session from the dependency. Step 2: inside session.begin(), it adds both rows. Step 3: if the job insert fails, for example because of a constraint, the exception leaves the block and SQLAlchemy rolls back the document too. Step 4: only after the commit does the route return 202 with the job ID. Test it by forcing a failure, such as an invalid state value, and confirming that no document row was left behind.",
        code: {
          lang: "python",
          code: "@router.post(\"/documents\", status_code=202)\nasync def create_document(\n    body: DocumentIn,\n    user: User = Depends(current_user),\n    session: AsyncSession = Depends(get_session),\n):\n    doc = Document(tenant_id=user.tenant_id, owner_id=user.id, title=body.title)\n    job = Job(tenant_id=user.tenant_id, document=doc, state=\"queued\")\n    async with session.begin():\n        session.add_all([doc, job])\n    return {\"document_id\": doc.id, \"job_id\": job.id}",
        },
      },
    ],
    cheatSheet: [
      "Driver URL: postgresql+asyncpg://user:pass@host:5432/db",
      "async_sessionmaker(engine, expire_on_commit=False) for async code",
      "async with session.begin(): commits on success, rolls back on exception",
      "Pool defaults: pool_size=5, max_overflow=10, pool_timeout=30 seconds",
      "Connections = processes x (pool_size + max_overflow); keep under max_connections",
      "Use selectinload() for relationships; lazy loading raises in async code",
      "alembic revision --autogenerate -m \"msg\" drafts; you still review it",
      "CREATE INDEX CONCURRENTLY cannot run inside a transaction block",
    ],
    quiz: [
      {
        q: "Why set expire_on_commit=False on an async session factory?",
        options: [
          "It makes commits faster by skipping the flush",
          "Objects stay readable after commit without an implicit refresh query that async code cannot run",
          "It turns off transactions entirely",
          "It is required for Alembic to work",
        ],
        answer: 1,
        why: "Expired attributes trigger a lazy refresh on access, which async SQLAlchemy cannot do implicitly, so it raises.",
      },
      {
        q: "Three API processes and two worker processes each use pool_size=5 and max_overflow=5. What is the maximum number of connections?",
        options: ["10", "25", "30", "50"],
        answer: 3,
        why: "Five processes times (5 + 5) connections each is 50.",
      },
      {
        q: "Which query does an index on documents (tenant_id, created_at DESC) help most?",
        options: [
          "Find all documents with a title containing a word",
          "Count documents across every tenant",
          "List one tenant's newest documents",
          "Find documents by owner_id alone",
        ],
        answer: 2,
        why: "The index is ordered by tenant first, then newest first, which matches that query exactly.",
      },
      {
        q: "You renamed a model attribute from name to title. What will alembic revision --autogenerate most likely produce?",
        options: [
          "A drop of name and an add of title, which loses data if applied unchanged",
          "A clean ALTER TABLE ... RENAME COLUMN",
          "Nothing, because renames are ignored",
          "An error that stops the revision",
        ],
        answer: 0,
        why: "Autogenerate cannot tell a rename from a drop plus an add, so you must edit the script to use alter_column.",
      },
      {
        q: "Inside async with session.begin(), the second insert raises an IntegrityError. What happens to the first insert?",
        options: [
          "It is committed because it ran first",
          "It stays pending until the next request",
          "It is committed only if autoflush is on",
          "It is rolled back with the rest of the transaction",
        ],
        answer: 3,
        why: "The context manager rolls back the whole transaction when an exception leaves the block.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a get_session dependency and a GET /documents route that lists the current tenant's documents, newest first, limited to 20.",
        hint: "Use select(Document).where(...).order_by(...).limit(20) and await session.scalars(...).",
        solution: "async def get_session():\n    async with SessionLocal() as session:\n        yield session\n\n@router.get(\"/documents\")\nasync def list_documents(user=Depends(current_user), session=Depends(get_session)):\n    stmt = (select(Document)\n            .where(Document.tenant_id == user.tenant_id)\n            .order_by(Document.created_at.desc())\n            .limit(20))\n    return (await session.scalars(stmt)).all()",
      },
      {
        level: "medium",
        task: "Your database allows 100 connections and reserves 10 for admin. You run 4 API processes and 3 workers. Choose pool_size and max_overflow, and set a pool_timeout that makes overload visible.",
        hint: "Divide the usable connections by the number of processes, then split into steady and burst.",
        solution: "Usable: 100 - 10 = 90 connections\nProcesses: 4 + 3 = 7, so at most 12 each (84 total)\nChoose pool_size=8, max_overflow=4 per process\nTotal: 7 x 12 = 84, leaving 6 spare\npool_timeout=5 so a starved request fails in 5 s\nAlert on pool timeouts instead of raising the numbers blindly",
      },
      {
        level: "hard",
        task: "Write an Alembic migration that adds a partial index on jobs (created_at) for queued jobs without locking the table against writes.",
        hint: "CONCURRENTLY cannot run in a transaction; Alembic has an autocommit block for that.",
        solution: "def upgrade():\n    with op.get_context().autocommit_block():\n        op.create_index(\n            \"ix_jobs_queued_created\", \"jobs\", [\"created_at\"],\n            postgresql_where=sa.text(\"state = 'queued'\"),\n            postgresql_concurrently=True,\n        )\n\ndef downgrade():\n    with op.get_context().autocommit_block():\n        op.drop_index(\"ix_jobs_queued_created\", table_name=\"jobs\",\n                      postgresql_concurrently=True)",
      },
    ],
    faq: [
      {
        q: "Should I use SQLAlchemy, SQLModel or raw asyncpg?",
        a: "SQLAlchemy 2.0 gives typed models, transactions and Alembic migrations in one well-documented stack, which is why this path uses it. SQLModel builds on SQLAlchemy and Pydantic. Raw asyncpg is fastest but you write and maintain all SQL and migrations yourself.",
      },
      {
        q: "Why do I get MissingGreenlet errors?",
        a: "Something tried to run SQL implicitly, usually a lazy-loaded relationship or an expired attribute accessed after commit. Load relationships up front with selectinload, or set expire_on_commit=False.",
      },
      {
        q: "Should the app run alembic upgrade head when it starts?",
        a: "Not when several instances start at once, because they race each other. Run migrations once as a release step before the new version receives traffic, and keep the previous version compatible with the new schema.",
      },
      {
        q: "Can I use SQLite for local development instead?",
        a: "You can for quick experiments, but the course relies on PostgreSQL features such as partial indexes, SKIP LOCKED and pgvector. Run PostgreSQL in Docker locally so tests match production.",
      },
    ],
  },

  "api-persistence/fastapi-auth-tenant-isolation": {
    plain: [
      "Authentication means proving who you are. Authorisation means deciding what you are allowed to do. The document Q&A service needs both: it must know which user is calling, and it must make sure that user only sees their own company's documents.",
      "We do not build a login system ourselves. Storing passwords, resetting them and adding multi-factor sign-in is hard to get right. Instead, an identity provider such as Microsoft Entra ID, Auth0 or Keycloak signs the user in and gives the browser a token. Keycloak runs free in Docker, so you can practise without a paid account.",
      "The token is a JWT, a small signed document listing facts called claims: who the user is, who issued the token, which API it is for and when it expires. FastAPI checks the signature with the provider's public key and checks those claims. If anything is wrong, the request gets 401 Unauthorized.",
      "Each customer organisation is a tenant. After the token is verified, the server knows the user and tenant. Every database query then adds tenant_id = the caller's tenant. The client never chooses the tenant; the server does. This stops a user from reading another company's data simply by changing an ID in the URL.",
    ],
    deepDive: [
      {
        heading: "What a token check must verify",
        body: "A JWT has three parts: a header, a payload of claims and a signature. Anyone can read the payload, so it proves nothing until you verify the signature with the identity provider's public key. Fetch the keys from its JWKS URL, cache them and pick the key whose kid matches the token header.\n\nThen check the claims. iss must equal your provider's exact issuer URL. aud must contain your API's identifier, so a token issued for another app is rejected. exp must be in the future, allowing a small leeway of a few seconds for clock skew. Allow only the algorithm you expect, such as RS256, so an attacker cannot switch the token to a weaker one. PyJWT does all of this in jwt.decode when you pass key, algorithms, audience and issuer. Its PyJWKClient fetches keys synchronously, so in an async app fetch and cache them at startup or call it through a thread.",
        bullets: [
          "Signature: matches a current key from the JWKS",
          "iss: exactly your provider's issuer",
          "aud: your API, not another app",
          "exp and nbf: valid now, with small leeway",
          "alg: only the algorithms you allow",
        ],
      },
      {
        heading: "From claims to a user and a tenant",
        body: "After verification, build a small CurrentUser object in a dependency: user ID from sub, tenant ID from a tenant claim or from a membership table keyed by sub, and roles or scopes for coarse permissions. Routes depend on current_user instead of reading the token themselves, so the rules live in one place.\n\nIf a user can belong to several tenants, the client may say which one it wants, but the server must confirm membership before using it. A tenant ID that only comes from a header the client controls is a request, not a fact. Treat the user's own database row as the source for things that can change quickly, such as being suspended, because a token stays valid until it expires.",
        visual: {
          type: "flow",
          title: "Dependency chain for an authorised request",
          steps: [
            { label: "HTTPBearer", detail: "Reads the Authorization header" },
            { label: "verify_token", detail: "Signature and claims, else 401" },
            { label: "current_user", detail: "sub, tenant, roles; membership check" },
            { label: "require_scope", detail: "Missing permission, else 403" },
            { label: "Repository", detail: "Every query filtered by tenant_id" },
          ],
        },
      },
      {
        heading: "Enforce ownership on the server, every time",
        body: "Broken object level authorisation is first in the OWASP API Security Top 10 for good reason: an API that loads /documents/{id} without checking the owner leaks data to anyone who guesses IDs. UUIDs make guessing harder but are not a control.\n\nPut the tenant filter where it cannot be skipped: a repository class created with the caller's tenant, whose every method adds the filter. For defence in depth, PostgreSQL row-level security can enforce the same rule in the database. You enable it on a table, add a policy such as tenant_id = current_setting('app.tenant_id')::uuid, and set that value per transaction with set_config('app.tenant_id', ..., true). Remember that table owners bypass policies unless you use FORCE ROW LEVEL SECURITY, so the app should connect as a separate, non-owner role.",
      },
      {
        heading: "CORS, cookies and CSRF are different problems",
        body: "CORS is a browser rule. It decides whether JavaScript on one origin may read a response from another origin. It does not stop the request reaching your API, and tools like curl ignore it completely. In FastAPI you configure it with CORSMiddleware and a list of exact allowed origins. Never pair allow_credentials=True with a wildcard origin: Starlette then echoes any origin back, so every site gets credentialed access.\n\nCSRF is a different attack. A hostile site makes the victim's browser send a request that automatically carries the victim's cookies. If your API reads the token from an Authorization header, the browser never attaches it on its own, so classic CSRF does not apply. If you store the session in a cookie, set HttpOnly, Secure and SameSite=Lax or Strict, and add a CSRF token or check the Origin header on state-changing requests.",
        visual: {
          type: "compare",
          title: "Bearer header versus session cookie",
          columns: [
            { title: "Bearer token in header", points: ["Client code attaches it", "Not sent automatically, so classic CSRF does not apply", "Exposed if an XSS bug can read it", "Needs CORS for cross-origin calls"] },
            { title: "Session cookie", points: ["Browser attaches it automatically", "Needs SameSite plus CSRF token or Origin check", "HttpOnly hides it from page scripts", "Simplest with a same-origin proxy"] },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "Which status code for which auth failure",
        root: "Request rejected",
        children: [
          { label: "401 Unauthorized", children: ["No token", "Bad signature", "Expired or wrong audience"] },
          { label: "403 Forbidden", children: ["Valid user, missing scope", "Admin-only action"] },
          { label: "404 Not Found", children: ["Object belongs to another tenant", "Do not reveal it exists"] },
        ],
      },
    ],
    examples: [
      {
        title: "Practise with Keycloak locally instead of a paid tenant",
        explanation: "Prerequisites: Docker. Step 1: start Keycloak in development mode with a placeholder admin password. Step 2: in the admin console create a realm named ragsvc, a client for the API, and two users in two groups that stand for tenant A and tenant B; add a mapper that puts the group into a tenant claim. Step 3: get tokens for both users and call the API. Evidence: user A sees only A's documents, and user A asking for B's document ID gets 404. Cleanup: docker rm -f kc. Microsoft Entra ID works the same way and offers free developer options, but this path does not need it.",
        code: {
          lang: "bash",
          code: "docker run -d --name kc -p 8080:8080 \\\n  -e KC_BOOTSTRAP_ADMIN_USERNAME=admin -e KC_BOOTSTRAP_ADMIN_PASSWORD=change-me \\\n  quay.io/keycloak/keycloak:26.0 start-dev\n# issuer: http://localhost:8080/realms/ragsvc\n# JWKS:   http://localhost:8080/realms/ragsvc/protocol/openid-connect/certs\ncurl -H \"Authorization: Bearer $TOKEN_A\" http://localhost:8000/documents/$DOC_B\n# expect: 404\ndocker rm -f kc",
        },
      },
      {
        title: "A tenant-scoped dependency and repository",
        explanation: "Step 1: current_user verifies the token and returns the user with their tenant. Step 2: a repository is built from that user, so the tenant is fixed before any query runs. Step 3: get() filters by both ID and tenant and raises 404 when nothing matches. Because routes only receive the repository, a new endpoint cannot forget the tenant filter. Write a test with two tenants that asserts the cross-tenant read returns 404.",
        code: {
          lang: "python",
          code: "class DocumentRepo:\n    def __init__(self, session: AsyncSession, tenant_id: UUID):\n        self.s, self.t = session, tenant_id\n\n    async def get(self, doc_id: UUID) -> Document:\n        stmt = select(Document).where(\n            Document.id == doc_id, Document.tenant_id == self.t)\n        doc = await self.s.scalar(stmt)\n        if doc is None:\n            raise HTTPException(404, \"Document not found\")\n        return doc\n\ndef doc_repo(user=Depends(current_user), s=Depends(get_session)):\n    return DocumentRepo(s, user.tenant_id)",
        },
      },
    ],
    cheatSheet: [
      "401: missing or invalid token; 403: valid user without permission; 404: another tenant's object",
      "jwt.decode(token, key, algorithms=[\"RS256\"], audience=..., issuer=...)",
      "Always pin algorithms; never let the token header choose freely",
      "Tenant comes from the verified token or a membership lookup, never from client input alone",
      "Return WWW-Authenticate: Bearer with 401 responses",
      "CORSMiddleware: exact origins; no wildcard with allow_credentials=True",
      "Cookie sessions need SameSite and a CSRF token or Origin check",
      "Row-level security is a second fence; table owners bypass it unless FORCE is set",
    ],
    quiz: [
      {
        q: "A token's signature and expiry are valid, but its aud is another company app. What should the API do?",
        options: ["Accept it because the signature is valid", "Reject it with 401", "Accept it read-only", "Return 403 and log in the user again"],
        answer: 1,
        why: "A token issued for a different audience is not meant for this API and must be rejected as unauthenticated.",
      },
      {
        q: "Where should the tenant ID used in queries come from?",
        options: [
          "An X-Tenant-Id header the client sets",
          "The tenant_id field in the request body",
          "The verified token or a server-side membership check",
          "A query parameter so it shows in logs",
        ],
        answer: 2,
        why: "Only verified or server-looked-up data can be trusted; anything the client sends can be changed.",
      },
      {
        q: "What does CORS protect against?",
        options: [
          "It controls which web origins' scripts may read your API's responses in a browser",
          "It stops attackers calling your API with curl",
          "It prevents CSRF on cookie-based sessions",
          "It encrypts tokens in transit",
        ],
        answer: 0,
        why: "CORS is a browser read permission; it is not authentication and does not stop requests being sent.",
      },
      {
        q: "User A requests /documents/{id} for a document in tenant B. Which response is best?",
        options: ["200 with the document", "403 Forbidden", "500 Internal Server Error", "404 Not Found"],
        answer: 3,
        why: "404 avoids confirming that the ID exists in another tenant.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a FastAPI dependency that reads a bearer token with HTTPBearer and returns 401 with a WWW-Authenticate header when it is missing or invalid.",
        hint: "HTTPBearer(auto_error=False) returns None when there is no header, so you control the response.",
        solution: "bearer = HTTPBearer(auto_error=False)\n\ndef claims(cred: HTTPAuthorizationCredentials | None = Depends(bearer)) -> dict:\n    if cred is None:\n        raise HTTPException(401, \"Missing token\", headers={\"WWW-Authenticate\": \"Bearer\"})\n    try:\n        return verify(cred.credentials)\n    except jwt.PyJWTError:\n        raise HTTPException(401, \"Invalid token\", headers={\"WWW-Authenticate\": \"Bearer\"})",
      },
      {
        level: "medium",
        task: "Write a pytest test that proves a user from tenant A cannot read tenant B's document, using dependency overrides instead of real tokens.",
        hint: "Override current_user with a function that returns a fake user for tenant A.",
        solution: "def test_cross_tenant_read_is_404(client, seed):\n    doc_b = seed.document(tenant=\"B\")\n    app.dependency_overrides[current_user] = lambda: FakeUser(tenant_id=seed.tenant_a)\n    try:\n        r = client.get(f\"/documents/{doc_b.id}\")\n        assert r.status_code == 404\n    finally:\n        app.dependency_overrides.clear()",
      },
      {
        level: "hard",
        task: "Add PostgreSQL row-level security to documents as a second fence, so a query without the tenant filter still returns only the current tenant's rows.",
        hint: "Enable and force RLS, write a policy using current_setting, and set the value per transaction.",
        solution: "ALTER TABLE documents ENABLE ROW LEVEL SECURITY;\nALTER TABLE documents FORCE ROW LEVEL SECURITY;\nCREATE POLICY tenant_isolation ON documents\n  USING (tenant_id = current_setting('app.tenant_id')::uuid);\n\n-- in the app, at the start of each transaction:\n-- await session.execute(text(\"SELECT set_config('app.tenant_id', :t, true)\"),\n--                       {\"t\": str(user.tenant_id)})",
      },
    ],
    faq: [
      {
        q: "Should I use OAuth2PasswordBearer from the FastAPI tutorial?",
        a: "That tutorial shows the password flow so you can learn the pieces. For a real product, let an identity provider handle sign-in and have your API only verify the access tokens it issues.",
      },
      {
        q: "Where should a browser app keep the access token?",
        a: "Many teams avoid storing tokens in localStorage, because any XSS bug can read it. A common pattern is a same-origin backend or proxy that keeps tokens server-side and gives the browser an HttpOnly session cookie, plus CSRF protection.",
      },
      {
        q: "How do I log out a user before their token expires?",
        a: "Signed tokens stay valid until exp, so keep access tokens short-lived, for example a few minutes to an hour, and check a user or session status in the database for sensitive actions.",
      },
    ],
  },

  "api-persistence/redis-cache-quotas": {
    plain: [
      "Some work is slow or costs money, like asking a language model to summarise a document. If the same request comes in again soon, it is wasteful to do the work twice. A cache keeps the answer for a while so the next identical request can reuse it.",
      "Redis is a very fast store that keeps data in memory. You save a value under a key, and you can tell Redis to delete it after a number of seconds. That lifetime is the TTL, time to live. When the TTL runs out, the next request recomputes the answer and stores it again.",
      "Model calls cost real money, so each user gets a quota, such as 100 questions per hour. Redis keeps a counter per user per hour. Every question adds one. When the counter passes the limit, the API answers 429 Too Many Requests and tells the client when to try again.",
      "Redis can fail like anything else. Decide before it happens what the app should do. For the cache, the safe choice is usually to carry on without it. For quotas, you must choose between letting requests through or refusing them, and write that choice down.",
    ],
    deepDive: [
      {
        heading: "Cache keys that cannot leak or go stale",
        body: "A cache key must include everything that changes the answer. For a question about documents that is the tenant, the set of documents or their versions, a hash of the normalised question, the model name and the prompt template version. Leave out the tenant and one company can receive another's answer. Leave out the prompt version and a prompt fix seems to do nothing because old answers keep coming back.\n\nHash long inputs with SHA-256 so keys stay short. Add a namespace and a schema version at the front, such as qa:v2:, so you can change the stored format later without reading old values. For document-level invalidation, keep a per-tenant counter such as docs_version:t1 that you increment whenever a document is added or deleted, and include it in the key; old entries then simply stop being used and expire.",
        bullets: [
          "Namespace and format version: qa:v2",
          "Tenant ID, always",
          "Document set version for the tenant",
          "Model ID and prompt version",
          "SHA-256 of the normalised input",
        ],
      },
      {
        heading: "TTLs and the cache-aside pattern",
        body: "The service uses cache-aside: look in Redis first; on a miss, compute from the source, then store the result with SET key value EX seconds. Redis never talks to PostgreSQL or the model itself. The TTL is a safety net: even if you forget an invalidation, data cannot be older than the TTL.\n\nPick TTLs from how stale the data may be. A model answer for an unchanged document set can live for an hour. A job status that clients poll should live for seconds or not be cached at all. Add a little random jitter to TTLs so many keys created together do not expire at the same moment. If one popular key expires and hundreds of requests miss at once, they all call the model; a short lock with SET key token NX EX 30 lets one request recompute while others wait briefly or serve the old value.",
        visual: {
          type: "sequence",
          title: "Cache-aside on a miss",
          actors: ["API", "Redis", "Model gateway"],
          messages: [
            { from: 0, to: 1, label: "GET qa:v2:t1:dv7:m3:p5:hash" },
            { from: 1, to: 0, label: "nil (miss)" },
            { from: 0, to: 2, label: "Generate answer" },
            { from: 2, to: 0, label: "Answer and token usage" },
            { from: 0, to: 1, label: "SET key answer EX 3600" },
          ],
        },
      },
      {
        heading: "Counting usage atomically",
        body: "Redis runs each command one at a time, so INCR is atomic: two requests incrementing the same key always get different results, such as 41 and 42. Never read the count, add one in Python and write it back, because two requests can read 41 together and both pass.\n\nA fixed window uses one key per user per period, for example quota:t1:u7:2026-12-01T10 for that hour. Send INCR and EXPIRE together in a MULTI/EXEC transaction through a redis-py pipeline. EXPIRE with the NX flag, available from Redis 7.0, sets the expiry only if the key has none, so later increments do not push it forward. Fixed windows allow a burst at the edge of two windows; if that matters, use a sliding window or a token bucket written as a small Lua script. For cost, you can count tokens instead of requests with INCRBY after the model replies.",
      },
      {
        heading: "Telling the client about limits",
        body: "When the counter is over the limit, raise HTTPException with status 429 and a Retry-After header in seconds until the window resets. Use a stable error code in the body, such as quota_exceeded, so the UI can show a helpful message instead of a generic failure. Do not count requests that you reject for validation or auth errors, and decide whether a failed model call still uses quota.\n\nKeep two kinds of limits apart. A rate limit protects the service from bursts and is often enforced at a proxy or gateway. A usage quota is a product and cost rule that depends on the user and plan, so the application enforces it. Both can return 429, but the message and Retry-After differ.",
      },
      {
        heading: "Planning for a Redis outage",
        body: "Give the Redis client short timeouts, for example socket_timeout and socket_connect_timeout of a few hundred milliseconds, so an outage costs little latency. Wrap cache calls so that any RedisError is logged, counted in a metric and treated as a miss. That is fail-open, and it is right for a cache because PostgreSQL and the model remain the source of truth.\n\nQuotas need a decision. Fail-closed refuses model calls with 503 while Redis is down: safe for cost, bad for users. Fail-open allows calls without counting: good for users, but a long outage can run up a large bill. A middle path is a small in-process limit per worker while Redis is down. Locally Redis runs free in Docker; in Azure the managed option is Azure Managed Redis, which is paid, and Azure Cache for Redis is being retired.",
        visual: {
          type: "cycle",
          title: "Outage handling loop",
          steps: [
            { label: "Redis call fails or times out" },
            { label: "Apply the documented fallback", detail: "Miss for cache, chosen policy for quota" },
            { label: "Count it in a metric and log once" },
            { label: "Alert when the fallback rate rises" },
            { label: "Recover and confirm metrics return to normal" },
          ],
        },
      },
    ],
    moreVisuals: [
      {
        type: "tree",
        title: "What goes into a cache key",
        root: "qa:v2:{...}",
        children: [
          { label: "Who", children: ["tenant_id"] },
          { label: "What data", children: ["docs_version for the tenant"] },
          { label: "Which model", children: ["model ID", "prompt template version"] },
          { label: "Which input", children: ["SHA-256 of the normalised question"] },
        ],
      },
    ],
    examples: [
      {
        title: "Run Redis locally and watch a quota fill up",
        explanation: "Prerequisites: Docker and the redis-cli inside the container. Step 1: start Redis. Step 2: increment a quota key five times and set its expiry only once. Step 3: read the TTL to see the window counting down. Evidence: INCR returns 1 to 5 and TTL shows a number below 3600. Cleanup: remove the container. In production you would use a managed Redis service, which costs money, but the commands are the same.",
        code: {
          lang: "bash",
          code: "docker run -d --name ragsvc-redis -p 6379:6379 redis:7\ndocker exec -it ragsvc-redis redis-cli\n> INCR quota:t1:u7:2026-12-01T10\n(integer) 1\n> EXPIRE quota:t1:u7:2026-12-01T10 3600 NX\n(integer) 1\n> INCR quota:t1:u7:2026-12-01T10\n(integer) 2\n> TTL quota:t1:u7:2026-12-01T10\n(integer) 3594\ndocker rm -f ragsvc-redis",
        },
      },
      {
        title: "A quota dependency that returns 429 and fails closed",
        explanation: "Step 1: build the hourly key from the tenant and user. Step 2: increment and set the expiry in one transaction. Step 3: if Redis fails, refuse with 503, because this team decided an unmetered model bill is worse than a short outage. Step 4: if over the limit, return 429 with Retry-After set to the seconds left in the hour. Test it with a fake clock and a limit of 2: the third call must get 429.",
        code: {
          lang: "python",
          code: "async def enforce_quota(user=Depends(current_user), r=Depends(get_redis)):\n    now = datetime.now(timezone.utc)\n    key = f\"quota:{user.tenant_id}:{user.id}:{now:%Y-%m-%dT%H}\"\n    try:\n        async with r.pipeline(transaction=True) as p:\n            used, _ = await p.incr(key).expire(key, 3600, nx=True).execute()\n    except RedisError:\n        raise HTTPException(503, \"Usage service unavailable\")\n    if used > user.hourly_limit:\n        retry = 3600 - (now.minute * 60 + now.second)\n        raise HTTPException(429, \"quota_exceeded\", headers={\"Retry-After\": str(retry)})",
        },
      },
    ],
    cheatSheet: [
      "SET key value EX 300 stores with a 5-minute TTL; TTL key shows seconds left",
      "INCR is atomic; never read-modify-write a counter in Python",
      "EXPIRE key 3600 NX sets the expiry only if none exists (Redis 7.0+)",
      "Cache keys: namespace, tenant, data version, model, prompt version, input hash",
      "Cache failure: fail open and treat as a miss",
      "Quota failure: choose fail-open or fail-closed and document it",
      "429 Too Many Requests plus Retry-After in seconds",
      "redis.asyncio client: create in lifespan, close with await r.aclose()",
    ],
    quiz: [
      {
        q: "Why must the tenant ID be part of a cached answer's key?",
        options: [
          "Redis requires it for sharding",
          "Without it, one tenant could receive an answer built from another tenant's documents",
          "It makes keys shorter",
          "It sets the TTL automatically",
        ],
        answer: 1,
        why: "The key decides who can get the value; a shared key shares data across tenants.",
      },
      {
        q: "Two requests read a counter of 99, add one in Python and write 100 back. The limit is 100. What went wrong?",
        options: [
          "Nothing; both are allowed",
          "The TTL was too long",
          "A race: both passed although only one should have; INCR avoids this",
          "Redis rejected the second write",
        ],
        answer: 2,
        why: "Read-modify-write is not atomic, so concurrent requests overwrite each other; INCR is atomic.",
      },
      {
        q: "Redis is unreachable during a cache lookup. What is the usual right behaviour?",
        options: [
          "Treat it as a miss, compute from the source and record the failure",
          "Return 500 to the client",
          "Retry Redis until it recovers",
          "Return the last answer from any tenant",
        ],
        answer: 0,
        why: "The cache is an optimisation; the source of truth is still available.",
      },
      {
        q: "Which header tells a client when to try again after a 429?",
        options: ["Cache-Control", "X-Request-Id", "Expires", "Retry-After"],
        answer: 3,
        why: "Retry-After gives seconds or a date after which the client may retry.",
      },
      {
        q: "Many cache keys were created at the same moment with the same TTL. What problem can this cause?",
        options: [
          "Keys never expire",
          "They expire together and a burst of misses hits the model at once",
          "Redis refuses new keys",
          "TTLs reset to zero",
        ],
        answer: 1,
        why: "Synchronised expiry causes a stampede; random jitter on TTLs spreads it out.",
      },
    ],
    practice: [
      {
        level: "easy",
        task: "Write a function that builds a cache key for a question from the tenant ID, docs version, model ID, prompt version and question text.",
        hint: "Normalise the question (strip, lower case) and hash it with hashlib.sha256.",
        solution: "import hashlib\n\ndef qa_key(tenant: str, docs_v: int, model: str, prompt_v: str, q: str) -> str:\n    norm = \" \".join(q.lower().split())\n    h = hashlib.sha256(norm.encode()).hexdigest()\n    return f\"qa:v2:{tenant}:{docs_v}:{model}:{prompt_v}:{h}\"",
      },
      {
        level: "medium",
        task: "Write a cache-aside helper that returns a cached answer if present, otherwise calls a compute function, stores the result with a TTL plus jitter, and treats Redis errors as a miss.",
        hint: "Catch RedisError around both GET and SET; add random.randint(0, 300) to the TTL.",
        solution: "async def cached(r, key, compute, ttl=3600):\n    try:\n        if (hit := await r.get(key)) is not None:\n            return json.loads(hit)\n    except RedisError:\n        log.warning(\"cache_get_failed\")\n    value = await compute()\n    try:\n        await r.set(key, json.dumps(value), ex=ttl + random.randint(0, 300))\n    except RedisError:\n        log.warning(\"cache_set_failed\")\n    return value",
      },
      {
        level: "hard",
        task: "A tenant deletes a document. Make sure no cached answer that used that document is served again, without scanning Redis for keys.",
        hint: "Put a per-tenant data version in every key and bump it on change.",
        solution: "On every add or delete: INCR docs_version:{tenant} in the same request\nKey format: qa:v2:{tenant}:{docs_version}:{model}:{prompt_v}:{hash}\nReaders fetch docs_version first, then build the key\nOld keys are never read again and expire by their TTL\nNo KEYS or SCAN needed; deletion takes effect on the next request\nAlso purge the document from the vector index and storage",
      },
    ],
    faq: [
      {
        q: "Is Redis free?",
        a: "Redis runs free locally, for example in Docker with the official redis image. Managed services such as Azure Managed Redis or other cloud offerings are paid; check the provider's pricing before creating one.",
      },
      {
        q: "Should I cache model answers at all?",
        a: "Cache when the same question over the same data is common and a slightly old answer is acceptable. Do not cache personal or highly sensitive answers under shared keys, and keep TTLs short where documents change often.",
      },
      {
        q: "Why not keep quotas in PostgreSQL?",
        a: "You can, and it is fine at low traffic. Redis handles very frequent increments with less load and has built-in expiry, which makes per-window counters simple.",
      },
      {
        q: "What is the difference between a rate limit and a quota?",
        a: "A rate limit caps how fast requests arrive, to protect the service. A quota caps how much a user may consume in a period, usually for cost or plan reasons.",
      },
    ],
  },
};

export default extra;
