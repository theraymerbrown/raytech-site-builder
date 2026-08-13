CREATE TABLE `client_projects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`clientName` varchar(160) NOT NULL,
	`businessName` varchar(160) NOT NULL,
	`emotionalBrandBrief` text,
	`vibeWords` varchar(255),
	`idealCustomer` text,
	`primaryCta` varchar(255),
	`brandColors` varchar(255),
	`referenceNotes` text,
	`assigneeId` int,
	`dueAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `client_projects_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `project_steps` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`sequence` int NOT NULL,
	`stage` varchar(80) NOT NULL,
	`title` varchar(160) NOT NULL,
	`status` enum('Not Started','In Progress','Complete','Blocked') NOT NULL DEFAULT 'Not Started',
	`notes` text,
	`completedAt` timestamp,
	`updatedById` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `project_steps_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
ALTER TABLE `client_projects` ADD CONSTRAINT `client_projects_assigneeId_users_id_fk` FOREIGN KEY (`assigneeId`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `project_steps` ADD CONSTRAINT `project_steps_projectId_client_projects_id_fk` FOREIGN KEY (`projectId`) REFERENCES `client_projects`(`id`) ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE `project_steps` ADD CONSTRAINT `project_steps_updatedById_users_id_fk` FOREIGN KEY (`updatedById`) REFERENCES `users`(`id`) ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX `client_projects_assignee_idx` ON `client_projects` (`assigneeId`);--> statement-breakpoint
CREATE INDEX `client_projects_due_idx` ON `client_projects` (`dueAt`);--> statement-breakpoint
CREATE INDEX `project_steps_project_sequence_idx` ON `project_steps` (`projectId`,`sequence`);