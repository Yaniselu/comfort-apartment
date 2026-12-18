export const rooms = [
  {
    file: "living",
    id: 5,
    ro: "Living",
    en: "Living room",

    focus: "68% 76%",
  },
  {
    file: "kitchen",
    id: 3,
    ro: "Bucătărie",
    en: "Kitchen",

    focus: "53% 64%",
  },
  {
    file: "balcony",
    id: 12,
    ro: "Balcon",
    en: "Balcony",

    focus: "60% 51%",
  },
  {
    file: "bedroom",
    id: 8,
    ro: "Dormitor",
    en: "Bedroom",

    focus: "42% 65%",
  },
  {
    file: "bathroom",
    id: 15,
    ro: "Baie",
    en: "Bathroom",

    focus: "55% 56%",
  },
  { file: "hall", id: 1, ro: "Hol", en: "Entrance", focus: "54% 54%" },
] as const;
type Shot = {
  id: number;
  room: (typeof rooms)[number]["file"];
  ro: string;
  en: string;
};
export const photos: Shot[] = [
  {
    id: 5,
    room: "living",
    ro: "Canapeaua de colț cu perne muștar",
    en: "Corner sofa with mustard cushions",
  },
  {
    id: 2,
    room: "living",
    ro: "Livingul văzut dinspre dormitor",
    en: "Living room from the bedroom",
  },
  {
    id: 4,
    room: "living",
    ro: "Televizorul și masa cu patru locuri",
    en: "TV and dining table for four",
  },
  {
    id: 3,
    room: "kitchen",
    ro: "Bucătăria deschisă spre living",
    en: "Open kitchen and living space",
  },
  {
    id: 6,
    room: "kitchen",
    ro: "Espressor, cuptor cu microunde și frigider",
    en: "Coffee machine, microwave and fridge",
  },
  {
    id: 18,
    room: "kitchen",
    ro: "Veselă și pahare lângă chiuvetă",
    en: "Dishes and glasses by the sink",
  },
  {
    id: 19,
    room: "kitchen",
    ro: "Plita cu două arzătoare și sertarul cu tacâmuri",
    en: "Two-burner hob and cutlery drawer",
  },
  {
    id: 12,
    room: "balcony",
    ro: "Balconul închis, cu acces din bucătărie",
    en: "Enclosed balcony off the kitchen",
  },
  {
    id: 11,
    room: "balcony",
    ro: "Fereastra balconului și centrala termică",
    en: "Balcony window and boiler",
  },
  {
    id: 8,
    room: "bedroom",
    ro: "Patul dublu și draperiile",
    en: "Double bed and curtains",
  },
  {
    id: 7,
    room: "bedroom",
    ro: "Televizorul de pe peretele opus patului",
    en: "Wall-mounted TV opposite the bed",
  },
  {
    id: 9,
    room: "bedroom",
    ro: "Tăblia tapițată și cele două noptiere",
    en: "Upholstered headboard and bedside tables",
  },
  {
    id: 10,
    room: "bedroom",
    ro: "Dulapul cu trei uși",
    en: "Three-door wardrobe",
  },
  {
    id: 15,
    room: "bathroom",
    ro: "Dușul cu paravan de sticlă",
    en: "Walk-in shower with glass screen",
  },
  {
    id: 13,
    room: "bathroom",
    ro: "Baia privată văzută din hol",
    en: "Private bathroom from the hall",
  },
  {
    id: 14,
    room: "bathroom",
    ro: "Oglinda și mobilierul suspendat",
    en: "Mirror and floating vanity",
  },
  {
    id: 16,
    room: "bathroom",
    ro: "Prosoape și produse de îngrijire",
    en: "Towels and toiletries",
  },
  {
    id: 17,
    room: "bathroom",
    ro: "Uscătorul de păr din sertarul de sub lavoar",
    en: "Hairdryer in the drawer below the sink",
  },
  {
    id: 1,
    room: "hall",
    ro: "Holul cu oglinzi rotunde",
    en: "Hall with round mirrors",
  },
  {
    id: 20,
    room: "hall",
    ro: "Intrarea în apartament și pantofarul",
    en: "Entrance and shoe cabinet",
  },
];

export const route = [1, 5, 6, 11, 12, 3, 4, 8, 7, 9, 10, 2, 13, 15, 14, 20];
