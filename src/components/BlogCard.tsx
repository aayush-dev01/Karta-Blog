/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import type { BlogPost } from "@/lib/blog-store";
import { formatDate } from "@/lib/blog-store";

type BlogCardProps = {
  post: BlogPost;
  featured?: boolean;
};

export function BlogCard({ post, featured = false }: BlogCardProps) {
  if (featured) {
    return (
      <article className="blog-surface group overflow-hidden rounded-[2rem] border border-[#eddcc3] shadow-[0_18px_55px_rgba(77,45,14,0.08)] transition-shadow hover:shadow-[0_24px_70px_rgba(77,45,14,0.14)] md:flex">
        {post.coverImage ? (
          <div className="overflow-hidden rounded-[2rem] md:w-2/5">
            <img
              src={post.coverImage}
              alt={post.title}
              className="w-full min-h-[260px] object-cover transition-transform duration-500 group-hover:scale-[1.02]"
            />
          </div>
        ) : null}
        <div className="flex flex-1 flex-col gap-5 p-8 md:p-10">
          <div className="blog-meta flex flex-wrap items-center gap-3 text-sm">
            <span className="rounded-full bg-[#fff2dc] px-3 py-1 font-medium text-[#9b6a19]">
              {post.category}
            </span>
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span>·</span>
            <span>{post.readTime}</span>
          </div>
          <h2 className="blog-title mt-4 text-3xl leading-[1.02] md:text-4xl">
            <Link href={`/blog/${post.slug}`}>{post.title}</Link>
          </h2>
          <p className="blog-copy mt-4 flex-1 text-base leading-8 md:text-lg">
            {post.excerpt}
          </p>
          <div className="mt-6 flex items-center justify-between">
            <span className="blog-meta text-sm">By {post.author}</span>
            <Link
              href={`/blog/${post.slug}`}
              className="text-sm font-semibold text-[#9b6a19] hover:underline"
            >
              Read article →
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="blog-surface group flex flex-col overflow-hidden rounded-[1.75rem] border border-[#eedfca] shadow-[0_14px_38px_rgba(77,45,14,0.07)] transition-shadow hover:shadow-[0_20px_50px_rgba(77,45,14,0.12)]">
      {post.coverImage ? (
        <img
          src={post.coverImage}
          alt={post.title}
          className="w-full object-cover transition duration-500 group-hover:scale-[1.03] sm:h-56 md:h-64"
        />
      ) : null}
      <div className="flex flex-1 flex-col gap-4 p-6">
        <div className="blog-meta flex flex-wrap items-center gap-2 text-sm">
          <span className="rounded-full bg-[#fff2dc] px-3 py-1 font-medium text-[#9b6a19]">
            {post.category}
          </span>
          <span>{post.readTime}</span>
        </div>
        <h2 className="blog-title mt-4 text-[1.9rem] leading-[1.05]">
          <Link href={`/blog/${post.slug}`}>{post.title}</Link>
        </h2>
        <p className="blog-copy mt-3 flex-1 text-[0.98rem] leading-7 line-clamp-3">
          {post.excerpt}
        </p>
        <div className="mt-6 flex items-center justify-between border-t border-karta-gray pt-4 text-sm">
          <span className="blog-meta">{post.author}</span>
          <time dateTime={post.date} className="blog-meta">
            {formatDate(post.date)}
          </time>
        </div>
        <Link
          href={`/blog/${post.slug}`}
          className="mt-4 text-sm font-semibold text-[#9b6a19] hover:underline"
        >
          Read more →
        </Link>
      </div>
    </article>
  );
}
