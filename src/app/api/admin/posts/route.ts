import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { ADMIN_SESSION_COOKIE, isAdminSessionValid } from "@/lib/admin-auth";
import { deleteBlogPost, upsertBlogPost } from "@/lib/blog-store";

function unauthorized() {
  return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}

export async function GET() {
  const cookieStore = await cookies();
  if (!isAdminSessionValid(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return unauthorized();
  }

  return NextResponse.json({ ok: true });
}

export async function POST(request: Request) {
  const cookieStore = await cookies();
  if (!isAdminSessionValid(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return unauthorized();
  }

  const body = await request.json();

  const requiredFields = ["title", "excerpt", "content", "author", "date", "category"];
  for (const field of requiredFields) {
    if (!body[field] || String(body[field]).trim() === "") {
      return NextResponse.json(
        { error: `Missing required field: ${field}` },
        { status: 400 }
      );
    }
  }

  try {
    const post = await upsertBlogPost({
      originalSlug: body.originalSlug,
      slug: body.slug,
      title: body.title,
      excerpt: body.excerpt,
      content: body.content,
      author: body.author,
      date: body.date,
      category: body.category,
      featured: Boolean(body.featured),
      coverImage: body.coverImage,
      galleryImages: Array.isArray(body.galleryImages) ? body.galleryImages : [],
      status: body.status === "draft" ? "draft" : "published",
    });

    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath(`/blog/${post.slug}`);
    if (body.originalSlug && body.originalSlug !== post.slug) {
      revalidatePath(`/blog/${body.originalSlug}`);
    }
    revalidatePath("/admin");

    return NextResponse.json({ post });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Unable to save post." },
      { status: 400 }
    );
  }
}

export async function DELETE(request: Request) {
  const cookieStore = await cookies();
  if (!isAdminSessionValid(cookieStore.get(ADMIN_SESSION_COOKIE)?.value)) {
    return unauthorized();
  }

  const { slug } = (await request.json()) as { slug?: string };
  if (!slug?.trim()) {
    return NextResponse.json({ error: "Missing required field: slug" }, { status: 400 });
  }

  const deleted = await deleteBlogPost(slug);
  if (!deleted) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  revalidatePath("/");
  revalidatePath("/blog");
  revalidatePath(`/blog/${slug}`);
  revalidatePath("/admin");

  return NextResponse.json({ deletedSlug: slug });
}
