export default function manifest() {
  return {
    name: "CyberTrack",
    short_name: "CyberTrack",
    start_url: "/",
    display: "standalone",
    background_color: "#090909",
    theme_color: "#101010",
    icons: [{ src: "/icon.svg", sizes: "any", type: "image/svg+xml" }],
  };
}
