import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { capacityStatus, percent, statusClass, statusLabel } from "@/lib/capacity";
import { addWeeks, formatWeek, parseWeekParam, toDateInputValue } from "@/lib/dates";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams?: Promise<{ week?: string }>;
};

export default async function Dashboard({ searchParams }: PageProps) {
  const params = searchParams ? await searchParams : {};
  const week = parseWeekParam(params.week);
  const weekValue = toDateInputValue(week);

  const [people, allocations, adjustments] = await Promise.all([
    prisma.person.findMany({
      where: { active: true },
      include: { roles: { include: { role: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.allocation.findMany({
      where: { weekStartDate: week },
      include: { project: true, role: true },
    }),
    prisma.capacityAdjustment.findMany({ where: { weekStartDate: week } }),
  ]);

  const allocationsByPerson = new Map<number, typeof allocations>();
  for (const allocation of allocations) {
    allocationsByPerson.set(allocation.personId, [
      ...(allocationsByPerson.get(allocation.personId) ?? []),
      allocation,
    ]);
  }

  const reductionsByPerson = new Map<number, number>();
  for (const adjustment of adjustments) {
    reductionsByPerson.set(
      adjustment.personId,
      (reductionsByPerson.get(adjustment.personId) ?? 0) + adjustment.reductionPercent,
    );
  }

  const rows = people.map((person) => {
    const personAllocations = allocationsByPerson.get(person.id) ?? [];
    const planned = personAllocations.reduce((sum, allocation) => sum + allocation.allocationPercent, 0);
    const reductions = reductionsByPerson.get(person.id) ?? 0;
    const effectiveCapacity = Math.max(0, person.workloadPercent - reductions);
    const available = effectiveCapacity - planned;
    return {
      person,
      personAllocations,
      planned,
      reductions,
      effectiveCapacity,
      available,
      status: capacityStatus(planned, effectiveCapacity),
    };
  });

  const overloaded = rows.filter((row) => row.status === "overloaded").length;
  const underused = rows.filter((row) => row.available >= 30).length;
  const plannedTotal = rows.reduce((sum, row) => sum + row.planned, 0);
  const capacityTotal = rows.reduce((sum, row) => sum + row.effectiveCapacity, 0);

  return (
    <div className="stack">
      <section className="page-title">
        <div>
          <h2>Company weekly capacity</h2>
          <p className="muted">
            Selected week starts {formatWeek(week)}. Dates are normalized to Monday for planning.
          </p>
        </div>
        <Link className="button" href={`/allocations?week=${weekValue}`}>
          Update allocations
        </Link>
      </section>

      <form className="card toolbar" action="/" method="get">
        <label className="field">
          Week
          <input type="date" name="week" defaultValue={weekValue} />
        </label>
        <button type="submit">Show week</button>
        <Link className="button secondary" href={`/?week=${toDateInputValue(addWeeks(week, 1))}`}>
          Next week
        </Link>
      </form>

      <section className="metrics-grid" aria-label="Weekly summary">
        <div className="metric">
          <span className="muted">Effective capacity</span>
          <strong>{percent(capacityTotal)}</strong>
        </div>
        <div className="metric">
          <span className="muted">Planned allocation</span>
          <strong>{percent(plannedTotal)}</strong>
        </div>
        <div className="metric">
          <span className="muted">Overloaded people</span>
          <strong className={overloaded > 0 ? "negative" : "positive"}>{overloaded}</strong>
        </div>
        <div className="metric">
          <span className="muted">30%+ free capacity</span>
          <strong>{underused}</strong>
        </div>
      </section>

      <section className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Person</th>
              <th>Workload</th>
              <th>Planned</th>
              <th>Reductions</th>
              <th>Free / over</th>
              <th>Indicator</th>
              <th>Projects this week</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.person.id} className={row.status}>
                <td>
                  <strong>{row.person.name}</strong>
                  <br />
                  <span className="muted">
                    {row.person.roles.map((personRole) => personRole.role.name).join(", ")}
                  </span>
                </td>
                <td>{percent(row.person.workloadPercent)}</td>
                <td>{percent(row.planned)}</td>
                <td>{row.reductions > 0 ? `-${percent(row.reductions)}` : "-"}</td>
                <td className={row.available < 0 ? "negative" : "positive"}>{percent(row.available)}</td>
                <td>
                  {row.status === "overloaded" ? (
                    <span className="badge badge-danger">Overloaded</span>
                  ) : row.status === "tight" ? (
                    <span className="badge warning">Tight</span>
                  ) : (
                    <span className="badge badge-good">Available</span>
                  )}
                </td>
                <td>
                  {row.personAllocations.length === 0 ? (
                    <span className="muted">No planned work</span>
                  ) : (
                    <div className="chip-list">
                      {row.personAllocations.map((allocation) => (
                        <span
                          key={allocation.id}
                          className={`project-chip ${allocation.project.status === "POTENTIAL" ? "potential" : ""}`}
                        >
                          <strong>{allocation.project.projectCode}</strong>
                          {allocation.role.name} {percent(allocation.allocationPercent)}
                          <span className={statusClass(allocation.project.status)}>
                            {statusLabel(allocation.project.status)}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
