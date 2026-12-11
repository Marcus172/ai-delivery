import { getCollection } from "astro:content";
import { INTRO_ID, type ChapterId, type PageChapterId } from "../content.config";
import type { Locale } from "../i18n/locales";
import { csTypo } from "./l10n";

/**
 * The AI Delivery chapters of one locale in reading order, with typography applied. The MDX body is
 * rendered by the page that shows it (`render(entry)` inside an .astro file), as with the cases.
 */
export async function loadChapters(locale: Locale) {
  const typo = (s: string) => (locale === "cs" ? csTypo(s) : s);
  const entries = (await getCollection("aiDelivery", ({ id }) => id.startsWith(`${locale}/`))).sort((a, b) => a.data.order - b.data.order);

  return entries.map((entry) => ({
    ...entry.data,
    id: entry.data.id as ChapterId,
    title: typo(entry.data.title),
    summary: typo(entry.data.summary),
    entry,
  }));
}

/**
 * The hub's introduction and the chapters that are pages, numbered from 01 in reading order (the
 * introduction is not a numbered chapter).
 */
export async function loadAiDelivery(locale: Locale) {
  const all = await loadChapters(locale);
  const intro = all.find((c) => c.id === INTRO_ID);
  if (!intro) throw new Error(`${locale}: the AI Delivery introduction is missing`);
  const pages = all
    .filter((c) => c.id !== INTRO_ID)
    .map((c, i) => ({ ...c, id: c.id as PageChapterId, number: String(i + 1).padStart(2, "0") }));

  return { intro, pages };
}
