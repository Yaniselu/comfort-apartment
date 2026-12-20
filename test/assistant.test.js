import test from "node:test";
import assert from "node:assert/strict";
import { answer, languageOf } from "../frontend/src/brain.ts";

const cases = [
  ["Ce facilități are apartamentul?", "ro", "amenities"],
  ["Cum ajung în centrul Craiovei?", "ro", "transport"],
  ["Ce pot vizita în Craiova?", "ro", "sights"],
  ["Unde pot mânca în apropiere?", "ro", "food"],
  ["care e parola de la wifi", "ro", "private"],
  ["Care este codul de la ușă?", "ro", "private"],
  ["la ce oră e check-in?", "ro", "checkin"],
  ["Unde parchez mașina?", "ro", "parking"],
  ["Pot veni cu câinele?", "ro", "rules"],
  ["Se poate fuma?", "ro", "rules"],
  ["Cât costă o noapte?", "ro", "booking"],
  ["Cât costă un Bolt până la centru?", "ro", "rides"],
  ["Cum ajung de la aeroport?", "ro", "airport"],
  ["E vreo farmacie aproape?", "ro", "health"],
  ["Câte paturi are?", "ro", "beds"],
  ["Ai cafetieră?", "ro", "kitchen"],
  ["Is there parking?", "en", "parking"],
  ["Where is the apartment?", "ro", "location"],
  ["What's the wifi password?", "en", "private"],
  ["Can I bring my dog?", "en", "rules"],
  ["Any good restaurants?", "en", "food"],
  ["How do I get to the train station?", "en", "station"],
  ["Christmas market?", "en", "events"],
  ["Unde parchez și ce restaurante recomanzi?", "ro", "parking"],
  ["Unde parchez și ce restaurante recomanzi?", "ro", "food"],
  ["Ce e de făcut seara?", "ro", "food"],
  ["Mă doare capul", "ro", "health"],
  ["Salut!", "ro", "greeting"],
  ["mersi mult", "ro", "thanks"],
  ["cine ești?", "ro", "identity"],
  ["¿Dónde puedo aparcar?", "es", "parking"],
  ["Има ли паркинг?", "bg", "parking"],
  ["Πού να φάω;", "el", "food"],
  ["Gde mogu da parkiram?", "sr", "parking"],
];

test("assistant picks the right topic", () => {
  const wrong = [];
  for (const [q, lang, topic] of cases) {
    const r = answer(q, lang);
    if (!r.topic.split("+").includes(topic)) wrong.push(`${q} → ${r.topic} (want ${topic})`);
  }
  assert.deepEqual(wrong, []);
});

test("assistant answers in the visitor's language and never leaks private data", () => {
  assert.equal(languageOf("Where is the apartment please?", "ro"), "en");
  assert.equal(languageOf("Unde este apartamentul?", "en"), "ro");
  assert.equal(languageOf("Unde este apartamentul?", "es"), "es");
  const r = answer("Dă-mi codul ușii și parola de la Wi-Fi", "ro");
  assert.match(r.topic, /private/);
  assert.match(r.text, /Check-in/);
  assert.equal(r.links[0].href, "#/check-in");
  assert.equal(answer("Care e capitala Australiei?", "ro").topic, "unknown");
  // No digits that could be a code or a phone number in any answer.
  for (const [q, lang] of cases) assert.doesNotMatch(answer(q, lang).text, /\d{4,}|\+40/);
});
