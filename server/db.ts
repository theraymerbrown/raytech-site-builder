import { and, asc, desc, eq, gte, inArray, lte } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { clientProjects, InsertUser, projectSteps, users } from "../drizzle/schema";
import { canAccessProject, completionPercent, completionTimestampForStatus, RAYTECH_WORKFLOW_STEPS, type StepStatus } from "../shared/workflow";
import { ENV } from "./_core/env";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

async function requireDb() {
  const db = await getDb();
  if (!db) throw new Error("Database is not available");
  return db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) throw new Error("User openId is required for upsert");
  const db = await getDb();
  if (!db) return;

  const values: InsertUser = { openId: user.openId };
  const updateSet: Record<string, unknown> = {};
  const textFields = ["name", "email", "loginMethod"] as const;
  textFields.forEach(field => {
    if (user[field] !== undefined) {
      values[field] = user[field] ?? null;
      updateSet[field] = user[field] ?? null;
    }
  });
  values.role = user.role ?? (user.openId === ENV.ownerOpenId ? "admin" : "user");
  updateSet.role = values.role;
  values.lastSignedIn = user.lastSignedIn ?? new Date();
  updateSet.lastSignedIn = values.lastSignedIn;
  await db.insert(users).values(values).onDuplicateKeyUpdate({ set: updateSet });
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result[0];
}

export async function listTechnicians() {
  const db = await requireDb();
  return db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(eq(users.role, "user"))
    .orderBy(asc(users.name));
}

type ProjectInput = {
  clientName: string;
  businessName: string;
  emotionalBrandBrief?: string | null;
  vibeWords?: string | null;
  idealCustomer?: string | null;
  primaryCta?: string | null;
  brandColors?: string | null;
  referenceNotes?: string | null;
  assigneeId?: number | null;
  dueAt?: Date | null;
};

function summaryFromRows(
  project: typeof clientProjects.$inferSelect,
  assignee: { name: string | null; email: string | null } | null,
  steps: Array<{ status: StepStatus; stage: string; title: string; sequence: number }>,
) {
  const statuses = steps.map(step => step.status);
  const percent = completionPercent(statuses);
  const firstOutstanding = steps.find(step => step.status !== "Complete");
  return {
    ...project,
    assigneeName: assignee?.name ?? assignee?.email ?? null,
    completionPercent: percent,
    blockedCount: statuses.filter(status => status === "Blocked").length,
    currentStage: firstOutstanding?.stage ?? "Delivery",
    currentStep: firstOutstanding?.title ?? "Complete",
    currentStatus: firstOutstanding?.status ?? "Complete",
  };
}

export async function listVisibleProjects(userId: number, isOwner: boolean) {
  const db = await requireDb();
  const rows = await db
    .select({ project: clientProjects, assigneeName: users.name, assigneeEmail: users.email })
    .from(clientProjects)
    .leftJoin(users, eq(clientProjects.assigneeId, users.id))
    .where(isOwner ? undefined : eq(clientProjects.assigneeId, userId))
    .orderBy(asc(clientProjects.dueAt), desc(clientProjects.updatedAt));

  if (rows.length === 0) return [];
  const ids = rows.map(row => row.project.id);
  const steps = await db
    .select({ projectId: projectSteps.projectId, status: projectSteps.status, stage: projectSteps.stage, title: projectSteps.title, sequence: projectSteps.sequence })
    .from(projectSteps)
    .where(inArray(projectSteps.projectId, ids))
    .orderBy(asc(projectSteps.sequence));

  return rows.map(row =>
    summaryFromRows(
      row.project,
      { name: row.assigneeName, email: row.assigneeEmail },
      steps.filter(step => step.projectId === row.project.id),
    ),
  );
}

export async function getProjectForUser(projectId: number, userId: number, isOwner: boolean) {
  const db = await requireDb();
  const where = isOwner
    ? eq(clientProjects.id, projectId)
    : and(eq(clientProjects.id, projectId), eq(clientProjects.assigneeId, userId));
  const rows = await db
    .select({ project: clientProjects, assigneeName: users.name, assigneeEmail: users.email })
    .from(clientProjects)
    .leftJoin(users, eq(clientProjects.assigneeId, users.id))
    .where(where)
    .limit(1);
  const row = rows[0];
  if (!row || !canAccessProject(isOwner ? "admin" : "user", userId, row.project.assigneeId)) return null;

  const steps = await db
    .select()
    .from(projectSteps)
    .where(eq(projectSteps.projectId, projectId))
    .orderBy(asc(projectSteps.sequence));
  return {
    ...summaryFromRows(row.project, { name: row.assigneeName, email: row.assigneeEmail }, steps),
    steps,
  };
}

export async function createProject(input: ProjectInput) {
  const db = await requireDb();
  const result = await db.insert(clientProjects).values({
    ...input,
    emotionalBrandBrief: input.emotionalBrandBrief ?? null,
    vibeWords: input.vibeWords ?? null,
    idealCustomer: input.idealCustomer ?? null,
    primaryCta: input.primaryCta ?? null,
    brandColors: input.brandColors ?? null,
    referenceNotes: input.referenceNotes ?? null,
    assigneeId: input.assigneeId ?? null,
    dueAt: input.dueAt ?? null,
  });
  const projectId = Number(result[0]?.insertId);
  if (!projectId) throw new Error("Project could not be created");
  await db.insert(projectSteps).values(
    RAYTECH_WORKFLOW_STEPS.map(step => ({ projectId, ...step, status: "Not Started" as const })),
  );
  return projectId;
}

export async function updateProject(projectId: number, input: ProjectInput) {
  const db = await requireDb();
  await db.update(clientProjects).set({ ...input }).where(eq(clientProjects.id, projectId));
}

export async function updateStep(
  stepId: number,
  input: { status?: StepStatus; notes?: string | null; updatedById: number },
) {
  const db = await requireDb();
  const values: { status?: StepStatus; notes?: string | null; completedAt?: Date | null; updatedById: number } = {
    updatedById: input.updatedById,
  };
  if (input.status) {
    values.status = input.status;
    values.completedAt = completionTimestampForStatus(input.status);
  }
  if (input.notes !== undefined) values.notes = input.notes || null;
  await db.update(projectSteps).set(values).where(eq(projectSteps.id, stepId));
}

export async function getDashboardSummary(userId: number, isOwner: boolean) {
  const projects = await listVisibleProjects(userId, isOwner);
  const now = new Date();
  const weekEnd = new Date(now);
  weekEnd.setDate(now.getDate() + 7);
  const dueThisWeek = projects.filter(project => project.dueAt && project.dueAt >= now && project.dueAt <= weekEnd).length;
  const recentlyCompleted = projects
    .filter(project => project.completionPercent === 100)
    .sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())
    .slice(0, 4);
  return {
    totalActiveProjects: projects.filter(project => project.completionPercent < 100).length,
    dueThisWeek,
    blockedSteps: projects.reduce((total, project) => total + project.blockedCount, 0),
    recentlyCompleted,
  };
}
