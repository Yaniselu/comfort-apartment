// Formal welcome messages the host sends to a guest (WhatsApp or e-mail).
// Each language is written out in full rather than machine-assembled, so the
// grammar and tone stay natural. The message is personal: the guest's name,
// their own code and their exact check-in and check-out times.

export type MessageLang = "ro" | "en" | "bg" | "es" | "pt" | "sr" | "el";

export type MessageData = {
  name: string;
  code: string;
  link: string;
  from: string;
  to: string;
  phone: string;
};

type Template = (d: MessageData) => string;

const templates: Record<MessageLang, Template> = {
  ro: (d) =>
    [
      d.name ? `Bună ziua, ${d.name},` : "Bună ziua,",
      "",
      "Vă mulțumim că ați ales Comfort Apartment. Ne bucurăm să vă primim în Craiova.",
      "",
      `Codul dumneavoastră personal de check-in: ${d.code}`,
      `Check-in: ${d.from}`,
      `Check-out: ${d.to}`,
      "",
      `Introduceți codul pe ${d.link} pentru a vedea adresa, instrucțiunile de acces, parcarea și datele Wi-Fi. Codul este valabil pe durata sejurului dumneavoastră.`,
      ...(d.phone
        ? [
            "",
            `Pentru orice întrebare, ne puteți contacta la ${d.phone}, telefonic sau pe WhatsApp.`,
          ]
        : []),
      "",
      "Vă dorim un sejur plăcut!",
      "Cu stimă,",
      "Echipa Comfort Apartment",
    ].join("\n"),
  en: (d) =>
    [
      d.name ? `Dear ${d.name},` : "Dear guest,",
      "",
      "Thank you for choosing Comfort Apartment. We are delighted to welcome you to Craiova.",
      "",
      `Your personal check-in code: ${d.code}`,
      `Check-in: ${d.from}`,
      `Check-out: ${d.to}`,
      "",
      `Please enter the code at ${d.link} to view the address, entry instructions, parking and Wi-Fi details. The code is valid for the duration of your stay.`,
      ...(d.phone
        ? [
            "",
            `Should you need any assistance, you can reach us at ${d.phone} by phone or WhatsApp.`,
          ]
        : []),
      "",
      "We wish you a pleasant stay.",
      "Kind regards,",
      "The Comfort Apartment team",
    ].join("\n"),
  bg: (d) =>
    [
      d.name ? `Здравейте, ${d.name},` : "Здравейте,",
      "",
      "Благодарим Ви, че избрахте Comfort Apartment. Радваме се да Ви посрещнем в Крайова.",
      "",
      `Вашият личен код за настаняване: ${d.code}`,
      `Настаняване: ${d.from}`,
      `Напускане: ${d.to}`,
      "",
      `Моля, въведете кода на ${d.link}, за да видите адреса, инструкциите за достъп, паркирането и данните за Wi-Fi. Кодът е валиден за целия Ви престой.`,
      ...(d.phone
        ? [
            "",
            `При нужда от съдействие можете да се свържете с нас на ${d.phone} по телефона или в WhatsApp.`,
          ]
        : []),
      "",
      "Пожелаваме Ви приятен престой!",
      "С уважение,",
      "Екипът на Comfort Apartment",
    ].join("\n"),
  es: (d) =>
    [
      d.name ? `Estimado/a ${d.name}:` : "Estimado/a huésped:",
      "",
      "Gracias por elegir Comfort Apartment. Será un placer recibirle en Craiova.",
      "",
      `Su código personal de check-in: ${d.code}`,
      `Entrada: ${d.from}`,
      `Salida: ${d.to}`,
      "",
      `Introduzca el código en ${d.link} para consultar la dirección, las instrucciones de acceso, el aparcamiento y los datos del wifi. El código es válido durante toda su estancia.`,
      ...(d.phone
        ? [
            "",
            `Si necesita ayuda, puede contactarnos en el ${d.phone} por teléfono o WhatsApp.`,
          ]
        : []),
      "",
      "Le deseamos una estancia agradable.",
      "Atentamente,",
      "El equipo de Comfort Apartment",
    ].join("\n"),
  pt: (d) =>
    [
      d.name ? `Caro(a) ${d.name},` : "Caro(a) hóspede,",
      "",
      "Obrigado por escolher o Comfort Apartment. Será um prazer recebê-lo(a) em Craiova.",
      "",
      `O seu código pessoal de check-in: ${d.code}`,
      `Entrada: ${d.from}`,
      `Saída: ${d.to}`,
      "",
      `Introduza o código em ${d.link} para consultar a morada, as instruções de acesso, o estacionamento e os dados do Wi-Fi. O código é válido durante toda a sua estadia.`,
      ...(d.phone
        ? [
            "",
            `Caso precise de ajuda, pode contactar-nos através do ${d.phone}, por telefone ou WhatsApp.`,
          ]
        : []),
      "",
      "Desejamos-lhe uma estadia agradável.",
      "Com os melhores cumprimentos,",
      "A equipa Comfort Apartment",
    ].join("\n"),
  sr: (d) =>
    [
      d.name ? `Poštovani/a ${d.name},` : "Poštovani/a,",
      "",
      "Hvala Vam što ste izabrali Comfort Apartment. Radujemo se Vašem dolasku u Krajovu.",
      "",
      `Vaš lični kod za prijavu: ${d.code}`,
      `Prijava: ${d.from}`,
      `Odjava: ${d.to}`,
      "",
      `Unesite kod na ${d.link} da biste videli adresu, uputstva za ulazak, parking i podatke za Wi-Fi. Kod važi tokom celog Vašeg boravka.`,
      ...(d.phone
        ? [
            "",
            `Ukoliko Vam je potrebna pomoć, možete nas kontaktirati na ${d.phone} telefonom ili putem WhatsApp-a.`,
          ]
        : []),
      "",
      "Želimo Vam prijatan boravak.",
      "S poštovanjem,",
      "Tim Comfort Apartment",
    ].join("\n"),
  el: (d) =>
    [
      d.name ? `Αγαπητέ/ή ${d.name},` : "Αγαπητέ/ή επισκέπτη,",
      "",
      "Σας ευχαριστούμε που επιλέξατε το Comfort Apartment. Θα χαρούμε να σας υποδεχτούμε στην Κραϊόβα.",
      "",
      `Ο προσωπικός σας κωδικός check-in: ${d.code}`,
      `Άφιξη: ${d.from}`,
      `Αναχώρηση: ${d.to}`,
      "",
      `Εισαγάγετε τον κωδικό στο ${d.link} για να δείτε τη διεύθυνση, τις οδηγίες πρόσβασης, τη στάθμευση και τα στοιχεία του Wi-Fi. Ο κωδικός ισχύει για όλη τη διάρκεια της διαμονής σας.`,
      ...(d.phone
        ? [
            "",
            `Για οποιαδήποτε βοήθεια, μπορείτε να επικοινωνήσετε μαζί μας στο ${d.phone}, τηλεφωνικά ή μέσω WhatsApp.`,
          ]
        : []),
      "",
      "Σας ευχόμαστε ευχάριστη διαμονή.",
      "Με εκτίμηση,",
      "Η ομάδα του Comfort Apartment",
    ].join("\n"),
};

// Dates in the guest's own language, always on Romanian time.
export function messageDate(time: string, lang: MessageLang) {
  return new Date(time).toLocaleString(
    lang === "en" ? "en-GB" : lang === "sr" ? "sr-Latn" : lang,
    {
      timeZone: "Europe/Bucharest",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    },
  );
}

// The chosen language first, then the same message in English (once, if
// English itself was chosen).
export function guestMessage(
  lang: MessageLang,
  stay: { code: string; start: string; end: string },
  name: string,
  phone: string,
  link: string,
) {
  const part = (l: MessageLang) =>
    templates[l]({
      name,
      code: stay.code,
      link,
      phone,
      from: messageDate(stay.start, l),
      to: messageDate(stay.end, l),
    });
  return lang === "en"
    ? part("en")
    : `${part(lang)}\n\n— — —\n\n🇬🇧 English\n\n${part("en")}`;
}
