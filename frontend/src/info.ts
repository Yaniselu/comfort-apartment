import { Rules } from "./rules";
import { Component, inject, signal } from "@angular/core";
import { Ui, Icon, fair, MapLinks } from "./shared";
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
              "În Locuri utile, alege destinația și numărul de pasageri pentru a compara costul autobuzului cu o cursă Uber sau Bolt.",
              "In Places, choose your destination and number of passengers to compare bus fares with Uber or Bolt."
            )
          }}
        </p>
        <ul class="ride-seats">
          <li><strong>Bolt</strong>{{ t("maximum 3 pasageri", "up to 3 passengers") }}</li>
          <li><strong>Bolt XL</strong>{{ t("maximum 6 pasageri", "up to 6 passengers") }}</li>
          <li><strong>Uber</strong>{{ t("maximum 4 pasageri", "up to 4 passengers") }}</li>
        </ul>
        <p class="ride-note">
          {{
            t(
              "În România, Bolt standard ia doar 3 pasageri. Dacă sunteți 4 sau mai mulți, comandă Bolt XL sau Uber.",
              "In Romania, standard Bolt takes only 3 passengers. If there are 4 or more of you, order Bolt XL or Uber."
            )
          }}
        </p>
        <a class="link" routerLink="/locatii"
          >{{ t("Estimare cursă", "Ride estimate") }}<i-co name="next" [s]="18"
        /></a>
        <a
          class="link"
          href="https://rat-craiova.ro/"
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
  template: `<article class="panel pad legal">
    <h1>{{ t("Politica de confidențialitate", "Privacy policy") }}</h1>
    <h2>{{ t("Operator și contact", "Operator and contact") }}</h2>
    <p>Comfort Apartment · Craiova, {{ t("România", "Romania") }}</p>
    @if (operator()) {
      <p class="preserve">{{ operator() }}</p>
    }
    <a [href]="booking()" target="_blank" rel="noopener noreferrer"
      >{{ t("Contact gazdă", "Host contact") }} · Booking.com</a
    >
    <h2>{{ t("Date personale", "Personal data") }}</h2>
    <p>
      {{
        t(
          "Pentru executarea contractului de cazare (art. 6.1.b GDPR), ghidul folosește perioada sejurului, un identificator aleatoriu și amprenta codului. Accesul expiră la finalul perioadei. Înregistrările expirate sunt eliminate la următoarea actualizare administrativă. Păstrează codul secret.",
          "To fulfil the stay contract (GDPR Art. 6.1.b), the guide uses stay dates, a random ID and a code hash. Access expires at the end of the agreed period. Expired records are removed at the next administrative update. Keep your code private."
        )
      }}
    </p>
    <p>
      {{
        t(
          "Pentru prevenirea abuzurilor (interes legitim, art. 6.1.f GDPR), serverul limitează cererile pe minut folosind adresa IP. Furnizorul de găzduire poate prelucra date tehnice. Serviciile externe deschise prin linkuri aplică propriile politici. Hărțile primesc destinația selectată.",
          "To prevent abuse (legitimate interest, GDPR Art. 6.1.f), the server limits requests per minute using your IP address. The hosting provider may process technical data. External links lead to services with their own policies. Maps receive the selected destination."
        )
      }}
    </p>
    <a
      href="https://vercel.com/legal/privacy-policy"
      target="_blank"
      rel="noopener noreferrer"
      >Vercel · {{ t("Confidențialitate", "Privacy") }}</a
    >
    <h2>{{ t("Cookie-uri și preferințe", "Cookies & preferences") }}</h2>
    <p>
      {{
        t(
          "Fără reclame sau analiză de trafic. Cu acordul tău, memorăm limba pe acest dispozitiv timp de 180 de zile.",
          "No ads or analytics. With your permission, we remember your language on this device for 180 days."
        )
      }}
    </p>
    <p>
      {{
        t(
          "Stocarea locală păstrează alegerea pentru 180 de zile. Poți retrage acordul oricând selectând doar opțiunea necesară.",
          "Local storage keeps your choice for 180 days. Withdraw consent at any time by choosing essential only."
        )
      }}
    </p>
    <button class="btn white" (click)="ui.preferences()">
      {{ t("Setări cookie-uri", "Cookie settings") }}
    </button>
    <h2>{{ t("Drepturile tale", "Your rights") }}</h2>
    <p>
      {{
        t(
          "Contactează gazda pentru acces, rectificare, ștergere, restricționare, portabilitate sau opoziție, după caz. Pentru reclamații privind datele personale te poți adresa ANSPDCP. Pentru drepturile consumatorilor și soluționarea alternativă a litigiilor, consultă ANPC.",
          "Contact the host for access, correction, erasure, restriction, portability or objection where applicable. You may complain to ANSPDCP about personal data. For consumer rights and alternative dispute resolution, see ANPC."
        )
      }}
    </p>
    <a
      href="https://www.dataprotection.ro/"
      target="_blank"
      rel="noopener noreferrer"
      >ANSPDCP</a
    >
    ·
    <a href="https://anpc.ro/" target="_blank" rel="noopener noreferrer"
      >ANPC</a
    >
    ·
    <a
      href="https://anpc.ro/ce-este-sal/"
      target="_blank"
      rel="noopener noreferrer"
      >ANPC · SAL</a
    >
    <h2>{{ t("Surse și licențe", "Credits and licences") }}</h2>
    <p>
      ©
      <a href="https://www.openstreetmap.org/copyright"
        >OpenStreetMap contributors</a
      >
      ·
      {{
        t(
          "Fotografiile orașului au fost redimensionate, comprimate și încadrate pentru ecran.",
          "City photos have been resized, compressed and cropped for display."
        )
      }}
    </p>
    <a
      href="https://unsplash.com/license"
      target="_blank"
      rel="noopener noreferrer"
      >Unsplash · {{ t("Fotografii ilustrative", "Illustrative photos") }}</a
    >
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
      <a href="/lucide-license.txt">Lucide</a> ·
      <a href="/noto-license.txt">Noto Sans (OFL)</a> ·
      <a href="/flags/license.txt">flag-icons (MIT)</a>
    </p>
  </article>`,
})
export class Legal {
  ui = inject(Ui);
  t = this.ui.t;
  booking = inject(Ui).booking;
  operator = signal("");
  constructor() {
    fetch("/api/public")
      .then((r) => r.json())
      .then((data) => this.operator.set(data.operator || ""))
      .catch(() => {});
  }
  credits = [
    [
      "Botanical_Garden_of_Craiova_kz10.jpg",
      "Grădina Botanică",
      "Krzysztof Ziarnek, Kenraiz",
      "by-sa/4.0",
    ],
    ["GaraCraiova.jpg", "Gara Craiova", "MSClaudiu", "by-sa/4.0"],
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

@Component({
  imports: [Rules],
  template: `<article class="panel pad legal">
    <h1>{{ t("Termeni și condiții", "Terms and conditions") }}</h1>
    <ca-rules />
    <h2>{{ t("Condiții de cazare", "Stay terms") }}</h2>
    <p>
      {{
        t(
          "Acest ghid nu preia rezervări sau plăți. Pentru tarife, anulări, plăți și orele de sosire și plecare, consultă oferta și confirmarea rezervării pe Booking.com.",
          "This guide accepts no bookings or payments. Check your Booking.com offer and confirmation for rates, cancellations, payments and arrival and departure times."
        )
      }}
    </p>
    <p>
      {{
        t(
          "Distanțele și costurile de transport sunt estimări.",
          "Distances and transport costs are estimates."
        )
      }}
    </p>

    <a [href]="booking()" target="_blank" rel="noopener noreferrer"
      >{{ t("Contact gazdă", "Host contact") }} · Booking.com</a
    >
  </article>`,
})
export class Terms {
  t = inject(Ui).t;
  booking = inject(Ui).booking;
}
