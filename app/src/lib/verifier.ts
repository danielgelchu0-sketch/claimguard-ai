import { createHash } from "crypto";

export interface ScrapeResult {
  markdown: string;
  scrapeMode: "firecrawl" | "live-fetch-fallback" | "mock-fallback";
  title?: string;
}

export interface ConditionEvaluation {
  passed: boolean;
  matchedTerms: string[];
  missingTerms: string[];
  reason: string;
  excerpt: string;
}

const STOP_WORDS = new Set([
  "a",
  "an",
  "and",
  "are",
  "as",
  "at",
  "be",
  "by",
  "contain",
  "contains",
  "containing",
  "ensure",
  "for",
  "from",
  "has",
  "have",
  "in",
  "include",
  "includes",
  "including",
  "is",
  "it",
  "must",
  "of",
  "on",
  "or",
  "page",
  "should",
  "shows",
  "show",
  "that",
  "the",
  "this",
  "to",
  "url",
  "verify",
  "with",
]);

export function sha256Buffer(input: string): Buffer {
  return createHash("sha256").update(input, "utf8").digest();
}

function stripHtmlToMarkdown(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<h[1-6][^>]*>(.*?)<\/h[1-6]>/gi, "\n# $1\n")
    .replace(/<li[^>]*>(.*?)<\/li>/gi, "\n- $1")
    .replace(/<p[^>]*>(.*?)<\/p>/gi, "\n$1\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export async function scrapeTargetUrl(url: string): Promise<ScrapeResult> {
  const apiKey = process.env.FIRECRAWL_API_KEY?.trim();

  if (apiKey) {
    const response = await fetch("https://api.firecrawl.dev/v1/scrape", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        url,
        formats: ["markdown"],
        onlyMainContent: true,
      }),
      signal: AbortSignal.timeout(25000),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Firecrawl scrape failed (${response.status}): ${errorText}`);
    }

    const payload = (await response.json()) as {
      success?: boolean;
      data?: { markdown?: string; metadata?: { title?: string } };
      error?: string;
    };

    const markdown = payload.data?.markdown?.trim();
    if (!payload.success || !markdown) {
      throw new Error(payload.error || "Firecrawl returned empty markdown");
    }

    return {
      markdown,
      scrapeMode: "firecrawl",
      title: payload.data?.metadata?.title,
    };
  }

  // Fallback 1: Live HTTP fetch + HTML-to-Markdown conversion when FIRECRAWL_API_KEY is unset.
  try {
    const res = await fetch(url, {
      headers: {
        "User-Agent": "ClaimGuard-Verifier/1.0 (+https://dev3pack.xyz)",
        Accept: "text/html,application/xhtml+xml,text/plain,application/json",
      },
      signal: AbortSignal.timeout(12000),
    });
    if (res.ok) {
      const body = await res.text();
      const markdown = stripHtmlToMarkdown(body);
      if (markdown.length > 0) {
        return {
          markdown: markdown.slice(0, 20000),
          scrapeMode: "live-fetch-fallback",
        };
      }
    }
  } catch {
    // Fall through to deterministic offline mock snapshot if network/URL is unreachable.
  }

  return {
    markdown: `# Offline Mock Snapshot for ${url}\n\nVerification fallback active because FIRECRAWL_API_KEY is not configured and live URL fetch was unreachable.\nStatus: unreachable.`,
    scrapeMode: "mock-fallback",
  };
}

function extractCheckTerms(condition: string): string[] {
  const quoted = Array.from(condition.matchAll(/["']([^"']+)["']/g)).map((m) =>
    m[1].trim()
  );
  if (quoted.length > 0) {
    return quoted.filter(Boolean);
  }

  const containsMatch = condition.match(/contains?\s*:\s*(.+)$/i);
  if (containsMatch) {
    return containsMatch[1]
      .split(/[,;]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  const tokens = condition
    .toLowerCase()
    .replace(/[^a-z0-9.#/_-\s]/g, " ")
    .split(/\s+/)
    .filter((token) => token.length >= 2 && !STOP_WORDS.has(token));

  return Array.from(new Set(tokens));
}

export function evaluateProofCondition(
  markdown: string,
  condition: string
): ConditionEvaluation {
  const normalizedMarkdown = markdown.toLowerCase();
  const terms = extractCheckTerms(condition);

  if (terms.length === 0) {
    const hasContent = markdown.trim().length > 20;
    return {
      passed: hasContent,
      matchedTerms: hasContent ? ["non-empty-content"] : [],
      missingTerms: hasContent ? [] : ["non-empty-content"],
      reason: hasContent
        ? "Live page returned verifiable content."
        : "Target URL returned empty content.",
      excerpt: markdown.slice(0, 420),
    };
  }

  const matchedTerms: string[] = [];
  const missingTerms: string[] = [];

  for (const term of terms) {
    if (normalizedMarkdown.includes(term.toLowerCase())) {
      matchedTerms.push(term);
    } else {
      missingTerms.push(term);
    }
  }

  // Require all quoted/explicit terms or at least 70% of extracted keywords (minimum 1)
  const isStrict = /["']/.test(condition) || /contains?\s*:/i.test(condition);
  const ratio = matchedTerms.length / terms.length;
  const passed = isStrict ? missingTerms.length === 0 : ratio >= 0.7 && matchedTerms.length > 0;

  let excerpt = markdown.slice(0, 420);
  if (matchedTerms.length > 0) {
    const firstHit = normalizedMarkdown.indexOf(matchedTerms[0].toLowerCase());
    if (firstHit >= 0) {
      const start = Math.max(0, firstHit - 120);
      excerpt = markdown.slice(start, start + 420);
    }
  }

  const reason = passed
    ? `Condition satisfied: matched ${matchedTerms.length}/${terms.length} required terms (${matchedTerms.join(", ")}).`
    : `Condition failed: missing required proof terms (${missingTerms.join(", ")}).`;

  return {
    passed,
    matchedTerms,
    missingTerms,
    reason,
    excerpt,
  };
}
