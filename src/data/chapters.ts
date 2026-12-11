import { getCollection } from "astro:content";
import type { ChapterId } from "../content.config";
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

export type LoadedChapter = Awaited<ReturnType<typeof loadChapters>>[number];

export const chapterNumber = (order: number) => String(order).padStart(2, "0");
