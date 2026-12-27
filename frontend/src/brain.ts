// Velosyntech AI: a local assistant that answers from the site's public
// information. It runs in the browser, sends nothing anywhere and never knows
// private stay details (door code, Wi-Fi, exact address, host phone): those
// stay behind the guest's code on the check-in page.

export type Lang = "ro" | "en" | "bg" | "es" | "pt" | "sr" | "el";
type Text = Record<Lang, string>;
export type Link = { label: string; href: string };
export type Reply = { text: string; links: Link[]; topic: string };

const L = (
  ro: string,
  en: string,
  bg: string,
  es: string,
  pt: string,
  sr: string,
  el: string,
): Text => ({ ro, en, bg, es, pt, sr, el });

const pages: Record<string, { href: string; label: Text }> = {
  checkin: {
    href: "/check-in",
    label: L("Deschide check-in", "Open check-in", "Отвори check-in", "Abrir check-in", "Abrir check-in", "Otvori check-in", "Άνοιγμα check-in"),
  },
  places: {
    href: "/locatii",
    label: L("Vezi harta", "See the map", "Виж картата", "Ver el mapa", "Ver o mapa", "Pogledaj mapu", "Δες τον χάρτη"),
  },
  info: {
    href: "/info",
    label: L("Pagina Informații", "Information page", "Страница Информация", "Página de información", "Página de informações", "Stranica Informacije", "Σελίδα πληροφοριών"),
  },
  apartment: {
    href: "/apartament",
    label: L("Vezi apartamentul", "See the apartment", "Виж апартамента", "Ver el apartamento", "Ver o apartamento", "Pogledaj apartman", "Δες το διαμέρισμα"),
  },
};

// A rough ride price: 6 lei start + 2.7 lei/km, at least 12 lei.
const fare = (km: number) => {
  const p = Math.max(12, 6 + 2.7 * km);
  return `${Math.round(p / 5) * 5}–${Math.round((p * 1.3) / 5) * 5}`;
};

type Topic = {
  id: string;
  // Space-separated keywords, compared without accents. "~" marks a weak
  // hint, "?" a very weak one (generic words such as "where"), "!" a strong
  // one, "_" joins words of a phrase.
  keys: string; // "$" at the end: exact word only
  answer: Text;
  links?: string[];
};

const topics: Topic[] = [
  {
    id: "greeting",
    keys: "~salut ~buna ~hello ~hi ~hey ~hola ~ola ~ciao ~zdravo ~здравеи ~здрасти ~γεια ~καλησπερα ~servus ~neata",
    answer: L(
      "Bună! Cu ce te pot ajuta? Mă poți întreba despre apartament, check-in, parcare, transport sau ce să vizitezi în Craiova.",
      "Hi! How can I help? You can ask me about the apartment, check-in, parking, getting around or what to see in Craiova.",
      "Здравейте! С какво мога да помогна? Питайте ме за апартамента, настаняването, паркирането, транспорта или какво да видите в Крайова.",
      "¡Hola! ¿En qué puedo ayudarte? Pregúntame por el apartamento, el check-in, el aparcamiento, el transporte o qué ver en Craiova.",
      "Olá! Em que posso ajudar? Pergunte-me sobre o apartamento, o check-in, o estacionamento, os transportes ou o que ver em Craiova.",
      "Zdravo! Kako mogu da pomognem? Pitajte me o apartmanu, prijavi, parkingu, prevozu ili šta da vidite u Krajovi.",
      "Γεια σας! Πώς μπορώ να βοηθήσω; Ρωτήστε με για το διαμέρισμα, το check-in, το πάρκινγκ, τις μετακινήσεις ή τι να δείτε στην Κραϊόβα.",
    ),
  },
  {
    id: "thanks",
    keys: "!multumesc !multumim !mersi !mersic !thanks !thank !thx !gracias !obrigad !hvala !благодаря !мерси !ευχαριστω !ms",
    answer: L(
      "Cu drag! Dacă mai ai întrebări, sunt aici. Sejur plăcut în Craiova!",
      "You're welcome! I'm here if you have more questions. Enjoy your stay in Craiova!",
      "Моля! Тук съм, ако имате още въпроси. Приятен престой в Крайова!",
      "¡De nada! Aquí estoy si tienes más preguntas. ¡Disfruta de tu estancia en Craiova!",
      "De nada! Estou aqui se tiver mais perguntas. Boa estadia em Craiova!",
      "Nema na čemu! Tu sam ako imate još pitanja. Prijatan boravak u Krajovi!",
      "Παρακαλώ! Είμαι εδώ αν έχετε κι άλλες ερωτήσεις. Καλή διαμονή στην Κραϊόβα!",
    ),
  },
  {
    id: "identity",
    keys: "!cine_esti !who_are_you !velosyntech !robot !bot ~numele ~name ~esti_om ~human ~ai ~chatgpt",
    answer: L(
      "Sunt Velosyntech AI, asistentul virtual al Comfort Apartment. Răspund pe loc la întrebări despre apartament, sejur și Craiova, din informațiile publice ale site-ului. Pentru rezervări sau cereri speciale, gazda îți răspunde pe Booking.com.",
      "I'm Velosyntech AI, the Comfort Apartment virtual assistant. I answer questions about the apartment, your stay and Craiova instantly, from the site's public information. For bookings or special requests, the host replies on Booking.com.",
      "Аз съм Velosyntech AI, виртуалният асистент на Comfort Apartment. Отговарям веднага на въпроси за апартамента, престоя и Крайова въз основа на публичната информация в сайта. За резервации или специални молби домакинът отговаря в Booking.com.",
      "Soy Velosyntech AI, el asistente virtual de Comfort Apartment. Respondo al momento sobre el apartamento, tu estancia y Craiova, con la información pública del sitio. Para reservas o peticiones especiales, el anfitrión responde en Booking.com.",
      "Sou o Velosyntech AI, o assistente virtual do Comfort Apartment. Respondo de imediato sobre o apartamento, a estadia e Craiova, com a informação pública do site. Para reservas ou pedidos especiais, o anfitrião responde no Booking.com.",
      "Ja sam Velosyntech AI, virtuelni asistent Comfort Apartment. Odmah odgovaram na pitanja o apartmanu, boravku i Krajovi, na osnovu javnih informacija sa sajta. Za rezervacije ili posebne zahteve domaćin odgovara na Booking.com.",
      "Είμαι το Velosyntech AI, ο ψηφιακός βοηθός του Comfort Apartment. Απαντώ αμέσως για το διαμέρισμα, τη διαμονή και την Κραϊόβα, με βάση τις δημόσιες πληροφορίες του ιστότοπου. Για κρατήσεις ή ειδικά αιτήματα, ο οικοδεσπότης απαντά στο Booking.com.",
    ),
  },
  {
    id: "private",
    keys: "!wifi !wi-fi !internet !parola !password !retea !network !cod !codul !code !coduri !cheie !chei !cheia !keys !key !lockbox !usa !door !interfon !acces !access !apartamentul_nr !numarul_apartamentului !etaj !floor !парола !интернет !код !ключ !contrasena !clave !llave !senha !chave !sifra !lozinka !kljuc !κωδικο !κλειδι",
    answer: L(
      "Din motive de siguranță nu dau codul de acces, Wi-Fi-ul, adresa exactă sau numărul apartamentului. Le găsești pe pagina Check-in după ce introduci codul personal primit de la gazdă. Nu ai încă un cod? Scrie-i gazdei în conversația rezervării de pe Booking.com.",
      "For safety I don't share the access code, the Wi-Fi, the exact address or the flat number. You'll find them on the Check-in page after entering the personal code the host sent you. No code yet? Write to the host in your Booking.com reservation chat.",
      "От съображения за сигурност не споделям кода за достъп, Wi-Fi, точния адрес или номера на апартамента. Ще ги намерите на страница Check-in, след като въведете личния код от домакина. Още нямате код? Пишете на домакина в чата на резервацията в Booking.com.",
      "Por seguridad no comparto el código de acceso, el Wi-Fi, la dirección exacta ni el número del piso. Los verás en la página de Check-in tras introducir el código personal que te envió el anfitrión. ¿Aún no tienes código? Escribe al anfitrión en el chat de tu reserva de Booking.com.",
      "Por segurança não partilho o código de acesso, o Wi-Fi, a morada exata nem o número do apartamento. Encontra-os na página de Check-in depois de inserir o código pessoal enviado pelo anfitrião. Ainda não tem código? Escreva ao anfitrião no chat da reserva no Booking.com.",
      "Iz bezbednosnih razloga ne delim pristupni kod, Wi-Fi, tačnu adresu ni broj stana. Naći ćete ih na stranici Check-in kada unesete lični kod koji vam je poslao domaćin. Još nemate kod? Pišite domaćinu u četu rezervacije na Booking.com.",
      "Για λόγους ασφαλείας δεν δίνω τον κωδικό πρόσβασης, το Wi-Fi, την ακριβή διεύθυνση ή τον αριθμό διαμερίσματος. Θα τα βρείτε στη σελίδα Check-in αφού βάλετε τον προσωπικό κωδικό που σας έστειλε ο οικοδεσπότης. Δεν έχετε ακόμη κωδικό; Γράψτε στον οικοδεσπότη στη συνομιλία της κράτησης στο Booking.com.",
    ),
    links: ["checkin"],
  },
  {
    id: "checkin",
    keys: "!check-in !checkin !check_in !check-out !checkout !check_out !cazare !sosire !plecare !arrival !departure !early !late ~ora ~ore ~cand ~time ~devreme ~tarziu ~intra ~sosesc ~plec ~self ~настаняване ~напускане ~llegada ~salida ~chegada ~saida ~prijava ~odjava ~αφιξη ~αναχωρηση",
    answer: L(
      "Check-in-ul este de la 15:00, iar check-out-ul până la 11:00. Check-in-ul se face singur: gazda îți trimite un cod personal, iar pe pagina Check-in găsești pașii de acces, parcarea și Wi-Fi-ul. Pentru sosire mai devreme sau plecare mai târziu, întreabă gazda pe Booking.com.",
      "Check-in is from 15:00 and check-out is by 11:00. Check-in is self-service: the host sends you a personal code, and the Check-in page shows the access steps, parking and Wi-Fi. For an early arrival or late departure, ask the host on Booking.com.",
      "Настаняването е от 15:00, а напускането до 11:00. Настаняването е самостоятелно: домакинът ви изпраща личен код, а на страница Check-in са стъпките за достъп, паркирането и Wi-Fi. За по-ранно пристигане или по-късно напускане питайте домакина в Booking.com.",
      "El check-in es a partir de las 15:00 y el check-out hasta las 11:00. El check-in es autónomo: el anfitrión te envía un código personal y en la página de Check-in verás los pasos de acceso, el aparcamiento y el Wi-Fi. Para llegar antes o salir más tarde, pregunta al anfitrión en Booking.com.",
      "O check-in é a partir das 15:00 e o check-out até às 11:00. O check-in é autónomo: o anfitrião envia-lhe um código pessoal e a página de Check-in mostra os passos de acesso, o estacionamento e o Wi-Fi. Para chegar mais cedo ou sair mais tarde, pergunte ao anfitrião no Booking.com.",
      "Prijava je od 15:00, a odjava do 11:00. Prijava je samostalna: domaćin vam šalje lični kod, a na stranici Check-in su koraci za ulazak, parking i Wi-Fi. Za raniji dolazak ili kasniji odlazak pitajte domaćina na Booking.com.",
      "Το check-in είναι από τις 15:00 και το check-out έως τις 11:00. Το check-in γίνεται αυτόνομα: ο οικοδεσπότης σας στέλνει προσωπικό κωδικό και στη σελίδα Check-in θα βρείτε τα βήματα πρόσβασης, το πάρκινγκ και το Wi-Fi. Για νωρίτερη άφιξη ή αργότερη αναχώρηση, ρωτήστε τον οικοδεσπότη στο Booking.com.",
    ),
    links: ["checkin"],
  },
  {
    id: "amenities",
    keys: "!facilitati !facilitatile !dotari !dotat !utilitati !amenities !facilities !offer !offers !include ~ofera ~are ~what_does ~equipment ~удобства ~обзаведен ~servicios ~comodidades ~equipamiento ~comodidades ~sadrzaj ~oprema ~παροχες",
    answer: L(
      "Apartamentul (50 m², întreg doar pentru tine) are:\n- dormitor separat cu pat dublu și living cu canapea extensibilă\n- bucătărie deschisă: frigider, aragaz, cuptor cu microunde, cafetieră, vase și tacâmuri, masă pentru patru\n- baie cu duș walk-in, prosoape, uscător de păr și produse de igienă\n- Wi-Fi gratuit, Smart TV, încălzire în pardoseală, fier și masă de călcat\n- balcon închis și parcare privată gratuită",
      "The apartment (50 m², all yours) has:\n- a separate bedroom with a double bed and a living room with a sofa bed\n- an open kitchen: fridge, gas hob, microwave, coffee machine, dishes and cutlery, a table for four\n- a bathroom with a walk-in shower, towels, hairdryer and toiletries\n- free Wi-Fi, Smart TV, underfloor heating, iron and ironing board\n- an enclosed balcony and free private parking",
      "Апартаментът (50 m², изцяло за вас) има:\n- отделна спалня с двойно легло и хол с разтегателен диван\n- отворена кухня: хладилник, газов котлон, микровълнова, кафемашина, съдове и прибори, маса за четирима\n- баня с душ, кърпи, сешоар и тоалетни принадлежности\n- безплатен Wi-Fi, Smart TV, подово отопление, ютия и дъска\n- затворен балкон и безплатен частен паркинг",
      "El apartamento (50 m², solo para ti) tiene:\n- dormitorio con cama doble y salón con sofá cama\n- cocina abierta: nevera, fogón de gas, microondas, cafetera, vajilla y cubiertos, mesa para cuatro\n- baño con ducha a ras de suelo, toallas, secador y artículos de aseo\n- Wi-Fi gratis, Smart TV, suelo radiante, plancha y tabla\n- balcón cerrado y aparcamiento privado gratuito",
      "O apartamento (50 m², só para si) tem:\n- quarto com cama de casal e sala com sofá-cama\n- cozinha aberta: frigorífico, fogão a gás, micro-ondas, máquina de café, loiça e talheres, mesa para quatro\n- casa de banho com duche, toalhas, secador e produtos de higiene\n- Wi-Fi grátis, Smart TV, piso radiante, ferro e tábua de engomar\n- varanda fechada e estacionamento privado grátis",
      "Apartman (50 m², ceo samo za vas) ima:\n- odvojenu spavaću sobu sa bračnim krevetom i dnevnu sobu sa sofom na razvlačenje\n- otvorenu kuhinju: frižider, šporet na gas, mikrotalasnu, aparat za kafu, posuđe i pribor, sto za četvoro\n- kupatilo sa tušem, peškire, fen i toaletni pribor\n- besplatan Wi-Fi, Smart TV, podno grejanje, peglu i dasku\n- zatvorenu terasu i besplatan privatni parking",
      "Το διαμέρισμα (50 m², ολόκληρο για εσάς) έχει:\n- χωριστό υπνοδωμάτιο με διπλό κρεβάτι και σαλόνι με καναπέ-κρεβάτι\n- ανοιχτή κουζίνα: ψυγείο, εστία γκαζιού, φούρνο μικροκυμάτων, καφετιέρα, σκεύη και μαχαιροπίρουνα, τραπέζι για τέσσερις\n- μπάνιο με ντουζιέρα, πετσέτες, πιστολάκι και είδη υγιεινής\n- δωρεάν Wi-Fi, Smart TV, ενδοδαπέδια θέρμανση, σίδερο και σιδερώστρα\n- κλειστό μπαλκόνι και δωρεάν ιδιωτικό πάρκινγκ",
    ),
    links: ["apartment"],
  },
  {
    id: "beds",
    keys: "!pat !paturi !bed !beds !canapea !sofa ~persoane ~people ~guests ~oaspeti !incap !sleep !dormit !dormitor !bedroom !capacitate !capacity ~cati ~how_many ~legla ~легло ~спалня ~cama ~camas ~huespedes ~hospedes ~krevet ~osobe ~κρεβατι ~ατομα",
    answer: L(
      "Apartamentul are un dormitor separat cu pat dublu și o canapea extensibilă în living, deci două locuri de dormit. Este potrivit pentru un cuplu sau o familie mică; numărul exact de oaspeți permis apare în rezervarea de pe Booking.com.",
      "There's a separate bedroom with a double bed and a sofa bed in the living room, so two sleeping places. It suits a couple or a small family; the exact number of guests allowed is shown in your Booking.com reservation.",
      "Има отделна спалня с двойно легло и разтегателен диван в хола, тоест две места за спане. Подходящ е за двойка или малко семейство; точният брой гости е посочен в резервацията в Booking.com.",
      "Hay un dormitorio con cama doble y un sofá cama en el salón, es decir, dos zonas para dormir. Es ideal para una pareja o una familia pequeña; el número exacto de huéspedes aparece en tu reserva de Booking.com.",
      "Há um quarto com cama de casal e um sofá-cama na sala, ou seja, dois lugares para dormir. É ideal para um casal ou uma família pequena; o número exato de hóspedes aparece na reserva do Booking.com.",
      "Postoji odvojena spavaća soba sa bračnim krevetom i sofa na razvlačenje u dnevnoj sobi, dakle dva mesta za spavanje. Odgovara paru ili maloj porodici; tačan broj gostiju piše u rezervaciji na Booking.com.",
      "Υπάρχει χωριστό υπνοδωμάτιο με διπλό κρεβάτι και καναπές-κρεβάτι στο σαλόνι, δηλαδή δύο θέσεις ύπνου. Ταιριάζει σε ζευγάρι ή μικρή οικογένεια· ο ακριβής αριθμός επισκεπτών φαίνεται στην κράτηση στο Booking.com.",
    ),
  },
  {
    id: "kitchen",
    keys: "!bucatarie !bucataria !kitchen !gatit !gatesc !cook !cooking !cafea !coffee !cafetiera !frigider !fridge !microunde !microwave !aragaz !hob !vase !dishes ~ceai ~tea ~кухня ~кафе ~cocina ~cafe ~cozinha ~kuhinja ~kafa ~κουζινα ~καφε",
    answer: L(
      "Bucătăria e deschisă spre living și are frigider, aragaz, cuptor cu microunde, cafetieră, vase, tacâmuri și masă pentru patru persoane, deci poți găti liniștit.",
      "The kitchen opens onto the living room and has a fridge, gas hob, microwave, coffee machine, dishes, cutlery and a table for four, so you can cook comfortably.",
      "Кухнята е отворена към хола и има хладилник, газов котлон, микровълнова, кафемашина, съдове, прибори и маса за четирима, така че можете спокойно да готвите.",
      "La cocina está abierta al salón y tiene nevera, fogón de gas, microondas, cafetera, vajilla, cubiertos y mesa para cuatro, así que puedes cocinar con comodidad.",
      "A cozinha é aberta para a sala e tem frigorífico, fogão a gás, micro-ondas, máquina de café, loiça, talheres e mesa para quatro, por isso pode cozinhar à vontade.",
      "Kuhinja je otvorena prema dnevnoj sobi i ima frižider, šporet na gas, mikrotalasnu, aparat za kafu, posuđe, pribor i sto za četvoro, pa možete mirno da kuvate.",
      "Η κουζίνα είναι ανοιχτή στο σαλόνι και έχει ψυγείο, εστία γκαζιού, μικροκύματα, καφετιέρα, σκεύη, μαχαιροπίρουνα και τραπέζι για τέσσερις, οπότε μπορείτε να μαγειρέψετε άνετα.",
    ),
  },
  {
    id: "bathroom",
    keys: "!baie !baia !bathroom !dus !shower !prosop !prosoape !towel !towels !uscator !hairdryer !fon !sampon !sapun !toiletries ~баня ~кърпи ~bano ~toallas ~secador ~casa_de_banho ~toalhas ~kupatilo ~peskir ~μπανιο ~πετσετες",
    answer: L(
      "Baia are duș walk-in și oglindă cu lumină. Găsești prosoape, uscător de păr și produse de igienă de bază.",
      "The bathroom has a walk-in shower and a lit mirror. Towels, a hairdryer and basic toiletries are provided.",
      "Банята е с душ и осветено огледало. Осигурени са кърпи, сешоар и основни тоалетни принадлежности.",
      "El baño tiene ducha a ras de suelo y espejo con luz. Hay toallas, secador de pelo y artículos de aseo básicos.",
      "A casa de banho tem duche e espelho com luz. Há toalhas, secador de cabelo e produtos de higiene básicos.",
      "Kupatilo ima tuš i osvetljeno ogledalo. Obezbeđeni su peškiri, fen i osnovni toaletni pribor.",
      "Το μπάνιο έχει ντουζιέρα και φωτιζόμενο καθρέφτη. Υπάρχουν πετσέτες, πιστολάκι μαλλιών και βασικά είδη υγιεινής.",
    ),
  },
  {
    id: "climate",
    keys: "!caldura !incalzire !heating !aer_conditionat !clima !ac !conditioning !frig !cald !temperatura_in ~cold ~hot ~warm ~отопление ~климатик ~calefaccion ~aire ~aquecimento ~ar_condicionado ~grejanje ~klima ~θερμανση ~κλιματισμο",
    answer: L(
      "Apartamentul are încălzire în pardoseală, deci e cald și confortabil iarna. Pentru aer condiționat sau alte detalii despre climatizare, te rog să întrebi gazda pe Booking.com.",
      "The apartment has underfloor heating, so it stays warm and cosy in winter. For air conditioning or other climate details, please ask the host on Booking.com.",
      "Апартаментът е с подово отопление, така че през зимата е топло и уютно. За климатик или други подробности питайте домакина в Booking.com.",
      "El apartamento tiene suelo radiante, así que en invierno es cálido y acogedor. Para el aire acondicionado u otros detalles, pregunta al anfitrión en Booking.com.",
      "O apartamento tem piso radiante, por isso é quente e acolhedor no inverno. Para ar condicionado ou outros detalhes, pergunte ao anfitrião no Booking.com.",
      "Apartman ima podno grejanje, pa je zimi toplo i prijatno. Za klimu ili druge detalje pitajte domaćina na Booking.com.",
      "Το διαμέρισμα έχει ενδοδαπέδια θέρμανση, άρα τον χειμώνα είναι ζεστό και άνετο. Για κλιματισμό ή άλλες λεπτομέρειες, ρωτήστε τον οικοδεσπότη στο Booking.com.",
    ),
  },
  {
    id: "tv",
    keys: "!tv !televizor !televizorul !television !netflix !youtube !smart_tv !телевизор !television !televisao !televizor !τηλεοραση",
    answer: L(
      "Da, în living este un Smart TV cu ecran plat, pe care îl poți folosi cu Wi-Fi-ul apartamentului.",
      "Yes, there's a flat-screen Smart TV in the living room that works with the apartment's Wi-Fi.",
      "Да, в хола има Smart TV с плосък екран, който работи с Wi-Fi на апартамента.",
      "Sí, en el salón hay una Smart TV de pantalla plana que funciona con el Wi-Fi del apartamento.",
      "Sim, na sala há uma Smart TV de ecrã plano que funciona com o Wi-Fi do apartamento.",
      "Da, u dnevnoj sobi je Smart TV ravnog ekrana koji radi preko Wi-Fi mreže apartmana.",
      "Ναι, στο σαλόνι υπάρχει Smart TV επίπεδης οθόνης που λειτουργεί με το Wi-Fi του διαμερίσματος.",
    ),
  },
  {
    id: "balcony",
    keys: "!balcon !balcony !vedere !view !terasa !terrace ~балкон ~гледка ~balcon ~vistas ~varanda ~vista ~terasa ~pogled ~μπαλκονι ~θεα",
    answer: L(
      "Apartamentul are un balcon închis cu vedere. Este și singurul loc unde se poate fuma.",
      "The apartment has an enclosed balcony with a view. It's also the only place where smoking is allowed.",
      "Апартаментът има затворен балкон с гледка. Това е и единственото място, където се пуши.",
      "El apartamento tiene un balcón cerrado con vistas. Es también el único lugar donde se puede fumar.",
      "O apartamento tem uma varanda fechada com vista. É também o único lugar onde se pode fumar.",
      "Apartman ima zatvorenu terasu sa pogledom. To je i jedino mesto gde je dozvoljeno pušenje.",
      "Το διαμέρισμα έχει κλειστό μπαλκόνι με θέα. Είναι και το μόνο σημείο όπου επιτρέπεται το κάπνισμα.",
    ),
  },
  {
    id: "laundry",
    keys: "!fier !calcat !iron !ironing !spalat !masina_de_spalat !washing !laundry !rufe ~ютия ~пералня ~plancha ~lavadora ~ferro ~maquina_de_lavar ~pegla ~ves_masina ~σιδερο ~πλυντηριο",
    answer: L(
      "Ai la dispoziție fier și masă de călcat. Pentru mașină de spălat sau alte nevoi de spălătorie, întreabă gazda pe Booking.com.",
      "An iron and ironing board are available. For a washing machine or other laundry needs, ask the host on Booking.com.",
      "На разположение има ютия и дъска за гладене. За пералня или други нужди питайте домакина в Booking.com.",
      "Tienes plancha y tabla de planchar. Para lavadora u otras necesidades de lavandería, pregunta al anfitrión en Booking.com.",
      "Tem ferro e tábua de engomar. Para máquina de lavar ou outras necessidades, pergunte ao anfitrião no Booking.com.",
      "Na raspolaganju su pegla i daska za peglanje. Za veš mašinu ili druge potrebe pitajte domaćina na Booking.com.",
      "Υπάρχουν σίδερο και σιδερώστρα. Για πλυντήριο ή άλλες ανάγκες, ρωτήστε τον οικοδεσπότη στο Booking.com.",
    ),
  },
  {
    id: "parking",
    keys: "!parcare !parcarea !parking !park_the_car !parchez !parca !garaj !garage ~masina ~car ~паркинг ~паркиране ~aparcamiento ~aparcar ~estacionamento ~estacionar !parkir ~parkiranje ~παρκινγκ ~παρκαρω",
    answer: L(
      "Parcarea este privată și gratuită, în incinta blocului, fără rezervare. Locul exact și cum intri cu mașina apar pe pagina Check-in, după ce introduci codul primit de la gazdă.",
      "Parking is private and free, on site, with no reservation needed. The exact spot and how to drive in are on the Check-in page after you enter the code from the host.",
      "Паркингът е частен и безплатен, на място, без резервация. Точното място и как да влезете с колата са на страница Check-in след въвеждане на кода от домакина.",
      "El aparcamiento es privado y gratuito, en el propio edificio, sin reserva. La plaza exacta y cómo entrar con el coche están en la página de Check-in tras introducir el código del anfitrión.",
      "O estacionamento é privado e grátis, no próprio local, sem reserva. O lugar exato e como entrar de carro estão na página de Check-in depois de inserir o código do anfitrião.",
      "Parking je privatan i besplatan, u okviru zgrade, bez rezervacije. Tačno mesto i kako da uđete kolima su na stranici Check-in kada unesete kod od domaćina.",
      "Το πάρκινγκ είναι ιδιωτικό και δωρεάν, στον χώρο του κτιρίου, χωρίς κράτηση. Η ακριβής θέση και η είσοδος με το αυτοκίνητο είναι στη σελίδα Check-in αφού βάλετε τον κωδικό του οικοδεσπότη.",
    ),
    links: ["checkin"],
  },
  {
    id: "rules",
    keys: "!reguli !regulile !rules !fuma !fumat !fumez !smoke !smoking !animale !animal !pets !pet !caine !pisica !dog !petrecere !party !liniste !quiet !zgomot !noise ~правила ~пушене ~домашни ~reglas ~fumar ~mascotas ~fiesta ~regras ~animais ~festa ~pravila ~pusenje ~ljubimci ~κανονες ~καπνισμα ~κατοικιδια",
    answer: L(
      "Regulile casei sunt simple:\n- fără petreceri\n- fumatul doar pe balcon\n- fără animale de companie\n- liniște între 22:00 și 08:00\nMulțumim că păstrați apartamentul ca acasă!",
      "The house rules are simple:\n- no parties\n- smoking only on the balcony\n- no pets\n- quiet hours from 22:00 to 08:00\nThank you for treating the apartment like home!",
      "Правилата са прости:\n- без партита\n- пушене само на балкона\n- без домашни любимци\n- тишина от 22:00 до 08:00\nБлагодарим, че пазите апартамента като свой дом!",
      "Las normas son sencillas:\n- sin fiestas\n- fumar solo en el balcón\n- sin mascotas\n- silencio de 22:00 a 08:00\n¡Gracias por cuidar el apartamento como tu casa!",
      "As regras são simples:\n- sem festas\n- fumar só na varanda\n- sem animais de estimação\n- silêncio das 22:00 às 08:00\nObrigado por cuidar do apartamento como da sua casa!",
      "Kućna pravila su jednostavna:\n- bez žurki\n- pušenje samo na terasi\n- bez kućnih ljubimaca\n- tišina od 22:00 do 08:00\nHvala što čuvate apartman kao svoj dom!",
      "Οι κανόνες είναι απλοί:\n- όχι πάρτι\n- κάπνισμα μόνο στο μπαλκόνι\n- όχι κατοικίδια\n- ησυχία από 22:00 έως 08:00\nΕυχαριστούμε που προσέχετε το διαμέρισμα σαν το σπίτι σας!",
    ),
  },
  {
    id: "booking",
    keys: "!pret !pretul !preturi !price !prices ~cost ~costa ~costs !tarif !rezervare !rezerv !book !booking !disponibil !disponibilitate !available !availability !plata !platesc !pay !payment !anulare !anulez !cancel !discount !reducere !factura !invoice ~noapte ~night ~цена ~резервация ~precio ~reserva ~disponible ~preco ~reservar ~cena ~rezervacija ~τιμη ~κρατηση",
    answer: L(
      "Prețurile, disponibilitatea, plata și orice modificare a rezervării se gestionează pe Booking.com. Pentru întrebări despre rezervarea ta, scrie-i gazdei în conversația rezervării de acolo; nu vreau să-ți dau un preț greșit.",
      "Prices, availability, payment and any change to a booking are handled on Booking.com. For questions about your reservation, write to the host in the reservation chat there; I don't want to give you a wrong price.",
      "Цените, наличността, плащането и промените по резервацията се управляват в Booking.com. За въпроси относно резервацията пишете на домакина в чата там; не искам да ви дам грешна цена.",
      "Los precios, la disponibilidad, el pago y cualquier cambio de la reserva se gestionan en Booking.com. Para dudas sobre tu reserva, escribe al anfitrión en el chat de la reserva; no quiero darte un precio equivocado.",
      "Os preços, a disponibilidade, o pagamento e qualquer alteração da reserva são tratados no Booking.com. Para dúvidas sobre a reserva, escreva ao anfitrião no chat da reserva; não quero dar-lhe um preço errado.",
      "Cene, dostupnost, plaćanje i izmene rezervacije vode se na Booking.com. Za pitanja o rezervaciji pišite domaćinu u četu rezervacije; ne želim da vam dam pogrešnu cenu.",
      "Οι τιμές, η διαθεσιμότητα, η πληρωμή και κάθε αλλαγή κράτησης γίνονται στο Booking.com. Για ερωτήσεις σχετικά με την κράτησή σας, γράψτε στον οικοδεσπότη στη συνομιλία της κράτησης· δεν θέλω να σας δώσω λάθος τιμή.",
    ),
  },
  {
    id: "host",
    keys: "!gazda !gazdei !gazdele !host !proprietar !owner !contact !contactez !telefon !telefonul !phone !whatsapp !email !mail ~suna ~call ~vorbesc ~домакин ~телефон ~anfitrion ~telefono ~anfitriao ~domacin ~telefon ~οικοδεσποτη ~τηλεφωνο",
    answer: L(
      "Gazda vorbește română și engleză. Înainte de sosire îi poți scrie în conversația rezervării de pe Booking.com. După ce primești codul de check-in, butoanele de apel și WhatsApp către gazdă apar pe pagina Check-in.",
      "The host speaks Romanian and English. Before arrival you can write to them in the Booking.com reservation chat. Once you have your check-in code, call and WhatsApp buttons for the host appear on the Check-in page.",
      "Домакинът говори румънски и английски. Преди пристигане можете да пишете в чата на резервацията в Booking.com. След като получите кода, бутоните за обаждане и WhatsApp се появяват на страница Check-in.",
      "El anfitrión habla rumano e inglés. Antes de llegar puedes escribirle en el chat de la reserva de Booking.com. Cuando tengas tu código, los botones de llamada y WhatsApp aparecen en la página de Check-in.",
      "O anfitrião fala romeno e inglês. Antes da chegada pode escrever-lhe no chat da reserva do Booking.com. Quando tiver o código, os botões de chamada e WhatsApp aparecem na página de Check-in.",
      "Domaćin govori rumunski i engleski. Pre dolaska mu možete pisati u četu rezervacije na Booking.com. Kada dobijete kod, dugmad za poziv i WhatsApp pojavljuju se na stranici Check-in.",
      "Ο οικοδεσπότης μιλά ρουμανικά και αγγλικά. Πριν την άφιξη μπορείτε να του γράψετε στη συνομιλία της κράτησης στο Booking.com. Μόλις λάβετε τον κωδικό, τα κουμπιά κλήσης και WhatsApp εμφανίζονται στη σελίδα Check-in.",
    ),
    links: ["checkin"],
  },
  {
    id: "location",
    keys: "!adresa !adresa_exacta !address ~unde_e ~unde_este ~unde_se_afla ~where_is ~near ~nearby ~aproape ~apropiere !locatie !locatia !location !zona !cartier !district !neighbourhood !neighborhood !situat ~maps ~waze ~gps ~departe ~far ~адрес ?къде ~direccion ?donde ~endereco ?onde ~adresa ?gde ~διευθυνση ?που",
    answer: L(
      "Apartamentul este în cartierul 1 Mai din Craiova, la aproximativ 2 km de centru și 3 km de Centrul Vechi. Adresa exactă, cu linkuri pentru Google Maps și Waze, apare pe pagina Check-in după ce introduci codul primit de la gazdă.",
      "The apartment is in Craiova's 1 Mai district, about 2 km from the centre and 3 km from the Old Town. The exact address, with Google Maps and Waze links, is on the Check-in page after you enter the code from the host.",
      "Апартаментът е в квартал 1 Mai в Крайова, на около 2 km от центъра и 3 km от Стария град. Точният адрес с връзки за Google Maps и Waze е на страница Check-in след въвеждане на кода от домакина.",
      "El apartamento está en el barrio 1 Mai de Craiova, a unos 2 km del centro y 3 km del casco antiguo. La dirección exacta, con enlaces a Google Maps y Waze, está en la página de Check-in tras introducir el código del anfitrión.",
      "O apartamento fica no bairro 1 Mai, em Craiova, a cerca de 2 km do centro e 3 km da zona antiga. A morada exata, com links para Google Maps e Waze, está na página de Check-in depois de inserir o código do anfitrião.",
      "Apartman je u naselju 1 Mai u Krajovi, oko 2 km od centra i 3 km od Starog grada. Tačna adresa, sa linkovima za Google Maps i Waze, nalazi se na stranici Check-in kada unesete kod od domaćina.",
      "Το διαμέρισμα βρίσκεται στη συνοικία 1 Mai της Κραϊόβας, περίπου 2 km από το κέντρο και 3 km από την Παλιά Πόλη. Η ακριβής διεύθυνση, με συνδέσμους Google Maps και Waze, είναι στη σελίδα Check-in αφού βάλετε τον κωδικό του οικοδεσπότη.",
    ),
    links: ["checkin", "places"],
  },
  {
    id: "airport",
    keys: "!aeroport !aeroportul !airport !zbor !flight !avion !plane !cra ~летище ~aeropuerto ~aeroporto ~aerodrom ~αεροδρομιο",
    answer: L(
      `Aeroportul Internațional Craiova (CRA) este la circa 11 km. Cel mai simplu e cu Bolt sau Uber: aproximativ ${fare(11)} lei pe mașină, în funcție de trafic. Bolt standard ia maximum 3 pasageri, Uber 4, iar Bolt XL până la 6.`,
      `Craiova International Airport (CRA) is about 11 km away. The easiest option is Bolt or Uber: roughly ${fare(11)} lei per car, depending on traffic. Standard Bolt takes up to 3 passengers, Uber 4 and Bolt XL up to 6.`,
      `Международното летище Крайова (CRA) е на около 11 km. Най-лесно е с Bolt или Uber: около ${fare(11)} леи на кола според трафика. Bolt взима до 3 пътници, Uber 4, а Bolt XL до 6.`,
      `El Aeropuerto Internacional de Craiova (CRA) está a unos 11 km. Lo más fácil es Bolt o Uber: unos ${fare(11)} lei por coche, según el tráfico. Bolt estándar lleva hasta 3 pasajeros, Uber 4 y Bolt XL hasta 6.`,
      `O Aeroporto Internacional de Craiova (CRA) fica a cerca de 11 km. O mais fácil é Bolt ou Uber: cerca de ${fare(11)} lei por carro, conforme o trânsito. O Bolt normal leva até 3 passageiros, a Uber 4 e o Bolt XL até 6.`,
      `Međunarodni aerodrom Krajova (CRA) je udaljen oko 11 km. Najlakše je Boltom ili Uberom: oko ${fare(11)} leja po kolima, zavisno od saobraćaja. Standardni Bolt vozi do 3 putnika, Uber 4, a Bolt XL do 6.`,
      `Το Διεθνές Αεροδρόμιο Κραϊόβας (CRA) απέχει περίπου 11 km. Το πιο εύκολο είναι Bolt ή Uber: περίπου ${fare(11)} λέι ανά αυτοκίνητο, ανάλογα με την κίνηση. Το απλό Bolt παίρνει έως 3 επιβάτες, το Uber 4 και το Bolt XL έως 6.`,
    ),
    links: ["places"],
  },
  {
    id: "station",
    keys: "!gara !garii !station !tren !train !cfr !railway ~гара ~влак ~estacion ~tren ~estacao ~comboio ~stanica ~voz ~σταθμο ~τρενο",
    answer: L(
      `Gara Craiova este la aproximativ 5 km. Cu Bolt sau Uber costă în jur de ${fare(5)} lei pe mașină; poți merge și cu autobuzele RAT (bilet de circa 4 lei).`,
      `Craiova railway station is about 5 km away. Bolt or Uber costs around ${fare(5)} lei per car; RAT city buses also go there (a ticket is about 4 lei).`,
      `Гарата на Крайова е на около 5 km. С Bolt или Uber струва около ${fare(5)} леи на кола; има и градски автобуси RAT (билет около 4 леи).`,
      `La estación de tren de Craiova está a unos 5 km. Con Bolt o Uber cuesta unos ${fare(5)} lei por coche; también llegan los autobuses RAT (billete de unos 4 lei).`,
      `A estação ferroviária de Craiova fica a cerca de 5 km. De Bolt ou Uber custa cerca de ${fare(5)} lei por carro; os autocarros RAT também lá chegam (bilhete de cerca de 4 lei).`,
      `Železnička stanica Krajova je oko 5 km daleko. Boltom ili Uberom košta oko ${fare(5)} leja po kolima; idu i gradski autobusi RAT (karta oko 4 leja).`,
      `Ο σιδηροδρομικός σταθμός της Κραϊόβας απέχει περίπου 5 km. Με Bolt ή Uber κοστίζει περίπου ${fare(5)} λέι ανά αυτοκίνητο· πηγαίνουν και τα αστικά λεωφορεία RAT (εισιτήριο περίπου 4 λέι).`,
    ),
    links: ["places"],
  },
  {
    id: "rides",
    keys: "!bolt !uber !taxi !ride !rideshare ~xl ~cursa ~masini ~cars ~такси ~кола ~coche ~carro ~taksi ~ταξι",
    answer: L(
      `Bolt și Uber funcționează bine în Craiova. Atenție la capacitate: Bolt standard ia maximum 3 pasageri, Bolt XL până la 6, iar Uber până la 4. O cursă costă orientativ 6 lei pornire + 2,7 lei/km (minimum ~12 lei); spre centru ies circa ${fare(3)} lei. Verifică mereu prețul în aplicație.`,
      `Bolt and Uber work well in Craiova. Mind the capacity: standard Bolt takes up to 3 passengers, Bolt XL up to 6 and Uber up to 4. A ride costs roughly 6 lei base + 2.7 lei/km (minimum ~12 lei); to the centre it's about ${fare(3)} lei. Always check the price in the app.`,
      `Bolt и Uber работят добре в Крайова. Внимавайте с капацитета: Bolt до 3 пътници, Bolt XL до 6, Uber до 4. Курсът е около 6 леи начална такса + 2,7 леи/km (минимум ~12 леи); до центъра е около ${fare(3)} леи. Винаги проверявайте цената в приложението.`,
      `Bolt y Uber funcionan bien en Craiova. Ojo con la capacidad: Bolt estándar lleva hasta 3 pasajeros, Bolt XL hasta 6 y Uber hasta 4. Un trayecto cuesta aprox. 6 lei de bajada + 2,7 lei/km (mínimo ~12 lei); al centro son unos ${fare(3)} lei. Comprueba siempre el precio en la app.`,
      `O Bolt e a Uber funcionam bem em Craiova. Atenção à capacidade: o Bolt normal leva até 3 passageiros, o Bolt XL até 6 e a Uber até 4. Uma viagem custa cerca de 6 lei de base + 2,7 lei/km (mínimo ~12 lei); até ao centro são cerca de ${fare(3)} lei. Confirme sempre o preço na app.`,
      `Bolt i Uber dobro rade u Krajovi. Pazite na kapacitet: standardni Bolt do 3 putnika, Bolt XL do 6, a Uber do 4. Vožnja košta okvirno 6 leja start + 2,7 leja/km (minimum ~12 leja); do centra oko ${fare(3)} leja. Uvek proverite cenu u aplikaciji.`,
      `Το Bolt και το Uber λειτουργούν καλά στην Κραϊόβα. Προσοχή στη χωρητικότητα: το απλό Bolt έως 3 επιβάτες, το Bolt XL έως 6 και το Uber έως 4. Μια διαδρομή κοστίζει περίπου 6 λέι εκκίνηση + 2,7 λέι/km (ελάχιστο ~12 λέι)· ως το κέντρο περίπου ${fare(3)} λέι. Ελέγχετε πάντα την τιμή στην εφαρμογή.`,
    ),
    links: ["places"],
  },
  {
    id: "transport",
    keys: "!centru !centrul !center !centre !downtown !autobuz !autobuzul !bus !tramvai !tram !transport !bilet !ticket !rat ~ajung ~get_to ~merg ~go_to ~how_do_i_get ~център ~автобус ~centro ~autobus ~autocarro ~centar ~autobus ~κεντρο ~λεωφορειο",
    answer: L(
      `Centrul Craiovei (Piața Mihai Viteazul, Centrul Vechi) este la circa 3 km. Variante:\n- autobuz sau tramvai RAT: bilet de aproximativ 4 lei de persoană\n- Bolt sau Uber: în jur de ${fare(3)} lei pe mașină, cam 10 minute\n- pe jos: 35–40 de minute\nPe pagina Locuri utile vezi pe hartă ce variantă iese mai ieftin.`,
      `Craiova's centre (Mihai Viteazul Square, Old Town) is about 3 km away. Options:\n- RAT bus or tram: about 4 lei per person\n- Bolt or Uber: around ${fare(3)} lei per car, about 10 minutes\n- on foot: 35–40 minutes\nThe Places page shows on a map which option is cheaper.`,
      `Центърът на Крайова (площад Михай Витязу, Старият град) е на около 3 km. Варианти:\n- автобус или трамвай RAT: около 4 леи на човек\n- Bolt или Uber: около ${fare(3)} леи на кола, около 10 минути\n- пеша: 35–40 минути\nНа страница Места виждате на картата кое е по-евтино.`,
      `El centro de Craiova (plaza Mihai Viteazul, casco antiguo) está a unos 3 km. Opciones:\n- autobús o tranvía RAT: unos 4 lei por persona\n- Bolt o Uber: unos ${fare(3)} lei por coche, unos 10 minutos\n- a pie: 35–40 minutos\nEn la página Lugares ves en el mapa qué opción sale más barata.`,
      `O centro de Craiova (praça Mihai Viteazul, zona antiga) fica a cerca de 3 km. Opções:\n- autocarro ou elétrico RAT: cerca de 4 lei por pessoa\n- Bolt ou Uber: cerca de ${fare(3)} lei por carro, uns 10 minutos\n- a pé: 35–40 minutos\nNa página Locais vê no mapa qual a opção mais barata.`,
      `Centar Krajove (trg Mihai Viteazul, Stari grad) je oko 3 km daleko. Opcije:\n- autobus ili tramvaj RAT: oko 4 leja po osobi\n- Bolt ili Uber: oko ${fare(3)} leja po kolima, oko 10 minuta\n- peške: 35–40 minuta\nNa stranici Mesta na mapi vidite šta je jeftinije.`,
      `Το κέντρο της Κραϊόβας (πλατεία Mihai Viteazul, Παλιά Πόλη) απέχει περίπου 3 km. Επιλογές:\n- λεωφορείο ή τραμ RAT: περίπου 4 λέι το άτομο\n- Bolt ή Uber: περίπου ${fare(3)} λέι ανά αυτοκίνητο, περίπου 10 λεπτά\n- με τα πόδια: 35–40 λεπτά\nΣτη σελίδα Τοποθεσίες βλέπετε στον χάρτη ποια επιλογή είναι φθηνότερη.`,
    ),
    links: ["places"],
  },
  {
    id: "food",
    keys: "!manca !mananc !mancare !restaurant !restaurante !restaurants !food !eat !dinner !cina !pranz !lunch !mic_dejun !breakfast !cafenea !cafe$ !cafes !bar !pub !pizza !terasa !seara !nightlife !club !bere !beer !bautura !drinks !vin !wine !livrare !delivery ~foame ~hungry ~ресторант ~храна ~comer ~comida ~restaurante ~jantar ~hrana ~restoran !φαω !φαγητ ~εστιατοριο",
    answer: L(
      "Câteva recomandări în centrul Craiovei (circa 3 km):\n- Craft: pub și restaurant\n- Restaurant Epoca: steakhouse și vinuri\n- Casa Ghincea: preparate românești\nÎn Centrul Vechi și pe strada Lipscani găsești multe cafenele și terase. Pentru livrare la apartament merg Glovo, Tazz sau Bolt Food.",
      "A few suggestions in central Craiova (about 3 km):\n- Craft: pub and restaurant\n- Restaurant Epoca: steakhouse and wines\n- Casa Ghincea: Romanian dishes\nThe Old Town and Lipscani Street are full of cafés and terraces. For delivery to the apartment, Glovo, Tazz or Bolt Food work well.",
      "Няколко предложения в центъра на Крайова (около 3 km):\n- Craft: пъб и ресторант\n- Restaurant Epoca: стекхаус и вина\n- Casa Ghincea: румънска кухня\nСтарият град и улица Lipscani са пълни с кафенета и тераси. За доставка до апартамента работят Glovo, Tazz и Bolt Food.",
      "Algunas sugerencias en el centro de Craiova (unos 3 km):\n- Craft: pub y restaurante\n- Restaurant Epoca: asador y vinos\n- Casa Ghincea: cocina rumana\nEl casco antiguo y la calle Lipscani están llenos de cafés y terrazas. Para pedir a domicilio funcionan Glovo, Tazz o Bolt Food.",
      "Algumas sugestões no centro de Craiova (cerca de 3 km):\n- Craft: pub e restaurante\n- Restaurant Epoca: steakhouse e vinhos\n- Casa Ghincea: cozinha romena\nA zona antiga e a rua Lipscani têm muitos cafés e esplanadas. Para entregas no apartamento funcionam Glovo, Tazz ou Bolt Food.",
      "Nekoliko preporuka u centru Krajove (oko 3 km):\n- Craft: pab i restoran\n- Restaurant Epoca: stekhaus i vina\n- Casa Ghincea: rumunska jela\nStari grad i ulica Lipscani puni su kafića i bašta. Za dostavu do apartmana rade Glovo, Tazz i Bolt Food.",
      "Μερικές προτάσεις στο κέντρο της Κραϊόβας (περίπου 3 km):\n- Craft: παμπ και εστιατόριο\n- Restaurant Epoca: ψητοπωλείο και κρασιά\n- Casa Ghincea: ρουμανική κουζίνα\nΗ Παλιά Πόλη και η οδός Lipscani έχουν πολλά καφέ και βεράντες. Για παράδοση στο διαμέρισμα λειτουργούν Glovo, Tazz και Bolt Food.",
    ),
    links: ["places"],
  },
  {
    id: "shopping",
    keys: "!mall !magazin !magazine !shop !shopping !cumparaturi !supermarket !market !lidl !kaufland !carrefour !mega !profi ~cumpar ~buy ~магазин ~тиенда ~compras ~supermercado ~loja ~prodavnica ~kupovina ~καταστημα ~ψωνια",
    answer: L(
      "Pentru cumpărături mari ai Electroputere Mall (Calea București) și Promenada Mall (Calea Severinului), ambele la circa 6 km. Supermarketuri și magazine de cartier găsești și mai aproape; caută „supermarket” pe hartă ca să vezi programul.",
      "For a big shop there's Electroputere Mall (Calea București) and Promenada Mall (Calea Severinului), both about 6 km away. Supermarkets and corner shops are closer; search “supermarket” on the map to check opening hours.",
      "За по-големи покупки има Electroputere Mall (Calea București) и Promenada Mall (Calea Severinului), и двата на около 6 km. Супермаркети и квартални магазини има и по-близо; потърсете „supermarket“ на картата.",
      "Para compras grandes están Electroputere Mall (Calea București) y Promenada Mall (Calea Severinului), ambos a unos 6 km. Hay supermercados y tiendas de barrio más cerca; busca «supermarket» en el mapa para ver horarios.",
      "Para compras maiores há o Electroputere Mall (Calea București) e o Promenada Mall (Calea Severinului), ambos a cerca de 6 km. Há supermercados e lojas de bairro mais perto; pesquise «supermarket» no mapa para ver horários.",
      "Za veću kupovinu tu su Electroputere Mall (Calea București) i Promenada Mall (Calea Severinului), oba oko 6 km daleko. Supermarketi i prodavnice su i bliže; potražite „supermarket“ na mapi.",
      "Για μεγάλα ψώνια υπάρχουν το Electroputere Mall (Calea București) και το Promenada Mall (Calea Severinului), και τα δύο περίπου 6 km. Σούπερ μάρκετ και μαγαζιά της γειτονιάς υπάρχουν πιο κοντά· αναζητήστε «supermarket» στον χάρτη.",
    ),
    links: ["places"],
  },
  {
    id: "health",
    keys: "!farmacie !farmacia !farmacii !pharmacy !spital !spitalul !hospital !doctor !medic !urgenta !urgente !emergency !ambulanta !ambulance !politie !police !pompieri !112 !bolnav !sick !durere !doare !pain !accident ~аптека ~болница ~спешно ~farmacia ~hospital ~urgencia ~apoteka ~bolnica ~hitno ~φαρμακειο ~νοσοκομειο ~εκτακτη",
    answer: L(
      "În caz de urgență sună imediat la 112 (ambulanță, poliție, pompieri).\n- Spitalul Clinic Județean de Urgență, UPU pe Strada Tabaci 1, la circa 2 km\n- Spitalul Filantropia, la circa 4 km\n- farmacii sunt mai multe în apropiere, plus Dr. Max în Electroputere Mall\nPe pagina Informații găsești și numerele utile.",
      "In an emergency call 112 right away (ambulance, police, fire).\n- County Emergency Hospital, emergency unit at Strada Tabaci 1, about 2 km\n- Filantropia Hospital, about 4 km\n- several pharmacies nearby, plus Dr. Max in Electroputere Mall\nThe Information page lists useful numbers too.",
      "При спешен случай звънете веднага на 112 (линейка, полиция, пожарна).\n- Окръжна спешна болница, спешно отделение на Strada Tabaci 1, около 2 km\n- Болница Filantropia, около 4 km\n- няколко аптеки наблизо и Dr. Max в Electroputere Mall\nНа страница Информация има и полезни номера.",
      "En caso de urgencia llama de inmediato al 112 (ambulancia, policía, bomberos).\n- Hospital de Urgencias del Condado, urgencias en Strada Tabaci 1, a unos 2 km\n- Hospital Filantropia, a unos 4 km\n- varias farmacias cerca, además de Dr. Max en Electroputere Mall\nEn la página de información hay más números útiles.",
      "Em caso de emergência ligue de imediato para o 112 (ambulância, polícia, bombeiros).\n- Hospital Distrital de Urgência, urgências na Strada Tabaci 1, a cerca de 2 km\n- Hospital Filantropia, a cerca de 4 km\n- várias farmácias perto, e a Dr. Max no Electroputere Mall\nNa página de informações há mais números úteis.",
      "U hitnom slučaju odmah pozovite 112 (hitna pomoć, policija, vatrogasci).\n- Okružna urgentna bolnica, prijem na Strada Tabaci 1, oko 2 km\n- Bolnica Filantropia, oko 4 km\n- više apoteka u blizini, plus Dr. Max u Electroputere Mall-u\nNa stranici Informacije su i korisni brojevi.",
      "Σε έκτακτη ανάγκη καλέστε αμέσως το 112 (ασθενοφόρο, αστυνομία, πυροσβεστική).\n- Νομαρχιακό Νοσοκομείο Επειγόντων, τμήμα επειγόντων στην Strada Tabaci 1, περίπου 2 km\n- Νοσοκομείο Filantropia, περίπου 4 km\n- αρκετά φαρμακεία κοντά, καθώς και Dr. Max στο Electroputere Mall\nΣτη σελίδα πληροφοριών θα βρείτε κι άλλους χρήσιμους αριθμούς.",
    ),
    links: ["info", "places"],
  },
  {
    id: "sights",
    keys: "!vizitez !vizita !vizitat !obiective !obiectiv !atractii !turistic !sights !sightseeing !visit !attractions !muzeu !museum !parc$ !parcul !park$ !parks !romanescu !gradina !garden !botanic !plimbare !walk !brancusi !centrul_vechi !old_town !lipscani !things_to_do !de_facut !de_vazut ~ce_fac ~ce_sa_fac ~what_to_do ~see ~забележителности ~музей ~парк ~visitar ~museo ~parque ~visitar ~museu ~znamenitosti ~muzej ~αξιοθεατα ~μουσειο ~παρκο",
    answer: L(
      "Ce merită văzut în Craiova:\n- Parcul Nicolae Romanescu (2 km): unul dintre cele mai mari parcuri din România, cu lac și pod suspendat\n- Centrul Vechi și strada Lipscani (3 km): străzi pietonale, cafenele, terase\n- Muzeul de Artă din Palatul Jean Mihail (3 km), cu lucrări de Brâncuși\n- Piața Mihai Viteazul, inima orașului\n- Grădina Botanică „Alexandru Buia” (4 km)\nPe pagina Informații ai și un plan pentru o zi în Craiova.",
      "Worth seeing in Craiova:\n- Nicolae Romanescu Park (2 km): one of Romania's largest parks, with a lake and a suspension bridge\n- the Old Town and Lipscani Street (3 km): pedestrian streets, cafés, terraces\n- the Art Museum in the Jean Mihail Palace (3 km), with works by Brâncuși\n- Mihai Viteazul Square, the heart of the city\n- the “Alexandru Buia” Botanical Garden (4 km)\nThe Information page also has a one-day plan for Craiova.",
      "Какво да видите в Крайова:\n- парк Николае Романеску (2 km): един от най-големите паркове в Румъния, с езеро и висящ мост\n- Старият град и улица Lipscani (3 km): пешеходни улици, кафенета, тераси\n- Художественият музей в двореца Жан Михаил (3 km), с творби на Бранкузи\n- площад Михай Витязу, сърцето на града\n- Ботаническата градина „Александру Буя“ (4 km)\nНа страница Информация има и план за един ден.",
      "Qué ver en Craiova:\n- Parque Nicolae Romanescu (2 km): uno de los parques más grandes de Rumanía, con lago y puente colgante\n- el casco antiguo y la calle Lipscani (3 km): calles peatonales, cafés, terrazas\n- el Museo de Arte en el Palacio Jean Mihail (3 km), con obras de Brâncuși\n- la plaza Mihai Viteazul, el corazón de la ciudad\n- el Jardín Botánico «Alexandru Buia» (4 km)\nEn la página de información tienes un plan para un día.",
      "O que ver em Craiova:\n- Parque Nicolae Romanescu (2 km): um dos maiores parques da Roménia, com lago e ponte suspensa\n- a zona antiga e a rua Lipscani (3 km): ruas pedonais, cafés, esplanadas\n- o Museu de Arte no Palácio Jean Mihail (3 km), com obras de Brâncuși\n- a praça Mihai Viteazul, o coração da cidade\n- o Jardim Botânico «Alexandru Buia» (4 km)\nNa página de informações há um plano para um dia.",
      "Šta vredi videti u Krajovi:\n- park Nikolae Romanesku (2 km): jedan od najvećih parkova u Rumuniji, sa jezerom i visećim mostom\n- Stari grad i ulica Lipscani (3 km): pešačke ulice, kafići, bašte\n- Muzej umetnosti u palati Žan Mihail (3 km), sa delima Brankušija\n- trg Mihai Viteazul, srce grada\n- Botanička bašta „Aleksandru Buja“ (4 km)\nNa stranici Informacije je i plan za jedan dan.",
      "Τι αξίζει να δείτε στην Κραϊόβα:\n- Πάρκο Nicolae Romanescu (2 km): από τα μεγαλύτερα πάρκα της Ρουμανίας, με λίμνη και κρεμαστή γέφυρα\n- η Παλιά Πόλη και η οδός Lipscani (3 km): πεζόδρομοι, καφέ, βεράντες\n- το Μουσείο Τέχνης στο Παλάτι Jean Mihail (3 km), με έργα του Μπρανκούζι\n- η πλατεία Mihai Viteazul, η καρδιά της πόλης\n- ο Βοτανικός Κήπος «Alexandru Buia» (4 km)\nΣτη σελίδα πληροφοριών υπάρχει και πρόγραμμα για μία μέρα.",
    ),
    links: ["info", "places"],
  },
  {
    id: "events",
    keys: "!craciun !christmas !targ !targul !eveniment !evenimente !event !events !christmas_market !targul_de_craciun !concert !festival !sarbatori !revelion !new_year ~iarna ~winter ~коледа ~navidad ~natal ~bozic ~χριστουγεννα",
    answer: L(
      "Craiova e cunoscută pentru Târgul de Crăciun din Piața Mihai Viteazul, unul dintre cele mai frumoase din țară, cu lumini, căsuțe și patinoar. Pe pagina Informații găsești evenimentele actuale și programul lor.",
      "Craiova is known for its Christmas Market in Mihai Viteazul Square, one of the most beautiful in Romania, with lights, stalls and an ice rink. The Information page lists current events and their schedule.",
      "Крайова е известна с Коледния базар на площад Михай Витязу, един от най-красивите в Румъния, със светлини, къщички и пързалка. На страница Информация ще намерите актуалните събития.",
      "Craiova es famosa por su Mercado de Navidad en la plaza Mihai Viteazul, uno de los más bonitos de Rumanía, con luces, casetas y pista de hielo. En la página de información verás los eventos actuales.",
      "Craiova é conhecida pelo Mercado de Natal na praça Mihai Viteazul, um dos mais bonitos da Roménia, com luzes, barracas e pista de gelo. Na página de informações encontra os eventos atuais.",
      "Krajova je poznata po Božićnom sajmu na trgu Mihai Viteazul, jednom od najlepših u Rumuniji, sa svetlima, kućicama i klizalištem. Na stranici Informacije su aktuelni događaji.",
      "Η Κραϊόβα είναι γνωστή για τη Χριστουγεννιάτικη Αγορά στην πλατεία Mihai Viteazul, μία από τις ωραιότερες της Ρουμανίας, με φώτα, ξύλινα σπιτάκια και παγοδρόμιο. Στη σελίδα πληροφοριών θα βρείτε τις τρέχουσες εκδηλώσεις.",
    ),
    links: ["info"],
  },
  {
    id: "weather",
    keys: "!vremea !vreme !weather !ploua !rain !ninge !snow !prognoza !forecast ~temperatura ~grade ~времето ~tiempo ~clima ~tempo ~vreme ~καιρος",
    answer: L(
      "Nu am acces la prognoza în timp real, așa că îți recomand aplicația de vreme a telefonului sau meteoromania.ro pentru Craiova. Vara e de obicei cald (peste 30 °C), iar iarna poate fi ger și zăpadă; apartamentul are încălzire în pardoseală.",
      "I don't have live forecasts, so please check your phone's weather app or meteoromania.ro for Craiova. Summers are usually hot (over 30 °C) and winters can bring frost and snow; the apartment has underfloor heating.",
      "Нямам достъп до прогноза в реално време; проверете приложението за времето или meteoromania.ro за Крайова. Летата обикновено са горещи (над 30 °C), а зимите може да са със студ и сняг; апартаментът е с подово отопление.",
      "No tengo previsiones en tiempo real; consulta la app del tiempo o meteoromania.ro para Craiova. Los veranos suelen ser calurosos (más de 30 °C) y los inviernos pueden traer heladas y nieve; el apartamento tiene suelo radiante.",
      "Não tenho previsões em tempo real; consulte a app de meteorologia ou meteoromania.ro para Craiova. Os verões costumam ser quentes (mais de 30 °C) e os invernos podem trazer geada e neve; o apartamento tem piso radiante.",
      "Nemam prognozu u realnom vremenu; proverite aplikaciju za vreme ili meteoromania.ro za Krajovu. Leta su obično vruća (preko 30 °C), a zime mogu doneti mraz i sneg; apartman ima podno grejanje.",
      "Δεν έχω πρόγνωση σε πραγματικό χρόνο· δείτε την εφαρμογή καιρού ή το meteoromania.ro για την Κραϊόβα. Τα καλοκαίρια είναι συνήθως ζεστά (πάνω από 30 °C) και οι χειμώνες μπορεί να φέρουν παγωνιά και χιόνι· το διαμέρισμα έχει ενδοδαπέδια θέρμανση.",
    ),
  },
  {
    id: "luggage",
    keys: "!bagaj !bagaje !luggage !baggage !valiza !valize !suitcase ~багаж ~equipaje ~bagagem ~prtljag ~αποσκευες",
    answer: L(
      "Pentru lăsarea bagajelor înainte de check-in (15:00) sau după check-out (11:00), te rog să întrebi gazda pe Booking.com; depinde de rezervările din ziua respectivă.",
      "To leave luggage before check-in (15:00) or after check-out (11:00), please ask the host on Booking.com; it depends on that day's bookings.",
      "За оставяне на багаж преди настаняване (15:00) или след напускане (11:00) питайте домакина в Booking.com; зависи от резервациите за деня.",
      "Para dejar el equipaje antes del check-in (15:00) o después del check-out (11:00), pregunta al anfitrión en Booking.com; depende de las reservas de ese día.",
      "Para deixar bagagem antes do check-in (15:00) ou depois do check-out (11:00), pergunte ao anfitrião no Booking.com; depende das reservas desse dia.",
      "Za ostavljanje prtljaga pre prijave (15:00) ili posle odjave (11:00) pitajte domaćina na Booking.com; zavisi od rezervacija tog dana.",
      "Για να αφήσετε αποσκευές πριν το check-in (15:00) ή μετά το check-out (11:00), ρωτήστε τον οικοδεσπότη στο Booking.com· εξαρτάται από τις κρατήσεις της ημέρας.",
    ),
  },
];

const fallback = L(
  "Nu am un răspuns sigur la asta și nu vreau să-ți spun ceva greșit. Te pot ajuta cu facilitățile apartamentului, check-in, parcare, reguli, transport, restaurante, ce să vizitezi, farmacii și urgențe. Pentru altceva, gazda îți răspunde pe Booking.com.",
  "I don't have a reliable answer to that and I don't want to tell you something wrong. I can help with the apartment's amenities, check-in, parking, rules, transport, restaurants, sights, pharmacies and emergencies. For anything else, the host replies on Booking.com.",
  "Нямам сигурен отговор на това и не искам да ви кажа нещо грешно. Мога да помогна с удобствата, настаняването, паркирането, правилата, транспорта, ресторантите, забележителностите, аптеките и спешните случаи. За друго домакинът отговаря в Booking.com.",
  "No tengo una respuesta fiable a eso y no quiero decirte algo incorrecto. Puedo ayudarte con las comodidades, el check-in, el aparcamiento, las normas, el transporte, restaurantes, qué ver, farmacias y urgencias. Para otras cosas, el anfitrión responde en Booking.com.",
  "Não tenho uma resposta fiável para isso e não quero dizer-lhe algo errado. Posso ajudar com as comodidades, o check-in, o estacionamento, as regras, os transportes, restaurantes, o que ver, farmácias e emergências. Para outras questões, o anfitrião responde no Booking.com.",
  "Nemam pouzdan odgovor na to i ne želim da vam kažem nešto pogrešno. Mogu da pomognem oko sadržaja apartmana, prijave, parkinga, pravila, prevoza, restorana, znamenitosti, apoteka i hitnih slučajeva. Za ostalo domaćin odgovara na Booking.com.",
  "Δεν έχω σίγουρη απάντηση σε αυτό και δεν θέλω να σας πω κάτι λάθος. Μπορώ να βοηθήσω με τις παροχές, το check-in, το πάρκινγκ, τους κανόνες, τις μετακινήσεις, τα εστιατόρια, τα αξιοθέατα, τα φαρμακεία και τις έκτακτες ανάγκες. Για οτιδήποτε άλλο, ο οικοδεσπότης απαντά στο Booking.com.",
);

// Lowercase, no accents, letters and digits only (Cyrillic and Greek kept).
export function normalize(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^\p{L}\p{N}\- ]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

type Key = { words: string[]; weight: number };
const index = topics.map((t) => ({
  topic: t,
  keys: t.keys.split(" ").map((raw): Key => {
    const weight = raw.startsWith("!") ? 3 : raw.startsWith("~") ? 1 : raw.startsWith("?") ? 0.5 : 2;
    const exact = raw.endsWith("$");
    const words = normalize(raw.replace(/^[!~?]|\$$/g, "").replace(/_/g, " ")).split(" ");
    return { words: exact ? words.map((w) => w + "$") : words, weight };
  }),
}));

// A word matches by prefix (Romanian endings vary); short words and words
// marked with "$" only match exactly.
const hit = (token: string, word: string) =>
  word.endsWith("$")
    ? token === word.slice(0, -1)
    : word.length <= 3
      ? token === word
      : token.startsWith(word);

// Where a keyword matches: the index of its first word, or -1.
function position(tokens: string[], words: string[]) {
  for (let i = 0; i + words.length <= tokens.length; i++)
    if (words.every((w, j) => hit(tokens[i + j], w))) return i;
  return -1;
}

// Each word of the question counts once per topic, with its best keyword.
function score(tokens: string[]) {
  return index
    .map(({ topic, keys }) => {
      const best = new Map<number, number>();
      for (const k of keys) {
        const at = position(tokens, k.words);
        if (at >= 0) best.set(at, Math.max(best.get(at) || 0, k.weight));
      }
      return { topic, score: [...best.values()].reduce((a, b) => a + b, 0) };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score);
}

const english = /\b(the|what|where|how|is|are|can|do|does|there|you|apartment|near|please|which|when)\b/g;
const romanian = /\b(unde|cum|ce|este|sunt|pot|apartamentul|si|cat|care|pentru|exista|aveti|cand|imi|vreau)\b/g;

// Answer in the site's language, unless a Romanian/English visitor clearly
// writes in the other one.
export function languageOf(text: string, site: Lang): Lang {
  const n = normalize(text);
  const en = n.match(english)?.length || 0;
  const ro = n.match(romanian)?.length || 0;
  if (site === "ro" && en >= 2 && en > ro) return "en";
  if (site === "en" && ro >= 2 && ro > en) return "ro";
  return site;
}

const small = new Set(["greeting", "thanks", "identity"]);

// Answers the host can change from the admin page (the places), by topic.
export type Overrides = Partial<Record<string, (lang: Lang) => string>>;
export function answer(question: string, site: Lang, overrides: Overrides = {}): Reply {
  const lang = languageOf(question, site);
  const tokens = normalize(question).split(" ").filter(Boolean);
  let ranked = score(tokens);
  // Courtesy words alone get a courtesy answer; next to a real question they
  // step aside.
  if (ranked.some((r) => !small.has(r.topic.id)))
    ranked = ranked.filter((r) => !small.has(r.topic.id));
  if (!ranked.length) return { text: fallback[lang], links: [], topic: "unknown" };
  const best = ranked[0];
  const picked = [best];
  // A second topic in the same question ("parking and restaurants?").
  const second = ranked[1];
  if (second && second.score >= 3 && second.score >= best.score / 2) picked.push(second);
  // Private details always get the safety answer.
  const priv = ranked.find((r) => r.topic.id === "private");
  if (priv && !picked.includes(priv)) picked.unshift(priv);
  const shown = picked.slice(0, 2);
  const seen = new Set<string>();
  const links: Link[] = [];
  for (const p of shown)
    for (const id of p.topic.links || [])
      if (!seen.has(id)) {
        seen.add(id);
        links.push({ label: pages[id].label[lang], href: pages[id].href });
      }
  return {
    text: shown.map((p) => overrides[p.topic.id]?.(lang) || p.topic.answer[lang]).join("\n\n"),
    links: links.slice(0, 2),
    topic: shown.map((p) => p.topic.id).join("+"),
  };
}
