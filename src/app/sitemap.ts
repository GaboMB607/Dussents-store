import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.SITE_URL ?? "http://localhost:3000";
  return ["", "/pedidos", "/terminos", "/privacidad"].map((p) => ({ url: `${base}${p}`, changeFrequency: "weekly", priority: p ? 0.5 : 1 }));
}
