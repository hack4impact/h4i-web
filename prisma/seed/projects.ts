import type {
  DirectoryPosition,
  ProjectResourceType,
  ProjectStage,
} from "@prisma/client";
import type { SeedClient } from "./client";
import type { ChapterId } from "./chapters";

// Project archive fixtures: fictional nonprofits, fictional student teams and
// free Unsplash photos (unsplash.com/license), written to read like real
// chapter projects. Fixed ids, so reruns update these rows in place.

const photo = (id: string) =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&h=900&q=80`;

// Shots of student teams at work, used as each project's second photo.
const TEAM_PHOTOS = [
  "1531545514256-b1400bc00f31",
  "1519389950473-47ba0277781c",
  "1522202176988-66273c2fd55f",
  "1522071820081-009f0129c71c",
  "1516321497487-e288fb19713f",
];

type Person = {
  key: string;
  name: string;
  chapterId: ChapterId;
  position: DirectoryPosition;
  major: string;
  graduationYear: number;
  skills: string[];
};

// Fictional students. Each gets an account and an approved Member Directory
// profile, so project teams show real names.
const PEOPLE: Person[] = [
  // Cornell
  {
    key: "priya-raman",
    name: "Priya Raman",
    chapterId: "chapter-cornell",
    position: "PM",
    major: "Information Science",
    graduationYear: 2026,
    skills: ["Product management", "User research"],
  },
  {
    key: "marcus-chen",
    name: "Marcus Chen",
    chapterId: "chapter-cornell",
    position: "TL",
    major: "Computer Science",
    graduationYear: 2026,
    skills: ["TypeScript", "PostgreSQL", "AWS"],
  },
  {
    key: "sofia-alvarez",
    name: "Sofia Alvarez",
    chapterId: "chapter-cornell",
    position: "DESIGNER",
    major: "Design and Environmental Analysis",
    graduationYear: 2027,
    skills: ["Figma", "Accessibility"],
  },
  {
    key: "daniel-okafor",
    name: "Daniel Okafor",
    chapterId: "chapter-cornell",
    position: "DEVELOPER",
    major: "Computer Science",
    graduationYear: 2027,
    skills: ["React", "Next.js"],
  },
  {
    key: "hannah-kim",
    name: "Hannah Kim",
    chapterId: "chapter-cornell",
    position: "DEVELOPER",
    major: "Electrical and Computer Engineering",
    graduationYear: 2028,
    skills: ["Python", "Django"],
  },
  {
    key: "ethan-brooks",
    name: "Ethan Brooks",
    chapterId: "chapter-cornell",
    position: "DEVELOPER",
    major: "Computer Science",
    graduationYear: 2028,
    skills: ["React Native", "Firebase"],
  },
  {
    key: "aisha-mohammed",
    name: "Aisha Mohammed",
    chapterId: "chapter-cornell",
    position: "BUSINESS",
    major: "Applied Economics and Management",
    graduationYear: 2027,
    skills: ["Partnerships", "Grant writing"],
  },
  {
    key: "lucas-romero",
    name: "Lucas Romero",
    chapterId: "chapter-cornell",
    position: "DEVELOPER",
    major: "Operations Research",
    graduationYear: 2026,
    skills: ["Python", "Mapbox"],
  },
  // UIUC
  {
    key: "grace-liu",
    name: "Grace Liu",
    chapterId: "chapter-uiuc",
    position: "PM",
    major: "Information Sciences",
    graduationYear: 2026,
    skills: ["Product management", "Agile"],
  },
  {
    key: "jordan-patel",
    name: "Jordan Patel",
    chapterId: "chapter-uiuc",
    position: "TL",
    major: "Computer Science",
    graduationYear: 2026,
    skills: ["Node.js", "PostgreSQL", "Docker"],
  },
  {
    key: "maya-thompson",
    name: "Maya Thompson",
    chapterId: "chapter-uiuc",
    position: "DESIGNER",
    major: "Graphic Design",
    graduationYear: 2027,
    skills: ["Figma", "Illustration"],
  },
  {
    key: "kevin-nguyen",
    name: "Kevin Nguyen",
    chapterId: "chapter-uiuc",
    position: "DEVELOPER",
    major: "Computer Engineering",
    graduationYear: 2027,
    skills: ["React", "GraphQL"],
  },
  {
    key: "olivia-martinez",
    name: "Olivia Martinez",
    chapterId: "chapter-uiuc",
    position: "DEVELOPER",
    major: "Statistics and Computer Science",
    graduationYear: 2028,
    skills: ["Python", "Data visualization"],
  },
  {
    key: "samuel-adeyemi",
    name: "Samuel Adeyemi",
    chapterId: "chapter-uiuc",
    position: "DEVELOPER",
    major: "Computer Science",
    graduationYear: 2027,
    skills: ["Flutter", "Firebase"],
  },
  {
    key: "chloe-park",
    name: "Chloe Park",
    chapterId: "chapter-uiuc",
    position: "BUSINESS",
    major: "Business Administration",
    graduationYear: 2028,
    skills: ["Outreach", "Operations"],
  },
  {
    key: "noah-feldman",
    name: "Noah Feldman",
    chapterId: "chapter-uiuc",
    position: "DEVELOPER",
    major: "Civil Engineering",
    graduationYear: 2026,
    skills: ["Python", "GIS"],
  },
  // Berkeley
  {
    key: "isabella-rossi",
    name: "Isabella Rossi",
    chapterId: "chapter-berkeley",
    position: "PM",
    major: "Cognitive Science",
    graduationYear: 2026,
    skills: ["Product management", "User research"],
  },
  {
    key: "aiden-wu",
    name: "Aiden Wu",
    chapterId: "chapter-berkeley",
    position: "TL",
    major: "Electrical Engineering and Computer Sciences",
    graduationYear: 2026,
    skills: ["TypeScript", "Supabase", "Vercel"],
  },
  {
    key: "zara-hussain",
    name: "Zara Hussain",
    chapterId: "chapter-berkeley",
    position: "DESIGNER",
    major: "Architecture",
    graduationYear: 2027,
    skills: ["Figma", "Design systems"],
  },
  {
    key: "mateo-silva",
    name: "Mateo Silva",
    chapterId: "chapter-berkeley",
    position: "DEVELOPER",
    major: "Data Science",
    graduationYear: 2027,
    skills: ["Python", "FastAPI"],
  },
  {
    key: "emily-tran",
    name: "Emily Tran",
    chapterId: "chapter-berkeley",
    position: "DEVELOPER",
    major: "Computer Science",
    graduationYear: 2028,
    skills: ["React", "Tailwind CSS"],
  },
  {
    key: "jamal-carter",
    name: "Jamal Carter",
    chapterId: "chapter-berkeley",
    position: "DEVELOPER",
    major: "Computer Science",
    graduationYear: 2027,
    skills: ["Swift", "iOS"],
  },
  {
    key: "ruby-sato",
    name: "Ruby Sato",
    chapterId: "chapter-berkeley",
    position: "BUSINESS",
    major: "Public Health",
    graduationYear: 2028,
    skills: ["Community outreach", "Research"],
  },
  {
    key: "leo-novak",
    name: "Leo Novak",
    chapterId: "chapter-berkeley",
    position: "DEVELOPER",
    major: "Applied Mathematics",
    graduationYear: 2026,
    skills: ["Go", "PostgreSQL"],
  },
];

const personId = (key: string) => `seed-archive-person-${key}`;

type SeedProject = {
  name: string;
  chapterId: ChapterId;
  stage: ProjectStage;
  isDraft?: boolean;
  tagline: string;
  partner: string;
  techStack: string[];
  causeAreas: string[];
  start: string;
  end?: string;
  lastUpdated?: string;
  problem: string;
  goal: string;
  solution: string;
  photos: string[];
  team: [string, string][];
  links: [ProjectResourceType, string][];
};

const PROJECTS: SeedProject[] = [
  {
    name: "PantryPal",
    chapterId: "chapter-cornell",
    stage: "design",
    tagline: "Inventory and client check-in for a volunteer-run food pantry.",
    partner: "Cayuga Street Pantry",
    techStack: ["Next.js", "TypeScript", "PostgreSQL"],
    causeAreas: ["Food Security"],
    start: "2026-09-08",
    lastUpdated: "2026-11-20",
    problem:
      "The pantry serves about 400 households a month, tracking stock on a whiteboard and client visits on paper sign-in sheets. Volunteers can't tell what's running low until shelves are empty, and monthly reports to the regional food bank take a full weekend to compile.",
    goal: "Give shift volunteers a fast way to log donations and visits on a shared tablet, and give the pantry coordinator live stock levels and one-click monthly reports.",
    solution:
      "A tablet-first web app with barcode scanning for donations, a two-tap client check-in, low-stock alerts by email, and a reporting page that exports the food bank's monthly template. We're finishing high-fidelity designs after two rounds of testing with Saturday volunteers.",
    photos: ["1738618141234-1ee52c6475a7", TEAM_PHOTOS[0]],
    team: [
      ["priya-raman", "Project Lead"],
      ["marcus-chen", "Tech Lead"],
      ["sofia-alvarez", "Designer"],
      ["daniel-okafor", "Developer"],
    ],
    links: [
      ["GitHub", "https://github.com/hack4impact-cornell/pantrypal"],
      [
        "GoogleDrive",
        "https://drive.google.com/drive/folders/pantrypal-design",
      ],
    ],
  },
  {
    name: "ShiftBoard",
    chapterId: "chapter-uiuc",
    stage: "development",
    tagline: "Self-serve shift sign-ups for 600 volunteers across 12 programs.",
    partner: "Prairie Volunteer Center",
    techStack: ["React", "Node.js", "PostgreSQL"],
    causeAreas: ["Community Support"],
    start: "2026-01-20",
    lastUpdated: "2026-11-14",
    problem:
      "Volunteer coordinators fill shifts through a shared spreadsheet and dozens of group texts. Last-minute cancellations regularly leave the warehouse short-staffed, and there's no record of who actually showed up.",
    goal: "Let volunteers find and claim shifts themselves, send reminders automatically, and give coordinators an at-a-glance view of coverage gaps for the week.",
    solution:
      "A responsive web app with a weekly shift calendar, capacity limits per role, SMS and email reminders 24 hours ahead, a waitlist that auto-fills cancellations, and QR code check-in at the door. The beta is running with two of the center's twelve programs.",
    photos: ["1758599668125-e154250f24bd", TEAM_PHOTOS[1]],
    team: [
      ["grace-liu", "Project Lead"],
      ["jordan-patel", "Tech Lead"],
      ["kevin-nguyen", "Developer"],
      ["olivia-martinez", "Developer"],
      ["maya-thompson", "Designer"],
    ],
    links: [
      ["GitHub", "https://github.com/hack4impact-uiuc/shiftboard"],
      ["Slack", "https://hack4impact-uiuc.slack.com/archives/shiftboard"],
    ],
  },
  {
    name: "ReadWithMe",
    chapterId: "chapter-berkeley",
    stage: "launched",
    tagline: "Matches volunteer reading tutors with K–5 students.",
    partner: "East Bay Literacy Circle",
    techStack: ["Next.js", "Supabase", "Tailwind CSS"],
    causeAreas: ["Education"],
    start: "2025-01-21",
    end: "2025-12-12",
    lastUpdated: "2025-12-15",
    problem:
      "Program staff matched 150 tutors to students by hand each semester, juggling school schedules, reading levels and language needs in a spreadsheet. Matching took three weeks, and students waited that long to start.",
    goal: "Cut matching from weeks to a day and help tutors log sessions so staff can see which students are falling behind.",
    solution:
      "Tutor and student profiles feed a matching algorithm that weighs availability, reading level and language, with staff able to override any match. Tutors log each session in under a minute from their phone. Matching for the fall semester took one afternoon.",
    photos: ["1583468982228-19f19164aee2", TEAM_PHOTOS[2]],
    team: [
      ["isabella-rossi", "Project Lead"],
      ["aiden-wu", "Tech Lead"],
      ["emily-tran", "Developer"],
      ["zara-hussain", "Designer"],
    ],
    links: [
      ["GitHub", "https://github.com/hack4impact-berkeley/readwithme"],
      ["Other", "https://readwithme.eastbayliteracy.org"],
    ],
  },
  {
    name: "Westside Resource Map",
    chapterId: "chapter-cornell",
    stage: "maintenance",
    tagline: "A searchable map of free food, health and housing services.",
    partner: "Westside Neighbors Network",
    techStack: ["React", "Mapbox", "Firebase"],
    causeAreas: ["Community Support", "Housing"],
    start: "2024-09-03",
    lastUpdated: "2026-10-02",
    problem:
      "Caseworkers kept a printed list of local services that was out of date within weeks. Residents calling the help line often went to a food pantry or clinic only to find the hours had changed.",
    goal: "Publish one up-to-date map that residents and caseworkers can search by need, distance and hours, maintained by the network's own staff.",
    solution:
      "A mobile-friendly map with filters for service type, open-now and language, plus an admin page where staff update listings without a developer. It launched in spring 2025; the chapter now handles small fixes and a yearly accessibility review.",
    photos: ["1792555782283-537ad4c3a0a9", TEAM_PHOTOS[3]],
    team: [
      ["aisha-mohammed", "Project Lead"],
      ["lucas-romero", "Tech Lead"],
      ["hannah-kim", "Developer"],
    ],
    links: [
      [
        "GitHub",
        "https://github.com/hack4impact-cornell/westside-resource-map",
      ],
      ["Other", "https://map.westsideneighbors.org"],
    ],
  },
  {
    name: "Second Chance Paws",
    chapterId: "chapter-uiuc",
    stage: "design",
    tagline: "An adoption portal for a foster-based animal rescue.",
    partner: "Urbana Paws Rescue",
    techStack: ["Next.js", "TypeScript", "Sanity"],
    causeAreas: ["Animal Welfare"],
    start: "2026-09-02",
    lastUpdated: "2026-11-18",
    problem:
      "The rescue's 80 foster families post animals to social media one at a time, and adoption applications arrive as emails with missing information. Staff spend most of their week chasing paperwork instead of placing animals.",
    goal: "Show every adoptable animal in one place and collect complete applications that staff can review and approve together.",
    solution:
      "A public gallery fed by fosters through a simple upload form, a guided application with reference checks, and a review board for staff. Designs are in usability testing with fosters and recent adopters.",
    photos: ["1593991910379-b414c1e3bd74", TEAM_PHOTOS[4]],
    team: [
      ["chloe-park", "Project Lead"],
      ["samuel-adeyemi", "Tech Lead"],
      ["maya-thompson", "Designer"],
    ],
    links: [
      [
        "GoogleDrive",
        "https://drive.google.com/drive/folders/second-chance-paws",
      ],
      ["Slack", "https://hack4impact-uiuc.slack.com/archives/paws"],
    ],
  },
  {
    name: "PlotShare",
    chapterId: "chapter-berkeley",
    stage: "development",
    tagline: "Plot reservations and a waitlist for six community gardens.",
    partner: "Northside Garden Collective",
    techStack: ["React", "FastAPI", "PostgreSQL"],
    causeAreas: ["Environment", "Food Security"],
    start: "2026-01-26",
    lastUpdated: "2026-11-09",
    problem:
      "Plots are assigned each spring through a paper lottery, and the waitlist lives in one volunteer's inbox. Unused plots sit empty all season because nobody knows who's next in line.",
    goal: "Run the spring lottery online, keep a fair waitlist, and reassign abandoned plots within a week.",
    solution:
      "Gardeners apply online, the lottery runs automatically with priority for neighbors without yard space, and garden leads mark plots as inactive so the next person on the waitlist is offered it by email. Spring 2027 is the first season it will run end to end.",
    photos: ["1788538812851-9aacd4189fa8", TEAM_PHOTOS[0]],
    team: [
      ["isabella-rossi", "Project Lead"],
      ["leo-novak", "Tech Lead"],
      ["mateo-silva", "Developer"],
      ["emily-tran", "Developer"],
    ],
    links: [["GitHub", "https://github.com/hack4impact-berkeley/plotshare"]],
  },
  {
    name: "RideReady",
    chapterId: "chapter-cornell",
    stage: "launched",
    tagline:
      "Step-by-step accessible transit directions for riders with disabilities.",
    partner: "Lakeside Access Alliance",
    techStack: ["React Native", "TypeScript", "Firebase"],
    causeAreas: ["Accessibility", "Transportation"],
    start: "2025-01-27",
    end: "2025-12-05",
    lastUpdated: "2025-12-08",
    problem:
      "Mainstream map apps don't know which bus stops have curb ramps, which shelters are wheelchair accessible, or when an elevator is out. Riders were calling the alliance's help line to plan routine trips.",
    goal: "Give riders accessible routes they can trust, built from stop data the alliance's own members collect.",
    solution:
      "A mobile app with routes that avoid stops lacking ramps or shelters, real-time elevator outage reports from riders, and full screen reader and voice support. Members audited 300 stops with the app's survey mode before launch.",
    photos: ["1778004564191-d6aac61996a0", TEAM_PHOTOS[1]],
    team: [
      ["priya-raman", "Project Lead"],
      ["ethan-brooks", "Tech Lead"],
      ["sofia-alvarez", "Designer"],
      ["daniel-okafor", "Developer"],
    ],
    links: [
      ["GitHub", "https://github.com/hack4impact-cornell/rideready"],
      ["Other", "https://rideready.lakesideaccess.org"],
    ],
  },
  {
    name: "Stockroom",
    chapterId: "chapter-uiuc",
    stage: "maintenance",
    tagline: "Donation intake and inventory for a free clothing bank.",
    partner: "Second Stitch Clothing Bank",
    techStack: ["Django", "Python", "PostgreSQL"],
    causeAreas: ["Community Support"],
    start: "2024-08-26",
    lastUpdated: "2026-09-21",
    problem:
      "Donated clothing came in faster than volunteers could sort it, and the clothing bank couldn't tell families whether it had winter coats or children's shoes in their size without checking the racks.",
    goal: "Track donations by category and size so staff can answer requests in seconds and plan seasonal drives around real gaps.",
    solution:
      "A Django app for intake by category and size, a public 'most needed' list that updates itself, and a referral form for partner agencies. In use since January 2025; the chapter now maintains it and ships one small feature each semester.",
    photos: ["1750340705994-fabc08b49053", TEAM_PHOTOS[2]],
    team: [
      ["jordan-patel", "Tech Lead"],
      ["noah-feldman", "Developer"],
      ["chloe-park", "Business"],
    ],
    links: [
      ["GitHub", "https://github.com/hack4impact-uiuc/stockroom"],
      [
        "GoogleDrive",
        "https://drive.google.com/drive/folders/stockroom-handoff",
      ],
    ],
  },
  {
    name: "MentorMatch",
    chapterId: "chapter-berkeley",
    stage: "design",
    tagline:
      "Pairs high school students with college mentors and tracks check-ins.",
    partner: "Bay Area Youth Futures",
    techStack: ["Next.js", "Supabase"],
    causeAreas: ["Education", "Youth Development"],
    start: "2026-09-01",
    lastUpdated: "2026-11-21",
    problem:
      "The program matches 120 mentor pairs a year by gut feel, and coordinators only learn a pair has stopped meeting when a student drops out of the program.",
    goal: "Match pairs on shared interests and goals, and flag pairs that haven't checked in for two weeks so coordinators can step in early.",
    solution:
      "An intake survey for mentors and students, suggested matches with reasons a coordinator can accept or change, and a lightweight monthly check-in by text. We're testing the intake survey with this year's mentor cohort.",
    photos: ["1758525861586-1c8c8e424dc8", TEAM_PHOTOS[3]],
    team: [
      ["ruby-sato", "Project Lead"],
      ["aiden-wu", "Tech Lead"],
      ["zara-hussain", "Designer"],
    ],
    links: [
      [
        "GoogleDrive",
        "https://drive.google.com/drive/folders/mentormatch-research",
      ],
    ],
  },
  {
    name: "HomeBase",
    chapterId: "chapter-cornell",
    stage: "development",
    tagline: "A case management portal for a housing assistance coalition.",
    partner: "Hillside Housing Coalition",
    techStack: ["Next.js", "TypeScript", "PostgreSQL"],
    causeAreas: ["Housing"],
    start: "2026-01-22",
    lastUpdated: "2026-11-17",
    problem:
      "Five partner agencies share clients but keep separate files, so families repeat their story at every agency and nobody can see where an application for rental assistance stands.",
    goal: "Give caseworkers one shared, permissioned record for each household and a clear status for every assistance application.",
    solution:
      "A secure portal with household profiles, consent-based sharing between agencies, document upload, and an application tracker with deadlines. Role-based access and audit logs are done; the referral workflow ships this semester.",
    photos: ["1741156386380-0236c72eb6f9", TEAM_PHOTOS[4]],
    team: [
      ["aisha-mohammed", "Project Lead"],
      ["marcus-chen", "Tech Lead"],
      ["hannah-kim", "Developer"],
      ["lucas-romero", "Developer"],
    ],
    links: [
      ["GitHub", "https://github.com/hack4impact-cornell/homebase"],
      ["Slack", "https://hack4impact-cornell.slack.com/archives/homebase"],
    ],
  },
  {
    name: "StreamWatch",
    chapterId: "chapter-uiuc",
    stage: "launched",
    tagline:
      "Volunteer water quality readings, mapped and shared with the public.",
    partner: "Boneyard Creek Watershed Alliance",
    techStack: ["React", "Python", "Mapbox"],
    causeAreas: ["Environment"],
    start: "2025-01-21",
    end: "2025-12-10",
    lastUpdated: "2025-12-12",
    problem:
      "Volunteers sampled 30 sites every month, but readings were emailed in as photos of paper forms. The alliance had years of data it couldn't chart or share with the city.",
    goal: "Collect readings digitally at the creek and publish clean, downloadable data with trends for each site.",
    solution:
      "A mobile form that works offline at the creek, automatic checks for out-of-range readings, and a public map with charts per site and CSV downloads. The city's stormwater team now cites the data in its annual report.",
    photos: ["1764684540203-f1e0ff76c65a", TEAM_PHOTOS[0]],
    team: [
      ["grace-liu", "Project Lead"],
      ["noah-feldman", "Tech Lead"],
      ["olivia-martinez", "Developer"],
      ["maya-thompson", "Designer"],
    ],
    links: [
      ["GitHub", "https://github.com/hack4impact-uiuc/streamwatch"],
      ["Other", "https://data.boneyardcreek.org"],
    ],
  },
  {
    name: "MealRoute",
    chapterId: "chapter-berkeley",
    stage: "maintenance",
    tagline: "Delivery routes and driver check-ins for a senior meals program.",
    partner: "Harbor Senior Meals",
    techStack: ["Go", "React", "PostgreSQL"],
    causeAreas: ["Food Security", "Senior Services"],
    start: "2024-09-04",
    lastUpdated: "2026-10-15",
    problem:
      "Volunteer drivers deliver 250 meals every weekday from printed route sheets. When a senior didn't answer the door, staff often didn't hear about it until the next day.",
    goal: "Plan efficient routes each morning and alert staff the moment a delivery can't be completed.",
    solution:
      "Routes are optimized nightly from the day's orders, drivers follow them in a simple mobile view, and a missed delivery sends staff an immediate alert so they can call for a wellness check. Live since spring 2025 and maintained by the chapter.",
    photos: ["1683540804007-1dfffdcb4944", TEAM_PHOTOS[1]],
    team: [
      ["leo-novak", "Tech Lead"],
      ["jamal-carter", "Developer"],
      ["ruby-sato", "Business"],
    ],
    links: [
      ["GitHub", "https://github.com/hack4impact-berkeley/mealroute"],
      [
        "GoogleDrive",
        "https://drive.google.com/drive/folders/mealroute-runbook",
      ],
    ],
  },
  {
    name: "IntakeFlow",
    chapterId: "chapter-cornell",
    stage: "design",
    isDraft: true,
    tagline: "Online intake for tenants seeking free legal help.",
    partner: "Fall Creek Tenant Law Project",
    techStack: ["Next.js", "TypeScript"],
    causeAreas: ["Housing", "Legal Aid"],
    start: "2026-10-06",
    problem:
      "Tenants facing eviction can only reach the clinic by phone during business hours, and intake calls take 40 minutes.",
    goal: "Let tenants start intake online at any time and route urgent cases to an attorney the same day.",
    solution:
      "Scoping with the clinic's intake coordinator; first wireframes due in December.",
    photos: ["1642522029691-029b5a432954"],
    team: [
      ["priya-raman", "Project Lead"],
      ["sofia-alvarez", "Designer"],
    ],
    links: [],
  },
  {
    name: "ArtsAccess",
    chapterId: "chapter-uiuc",
    stage: "development",
    isDraft: true,
    tagline: "A directory of free and low-cost arts programs for families.",
    partner: "Prairie Arts Collective",
    techStack: ["React", "Node.js"],
    causeAreas: ["Arts and Culture"],
    start: "2026-08-31",
    problem:
      "Families don't know which local classes, studios and performances are free or offer scholarships.",
    goal: "One searchable calendar of arts programs, filterable by age, cost and language.",
    solution: "",
    photos: ["1632267071031-1cda764f851f"],
    team: [
      ["kevin-nguyen", "Tech Lead"],
      ["samuel-adeyemi", "Developer"],
    ],
    links: [["GitHub", "https://github.com/hack4impact-uiuc/artsaccess"]],
  },
  {
    name: "HealthBridge",
    chapterId: "chapter-berkeley",
    stage: "launched",
    isDraft: true,
    tagline: "Visit logging for community health workers doing home outreach.",
    partner: "Lakeview Community Health Partners",
    techStack: ["Swift", "Supabase"],
    causeAreas: ["Health"],
    start: "2025-08-28",
    end: "2026-05-08",
    problem:
      "Health workers recorded home visits on paper and re-typed them into the clinic's system at the end of each week.",
    goal: "Log visits on a phone in the field and sync them to the clinic automatically.",
    solution:
      "An iOS app with offline visit forms and nightly sync. Write-up in progress before publishing.",
    photos: ["1770223722037-8dc5d3dff8d3"],
    team: [
      ["jamal-carter", "Tech Lead"],
      ["mateo-silva", "Developer"],
      ["ruby-sato", "Business"],
    ],
    links: [],
  },
];

const CHAPTER_PLACES: Partial<
  Record<ChapterId, { name: string; city: string }>
> = {
  "chapter-cornell": { name: "Cornell", city: "Ithaca, NY" },
  "chapter-uiuc": { name: "UIUC", city: "Champaign, IL" },
  "chapter-berkeley": { name: "UC Berkeley", city: "Berkeley, CA" },
};

const INTERESTS = [
  "Civic tech",
  "Food access",
  "Education equity",
  "Climate",
  "Public health",
  "Housing",
  "Accessibility",
  "Youth mentorship",
];

// A short first-person-ish bio that fits the person's role and major.
function bioFor(person: Person) {
  const first = person.name.split(" ")[0];
  const chapter = CHAPTER_PLACES[person.chapterId]?.name ?? "their";
  switch (person.position) {
    case "PM":
      return `${first} runs projects for the ${chapter} chapter, turning what a nonprofit partner needs into a plan the team can ship in a semester. Studies ${person.major}.`;
    case "TL":
      return `${first} is a tech lead at ${chapter}, setting up the stack, reviewing code and making sure what ships is something a small nonprofit can keep running. ${person.major} major.`;
    case "DESIGNER":
      return `${first} designs for ${chapter} projects, from interviews with nonprofit staff to accessible, tested interfaces. Studies ${person.major}.`;
    case "BUSINESS":
      return `${first} works with nonprofit partners for the ${chapter} chapter: scoping calls, check-ins and making sure the handoff sticks. Studies ${person.major}.`;
    default:
      return `${first} builds features for ${chapter} projects and likes work where the users are people they can actually meet. ${person.major} major.`;
  }
}

async function seedPeople(db: SeedClient) {
  for (const [index, person] of PEOPLE.entries()) {
    const id = personId(person.key);
    const email = `${person.key.replace("-", ".")}@example.edu`;
    await db.user.upsert({
      where: { id },
      update: { email, role: "MEMBER", chapterId: person.chapterId },
      create: { id, email, role: "MEMBER", chapterId: person.chapterId },
    });
    const profile = {
      chapterId: person.chapterId,
      displayName: person.name,
      contactEmail: email,
      graduationYear: person.graduationYear,
      major: person.major,
      skills: person.skills,
      position: person.position,
      location: CHAPTER_PLACES[person.chapterId]?.city ?? null,
      interests: [
        INTERESTS[index % INTERESTS.length],
        INTERESTS[(index + 3) % INTERESTS.length],
      ],
      bio: bioFor(person),
      // Suffixed so the sample links can't point at a real person's account.
      linkedInUrl: `https://www.linkedin.com/in/${person.key}-h4i`,
      githubUrl:
        person.position === "DEVELOPER" || person.position === "TL"
          ? `https://github.com/${person.key}-h4i`
          : null,
      approvalStatus: "APPROVED" as const,
      directoryOptIn: true,
      adminHidden: false,
    };
    await db.member.upsert({
      where: { userId: id },
      update: profile,
      create: { ...profile, userId: id },
    });
  }
}

const slug = (name: string) => name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

const date = (value: string) => new Date(`${value}T00:00:00Z`);

export async function seedProjects(db: SeedClient) {
  await seedPeople(db);
  const members = new Map(
    (
      await db.member.findMany({
        where: { userId: { in: PEOPLE.map((p) => personId(p.key)) } },
        select: { id: true, userId: true },
      })
    ).map((member) => [member.userId, member.id])
  );
  for (const [index, project] of PROJECTS.entries()) {
    const id = `seed-archive-project-${String(index + 1).padStart(2, "0")}`;
    const lead = project.team[0][0];
    const fields = {
      name: project.name,
      chapterId: project.chapterId,
      createdBy: personId(lead),
      stage: project.stage,
      isDraft: project.isDraft ?? false,
      tagline: project.tagline,
      techStack: project.techStack,
      causeAreas: project.causeAreas,
      nonprofitPartnerName: project.partner,
      // Fictional logos generated for these partners, in public/partners/.
      nonprofitPartnerPhoto: `/partners/${slug(project.partner)}.svg`,
      startDate: date(project.start),
      endDate: project.end ? date(project.end) : null,
      lastUpdated: project.lastUpdated ? date(project.lastUpdated) : null,
      problemStatement: project.problem,
      goalStatement: project.goal,
      solutionDescription: project.solution || null,
      demoMedia: project.photos.map(photo),
    };
    const team = project.team.map(([key, role]) => ({
      userId: personId(key),
      memberId: members.get(personId(key)) ?? null,
      role,
    }));
    const links = project.links.map(([type, url]) => ({ type, url }));
    await db.project.upsert({
      where: { id },
      update: {
        ...fields,
        teamMembers: { deleteMany: {}, create: team },
        resourceLinks: { deleteMany: {}, create: links },
      },
      create: {
        id,
        ...fields,
        teamMembers: { create: team },
        resourceLinks: { create: links },
      },
    });
  }
  return PROJECTS.length;
}
