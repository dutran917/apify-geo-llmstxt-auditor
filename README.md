# AI-SEO / GEO Citation Auditor & `llms.txt` Generator (MCP Ready)

Audit any website or client domain for **Generative Engine Optimization (GEO)** and **AI Search Visibility** across **ChatGPT Search, Perplexity, Claude, Google AI Overviews, and Microsoft Copilot** — and automatically generate production-ready **`/llms.txt`** and **`/llms-full.txt`** Markdown index files.

## What This Actor Does

1. **16-Bot AI Crawler `robots.txt` Matrix:** Verifies whether `GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-Web`, `PerplexityBot`, `Google-Extended`, `Applebot-Extended`, `Amazonbot`, `Meta-ExternalAgent`, `DuckAssistBot`, `YouBot`, `CCBot`, `Cohere-ai`, `Bytespider`, and `Diffbot` are permitted or blocked.
2. **Deep Page-Level GEO Citation Scoring (`0–100`):** Crawls key pages via `/sitemap.xml` and internal navigation to verify single-`<h1>` hierarchy, answer-first lead paragraphs, comparison table extractability, numeric fact density, and `Schema.org` JSON-LD entities.
3. **Instant `/llms.txt` & `/llms-full.txt` Generation:** Produces clean, hierarchical Markdown files following the `llmstxt.org` specification so developers, SEO agencies, and AI coding agents (Claude Code, Cursor, MCP clients) can deploy them immediately.
4. **Prioritized Fix Roadmap:** Returns concrete technical fixes ranked by AI citation impact.

## MCP Server Usage (Claude Code / Cursor / AI Agents)

Connect directly via Apify's MCP endpoint (`https://mcp.apify.com`) and prompt your agent:
> *"Run geo-llmstxt-auditor on https://example.com with maxPagesPerDomain=10 and save the generatedLlmsTxt to public/llms.txt."*

## Example Input

```json
{
  "urls": ["https://dutran917.github.io/tools/"],
  "maxPagesPerDomain": 8,
  "generateLlmsFull": true
}
```

---

## 🔗 Related Bulk B2B Cloud APIs & Free Tools by [@dutran917](https://apify.com/dutran917)

- **[Bulk B2B Website Email, Social & Tech Stack Enricher](https://apify.com/dutran917/b2b-website-contact-tech-enricher)** — Enrich 100–10,000+ company domains with verified emails, socials, CMS & missing ad pixels (`$5.00 / 1,000` domains).
- **[Bulk Shopify Store Product Catalog, Pricing & Stock Spy](https://apify.com/dutran917/shopify-product-catalog-price-spy)** — Extract complete product catalogs, variant prices, discounts & stock from 1–500+ Shopify stores (`$1.50 / 1,000` products).
- **[Bulk Website & Docs Sitemap-to-Markdown RAG Extractor](https://apify.com/dutran917/sitemap-to-markdown-rag-extractor)** — Convert documentation sites & sitemaps into clean, token-counted LLM Markdown for RAG & Vector DBs (`$3.00 / 1,000` pages).
- **[AI-SEO / GEO Citation Auditor & llms.txt Bulk Generator](https://apify.com/dutran917/apify-geo-llmstxt-auditor)** — Audit 16 AI crawlers, score GEO readiness (0–100) & generate `/llms.txt` in bulk (`$15.00 / 1,000` pages).
- **[YouTube Outlier Video, Viral Velocity & Hook Formula Finder](https://apify.com/dutran917/apify-youtube-outlier-analyzer)** — Extract 3x–20x breakout YouTube outlier videos & title hook formulas without an API key (`$5.00 / 1,000` outliers).
- **[Free Creator Calculators & Full B2B API Comparison Matrix](https://dutran917.github.io/tools/apify-b2b-cloud-apis/)** • **[Structured Pricing (`/pricing.md`)](https://dutran917.github.io/tools/pricing.md)**
