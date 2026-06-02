import { prisma } from "@/lib/prisma";
import { capacityStatus, percent } from "@/lib/capacity";
import { addWeeks, formatWeek, listWeeks, parseWeekParam, toDateInputValue } from "@/lib/dates";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams?: Promise<{ start?: string; weeks?: string }>;
};

function key(id: number, week: Date) {
  return `${id}:${toDateInputValue(week)}`;
}

export default async function RoleCapacityPage({ searchParams }: PageProps) {
  const params = searchParams ? await searchParams : {};
  const start = parseWeekParam(params.start);
  const weeksCount = Math.min(Math.max(Number(params.weeks) || 12, 1), 52);
  const weeks = listWeeks(start, weeksCount);
  const end = addWeeks(start, weeksCount - 1);

  const [roles, people, allocations, adjustments] = await Promise.all([
    prisma.role.findMany({ orderBy: { name: "asc" } }),
    prisma.person.findMany({ where: { active: true }, include: { roles: true }, orderBy: { name: "asc" } }),
    prisma.allocation.findMany({ where: { weekStartDate: { gte: start, lte: end } } }),
    prisma.capacityAdjustment.findMany({ where: { weekStartDate: { gte: start, lte: end } } }),
  ]);

  const reductionsByPersonWeek = new Map<string, number>();
  for (const adjustment of adjustments) {
    reductionsByPersonWeek.set(
      key(adjustment.personId, adjustment.weekStartDate),
      (reductionsByPersonWeek.get(key(adjustment.personId, adjustment.weekStartDate)) ?? 0) + adjustment.reductionPercent,
    );
  }

  const plannedByRoleWeek = new Map<string, number>();
  for (const allocation of allocations) {
    plannedByRoleWeek.set(
      key(allocation.roleId, allocation.weekStartDate),
      (plannedByRoleWeek.get(key(allocation.roleId, allocation.weekStartDate)) ?? 0) + allocation.allocationPercent,
    );
  }

  const rows = roles.flatMap((role) => {
    const rolePeople = people.filter((person) => person.roles.some((personRole) => personRole.roleId === role.id));
    return weeks.map((week) => {
      const totalCapacity = rolePeople.reduce((sum, person) => {
        const reduction = reductionsByPersonWeek.get(key(person.id, week)) ?? 0;
        return sum + Math.max(0, person.workloadPercent - reduction);
      }, 0);
      const planned = plannedByRoleWeek.get(key(role.id, week)) ?? 0;
      const remaining = totalCapacity - planned;
      return { role, week, peopleCount: rolePeople.length, totalCapacity, planned, remaining };
    });
  });

  return (
    <div className="stack">
      <section className="page-title">
        <div>
          <h2>Role capacity</h2>
          <p className="muted">
            Approximation: active people assigned to a role contribute workload capacity to that role. Existing allocations using that role are subtracted by week.
          </p>
        </div>
      </section>

      <form className="card toolbar" action="/role-capacity" method="get">
        <label className="field">
          Start week
          <input type="date" name="start" defaultValue={toDateInputValue(start)} />
        </label>
        <label className="field">
          Weeks to show (max 52)
          <input type="number" name="weeks" min="1" max="52" defaultValue={weeksCount} />
        </label>
        <button type="submit">Calculate</button>
      </form>

      <section className="card table-wrap">
        <table>
          <thead>
            <tr>
              <th>Role</th>
              <th>Week</th>
              <th>People with role</th>
              <th>Total role capacity</th>
              <th>Planned role allocation</th>
              <th>Remaining capacity</th>
              <th>Indicator</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const status = capacityStatus(row.planned, row.totalCapacity);
              return (
                <tr key={`${row.role.id}-${toDateInputValue(row.week)}`} className={status}>
                  <td><strong>{row.role.name}</strong></td>
                  <td>{formatWeek(row.week)}</td>
                  <td>{row.peopleCount}</td>
                  <td>{percent(row.totalCapacity)}</td>
                  <td>{percent(row.planned)}</td>
                  <td className={row.remaining < 0 ? "negative" : "positive"}>{percent(row.remaining)}</td>
                  <td>
                    {row.remaining < 0 ? (
                      <span className="badge badge-danger">Bottleneck</span>
                    ) : row.remaining <= 20 ? (
                      <span className="badge warning">Tight</span>
                    ) : (
                      <span className="badge badge-good">OK</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
