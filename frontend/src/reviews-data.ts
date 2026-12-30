// Copied by hand from the Booking.com listing (public guest reviews). Only
// real reviews go here: name, country, dates, score and the original text
// exactly as shown; the other languages are faithful translations.
export type Lang = "ro" | "en" | "bg" | "es" | "pt" | "sr" | "el";
type Text = { ro: string; en: string };
export type Translated = Partial<Record<Lang, string>>;
export type Review = {
  id?: string;
  name: string;
  country: string; // ISO 3166 code, shown in the visitor's language
  original: Lang; // the language the guest wrote in
  reviewed: string; // YYYY-MM-DD
  stay: string; // YYYY-MM
  nights: number;
  score: number;
  title?: Translated;
  good?: Translated;
  bad?: Translated;
};
export const rating: {
  // Overall Booking.com score, label and count; null until known.
  score: number | null;
  label: Text;
  count: number;
  categories: (Text & { score: number })[];
  reviews: Review[];
} = {
  score: null,
  label: { ro: "", en: "" },
  count: 0,
  categories: [],
  reviews: [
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
    {
      name: "Goilashki",
      country: "BG",
      original: "bg",
      reviewed: "2026-12-21",
      stay: "2026-12",
      nights: 2,
      score: 10,
      title: {
        bg: "Приятно, уютно и спокойно.",
        ro: "Plăcut, primitor și liniștit.",
        en: "Pleasant, cosy and quiet.",
        es: "Agradable, acogedor y tranquilo.",
        pt: "Agradável, acolhedor e tranquilo.",
        sr: "Prijatno, udobno i mirno.",
        el: "Ευχάριστο, ζεστό και ήσυχο.",
      },
      good: {
        bg: "Чисто, подредено, топло, достъпно. Безплатен паркинг. Отлично отношение на хазаите. Бих отишъл пак. Блокът е съвсем нов. С такси за 4 евро се движиш из Крайова.",
        ro: "Curat, ordonat, cald, accesibil. Parcare gratuită. Gazdele s-au purtat excelent. Aș merge din nou. Blocul este complet nou. Cu taxiul te miști prin Craiova cu 4 euro.",
        en: "Clean, tidy, warm, affordable. Free parking. The hosts were excellent. I would go again. The building is brand new. A taxi gets you around Craiova for 4 euros.",
        es: "Limpio, ordenado, cálido, asequible. Aparcamiento gratuito. Un trato excelente por parte de los anfitriones. Volvería. El edificio es totalmente nuevo. En taxi te mueves por Craiova por 4 euros.",
        pt: "Limpo, arrumado, quente, acessível. Estacionamento gratuito. Os anfitriões foram excelentes. Voltaria. O edifício é completamente novo. De táxi desloca-se por Craiova por 4 euros.",
        sr: "Čisto, uredno, toplo, pristupačno. Besplatan parking. Odličan odnos domaćina. Išao bih ponovo. Zgrada je potpuno nova. Taksijem se po Krajovi voziš za 4 evra.",
        el: "Καθαρό, τακτοποιημένο, ζεστό, οικονομικό. Δωρεάν πάρκινγκ. Εξαιρετική συμπεριφορά από τους οικοδεσπότες. Θα ξαναπήγαινα. Η πολυκατοικία είναι ολοκαίνουργια. Με ταξί κινείσαι στην Κραϊόβα με 4 ευρώ.",
      },
      bad: {
        bg: "Нямаше нещо да не ми хареса.",
        ro: "Nu a fost nimic care să nu-mi placă.",
        en: "There was nothing I didn't like.",
        es: "No hubo nada que no me gustara.",
        pt: "Não houve nada de que não gostasse.",
        sr: "Nije bilo ničega što mi se nije dopalo.",
        el: "Δεν υπήρχε κάτι που να μη μου άρεσε.",
      },
    },
  ],
};
