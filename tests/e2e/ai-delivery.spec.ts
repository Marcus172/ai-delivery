import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { loadDenylistText, parseDenylist } from "../../scripts/denylist";
import { matchesRule } from "../helpers/denylist";
import { LOCALES, type Locale } from "../../src/i18n/locales";
import { t } from "../../src/i18n/ui";

/** The hub, relative to the base URL. Every chapter is a page under it: `<hub><chapter id>/`. */
const URL: Record<Locale, string> = { en: "ai-delivery/", cs: "cs/ai-delivery/" };
/** Absolute path prefix of a locale's pages. */
const PREFIX: Record<Locale, string> = { en: "/ai-delivery/", cs: "/ai-delivery/cs/" };
/** The first chapter is the hub's introduction; these are the chapter pages, numbered 01–07. */
const INTRO = "principle";
const CHAPTERS = ["flow", "tooling", "guardrails", "review", "enablement", "planning", "offer"];
/** Anchors that moved to Wins & cases, and where they land now (relative to the locale root). */
const MOVED: Record<string, string> = {
  results: "wins/#results",
  "case-persona": "wins/brand-voice/",
  "case-a11y": "wins/accessibility/",
  "case-tailwind": "wins/tailwind/",
};
/** Which chapter page shows which named diagram. */
const DIAGRAMS: Record<string, string> = {
  "flow-layers": "flow",
  "tool-map": "tooling",
  "review-flow": "review",
  "role-matrix": "enablement",
  "decision-trail": "planning",
};
const denylist = loadDenylistText();
const cvOnly = denylist ? parseDenylist(denylist).filter((r) => r.scope === "cv-only") : [];
const esc = (s: string) => s.replace(/[/#.]/g, "\\$&");

for (const locale of LOCALES) {
  const estimate = t(locale, "badge.estimate");
  const hub = URL[locale];
  const chapterUrl = (id: string) => `${hub}${id}/`;
  const chapterPath = (id: string) => `${PREFIX[locale]}ai-delivery/${id}/`;

  test.describe(`ai-delivery hub (${locale})`, () => {
    test("opens with the introduction: the first chapter in full, its diagram and the one estimate", async ({ page }) => {
      await page.goto(hub);
      const intro = page.locator(`section#${INTRO}[data-intro]`);
      await expect(intro).toHaveCount(1);
      await expect(intro.locator("h2")).toHaveCount(1);
      await expect(intro.locator("[data-glance]")).toHaveCount(1);
      await expect(intro.locator("[data-diagram=flow-band]")).toHaveCount(1);
      const estimates = intro.locator(".stat[data-kind=estimate]");
      await expect(estimates).toHaveCount(1);
      await expect(estimates).toContainText("5–10×");
      await expect(estimates.locator("small")).toHaveText(estimate);
      const measured = page.locator("main .stat[data-kind=measured]");
      for (let i = 0; i < (await measured.count()); i++) await expect(measured.nth(i).locator("small")).toBeHidden();
      // The introduction comes before the links to the chapter pages.
      const before = await page.evaluate(() => {
        const a = document.querySelector("[data-intro]");
        const b = document.querySelector("[data-chapter-list]");
        return !!a && !!b && !!(a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      expect(before).toBe(true);
    });

    test("has one h1 and one card per chapter page, in order, each linking to the chapter's page", async ({ page }) => {
      await page.goto(hub);
      await expect(page.locator("main h1")).toHaveCount(1);
      const cards = page.locator("[data-chapter-list] [data-chapter-card]");
      expect(await cards.evaluateAll((els) => els.map((el) => el.getAttribute("data-chapter-card")))).toEqual(CHAPTERS);
      for (const [i, id] of CHAPTERS.entries()) {
        const card = cards.nth(i);
        await expect(card.locator("h3 a")).toHaveAttribute("href", chapterPath(id));
        await expect(card.locator(".n")).toHaveText(String(i + 1).padStart(2, "0"));
      }
      await expect(page.locator("[data-chapter-list] > h2")).toHaveCount(1);
      // The chapters are pages now: no chapter section is left on the hub, and no card for the introduction.
      await expect(page.locator("main section[data-chapter]")).toHaveCount(0);
      await expect(page.locator(`[data-chapter-card="${INTRO}"]`)).toHaveCount(0);
    });

    test("a card opens its chapter", async ({ page }) => {
      await page.goto(hub);
      await page.locator('[data-chapter-card="guardrails"] h3 a').click();
      await expect(page).toHaveURL(new RegExp(`${esc(chapterPath("guardrails"))}$`));
    });

    test("the bridge to Wins & cases follows the chapter list", async ({ page }) => {
      await page.goto(hub);
      const follows = await page.evaluate(() => {
        const list = document.querySelector("[data-chapter-list]");
        const bridge = document.querySelector("[data-wins-bridge]");
        return !!list && !!bridge && !!(list.compareDocumentPosition(bridge) & Node.DOCUMENT_POSITION_FOLLOWING);
      });
      expect(follows).toBe(true);
      const links = await page.locator("[data-wins-bridge] a").evaluateAll((els) => els.map((el) => el.getAttribute("href")));
      const p = PREFIX[locale];
      expect(links).toEqual([`${p}wins/brand-voice/`, `${p}wins/accessibility/`, `${p}wins/tailwind/`, `${p}wins/stack/`, `${p}wins/security/`, `${p}wins/`]);
    });

    test(`old anchor #${INTRO} stays on the hub, at the introduction`, async ({ page }) => {
      await page.goto(`${hub}#${INTRO}`);
      await expect(page).toHaveURL(new RegExp(`${esc(`${PREFIX[locale]}ai-delivery/#${INTRO}`)}$`));
      await expect(page.locator(`section#${INTRO}`)).toBeInViewport();
    });

    for (const id of CHAPTERS) {
      test(`old anchor #${id} forwards to the chapter's page`, async ({ page }) => {
        await page.goto(`${hub}#${id}`);
        await expect(page).toHaveURL(new RegExp(`${esc(chapterPath(id))}$`));
      });
    }

    for (const [anchor, target] of Object.entries(MOVED)) {
      test(`old anchor #${anchor} forwards to ${target}`, async ({ page }) => {
        await page.goto(`${hub}#${anchor}`);
        await expect(page).toHaveURL(new RegExp(`${esc(PREFIX[locale] + target)}$`));
      });
    }
  });

  test.describe(`ai-delivery chapters (${locale})`, () => {
    test("each chapter page has one h1, its number, the hub as the way back and the rail on AI Delivery", async ({ page }) => {
      for (const [i, id] of CHAPTERS.entries()) {
        await page.goto(chapterUrl(id));
        await expect(page.locator("main h1"), id).toHaveCount(1);
        await expect(page.locator(`article[data-chapter="${id}"]`), id).toHaveCount(1);
        await expect(page.locator("[data-chapter-number]"), id).toContainText(String(i + 1).padStart(2, "0"));
        await expect(page.locator("a.back"), id).toHaveAttribute("href", `${PREFIX[locale]}ai-delivery/`);
        await expect(page.locator(`nav.rail a[href="${PREFIX[locale]}ai-delivery/"]`), id).toHaveAttribute("aria-current", "true");
      }
    });

    test("the pager walks the chapters in order, from the introduction to Wins & cases", async ({ page }) => {
      for (const [i, id] of CHAPTERS.entries()) {
        await page.goto(chapterUrl(id));
        const prev = page.locator("nav.pager a.prev");
        const next = page.locator("nav.pager a.next");
        await expect(prev, id).toHaveAttribute("href", i === 0 ? `${PREFIX[locale]}ai-delivery/#${INTRO}` : chapterPath(CHAPTERS[i - 1]));
        await expect(next, id).toHaveAttribute("href", i < CHAPTERS.length - 1 ? chapterPath(CHAPTERS[i + 1]) : `${PREFIX[locale]}wins/`);
      }
    });

    test("the language switch keeps the chapter", async ({ page }) => {
      await page.goto(chapterUrl("guardrails"));
      const other = locale === "en" ? "/ai-delivery/cs/ai-delivery/guardrails/" : "/ai-delivery/ai-delivery/guardrails/";
      await expect(page.locator("a[data-lang-switch]")).toHaveAttribute("href", new RegExp(`${esc(other)}$`));
    });

    test("every chapter has at least one diagram or visualization", async ({ page }) => {
      for (const id of CHAPTERS) {
        await page.goto(chapterUrl(id));
        const visuals = page.locator("article [data-diagram], article .stats, article [data-offer-card]");
        expect(await visuals.count(), id).toBeGreaterThan(0);
      }
    });

    test("figures show no measured badge or period; the estimate lives only in the introduction", async ({ page }) => {
      let total = 0;
      for (const id of CHAPTERS) {
        await page.goto(chapterUrl(id));
        total += await page.locator("main .stat").count();
        const measured = page.locator("main .stat[data-kind=measured]");
        for (let i = 0; i < (await measured.count()); i++) {
          await expect(measured.nth(i).locator("small"), id).toBeHidden();
          if (await measured.nth(i).locator(".period").count()) await expect(measured.nth(i).locator(".period"), id).toBeHidden();
        }
        await expect(page.locator("main .stat[data-kind=estimate]"), id).toHaveCount(0);
      }
      expect(total).toBeGreaterThanOrEqual(5);
    });

    test("diagrams are accessible images with localized titles; wide ones scroll in their own box", async ({ page }) => {
      for (const [name, id] of Object.entries(DIAGRAMS)) {
        await page.goto(chapterUrl(id));
        const svg = page.locator(`svg[data-diagram="${name}"]`);
        await expect(svg, name).toHaveCount(1);
        await expect(svg).toHaveAttribute("role", "img");
        const title = (await svg.locator("title").textContent())?.trim() ?? "";
        const desc = (await svg.locator("desc").textContent())?.trim() ?? "";
        expect(title.length, name).toBeGreaterThan(10);
        expect(desc.length, name).toBeGreaterThan(20);
        if (locale === "cs") expect(`${title} ${desc}`).toMatch(/[ěščřžýáíéůú]/);
      }
      await page.goto(chapterUrl("guardrails"));
      await expect(page.locator("table[data-diagram=gates-table]")).toHaveCount(1);
      await expect(page.locator("table[data-diagram=gates-table] tbody tr")).toHaveCount(8);
      await page.setViewportSize({ width: 360, height: 800 });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow).toBeLessThanOrEqual(0);
    });

    for (const width of [390, 1000, 1440]) {
      test(`diagram text renders at 11 px or larger at ${width} px`, async ({ browser }) => {
        const context = await browser.newContext({ viewport: { width, height: 900 } });
        const page = await context.newPage();
        let count = 0;
        for (const id of CHAPTERS) {
          await page.goto(chapterUrl(id));
          // The role matrix ships a phone and a wide variant; the one not shown has no box and is skipped.
          const sizes = await page.locator("svg[data-diagram] text").evaluateAll((els) =>
            els.flatMap((el) => {
              const svg = (el as SVGTextElement).ownerSVGElement as SVGSVGElement;
              if (!svg.getBoundingClientRect().width) return [];
              const scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
              return [parseFloat(getComputedStyle(el).fontSize) * scale];
            }),
          );
          count += sizes.length;
          for (const s of sizes) expect(s, `${id} at ${width}px`).toBeGreaterThanOrEqual(11);
        }
        expect(count).toBeGreaterThan(10);
        await context.close();
      });
    }

    test("no running animations under reduced motion; the tool map draws when motion is allowed", async ({ browser }) => {
      const reduced = await browser.newContext({ reducedMotion: "reduce" });
      const p1 = await reduced.newPage();
      await p1.goto(chapterUrl("tooling"));
      await p1.locator("svg[data-diagram=tool-map]").scrollIntoViewIfNeeded();
      await p1.waitForTimeout(300);
      expect(await p1.evaluate(() => document.getAnimations().length)).toBe(0);
      await reduced.close();

      const allowed = await browser.newContext({ reducedMotion: "no-preference" });
      const p2 = await allowed.newPage();
      await p2.goto(chapterUrl("tooling"));
      await p2.locator("svg[data-diagram=tool-map]").scrollIntoViewIfNeeded();
      await p2.waitForTimeout(300);
      expect(await p2.evaluate(() => document.getAnimations().length)).toBeGreaterThan(0);
      await allowed.close();
    });

    for (const theme of ["light", "dark"] as const) {
      test(`text contrast passes WCAG AA in the ${theme} theme (axe color-contrast)`, async ({ page }) => {
        await page.addInitScript((t) => {
          try {
            localStorage.setItem("theme", t);
          } catch {}
        }, theme);
        for (const url of [hub, chapterUrl("guardrails")]) {
          await page.goto(url);
          await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
          const results = await new AxeBuilder({ page }).withRules(["color-contrast"]).analyze();
          expect(results.violations.map((v) => v.nodes.map((n) => n.html)), url).toEqual([]);
          // Accent-coloured small text must use the darker --acc-text token (plain --acc is 3.4:1 in light).
          const accent = page.locator("[data-chapter-number], [data-chapter-card] .n, .example .k").first();
          const ratio = await accent.evaluate((el) => {
            const L = (c: string) => {
              const [r, g, b] = c.match(/\d+/g)!.slice(0, 3).map((v) => Number(v) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));

              return 0.2126 * r + 0.7152 * g + 0.0722 * b;
            };
            const fg = L(getComputedStyle(el).color);
            const bg = L(getComputedStyle(document.body).backgroundColor);

            return (Math.max(fg, bg) + 0.05) / (Math.min(fg, bg) + 0.05);
          });
          expect(ratio, url).toBeGreaterThanOrEqual(4.5);
        }
      });
    }

    test("the review chapter shows its flow up front and keeps the method in its detail", async ({ page }) => {
      await page.goto(chapterUrl("review"));
      await expect(page.locator("article [data-glance]")).toHaveCount(1);
      await expect(page.locator("article [data-diagram=review-flow]")).toHaveCount(1);
      const details = page.locator("article [data-detail]");
      await expect(details).toHaveCount(1);
      expect(await details.locator("dl.facts").count()).toBeGreaterThanOrEqual(5);
      // The gates chapter no longer carries it.
      await page.goto(chapterUrl("guardrails"));
      await expect(page.locator("[data-diagram=review-flow]")).toHaveCount(0);
    });

    test("the offer chapter shows the three offer cards; the calls to action live once, in the footer", async ({ page }) => {
      await page.goto(chapterUrl("offer"));
      const offer = page.locator("article[data-chapter=offer]");
      await expect(offer.locator("[data-offer-card]")).toHaveCount(3);
      await expect(offer.locator("a[href^='mailto:']")).toHaveCount(0);
      await expect(page.locator("footer a[href^='mailto:']")).toHaveCount(1);
      await expect(page.locator("footer a[href*='linkedin.com']")).toHaveCount(1);
    });

    test("says front-end nowhere", async ({ page }) => {
      for (const url of [hub, ...CHAPTERS.map(chapterUrl)]) {
        await page.goto(url);
        expect((await page.locator("main").textContent()) ?? "", url).not.toMatch(/front[-\s]?end/i);
      }
    });

    test("names no bank, no client industry, no cv-only term, no banned words", async ({ page }) => {
      for (const url of [hub, ...CHAPTERS.map(chapterUrl)]) {
        await page.goto(url);
        const html = await page.content();
        expect(html, url).not.toMatch(/bank|banc/i);
        expect(html, url).not.toMatch(/ratchet|ráčn/i);
        expect(html, url).not.toMatch(/AI does everything|AI dělá všechno|10× engineer/i);
        for (const rule of cvOnly) expect(matchesRule(rule, html), `${url}: ${rule.label}`).toBe(false);
      }
      await page.goto(hub);
      expect((await page.locator("main").textContent()) ?? "").toMatch(/2026/);
    });
  });
}
