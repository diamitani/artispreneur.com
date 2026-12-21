/**
 * Guided setup content: zero data entry in Artispreneur.
 *
 * Patrick UX rule (Dec 20, 2026): guided setup must never make the artist
 * type their information here and then again on the official site. This
 * module is pure guidance: a short paragraph, tight bullets saying exactly
 * what to enter or pick on the official site, and direct official links.
 * Nothing here collects, stores, or transmits artist data.
 */

export interface GuideLink {
  label: string;
  href: string;
  note: string;
}

export interface GuideStep {
  title: string;
  bullets: string[];
  link?: GuideLink;
}

export interface SetupGuide {
  id: "ein" | "pro";
  title: string;
  intro: string;
  ready: string[];
  steps: GuideStep[];
  after: string[];
  primaryLink: GuideLink;
}

export const EIN_GUIDE: SetupGuide = {
  id: "ein",
  title: "Get an E.I.N. in about 10 minutes",
  intro:
    "An E.I.N. is your business tax number from the IRS. It is free, and you get it at the end of one online session. You enter everything once, on the official IRS site only. Nothing to type here. Keep this page open beside the IRS tab and follow the bullets.",
  ready: [
    "Your legal business name, spelled exactly as formed with your state. Sole proprietors use their legal name.",
    "Your entity type: sole proprietor, LLC, corporation, or partnership. If you formed an LLC, finish the state filing first.",
    "The responsible party: the person who owns or controls the business, with their SSN or ITIN. You type that only on the IRS site.",
    "Your business mailing address and the month and year the business started.",
    "15 quiet minutes. The IRS session cannot be saved and ends after 15 minutes idle.",
  ],
  steps: [
    {
      title: "Open the official IRS application",
      bullets: [
        "Use the button below. The address must end in irs.gov. If a site asks for a card or a fee, close it. An E.I.N. is free.",
        "Choose Apply for an EIN, then Apply Online.",
        "The tool runs Monday to Friday 6 a.m. to 1 a.m., Saturday 6 a.m. to 9 p.m., Sunday 6 p.m. to midnight, Eastern time.",
      ],
      link: {
        label: "Open the official IRS E.I.N. application",
        href: "https://www.irs.gov/EIN",
        note: "irs.gov, opens in a new tab",
      },
    },
    {
      title: "Pick your entity type",
      bullets: [
        "Solo artist with no LLC or corporation: pick Sole Proprietor.",
        "You formed an LLC: pick Limited Liability Company, then enter the number of members and the state where you formed it.",
        "You incorporated: pick Corporation and the type that matches your state filing.",
        "Pick the one that matches your formation records. Do not guess a fancier one.",
      ],
    },
    {
      title: "Pick the reason for applying",
      bullets: [
        "Most artists pick Started a new business.",
        "Pick Banking purposes only if the business already exists and a bank asked for the number.",
        "Pick Hired employees only if you already have employees on payroll.",
      ],
    },
    {
      title: "Enter the responsible party",
      bullets: [
        "Enter the legal name of the person who owns or controls the business. For a solo artist, that is you.",
        "Enter that person's SSN or ITIN on the IRS site only. Never type it here, in chat, or in email.",
        "The name and number must match IRS records exactly, or the application stops.",
      ],
    },
    {
      title: "Enter the business details",
      bullets: [
        "Legal name: exactly as formed, including LLC or Inc. if it is part of the name.",
        "Mailing address: where IRS mail should go. Use the business address if you have one.",
        "Start date: the month and year you started doing business.",
        "Principal activity: pick the closest option, usually Arts, Entertainment, or Other, then describe it plainly, for example music recording and performance.",
        "Employees: answer No unless you pay people on payroll. Contractors are not employees.",
      ],
    },
    {
      title: "Review, submit, save the letter",
      bullets: [
        "Choose to receive the letter online when the IRS offers it.",
        "Check the legal name letter by letter, then submit. Only you tap submit.",
        "Save the confirmation letter (CP 575) as a PDF right away. Banks ask for it, and getting a replacement later is slow.",
        "One E.I.N. per responsible party per day, and one per entity. If this entity already has one, do not file again.",
      ],
    },
  ],
  after: [
    "Open a business bank account with the E.I.N. letter and your formation documents.",
    "Use the E.I.N. on W-9 forms instead of your SSN wherever a payer accepts it.",
    "Then finish P.R.O. registration below so performance royalties have somewhere to land.",
  ],
  primaryLink: {
    label: "Open the official IRS E.I.N. application",
    href: "https://www.irs.gov/EIN",
    note: "irs.gov, opens in a new tab",
  },
};

export const PRO_GUIDE: SetupGuide = {
  id: "pro",
  title: "Join a P.R.O. so royalties can find you",
  intro:
    "A P.R.O. collects performance royalties when your songs play on radio, TV, venues, and streaming. You join one society as a writer, and you enter everything once, on that society's official site. Nothing to type here. Pick ASCAP or BMI, keep this page open beside their tab, and follow the bullets.",
  ready: [
    "Your legal name and date of birth. Your stage name goes in as your professional name.",
    "Your SSN or ITIN for the writer account, typed only on the society site. Publishers use the business E.I.N.",
    "A government ID. ASCAP asks for ID and a liveness check during signup.",
    "One released or publicly available song. That makes you eligible as a writer.",
    "Your publisher name only if you are also joining as a publisher.",
  ],
  steps: [
    {
      title: "Pick one society",
      bullets: [
        "ASCAP: writer membership is free, and writer plus publisher in the same application is free too.",
        "BMI: songwriter affiliation is free. Publisher affiliation has a one-time fee shown during signup.",
        "SESAC and GMR are invitation only. You cannot apply, so do not pay anyone who promises access.",
        "SOCAN is for Canada. US writers pick ASCAP or BMI.",
        "You belong to one society at a time as a writer. Pick one and finish.",
      ],
    },
    {
      title: "Apply as a writer first",
      bullets: [
        "Choose Writer on ASCAP or Songwriter on BMI.",
        "Enter your legal name exactly as it appears on your ID and tax records.",
        "Add your stage name where the form asks for a professional or performing name.",
        "Enter your SSN or ITIN only on the society site. Never type it here.",
      ],
      link: {
        label: "Join ASCAP on ascap.com",
        href: "https://www.ascap.com/join",
        note: "ascap.com, opens in a new tab",
      },
    },
    {
      title: "Add the publisher side if you own your publishing",
      bullets: [
        "Self-published means you keep the publisher half, so add a publisher account in the same sitting where it is free.",
        "Use your business legal name and E.I.N. for the publisher account, not your SSN.",
        "BMI asks for publisher name choices and assigns the first available one, so have three names ready.",
        "If a label or publisher already owns your publishing, skip this step and ask them first.",
      ],
      link: {
        label: "Join BMI on bmi.com",
        href: "https://www.bmi.com/join",
        note: "bmi.com, opens in a new tab",
      },
    },
    {
      title: "Finish and save your numbers",
      bullets: [
        "Complete the ID check and submit on the society site. Only you tap submit.",
        "Save your member number and your IPI number when they arrive. Split sheets and song registrations ask for the IPI.",
        "Register every released song in the member portal with the exact writer shares from your split sheets.",
        "Set up direct deposit in the portal so royalties land in your business bank account.",
      ],
    },
  ],
  after: [
    "Register new songs as you release them. Unregistered songs do not get paid.",
    "Put your IPI number on every split sheet from now on.",
    "SESAC and SOCAN members: use the official sites below for eligibility and terms.",
  ],
  primaryLink: {
    label: "Join ASCAP on ascap.com",
    href: "https://www.ascap.com/join",
    note: "ascap.com, opens in a new tab",
  },
};

export const PRO_OFFICIAL_LINKS: GuideLink[] = [
  { label: "ASCAP join", href: "https://www.ascap.com/join", note: "ascap.com" },
  { label: "BMI join", href: "https://www.bmi.com/join", note: "bmi.com" },
  { label: "SESAC official site", href: "https://www.sesac.com", note: "sesac.com, invitation only" },
  { label: "SOCAN official site", href: "https://www.socan.com", note: "socan.com, Canada" },
];

export const GUIDES: Record<"ein" | "pro", SetupGuide> = { ein: EIN_GUIDE, pro: PRO_GUIDE };
