import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { csvEscape, statusLabel } from "@/lib/capacity";
import { addWeeks, parseWeekParam, toDateInputValue } from "@/lib/dates";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const from = parseWeekParam(request.nextUrl.searchParams.get("from"));
  const to = parseWeekParam(request.nextUrl.searchParams.get("to") ?? toDateInputValue(addWeeks(from, 52)));
  const exportTimestamp = new Date().toISOString();

  const allocations = await prisma.allocation.findMany({
    where: { weekStartDate: { gte: from, lte: to } },
    include: { person: true, project: true, role: true },
    orderBy: [{ weekStartDate: "asc" }, { personId: "asc" }, { projectId: "asc" }],
  });

  const header = [
    "personId",
    "personName",
    "projectId",
    "projectCode",
    "projectName",
    "projectStatus",
    "role",
    "weekStartDate",
    "allocationPercent",
    "personWorkloadPercent",
    "exportTimestamp",
  ];

  const rows = allocations.map((allocation) => [
    allocation.personId,
    allocation.person.name,
    allocation.projectId,
    allocation.project.projectCode,
    allocation.project.name,
    statusLabel(allocation.project.status),
    allocation.role.name,
    toDateInputValue(allocation.weekStartDate),
    allocation.allocationPercent,
    allocation.person.workloadPercent,
    exportTimestamp,
  ]);

  const csv = [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n");

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="allocations-${toDateInputValue(from)}-to-${toDateInputValue(to)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
