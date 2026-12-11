import { getCollection } from "astro:content";
import type { PracticeId } from "../content.config";
import type { Locale } from "../i18n/locales";
import { csTypo } from "./l10n";

/**
 * One method page of a locale, with typography applied. The MDX body is rendered by the page that shows
 * it (`render(entry)` inside an .astro file), as with the cases.
 */
export async function loadPractice(locale: Locale, id: PracticeId) {
  const typo = (s: string) => (locale === "cs" ? csTypo(s) : s);
  const entry = (await getCollection("practices", (e) => e.id === `${locale}/${id}`))[0];
  if (!entry) throw new Error(`practice ${locale}/${id} is missing`);

  return { ...entry.data, title: typo(entry.data.title), summary: typo(entry.data.summary), entry };
}
