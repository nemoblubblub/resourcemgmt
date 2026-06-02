import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { formatWeek } from "@/lib/dates";
import { statusClass, statusLabel } from "@/lib/capacity";

export const dynamic = "force-dynamic";

export default async function ProjectsPage() {
  const projects = await prisma.project.findMany({
    include: { _count: { select: { allocations: true } } },
    orderBy: [{ active: "desc" }, { status: "asc" }, { projectCode: "asc" }],
  });

  return (
    <div className="stack">
      <section className="page-title">
        <div>
          <h2>Projects</h2>
          <p className="muted">Open a project to see weekly planned people, roles, and total allocation.</p>
        </div>
      </section>

      <section className="project-list">
        {projects.map((project) => (
          <Link key={project.id} href={`/projects/${project.id}`} className="project-card">
            <div className="chip-list">
              <strong>{project.projectCode}</strong>
              <span className={statusClass(project.status)}>{statusLabel(project.status)}</span>
            </div>
            <h3>{project.name}</h3>
            <p className="muted">
              {formatWeek(project.startDate)} - {formatWeek(project.endDate)}
            </p>
            <p>
              {project.projectType ?? "No type"} · {project.businessUnit ?? "No business unit"}
            </p>
            <p className="muted">{project._count.allocations} allocation rows</p>
          </Link>
        ))}
      </section>
    </div>
  );
}
