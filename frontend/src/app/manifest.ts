import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FutBolão",
    short_name: "FutBolão",
    description: "Plataforma de bolões de futebol. Palpite, dispute com amigos e lidere o ranking!",
    start_url: "/app",
    scope: "/",
    display: "standalone",
    background_color: "#0B1320",
    theme_color: "#10B981",
    icons: [
      {
        src: "/icons/futbolao-logo-icone-PWA.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/futbolao-logo-icone-PWA-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/futbolao-logo-transparent.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
