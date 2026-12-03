# Self-hosted model behind the invicly.com chat assistant: llama.cpp's OpenAI-compatible server with a small
# open model baked into the image, run as its own Cloud Run service (CPU only, scales to zero when idle).
#
#   docker build -t us-east1-docker.pkg.dev/<project>/invicly/chat-llm:<tag> deploy/chat-llm
#
# The model is downloaded at build time and checked against its SHA-256, so the repo never holds the weights.
# Model: Qwen3-1.7B (Apache-2.0), 4-bit Q4_K_M quantisation, about 1.1 GB.
FROM ghcr.io/ggml-org/llama.cpp:server@sha256:df64ba4823d816624f4e14e6e79da6d1f876925905a7a4fb72a1ec868d5b5959

ADD --checksum=sha256:b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897 \
    https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/d7f544eead698dbd1f15126ef60b45a1e1933222/Qwen3-1.7B-Q4_K_M.gguf \
    /models/model.gguf

# LLAMA_API_KEY (a shared secret, set at deploy time) makes the server refuse requests without it.
# Two slots of 4096 tokens each; --reasoning-budget 0 turns off Qwen3's "thinking" so replies start at once.
# Threads must match the CPUs Cloud Run gives the container (--cpu 4); more threads than CPUs makes it ~10x slower.
ENV LLAMA_ARG_HOST=0.0.0.0 \
    LLAMA_ARG_PORT=8080 \
    LLAMA_ARG_THREADS=4 \
    LLAMA_ARG_THREADS_BATCH=4
ENTRYPOINT ["/app/llama-server"]
CMD ["-m", "/models/model.gguf", "-c", "8192", "--parallel", "2", "--jinja", "--reasoning-budget", "0", \
     "--no-webui", "--cache-reuse", "256", "-n", "400"]
