# AI-SEO & `llms.txt` Auditor (Bulk GEO Readiness & AI Crawler Matrix)

> **Actively Maintained • MCP / n8n / Make Ready • Built-in Chrome TLS + Apify Proxy Cloudflare Fallback**

Audit **1 to 5,000+ websites per run** for **Generative Engine Optimization (GEO)** and **AI Citation Readiness** across **ChatGPT Search, Perplexity, Anthropic Claude, Google AI Overviews, and Microsoft Copilot** — and automatically generate production-ready **`/llms.txt`** and **`/llms-full.txt`** files plus decision-maker contact emails for AI-SEO agency outreach.

---

## 💰 Transparent Pay-Per-Event Pricing (1,000+ Pages Free With Monthly Apify Credit)

No monthly subscription lock-in. Every Apify account receives **$5.00/month in free platform credits**, letting you audit **1,000+ pages every month for $0 out of pocket**:

| Event | Unit Price (Free Tier) | Volume Example (100 Pages / 15 Sites) | Volume Example (1,000 Pages) |
|---|---|---|---|
| `PAGE_AUDITED` | **$0.004 / page** (`$4.00 / 1k`) | `$0.40` *(covered by free $5 credit)* | `$4.00` *(covered by free $5 credit!)* |
| `LLMS_TXT_GENERATED` | **$0.01 / domain** | `$0.15` *(15 ready-to-host `llms.txt` bundles)* | — |
| Unreachable / Offline URLs | **$0.00** | **$0.00** *(never billed)* | **$0.00** |

---

## 🚀 What You Get Per Audited Domain

1. **16-Crawler AI `robots.txt` Permission Matrix:** Verifies exact allow/block status for `OAI-SearchBot`, `GPTBot`, `ChatGPT-User`, `PerplexityBot`, `ClaudeBot`, `Claude-Web`, `Google-Extended`, `Applebot-Extended`, `Amazonbot`, `Meta-ExternalAgent`, `CCBot`, `Cohere-ai`, and more.
2. **0–100 GEO Citation Score & Letter Grade (`A+` to `D`):** Evaluates single-`<h1>` compliance (87% of ChatGPT-cited pages use a single H1), answer-first lead paragraph density, extractable HTML tables/lists, numeric statistics, and `Schema.org` JSON-LD entities (`Organization`, `SoftwareApplication`, `Product`, `Article`).
3. **Instant `/llms.txt` & `/llms-full.txt` Generation:** Outputs clean, spec-compliant (`llmstxt.org`) Markdown files ready to drop straight into `public/llms.txt`.
4. **B2B Agency Lead Emails (`contactEmails`):** Extracts public business emails so SEO agencies can turn low-scoring (`C`/`D` grade) domains directly into high-converting GEO audit pitches.
5. **Cloudflare / WAF Resilience:** Uses Chrome 131+ TLS fingerprint impersonation (`got-scraping`) first at `$0` proxy cost, automatically escalating to Apify Proxy only when a target domain triggers a WAF challenge.

---

## 📦 Sample JSON Output

```json
{
  "domain": "dutran917.github.io/tools",
  "entryUrl": "https://dutran917.github.io/tools/",
  "auditedAt": "2026-12-28T02:30:14.112Z",
  "geoScore": 92,
  "grade": "A+ (AI Citation Ready)",
  "pagesAudited": 8,
  "hasExistingLlmsTxt": true,
  "hasSitemapXml": true,
  "contactEmails": [],
  "allowedAiBotsCount": 16,
  "blockedAiBots": [],
  "topFixes": [],
  "generatedLlmsTxt": "# Smart SaaS & Creator Tools Hub\n\n> Free interactive browser calculators, Bulk B2B Cloud APIs / MCP Actors...\n\n## Core Pages\n- [Smart SaaS & Creator Tools Directory](https://dutran917.github.io/tools/): Official verified links...",
  "pageAudits": [
    {
      "url": "https://dutran917.github.io/tools/",
      "title": "Smart SaaS & Creator Tools Directory (2026 Official Links & B2B Cloud APIs)",
      "h1Count": 1,
      "h2Count": 12,
      "tableCount": 0,
      "schemaTypes": ["Organization", "WebSite", "ItemList"],
      "pageGeoScore": 92
    }
  ]
}
```

---

## 🔌 Connect to Claude / Cursor MCP, n8n & Make in 60 Seconds

### 1. Claude Desktop / Cursor / Windsurf (Official Apify MCP Server)
Add to your `claude_desktop_config.json` or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "apify-geo-auditor": {
      "url": "https://mcp.apify.com?actors=dutran917/apify-geo-llmstxt-auditor",
      "headers": {
        "Authorization": "Bearer YOUR_APIFY_API_TOKEN"
      }
    }
  }
}
```

### 2. n8n & Make.com Automation
- **n8n:** Add the official **Apify** node → choose **Run an Actor and Get Dataset** → Actor ID: `dutran917/apify-geo-llmstxt-auditor` → pass `"urls": {{ $json.prospectDomains }}` → map `geoScore`, `topFixes`, and `contactEmails` straight into Clay, HubSpot, Instantly, or Google Sheets.
- **Make.com:** Use **Apify → Run an Actor** (`Sync = Yes`) + **Apify → Get Dataset Items** to automate weekly AI-visibility monitoring or inbound lead-magnet GEO reports.

### 3. Direct REST API (`cURL`)
```bash
curl -X POST "https://api.apify.com/v2/acts/dutran917~apify-geo-llmstxt-auditor/run-sync-get-dataset-items?token=YOUR_APIFY_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"urls":["https://apify.com"],"maxPagesPerDomain":5,"generateLlmsFull":true}'
```

---

## 🛠️ Maintenance & Support SLA
Maintained actively by **Du Trần (`@dutran917`)**. Bug reports or edge-case domain requests opened via the Apify **Issues** tab are triaged within **24 hours**.

## 🔗 Companion B2B Cloud APIs & Free Tools
- **[YouTube Outlier & Hook Finder](https://apify.com/dutran917/apify-youtube-outlier-analyzer)** (`$5.00 / 1k` outliers — zero YouTube API key needed)
- **[B2B Email & Ad Pixel Enricher](https://apify.com/dutran917/b2b-website-contact-tech-enricher)** (`$5.00 / 1k` domains — emails, socials & missing Meta/TikTok pixels)
- **[Shopify Price & Catalog Scraper](https://apify.com/dutran917/shopify-product-catalog-price-spy)** (`$1.50 / 1k` products — variants, discounts & stock)
- **[Sitemap to Markdown RAG Crawler](https://apify.com/dutran917/sitemap-to-markdown-rag-extractor)** (`$3.00 / 1k` pages — token-counted LLM Markdown)
- **[Free Interactive Calculators & API Guide](https://dutran917.github.io/tools/apify-b2b-cloud-apis/)** • **[Structured AI Pricing (`/pricing.md`)](https://dutran917.github.io/tools/pricing.md)**
