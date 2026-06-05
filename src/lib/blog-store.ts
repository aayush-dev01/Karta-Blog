import { readStoredJson, writeStoredJson } from "@/lib/storage";

export type BlogCategory = "All" | "Programs" | "Stories" | "News" | "Events";
export type BlogStatus = "draft" | "published";

export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  date: string;
  category: Exclude<BlogCategory, "All">;
  readTime: string;
  featured?: boolean;
  coverImage?: string;
  galleryImages?: string[];
  status: BlogStatus;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
};

export type BlogPostInput = {
  originalSlug?: string;
  slug?: string;
  title: string;
  excerpt: string;
  content: string;
  author: string;
  date: string;
  category: Exclude<BlogCategory, "All">;
  featured?: boolean;
  coverImage?: string;
  galleryImages?: string[];
  status: BlogStatus;
};

const BLOG_STORAGE_BLOB_PATH = "content/blog-posts.json";
const BLOG_STORAGE_LOCAL_PATH = "blog-posts.json";

export const blogCategories: BlogCategory[] = [
  "All",
  "Programs",
  "Stories",
  "News",
  "Events",
];

const seedBlogPosts: BlogPost[] = [
  {
    slug: "karta-access-program-2026",
    title: "Karta Access Program 2026: Applications Now Open",
    excerpt:
      "Learn how rural students in Class XI and XII can join our holistic mentorship pathway from school to university.",
    content: `The Karta Access Program supports talented students from low-income rural communities through mentorship, skill development, and university readiness.

Students in Class XI and XII receive structured guidance over 2-3 years, including academic support, career counselling, and exposure to higher education pathways. Our team works closely with Jawahar Navodaya Vidyalayas, Eklavya Model Residential Schools, and community-based partner schools across India.

What you can expect as a participant:

- One-on-one mentorship from experienced educators
- University application and essay workshops
- English communication and digital literacy training
- Career exploration sessions with industry professionals

To become a Karta Scholar, students must first be an active member of the Karta Access Program. For questions, write to info@karta-initiative.org.`,
    author: "Karta Team",
    date: "2026-05-15",
    category: "Programs",
    readTime: "4 min read",
    featured: true,
    status: "published",
    createdAt: "2026-05-15T09:00:00.000Z",
    updatedAt: "2026-05-15T09:00:00.000Z",
    publishedAt: "2026-05-15T09:00:00.000Z",
  },
  {
    slug: "scholar-spotlight-priya",
    title: "Scholar Spotlight: From JNV Bihar to Ashoka University",
    excerpt:
      "Priya shares how mentorship and a 100% scholarship helped her pursue her dream of studying liberal arts.",
    content: `Priya grew up in a rural village in Bihar and attended a Jawahar Navodaya Vidyalaya. Despite strong academic performance, she lacked access to information about premier universities and the application process felt overwhelming.

Through Karta's mentorship program, she received guidance on applications, essays, and interviews. Mentors helped her identify Ashoka University as a fit for her interests in social sciences and public policy.

Today, she is a Karta Scholar at Ashoka University on a full scholarship, pursuing her undergraduate degree while mentoring younger students from her community.

> "Karta didn't just help me apply - they helped me believe I belonged there."

For the first time, she could see a path that matched her ambition.`,
    author: "Communications",
    date: "2026-04-22",
    category: "Stories",
    readTime: "5 min read",
    status: "published",
    createdAt: "2026-04-22T09:00:00.000Z",
    updatedAt: "2026-04-22T09:00:00.000Z",
    publishedAt: "2026-04-22T09:00:00.000Z",
  },
  {
    slug: "partner-universities-2025",
    title: "Welcoming New University Partners Across India and Abroad",
    excerpt:
      "Karta expands its network of partner institutions to create more pathways for rural youth.",
    content: `We are proud to announce new partnerships with leading universities in India and internationally, strengthening our mission to connect rural talent with world-class education.

Our partner network includes institutions such as Ashoka University, FLAME University, Krea University, Plaksha University, and universities in the UK and Canada.

These partnerships enable Karta Scholars to access scholarships, internships, and career readiness programs. Each partner shares our commitment to diversity, equity, and supporting first-generation learners.

We look forward to welcoming more scholars to these campuses in the coming academic year.`,
    author: "Partnerships Team",
    date: "2026-03-10",
    category: "News",
    readTime: "3 min read",
    status: "published",
    createdAt: "2026-03-10T09:00:00.000Z",
    updatedAt: "2026-03-10T09:00:00.000Z",
    publishedAt: "2026-03-10T09:00:00.000Z",
  },
  {
    slug: "stem-career-workshop-2026",
    title: "STEM Career Development Workshop for Karta Scholars",
    excerpt:
      "Hands-on sessions on research pathways, coding basics, and careers in science and technology.",
    content: `Karta recently hosted a STEM Career Development workshop led by Dr. Srishti Arora and our STEM program team. Scholars from Class XI and XII explored careers in engineering, data science, biotechnology, and research.

The two-day workshop included:

- Panel discussions with professionals from IITs and leading tech companies
- Hands-on coding and data visualization exercises
- Guidance on choosing science streams and preparing for entrance exams

Participants left with personalized career roadmaps and connections to mentors in their fields of interest.`,
    author: "STEM Program",
    date: "2026-02-18",
    category: "Events",
    readTime: "4 min read",
    status: "published",
    createdAt: "2026-02-18T09:00:00.000Z",
    updatedAt: "2026-02-18T09:00:00.000Z",
    publishedAt: "2026-02-18T09:00:00.000Z",
  },
  {
    slug: "mentor-volunteer-drive",
    title: "Calling Volunteer Mentors: Join the Karta Community",
    excerpt:
      "Share your expertise and guide the next generation of leaders from rural India.",
    content: `Karta is expanding its mentor network and inviting professionals, alumni, and educators to volunteer their time.

Mentors commit to regular check-ins with assigned scholars, helping with academics, career planning, and building confidence. Training and orientation are provided by our program team.

Whether you are based in India or abroad, your guidance can transform a student's trajectory. Visit our official site to learn more about volunteer mentor opportunities.`,
    author: "Program Team",
    date: "2026-01-30",
    category: "News",
    readTime: "3 min read",
    status: "published",
    createdAt: "2026-01-30T09:00:00.000Z",
    updatedAt: "2026-01-30T09:00:00.000Z",
    publishedAt: "2026-01-30T09:00:00.000Z",
  },
  {
    slug: "impact-report-2025",
    title: "2025 Impact at a Glance: Scholars, Schools, and States",
    excerpt:
      "A year of growth across 10 states and 6 union territories - see how Karta reached more students than ever.",
    content: `2025 was a milestone year for the Karta Initiative India Foundation. We expanded our footprint to 10 states and 6 union territories, partnering with over 100 schools.

Highlights from the year:

- 55+ Karta Scholars placed at premier universities in India and abroad
- 30+ partner universities in our global network
- Expanded STEM and work-readiness programming for final-year students

We remain focused on our mission: equalizing access and unlocking opportunities for girls, first-generation learners, and youth from marginalized communities.`,
    author: "Karta Team",
    date: "2025-12-12",
    category: "News",
    readTime: "4 min read",
    status: "published",
    createdAt: "2025-12-12T09:00:00.000Z",
    updatedAt: "2025-12-12T09:00:00.000Z",
    publishedAt: "2025-12-12T09:00:00.000Z",
  },
];

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function calculateReadTime(content: string) {
  const wordCount = content.trim().split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.ceil(wordCount / 200))} min read`;
}

function sortPosts(posts: BlogPost[]) {
  return [...posts].sort((a, b) => {
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });
}

async function readPosts() {
  const posts = await readStoredJson<BlogPost[]>(
    BLOG_STORAGE_BLOB_PATH,
    BLOG_STORAGE_LOCAL_PATH,
    seedBlogPosts
  );
  return sortPosts(
    posts.map((post) => ({
      ...post,
      galleryImages: Array.isArray(post.galleryImages)
        ? post.galleryImages.filter(Boolean)
        : post.coverImage
          ? [post.coverImage]
          : [],
    }))
  );
}

async function writePosts(posts: BlogPost[]) {
  await writeStoredJson(BLOG_STORAGE_BLOB_PATH, BLOG_STORAGE_LOCAL_PATH, sortPosts(posts));
}

export async function getAllBlogPosts() {
  return readPosts();
}

export async function getPublishedBlogPosts() {
  const posts = await readPosts();
  return posts.filter((post) => post.status === "published");
}

export async function getFeaturedPost() {
  const posts = await getPublishedBlogPosts();
  return posts.find((post) => post.featured) ?? posts[0];
}

export async function getStoriesPosts(limit = 3) {
  const posts = await getPublishedBlogPosts();
  return posts.filter((post) => post.category === "Stories").slice(0, limit);
}

export async function getPostsByCategory(category: BlogCategory) {
  const posts = await getPublishedBlogPosts();
  if (category === "All") return posts;
  return posts.filter((post) => post.category === category);
}

export async function getPostBySlug(slug: string, includeDrafts = false) {
  const posts = includeDrafts ? await getAllBlogPosts() : await getPublishedBlogPosts();
  return posts.find((post) => post.slug === slug);
}

export async function getRelatedPosts(slug: string, limit = 3) {
  const current = await getPostBySlug(slug);
  if (!current) {
    return (await getPublishedBlogPosts()).slice(0, limit);
  }

  return (await getPublishedBlogPosts())
    .filter((post) => post.slug !== slug && post.category === current.category)
    .slice(0, limit);
}

export async function listAdminPosts() {
  return readPosts();
}

export async function upsertBlogPost(input: BlogPostInput) {
  const posts = await readPosts();
  const slug = slugify(input.slug || input.title);
  const existing = posts.find(
    (post) => post.slug === input.originalSlug || post.slug === slug
  );
  const conflictingPost = posts.find(
    (post) => post.slug === slug && post.slug !== existing?.slug
  );

  if (conflictingPost) {
    throw new Error("A blog post with this slug already exists.");
  }

  const now = new Date().toISOString();
  const galleryImages = Array.from(
    new Set(
      (input.galleryImages ?? [])
        .map((image) => image.trim())
        .filter(Boolean)
    )
  );
  const coverImage = input.coverImage?.trim() || galleryImages[0] || undefined;

  const nextPost: BlogPost = {
    slug,
    title: input.title.trim(),
    excerpt: input.excerpt.trim(),
    content: input.content.trim(),
    author: input.author.trim(),
    date: input.date,
    category: input.category,
    readTime: calculateReadTime(input.content),
    featured: input.featured ?? false,
    coverImage,
    galleryImages,
    status: input.status,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
    publishedAt:
      input.status === "published"
        ? existing?.publishedAt ?? now
        : existing?.publishedAt,
  };

  const normalizedPosts: BlogPost[] = posts
    .filter((post) => post.slug !== existing?.slug)
    .map((post) => ({
      ...post,
      featured: nextPost.featured ? false : post.featured,
    }));

  normalizedPosts.push(nextPost);
  await writePosts(normalizedPosts);
  return nextPost;
}

export async function deleteBlogPost(slug: string) {
  const posts = await readPosts();
  const existing = posts.find((post) => post.slug === slug);

  if (!existing) {
    return null;
  }

  const remainingPosts = posts.filter((post) => post.slug !== slug);

  if (existing.featured && remainingPosts.length > 0) {
    remainingPosts[0] = {
      ...remainingPosts[0],
      featured: true,
      updatedAt: new Date().toISOString(),
    };
  }

  await writePosts(remainingPosts);
  return existing;
}

export function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString("en-IN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}
