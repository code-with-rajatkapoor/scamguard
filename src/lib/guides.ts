// Guide pages and trust page registry.
//
// Each guide is a plain, indexable page for one common scam. The words live
// in i18n.ts under guide_<name>_title and guide_<name>_1..3, so every guide
// follows the saved language exactly like the checker does. The URL slug
// and the word key are not the same string, so they are mapped here in one
// place. A slug that has no entry here renders no guide at all.

/** URL slug for each guide page. The path is /guides/<slug>. */
export const GUIDE_SLUGS = ['bank-kyc', 'electricity-bill', 'otp-call', 'prize-lottery'] as const;

export type GuideSlug = (typeof GUIDE_SLUGS)[number];

export function isGuideSlug(value: string): value is GuideSlug {
  return (GUIDE_SLUGS as readonly string[]).includes(value);
}

/** Word-key prefix in i18n.ts for each URL slug. */
const GUIDE_KEY_PREFIX: Record<GuideSlug, string> = {
  'bank-kyc': 'guide_kyc',
  'electricity-bill': 'guide_electric',
  'otp-call': 'guide_otp',
  'prize-lottery': 'guide_prize',
};

/** The three body lines for one guide, in order. */
export function guideKeys(slug: GuideSlug): { title: string; lines: [string, string, string] } {
  const prefix = GUIDE_KEY_PREFIX[slug];
  return {
    title: `${prefix}_title`,
    lines: [`${prefix}_1`, `${prefix}_2`, `${prefix}_3`],
  };
}
