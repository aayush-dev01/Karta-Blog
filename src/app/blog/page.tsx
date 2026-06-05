import type { Metadata } from "next";
import Link from "next/link";
import { BlogCard } from "@/components/BlogCard";
import { Button } from "@/components/Button";
import {
  blogCategories,
  getFeaturedPost,
  getPostsByCategory,
  getPublishedBlogPosts,
  type BlogCategory,
} from "@/lib/blog-store";

export const metadata: Metadata = {
  title: "Blog",
  description:
    "News, scholar stories, program updates, and events from the Karta Initiative India Foundation.",
};

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ category?: string }>;
};

export default async function BlogPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const categoryParam = params.category ?? "All";
  const activeCategory = blogCategories.includes(categoryParam as BlogCategory)
    ? (categoryParam as BlogCategory)
    : "All";

  const featured = await getFeaturedPost();
  const allPosts = await getPublishedBlogPosts();
  const filteredPosts = (await getPostsByCategory(activeCategory)).filter(
    (p) => activeCategory !== "All" || p.slug !== featured?.slug
  );

  return (
    <>
      <section className="blog-shell relative overflow-hidden rounded-[2rem] py-18 md:py-24">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <p className="blog-kicker text-sm font-semibold">
            Karta Initiative India Foundation
          </p>
          <h1 className="blog-title mt-3 text-5xl leading-none md:text-6xl">
            Journal
          </h1>
          <p className="blog-copy mt-5 max-w-2xl text-lg leading-8 md:text-xl">
            Stories from our scholars, program updates, and news from across the
            Karta community.
          </p>
        </div>
      </section>

      <section className="blog-shell py-16 md:py-20">
        <div className="mx-auto max-w-6xl px-4 md:px-6">
          <div className="mb-10 flex flex-wrap gap-2">
            {blogCategories.map((category) => (
              <Link
                key={category}
                href={category === "All" ? "/blog" : `/blog?category=${category}`}
                scroll={false}
                className={`rounded-full px-5 py-2 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-karta-primary focus-visible:ring-offset-2 ${
                  activeCategory === category
                    ? "bg-karta-text/10 text-karta-text ring-1 ring-karta-text/10"
                    : "bg-white/90 text-[#7a6043] ring-1 ring-[#e6d5bc] hover:text-karta-text hover:ring-karta-text/10"
                }`}
              >
                {category}
              </Link>
            ))}
          </div>

          {activeCategory === "All" && featured && (
            <div className="mb-12">
              <BlogCard post={featured} featured />
            </div>
          )}

          {filteredPosts.length > 0 ? (
            <div className="grid gap-8 xl:gap-10 sm:grid-cols-2 lg:grid-cols-3">
              {filteredPosts.map((post) => (
                <BlogCard key={post.slug} post={post} />
              ))}
            </div>
          ) : (
            <p className="rounded-2xl border border-dashed border-[#e6d7c2] bg-white/90 py-16 text-center text-[#7a6043]">
              No posts in this category yet. Check back soon.
            </p>
          )}

          <p className="blog-meta mt-10 text-center text-sm">
            Showing {filteredPosts.length + (activeCategory === "All" && featured ? 1 : 0)} of{" "}
            {allPosts.length} articles
          </p>
        </div>
      </section>

      <section className="border-t border-[#eadbc7] bg-[#fff9f1] py-16 md:py-20">
        <div className="mx-auto max-w-3xl px-4 text-center md:px-6">
          <h2 className="blog-title text-3xl md:text-4xl">
            Ready to start your journey?
          </h2>
          <p className="blog-copy mt-3">
            Apply to the Karta Access Program and get mentorship support from
            school to university.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Button href="/apply#application-form">Apply to Karta</Button>
            <Button href="/" variant="outline">
              Back to Home
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
