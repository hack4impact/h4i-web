import type {
  DirectoryApprovalStatus,
  DirectoryPosition,
} from "@prisma/client";
import type { SeedClient } from "./client";
import type { ChapterId } from "./chapters";

// Member Directory fixtures beyond the project teams: alumni with work history,
// and new sign-ups waiting for a National Admin, so the directory and the
// review queue both have something real-looking in them. All fictional; link
// handles are suffixed so they can't point at a real person's account.

type Job = {
  company: string;
  title: string;
  location: string;
  startYear: number;
  endYear?: number;
};

type SeedAlumni = {
  key: string;
  name: string;
  chapterId: ChapterId;
  position: DirectoryPosition;
  graduationYear: number;
  major: string;
  location: string;
  skills: string[];
  interests: string[];
  bio: string;
  jobs: Job[];
  project: string;
  years: [number, number];
};

const ALUMNI: SeedAlumni[] = [
  {
    key: "nadia-rahman",
    name: "Nadia Rahman",
    chapterId: "chapter-cornell",
    position: "PM",
    graduationYear: 2022,
    major: "Information Science",
    location: "New York, NY",
    skills: ["Product strategy", "User research", "SQL"],
    interests: ["Civic tech", "Mentoring"],
    bio: "Product manager on a city benefits team. Ran Cornell's partner pipeline for two years and still takes calls from chapter PMs scoping their first project.",
    jobs: [
      {
        company: "NYC Office of Technology",
        title: "Product Manager",
        location: "New York, NY",
        startYear: 2024,
      },
      {
        company: "Code for America",
        title: "Associate Product Manager",
        location: "Remote",
        startYear: 2022,
        endYear: 2024,
      },
    ],
    project: "Westside Resource Map",
    years: [2019, 2022],
  },
  {
    key: "tomas-herrera",
    name: "Tomás Herrera",
    chapterId: "chapter-uiuc",
    position: "TL",
    graduationYear: 2021,
    major: "Computer Science",
    location: "Chicago, IL",
    skills: ["Go", "PostgreSQL", "Kubernetes"],
    interests: ["Open source", "Food access"],
    bio: "Backend engineer working on payments infrastructure. Was tech lead for UIUC's food bank projects and happy to review architecture plans.",
    jobs: [
      {
        company: "Braintree",
        title: "Software Engineer II",
        location: "Chicago, IL",
        startYear: 2023,
      },
      {
        company: "Epic Systems",
        title: "Software Developer",
        location: "Verona, WI",
        startYear: 2021,
        endYear: 2023,
      },
    ],
    project: "Stockroom",
    years: [2018, 2021],
  },
  {
    key: "grace-okonkwo",
    name: "Grace Okonkwo",
    chapterId: "chapter-berkeley",
    position: "DESIGNER",
    graduationYear: 2023,
    major: "Cognitive Science",
    location: "San Francisco, CA",
    skills: ["Figma", "Accessibility audits", "Design systems"],
    interests: ["Accessibility", "Public health"],
    bio: "Product designer focused on accessible health tools. Led design for Berkeley's literacy and meals projects.",
    jobs: [
      {
        company: "One Medical",
        title: "Product Designer",
        location: "San Francisco, CA",
        startYear: 2023,
      },
    ],
    project: "ReadWithMe",
    years: [2020, 2023],
  },
  {
    key: "wei-zhang",
    name: "Wei Zhang",
    chapterId: "chapter-cornell",
    position: "DEVELOPER",
    graduationYear: 2023,
    major: "Computer Science",
    location: "Seattle, WA",
    skills: ["TypeScript", "React", "AWS"],
    interests: ["Education equity", "Climate"],
    bio: "Frontend engineer. Built the first version of RideReady's route view and still answers questions about it.",
    jobs: [
      {
        company: "Microsoft",
        title: "Software Engineer",
        location: "Redmond, WA",
        startYear: 2023,
      },
    ],
    project: "RideReady",
    years: [2021, 2023],
  },
  {
    key: "amara-diallo",
    name: "Amara Diallo",
    chapterId: "chapter-uiuc",
    position: "BUSINESS",
    graduationYear: 2022,
    major: "Business Administration",
    location: "Washington, DC",
    skills: ["Partnerships", "Grant writing", "Operations"],
    interests: ["Housing", "Youth mentorship"],
    bio: "Consultant to nonprofits on operations and data. Started UIUC's partner check-in process.",
    jobs: [
      {
        company: "Deloitte",
        title: "Senior Consultant, Public Sector",
        location: "Washington, DC",
        startYear: 2022,
      },
    ],
    project: "StreamWatch",
    years: [2019, 2022],
  },
  {
    key: "ben-carter",
    name: "Ben Carter",
    chapterId: "chapter-berkeley",
    position: "DEVELOPER",
    graduationYear: 2024,
    major: "Data Science",
    location: "Oakland, CA",
    skills: ["Python", "Data pipelines", "dbt"],
    interests: ["Climate", "Civic tech"],
    bio: "Data engineer at a climate nonprofit. Wrote MealRoute's nightly route planner.",
    jobs: [
      {
        company: "WattTime",
        title: "Data Engineer",
        location: "Oakland, CA",
        startYear: 2024,
      },
    ],
    project: "MealRoute",
    years: [2021, 2024],
  },
];

// New sign-ups whose profiles a National Admin hasn't reviewed yet.
const PENDING: {
  key: string;
  name: string;
  chapterId: ChapterId;
  position: DirectoryPosition;
  graduationYear: number;
  major: string;
  skills: string[];
  bio: string;
  status: DirectoryApprovalStatus;
}[] = [
  {
    key: "lena-fischer",
    name: "Lena Fischer",
    chapterId: "chapter-cornell",
    position: "DEVELOPER",
    graduationYear: 2029,
    major: "Computer Science",
    skills: ["Python", "React"],
    bio: "First-year developer, joined this fall.",
    status: "PENDING",
  },
  {
    key: "omar-haddad",
    name: "Omar Haddad",
    chapterId: "chapter-uiuc",
    position: "DESIGNER",
    graduationYear: 2028,
    major: "Industrial Design",
    skills: ["Figma", "Prototyping"],
    bio: "Designer interested in tools for food banks.",
    status: "PENDING",
  },
  {
    key: "sofia-lindqvist",
    name: "Sofia Lindqvist",
    chapterId: "chapter-berkeley",
    position: "PM",
    graduationYear: 2028,
    major: "Public Policy",
    skills: ["Research", "Facilitation"],
    bio: "Joining the Berkeley chapter as a project manager this spring.",
    status: "PENDING",
  },
];

const userId = (key: string) => `seed-directory-person-${key}`;
const email = (key: string) => `${key.replace("-", ".")}@example.edu`;
const handle = (key: string) => `${key}-h4i`;

export async function seedDirectory(db: SeedClient) {
  for (const person of ALUMNI) {
    const id = userId(person.key);
    await db.user.upsert({
      where: { id },
      update: { email: email(person.key), chapterId: person.chapterId },
      create: {
        id,
        email: email(person.key),
        role: "MEMBER",
        chapterId: person.chapterId,
      },
    });
    const fields = {
      chapterId: person.chapterId,
      displayName: person.name,
      contactEmail: email(person.key),
      linkedInUrl: `https://www.linkedin.com/in/${handle(person.key)}`,
      githubUrl:
        person.position === "DEVELOPER" || person.position === "TL"
          ? `https://github.com/${handle(person.key)}`
          : null,
      graduationYear: person.graduationYear,
      major: person.major,
      location: person.location,
      skills: person.skills,
      interests: person.interests,
      bio: person.bio,
      position: person.position,
      approvalStatus: "APPROVED" as const,
      directoryOptIn: true,
      adminHidden: false,
    };
    const history = {
      jobExperiences: {
        create: person.jobs.map((job) => ({
          ...job,
          endYear: job.endYear ?? null,
          isCurrent: job.endYear === undefined,
        })),
      },
      hackInvolvements: {
        create: [
          {
            chapterId: person.chapterId,
            position: person.position,
            projectName: person.project,
            startYear: person.years[0],
            endYear: person.years[1],
          },
        ],
      },
    };
    await db.alumni.upsert({
      where: { userId: id },
      update: {
        ...fields,
        jobExperiences: { deleteMany: {}, ...history.jobExperiences },
        hackInvolvements: { deleteMany: {}, ...history.hackInvolvements },
      },
      create: { ...fields, ...history, userId: id },
    });
  }

  for (const person of PENDING) {
    const id = userId(person.key);
    await db.user.upsert({
      where: { id },
      update: { email: email(person.key), chapterId: person.chapterId },
      create: {
        id,
        email: email(person.key),
        role: "MEMBER",
        chapterId: person.chapterId,
      },
    });
    const fields = {
      chapterId: person.chapterId,
      displayName: person.name,
      contactEmail: email(person.key),
      graduationYear: person.graduationYear,
      major: person.major,
      skills: person.skills,
      bio: person.bio,
      position: person.position,
      // Cleared on rerun so edits made while trying the review flow reset.
      location: null,
      linkedInUrl: null,
      approvalStatus: person.status,
      // Self-created profiles start opted out; these owners already chose to
      // be listed once approved.
      directoryOptIn: true,
      adminHidden: false,
    };
    await db.member.upsert({
      where: { userId: id },
      update: fields,
      create: { ...fields, userId: id },
    });
  }

  return { alumni: ALUMNI.length, pending: PENDING.length };
}
