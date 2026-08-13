import { describe, expect, it } from "vitest";
import { canAccessProject, completionPercent, completionTimestampForStatus, RAYTECH_WORKFLOW_STEPS, WORKFLOW_LABEL } from "../shared/workflow";

describe("Raytech workflow", () => {
  it("uses the mandated workflow label and a complete ten-step sequence", () => {
    expect(WORKFLOW_LABEL).toBe("Raytech workflow");
    expect(RAYTECH_WORKFLOW_STEPS).toHaveLength(10);
    expect(RAYTECH_WORKFLOW_STEPS.map(step => step.stage)).toEqual([
      "Brief Confirmation",
      "Design Directions",
      "Style Tile",
      "Build",
      "Build",
      "Build",
      "Optimization",
      "Optimization",
      "Delivery",
      "Delivery",
    ]);
  });

  it("calculates progress from only complete workflow steps", () => {
    expect(completionPercent(["Complete", "In Progress", "Not Started", "Blocked"])).toBe(25);
  });

  it("strictly limits technician access to their assigned work while owners can see all work", () => {
    expect(canAccessProject("admin", 1, null)).toBe(true);
    expect(canAccessProject("user", 3, 3)).toBe(true);
    expect(canAccessProject("user", 3, 9)).toBe(false);
    expect(canAccessProject("user", 3, null)).toBe(false);
  });

  it("records a completion time only when a step becomes Complete", () => {
    const moment = new Date("2026-08-13T12:00:00.000Z");
    expect(completionTimestampForStatus("Complete", moment)).toBe(moment);
    expect(completionTimestampForStatus("In Progress", moment)).toBeNull();
    expect(completionTimestampForStatus("Blocked", moment)).toBeNull();
  });
});
