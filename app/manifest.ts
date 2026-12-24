import type { MetadataRoute } from "next";

// Lets the inbox be installed on a phone, which iPhones require before they allow alerts.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DRMO WhatsApp",
    short_name: "DRMO Inbox",
    start_url: "/",
    display: "standalone",
    background_color: "#111110",
    theme_color: "#111110",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
