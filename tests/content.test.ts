import { test } from "node:test";
import assert from "node:assert/strict";
import { paths } from "../src/data/learn/paths";
import { explainerKeys, getExplainer } from "../src/data/learn/explainers";
import { getExtra } from "../src/data/learn/extra";
import { posts } from "../src/data/learn/blog";
import { PATH_CATEGORIES } from "../src/data/learn/types";

const slugs = new Set(paths.map((p) => p.slug));

test("path slugs are unique and paths are well formed", () => {
  assert.equal(slugs.size, paths.length);
  for (const p of paths) {
    assert.ok(PATH_CATEGORIES.includes(p.category), `${p.slug}: unknown category ${p.category}`);
    assert.ok(p.modules.length > 0, `${p.slug}: no modules`);
    const modKeys = new Set(p.modules.map((m) => m.key));
    assert.equal(modKeys.size, p.modules.length, `${p.slug}: duplicate module key`);
    const topicKeys = p.modules.flatMap((m) => m.topics.map((t) => `${m.key}/${t.key}`));
    assert.equal(new Set(topicKeys).size, topicKeys.length, `${p.slug}: duplicate topic key`);
    for (const m of p.modules)
      for (const t of m.topics) {
        assert.ok(t.hours > 0, `${p.slug}/${t.key}: hours must be positive`);
        assert.ok(t.title.trim() && t.goal.trim(), `${p.slug}/${t.key}: title and goal required`);
      }
  }
});

test("every resource link is an https URL or an existing Invicly path", () => {
  for (const p of paths)
    for (const m of p.modules)
      for (const l of [...(m.links ?? []), ...m.topics.flatMap((t) => t.links ?? [])]) {
        const internal = l.url.match(/^\/learn\/paths\/([^/]+)\/$/);
        if (internal) assert.ok(slugs.has(internal[1]), `${p.slug}: link to unknown path ${l.url}`);
        else assert.match(l.url, /^https:\/\/\S+$/, `${p.slug}: bad link ${l.url}`);
      }
});

test("explainers only exist for real topics", () => {
  for (const p of paths) {
    const valid = new Set(p.modules.flatMap((m) => m.topics.map((t) => `${m.key}/${t.key}`)));
    for (const k of explainerKeys(p.slug)) assert.ok(valid.has(k), `${p.slug}: orphan explainer ${k}`);
  }
});

test("new paths have an explainer, article content and a blog post for every topic", () => {
  const complete = [
    "fastapi-python-ai-backend",
    "azure-cloud-engineering",
    "microsoft-entra-365-administration",
    "ai-machine-learning",
    "aws-cloud-engineering",
    "generative-agentic-ai-rag",
    "google-adk-python-agents",
    "google-cloud-engineering",
    "n8n-ai-automation-voice-agents",
    "prompt-engineering-vibe-coding",
  ];
  for (const slug of complete) {
    const p = paths.find((x) => x.slug === slug);
    assert.ok(p, `missing path ${slug}`);
    for (const m of p.modules)
      for (const t of m.topics) {
        const key = `${m.key}/${t.key}`;
        assert.ok(getExplainer(slug, key), `${slug}: no explainer for ${key}`);
        assert.ok(getExtra(slug, key), `${slug}: no article content for ${key}`);
        assert.ok(posts.some((x) => x.pathSlug === slug && x.topicKey === key), `${slug}: no blog post for ${key}`);
      }
  }
});

test("blog post URLs are unique", () => {
  const s = posts.map((p) => p.slug);
  assert.equal(new Set(s).size, s.length);
  for (const x of s) assert.match(x, /^[a-z0-9]+(-[a-z0-9]+)*$/);
});

test("quiz answers point at a real option", () => {
  for (const p of paths)
    for (const m of p.modules)
      for (const t of m.topics) {
        const e = getExtra(p.slug, `${m.key}/${t.key}`);
        for (const q of e?.quiz ?? []) assert.ok(q.answer >= 0 && q.answer < q.options.length, `${p.slug}/${t.key}: bad quiz answer`);
      }
});
