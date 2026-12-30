// Real Booking.com reviews added after the host had already saved the site
// from the admin page. Each one is added to the saved site once; the ids
// offered are remembered, so a review the host deletes does not come back.
// Only real reviews go here: the original text exactly as the guest wrote it,
// the other languages as faithful translations. The same reviews are in
// frontend/src/reviews-data.ts for a site that was never saved.
export const newReviews = [
  {
    id: "21113536-ffc9-476d-91c0-be2e460ba08f",
    name: "Kaloyan",
    country: "BG",
    original: "en",
    reviewed: "2026-12-28",
    stay: "2026-12",
    nights: 1,
    score: 10,
    title: {
      en: "Perfect apartment. I recommend it for everyone who want to go to Craiova.",
      ro: "Apartament perfect. Îl recomand tuturor celor care vor să meargă la Craiova.",
      bg: "Перфектен апартамент. Препоръчвам го на всеки, който иска да отиде в Крайова.",
      es: "Apartamento perfecto. Lo recomiendo a todos los que quieran ir a Craiova.",
      pt: "Apartamento perfeito. Recomendo-o a todos os que queiram ir a Craiova.",
      sr: "Savršen apartman. Preporučujem ga svima koji žele da odu u Krajovu.",
      el: "Τέλειο διαμέρισμα. Το προτείνω σε όλους όσους θέλουν να πάνε στην Κραϊόβα.",
    },
    good: { en: "Everything", ro: "Totul", bg: "Всичко", es: "Todo", pt: "Tudo", sr: "Sve", el: "Τα πάντα" },
    bad: { en: "Nothing", ro: "Nimic", bg: "Нищо", es: "Nada", pt: "Nada", sr: "Ništa", el: "Τίποτα" },
  },
];
const ids = newReviews.map((r) => r.id);
// The saved site with the reviews it has not been offered yet, newest first.
export function withNewReviews(value) {
  const settings = value?.settings;
  if (!settings) return settings ?? null;
  const offered = new Set(value.offered || []);
  const have = new Set((settings.reviews || []).map((r) => r.id));
  const add = newReviews.filter((r) => !offered.has(r.id) && !have.has(r.id));
  if (!add.length) return settings;
  return { ...settings, reviews: [...add, ...(settings.reviews || [])] };
}
// Once the host saves, every review here has been offered.
export function offered(value) {
  return [...new Set([...(value?.offered || []), ...ids])];
}
