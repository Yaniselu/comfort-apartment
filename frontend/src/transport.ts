export type Destination = {
  query: string;
  name: string;
  point?: string;
};
// Seats per car in Romania: Bolt takes 3 passengers, Bolt XL 6, Uber 4.
export const seats = { uber: 4, bolt: 3, xl: 6 } as const;
export function fleet(people: number) {
  return {
    uber: Math.ceil(people / seats.uber),
    bolt: Math.ceil(people / seats.bolt),
    xl: Math.ceil(people / seats.xl),
  };
}
export function compareTrip(km: number, people: number) {
  const cars = Math.ceil(people / 4);
  const bus = 4 * people;
  const ride = cars * Math.max(12, Math.round(6 + 2.7 * km));
  return { cars, bus, ride, byCar: ride <= bus + 3 };
}
export function addresses(p: Destination) {
  const [lat, lon] = (p.point || "").split(",");
  // A short address is read as one in Craiova; a full one is kept as written.
  const name = /craiova|românia|romania/i.test(p.query) ? p.query : p.query + ", Craiova, România";
  const uber = new URL("https://m.uber.com/ul/");
  uber.searchParams.set("action", "setPickup");
  uber.searchParams.set("pickup", "my_location");
  uber.searchParams.set("dropoff[nickname]", p.name);
  uber.searchParams.set("dropoff[formatted_address]", name);
  if (lat && lon) {
    uber.searchParams.set("dropoff[latitude]", lat);
    uber.searchParams.set("dropoff[longitude]", lon);
  }
  const bolt = new URL("https://bolt.sng.link/Epy3j/o5l4/8p88");
  // The app may ignore passenger-link metadata. Keep a copyable address on the page.
  bolt.searchParams.set(
    "_p",
    JSON.stringify({
      destination_address: name,
      destination_latitude: Number(lat),
      destination_longitude: Number(lon),
    }),
  );
  const bus = new URL("https://www.google.com/maps/dir/");
  bus.searchParams.set("api", "1");
  bus.searchParams.set("travelmode", "transit");
  bus.searchParams.set("destination", p.point || name);
  return { uber: uber.href, bolt: bolt.href, bus: bus.href, name };
}

// ── Locations ─────────────────────────────────────────────
// A pin as "lat,lon" with 5 decimals (about 1 m).
export function pin(lat: number, lon: number) {
  return `${lat.toFixed(5)},${lon.toFixed(5)}`;
}
// Reads a Google Maps (or Apple, Waze, OpenStreetMap) link, or plain
// coordinates, and returns the pin and, when the link has one, the place name.
// Short links (maps.app.goo.gl) are opened by the server first.
export function parseMapLink(input: string): { point?: string; name?: string } {
  const s = input.trim();
  let text = s;
  try {
    text = decodeURIComponent(s.replace(/\+/g, " "));
  } catch {
    /* keep the raw text */
  }
  const num = "(-?\\d{1,3}(?:\\.\\d+)?)";
  const patterns = [
    new RegExp(`!3d${num}!4d${num}`), // the pin of a place page
    new RegExp(`[?&](?:q|query|ll|daddr|destination|center|mlat)=${num}\\s*,\\s*${num}`),
    new RegExp(`/(?:search|dir/[^/]*|place)/${num},\\s*${num}`),
    new RegExp(`@${num},${num}`), // the map view
    new RegExp(`^${num}\\s*,\\s*${num}$`),
  ];
  let point: string | undefined;
  for (const p of patterns) {
    const m = text.match(p);
    if (m) {
      const lat = Number(m[1]), lon = Number(m[2]);
      if (Math.abs(lat) <= 90 && Math.abs(lon) <= 180) {
        point = pin(lat, lon);
        break;
      }
    }
  }
  if (!point) {
    const osm = text.match(/[?&]mlat=(-?[\d.]+)&mlon=(-?[\d.]+)/);
    if (osm) point = pin(Number(osm[1]), Number(osm[2]));
  }
  const place = text.match(/\/maps\/place\/([^/@?]+)/);
  const name = place?.[1].trim();
  return { point, name: name && !/^-?\d/.test(name) ? name.slice(0, 80) : undefined };
}
// Road distance from the apartment, estimated from the straight line: city
// streets are about 30% longer. Whole kilometres, at least 1.
export function roadKm(from: string, to: string) {
  const [a, b] = [from, to].map((p) => p.split(",").map(Number));
  const rad = Math.PI / 180;
  const h =
    Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 +
    Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
  const km = 2 * 6371 * Math.asin(Math.sqrt(h));
  return Math.max(1, Math.round(km * 1.3));
}
