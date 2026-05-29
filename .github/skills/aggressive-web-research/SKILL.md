---
name: aggressive-web-research
description: "Search the internet aggressively and extract structured data from public websites. Use for web research, site scraping, collecting facts, parsing HTML, extracting tables, listings, RSS feeds, JSON endpoints, APIs, pagination, and cross-checking sources. Useful for requests like חיפוש באינטרנט, שליפת נתונים מאתרים, scraping, parsing, data collection, fact gathering, and validating web results."
argument-hint: "Topic, target sites, fields to extract, output format, freshness requirements, and stop conditions"
user-invocable: true
---

# Aggressive Web Research

## What This Skill Produces

This skill turns a broad web-research request into a repeatable workflow for:

- finding relevant public sources quickly
- extracting the exact fields the user needs
- normalizing and deduplicating the data
- cross-checking important facts across sources
- returning both a concise answer and a structured result

## When To Use

- The information is not already in the workspace.
- The user needs current or external data from websites.
- The task requires pulling fields from listings, directories, articles, tables, or detail pages.
- The task involves comparing multiple sources and resolving conflicts.
- The user asks for scraping, parsing, web research, data collection, or validation of online facts.

## Do Not Use

- To bypass authentication, paywalls, robots restrictions, CAPTCHAs, or site protections.
- To collect secrets or sensitive personal data.
- To scrape a whole domain when a narrower, source-first approach is enough.

## Inputs To Lock Down First

Before searching, convert the request into a concrete extraction contract:

- what question must be answered
- which entities or pages are in scope
- which fields must be extracted
- how fresh the data must be
- what output shape is required: summary, table, JSON, CSV, or links
- when to stop: max sources, max rows, or confidence threshold

If the user did not specify these, state the working assumptions before proceeding.

## Procedure

1. Define the search package.
   - Break the request into target entities, field names, synonyms, geography, language variants, freshness needs, and exclusion filters.
   - Write one concrete success condition so the task has a clear finish line.

2. Search aggressively, but in a controlled order.
   - Start with official sites, known directories, open datasets, RSS feeds, and documented APIs.
   - Generate several query variants, including Hebrew and English terms when relevant.
   - Use domain narrowing, topic keywords, and structure clues such as "RSS", "API", "JSON", "directory", "list", "table", or "contact".

3. Triage candidate sources.
   - Rank sources by authority, freshness, structure, and coverage.
   - Prefer official or primary sources for critical facts.
   - Drop mirrors, thin aggregators, and duplicate pages unless they add missing fields.

4. Choose the extraction method.
   - If the page is mostly static, fetch and parse the raw page content first.
   - If the data is rendered dynamically, use browser/page tools to inspect the rendered DOM.
   - If the source exposes RSS, JSON, or an API, prefer that over HTML scraping.

5. Extract only the requested data.
   - Capture the page URL, page title, and date seen.
   - Pull only the fields required by the extraction contract.
   - Follow pagination or detail pages only until the stop condition is met.

6. Normalize and clean.
   - Standardize dates, phone numbers, currencies, units, and addresses.
   - Trim duplicates and near-duplicates.
   - Preserve source-specific wording only when it matters.

7. Cross-check important facts.
   - Verify critical fields against a second independent source when possible.
   - If two sources disagree, keep both values with provenance and explain which one is more trustworthy.

8. Package the result.
   - Answer the user's actual question first.
   - Then provide the structured output in the requested format.
   - Include assumptions, freshness notes, gaps, and unresolved conflicts.

## Decision Rules

- If an official source exists, anchor on it and use secondary sources only to fill gaps.
- If search results are noisy, narrow by domain, language, geography, date, or file type.
- If the same field appears in many formats, normalize it before comparing rows.
- If the site structure repeats across many pages, define a row schema before extracting page by page.
- If the requested field is unavailable, return the nearest trustworthy proxy and mark it clearly.
- If the workflow hits auth, legal, or anti-bot restrictions, stop and report the blocker rather than trying to evade it.

## Quality Checks Before Finishing

- Every important fact is attached to a source URL.
- The final output matches the requested format.
- Duplicates and contradictory values are handled explicitly.
- Missing data is marked instead of silently omitted.
- The answer is concise first, with structured detail after it.
- The result explains confidence, freshness, and remaining gaps.

## Example Prompts

- Find the latest opening hours and phone numbers for coffee shops near Tel Aviv University and return them as JSON.
- Search across official park websites and directories, extract ticket prices and opening days, and flag mismatches.
- Pull the titles, dates, and links from a museum news page or RSS feed and summarize the newest items.
- Collect venue data from several public listing pages, dedupe the rows, and output a clean table.