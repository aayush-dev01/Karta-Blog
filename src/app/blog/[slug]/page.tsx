/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { BlogCard } from "@/components/BlogCard";
import { Button } from "@/components/Button";
import { getBaseUrl } from "@/lib/site";
import {
  formatDate,
  getPostBySlug,
  getPublishedBlogPosts,
  getRelatedPosts,
} from "@/lib/blog-store";

type Props = { params: Promise<{ slug: string }> };

export const dynamic = "force-dynamic";

export async function generateStaticParams() {
  return (await getPublishedBlogPosts()).map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return { title: "Post Not Found" };
  const images = post.galleryImages?.length
    ? post.galleryImages
    : post.coverImage
      ? [post.coverImage]
      : undefined;
  return {
    title: post.title,
    description: post.excerpt,
    openGraph: {
      title: post.title,
      description: post.excerpt,
      images,
    },
  };
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) notFound();

  const related = await getRelatedPosts(slug);
  const shareUrl = `${getBaseUrl()}/blog/${post.slug}`;
  const galleryImages = post.galleryImages?.filter((image) => image !== post.coverImage) ?? [];

  return (
    <article className="blog-shell">
      <header className="py-14 md:py-20">
        <div className="mx-auto max-w-3xl px-4 md:px-6">
          <Link
            href="/blog"
            className="blog-meta text-sm font-medium hover:underline"
          >
            ← Back to Blog
          </Link>
          <span className="mt-6 inline-block rounded-full bg-[#fff1da] px-3 py-1 text-sm font-medium text-[#9b6a19]">
            {post.category}
          </span>
          <h1 className="blog-title mt-4 text-4xl leading-[0.98] md:text-5xl lg:text-[4.25rem]">
            {post.title}
          </h1>
          <p className="blog-copy mt-5 max-w-2xl text-lg leading-8 md:text-xl">
            {post.excerpt}
          </p>
          <div className="blog-meta mt-6 flex flex-wrap gap-4 text-sm">
            <span>By {post.author}</span>
            <span>·</span>
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span>·</span>
            <span>{post.readTime}</span>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-3xl px-4 py-12 md:px-6 md:py-16">
        {post.coverImage ? (
          <img
            src={post.coverImage}
            alt={post.title}
            className="mb-10 h-auto w-full rounded-[1.75rem] object-cover shadow-[0_20px_60px_rgba(77,45,14,0.16)]"
          />
        ) : null}

        {galleryImages.length > 0 ? (
          <section className="mb-10">
            <div className="grid gap-4 sm:grid-cols-2">
              {galleryImages.map((imageUrl, index) => (
                <img
                  key={imageUrl}
                  src={imageUrl}
                  alt={`${post.title} image ${index + 2}`}
                  className="h-full w-full rounded-[1.5rem] object-cover"
                />
              ))}
            </div>
          </section>
        ) : null}

        <div className="markdown-content blog-reading max-w-none">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{post.content}</ReactMarkdown>
        </div>

        <div className="mt-12 flex flex-wrap gap-3 border-t border-[#eadbc7] pt-6">
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl)}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-[#d7b27b] bg-white/80 px-4 py-2 text-sm font-semibold text-[#3f2e1d]"
          >
            Share on LinkedIn
          </a>
          <a
            href={`https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(post.title)}`}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-[#d7b27b] bg-white/80 px-4 py-2 text-sm font-semibold text-[#3f2e1d]"
          >
            Share on X
          </a>
        </div>

        <div className="mt-12 rounded-[1.75rem] border border-[#eadbc7] bg-[#fff9f1] p-8 text-center">
          <h2 className="blog-title text-3xl">
            Interested in joining Karta?
          </h2>
          <p className="blog-copy mt-2">
            Apply to the Karta Access Program today.
          </p>
          <div className="mt-6">
            <Button href="/apply#application-form">Apply Now</Button>
          </div>
        </div>
      </div>

      {related.length > 0 && (
        <section className="border-t border-[#eadbc7] bg-[#fffaf4] py-16 md:py-20">
          <div className="mx-auto max-w-6xl px-4 md:px-6">
            <h2 className="blog-title text-4xl">Related articles</h2>
            <p className="blog-copy mt-2">More from {post.category}</p>
            <div className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {related.map((relatedPost) => (
                <BlogCard key={relatedPost.slug} post={relatedPost} />
              ))}
            </div>
          </div>
        </section>
      )}
    </article>
  );
}
