interface PageHead {
  meta: Array<
    { title: string } | { name: string; content: string } | { property: string; content: string }
  >;
}

export function pageHead(title: string, description: string): PageHead {
  return {
    meta: [
      { title: `${title} · Pre-breakout Screener` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} · Pre-breakout Screener` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  };
}
