import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/account", "/community", "/admin", "/api"] }],
    sitemap: "https://soulnestlife.vercel.app/sitemap.xml",
  };
}