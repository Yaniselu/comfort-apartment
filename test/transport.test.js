import test from "node:test";
import assert from "node:assert/strict";
import { addresses, compareTrip } from "../frontend/src/transport.ts";

test("estimates whole-group fares and favours a car within 3 lei", () => {
  assert.deepEqual(compareTrip(3, 2), {
    bus: 8,
    ride: 14,
    cars: 1,
    byCar: false,
  });
  assert.deepEqual(compareTrip(3, 3), {
    bus: 12,
    ride: 14,
    cars: 1,
    byCar: true,
  });
  assert.equal(compareTrip(3.3, 3).byCar, true);
  assert.equal(compareTrip(3.7, 3).byCar, false);
  assert.equal(compareTrip(2, 4).ride, 12);
  assert.deepEqual(compareTrip(11, 5), {
    bus: 20,
    ride: 72,
    cars: 2,
    byCar: false,
  });
});
test("pass destination to journey planners and provide a fallback address", () => {
  const links = addresses({
    query: "Gară, Piața Constantin Brâncuși",
    name: "Gara Craiova",
    point: "44.32883,23.81668",
  });
  const uber = new URL(links.uber).searchParams;
  assert.equal(uber.get("dropoff[formatted_address]"), links.name);
  assert.equal(uber.get("dropoff[latitude]"), "44.32883");
  const payload = JSON.parse(new URL(links.bolt).searchParams.get("_p"));
  assert.equal(payload.destination_address, links.name);
  assert.equal(payload.destination_longitude, 23.81668);
  // The bus route goes to the exact pin; without one, to the address.
  assert.equal(new URL(links.bus).searchParams.get("destination"), "44.32883,23.81668");
  const plain = addresses({ query: "Strada Lipscani", name: "Lipscani" });
  assert.equal(new URL(plain.bus).searchParams.get("destination"), "Strada Lipscani, Craiova, România");
  assert.equal(new URL(links.bus).searchParams.get("travelmode"), "transit");
});
