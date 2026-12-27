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
