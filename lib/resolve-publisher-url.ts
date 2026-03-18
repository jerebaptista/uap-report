/**
 * Converte links do Google News / redirecionamentos Google na URL canónica do veículo.
 */

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36";

function isGoogleNewsWrapper(url: string): boolean {
  try {
    const u = new URL(url);
    if (u.hostname === "news.google.com" || u.hostname.endsWith(".news.google.com")) return true;
    if (u.hostname === "www.google.com" && u.pathname.startsWith("/url")) return true;
    return false;
  } catch {
    return false;
  }
}

function unwrapGoogleUrlParam(url: string): string {
  try {
    const u = new URL(url);
    const q = u.searchParams.get("q") || u.searchParams.get("url");
    if (q?.startsWith("http")) {
      try {
        return decodeURIComponent(q);
      } catch {
        return q;
      }
    }
  } catch {
    /* ignore */
  }
  return url;
}

export async function resolvePublisherUrl(rawUrl: string): Promise<string> {
  let u = rawUrl.trim();
  if (!u) return u;

  u = unwrapGoogleUrlParam(u);
  if (!isGoogleNewsWrapper(u) && !/news\.google/i.test(u)) {
    return u;
  }

  try {
    const ac = new AbortController();
    const to = setTimeout(() => ac.abort(), 15000);
    const res = await fetch(u, {
      redirect: "follow",
      headers: {
        "User-Agent": UA,
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "pt-BR,pt,en;q=0.9",
      },
      signal: ac.signal,
    });
    clearTimeout(to);

    const final = res.url;
    if (!isGoogleNewsWrapper(final) && !/news\.google/i.test(final)) {
      return final;
    }

    const html = (await res.text()).slice(0, 450_000);

    const canon = html.match(/<link[^>]+rel=["']canonical["'][^>]+href=["']([^"']+)["']/i);
    if (canon?.[1]) {
      const c = canon[1].trim();
      if (!isGoogleNewsWrapper(c) && !/news\.google/i.test(c)) return c;
    }

    const og = html.match(/<meta[^>]+property=["']og:url["'][^>]+content=["']([^"']+)["']/i);
    if (og?.[1]) {
      const o = og[1].trim();
      if (!isGoogleNewsWrapper(o) && !/news\.google/i.test(o)) return o;
    }

    const hrefs = [...html.matchAll(/href="(https?:\/\/[^"]+)"/gi)]
      .map((m) => m[1])
      .filter(
        (h) =>
          !isGoogleNewsWrapper(h) &&
          !/news\.google/i.test(h) &&
          !h.includes("google.com") &&
          !h.includes("gstatic.com") &&
          !h.includes("googleusercontent.com") &&
          !h.includes("youtube.com") &&
          !h.includes("facebook.com") &&
          !h.includes("twitter.com") &&
          !h.includes("instagram.com")
      );

    const byPath = [...hrefs].sort((a, b) => {
      try {
        return new URL(b).pathname.length - new URL(a).pathname.length;
      } catch {
        return 0;
      }
    });
    const best = byPath.find((h) => {
      try {
        return new URL(h).pathname.length > 20;
      } catch {
        return false;
      }
    });
    if (best) return best;
  } catch {
    /* fallback abaixo */
  }

  return rawUrl.trim();
}
