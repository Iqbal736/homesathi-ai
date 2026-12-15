import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "HomeSathi AI — Family & Homemaker Companion",
    short_name: "HomeSathi",
    description:
      "Multilingual voice AI for cooking, kids learning, and daily family routines.",
    start_url: "/",
    display: "standalone",
    background_color: "#FFFDF9",
    theme_color: "#D96B43",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
