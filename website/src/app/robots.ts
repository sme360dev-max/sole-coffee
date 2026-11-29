import type { MetadataRoute } from "next";

export const dynamic = "force-static";

/** A client demo with placeholder content: nothing here may be indexed (the host also sends X-Robots-Tag: noindex, see vercel.json). */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", disallow: "/" } };
}
