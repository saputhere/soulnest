import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://soulnestlife.vercel.app";
  const now = new Date();

  return ["", "/pen-pals", "/printing", "/security", "/privacy", "/terms"].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
  }));
}