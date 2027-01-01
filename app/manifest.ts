import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CyberTrack",
    short_name: "CyberTrack",
    id: "/",
    scope: "/",
    description:
      "Track your cybersecurity learning, study plans and reminders.",
    categories: ["education", "productivity"],
    start_url: "/",
    display: "standalone",
    background_color: "#090909",
    theme_color: "#101010",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [{ name: "Notifications", url: "/#notifications" }],
  };
}
