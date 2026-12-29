import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "RailVaani",
    short_name: "RailVaani",
    description: "Voice-first, multilingual Indian Railways assistant",
    start_url: "/",
    display: "standalone",
    background_color: "#0a3328",
    theme_color: "#0a3328",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}