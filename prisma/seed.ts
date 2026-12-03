// Development seed: `pnpm db:seed`. One module per feature under prisma/seed/,
// each idempotent so the seed can be re-run after a migration.
import { createSeedClient } from "./seed/client";
import { seedChapters } from "./seed/chapters";
import { SEED_PASSWORD, SEED_USERS, seedUsers } from "./seed/users";
import { seedDirectory } from "./seed/directory";
import { seedProjects } from "./seed/projects";
import { seedSourcedProjects } from "./seed/sourced-projects";

const db = createSeedClient();

async function main() {
  const chapters = await seedChapters(db);
  const users = await seedUsers(db);
  const sourced = await seedSourcedProjects(db);
  const projects = await seedProjects(db);
  const directory = await seedDirectory(db);

  console.log(`Seeded ${chapters} chapters and ${users} users.`);
  console.log(
    `Project archive: ${projects} projects (12 published, 3 drafts) and their teams.`
  );
  console.log(
    `Member Directory: ${directory.alumni} alumni and ${directory.pending} profiles awaiting review, plus the project teams.`
  );
  console.log(
    `Sourced Project Exchange: ${sourced.listings} listings, ` +
      `${sourced.claims} claims, ${sourced.links} links.`
  );
  console.log(`Password for every seed account: ${SEED_PASSWORD}`);
  for (const u of SEED_USERS) {
    console.log(
      `  ${u.role.padEnd(14)} ${u.email.padEnd(36)} ${u.chapterId ?? "-"}`
    );
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
