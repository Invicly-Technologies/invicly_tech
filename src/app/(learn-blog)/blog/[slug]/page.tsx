import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BLOG_MODIFIED, getPost, posts, postHref } from "@/data/learn/blog";
import { ExplainerArticle } from "@/components/learn/ExplainerArticle";
import { getSeoOverride, splitKeywords } from "@/lib/seo-overrides";

// Known pages are prerendered from generateStaticParams; unknown ones fall through to notFound() below.
// Not `dynamicParams = false`: with it, an admin save (revalidatePath/revalidateTag) re-rendered these pages as 404.
// SEO set on /admin/posts reaches every server within five minutes (right away on the one that saved it).
export const revalidate = 300;
const BUILT = BLOG_MODIFIED;

export function generateStaticParams() {
  return posts.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return {};
  const url = postHref(post.slug);
  const seo = await getSeoOverride(url);
  const title = seo?.title || `${post.title}: explained visually`;
  const description = seo?.description || post.summary;
  const keywords = seo?.keywords ? splitKeywords(seo.keywords) : post.keywords;
  return {
    title,
    description: description.slice(0, 300),
    keywords,
    ...(seo?.noindex ? { robots: { index: false, follow: true } } : {}),
    alternates: { canonical: url, types: { "application/rss+xml": "/blog/rss.xml" } },
    openGraph: {
      url,
      type: "article",
      siteName: "Invicly Learn",
      title: `${title} | Invicly`,
      description,
      section: post.pathTitle,
      publishedTime: "2026-11-10",
      modifiedTime: BUILT,
      authors: ["Invicly Tech"],
      tags: keywords,
      images: [{ url: `${url}og.png`, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title: `${title} | Invicly`, description, images: [`${url}og.png`] },
  };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const post = getPost((await params).slug);
  if (!post) notFound();
  return <ExplainerArticle post={post} modified={BUILT} />;
}
