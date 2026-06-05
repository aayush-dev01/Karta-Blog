"use client";

import {
  useMemo,
  useState,
  useTransition,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import { PDFFont, PDFDocument, PDFPage, StandardFonts, rgb } from "pdf-lib";
import type { ApplyConfig, OptionItem } from "@/lib/apply-store";
import type {
  ApplicationPayload,
  ApplicationRecord,
  ApplicationStatus,
} from "@/lib/applications";
import type { BlogCategory, BlogPost } from "@/lib/blog-store";

type AdminDashboardProps = {
  initialPosts: BlogPost[];
  initialApplications: ApplicationRecord[];
  initialApplyConfig: ApplyConfig;
};

type BlogFormState = {
  originalSlug: string;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  date: string;
  category: Exclude<BlogCategory, "All">;
  featured: boolean;
  coverImage: string;
  galleryImages: string[];
};

type TabKey = "content" | "applications" | "form";

const emptyBlogForm: BlogFormState = {
  originalSlug: "",
  slug: "",
  title: "",
  excerpt: "",
  content: "",
  author: "Karta Team",
  date: new Date().toISOString().slice(0, 10),
  category: "Programs",
  featured: false,
  coverImage: "",
  galleryImages: [],
};

const applicationStatuses: ApplicationStatus[] = [
  "submitted",
  "reviewing",
  "shortlisted",
  "contacted",
  "closed",
];

const applicationExportFields: Array<{
  key: keyof ApplicationPayload;
  label: string;
}> = [
  { key: "firstName", label: "First Name" },
  { key: "lastName", label: "Last Name" },
  { key: "email", label: "Email" },
  { key: "phone", label: "Phone" },
  { key: "dateOfBirth", label: "Date of Birth" },
  { key: "gender", label: "Gender" },
  { key: "state", label: "State" },
  { key: "district", label: "District" },
  { key: "currentClass", label: "Current Class" },
  { key: "schoolType", label: "School Type" },
  { key: "school", label: "School" },
  { key: "program", label: "Program" },
  { key: "guardianName", label: "Guardian Name" },
  { key: "guardianPhone", label: "Guardian Phone" },
  { key: "message", label: "Applicant Statement" },
  { key: "consent", label: "Consent" },
];

function createBlogFormState(post?: BlogPost): BlogFormState {
  if (!post) return emptyBlogForm;
  return {
    originalSlug: post.slug,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    content: post.content,
    author: post.author,
    date: post.date,
    category: post.category,
    featured: Boolean(post.featured),
    coverImage: post.coverImage ?? "",
    galleryImages:
      post.galleryImages && post.galleryImages.length > 0
        ? post.galleryImages
        : post.coverImage
          ? [post.coverImage]
          : [],
  };
}

function createArrayItemId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function updateArrayItem<T>(
  items: T[],
  index: number,
  nextItem: T
) {
  return items.map((item, itemIndex) => (itemIndex === index ? nextItem : item));
}

function sanitizeFileSegment(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "") || "application";
}

function wrapCsvCell(value: string, maxLineLength = 50) {
  const normalized = value.replace(/\r\n/g, "\n").trim();
  if (!normalized) {
    return "";
  }

  const wrappedLines = normalized.split("\n").flatMap((paragraph) => {
    const words = paragraph.split(/\s+/).filter(Boolean);
    if (words.length === 0) {
      return [""];
    }

    const lines: string[] = [];
    let currentLine = "";

    for (const word of words) {
      const nextLine = currentLine ? `${currentLine} ${word}` : word;
      if (nextLine.length > maxLineLength && currentLine) {
        lines.push(currentLine);
        currentLine = word;
      } else {
        currentLine = nextLine;
      }
    }

    if (currentLine) {
      lines.push(currentLine);
    }

    return lines;
  });

  return wrappedLines.join("\n");
}

export function AdminDashboard({
  initialPosts,
  initialApplications,
  initialApplyConfig,
}: AdminDashboardProps) {
  const [activeTab, setActiveTab] = useState<TabKey>("content");
  const [posts, setPosts] = useState(initialPosts);
  const [applications, setApplications] = useState(initialApplications);
  const [blogForm, setBlogForm] = useState<BlogFormState>(emptyBlogForm);
  const [selectedApplicationId, setSelectedApplicationId] = useState(
    initialApplications[0]?.id ?? ""
  );
  const [selectedApplicationStatus, setSelectedApplicationStatus] =
    useState<ApplicationStatus>(initialApplications[0]?.status ?? "submitted");
  const [selectedApplicationNotes, setSelectedApplicationNotes] = useState(
    initialApplications[0]?.adminNotes ?? ""
  );
  const [applicationSearch, setApplicationSearch] = useState("");
  const [applicationStatusFilter, setApplicationStatusFilter] = useState<
    ApplicationStatus | "all"
  >("all");
  const [applyConfig, setApplyConfig] = useState(initialApplyConfig);
  const [statusMessage, setStatusMessage] = useState("");
  const [uploading, setUploading] = useState(false);
  const [deletingSlug, setDeletingSlug] = useState("");
  const [isPending, startTransition] = useTransition();

  const publishedCount = useMemo(
    () => posts.filter((post) => post.status === "published").length,
    [posts]
  );

  const selectedApplication = useMemo(
    () => applications.find((application) => application.id === selectedApplicationId),
    [applications, selectedApplicationId]
  );

  const filteredApplications = useMemo(() => {
    const query = applicationSearch.trim().toLowerCase();

    return applications.filter((application) => {
      if (
        applicationStatusFilter !== "all" &&
        application.status !== applicationStatusFilter
      ) {
        return false;
      }

      if (!query) {
        return true;
      }

      const haystack = [
        application.id,
        application.payload.firstName,
        application.payload.lastName,
        application.payload.email,
        application.payload.phone,
        application.payload.program,
        application.payload.state,
      ]
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [applicationSearch, applicationStatusFilter, applications]);

  function pickApplication(application: ApplicationRecord) {
    setSelectedApplicationId(application.id);
    setSelectedApplicationStatus(application.status);
    setSelectedApplicationNotes(application.adminNotes ?? "");
  }

  async function saveBlogPost(status: "draft" | "published") {
    setStatusMessage("");

    startTransition(async () => {
      const response = await fetch("/api/admin/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...blogForm, status }),
      });

      const data = await response.json();
      if (!response.ok) {
        setStatusMessage(data.error || "Unable to save post.");
        return;
      }

      const nextPost = data.post as BlogPost;
      setPosts((current) => {
        const remaining = current.filter(
          (post) =>
            post.slug !== nextPost.slug && post.slug !== blogForm.originalSlug
        );
        return [nextPost, ...remaining].sort(
          (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
        );
      });
      setBlogForm(createBlogFormState(nextPost));
      setStatusMessage(
        status === "published"
          ? "Post published successfully."
          : "Draft saved successfully."
      );
    });
  }

  async function handleUpload(file: File, target: "cover" | "gallery") {
    setUploading(true);
    setStatusMessage("");

    const body = new FormData();
    body.append("file", file);

    try {
      const response = await fetch("/api/admin/upload", {
        method: "POST",
        body,
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to upload image.");
      }

      setBlogForm((current) => {
        if (target === "cover") {
          return {
            ...current,
            coverImage: data.url,
            galleryImages: current.galleryImages.includes(data.url)
              ? current.galleryImages
              : [data.url, ...current.galleryImages],
          };
        }

        const nextGalleryImages = current.galleryImages.includes(data.url)
          ? current.galleryImages
          : [...current.galleryImages, data.url];

        return {
          ...current,
          coverImage: current.coverImage || data.url,
          galleryImages: nextGalleryImages,
        };
      });
      setStatusMessage(
        target === "cover"
          ? "Cover image uploaded successfully."
          : "Gallery image uploaded successfully."
      );
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Unable to upload image."
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleUploads(
    files: FileList | File[],
    target: "cover" | "gallery"
  ) {
    for (const file of Array.from(files)) {
      await handleUpload(file, target);
    }
  }

  async function deleteSelectedPost() {
    if (!blogForm.originalSlug) {
      setStatusMessage("Select a post to delete.");
      return;
    }

    const slugToDelete = blogForm.originalSlug;
    setDeletingSlug(slugToDelete);
    setStatusMessage("");

    try {
      const response = await fetch("/api/admin/posts", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: slugToDelete }),
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to delete post.");
      }

      setPosts((current) => current.filter((post) => post.slug !== slugToDelete));
      setBlogForm(emptyBlogForm);
      setStatusMessage("Post deleted successfully.");
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : "Unable to delete post."
      );
    } finally {
      setDeletingSlug("");
    }
  }

  async function saveApplicationStatus() {
    if (!selectedApplicationId) {
      return;
    }

    setStatusMessage("");
    startTransition(async () => {
      const response = await fetch("/api/admin/applications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedApplicationId,
          status: selectedApplicationStatus,
          adminNotes: selectedApplicationNotes,
        }),
      });
      const data = await response.json();

      if (!response.ok) {
        setStatusMessage(data.error || "Unable to update application.");
        return;
      }

      setApplications((current) =>
        current.map((application) =>
          application.id === selectedApplicationId
            ? {
                ...application,
                status: selectedApplicationStatus,
                adminNotes: selectedApplicationNotes,
              }
            : application
        )
      );
      setStatusMessage("Application updated successfully.");
    });
  }

  async function saveApplySettings() {
    setStatusMessage("");
    startTransition(async () => {
      const response = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(applyConfig),
      });
      const data = await response.json();

      if (!response.ok) {
        setStatusMessage(data.error || "Unable to save form settings.");
        return;
      }

      setApplyConfig(data.config as ApplyConfig);
      setStatusMessage("Apply page settings saved successfully.");
    });
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 md:px-6 md:py-14">
      <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
        <aside className="w-full rounded-[1.75rem] border border-karta-primary/10 bg-[#fff8ee] p-6 lg:sticky lg:top-28 lg:max-w-sm">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-karta-primary">
                Admin Dashboard
              </p>
              <h1 className="mt-3 text-2xl font-semibold text-karta-text">
                Website operations
              </h1>
            </div>
            <form action="/api/admin/logout" method="post">
              <button
                type="submit"
                className="rounded-full border border-karta-primary/20 px-4 py-2 text-sm font-semibold text-karta-text"
              >
                Log out
              </button>
            </form>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
            <div className="rounded-2xl bg-white p-4">
              <p className="text-sm text-karta-muted">Published posts</p>
              <p className="mt-2 text-3xl font-semibold text-karta-text">{publishedCount}</p>
            </div>
            <div className="rounded-2xl bg-white p-4">
              <p className="text-sm text-karta-muted">Applications</p>
              <p className="mt-2 text-3xl font-semibold text-karta-text">
                {applications.length}
              </p>
            </div>
            <div className="rounded-2xl bg-white p-4">
              <p className="text-sm text-karta-muted">Draft posts</p>
              <p className="mt-2 text-3xl font-semibold text-karta-text">
                {posts.length - publishedCount}
              </p>
            </div>
          </div>

          <div className="mt-8 space-y-3">
            {[
              { key: "content", label: "Content" },
              { key: "applications", label: "Applications" },
              { key: "form", label: "Apply Settings" },
            ].map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key as TabKey)}
                className={`w-full rounded-2xl px-4 py-3 text-left text-sm font-semibold transition-colors ${
                  activeTab === tab.key
                    ? "bg-karta-primary text-karta-text"
                    : "bg-white text-karta-text hover:bg-karta-light"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </aside>

        <section className="min-w-0 flex-1 rounded-[2rem] border border-karta-primary/10 bg-white p-6 shadow-[0_30px_80px_-60px_rgba(30,41,59,0.65)] md:p-8">
          <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.3em] text-karta-primary">
                {activeTab === "content"
                  ? "Content editor"
                  : activeTab === "applications"
                    ? "Applications inbox"
                    : "Form configuration"}
              </p>
              <h2 className="mt-2 text-3xl font-semibold text-karta-text">
                {activeTab === "content"
                  ? "Write, upload, publish"
                  : activeTab === "applications"
                    ? "Review incoming applicants"
                    : "Edit the apply experience"}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-karta-muted">
                {activeTab === "content"
                  ? "Create blog posts, add images, and publish updates to the live site."
                  : activeTab === "applications"
                    ? "Track submissions, update statuses, and keep internal notes for follow-up."
                    : "Change the apply page content, FAQs, program cards, and form option lists without editing code."}
              </p>
            </div>
            {statusMessage ? (
              <div className="rounded-2xl bg-karta-light px-4 py-3 text-sm text-karta-text">
                {statusMessage}
              </div>
            ) : null}
          </div>

          {activeTab === "content" ? (
            <ContentTab
              posts={posts}
              form={blogForm}
              uploading={uploading}
              deletingSlug={deletingSlug}
              isPending={isPending}
              onSelectPost={(post) => setBlogForm(createBlogFormState(post))}
              onNewPost={() => setBlogForm(emptyBlogForm)}
              onFormChange={setBlogForm}
              onUpload={handleUploads}
              onSave={saveBlogPost}
              onDelete={deleteSelectedPost}
            />
          ) : null}

          {activeTab === "applications" ? (
            <ApplicationsTab
              applications={applications}
              filteredApplications={filteredApplications}
              selectedApplication={selectedApplication}
              selectedApplicationId={selectedApplicationId}
              selectedStatus={selectedApplicationStatus}
              selectedNotes={selectedApplicationNotes}
              searchValue={applicationSearch}
              statusFilter={applicationStatusFilter}
              isPending={isPending}
              onPick={pickApplication}
              onSearchChange={setApplicationSearch}
              onStatusFilterChange={setApplicationStatusFilter}
              onStatusChange={setSelectedApplicationStatus}
              onNotesChange={setSelectedApplicationNotes}
              onSave={saveApplicationStatus}
            />
          ) : null}

          {activeTab === "form" ? (
            <ApplySettingsTab
              config={applyConfig}
              isPending={isPending}
              onChange={setApplyConfig}
              onSave={saveApplySettings}
            />
          ) : null}
        </section>
      </div>
    </div>
  );
}

type ContentTabProps = {
  posts: BlogPost[];
  form: BlogFormState;
  uploading: boolean;
  deletingSlug: string;
  isPending: boolean;
  onSelectPost: (post: BlogPost) => void;
  onNewPost: () => void;
  onFormChange: Dispatch<SetStateAction<BlogFormState>>;
  onUpload: (files: FileList | File[], target: "cover" | "gallery") => Promise<void>;
  onSave: (status: "draft" | "published") => Promise<void>;
  onDelete: () => Promise<void>;
};

function ContentTab({
  posts,
  form,
  uploading,
  deletingSlug,
  isPending,
  onSelectPost,
  onNewPost,
  onFormChange,
  onUpload,
  onSave,
  onDelete,
}: ContentTabProps) {
  return (
    <div className="mt-8 grid gap-8 xl:grid-cols-[320px_minmax(0,1fr)]">
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-karta-text">
            Existing posts
          </h3>
          <button
            type="button"
            onClick={onNewPost}
            className="text-sm font-semibold text-karta-primary"
          >
            New post
          </button>
        </div>
        <div className="space-y-3">
          {posts.map((post) => (
            <button
              key={post.slug}
              type="button"
              onClick={() => onSelectPost(post)}
              className={`w-full rounded-2xl border p-4 text-left transition-colors ${
                form.originalSlug === post.slug
                  ? "border-karta-primary bg-karta-light"
                  : "border-karta-primary/10 bg-[#fffaf3] hover:border-karta-primary/35"
              }`}
            >
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-karta-text">{post.title}</p>
                <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-karta-primary">
                  {post.status}
                </span>
              </div>
              <p className="mt-2 text-xs text-karta-muted">
                {post.category} · {post.date}
              </p>
            </button>
          ))}
        </div>
      </div>

      <div>
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-karta-primary/10 bg-[#fffaf3] px-5 py-4">
          <div>
            <p className="text-sm font-semibold text-karta-text">
              {form.originalSlug ? "Editing existing post" : "Creating a new post"}
            </p>
            <p className="mt-1 text-xs text-karta-muted">
              {form.originalSlug
                ? `Current slug: ${form.originalSlug}`
                : "Start with a blank draft so existing posts stay untouched until you pick one to edit."}
            </p>
          </div>
          {form.originalSlug ? (
            <button
              type="button"
              disabled={isPending || deletingSlug === form.originalSlug}
              onClick={() => void onDelete()}
              className="rounded-full border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 disabled:opacity-60"
            >
              {deletingSlug === form.originalSlug ? "Deleting..." : "Delete post"}
            </button>
          ) : null}
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <label className="text-sm text-karta-text">
            <span className="mb-2 block font-medium">Title</span>
            <input
              value={form.title}
              onChange={(e) => onFormChange((current) => ({ ...current, title: e.target.value }))}
              className="w-full rounded-xl border border-karta-gray px-4 py-3"
            />
          </label>
          <label className="text-sm text-karta-text">
            <span className="mb-2 block font-medium">Slug</span>
            <input
              value={form.slug}
              onChange={(e) => onFormChange((current) => ({ ...current, slug: e.target.value }))}
              className="w-full rounded-xl border border-karta-gray px-4 py-3"
              placeholder="leave blank to auto-generate"
            />
          </label>
          <label className="text-sm text-karta-text">
            <span className="mb-2 block font-medium">Author</span>
            <input
              value={form.author}
              onChange={(e) =>
                onFormChange((current) => ({ ...current, author: e.target.value }))
              }
              className="w-full rounded-xl border border-karta-gray px-4 py-3"
            />
          </label>
          <label className="text-sm text-karta-text">
            <span className="mb-2 block font-medium">Publish date</span>
            <input
              type="date"
              value={form.date}
              onChange={(e) => onFormChange((current) => ({ ...current, date: e.target.value }))}
              className="w-full rounded-xl border border-karta-gray px-4 py-3"
            />
          </label>
          <label className="text-sm text-karta-text">
            <span className="mb-2 block font-medium">Category</span>
            <select
              value={form.category}
              onChange={(e) =>
                onFormChange((current) => ({
                  ...current,
                  category: e.target.value as BlogFormState["category"],
                }))
              }
              className="w-full rounded-xl border border-karta-gray px-4 py-3"
            >
              <option value="Programs">Programs</option>
              <option value="Stories">Stories</option>
              <option value="News">News</option>
              <option value="Events">Events</option>
            </select>
          </label>
          <label className="flex items-center gap-3 rounded-xl border border-karta-gray px-4 py-3 text-sm text-karta-text">
            <input
              type="checkbox"
              checked={form.featured}
              onChange={(e) =>
                onFormChange((current) => ({ ...current, featured: e.target.checked }))
              }
            />
            Mark as featured post
          </label>
        </div>

        <label className="mt-6 block text-sm text-karta-text">
          <span className="mb-2 block font-medium">Excerpt</span>
          <textarea
            rows={3}
            value={form.excerpt}
            onChange={(e) => onFormChange((current) => ({ ...current, excerpt: e.target.value }))}
            className="w-full rounded-xl border border-karta-gray px-4 py-3"
          />
        </label>

        <div className="mt-6 grid gap-4 rounded-2xl border border-dashed border-karta-primary/25 bg-karta-light/70 p-5 md:grid-cols-[1fr_auto] md:items-center">
          <div>
            <p className="text-sm font-medium text-karta-text">Cover image</p>
            <p className="mt-1 text-sm text-karta-muted">
              Upload an image and we&apos;ll place it on the article card and post page.
            </p>
            {form.coverImage ? (
              <p className="mt-2 break-all text-xs text-karta-primary">{form.coverImage}</p>
            ) : null}
          </div>
          <label className="inline-flex cursor-pointer items-center justify-center rounded-full bg-karta-primary px-5 py-3 text-sm font-semibold text-karta-text">
            {uploading ? "Uploading..." : "Upload image"}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                    void onUpload([file], "cover");
                }
              }}
            />
          </label>
        </div>

        <div className="mt-4 rounded-2xl border border-dashed border-karta-primary/25 bg-white p-5">
          <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-sm font-medium text-karta-text">Gallery images</p>
              <p className="mt-1 text-sm text-karta-muted">
                Add multiple images for the blog post and choose any one as the cover.
              </p>
            </div>
            <label className="inline-flex cursor-pointer items-center justify-center rounded-full bg-karta-primary px-5 py-3 text-sm font-semibold text-karta-text">
              {uploading ? "Uploading..." : "Add gallery image"}
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  const files = e.target.files;
                  if (files?.length) {
                    void onUpload(files, "gallery");
                  }
                }}
              />
            </label>
          </div>

          {form.galleryImages.length > 0 ? (
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {form.galleryImages.map((imageUrl, index) => (
                <div
                  key={imageUrl}
                  className="rounded-2xl border border-karta-primary/10 bg-[#fffaf3] p-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-karta-primary">
                        {index === 0 ? "Image 1" : `Image ${index + 1}`}
                      </p>
                      <p className="mt-2 break-all text-xs text-karta-muted">{imageUrl}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        onFormChange((current) => {
                          const nextGalleryImages = current.galleryImages.filter(
                            (value) => value !== imageUrl
                          );

                          return {
                            ...current,
                            coverImage:
                              current.coverImage === imageUrl
                                ? nextGalleryImages[0] ?? ""
                                : current.coverImage,
                            galleryImages: nextGalleryImages,
                          };
                        })
                      }
                      className="text-xs font-semibold text-red-600"
                    >
                      Remove
                    </button>
                  </div>

                  {imageUrl === form.coverImage ? (
                    <p className="mt-3 text-xs font-semibold text-karta-primary">
                      Used as cover image
                    </p>
                  ) : (
                    <button
                      type="button"
                      onClick={() =>
                        onFormChange((current) => ({
                          ...current,
                          coverImage: imageUrl,
                        }))
                      }
                      className="mt-3 text-xs font-semibold text-karta-primary"
                    >
                      Set as cover
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-4 text-sm text-karta-muted">
              No gallery images added yet.
            </p>
          )}
        </div>

        <label className="mt-6 block text-sm text-karta-text">
          <span className="mb-2 block font-medium">Body content</span>
          <textarea
            rows={18}
            value={form.content}
            onChange={(e) => onFormChange((current) => ({ ...current, content: e.target.value }))}
            className="w-full rounded-2xl border border-karta-gray px-4 py-3 font-mono text-sm"
            placeholder="Write in Markdown..."
          />
        </label>

        <div className="mt-8 flex flex-wrap gap-3">
          <button
            type="button"
            disabled={isPending}
            onClick={() => void onSave("draft")}
            className="rounded-full border border-karta-primary/20 px-6 py-3 text-sm font-semibold text-karta-text disabled:opacity-60"
          >
            Save draft
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => void onSave("published")}
            className="rounded-full bg-karta-primary px-6 py-3 text-sm font-semibold text-karta-text disabled:opacity-60"
          >
            Publish post
          </button>
        </div>
      </div>
    </div>
  );
}

type ApplicationsTabProps = {
  applications: ApplicationRecord[];
  filteredApplications: ApplicationRecord[];
  selectedApplication?: ApplicationRecord;
  selectedApplicationId: string;
  selectedStatus: ApplicationStatus;
  selectedNotes: string;
  searchValue: string;
  statusFilter: ApplicationStatus | "all";
  isPending: boolean;
  onPick: (application: ApplicationRecord) => void;
  onSearchChange: (value: string) => void;
  onStatusFilterChange: (status: ApplicationStatus | "all") => void;
  onStatusChange: (status: ApplicationStatus) => void;
  onNotesChange: (notes: string) => void;
  onSave: () => Promise<void>;
};

function ApplicationsTab({
  applications,
  filteredApplications,
  selectedApplication,
  selectedApplicationId,
  selectedStatus,
  selectedNotes,
  searchValue,
  statusFilter,
  isPending,
  onPick,
  onSearchChange,
  onStatusFilterChange,
  onStatusChange,
  onNotesChange,
  onSave,
}: ApplicationsTabProps) {
  function getApplicationExportRows(sourceApplications: ApplicationRecord[]) {
    return sourceApplications.map((application) => {
      const payloadValues = applicationExportFields.map(({ key }) => {
        const rawValue = application.payload[key] ?? "";
        return key === "message" ? wrapCsvCell(String(rawValue)) : rawValue;
      });

      return [
        application.id,
        application.submittedAt,
        application.status,
        application.adminNotes ?? "",
        ...payloadValues,
      ];
    });
  }

  function downloadBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportApplicationsCsv() {
    const header = [
      "Reference ID",
      "Submitted At",
      "Status",
      "Admin Notes",
      ...applicationExportFields.map((field) => field.label),
    ];
    const rows = getApplicationExportRows(applications);

    const csv = [header, ...rows]
      .map((row) =>
        row
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    downloadBlob(blob, "karta-applications.csv");
  }

  async function exportApplicationsXlsx() {
    const XLSX = await import("xlsx");
    const header = [
      "Reference ID",
      "Submitted At",
      "Status",
      "Admin Notes",
      ...applicationExportFields.map((field) => field.label),
    ];
    const rows = getApplicationExportRows(applications);
    const worksheet = XLSX.utils.aoa_to_sheet([header, ...rows]);

    worksheet["!cols"] = [
      { wch: 22 },
      { wch: 22 },
      { wch: 14 },
      { wch: 28 },
      { wch: 16 },
      { wch: 16 },
      { wch: 30 },
      { wch: 18 },
      { wch: 16 },
      { wch: 16 },
      { wch: 18 },
      { wch: 18 },
      { wch: 28 },
      { wch: 24 },
      { wch: 18 },
      { wch: 18 },
      { wch: 60 },
      { wch: 14 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Applications");
    const workbookArray = XLSX.write(workbook, {
      bookType: "xlsx",
      type: "array",
    });

    const blob = new Blob([workbookArray], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    downloadBlob(blob, "karta-applications.xlsx");
  }

  async function createApplicationPdf(application: ApplicationRecord) {
    const doc = await PDFDocument.create();
    const helvetica = await doc.embedFont(StandardFonts.Helvetica);
    const helveticaBold = await doc.embedFont(StandardFonts.HelveticaBold);
    const [logoBytes, starBytes] = await Promise.all([
      fetch("/karta-logo-cropped.jpg").then((response) => response.arrayBuffer()),
      fetch("/karta-star.png").then((response) => response.arrayBuffer()),
    ]);
    const logo = await doc.embedJpg(logoBytes);
    const star = await doc.embedPng(starBytes);

    const pageWidth = 595;
    const pageHeight = 842;
    const margin = 40;
    const lineHeight = 13;
    const textSize = 9.5;
    const labelSize = 7.5;
    const headingSize = 12;
    const bodyWidth = pageWidth - margin * 2;
    const headerHeight = 104;
    const contentTop = pageHeight - 134;
    const footerY = 28;
    const colors = {
      ink: rgb(0.18, 0.13, 0.08),
      muted: rgb(0.46, 0.36, 0.26),
      accent: rgb(0.91, 0.6, 0.0),
      accentSoft: rgb(0.99, 0.96, 0.9),
      border: rgb(0.91, 0.84, 0.73),
      panel: rgb(1, 0.985, 0.96),
      white: rgb(1, 1, 1),
    };

    function wrapText(
      text: string,
      font: PDFFont,
      size: number,
      maxWidthValue: number
    ) {
      const words = text.split(" ");
      const lines: string[] = [];
      let currentLine = "";

      for (const word of words) {
        const nextLine = currentLine ? `${currentLine} ${word}` : word;
        if (font.widthOfTextAtSize(nextLine, size) > maxWidthValue && currentLine) {
          lines.push(currentLine);
          currentLine = word;
        } else {
          currentLine = nextLine;
        }
      }

      if (currentLine) {
        lines.push(currentLine);
      }

      return lines;
    }

    function trimLineToWidth(text: string, font: PDFFont, size: number, maxWidthValue: number) {
      if (font.widthOfTextAtSize(text, size) <= maxWidthValue) {
        return text;
      }

      let candidate = text;
      while (candidate.length > 1) {
        candidate = candidate.slice(0, -1).trimEnd();
        const nextValue = `${candidate}…`;
        if (font.widthOfTextAtSize(nextValue, size) <= maxWidthValue) {
          return nextValue;
        }
      }

      return "…";
    }

    function fitTextToHeight(
      text: string,
      font: PDFFont,
      size: number,
      maxWidthValue: number,
      maxHeight: number
    ) {
      const maxLines = Math.max(1, Math.floor(maxHeight / lineHeight));
      const lines = wrapText(text || "-", font, size, maxWidthValue);
      if (lines.length <= maxLines) {
        return { lines, truncated: false };
      }

      const fitted = lines.slice(0, maxLines);
      fitted[maxLines - 1] = trimLineToWidth(
        fitted[maxLines - 1],
        font,
        size,
        maxWidthValue
      );

      if (!fitted[maxLines - 1].endsWith("…")) {
        fitted[maxLines - 1] = trimLineToWidth(
          `${fitted[maxLines - 1]}…`,
          font,
          size,
          maxWidthValue
        );
      }

      return { lines: fitted, truncated: true };
    }

    function drawLetterhead(page: PDFPage, pageNumber: number) {
      page.drawRectangle({
        x: 0,
        y: pageHeight - headerHeight,
        width: pageWidth,
        height: headerHeight,
        color: colors.accentSoft,
      });
      page.drawRectangle({
        x: 0,
        y: pageHeight - 8,
        width: pageWidth,
        height: 8,
        color: colors.accent,
      });

      const logoWidth = 102;
      const logoHeight = (logo.height / logo.width) * logoWidth;
      page.drawImage(logo, {
        x: margin,
        y: pageHeight - 78,
        width: logoWidth,
        height: logoHeight,
      });

      page.drawText("Application Dossier", {
        x: pageWidth - margin - 170,
        y: pageHeight - 38,
        font: helveticaBold,
        size: 17,
        color: colors.ink,
      });

      page.drawText("Karta Initiative India Foundation", {
        x: pageWidth - margin - 170,
        y: pageHeight - 56,
        font: helvetica,
        size: 9,
        color: colors.muted,
      });

      page.drawText(`Page ${pageNumber} of 2`, {
        x: pageWidth - margin - 44,
        y: pageHeight - 74,
        font: helvetica,
        size: 8,
        color: colors.muted,
      });
    }

    function drawFooter(page: PDFPage) {
      page.drawLine({
        start: { x: margin, y: footerY + 12 },
        end: { x: pageWidth - margin, y: footerY + 12 },
        thickness: 1,
        color: colors.border,
      });
      page.drawText("Confidential applicant record", {
        x: margin,
        y: footerY,
        font: helvetica,
        size: 8,
        color: colors.muted,
      });
      page.drawText("Karta Initiative India Foundation", {
        x: pageWidth - margin - 125,
        y: footerY,
        font: helvetica,
        size: 8,
        color: colors.muted,
      });
    }

    function createStyledPage(pageNumber: number) {
      const page = doc.addPage([pageWidth, pageHeight]);
      drawLetterhead(page, pageNumber);
      drawFooter(page);
      return page;
    }

    function drawWrappedText(
      page: PDFPage,
      lines: string[],
      x: number,
      y: number,
      font: PDFFont,
      size: number
    ) {
      for (const line of lines) {
        page.drawText(line, { x, y, font, size, color: rgb(0.1, 0.1, 0.1) });
        y -= lineHeight;
      }
      return y;
    }

    function drawSectionTitle(page: PDFPage, title: string, y: number) {
      page.drawRectangle({
        x: margin,
        y: y - 6,
        width: bodyWidth,
        height: 22,
        color: colors.panel,
        borderColor: colors.border,
        borderWidth: 1,
      });
      page.drawText(title, {
        x: margin + 12,
        y,
        font: helveticaBold,
        size: headingSize,
        color: colors.ink,
      });
      return y - 28;
    }

    function drawStatusBadge(page: PDFPage, status: string, x: number, y: number) {
      const badgeText = status.charAt(0).toUpperCase() + status.slice(1);
      const textWidth = helveticaBold.widthOfTextAtSize(badgeText, 8.5);
      const badgeWidth = textWidth + 18;

      page.drawRectangle({
        x,
        y: y - 5,
        width: badgeWidth,
        height: 18,
        color: colors.accent,
      });
      page.drawText(badgeText, {
        x: x + 9,
        y,
        font: helveticaBold,
        size: 8.5,
        color: colors.white,
      });
    }

    function drawSummaryCard(
      page: PDFPage,
      x: number,
      y: number,
      width: number,
      height: number,
      title: string,
      entries: Array<[string, string]>
    ) {
      page.drawRectangle({
        x,
        y: y - height,
        width,
        height,
        color: colors.white,
        borderColor: colors.border,
        borderWidth: 1,
      });
      page.drawText(title, {
        x: x + 12,
        y: y - 14,
        font: helveticaBold,
        size: 10,
        color: colors.ink,
      });
      let cursorY = y - 32;
      for (const [label, value] of entries) {
        page.drawText(label.toUpperCase(), {
          x: x + 12,
          y: cursorY,
          font: helveticaBold,
          size: labelSize,
          color: colors.muted,
        });
        cursorY -= 10;

        const lines = fitTextToHeight(value || "-", helvetica, textSize, width - 24, 24).lines;
        for (const line of lines) {
          page.drawText(line, {
            x: x + 12,
            y: cursorY,
            font: helvetica,
            size: textSize,
            color: colors.ink,
          });
          cursorY -= lineHeight;
        }
        cursorY -= 6;
      }
    }

    function drawGridSection(
      page: PDFPage,
      y: number,
      title: string,
      entries: Array<[string, string]>
    ) {
      y = drawSectionTitle(page, title, y);
      const half = Math.ceil(entries.length / 2);
      const leftEntries = entries.slice(0, half);
      const rightEntries = entries.slice(half);
      const columnWidth = (bodyWidth - 16) / 2;
      const boxHeight = 164;

      drawSummaryCard(page, margin, y, columnWidth, boxHeight, "Profile", leftEntries);
      drawSummaryCard(
        page,
        margin + columnWidth + 16,
        y,
        columnWidth,
        boxHeight,
        "Context",
        rightEntries
      );

      return y - boxHeight - 10;
    }

    function drawTextPanel(
      page: PDFPage,
      y: number,
      title: string,
      text: string,
      panelHeight: number
    ) {
      y = drawSectionTitle(page, title, y);
      page.drawRectangle({
        x: margin,
        y: y - panelHeight,
        width: bodyWidth,
        height: panelHeight,
        color: colors.white,
        borderColor: colors.border,
        borderWidth: 1,
      });
      const fitted = fitTextToHeight(text, helvetica, textSize, bodyWidth - 24, panelHeight - 22);
      drawWrappedText(page, fitted.lines, margin + 12, y - 18, helvetica, textSize);
      return { nextY: y - panelHeight - 10, truncated: fitted.truncated };
    }

    function drawSignatureArea(page: PDFPage, y: number) {
      const blockHeight = 106;
      page.drawRectangle({
        x: margin,
        y: y - blockHeight,
        width: bodyWidth,
        height: blockHeight,
        color: colors.panel,
        borderColor: colors.border,
        borderWidth: 1,
      });
      page.drawText("Review and sign-off", {
        x: margin + 12,
        y: y - 16,
        font: helveticaBold,
        size: headingSize,
        color: colors.ink,
      });
      page.drawText("Reviewer name", {
        x: margin + 16,
        y: y - 48,
        font: helvetica,
        size: 9,
        color: colors.muted,
      });
      page.drawText("Signature", {
        x: margin + bodyWidth / 2 + 10,
        y: y - 48,
        font: helvetica,
        size: 9,
        color: colors.muted,
      });
      page.drawText("Review date", {
        x: margin + 16,
        y: y - 84,
        font: helvetica,
        size: 9,
        color: colors.muted,
      });
      page.drawText("Decision / remarks", {
        x: margin + bodyWidth / 2 + 10,
        y: y - 84,
        font: helvetica,
        size: 9,
        color: colors.muted,
      });
      page.drawLine({
        start: { x: margin + 16, y: y - 56 },
        end: { x: margin + bodyWidth / 2 - 10, y: y - 56 },
        thickness: 1,
        color: colors.border,
      });
      page.drawLine({
        start: { x: margin + bodyWidth / 2 + 10, y: y - 56 },
        end: { x: pageWidth - margin - 16, y: y - 56 },
        thickness: 1,
        color: colors.border,
      });
      page.drawLine({
        start: { x: margin + 16, y: y - 92 },
        end: { x: margin + bodyWidth / 2 - 10, y: y - 92 },
        thickness: 1,
        color: colors.border,
      });
      page.drawLine({
        start: { x: margin + bodyWidth / 2 + 10, y: y - 92 },
        end: { x: pageWidth - margin - 16, y: y - 92 },
        thickness: 1,
        color: colors.border,
      });
    }

    const pageOne = createStyledPage(1);
    const pageTwo = createStyledPage(2);
    let page = pageOne;
    let y = contentTop;

    page.drawImage(star, {
      x: margin,
      y: y - 2,
      width: 18,
      height: 18,
    });
    page.drawText(`${application.payload.firstName} ${application.payload.lastName}`, {
      x: margin + 26,
      y: y + 2,
      font: helveticaBold,
      size: 18,
      color: colors.ink,
    });
    y -= 16;

    page.drawText(application.payload.program, {
      x: margin + 26,
      y,
      font: helvetica,
      size: 10,
      color: colors.muted,
    });
    y -= 22;

    page.drawRectangle({
      x: margin,
      y: y - 18,
      width: bodyWidth,
      height: 44,
      color: colors.white,
      borderColor: colors.border,
      borderWidth: 1,
    });
    page.drawText(`Reference ID: ${application.id}`, {
      x: margin + 14,
      y: y + 10,
      font: helveticaBold,
      size: 10,
      color: colors.ink,
    });
    page.drawText(`Generated: ${new Date().toLocaleString("en-IN")}`, {
      x: margin + 14,
      y: y - 4,
      font: helvetica,
      size: 8.5,
      color: colors.muted,
    });
    drawStatusBadge(page, application.status, pageWidth - margin - 90, y + 7);
    page.drawText(`Submitted: ${application.submittedAt}`, {
      x: pageWidth - margin - 165,
      y: y - 4,
      font: helvetica,
      size: 8.5,
      color: colors.muted,
    });
    y -= 34;

    const leftSummary: Array<[string, string]> = [
      ["Email", application.payload.email],
      ["Phone", application.payload.phone],
      ["Program", application.payload.program],
      ["Current class", application.payload.currentClass],
    ];
    const rightSummary: Array<[string, string]> = [
      ["State / District", `${application.payload.state} / ${application.payload.district}`],
      ["School", application.payload.school],
      ["Guardian", application.payload.guardianName ?? "Not provided"],
      ["Guardian phone", application.payload.guardianPhone ?? "Not provided"],
    ];
    const cardWidth = (bodyWidth - 16) / 2;
    drawSummaryCard(page, margin, y, cardWidth, 124, "Applicant summary", leftSummary);
    drawSummaryCard(
      page,
      margin + cardWidth + 16,
      y,
      cardWidth,
      124,
      "Contact and school",
      rightSummary
    );
    y -= 136;

    const fields: Array<[string, string]> = [
      ["Name", `${application.payload.firstName} ${application.payload.lastName}`],
      ["Date of birth", application.payload.dateOfBirth],
      ["Gender", application.payload.gender],
      ["State", application.payload.state],
      ["District", application.payload.district],
      ["School type", application.payload.schoolType],
      ["Consent", application.payload.consent],
      ["Submitted at", application.submittedAt],
      ["Reference ID", application.id],
    ];
    y = drawGridSection(page, y, "Applicant details", fields);

    const messageResult = drawTextPanel(
      page,
      y,
      "Applicant statement",
      application.payload.message || "No response provided.",
      168
    );

    page = pageTwo;
    y = contentTop;

    const notesText = application.adminNotes || "No internal notes.";
    const overflowNote = messageResult.truncated
      ? "\n\nNote: applicant statement was shortened to keep this dossier within two pages."
      : "";
    const notesResult = drawTextPanel(
      page,
      y,
      "Internal notes and review context",
      `${notesText}${overflowNote}`,
      214
    );
    y = notesResult.nextY;

    const reviewSummary: Array<[string, string]> = [
      ["Application status", application.status],
      ["Consent confirmation", application.payload.consent],
      ["Submission timestamp", application.submittedAt],
      ["District / state", `${application.payload.district}, ${application.payload.state}`],
    ];
    drawSummaryCard(page, margin, y, bodyWidth, 124, "Review summary", reviewSummary);
    y -= 136;

    const truncationNote =
      notesResult.truncated ||
      messageResult.truncated;
    if (truncationNote) {
      page.drawText(
        "Some long narrative content was condensed to preserve the two-page review format.",
        {
          x: margin,
          y,
          font: helvetica,
          size: 8,
          color: colors.muted,
        }
      );
      y -= 18;
    }

    drawSignatureArea(page, y);

    return doc.save();
  }

  async function exportApplicationsPdf() {
    for (const application of filteredApplications) {
      const pdfBytes = await createApplicationPdf(application);
      const normalizedPdfBytes = new Uint8Array(Array.from(pdfBytes));
      const blob = new Blob([normalizedPdfBytes], { type: "application/pdf" });
      const applicantName = sanitizeFileSegment(
        `${application.payload.firstName}-${application.payload.lastName}`
      );
      downloadBlob(blob, `${applicantName}-${application.id}.pdf`);
      await new Promise((resolve) => window.setTimeout(resolve, 150));
    }

    if (filteredApplications.length === 0) {
      return;
    }
  }

  return (
    <div className="mt-8 grid gap-8 xl:grid-cols-[340px_minmax(0,1fr)]">
      <div className="space-y-3">
        <div className="rounded-2xl border border-karta-primary/10 bg-[#fffaf3] p-4">
          <div className="grid gap-3">
            <input
              value={searchValue}
              onChange={(e) => onSearchChange(e.target.value)}
              className="w-full rounded-xl border border-karta-gray px-4 py-3 text-sm"
              placeholder="Search name, email, state, program..."
            />
            <select
              value={statusFilter}
              onChange={(e) =>
                onStatusFilterChange(e.target.value as ApplicationStatus | "all")
              }
              className="w-full rounded-xl border border-karta-gray px-4 py-3 text-sm"
            >
              <option value="all">All statuses</option>
              {applicationStatuses.map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={exportApplicationsCsv}
                disabled={applications.length === 0}
                className="rounded-full border border-karta-primary/20 px-4 py-3 text-sm font-semibold text-karta-text disabled:opacity-60"
              >
                Export all CSV
              </button>
              <button
                type="button"
                onClick={() => void exportApplicationsXlsx()}
                disabled={applications.length === 0}
                className="rounded-full border border-karta-primary/20 px-4 py-3 text-sm font-semibold text-karta-text disabled:opacity-60"
              >
                Export all XLSX
              </button>
              <button
                type="button"
                onClick={() => void exportApplicationsPdf()}
                disabled={filteredApplications.length === 0}
                className="rounded-full bg-karta-primary px-4 py-3 text-sm font-semibold text-karta-text disabled:opacity-60"
              >
                Export individual PDFs
              </button>
            </div>
            <p className="text-xs text-karta-muted">
              XLSX files can be opened directly in Microsoft Excel or imported into Google
              Sheets.
            </p>
            <p className="text-xs text-karta-muted">
              Showing {filteredApplications.length} of {applications.length} applications
            </p>
          </div>
        </div>

        {filteredApplications.map((application) => (
          <button
            key={application.id}
            type="button"
            onClick={() => onPick(application)}
            className={`w-full rounded-2xl border p-4 text-left transition-colors ${
              selectedApplicationId === application.id
                ? "border-karta-primary bg-karta-light"
                : "border-karta-primary/10 bg-white hover:border-karta-primary/35"
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-karta-text">
                {application.payload.firstName} {application.payload.lastName}
              </p>
              <span className="rounded-full bg-white px-3 py-1 text-xs font-semibold capitalize text-karta-primary">
                {application.status}
              </span>
            </div>
            <p className="mt-2 text-xs text-karta-muted">{application.payload.program}</p>
            <p className="mt-1 text-xs text-karta-muted">{application.id}</p>
          </button>
        ))}
        {filteredApplications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-karta-primary/15 bg-karta-light/60 p-6 text-sm text-karta-muted">
            No applications match the current filters.
          </div>
        ) : null}
      </div>

      {selectedApplication ? (
        <div className="rounded-[1.75rem] border border-karta-primary/10 bg-[#fffdf8] p-6">
          <div className="grid gap-4 md:grid-cols-2">
            <InfoBlock label="Reference ID" value={selectedApplication.id} />
            <InfoBlock
              label="Submitted"
              value={new Date(selectedApplication.submittedAt).toLocaleString("en-IN")}
            />
            <InfoBlock
              label="Applicant"
              value={`${selectedApplication.payload.firstName} ${selectedApplication.payload.lastName}`}
            />
            <InfoBlock label="Program" value={selectedApplication.payload.program} />
            <InfoBlock label="Email" value={selectedApplication.payload.email} />
            <InfoBlock label="Phone" value={selectedApplication.payload.phone} />
            <InfoBlock label="State" value={selectedApplication.payload.state} />
            <InfoBlock label="School" value={selectedApplication.payload.school} />
          </div>

          <div className="mt-6 grid gap-6 md:grid-cols-2">
            <label className="text-sm text-karta-text">
              <span className="mb-2 block font-medium">Application status</span>
              <select
                value={selectedStatus}
                onChange={(e) => onStatusChange(e.target.value as ApplicationStatus)}
                className="w-full rounded-xl border border-karta-gray px-4 py-3"
              >
                {applicationStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
            <div className="text-sm text-karta-text">
              <span className="mb-2 block font-medium">Guardian contact</span>
              <div className="rounded-xl border border-karta-gray bg-white px-4 py-3">
                <p>{selectedApplication.payload.guardianName || "Not provided"}</p>
                <p className="mt-1 text-karta-muted">
                  {selectedApplication.payload.guardianPhone || "No guardian phone"}
                </p>
              </div>
            </div>
          </div>

          <label className="mt-6 block text-sm text-karta-text">
            <span className="mb-2 block font-medium">Applicant response</span>
            <textarea
              rows={8}
              readOnly
              value={selectedApplication.payload.message}
              className="w-full rounded-2xl border border-karta-gray bg-white px-4 py-3"
            />
          </label>

          <label className="mt-6 block text-sm text-karta-text">
            <span className="mb-2 block font-medium">Internal notes</span>
            <textarea
              rows={6}
              value={selectedNotes}
              onChange={(e) => onNotesChange(e.target.value)}
              className="w-full rounded-2xl border border-karta-gray bg-white px-4 py-3"
              placeholder="Add follow-up notes, call outcomes, decision context..."
            />
          </label>

          <div className="mt-6">
            <button
              type="button"
              disabled={isPending}
              onClick={() => void onSave()}
              className="rounded-full bg-karta-primary px-6 py-3 text-sm font-semibold text-karta-text disabled:opacity-60"
            >
              Save application update
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-[1.75rem] border border-dashed border-karta-primary/15 bg-karta-light/60 p-8 text-sm text-karta-muted">
          Applications will appear here as soon as people submit the form.
        </div>
      )}
    </div>
  );
}

function InfoBlock({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-karta-primary/10 bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-karta-muted">
        {label}
      </p>
      <p className="mt-2 text-sm text-karta-text">{value}</p>
    </div>
  );
}

type ApplySettingsTabProps = {
  config: ApplyConfig;
  isPending: boolean;
  onChange: Dispatch<SetStateAction<ApplyConfig>>;
  onSave: () => Promise<void>;
};

function ApplySettingsTab({
  config,
  isPending,
  onChange,
  onSave,
}: ApplySettingsTabProps) {
  return (
    <div className="mt-8 space-y-8">
      <section className="rounded-[1.75rem] border border-karta-primary/10 bg-[#fffaf3] p-6">
        <h3 className="text-xl font-semibold text-karta-text">Page basics</h3>
        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <label className="text-sm text-karta-text">
            <span className="mb-2 block font-medium">Contact email</span>
            <input
              value={config.contactEmail}
              onChange={(e) =>
                onChange((current) => ({ ...current, contactEmail: e.target.value }))
              }
              className="w-full rounded-xl border border-karta-gray px-4 py-3"
            />
          </label>
          <label className="text-sm text-karta-text">
            <span className="mb-2 block font-medium">Hero title</span>
            <input
              value={config.heroTitle}
              onChange={(e) =>
                onChange((current) => ({ ...current, heroTitle: e.target.value }))
              }
              className="w-full rounded-xl border border-karta-gray px-4 py-3"
            />
          </label>
        </div>
        <label className="mt-6 block text-sm text-karta-text">
          <span className="mb-2 block font-medium">Hero description</span>
          <textarea
            rows={3}
            value={config.heroDescription}
            onChange={(e) =>
              onChange((current) => ({ ...current, heroDescription: e.target.value }))
            }
            className="w-full rounded-xl border border-karta-gray px-4 py-3"
          />
        </label>
        <label className="mt-6 block text-sm text-karta-text">
          <span className="mb-2 block font-medium">Programs intro text</span>
          <textarea
            rows={2}
            value={config.introText}
            onChange={(e) =>
              onChange((current) => ({ ...current, introText: e.target.value }))
            }
            className="w-full rounded-xl border border-karta-gray px-4 py-3"
          />
        </label>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <label className="text-sm text-karta-text">
            <span className="mb-2 block font-medium">Success heading</span>
            <input
              value={config.submitSuccessHeading}
              onChange={(e) =>
                onChange((current) => ({
                  ...current,
                  submitSuccessHeading: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-karta-gray px-4 py-3"
            />
          </label>
          <label className="text-sm text-karta-text">
            <span className="mb-2 block font-medium">Success body</span>
            <textarea
              rows={3}
              value={config.submitSuccessBody}
              onChange={(e) =>
                onChange((current) => ({
                  ...current,
                  submitSuccessBody: e.target.value,
                }))
              }
              className="w-full rounded-xl border border-karta-gray px-4 py-3"
            />
          </label>
        </div>
      </section>

      <ObjectListEditor
        title="How to apply steps"
        items={config.applySteps}
        createItem={(index) => ({
          step: index + 1,
          title: "",
          description: "",
        })}
        onChange={(items) => onChange((current) => ({ ...current, applySteps: items }))}
        renderItem={(item, index, update) => (
          <div className="grid gap-4 md:grid-cols-[100px_1fr_1fr]">
            <label className="text-sm text-karta-text">
              <span className="mb-2 block font-medium">Step</span>
              <input
                type="number"
                value={item.step}
                onChange={(e) => update({ ...item, step: Number(e.target.value) || index + 1 })}
                className="w-full rounded-xl border border-karta-gray px-4 py-3"
              />
            </label>
            <label className="text-sm text-karta-text">
              <span className="mb-2 block font-medium">Title</span>
              <input
                value={item.title}
                onChange={(e) => update({ ...item, title: e.target.value })}
                className="w-full rounded-xl border border-karta-gray px-4 py-3"
              />
            </label>
            <label className="text-sm text-karta-text">
              <span className="mb-2 block font-medium">Description</span>
              <input
                value={item.description}
                onChange={(e) => update({ ...item, description: e.target.value })}
                className="w-full rounded-xl border border-karta-gray px-4 py-3"
              />
            </label>
          </div>
        )}
      />

      <StringListEditor
        title="Eligibility points"
        items={config.eligibility}
        addLabel="Add eligibility point"
        onChange={(items) => onChange((current) => ({ ...current, eligibility: items }))}
      />

      <ObjectListEditor
        title="Program cards"
        items={config.programs}
        createItem={() => ({
          id: createArrayItemId("program"),
          name: "",
          duration: "",
          for: "",
          description: "",
        })}
        onChange={(items) => onChange((current) => ({ ...current, programs: items }))}
        renderItem={(item, _index, update) => (
          <div className="grid gap-4 md:grid-cols-2">
            <label className="text-sm text-karta-text">
              <span className="mb-2 block font-medium">Program ID</span>
              <input
                value={item.id}
                onChange={(e) => update({ ...item, id: e.target.value })}
                className="w-full rounded-xl border border-karta-gray px-4 py-3"
              />
            </label>
            <label className="text-sm text-karta-text">
              <span className="mb-2 block font-medium">Program name</span>
              <input
                value={item.name}
                onChange={(e) => update({ ...item, name: e.target.value })}
                className="w-full rounded-xl border border-karta-gray px-4 py-3"
              />
            </label>
            <label className="text-sm text-karta-text">
              <span className="mb-2 block font-medium">Audience</span>
              <input
                value={item.for}
                onChange={(e) => update({ ...item, for: e.target.value })}
                className="w-full rounded-xl border border-karta-gray px-4 py-3"
              />
            </label>
            <label className="text-sm text-karta-text">
              <span className="mb-2 block font-medium">Duration</span>
              <input
                value={item.duration}
                onChange={(e) => update({ ...item, duration: e.target.value })}
                className="w-full rounded-xl border border-karta-gray px-4 py-3"
              />
            </label>
            <label className="text-sm text-karta-text md:col-span-2">
              <span className="mb-2 block font-medium">Description</span>
              <textarea
                rows={3}
                value={item.description}
                onChange={(e) => update({ ...item, description: e.target.value })}
                className="w-full rounded-xl border border-karta-gray px-4 py-3"
              />
            </label>
          </div>
        )}
      />

      <ObjectListEditor
        title="FAQ items"
        items={config.faqItems}
        createItem={() => ({ question: "", answer: "" })}
        onChange={(items) => onChange((current) => ({ ...current, faqItems: items }))}
        renderItem={(item, _index, update) => (
          <div className="grid gap-4">
            <label className="text-sm text-karta-text">
              <span className="mb-2 block font-medium">Question</span>
              <input
                value={item.question}
                onChange={(e) => update({ ...item, question: e.target.value })}
                className="w-full rounded-xl border border-karta-gray px-4 py-3"
              />
            </label>
            <label className="text-sm text-karta-text">
              <span className="mb-2 block font-medium">Answer</span>
              <textarea
                rows={3}
                value={item.answer}
                onChange={(e) => update({ ...item, answer: e.target.value })}
                className="w-full rounded-xl border border-karta-gray px-4 py-3"
              />
            </label>
          </div>
        )}
      />

      <StringListEditor
        title="Program select options"
        items={config.programOptions}
        addLabel="Add program option"
        onChange={(items) => onChange((current) => ({ ...current, programOptions: items }))}
      />

      <StringListEditor
        title="School type options"
        items={config.schoolTypes}
        addLabel="Add school type"
        onChange={(items) => onChange((current) => ({ ...current, schoolTypes: items }))}
      />

      <StringListEditor
        title="State options"
        items={config.states}
        addLabel="Add state"
        onChange={(items) => onChange((current) => ({ ...current, states: items }))}
      />

      <OptionListEditor
        title="Current class options"
        items={config.currentClassOptions}
        addLabel="Add class option"
        onChange={(items) =>
          onChange((current) => ({ ...current, currentClassOptions: items }))
        }
      />

      <OptionListEditor
        title="Gender options"
        items={config.genderOptions}
        addLabel="Add gender option"
        onChange={(items) =>
          onChange((current) => ({ ...current, genderOptions: items }))
        }
      />

      <div>
        <button
          type="button"
          disabled={isPending}
          onClick={() => void onSave()}
          className="rounded-full bg-karta-primary px-6 py-3 text-sm font-semibold text-karta-text disabled:opacity-60"
        >
          Save apply settings
        </button>
      </div>
    </div>
  );
}

function SectionCard({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[1.75rem] border border-karta-primary/10 bg-[#fffaf3] p-6">
      <h3 className="text-xl font-semibold text-karta-text">{title}</h3>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function StringListEditor({
  title,
  items,
  addLabel,
  onChange,
}: {
  title: string;
  items: string[];
  addLabel: string;
  onChange: (items: string[]) => void;
}) {
  return (
    <SectionCard title={title}>
      <div className="space-y-3">
        {items.map((item, index) => (
          <div key={`${title}-${index}`} className="flex gap-3">
            <input
              value={item}
              onChange={(e) => onChange(updateArrayItem(items, index, e.target.value))}
              className="w-full rounded-xl border border-karta-gray px-4 py-3 text-sm"
            />
            <button
              type="button"
              onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
              className="rounded-xl border border-karta-primary/20 px-4 py-3 text-sm font-semibold text-karta-text"
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange([...items, ""])}
        className="mt-4 text-sm font-semibold text-karta-primary"
      >
        {addLabel}
      </button>
    </SectionCard>
  );
}

function OptionListEditor({
  title,
  items,
  addLabel,
  onChange,
}: {
  title: string;
  items: OptionItem[];
  addLabel: string;
  onChange: (items: OptionItem[]) => void;
}) {
  return (
    <SectionCard title={title}>
      <div className="space-y-3">
        {items.map((item, index) => (
          <div key={`${item.value}-${index}`} className="grid gap-3 md:grid-cols-[180px_1fr_auto]">
            <input
              value={item.value}
              onChange={(e) =>
                onChange(updateArrayItem(items, index, { ...item, value: e.target.value }))
              }
              className="w-full rounded-xl border border-karta-gray px-4 py-3 text-sm"
              placeholder="Value"
            />
            <input
              value={item.label}
              onChange={(e) =>
                onChange(updateArrayItem(items, index, { ...item, label: e.target.value }))
              }
              className="w-full rounded-xl border border-karta-gray px-4 py-3 text-sm"
              placeholder="Label"
            />
            <button
              type="button"
              onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
              className="rounded-xl border border-karta-primary/20 px-4 py-3 text-sm font-semibold text-karta-text"
            >
              Remove
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange([...items, { value: "", label: "" }])}
        className="mt-4 text-sm font-semibold text-karta-primary"
      >
        {addLabel}
      </button>
    </SectionCard>
  );
}

function ObjectListEditor<T>({
  title,
  items,
  createItem,
  onChange,
  renderItem,
}: {
  title: string;
  items: T[];
  createItem: (index: number) => T;
  onChange: (items: T[]) => void;
  renderItem: (
    item: T,
    index: number,
    update: (nextItem: T) => void
  ) => React.ReactNode;
}) {
  return (
    <SectionCard title={title}>
      <div className="space-y-4">
        {items.map((item, index) => (
          <div key={`${title}-${index}`} className="rounded-2xl border border-karta-primary/10 bg-white p-4">
            {renderItem(item, index, (nextItem) =>
              onChange(updateArrayItem(items, index, nextItem))
            )}
            <button
              type="button"
              onClick={() => onChange(items.filter((_, itemIndex) => itemIndex !== index))}
              className="mt-4 text-sm font-semibold text-karta-primary"
            >
              Remove item
            </button>
          </div>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange([...items, createItem(items.length)])}
        className="mt-4 text-sm font-semibold text-karta-primary"
      >
        Add item
      </button>
    </SectionCard>
  );
}
