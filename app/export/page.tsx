import { addWeeks, parseWeekParam, toDateInputValue } from "@/lib/dates";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams?: Promise<{ from?: string; to?: string }>;
};

export default async function ExportPage({ searchParams }: PageProps) {
  const params = searchParams ? await searchParams : {};
  const from = parseWeekParam(params.from);
  const to = parseWeekParam(params.to ?? toDateInputValue(addWeeks(from, 52)));
  const query = new URLSearchParams({ from: toDateInputValue(from), to: toDateInputValue(to) });

  return (
    <div className="stack">
      <section className="page-title">
        <div>
          <h2>Power BI CSV export</h2>
          <p className="muted">One row per person/project/role/week allocation.</p>
        </div>
      </section>

      <form className="card toolbar" action="/export" method="get">
        <label className="field">
          From week
          <input type="date" name="from" defaultValue={toDateInputValue(from)} />
        </label>
        <label className="field">
          To week
          <input type="date" name="to" defaultValue={toDateInputValue(to)} />
        </label>
        <button type="submit">Update range</button>
        <a className="button" href={`/api/export/allocations?${query.toString()}`}>
          Download CSV
        </a>
      </form>

      <section className="notice">
        CSV columns: personId, personName, projectId, projectCode, projectName, projectStatus, role, weekStartDate, allocationPercent, personWorkloadPercent, exportTimestamp.
      </section>
    </div>
  );
}
