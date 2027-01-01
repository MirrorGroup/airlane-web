import { createFileRoute } from "@tanstack/react-router";
import { PricingPage } from "@/routes/pricing";
import { canonical, breadcrumbSchema, jsonLd, organizationSchema } from "@/lib/seo";

export const Route = createFileRoute("/en/pricing")({
  head: () => ({
    links: [{ rel: "canonical", href: canonical("/en/pricing") }],
    meta: [
      { title: "AirLane Pricing: Free vs Pro Lifetime Membership" },
      {
        name: "description",
        content:
          "AirLane is free forever for local features. Pro lifetime membership $5.99 unlocks 10 devices, 15 config templates and 10 cloud backups — one-time purchase, no subscription.",
      },
      { property: "og:title", content: "AirLane Pricing: Free vs Pro Lifetime" },
      {
        property: "og:description",
        content:
          "Free forever for local features. Pro lifetime $5.99: 10 devices / 15 templates / 10 cloud backups, one-time purchase.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: canonical("/en/pricing") },
      { property: "og:locale", content: "en_US" },
      { property: "og:image", content: canonical("/brand/og-image-en.png") },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "AirLane Pricing: Free vs Pro Lifetime" },
      {
        name: "twitter:description",
        content: "Free forever for local features. Pro lifetime $5.99, one-time purchase.",
      },
    ],
    scripts: [
      jsonLd(organizationSchema()),
      jsonLd(breadcrumbSchema([{ name: "Pricing", url: canonical("/en/pricing") }])),
    ],
  }),
  component: PricingPage,
});
