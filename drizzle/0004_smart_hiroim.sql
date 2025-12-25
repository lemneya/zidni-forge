CREATE TABLE `dna_bank_templates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(255) NOT NULL,
	`slug` varchar(128) NOT NULL,
	`description` text NOT NULL,
	`longDescription` text,
	`category` enum('identity','foundation','data','ai','architecture','tooling') NOT NULL,
	`framework` enum('flutter','react','universal') NOT NULL DEFAULT 'flutter',
	`version` varchar(32) NOT NULL DEFAULT '1.0.0',
	`isPerfect10` boolean NOT NULL DEFAULT false,
	`rank` int,
	`icon` varchar(64),
	`color` varchar(32),
	`sourceRepo` varchar(255),
	`sourceUrl` varchar(512),
	`dependencies` json,
	`files` json NOT NULL,
	`variables` json,
	`compatibleWith` json,
	`incompatibleWith` json,
	`installCount` int NOT NULL DEFAULT 0,
	`rating` int NOT NULL DEFAULT 100,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `dna_bank_templates_id` PRIMARY KEY(`id`),
	CONSTRAINT `dna_bank_templates_slug_unique` UNIQUE(`slug`)
);
--> statement-breakpoint
CREATE TABLE `dna_install_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`projectId` int NOT NULL,
	`dnaTemplateId` int NOT NULL,
	`action` enum('installed','uninstalled','updated') NOT NULL,
	`previousVersion` varchar(32),
	`newVersion` varchar(32),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `dna_install_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `project_dna` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`dnaTemplateId` int NOT NULL,
	`appliedAt` timestamp NOT NULL DEFAULT (now()),
	`customizations` json,
	`isActive` boolean NOT NULL DEFAULT true,
	CONSTRAINT `project_dna_id` PRIMARY KEY(`id`)
);
