import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/welcome", "/login", "/privacy", "/terms", "/cookies", "/contact", "/security", "/data-deletion"],
    },
    sitemap: "https://pilotgram.vercel.app/sitemap.xml",
  };
}
