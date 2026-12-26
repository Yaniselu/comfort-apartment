// Copied by hand from the Booking.com listing (public guest reviews).
// Only real reviews go here: names, countries and texts exactly as shown.
type Text = { ro: string; en: string };
export type Review = {
  name: string;
  country: string;
  when?: string;
  score?: number;
  title?: string;
  good?: string;
  bad?: string;
};
export const rating: {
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
  reviews: [],
};
