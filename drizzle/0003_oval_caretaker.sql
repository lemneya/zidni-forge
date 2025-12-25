CREATE TABLE `app_dna_conventions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`conventionType` enum('naming','file_structure','imports','comments','formatting','architecture') NOT NULL,
	`key` varchar(128) NOT NULL,
	`value` text NOT NULL,
	`examples` json,
	`confidence` int NOT NULL DEFAULT 50,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `app_dna_conventions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `app_dna_learning_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`sourceType` enum('generation','modification','import','manual','feedback') NOT NULL,
	`sourceId` int,
	`learnedItem` text NOT NULL,
	`category` varchar(64) NOT NULL,
	`confidence` int NOT NULL DEFAULT 50,
	`wasApplied` boolean NOT NULL DEFAULT false,
	`wasSuccessful` boolean,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `app_dna_learning_history_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `app_dna_patterns` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(128) NOT NULL,
	`description` text,
	`category` enum('authentication','state_management','api_calls','ui_components','navigation','data_models','error_handling','testing','other') NOT NULL,
	`framework` varchar(64),
	`codeTemplate` text NOT NULL,
	`variables` json,
	`usageCount` int NOT NULL DEFAULT 0,
	`successRate` int NOT NULL DEFAULT 100,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `app_dna_patterns_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `github_imports` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`repoOwner` varchar(128) NOT NULL,
	`repoName` varchar(128) NOT NULL,
	`branch` varchar(64),
	`subPath` varchar(255),
	`framework` varchar(64),
	`filesImported` int NOT NULL DEFAULT 0,
	`variablesDetected` int NOT NULL DEFAULT 0,
	`status` enum('pending','importing','completed','failed') NOT NULL DEFAULT 'pending',
	`errorMessage` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	CONSTRAINT `github_imports_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `imported_templates` (
	`id` int AUTO_INCREMENT NOT NULL,
	`importId` int NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`category` varchar(64) NOT NULL,
	`framework` varchar(64),
	`filesCount` int NOT NULL DEFAULT 0,
	`variables` json,
	`isActive` boolean NOT NULL DEFAULT true,
	`usageCount` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `imported_templates_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `template_files` (
	`id` int AUTO_INCREMENT NOT NULL,
	`templateId` int NOT NULL,
	`path` varchar(512) NOT NULL,
	`content` text NOT NULL,
	`isTemplate` boolean NOT NULL DEFAULT false,
	`variables` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `template_files_id` PRIMARY KEY(`id`)
);
