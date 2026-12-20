export type Destination = {
  query: string;
  ro: string;
  km: number;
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
  const name = p.query + ", Craiova, România";
  const uber = new URL("https://m.uber.com/ul/");
  uber.searchParams.set("action", "setPickup");
  uber.searchParams.set("pickup", "my_location");
  uber.searchParams.set("dropoff[nickname]", p.ro);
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
  bus.searchParams.set("destination", name);
  return { uber: uber.href, bolt: bolt.href, bus: bus.href, name };
}
