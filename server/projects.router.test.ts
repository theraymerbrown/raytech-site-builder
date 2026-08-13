import { beforeEach, describe, expect, it, vi } from "vitest";
import type { TrpcContext } from "./_core/context";

vi.mock("./db", () => ({
  createProject: vi.fn(),
  getDashboardSummary: vi.fn(),
  getProjectForUser: vi.fn(),
  listTechnicians: vi.fn(),
  listVisibleProjects: vi.fn(),
  updateProject: vi.fn(),
  updateStep: vi.fn(),
}));

import * as db from "./db";
import { appRouter } from "./routers";

type Role = "admin" | "user";

function contextFor(role: Role, id: number): TrpcContext {
  return {
    user: {
      id,
      openId: `user-${id}`,
      name: "Raytech user",
      email: `user-${id}@raytech.test`,
      loginMethod: "manus",
      role,
      createdAt: new Date(),
      updatedAt: new Date(),
      lastSignedIn: new Date(),
    },
    req: { protocol: "https", headers: {} } as TrpcContext["req"],
    res: { clearCookie: vi.fn() } as TrpcContext["res"],
  };
}

describe("projects router access controls", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects project creation from a technician account", async () => {
    const caller = appRouter.createCaller(contextFor("user", 21));
    await expect(caller.projects.create({ clientName: "Alex", businessName: "Northstar" })).rejects.toMatchObject({ code: "FORBIDDEN" });
    expect(db.createProject).not.toHaveBeenCalled();
  });

  it("rejects a technician attempting to open a project outside their assignment", async () => {
    vi.mocked(db.getProjectForUser).mockResolvedValue(null);
    const caller = appRouter.createCaller(contextFor("user", 21));
    await expect(caller.projects.get({ projectId: 4 })).rejects.toMatchObject({ code: "NOT_FOUND" });
    expect(db.getProjectForUser).toHaveBeenCalledWith(4, 21, false);
  });

  it("routes a permitted step update through the assigned user and accepts the required status labels", async () => {
    vi.mocked(db.getProjectForUser).mockResolvedValue({ steps: [{ id: 18 }] } as Awaited<ReturnType<typeof db.getProjectForUser>>);
    const caller = appRouter.createCaller(contextFor("user", 21));
    await expect(caller.projects.updateStep({ projectId: 4, stepId: 18, status: "Complete" })).resolves.toEqual({ success: true });
    expect(db.updateStep).toHaveBeenCalledWith(18, { status: "Complete", notes: undefined, updatedById: 21 });
  });
});
