import { Component, inject, signal } from "@angular/core";
import { Ui, Icon, fair, MapLinks, booking } from "./shared";
import { RouterLink } from "@angular/router";
@Component({
  imports: [Icon, RouterLink, MapLinks],
  template: ` <h1>{{ t("Informații utile", "Good to know") }}</h1>
    <section class="info-grid">
      <article class="panel pad urgent">
        <h2><i-co name="phone" />{{ t("Urgențe", "Emergencies") }}</h2>
        <p>
          {{
            t(
              "Pentru ambulanță, poliție sau pompieri în caz de pericol imediat, sună la 112. Spune adresa exactă și ce s-a întâmplat.",
              "Call 112 for emergency ambulance, police or fire services. State your exact address and what happened."
            )
          }}
        </p>
        <a href="tel:112" class="btn danger"
          ><i-co name="phone" [s]="18" />{{ t("Sună la 112", "Call 112") }}</a
        >
        <hr />
        <h3>{{ t("Asistență medicală", "Medical care") }}</h3>
        <p>
          {{
            t(
              "UPU · Spitalul Clinic Județean de Urgență, Strada Tabaci 1.",
              "Emergency department · County Emergency Hospital, Strada Tabaci 1."
            )
          }}
        </p>
        <map-links
          query="UPU Spitalul Clinic Județean de Urgență, Strada Tabaci 1"
        />
      </article>
      <article class="panel pad">
        <h2>
          <i-co name="snow" />{{ t("Târgul de Crăciun", "Christmas market") }}
        </h2>
        <p>
          {{
            t(
              "Piața Mihai Viteazul · Programul saniei lui Moș Crăciun pentru 18–20 decembrie 2026",
              "Mihai Viteazul Square · Santa’s flying sleigh schedule for 18–20 December 2026"
            )
          }}
        </p>
        <div class="line">
          <strong>{{ t("Vineri, 18 dec.", "Fri, 18 Dec") }}</strong>18:30 –
          19:30
        </div>
        <div class="line">
          <strong>{{ t("19 și 20 dec.", "19 & 20 Dec") }}</strong>{{
            t("18:30 și 19:30", "18:30 and 19:30")
          }}
        </div>
        <p>
          {{
            t(
              "Vino în jur de 16:00 pentru o plimbare mai liniștită și cu 30 de minute înainte de spectacol pentru un loc bun. Pentru alte date sau schimbări de program, verifică anunțurile Primăriei.",
              "Arrive around 16:00 for a calmer walk and 30 minutes before the show for a good view. For other dates and changes, check City Hall announcements."
            )
          }}
        </p>
        <a class="link" [href]="fair" target="_blank" rel="noopener noreferrer"
          >{{ t("Program oficial", "Official schedule") }}
          <i-co name="up" [s]="18"
        /></a>
      </article>
      <article class="panel pad">
        <h2>
          <i-co name="museum" />{{ t("O zi în Craiova", "A day in Craiova") }}
        </h2>
        <p>
          {{
            t(
              "Începe la Palatul Jean Mihail, unde se află Muzeul de Artă. Coboară spre Piața Mihai Viteazul, apoi urmează străzile pietonale din Centrul Vechi până la terasele de pe Frații Buzești.",
              "Start at Jean Mihail Palace, home of the Art Museum. Continue to Mihai Viteazul Square and follow the old town’s pedestrian streets to the terraces on Frații Buzești."
            )
          }}
        </p>
        <p>
          {{
            t(
              "După prânz, rezervă o oră pentru lacul și podul suspendat din Parcul Nicolae Romanescu.",
              "After lunch, allow an hour for the lake and suspension bridge in Nicolae Romanescu Park."
            )
          }}
        </p>
        <a routerLink="/locatii" class="link"
          >{{ t("Vezi locurile pe hartă", "Explore places on the map") }}
          <i-co name="next"
        /></a>
      </article>
      <article class="panel pad">
        <h2>
          <i-co name="route" />{{ t("Transport și cazare", "Getting around") }}
        </h2>
        <p>
          {{
            t(
              "Pentru autobuze și tramvaie consultă traseele RAT Craiova. Dacă sunteți mai mulți, estimați câte mașini vă trebuie în secțiunea Locuri utile.",
              "Check RAT Craiova for local bus and tram routes. Estimate the number of cars for your group under Places."
            )
          }}
        </p>
        <a
          class="link"
          href="https://www.rat-craiova.ro/"
          target="_blank"
          rel="noopener noreferrer"
          >RAT Craiova <i-co name="up" [s]="18"
        /></a>
        <hr />
        <p>
          {{
            t(
              "Pentru modificări de rezervare și mesaje către gazdă folosește conversația din Booking.com.",
              "For booking changes and host messages use your Booking.com conversation."
            )
          }}
        </p>
        <a routerLink="/check-in" class="link"
          >{{ t("Ghidul de check-in", "Check-in guide") }}
          <i-co name="key" [s]="18"
        /></a>
      </article>
    </section>`,
})
export class Info {
  t = inject(Ui).t;
  fair = fair;
}

@Component({
  template: ` <article class="panel pad legal" lang="ro">
    <h1>Confidențialitate și termeni</h1>
    <h2>Despre acest ghid</h2>
    <p>
      Comfort Apartment, Craiova. Site-ul prezintă apartamentul și oferă
      instrucțiuni oaspeților. Pentru contact, rezervări, prețuri și condițiile
      contractuale folosește
      <a [href]="booking" target="_blank" rel="noopener noreferrer"
        >pagina proprietății pe Booking.com</a
      >. Aici nu se încheie rezervări și nu se fac plăți. Cele 20 de fotografii
      ale apartamentului sunt oferite de gazdă. Turul cinematic folosește
      exclusiv aceste fotografii. În galerie le poți vedea integral, inclusiv
      detaliile din bucătărie și baie.
    </p>
    @if (operator()) {
      <h2>Operator și contact</h2>
      <p class="preserve">{{ operator() }}</p>
    }
    <h2>Ce date folosim</h2>
    <p>
      Pentru accesul la instrucțiunile de cazare folosim un identificator
      aleatoriu, amprenta criptografică a codului și intervalul sejurului.
      Temeiul este executarea contractului de cazare, art. 6 alin. (1) lit. b
      GDPR. Accesul se încheie automat la expirare. Codurile expirate sunt
      eliminate la următoarea actualizare a ghidului sau a sesiunii de
      administrare.
    </p>
    <p>
      Pentru prevenirea abuzurilor, serverul folosește temporar adresa IP a
      conexiunii în contoare pe minut, pe baza interesului legitim de
      securitate, art. 6 alin. (1) lit. f GDPR. Un cod este necesar numai pentru
      accesul la datele private. Solicită ajutor gazdei dacă nu poți folosi
      ghidul. Nu distribui codul sau informațiile din acesta.
    </p>
    <p>
      Aplicația nu setează cookie-uri de analiză sau publicitate. Limba și
      favoritele rămân doar în memoria paginii. Nu facem profilare. Linkurile
      deschise voluntar către Google Maps, Waze, Booking.com, Bolt sau Uber duc
      la servicii cu propriile politici. Navigarea transmite destinația
      selectată serviciului ales.
    </p>
    <h2>Drepturile tale</h2>
    <p>
      Poți solicita acces, rectificare, ștergere, restricționare, portabilitate
      sau opoziție, după caz, contactând gazda. Poți depune o plângere la
      <a
        href="https://www.dataprotection.ro/"
        target="_blank"
        rel="noopener noreferrer"
        >ANSPDCP</a
      >. Pentru informații despre protecția consumatorilor vezi
      <a href="https://anpc.ro/" target="_blank" rel="noopener noreferrer"
        >ANPC</a
      >.
    </p>
    <h2>Surse și licențe</h2>
    <p>
      Estimările de distanță, cost și capacitate sunt orientative. Verifică
      ofertele în aplicațiile de transport. Date geografice ©
      <a href="https://www.openstreetmap.org/copyright"
        >OpenStreetMap contributors</a
      >. Fotografii din Craiova redimensionate, comprimate și încadrate pentru
      ecran, sub licențele indicate.
    </p>
    <ul>
      @for (f of credits; track f[0]) {
        <li>
          <a
            [href]="'https://commons.wikimedia.org/wiki/File:' + f[0]"
            target="_blank"
            rel="noopener noreferrer"
            >{{ f[1] }}</a
          >
          · {{ f[2] }} ·
          <a
            [href]="'https://creativecommons.org/licenses/' + f[3] + '/'"
            target="_blank"
            rel="noopener noreferrer"
            >CC {{ f[3].replace("/", " ").toUpperCase() }}</a
          >
        </li>
      }
    </ul>
    <p>
      <a href="/poppins-license.txt">Poppins (OFL)</a> ·
      <a href="/lucide-license.txt">Lucide</a>
    </p>
  </article>`,
})
export class Legal {
  booking = booking;
  operator = signal("");
  constructor() {
    fetch("/api/public")
      .then((r) => r.json())
      .then((data) => this.operator.set(data.operator || ""))
      .catch(() => {});
  }
  credits = [
    [
      "Craiova_-_Buzești_Brothers_Street_(28123412063).jpg",
      "Centrul Vechi",
      "Ștefan Jurcă",
      "by/2.0",
    ],
    [
      "Craiova_-_Lipscani_Street_(28456496140).jpg",
      "Lipscani",
      "Ștefan Jurcă",
      "by/2.0",
    ],
    [
      "The_suspended_bridge,_in_Nicolae_Romanescu_Park,_Craiova,_Romania.jpg",
      "Podul suspendat",
      "Sandri 90",
      "by-sa/3.0",
    ],
    [
      "Muzeul_de_Arta,_Craiova,_DJ,_Romania.jpg",
      "Muzeul de Artă",
      "Ungureanu Adrian Danut",
      "by-sa/4.0",
    ],
    ["Craiova_-_Centrul.JPG", "Piața Mihai Viteazul", "Mvelam", "by-sa/3.0"],
  ];
}
