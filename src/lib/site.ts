export const siteConfig = {
  name: "Karta Initiative India Foundation",
  shortName: "Karta Initiative India",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://karta-dry-run.vercel.app",
  description:
    "Equalizing access and unlocking opportunities for girls, first-generation learners, and youth from marginalized communities in India.",
  email: "info@karta-initiative.org",
  ogImage: "/karta-logo-cropped.jpg",
};

export function getBaseUrl() {
  return siteConfig.url.replace(/\/$/, "");
}
