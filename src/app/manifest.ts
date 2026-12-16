import type { MetadataRoute } from "next";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "LAGAAM — Rajasthan road safety",
    short_name: "LAGAAM",
    description: "Belagaam driving par lagaam. Report dangerous bus driving in Rajasthan.",
    start_url: `${base}/`,
    scope: `${base}/`,
    display: "standalone",
    background_color: "#FAF9F6",
    theme_color: "#141414",
    lang: "en-IN",
    icons: [{ src: `${base}/icon.svg`, sizes: "any", type: "image/svg+xml", purpose: "any" }],
  };
}
