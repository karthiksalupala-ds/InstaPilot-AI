import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://pilotgram.vercel.app";
  const routes = ["", "/welcome", "/login", "/privacy", "/terms", "/cookies", "/contact", "/security", "/data-deletion"];
  return routes.map((r) => ({
    url: `${base}${r}`,
    lastModified: new Date(),
  }));
}
