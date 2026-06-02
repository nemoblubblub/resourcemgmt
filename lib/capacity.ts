import { ProjectStatus } from "@/src/generated/prisma/client";

export function capacityStatus(planned: number, effectiveCapacity: number) {
  if (planned > effectiveCapacity) return "overloaded";
  if (effectiveCapacity - planned <= 10) return "tight";
  return "available";
}

export function statusLabel(status: ProjectStatus | string) {
  const labels: Record<string, string> = {
    CONFIRMED: "Confirmed",
    POTENTIAL: "Potential",
    ON_HOLD: "On hold",
    COMPLETED: "Completed",
  };
  return labels[status] ?? status;
}

export function statusClass(status: ProjectStatus | string) {
  return `status status-${String(status).toLowerCase().replaceAll("_", "-")}`;
}

export function percent(value: number) {
  return `${Math.round(value)}%`;
}

export function csvEscape(value: unknown) {
  const text = value == null ? "" : String(value);
  if (/[",\n\r]/.test(text)) {
    return `"${text.replaceAll('"', '""')}"`;
  }
  return text;
}
