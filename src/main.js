import { Actor } from 'apify';
import * as cheerio from 'cheerio';
import { gotScraping } from 'got-scraping';

const AI_CRAWLERS = [
  { agent: 'GPTBot', engine: 'OpenAI Training & Knowledge' },
  { agent: 'OAI-SearchBot', engine: 'ChatGPT Search' },
  { agent: 'ChatGPT-User', engine: 'ChatGPT Live Browsing' },
  { agent: 'ClaudeBot', engine: 'Anthropic Claude' },
  { agent: 'Claude-Web', engine: 'Claude Live Web Search' },
  { agent: 'PerplexityBot', engine: 'Perplexity AI Search' },
  { agent: 'Google-Extended', engine: 'Google Gemini & AI Overviews' },
  { agent: 'Applebot-Extended', engine: 'Apple Intelligence' },
  { agent: 'Amazonbot', engine: 'Amazon Rufus / Alexa AI' },
  { agent: 'Meta-ExternalAgent', engine: 'Meta AI' },
  { agent: 'DuckAssistBot', engine: 'DuckDuckGo AI Assist' },
  { agent: 'YouBot', engine: 'You.com AI Search' },
  { agent: 'CCBot', engine: 'Common Crawl Open Dataset' },
  { agent: 'Cohere-ai', engine: 'Cohere Enterprise RAG' },
  { agent: 'Bytespider', engine: 'ByteDance / Doubao AI' },
  { agent: 'Diffbot', engine: 'Diffbot Knowledge Graph' },
];

async function safeCharge(eventName, count = 1) {
  if (!count || count <= 0) return;
  try {
    if (typeof Actor.charge === 'function') {
      await Actor.charge({ eventName, count });
    }
  } catch (err) {
    // Graceful no-op when running locally or if PPE event isn't configured yet
    console.log(`[Charge Info] ${eventName} (${count}): ${err.message}`);
  }
}

let cachedProxyConfig = undefined;
async function getDatacenterProxyUrl() {
  try {
    if (cachedProxyConfig === undefined) {
      // Strictly Apify default Datacenter pool ONLY — never use per-GB RESIDENTIAL ($8/GB)
      cachedProxyConfig = (await Actor.createProxyConfiguration()) || null;
    }
    if (!cachedProxyConfig) return undefined;
    const url = await cachedProxyConfig.newUrl();
    if (/RESIDENTIAL|GOOGLE_SERP/i.test(String(url || ''))) return undefined;
    return url;
  } catch {
    cachedProxyConfig = null;
    return undefined;
  }
}

async function fetchText(url, timeoutMs = 8000, allowProxyRetry = true) {
  // Pass 1: Direct Chrome TLS-fingerprint request via got-scraping ($0 proxy cost)
  // Pass 2 (at most 1 retry): Datacenter proxy ONLY (hard-blocks per-GB Residential proxy bleed!)
  const passes = allowProxyRetry ? [false, true] : [false];
  for (const useProxy of passes) {
    try {
      const proxyUrl = useProxy ? await getDatacenterProxyUrl() : undefined;
      if (useProxy && !proxyUrl) break;
      const res = await gotScraping({
        url,
        proxyUrl,
        timeout: { request: timeoutMs },
        retry: { limit: 0 },
        followRedirect: true,
        throwHttpErrors: false,
        headerGeneratorOptions: {
          browsers: [{ name: 'chrome', minVersion: 128 }],
          devices: ['desktop'],
          operatingSystems: ['macos', 'windows'],
        },
      });
      const body = String(res.body || '').slice(0, 900000);
      const isCfChallenge =
        (res.statusCode === 403 || res.statusCode === 429 || res.statusCode === 503) &&
        /cf-mitigated|Just a moment\.\.\.|challenge-platform/i.test(body);
      if (isCfChallenge && !useProxy) {
        continue; // At most 1 Datacenter proxy retry
      }
      return {
        ok: res.statusCode >= 200 && res.statusCode < 400,
        status: res.statusCode,
        contentType: String(res.headers?.['content-type'] || ''),
        finalUrl: res.url || url,
        text: body,
        wafChallenged: isCfChallenge,
      };
    } catch (err) {
      if (!useProxy) continue;
      return { ok: false, status: 0, contentType: '', finalUrl: url, text: '', error: err.message };
    }
  }
  return { ok: false, status: 403, contentType: '', finalUrl: url, text: '', wafChallenged: true };
}

function parseRobotsAiPermissions(robotsTxt) {
  const lines = String(robotsTxt || '')
    .split(/\r?\n/)
    .map((l) => l.split('#')[0].trim())
    .filter(Boolean);

  const rulesByAgent = new Map();
  let currentAgents = [];

  for (const line of lines) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const key = line.slice(0, idx).trim().toLowerCase();
    const val = line.slice(idx + 1).trim();
    if (key === 'user-agent') {
      const ua = val.toLowerCase();
      if (!currentAgents._inDirectives) {
        currentAgents.push(ua);
      } else {
        currentAgents = [ua];
      }
      if (!rulesByAgent.has(ua)) rulesByAgent.set(ua, { allow: [], disallow: [] });
    } else if (key === 'disallow' || key === 'allow') {
      currentAgents._inDirectives = true;
      for (const ua of currentAgents) {
        if (!rulesByAgent.has(ua)) rulesByAgent.set(ua, { allow: [], disallow: [] });
        rulesByAgent.get(ua)[key].push(val);
      }
    }
  }

  const wildcard = rulesByAgent.get('*') || { allow: [], disallow: [] };
  const wildcardBlocksRoot = wildcard.disallow.includes('/') && !wildcard.allow.includes('/');

  const matrix = [];
  const blockedAiBots = [];

  for (const bot of AI_CRAWLERS) {
    const key = bot.agent.toLowerCase();
    const specific = rulesByAgent.get(key);
    let allowed = true;
    let reason = 'Allowed by default';

    if (specific) {
      if (specific.disallow.includes('/') && !specific.allow.includes('/')) {
        allowed = false;
        reason = `Explicitly blocked via User-agent: ${bot.agent} -> Disallow: /`;
      } else {
        allowed = true;
        reason = `Explicitly permitted (${bot.agent})`;
      }
    } else if (wildcardBlocksRoot) {
      allowed = false;
      reason = 'Blocked by wildcard User-agent: * -> Disallow: /';
    }

    if (!allowed) blockedAiBots.push(bot.agent);
    matrix.push({ agent: bot.agent, engine: bot.engine, allowed, reason });
  }

  return { matrix, blockedAiBots, allowedCount: matrix.length - blockedAiBots.length };
}

function classifySection(urlStr, titleStr) {
  const hay = `${urlStr} ${titleStr}`.toLowerCase();
  if (/tool|calculator|grader|generator|playground/.test(hay)) return 'Interactive Tools & Utilities';
  if (/doc|api|guide|tutorial|reference|sdk/.test(hay)) return 'Documentation & Guides';
  if (/price|pricing|plan|vs|compare|alternative|review/.test(hay)) return 'Pricing & Software Comparisons';
  if (/blog|article|news|post/.test(hay)) return 'Articles & Research';
  return 'Core Pages';
}

function analyzeHtmlPage(pageUrl, html) {
  const $ = cheerio.load(html);
  $('script:not([type="application/ld+json"]), style, noscript, svg, iframe').remove();

  const title = ($('title').first().text() || '').replace(/\s+/g, ' ').trim();
  const metaDesc =
    ($('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || '')
      .replace(/\s+/g, ' ')
      .trim();
  const canonical = ($('link[rel="canonical"]').attr('href') || '').trim();

  const h1List = $('h1')
    .map((_, el) => $(el).text().replace(/\s+/g, ' ').trim())
    .get()
    .filter(Boolean);
  const h2List = $('h2')
    .map((_, el) => $(el).text().replace(/\s+/g, ' ').trim())
    .get()
    .filter(Boolean);
  const h3Count = $('h3').length;
  const tableCount = $('table').length;
  const listCount = $('ul, ol').length;

  const schemaTypes = [];
  $('script[type="application/ld+json"]').each((_, el) => {
    try {
      const parsed = JSON.parse($(el).html() || '{}');
      const items = Array.isArray(parsed) ? parsed : parsed['@graph'] ? parsed['@graph'] : [parsed];
      for (const it of items) {
        if (it && it['@type']) {
          const t = Array.isArray(it['@type']) ? it['@type'].join(',') : String(it['@type']);
          schemaTypes.push(t);
        }
      }
    } catch {}
  });

  const paragraphs = $('p')
    .map((_, el) => $(el).text().replace(/\s+/g, ' ').trim())
    .get()
    .filter((p) => p.length >= 35);
  const leadAnswerParagraph = paragraphs[0] || metaDesc || '';
  const bodyText = $('body').text().replace(/\s+/g, ' ').trim();
  const wordCount = bodyText ? bodyText.split(/\s+/).length : 0;
  const numericFactMatches = (bodyText.match(/\b\d+(?:\.\d+)?%|\$\d[\d,.]*|\b\d{2,}\b/g) || []).length;

  // Extract clean Markdown summary for llms-full.txt
  const mdLines = [`# ${h1List[0] || title || pageUrl}`, `URL: ${pageUrl}`];
  if (metaDesc) mdLines.push(`> ${metaDesc}`);
  for (let i = 0; i < Math.min(8, h2List.length); i++) {
    mdLines.push(`\n## ${h2List[i]}`);
    if (paragraphs[i]) mdLines.push(paragraphs[i]);
  }
  if (h2List.length === 0 && paragraphs.length > 0) {
    mdLines.push('', ...paragraphs.slice(0, 5));
  }

  // Extract same-origin internal links
  const internalLinks = [];
  try {
    const baseObj = new URL(pageUrl);
    $('a[href]').each((_, el) => {
      try {
        const resolved = new URL($(el).attr('href'), baseObj.href);
        resolved.hash = '';
        if (
          resolved.origin === baseObj.origin &&
          !/\.(png|jpg|jpeg|gif|webp|svg|pdf|zip|css|js|xml)$/i.test(resolved.pathname)
        ) {
          internalLinks.push(resolved.href);
        }
      } catch {}
    });
  } catch {}

  // Per-page GEO Score (0..100)
  let pageScore = 0;
  if (title.length >= 15 && title.length <= 75) pageScore += 14;
  else if (title.length > 0) pageScore += 8;
  if (metaDesc.length >= 50) pageScore += 14;
  if (h1List.length === 1) pageScore += 20; // 87% of AI-cited pages have single H1
  else if (h1List.length > 1) pageScore += 7;
  if (h2List.length >= 2) pageScore += 14;
  if (leadAnswerParagraph.length >= 60) pageScore += 12;
  if (tableCount >= 1 || listCount >= 2) pageScore += 12;
  if (schemaTypes.length >= 1) pageScore += 8;
  if (numericFactMatches >= 3) pageScore += 6;

  // Extract public business contact email (turns low-GEO domains into qualified AI-SEO agency leads!)
  const rawMailtos = $('a[href^="mailto:"]')
    .map((_, el) => ($(el).attr('href') || '').replace(/^mailto:/i, '').split('?')[0].trim())
    .get();
  const textEmails = bodyText.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,10}/g) || [];
  const contactEmails = Array.from(new Set([...rawMailtos, ...textEmails]))
    .map((e) => e.toLowerCase())
    .filter((e) => !/example\.|sentry|wixpress|noreply|no-reply|\.(png|jpg|jpeg|svg|webp|gif)$/i.test(e))
    .slice(0, 5);

  return {
    url: pageUrl,
    title: title || h1List[0] || pageUrl,
    metaDescription: metaDesc,
    canonical,
    contactEmails,
    h1Count: h1List.length,
    h1Text: h1List[0] || null,
    h2Count: h2List.length,
    h3Count,
    tableCount,
    listCount,
    schemaTypes: Array.from(new Set(schemaTypes)),
    wordCount,
    numericFactsCount: numericFactMatches,
    leadAnswerExcerpt: leadAnswerParagraph.slice(0, 240),
    pageGeoScore: Math.min(100, pageScore),
    section: classifySection(pageUrl, `${title} ${h1List[0] || ''}`),
    markdownExtract: mdLines.join('\n'),
    internalLinks: Array.from(new Set(internalLinks)),
  };
}

function scoreToGrade(score) {
  if (score >= 88) return 'A+ (AI Citation Ready)';
  if (score >= 76) return 'A (Strong GEO Structure)';
  if (score >= 62) return 'B (Good — Needs Minor Fixes)';
  if (score >= 45) return 'C (Moderate — Missing Key AI Signals)';
  return 'D (Low AI Visibility — Urgent GEO Fixes Needed)';
}

await Actor.init();

try {
  const input = (await Actor.getInput()) || {};
  const rawUrls = Array.isArray(input.urls) && input.urls.length > 0 ? input.urls : ['https://linear.app', 'https://cal.com'];
  const maxPagesPerDomain = Math.min(50, Math.max(1, Number(input.maxPagesPerDomain || 4)));
  const generateLlmsFull = input.generateLlmsFull !== false;
  const concurrency = Math.min(12, Math.max(1, Number(input.concurrency || 5)));

  async function auditSingleDomain(rawTarget) {
    let entryUrl;
    try {
      const normalized = /^https?:\/\//i.test(String(rawTarget).trim())
        ? String(rawTarget).trim()
        : `https://${String(rawTarget).trim()}`;
      entryUrl = new URL(normalized);
    } catch {
      console.warn(`Skipping invalid URL: ${rawTarget}`);
      return;
    }

    const origin = entryUrl.origin;
    const basePathPrefix = entryUrl.pathname && entryUrl.pathname !== '/' ? entryUrl.pathname.replace(/\/+$/, '') : '';
    console.log(`Auditing GEO & AI Visibility for ${entryUrl.href} (maxPages=${maxPagesPerDomain})...`);

    const [robotsRes, rootLlmsRes, subLlmsRes, rootSitemapRes, subSitemapRes] = await Promise.all([
      fetchText(`${origin}/robots.txt`, 8000),
      fetchText(`${origin}/llms.txt`, 8000),
      basePathPrefix ? fetchText(`${origin}${basePathPrefix}/llms.txt`, 8000) : Promise.resolve({ ok: false, text: '' }),
      fetchText(`${origin}/sitemap.xml`, 8000),
      basePathPrefix ? fetchText(`${origin}${basePathPrefix}/sitemap.xml`, 8000) : Promise.resolve({ ok: false, text: '' }),
    ]);

    function isValidLlmsMarkdown(resObj) {
      if (!resObj || !resObj.ok || !resObj.text) return false;
      const ct = String(resObj.contentType || '').toLowerCase();
      if (ct.includes('text/html') || ct.includes('application/xhtml')) {
        // Double-check body if server mislabels plain text, otherwise reject HTML pages
        const s0 = String(resObj.text).trim().slice(0, 500);
        if (/<!doctype|<html|<head|<body|<script|<meta/i.test(s0)) return false;
      }
      const sample = String(resObj.text).trim().slice(0, 4000);
      // Reject HTML SPA soft-404 pages that return HTTP 200 with <!DOCTYPE html> / <html> / <head>
      if (/^<!doctype\s+html|^<html\b|<head\b|<body\b|<script\b/i.test(sample)) return false;
      // Must contain at least one proper Markdown H1/H2 heading line (`# Title`)
      return /^#{1,2}\s+\S+/m.test(sample);
    }

    const robotsAudit = parseRobotsAiPermissions(
      robotsRes.ok && !/^<!doctype\s+html|^<html\b/i.test(robotsRes.text.trim()) ? robotsRes.text : ''
    );

    const primaryRootCand = isValidLlmsMarkdown(subLlmsRes) ? subLlmsRes : rootLlmsRes;
    const rootFound = isValidLlmsMarkdown(primaryRootCand);
    const root_llms_txt = {
      found: rootFound,
      url: basePathPrefix ? `${origin}${basePathPrefix}/llms.txt` : `${origin}/llms.txt`,
      finalUrl: rootFound ? primaryRootCand.finalUrl : null,
      status: primaryRootCand?.status || 0,
      contentType: primaryRootCand?.contentType || null,
      preview200: rootFound ? String(primaryRootCand.text).trim().slice(0, 200) : null,
    };

    // Automatic docs/developer subdomain fallback when root domain returns 404
    let docs_subdomain_llms_txt = {
      found: false,
      url: null,
      finalUrl: null,
      status: null,
      contentType: null,
      preview200: null,
    };

    if (!rootFound) {
      const apexHost = entryUrl.hostname.replace(/^www\./i, '');
      const subPrefixes = ['docs', 'developers', 'help', 'platform'].filter(
        (sp) => !entryUrl.hostname.toLowerCase().startsWith(`${sp}.`)
      );
      const subChecks = await Promise.all(
        subPrefixes.map(async (sp) => {
          const probeUrl = `https://${sp}.${apexHost}/llms.txt`;
          const r = await fetchText(probeUrl, 5500, false);
          return { probeUrl, r };
        })
      );
      const hit = subChecks.find((item) => isValidLlmsMarkdown(item.r));
      if (hit) {
        docs_subdomain_llms_txt = {
          found: true,
          url: hit.probeUrl,
          finalUrl: hit.r.finalUrl,
          status: hit.r.status,
          contentType: hit.r.contentType || null,
          preview200: String(hit.r.text).trim().slice(0, 200),
        };
      }
    }

    const hasExistingLlmsTxt = Boolean(root_llms_txt.found || docs_subdomain_llms_txt.found);
    const llmsTxtLocation = root_llms_txt.found
      ? 'root'
      : docs_subdomain_llms_txt.found
        ? 'docs_subdomain'
        : 'none';

    const sitemapXml = (subSitemapRes.ok && subSitemapRes.text.includes('<loc>'))
      ? subSitemapRes.text
      : (rootSitemapRes.ok ? rootSitemapRes.text : '');
    const sitemapUrls = Array.from(sitemapXml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)).map((m) => m[1].trim());

    const queue = [entryUrl.href, ...sitemapUrls];
    const visited = new Set();
    const auditedPages = [];
    let consecutiveWafBlocks = 0;

    while (queue.length > 0 && auditedPages.length < maxPagesPerDomain) {
      // Domain WAF circuit breaker: stop immediately after 2 consecutive blocked pages so 5,000 WAF URLs never waste compute
      if (consecutiveWafBlocks >= 2) break;
      const nextUrl = queue.shift();
      if (!nextUrl || visited.has(nextUrl)) continue;
      visited.add(nextUrl);

      const pageRes = await fetchText(nextUrl, 8000, consecutiveWafBlocks === 0);
      if (!pageRes.ok || !/<html|<body|<h1|<title/i.test(pageRes.text)) {
        if (pageRes.wafChallenged || pageRes.status === 403 || pageRes.status === 429) {
          consecutiveWafBlocks++;
        }
        continue;
      }
      consecutiveWafBlocks = 0;

      const analysis = analyzeHtmlPage(pageRes.finalUrl, pageRes.text);
      auditedPages.push(analysis);
      await safeCharge('PAGE_AUDITED', 1);

      if (auditedPages.length === 1 && sitemapUrls.length === 0) {
        for (const link of analysis.internalLinks.slice(0, maxPagesPerDomain * 2)) {
          if (!visited.has(link)) queue.push(link);
        }
      }
    }

    if (auditedPages.length === 0) {
      console.warn(`No reachable HTML pages found for ${entryUrl.href} — skipping billing & dataset output.`);
      return;
    }

    const home = auditedPages[0];
    const siteName = (home.h1Text || home.title || entryUrl.hostname).split('|')[0].split('—')[0].trim();
    const siteSummary = home.metaDescription || home.leadAnswerExcerpt || `Official web documentation and pages for ${siteName}.`;

    const grouped = new Map();
    for (const p of auditedPages) {
      if (!grouped.has(p.section)) grouped.set(p.section, []);
      grouped.get(p.section).push(p);
    }

    const llmsLines = [`# ${siteName}`, '', `> ${siteSummary}`];
    for (const [sec, list] of grouped.entries()) {
      llmsLines.push('', `## ${sec}`);
      for (const p of list) {
        const cleanDesc = (p.metaDescription || p.leadAnswerExcerpt || 'Key page').replace(/\s+/g, ' ').slice(0, 160);
        llmsLines.push(`- [${p.title}](${p.url}): ${cleanDesc}`);
      }
    }
    const generatedLlmsTxt = llmsLines.join('\n') + '\n';
    const generatedLlmsFullTxt = generateLlmsFull
      ? auditedPages.map((p) => p.markdownExtract).join('\n\n---\n\n') + '\n'
      : null;

    await safeCharge('LLMS_TXT_GENERATED', 1);

    const avgPageScore = Math.round(auditedPages.reduce((s, p) => s + p.pageGeoScore, 0) / auditedPages.length);
    const botRatioScore = Math.round((robotsAudit.allowedCount / AI_CRAWLERS.length) * 100);
    const llmsBonus = hasExistingLlmsTxt ? 10 : 0;
    const sitemapBonus = sitemapUrls.length > 0 ? 5 : 0;
    const geoScore = Math.min(100, Math.round(avgPageScore * 0.65 + botRatioScore * 0.2 + llmsBonus + sitemapBonus));

    const topFixes = [];
    if (!hasExistingLlmsTxt) {
      topFixes.push('Publish the generated /llms.txt file at your domain root so ChatGPT, Claude & Perplexity can index clean Markdown summaries.');
    }
    if (robotsAudit.blockedAiBots.length > 0) {
      topFixes.push(`Unblock AI search crawlers in robots.txt (${robotsAudit.blockedAiBots.slice(0, 5).join(', ')}) to appear in AI answers.`);
    }
    const multiH1Pages = auditedPages.filter((p) => p.h1Count !== 1);
    if (multiH1Pages.length > 0) {
      topFixes.push(`Fix H1 hierarchy on ${multiH1Pages.length} page(s) so each page has exactly 1 <h1> tag (87% of ChatGPT-cited pages use a single H1).`);
    }
    const noSchemaPages = auditedPages.filter((p) => p.schemaTypes.length === 0);
    if (noSchemaPages.length > 0) {
      topFixes.push(`Add JSON-LD structured data (Organization, SoftwareApplication, Product, or Article) to ${noSchemaPages.length} page(s).`);
    }
    const noTablePages = auditedPages.filter((p) => p.tableCount === 0 && p.listCount < 2);
    if (noTablePages.length > 0) {
      topFixes.push(`Add comparison tables or bulleted specification lists on ${noTablePages.length} page(s) to boost AI answer snippet extraction.`);
    }
    if (sitemapUrls.length === 0) {
      topFixes.push('Publish a /sitemap.xml and submit via IndexNow so Bing & ChatGPT Search discover new URLs immediately.');
    }

    const contactEmails = Array.from(new Set(auditedPages.flatMap((p) => p.contactEmails || []))).slice(0, 5);

    await Actor.pushData({
      domain: entryUrl.hostname + basePathPrefix,
      entryUrl: entryUrl.href,
      auditedAt: new Date().toISOString(),
      geoScore,
      grade: scoreToGrade(geoScore),
      pagesAudited: auditedPages.length,
      hasExistingLlmsTxt,
      llmsTxtLocation,
      root_llms_txt,
      docs_subdomain_llms_txt,
      hasSitemapXml: sitemapUrls.length > 0,
      contactEmails,
      allowedAiBotsCount: robotsAudit.allowedCount,
      blockedAiBots: robotsAudit.blockedAiBots,
      aiCrawlerPermissions: robotsAudit.matrix,
      topFixes,
      generatedLlmsTxt,
      generatedLlmsFullTxt,
      pageAudits: auditedPages.map(({ internalLinks, markdownExtract, ...rest }) => rest),
    });

    console.log(`Completed ${entryUrl.href} -> GEO Score: ${geoScore}/100 (${scoreToGrade(geoScore)})`);
  }

  // Concurrent Bulk Worker Pool (allows agencies to audit 500 - 5,000 domains in 1 run!)
  let idx = 0;
  const workers = Array.from({ length: Math.min(concurrency, rawUrls.length) }, async () => {
    while (idx < rawUrls.length) {
      const target = rawUrls[idx++];
      await auditSingleDomain(target);
    }
  });
  await Promise.all(workers);
} finally {
  await Actor.exit();
}
