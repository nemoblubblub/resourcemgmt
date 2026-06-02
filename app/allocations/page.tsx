import Link from "next/link";
import { createAllocation, deleteAllocation, updateAllocation } from "@/app/actions";
import { prisma } from "@/lib/prisma";
import { percent, statusClass, statusLabel } from "@/lib/capacity";
import { formatWeek, parseWeekParam, toDateInputValue } from "@/lib/dates";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams?: Promise<{ week?: string }>;
};

export default async function AllocationsPage({ searchParams }: PageProps) {
  const params = searchParams ? await searchParams : {};
  const week = parseWeekParam(params.week);
  const weekValue = toDateInputValue(week);

  const [people, projects, roles, allocations] = await Promise.all([
    prisma.person.findMany({ where: { active: true }, orderBy: { name: "asc" } }),
    prisma.project.findMany({ where: { active: true }, orderBy: [{ status: "asc" }, { projectCode: "asc" }] }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
    prisma.allocation.findMany({
      where: { weekStartDate: week },
      include: { person: true, project: true, role: true },
      orderBy: [{ personId: "asc" }, { projectId: "asc" }],
    }),
  ]);

  const totalPlanned = allocations.reduce((sum, allocation) => sum + allocation.allocationPercent, 0);

  return (
    <div className="stack">
      <section className="page-title">
        <div>
          <h2>Allocation planning</h2>
          <p className="muted">Fast add/edit/delete for week starting {formatWeek(week)}.</p>
        </div>
        <Link className="button secondary" href={`/?week=${weekValue}`}>
          Back to dashboard
        </Link>
      </section>

      <form className="card toolbar" action="/allocations" method="get">
        <label className="field">
          Planning week
          <input type="date" name="week" defaultValue={weekValue} />
        </label>
        <button type="submit">Show allocations</button>
      </form>

      <section className="card">
        <h3>Add allocation</h3>
        <form action={createAllocation} className="form-grid">
          <input type="hidden" name="weekStartDate" value={weekValue} />
          <label className="field">
            Person
            <select name="personId" required>
              {people.map((person) => (
                <option key={person.id} value={person.id}>
                  {person.name} ({person.workloadPercent}%)
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Project
            <select name="projectId" required>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.projectCode} - {project.name} ({statusLabel(project.status)})
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Role
            <select name="roleId" required>
              {roles.map((role) => (
                <option key={role.id} value={role.id}>
                  {role.name}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            Allocation %
            <input type="number" name="allocationPercent" min="0" max="200" step="5" defaultValue="20" required />
          </label>
          <label className="field">
            Comment
            <input name="comment" placeholder="Optional" />
          </label>
          <button type="submit">Add</button>
        </form>
      </section>

      <section className="card">
        <div className="page-title">
          <div>
            <h3>Existing allocations</h3>
            <p className="muted">
              {allocations.length} rows, {percent(totalPlanned)} total planned allocation.
            </p>
          </div>
        </div>

        {allocations.length === 0 ? (
          <p className="muted">No allocations for this week yet.</p>
        ) : (
          <div>
            {allocations.map((allocation) => (
              <div key={allocation.id} className="allocation-row">
                <form id={`update-${allocation.id}`} action={updateAllocation} className="allocation-row" style={{ display: "contents" }}>
                  <input type="hidden" name="id" value={allocation.id} />
                  <label className="field">
                    Person
                    <select name="personId" defaultValue={allocation.personId} required>
                      {people.map((person) => (
                        <option key={person.id} value={person.id}>
                          {person.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Project
                    <select name="projectId" defaultValue={allocation.projectId} required>
                      {projects.map((project) => (
                        <option key={project.id} value={project.id}>
                          {project.projectCode} - {project.name}
                        </option>
                      ))}
                    </select>
                    <span className={statusClass(allocation.project.status)}>{statusLabel(allocation.project.status)}</span>
                  </label>
                  <label className="field">
                    Role
                    <select name="roleId" defaultValue={allocation.roleId} required>
                      {roles.map((role) => (
                        <option key={role.id} value={role.id}>
                          {role.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="field">
                    Week
                    <input type="date" name="weekStartDate" defaultValue={weekValue} required />
                  </label>
                  <label className="field">
                    Allocation %
                    <input
                      type="number"
                      name="allocationPercent"
                      min="0"
                      max="200"
                      step="5"
                      defaultValue={allocation.allocationPercent}
                      required
                    />
                  </label>
                  <label className="field">
                    Comment
                    <input name="comment" defaultValue={allocation.comment ?? ""} />
                  </label>
                </form>
                <div className="row-actions">
                  <button type="submit" form={`update-${allocation.id}`}>
                    Save
                  </button>
                  <form action={deleteAllocation}>
                    <input type="hidden" name="id" value={allocation.id} />
                    <input type="hidden" name="weekStartDate" value={weekValue} />
                    <button type="submit" className="danger">
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
