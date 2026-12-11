/**
 * Rendering of server-side page metadata into the SPA's index.html.
 * Shared by the API Worker and the Cloudflare Pages middleware.
 */
export interface PageMeta {
  status: 200 | 404;
  title: string;
  description: string;
  canonical: string | null;
  robots: "index, follow" | "noindex, nofollow" | "noindex, follow";
  ogType: "website" | "product";
  ogImage: string | null;
  jsonLd: Record<string, unknown>[];
}

// Workers / Pages runtime global (absent in Node and the browser).
declare const HTMLRewriter:
  | (new () => {
      on(
        selector: string,
        handlers: {
          element(el: {
            setInnerContent(content: string): void;
            setAttribute(name: string, value: string): void;
            append(content: string, options?: { html: boolean }): void;
          }): void;
        },
      ): InstanceType<NonNullable<typeof HTMLRewriter>>;
      transform(response: Response): Response;
    })
  | undefined;

const BRAND = "Devashish Perfumery House";

function escapeAttr(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** JSON for a <script> block: `<` is escaped so it can never close the tag. */
function safeJson(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

/** Head tags to append (title/description are replaced in place). */
export function renderHeadTags(meta: PageMeta): string {
  const tags = [
    `<meta name="robots" content="${meta.robots}" />`,
    meta.canonical
      ? `<link rel="canonical" href="${escapeAttr(meta.canonical)}" />`
      : "",
    `<meta property="og:site_name" content="${BRAND}" />`,
    `<meta property="og:type" content="${meta.ogType}" />`,
    `<meta property="og:title" content="${escapeAttr(meta.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(meta.description)}" />`,
    meta.canonical
      ? `<meta property="og:url" content="${escapeAttr(meta.canonical)}" />`
      : "",
    meta.ogImage
      ? `<meta property="og:image" content="${escapeAttr(meta.ogImage)}" />`
      : "",
    `<meta name="twitter:card" content="${meta.ogImage ? "summary_large_image" : "summary"}" />`,
    `<meta name="twitter:title" content="${escapeAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(meta.description)}" />`,
    ...meta.jsonLd.map(
      (block) =>
        `<script type="application/ld+json">${safeJson(block)}</script>`,
    ),
  ];
  return tags.filter(Boolean).join("\n    ");
}

/**
 * Injects page metadata into the SPA's index.html. Uses HTMLRewriter (Workers
 * runtime); falls back to string replacement elsewhere (tests / Node).
 */
export async function injectPageMeta(
  html: Response,
  meta: PageMeta,
): Promise<Response> {
  const headers = new Headers(html.headers);
  headers.delete("content-length");
  headers.set("Cache-Control", "no-cache");
  const init = { status: meta.status, headers };
  const headTags = renderHeadTags(meta);

  if (typeof HTMLRewriter !== "undefined" && HTMLRewriter) {
    const rewritten = new HTMLRewriter()
      .on("title", {
        element(el) {
          el.setInnerContent(meta.title);
        },
      })
      .on('meta[name="description"]', {
        element(el) {
          el.setAttribute("content", meta.description);
        },
      })
      .on("head", {
        element(el) {
          el.append(headTags, { html: true });
        },
      })
      .transform(new Response(html.body, html));
    return new Response(rewritten.body, init);
  }

  const text = await html.text();
  const out = text
    .replace(
      /<title>[\s\S]*?<\/title>/,
      `<title>${escapeAttr(meta.title)}</title>`,
    )
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/,
      `<meta name="description" content="${escapeAttr(meta.description)}" />`,
    )
    .replace("</head>", `    ${headTags}\n  </head>`);
  return new Response(out, init);
}
