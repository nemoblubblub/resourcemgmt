import { prisma } from "@/lib/prisma";
import { percent } from "@/lib/capacity";
import { formatWeek, parseWeekParam, toDateInputValue, weeksBetween } from "@/lib/dates";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams?: Promise<{
    name?: string;
    start?: string;
    end?: string;
    pl?: string;
    architect?: string;
    zeichner?: string;
    pam?: string;
  }>;
};

function key(id: number, week: Date) {
  return `${id}:${toDateInputValue(week)}`;
}

function demandValue(value?: string) {
  const parsed = Number(value ?? 0);
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0;
}

export default async function IncomingProjectPage({ searchParams }: PageProps) {
  const params = searchParams ? await searchParams : {};
  const start = parseWeekParam(params.start);
  const end = parseWeekParam(params.end ?? params.start);
  const weeks = weeksBetween(start, end, 53);
  const hasSimulation = Boolean(params.start && params.end);

  const roleDemands: Record<string, number> = {
    PL: demandValue(params.pl),
    Architect: demandValue(params.architect),
    Zeichner: demandValue(params.zeichner),
    PAM: demandValue(params.pam),
  };

  const [roles, people, allocations, adjustments] = await Promise.all([
    prisma.role.findMany({ orderBy: { name: "asc" } }),
    prisma.person.findMany({ where: { active: true }, include: { roles: true }, orderBy: { name: "asc" } }),
    hasSimulation && weeks.length > 0
      ? prisma.allocation.findMany({ where: { weekStartDate: { gte: weeks[0], lte: weeks[weeks.length - 1] } } })
      : Promise.resolve([]),
    hasSimulation && weeks.length > 0
      ? prisma.capacityAdjustment.findMany({ where: { weekStartDate: { gte: weeks[0], lte: weeks[weeks.length - 1] } } })
      : Promise.resolve([]),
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

  const resultRows = hasSimulation
    ? roles.flatMap((role) => {
        const rolePeople = people.filter((person) => person.roles.some((personRole) => personRole.roleId === role.id));
        const required = roleDemands[role.name] ?? 0;
        return weeks.map((week) => {
          const totalCapacity = rolePeople.reduce((sum, person) => {
            const reduction = reductionsByPersonWeek.get(key(person.id, week)) ?? 0;
            return sum + Math.max(0, person.workloadPercent - reduction);
          }, 0);
          const existingPlanned = plannedByRoleWeek.get(key(role.id, week)) ?? 0;
          const remainingBefore = totalCapacity - existingPlanned;
          const remainingAfter = remainingBefore - required;
          return { role, week, totalCapacity, existingPlanned, required, remainingBefore, remainingAfter };
        });
      })
    : [];

  const bottlenecks = resultRows.filter((row) => row.remainingAfter < 0);
  const projectName = params.name?.trim() || "Incoming project";

  return (
    <div className="stack">
      <section className="page-title">
        <div>
          <h2>Incoming project check</h2>
          <p className="muted">Simulate role demand before accepting a potential project. No allocations are created.</p>
        </div>
      </section>

      <form className="card form-grid" action="/incoming" method="get">
        <label className="field">
          Project name
          <input name="name" defaultValue={projectName} />
        </label>
        <label className="field">
          Start week
          <input type="date" name="start" defaultValue={toDateInputValue(start)} required />
        </label>
        <label className="field">
          End week
          <input type="date" name="end" defaultValue={toDateInputValue(end)} required />
        </label>
        <label className="field">
          Required PL %
          <input type="number" name="pl" min="0" max="400" step="5" defaultValue={roleDemands.PL || 30} />
        </label>
        <label className="field">
          Required Architect %
          <input type="number" name="architect" min="0" max="400" step="5" defaultValue={roleDemands.Architect || 80} />
        </label>
        <label className="field">
          Required Zeichner %
          <input type="number" name="zeichner" min="0" max="400" step="5" defaultValue={roleDemands.Zeichner || 100} />
        </label>
        <label className="field">
          Required PAM %
          <input type="number" name="pam" min="0" max="400" step="5" defaultValue={roleDemands.PAM || 20} />
        </label>
        <button type="submit">Check capacity</button>
      </form>

      {hasSimulation ? (
        <>
          <section className={`card warning-card ${bottlenecks.length > 0 ? "overloaded" : ""}`}>
            <h3>{projectName}</h3>
            {bottlenecks.length > 0 ? (
              <p className="negative">
                Capacity warning: {bottlenecks.length} role-week bottleneck{bottlenecks.length === 1 ? "" : "s"} found. Review the highlighted rows before accepting this work.
              </p>
            ) : (
              <p className="positive">Capacity appears sufficient for every requested role and week.</p>
            )}
            <p className="muted">
              Checked {weeks.length} week{weeks.length === 1 ? "" : "s"} from {formatWeek(start)} to {formatWeek(end)}.
            </p>
          </section>

          <section className="card table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Week</th>
                  <th>Total capacity</th>
                  <th>Existing planned</th>
                  <th>Remaining before</th>
                  <th>Incoming demand</th>
                  <th>Remaining after</th>
                  <th>Decision</th>
                </tr>
              </thead>
              <tbody>
                {resultRows.map((row) => (
                  <tr key={`${row.role.id}-${toDateInputValue(row.week)}`} className={row.remainingAfter < 0 ? "overloaded" : row.remainingAfter <= 20 ? "tight" : ""}>
                    <td><strong>{row.role.name}</strong></td>
                    <td>{formatWeek(row.week)}</td>
                    <td>{percent(row.totalCapacity)}</td>
                    <td>{percent(row.existingPlanned)}</td>
                    <td>{percent(row.remainingBefore)}</td>
                    <td>{percent(row.required)}</td>
                    <td className={row.remainingAfter < 0 ? "negative" : "positive"}>{percent(row.remainingAfter)}</td>
                    <td>
                      {row.remainingAfter < 0 ? (
                        <span className="badge badge-danger">Bottleneck</span>
                      ) : (
                        <span className="badge badge-good">Fits</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      ) : (
        <section className="notice">Enter a date range and role demand to check whether a potential project fits available capacity.</section>
      )}
    </div>
  );
}
