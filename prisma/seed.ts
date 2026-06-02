import "dotenv/config";
import { PrismaBetterSqlite3 } from "@prisma/adapter-better-sqlite3";
import { PrismaClient, ProjectStatus } from "../src/generated/prisma/client";

const adapter = new PrismaBetterSqlite3({ url: process.env.DATABASE_URL ?? "file:./dev.db" });
const prisma = new PrismaClient({ adapter });

type RoleName = "PL" | "Architect" | "Zeichner" | "PAM";

function utcDate(value: string) {
  return new Date(`${value}T00:00:00.000Z`);
}

function addWeeks(date: Date, weeks: number) {
  const next = new Date(date);
  next.setUTCDate(next.getUTCDate() + weeks * 7);
  return next;
}

async function main() {
  await prisma.capacityAdjustment.deleteMany();
  await prisma.allocation.deleteMany();
  await prisma.personRole.deleteMany();
  await prisma.project.deleteMany();
  await prisma.person.deleteMany();
  await prisma.role.deleteMany();

  const roleRecords = await Promise.all(
    (["PL", "Architect", "Zeichner", "PAM"] as RoleName[]).map((name) =>
      prisma.role.create({ data: { name } }),
    ),
  );
  const roles = Object.fromEntries(roleRecords.map((role) => [role.name, role]));

  const peopleInput: Array<{
    name: string;
    email: string;
    workloadPercent: number;
    roles: RoleName[];
    primary: RoleName;
  }> = [
    { name: "Anna Keller", email: "anna.keller@example.com", workloadPercent: 100, roles: ["PL", "Architect"], primary: "PL" },
    { name: "Markus Vogel", email: "markus.vogel@example.com", workloadPercent: 80, roles: ["PL", "PAM"], primary: "PL" },
    { name: "Sofia Meier", email: "sofia.meier@example.com", workloadPercent: 100, roles: ["Architect", "PL"], primary: "Architect" },
    { name: "Jonas Schneider", email: "jonas.schneider@example.com", workloadPercent: 100, roles: ["Zeichner"], primary: "Zeichner" },
    { name: "Lea Hoffmann", email: "lea.hoffmann@example.com", workloadPercent: 60, roles: ["PAM", "PL"], primary: "PAM" },
    { name: "David Baumann", email: "david.baumann@example.com", workloadPercent: 100, roles: ["Architect"], primary: "Architect" },
    { name: "Nina Fischer", email: "nina.fischer@example.com", workloadPercent: 80, roles: ["Zeichner", "Architect"], primary: "Zeichner" },
    { name: "Tim Weber", email: "tim.weber@example.com", workloadPercent: 100, roles: ["Zeichner"], primary: "Zeichner" },
    { name: "Elena Rossi", email: "elena.rossi@example.com", workloadPercent: 100, roles: ["PAM", "Architect"], primary: "PAM" },
    { name: "Felix Mueller", email: "felix.mueller@example.com", workloadPercent: 80, roles: ["Architect"], primary: "Architect" },
    { name: "Lara Schmid", email: "lara.schmid@example.com", workloadPercent: 100, roles: ["PL", "PAM"], primary: "PL" },
    { name: "Noah Wagner", email: "noah.wagner@example.com", workloadPercent: 60, roles: ["Zeichner"], primary: "Zeichner" },
    { name: "Mia Huber", email: "mia.huber@example.com", workloadPercent: 100, roles: ["Architect", "Zeichner"], primary: "Architect" },
    { name: "Ben Steiner", email: "ben.steiner@example.com", workloadPercent: 100, roles: ["PAM"], primary: "PAM" },
    { name: "Clara Meier", email: "clara.meier@example.com", workloadPercent: 80, roles: ["PL"], primary: "PL" },
    { name: "Simon Frei", email: "simon.frei@example.com", workloadPercent: 100, roles: ["Architect"], primary: "Architect" },
    { name: "Julia Graf", email: "julia.graf@example.com", workloadPercent: 60, roles: ["Zeichner", "PAM"], primary: "Zeichner" },
    { name: "Marco Lang", email: "marco.lang@example.com", workloadPercent: 100, roles: ["PL", "Architect"], primary: "PL" },
    { name: "Paula Roth", email: "paula.roth@example.com", workloadPercent: 80, roles: ["Zeichner"], primary: "Zeichner" },
    { name: "Eric Zimmer", email: "eric.zimmer@example.com", workloadPercent: 100, roles: ["Architect", "PAM"], primary: "Architect" },
  ];

  const people = new Map<string, Awaited<ReturnType<typeof prisma.person.create>>>();
  for (const personInput of peopleInput) {
    const person = await prisma.person.create({
      data: {
        name: personInput.name,
        email: personInput.email,
        workloadPercent: personInput.workloadPercent,
        active: true,
        roles: {
          create: personInput.roles.map((roleName) => ({
            roleId: roles[roleName].id,
            primaryRole: roleName === personInput.primary,
          })),
        },
      },
    });
    people.set(person.name, person);
  }

  const projectsInput = [
    ["1001", "City Center Renovation", ProjectStatus.CONFIRMED, "2026-06-01", "2026-11-30", "Renovation", "Architecture"],
    ["1002", "Lakeside Apartments", ProjectStatus.CONFIRMED, "2026-06-01", "2027-02-28", "Residential", "Real Estate"],
    ["1003", "Warehouse Conversion", ProjectStatus.CONFIRMED, "2026-06-08", "2026-12-15", "Conversion", "Construction Mgmt"],
    ["1004", "Retail Fit-Out North", ProjectStatus.CONFIRMED, "2026-06-15", "2026-09-30", "Fit-Out", "Construction Mgmt"],
    ["1005", "School Extension", ProjectStatus.CONFIRMED, "2026-07-01", "2027-04-30", "Public", "Architecture"],
    ["1006", "Office Tower Feasibility", ProjectStatus.POTENTIAL, "2026-07-06", "2026-10-31", "Feasibility", "Real Estate"],
    ["1007", "Hotel Concept Study", ProjectStatus.POTENTIAL, "2026-08-03", "2026-12-31", "Hospitality", "Architecture"],
    ["1008", "Logistics Hub Tender", ProjectStatus.POTENTIAL, "2026-06-22", "2026-09-15", "Tender", "Construction Mgmt"],
    ["1009", "Clinic Refurbishment", ProjectStatus.ON_HOLD, "2026-06-01", "2026-10-30", "Healthcare", "Architecture"],
    ["1010", "Villa Hillside", ProjectStatus.CONFIRMED, "2026-06-01", "2026-08-31", "Residential", "Architecture"],
    ["1011", "Campus Masterplan", ProjectStatus.CONFIRMED, "2026-07-13", "2027-06-30", "Masterplan", "Real Estate"],
    ["1012", "Mixed-Use Block", ProjectStatus.CONFIRMED, "2026-06-29", "2027-03-31", "Mixed Use", "Architecture"],
    ["1013", "Data Center Permit", ProjectStatus.POTENTIAL, "2026-09-07", "2027-01-31", "Permit", "Construction Mgmt"],
    ["1014", "Completed Museum Handover", ProjectStatus.COMPLETED, "2026-01-05", "2026-06-05", "Culture", "Architecture"],
  ] as const;

  const projects = new Map<string, Awaited<ReturnType<typeof prisma.project.create>>>();
  for (const [projectCode, name, status, startDate, endDate, projectType, businessUnit] of projectsInput) {
    const project = await prisma.project.create({
      data: {
        projectCode,
        name,
        status,
        startDate: utcDate(startDate),
        endDate: utcDate(endDate),
        projectType,
        businessUnit,
        active: status !== ProjectStatus.COMPLETED,
      },
    });
    projects.set(projectCode, project);
  }

  const week0 = utcDate("2026-06-01");
  const recurringPlans = [
    ["Anna Keller", "1001", "PL", 30],
    ["Sofia Meier", "1001", "Architect", 40],
    ["Jonas Schneider", "1001", "Zeichner", 50],
    ["Elena Rossi", "1001", "PAM", 20],
    ["Markus Vogel", "1002", "PL", 20],
    ["David Baumann", "1002", "Architect", 50],
    ["Nina Fischer", "1002", "Zeichner", 40],
    ["Ben Steiner", "1002", "PAM", 10],
    ["Lara Schmid", "1003", "PL", 25],
    ["Felix Mueller", "1003", "Architect", 40],
    ["Tim Weber", "1003", "Zeichner", 60],
    ["Clara Meier", "1004", "PL", 30],
    ["Mia Huber", "1004", "Architect", 35],
    ["Paula Roth", "1004", "Zeichner", 45],
    ["Lea Hoffmann", "1010", "PAM", 20],
  ] as const;

  const allocations: Array<{
    person: string;
    project: string;
    role: RoleName;
    week: Date;
    allocationPercent: number;
    comment?: string;
  }> = [];

  for (let weekIndex = 0; weekIndex < 14; weekIndex++) {
    for (const [person, project, role, allocationPercent] of recurringPlans) {
      // Keep the sample data broad but not perfectly uniform.
      if ((project === "1004" || project === "1010") && weekIndex > 8) continue;
      if (project === "1003" && weekIndex < 1) continue;
      allocations.push({ person, project, role, week: addWeeks(week0, weekIndex), allocationPercent });
    }
  }

  const extraPlans = [
    ["Anna Keller", "1005", "PL", 60, 2, "Deliberate overload for management review"],
    ["Anna Keller", "1006", "Architect", 30, 2, "Potential project pressure"],
    ["Jonas Schneider", "1008", "Zeichner", 70, 3, "Tender drawings"],
    ["Markus Vogel", "1007", "PAM", 50, 4, "Potential hotel concept"],
    ["Nina Fischer", "1005", "Architect", 50, 5, "Cross-role support"],
    ["Noah Wagner", "1008", "Zeichner", 60, 5, "Part-time overload example"],
    ["Marco Lang", "1011", "PL", 40, 6, "Masterplan kickoff"],
    ["Simon Frei", "1011", "Architect", 60, 6, "Masterplan concept"],
    ["Julia Graf", "1012", "Zeichner", 50, 7, "Mixed-use drawings"],
    ["Eric Zimmer", "1012", "Architect", 55, 7, "Design package"],
    ["Clara Meier", "1013", "PL", 30, 10, "Potential permit project"],
    ["Marco Lang", "1013", "Architect", 50, 10, "Potential data center"],
    ["Lea Hoffmann", "1005", "PL", 25, 11, "School coordination"],
    ["Paula Roth", "1012", "Zeichner", 50, 11, "Permit drawings"],
    ["Eric Zimmer", "1007", "PAM", 30, 12, "Potential project management"],
    ["David Baumann", "1006", "Architect", 40, 12, "Feasibility closeout"],
  ] as const;

  for (const [person, project, role, allocationPercent, weekIndex, comment] of extraPlans) {
    allocations.push({ person, project, role, week: addWeeks(week0, weekIndex), allocationPercent, comment });
  }

  for (const allocation of allocations) {
    await prisma.allocation.create({
      data: {
        personId: people.get(allocation.person)!.id,
        projectId: projects.get(allocation.project)!.id,
        roleId: roles[allocation.role].id,
        weekStartDate: allocation.week,
        allocationPercent: allocation.allocationPercent,
        comment: allocation.comment,
      },
    });
  }

  const adjustments = [
    ["Felix Mueller", 2, 20, "Holiday"],
    ["Lea Hoffmann", 3, 20, "Training"],
    ["Markus Vogel", 4, 40, "Vacation"],
    ["Noah Wagner", 5, 20, "Care leave"],
    ["Julia Graf", 7, 20, "School"],
    ["Anna Keller", 9, 20, "Management offsite"],
    ["Ben Steiner", 9, 40, "Vacation"],
    ["Mia Huber", 12, 20, "Workshop"],
  ] as const;

  for (const [person, weekIndex, reductionPercent, reason] of adjustments) {
    await prisma.capacityAdjustment.create({
      data: {
        personId: people.get(person)!.id,
        weekStartDate: addWeeks(week0, weekIndex),
        reductionPercent,
        reason,
      },
    });
  }

  console.log(`Seeded ${people.size} people, ${roleRecords.length} roles, ${projects.size} projects, ${allocations.length} allocations.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
