import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Dividamos",
    short_name: "Dividamos",
    description: "Crea juntadas, divide gastos y comparte el resumen por WhatsApp.",
    start_url: "/",
    display: "standalone",
    background_color: "#F7F5F2",
    theme_color: "#5B8C5A",
    lang: "es-AR",
  };
}
