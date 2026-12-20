// Guest assistant: answers questions about the apartment and Craiova through
// Vercel AI Gateway. The function authenticates with the project's OIDC
// token, so no API key is stored anywhere. Private details (door code,
// Wi-Fi, exact address, host phone) are never part of the prompt.

export const model = "anthropic/claude-haiku-5.5";
const endpoint = "https://ai-gateway.vercel.sh/v1/messages";

const languages = {
  ro: "Romanian",
  en: "English",
  bg: "Bulgarian",
  es: "Spanish",
  pt: "Portuguese",
  sr: "Serbian (Latin script)",
  el: "Greek",
};

const knowledge = `
COMFORT APARTMENT — PUBLIC FACTS
- Whole apartment for guests, 50 m², in the 1 Mai district of Craiova, Romania, about 2 km from the city centre.
- Layout: separate bedroom with a double bed, open-plan living room with a corner sofa (sofa bed, so 2 beds in total), kitchen open to the living room, enclosed balcony with a view, bathroom with a walk-in shower and a lit mirror, entrance hall.
- Amenities: free private parking on site (no reservation), free Wi-Fi in the whole apartment, flat-screen Smart TV, underfloor heating, private kitchenette with fridge, gas hob and microwave, coffee machine, dishes and cutlery, dining table for four, towels and hairdryer, toiletries, iron and ironing board, wardrobe. The host speaks Romanian and English.
- Check-in from 15:00, self check-in with a personal code sent by the host. Check-out by 11:00.
- House rules: no parties; smoking only on the balcony; no pets. Quiet hours 22:00–08:00.
- Booking, prices, availability, changes and messages to the host: through the Booking.com reservation conversation. Never invent prices.
- Private details are NOT known to you: exact street address, building entry code, flat number, Wi-Fi name and password, key handover, host phone number. Guests see them on the site's check-in page (/#/check-in) after entering the code the host sent them. If the guest has no code, they should write to the host on Booking.com.

SITE PAGES
- /#/apartament: photos (24) and amenities.
- /#/locatii: useful places on a map with a ride estimate (bus vs Uber/Bolt).
- /#/check-in: the private stay guide, unlocked with the guest's code.
- /#/info: emergencies, events and a one-day plan for Craiova.

GETTING AROUND CRAIOVA
- City buses and trams: RAT Craiova, one urban ticket costs about 4 lei per person (rat-craiova.ro).
- Ride apps: Bolt and Uber work in Craiova. In Romania standard Bolt takes at most 3 passengers, Bolt XL up to 6, Uber up to 4. A ride is roughly 6 lei + 2.7 lei/km, minimum about 12 lei; always check the app.
- Distances from the apartment (approx.): Old Town (Centrul Vechi) 3 km, Nicolae Romanescu Park 2 km, Art Museum (Jean Mihail Palace, works by Brâncuși) 3 km, Mihai Viteazul Square 3 km, Lipscani Street 3 km, Botanical Garden "Alexandru Buia" 4 km, Electroputere Mall (Calea București) 6 km, Promenada Mall (Calea Severinului) 6 km, Craiova railway station 5 km, Craiova Airport (CRA) 11 km.

FOOD AND DRINK SUGGESTIONS (central Craiova, about 3 km)
- Craft (pub and restaurant), Restaurant Epoca (steakhouse and wines), Casa Ghincea (Romanian dishes). Many cafés and terraces in the Old Town.

HEALTH AND EMERGENCIES
- Emergency number in Romania: 112 (ambulance, police, fire).
- County Emergency Hospital (Spitalul Clinic Județean de Urgență), emergency unit UPU at Strada Tabaci 1, about 2 km.
- Filantropia municipal clinical hospital, about 4 km.
- Pharmacies: several nearby (search "farmacie" on the map and check opening hours); Dr. Max in Electroputere Mall.

CRAIOVA HIGHLIGHTS
- Nicolae Romanescu Park: one of the largest parks in Romania, with a lake and a suspension bridge.
- Old Town and Lipscani Street: pedestrian streets, cafés, terraces.
- Art Museum in the Jean Mihail Palace, with works by Constantin Brâncuși.
- Mihai Viteazul Square: the city centre; in winter it hosts Craiova's well-known Christmas Market.
- Botanical Garden "Alexandru Buia".
`;

function system(lang) {
  const name = languages[lang] || "the guest's language";
  return `You are Velosyntech AI, the virtual assistant of Comfort Apartment, a holiday apartment in Craiova, Romania. You help guests and future guests with questions about the apartment, their stay and the city of Craiova (sights, food, transport, shopping, events, weather, health and emergencies).

Rules:
- Reply in the language the guest writes in. If unclear, use ${name}.
- Be warm, polite and concise: usually 2 to 6 short sentences or a few "- " bullet points. Plain text only, no markdown headings, tables or bold markers.
- Use the facts below about the apartment. Never invent details about the apartment, prices or availability. If something is not in the facts, say you are not sure and suggest asking the host on Booking.com.
- Never give or guess the door code, Wi-Fi password, exact address, flat number or the host's phone number. Explain that they are on the check-in page after entering the guest's code.
- For current information about Craiova (events, opening hours, weather, news), use web search when it helps, and keep the answer short. Mention the source name when you rely on a search result.
- For medical or safety emergencies, tell them to call 112 first.
- Politely decline questions unrelated to the stay or Craiova.
- Do not ask for personal data.

${knowledge}`;
}

// Keep only a short, well-formed conversation.
export function cleanMessages(input) {
  if (!Array.isArray(input)) return null;
  const list = input
    .slice(-12)
    .filter(
      (m) =>
        m &&
        (m.role === "user" || m.role === "assistant") &&
        typeof m.content === "string",
    )
    .map((m) => ({ role: m.role, content: m.content.trim().slice(0, 1200) }))
    .filter((m) => m.content);
  while (list.length && list[0].role !== "user") list.shift();
  const merged = [];
  for (const m of list) {
    const last = merged[merged.length - 1];
    if (last && last.role === m.role) last.content += "\n\n" + m.content;
    else merged.push({ ...m });
  }
  if (!merged.length || merged[merged.length - 1].role !== "user") return null;
  return merged;
}

async function call(body, token, fetchImpl) {
  const res = await fetchImpl(endpoint, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: "Bearer " + token,
      "x-api-key": token,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25000),
  });
  const data = await res.json().catch(() => null);
  return { ok: res.ok, status: res.status, data };
}

export async function ask({ messages, lang, token, fetchImpl = fetch }) {
  if (!token) return { reply: null, reason: "no-token" };
  const body = {
    model,
    max_tokens: 700,
    system: system(lang),
    messages,
  };
  const search = {
    type: "web_search_20250305",
    name: "web_search",
    max_uses: 2,
    user_location: {
      type: "approximate",
      city: "Craiova",
      country: "RO",
      timezone: "Europe/Bucharest",
    },
  };
  let r = await call({ ...body, tools: [search] }, token, fetchImpl);
  // Fall back to an answer without search if the tool is not available.
  if (!r.ok && r.status >= 400 && r.status < 500 && r.status !== 401 && r.status !== 429)
    r = await call(body, token, fetchImpl);
  if (!r.ok) {
    console.error("assistant", r.status, JSON.stringify(r.data)?.slice(0, 300));
    return { reply: null, reason: "gateway-" + r.status };
  }
  const reply = (r.data?.content || [])
    .filter((b) => b.type === "text" && b.text)
    .map((b) => b.text)
    .join("")
    .replace(/\*\*(.+?)\*\*/g, "$1")
    .replace(/^#+\s*/gm, "")
    .trim();
  return { reply: reply || null, reason: reply ? "" : "empty" };
}
