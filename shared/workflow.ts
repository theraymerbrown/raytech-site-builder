export const WORKFLOW_LABEL = "Raytech workflow";

export const STEP_STATUSES = ["Not Started", "In Progress", "Complete", "Blocked"] as const;
export type StepStatus = (typeof STEP_STATUSES)[number];

export const RAYTECH_WORKFLOW_STEPS = [
  { sequence: 1, stage: "Brief Confirmation", title: "Brief Confirmation" },
  { sequence: 2, stage: "Design Directions", title: "Design Directions" },
  { sequence: 3, stage: "Style Tile", title: "Style Tile" },
  { sequence: 4, stage: "Build", title: "Build — Structure" },
  { sequence: 5, stage: "Build", title: "Build — Content & assets" },
  { sequence: 6, stage: "Build", title: "Build — Responsive QA" },
  { sequence: 7, stage: "Optimization", title: "Optimization — SEO & AI visibility" },
  { sequence: 8, stage: "Optimization", title: "Optimization — Performance & accessibility" },
  { sequence: 9, stage: "Delivery", title: "Delivery — Client review & handoff" },
  { sequence: 10, stage: "Delivery", title: "Delivery — Launch confirmation" },
] as const;

export function completionPercent(statuses: StepStatus[]): number {
  if (statuses.length === 0) return 0;
  return Math.round((statuses.filter(status => status === "Complete").length / statuses.length) * 100);
}

export function canAccessProject(role: "admin" | "user", userId: number, assigneeId: number | null): boolean {
  return role === "admin" || assigneeId === userId;
}

export function completionTimestampForStatus(status: StepStatus, now = new Date()): Date | null {
  return status === "Complete" ? now : null;
}
