import { index, int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export const clientProjects = mysqlTable(
  "client_projects",
  {
    id: int("id").autoincrement().primaryKey(),
    clientName: varchar("clientName", { length: 160 }).notNull(),
    businessName: varchar("businessName", { length: 160 }).notNull(),
    emotionalBrandBrief: text("emotionalBrandBrief"),
    vibeWords: varchar("vibeWords", { length: 255 }),
    idealCustomer: text("idealCustomer"),
    primaryCta: varchar("primaryCta", { length: 255 }),
    brandColors: varchar("brandColors", { length: 255 }),
    referenceNotes: text("referenceNotes"),
    assigneeId: int("assigneeId").references(() => users.id, { onDelete: "set null" }),
    dueAt: timestamp("dueAt"),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("client_projects_assignee_idx").on(table.assigneeId), index("client_projects_due_idx").on(table.dueAt)],
);

export const projectSteps = mysqlTable(
  "project_steps",
  {
    id: int("id").autoincrement().primaryKey(),
    projectId: int("projectId")
      .notNull()
      .references(() => clientProjects.id, { onDelete: "cascade" }),
    sequence: int("sequence").notNull(),
    stage: varchar("stage", { length: 80 }).notNull(),
    title: varchar("title", { length: 160 }).notNull(),
    status: mysqlEnum("status", ["Not Started", "In Progress", "Complete", "Blocked"])
      .notNull()
      .default("Not Started"),
    notes: text("notes"),
    completedAt: timestamp("completedAt"),
    updatedById: int("updatedById").references(() => users.id, { onDelete: "set null" }),
    createdAt: timestamp("createdAt").defaultNow().notNull(),
    updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  },
  table => [index("project_steps_project_sequence_idx").on(table.projectId, table.sequence)],
);

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;
export type ClientProject = typeof clientProjects.$inferSelect;
export type ProjectStep = typeof projectSteps.$inferSelect;
