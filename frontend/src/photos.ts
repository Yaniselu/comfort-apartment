export const rooms = [
  { file: "living", id: 29, ro: "Living", en: "Living room", focus: "64% 78%" },
  { file: "kitchen", id: 42, ro: "Bucătărie", en: "Kitchen", focus: "45% 60%" },
  { file: "bedroom", id: 25, ro: "Dormitor", en: "Bedroom", focus: "40% 62%" },
  { file: "bathroom", id: 28, ro: "Baie", en: "Bathroom", focus: "50% 55%" },
  { file: "balcony", id: 23, ro: "Balcon", en: "Balcony", focus: "70% 50%" },
  { file: "hall", id: 39, ro: "Hol", en: "Entrance", focus: "60% 55%" },
  { file: "building", id: 32, ro: "Bloc", en: "Building", focus: "40% 45%" },
] as const;
type Shot = {
  id: number;
  room: (typeof rooms)[number]["file"];
  ro: string;
  en: string;
};
export const photos: Shot[] = [
  {
    id: 29,
    room: "living",
    ro: "Livingul deschis, cu canapea de colț",
    en: "Open-plan living room with corner sofa",
  },
  {
    id: 36,
    room: "living",
    ro: "Televizorul și masa pentru patru persoane",
    en: "TV and dining table for four",
  },
  {
    id: 40,
    room: "living",
    ro: "Livingul văzut spre intrare",
    en: "Living room towards the entrance",
  },
  {
    id: 42,
    room: "kitchen",
    ro: "Bucătăria deschisă și masa pentru patru",
    en: "Open kitchen and table for four",
  },
  {
    id: 21,
    room: "kitchen",
    ro: "Frigiderul, cuptorul cu microunde și blatul",
    en: "Fridge, microwave and worktop",
  },
  {
    id: 31,
    room: "kitchen",
    ro: "Plita pe gaz și sertarul cu tacâmuri",
    en: "Gas hob and cutlery drawer",
  },
  {
    id: 44,
    room: "kitchen",
    ro: "Veselă și pahare în dulapul de sub chiuvetă",
    en: "Dishes and glasses under the sink",
  },
  {
    id: 25,
    room: "bedroom",
    ro: "Patul dublu și televizorul",
    en: "Double bed and TV",
  },
  {
    id: 22,
    room: "bedroom",
    ro: "Dormitorul luminos, cu draperii",
    en: "Bright bedroom with curtains",
  },
  {
    id: 37,
    room: "bedroom",
    ro: "Patul dublu și dulapul",
    en: "Double bed and wardrobe",
  },
  {
    id: 38,
    room: "bedroom",
    ro: "Dulapul cu trei uși",
    en: "Three-door wardrobe",
  },
  {
    id: 28,
    room: "bathroom",
    ro: "Baia cu duș walk-in și oglindă luminată",
    en: "Bathroom with walk-in shower and lit mirror",
  },
  {
    id: 35,
    room: "bathroom",
    ro: "Baia cu finisaje de marmură",
    en: "Bathroom with marble finishes",
  },
  {
    id: 41,
    room: "bathroom",
    ro: "Dușul cu paravan de sticlă",
    en: "Shower with glass screen",
  },
  {
    id: 33,
    room: "bathroom",
    ro: "Prosoape curate și produse de îngrijire",
    en: "Fresh towels and toiletries",
  },
  {
    id: 30,
    room: "bathroom",
    ro: "Uscătorul de păr din sertarul lavoarului",
    en: "Hairdryer in the vanity drawer",
  },
  {
    id: 23,
    room: "balcony",
    ro: "Balconul închis, cu vedere spre oraș",
    en: "Enclosed balcony with a city view",
  },
  {
    id: 24,
    room: "balcony",
    ro: "Balconul cu centrala termică",
    en: "Balcony with the boiler",
  },
  {
    id: 39,
    room: "hall",
    ro: "Intrarea, cu pantofar și plantă",
    en: "Entrance with shoe cabinet and plant",
  },
  {
    id: 43,
    room: "hall",
    ro: "Ușa de intrare și dulapul pentru încălțăminte",
    en: "Front door and shoe cabinet",
  },
  {
    id: 34,
    room: "hall",
    ro: "Holul cu oglinzi rotunde",
    en: "Hall with round mirrors",
  },
  {
    id: 32,
    room: "building",
    ro: "Blocul, în lumina apusului",
    en: "The building at golden hour",
  },
  {
    id: 27,
    room: "building",
    ro: "Blocul văzut din stradă",
    en: "The building from the street",
  },
  {
    id: 26,
    room: "building",
    ro: "Intrarea în blocul Magnolia",
    en: "Entrance to the Magnolia building",
  },
];
