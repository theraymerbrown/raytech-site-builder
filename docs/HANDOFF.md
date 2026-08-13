# Raytech Production Dashboard — Implementation Handoff

## Purpose

This authenticated internal application provides a single operational view of Raytech client production. Its visual system is an **editorial production ledger**: warm paper surfaces, ink-like typography, fine rules, and deliberately restrained status color.

## What is implemented

| Area | Delivered behavior |
|---|---|
| Dashboard | Owner-facing summaries for active projects, work due in the next seven days, blocked steps, and recently completed work. |
| Pipeline | Active projects only, completion progress, current workflow stage, exact current status, owner assignee filter, and technician-scoped work view. |
| Client records | Client, business, emotional brief, vibe words, ideal customer, CTA, colors, references, due date, and technician assignment. |
| Raytech workflow | Ten steps grouped under the exact core progression: Brief Confirmation, Design Directions, Style Tile, Build, Optimization, and Delivery. |
| Checklist | Exact status vocabulary: **Not Started**, **In Progress**, **Complete**, and **Blocked**; notes per step; automatic timestamp when set to Complete. |
| Permissions | Owner-level accounts see and manage all projects. Technician-level accounts can only view and update projects assigned directly to them. |

## Operational setup

The first user authenticated as the configured project owner is automatically treated as the owner-level account. All other signed-in accounts are technician-level by default. The owner can assign existing technicians while creating or editing a project.

> A newly created project always receives its ten Raytech workflow records automatically. No manual checklist setup is required.

## Quality checks completed

The codebase passed TypeScript validation and five Vitest assertions across logout, workflow ordering, status-progress calculation, timestamp behavior, assignment access, and router-level authorization. The overview and client-record screens were reviewed at desktop and 375px mobile widths.

## GitHub and hosting handoff

Export the project to a GitHub repository from the project’s GitHub panel, then connect that repository to Vercel if Vercel remains the preferred production host. The app is a standard Node/Vite full-stack project; the database and required runtime environment variables must be configured in the target hosting environment. Manus hosting with custom domain support is also available directly in the project controls.

## Client/team assets still needed

No production client records, team-member accounts, logos, or external imagery were added. The owner should invite or have each technician authenticate once before assigning work, then create the first live client record using the New Project form.
