"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { parseWeekParam, toDateInputValue } from "@/lib/dates";

function requiredInt(formData: FormData, key: string) {
  const raw = formData.get(key);
  const value = Number(raw);
  if (!raw || !Number.isInteger(value)) {
    throw new Error(`Invalid ${key}`);
  }
  return value;
}

function optionalComment(formData: FormData) {
  const comment = String(formData.get("comment") ?? "").trim();
  return comment.length > 0 ? comment : null;
}

function allocationPayload(formData: FormData) {
  const week = parseWeekParam(String(formData.get("weekStartDate") ?? ""));
  const allocationPercent = requiredInt(formData, "allocationPercent");
  if (allocationPercent < 0 || allocationPercent > 200) {
    throw new Error("Allocation must be between 0 and 200 percent");
  }

  return {
    personId: requiredInt(formData, "personId"),
    projectId: requiredInt(formData, "projectId"),
    roleId: requiredInt(formData, "roleId"),
    weekStartDate: week,
    allocationPercent,
    comment: optionalComment(formData),
  };
}

function refreshPlanningPaths() {
  revalidatePath("/");
  revalidatePath("/allocations");
  revalidatePath("/role-capacity");
  revalidatePath("/incoming");
  revalidatePath("/projects");
}

export async function createAllocation(formData: FormData) {
  const data = allocationPayload(formData);
  await prisma.allocation.create({ data });
  refreshPlanningPaths();
  redirect(`/allocations?week=${toDateInputValue(data.weekStartDate)}`);
}

export async function updateAllocation(formData: FormData) {
  const id = requiredInt(formData, "id");
  const data = allocationPayload(formData);
  await prisma.allocation.update({ where: { id }, data });
  refreshPlanningPaths();
  redirect(`/allocations?week=${toDateInputValue(data.weekStartDate)}`);
}

export async function deleteAllocation(formData: FormData) {
  const id = requiredInt(formData, "id");
  const week = parseWeekParam(String(formData.get("weekStartDate") ?? ""));
  await prisma.allocation.delete({ where: { id } });
  refreshPlanningPaths();
  redirect(`/allocations?week=${toDateInputValue(week)}`);
}
