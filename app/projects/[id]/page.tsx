import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { percent, statusClass, statusLabel } from "@/lib/capacity";
import { formatWeek, toDateInputValue } from "@/lib/dates";

export const dynamic = "force-dynamic";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function ProjectDetailPage({ params }: PageProps) {
  const { id } = await params;
  const projectId = Number(id);
  if (!Number.isInteger(projectId)) notFound();

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: {
      allocations: {
        include: { person: true, role: true },
        orderBy: [{ weekStartDate: "asc" }, { personId: "asc" }],
      },
    },
  });

  if (!project) notFound();

  const rolesUsed = Array.from(new Set(project.allocations.map((allocation) => allocation.role.name))).sort();
  const weeklyTotals = new Map<string, number>();
  for (const allocation of project.allocations) {
    const week = toDateInputValue(allocation.weekStartDate);
    weeklyTotals.set(week, (weeklyTotals.get(week) ?? 0) + allocation.allocationPercent);
  }

  return (
    <div className="stack">
      <section className="page-title">
        <div>
          <div className="chip-list">
            <span className="badge">{project.projectCode}</span>
            <span className={statusClass(project.status)}>{statusLabel(project.status)}</span>
          </div>
          <h2>{project.name}</h2>
          <p className="muted">
            {formatWeek(project.startDate)} - {formatWeek(project.endDate)} · {project.projectType ?? "No type"} · {project.businessUnit ?? "No business unit"}
          </p>
        </div>
        <Link className="button secondary" href="/projects">
          All projects
        </Link>
      </section>

      <section className="metrics-grid">
        <div className="metric">
          <span className="muted">Allocation rows</span>
          <strong>{project.allocations.length}</strong>
        </div>
        <div className="metric">
          <span className="muted">Weeks planned</span>
          <strong>{weeklyTotals.size}</strong>
        </div>
        <div className="metric">
          <span className="muted">Roles used</span>
          <strong>{rolesUsed.length}</strong>
          <span className="muted">{rolesUsed.join(", ") || "None"}</span>
        </div>
      </section>

      <section className="card table-wrap">
        <h3>Planned people by week</h3>
        {project.allocations.length === 0 ? (
          <p className="muted">No allocations planned yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Week</th>
                <th>Person</th>
                <th>Role</th>
                <th>Allocation</th>
                <th>Week total</th>
                <th>Comment</th>
              </tr>
            </thead>
            <tbody>
              {project.allocations.map((allocation) => {
                const week = toDateInputValue(allocation.weekStartDate);
                return (
                  <tr key={allocation.id}>
                    <td>{formatWeek(allocation.weekStartDate)}</td>
                    <td>{allocation.person.name}</td>
                    <td>{allocation.role.name}</td>
                    <td>{percent(allocation.allocationPercent)}</td>
                    <td>{percent(weeklyTotals.get(week) ?? 0)}</td>
                    <td>{allocation.comment ?? <span className="muted">-</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
