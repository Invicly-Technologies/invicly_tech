# Chat assistant model (`invicly-chat-llm`)

The "Ask us" chat on invicly.com is answered by a small open model that we host ourselves:
[Qwen3-1.7B](https://huggingface.co/Qwen/Qwen3-1.7B) (Apache-2.0, 4-bit, about 1.1 GB) served by llama.cpp's
OpenAI-compatible server. It runs as its own Cloud Run service on CPUs and scales to zero when nobody is chatting.

- The site calls it from `src/app/api/chat/route.ts` with the site's facts (`src/lib/chat/knowledge.ts`) as
  the system prompt. Products hidden on `/admin` are left out of those facts.
- Nothing is stored: no database table, no logs of what visitors type. The conversation lives in the browser tab.
- The service is reachable on the internet but refuses requests without the shared key (`LLAMA_API_KEY`).

## Speed and cost

Measured on 4 CPUs: about 28 tokens a second for replies and about 100 tokens a second to read the prompt.
The facts (about 2,000 tokens) are read once per instance and then cached, so a typical reply takes
5 to 15 seconds. When the service has been idle it first has to start, which adds about 10 to 30 seconds;
the chat tells the visitor this.

Billing is per request: about $0.40 per hour of actual answering at 4 vCPU and 4 GiB, which works out to well
under a cent per reply. Idle costs nothing, apart from about $0.10 a month for storing the 1.4 GB image.
Two instances at most keep the worst case bounded.

## Deploy

```bash
PROJECT=project-b5bad7ef-68f4-417d-9f8
IMAGE=us-east1-docker.pkg.dev/$PROJECT/invicly/chat-llm:$(date +%m%d-%H%M)

docker build -t $IMAGE deploy/chat-llm
docker push $IMAGE

# The key lives only in deployed-envs/ (git-excluded): generate it once with `openssl rand -hex 32`.
gcloud run deploy invicly-chat-llm --image $IMAGE --region us-east1 \
  --cpu 4 --memory 4Gi --concurrency 2 --min-instances 0 --max-instances 2 --cpu-boost \
  --timeout 120 --allow-unauthenticated \
  --startup-probe httpGet.path=/health,initialDelaySeconds=2,periodSeconds=2,failureThreshold=60 \
  --env-vars-file deployed-envs/cloudrun-chat-llm.yaml
```

Then add `CHAT_LLM_URL` (the service URL) and `CHAT_LLM_KEY` (the same key) to
`deployed-envs/cloudrun-invicly-web.yaml` and redeploy `invicly-web`.

`--cpu 4` must match `LLAMA_ARG_THREADS` in the Dockerfile; more threads than CPUs makes replies about ten
times slower.

## Changing the model

Swap the `ADD` line in the Dockerfile for another GGUF file (pin the revision and its SHA-256). Larger models
answer better but slower: a 4B model is roughly half the speed on the same CPUs.
