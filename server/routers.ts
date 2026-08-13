import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { COOKIE_NAME } from "@shared/const";
import { STEP_STATUSES } from "../shared/workflow";
import * as db from "./db";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { protectedProcedure, publicProcedure, router } from "./_core/trpc";

const ownerProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Owner-level access is required." });
  }
  return next();
});

const projectInput = z.object({
  clientName: z.string().trim().min(1).max(160),
  businessName: z.string().trim().min(1).max(160),
  emotionalBrandBrief: z.string().trim().max(10_000).nullable().optional(),
  vibeWords: z.string().trim().max(255).nullable().optional(),
  idealCustomer: z.string().trim().max(10_000).nullable().optional(),
  primaryCta: z.string().trim().max(255).nullable().optional(),
  brandColors: z.string().trim().max(255).nullable().optional(),
  referenceNotes: z.string().trim().max(10_000).nullable().optional(),
  assigneeId: z.number().int().positive().nullable().optional(),
  dueAt: z.date().nullable().optional(),
});

async function assertProjectAccess(projectId: number, userId: number, isOwner: boolean) {
  const project = await db.getProjectForUser(projectId, userId, isOwner);
  if (!project) throw new TRPCError({ code: "NOT_FOUND", message: "Project not found or unavailable to this account." });
  return project;
}

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),
  projects: router({
    list: protectedProcedure.query(({ ctx }) => db.listVisibleProjects(ctx.user.id, ctx.user.role === "admin")),
    dashboard: protectedProcedure.query(({ ctx }) => db.getDashboardSummary(ctx.user.id, ctx.user.role === "admin")),
    get: protectedProcedure
      .input(z.object({ projectId: z.number().int().positive() }))
      .query(({ ctx, input }) => assertProjectAccess(input.projectId, ctx.user.id, ctx.user.role === "admin")),
    technicians: ownerProcedure.query(() => db.listTechnicians()),
    create: ownerProcedure.input(projectInput).mutation(async ({ input }) => ({ projectId: await db.createProject(input) })),
    update: ownerProcedure
      .input(projectInput.extend({ projectId: z.number().int().positive() }))
      .mutation(async ({ input }) => {
        const { projectId, ...project } = input;
        await db.updateProject(projectId, project);
        return { success: true };
      }),
    updateStep: protectedProcedure
      .input(
        z.object({
          projectId: z.number().int().positive(),
          stepId: z.number().int().positive(),
          status: z.enum(STEP_STATUSES).optional(),
          notes: z.string().trim().max(10_000).nullable().optional(),
        }),
      )
      .mutation(async ({ ctx, input }) => {
        const project = await assertProjectAccess(input.projectId, ctx.user.id, ctx.user.role === "admin");
        if (!project.steps.some(step => step.id === input.stepId)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "That workflow step does not belong to this project." });
        }
        await db.updateStep(input.stepId, { status: input.status, notes: input.notes, updatedById: ctx.user.id });
        return { success: true };
      }),
  }),
});

export type AppRouter = typeof appRouter;
