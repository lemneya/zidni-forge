CREATE TABLE `agent_mistakes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int,
	`userId` int NOT NULL,
	`mistakeType` varchar(64) NOT NULL,
	`attemptedAction` text NOT NULL,
	`correctAction` text,
	`learnedRule` text,
	`isGlobal` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `agent_mistakes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `app_dna` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`category` enum('stack_preference','pattern_preference','decision_preference','naming_preference','structure_preference') NOT NULL,
	`key` varchar(128) NOT NULL,
	`value` text NOT NULL,
	`confidence` int NOT NULL DEFAULT 50,
	`learnedFrom` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `app_dna_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `constitutional_rules` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`ruleType` enum('locklist','allowlist','pollution_pattern','no_new_files','naming_convention','import_restriction') NOT NULL,
	`ruleValue` text NOT NULL,
	`reason` text,
	`isActive` boolean NOT NULL DEFAULT true,
	`violationsCount` int NOT NULL DEFAULT 0,
	`lastViolationAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `constitutional_rules_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `generation_versions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`generationId` int NOT NULL,
	`version` varchar(32) NOT NULL,
	`versionLabel` varchar(255),
	`files` json NOT NULL,
	`isStable` boolean NOT NULL DEFAULT false,
	`isBranch` boolean NOT NULL DEFAULT false,
	`branchName` varchar(128),
	`parentVersionId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `generation_versions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `generations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`projectId` int NOT NULL,
	`userId` int NOT NULL,
	`prompt` text NOT NULL,
	`enhancedPrompt` text,
	`status` enum('pending','generating','validating','blocked','completed','failed') NOT NULL DEFAULT 'pending',
	`options` json,
	`chosenOption` int,
	`councilDebate` json,
	`councilVote` json,
	`output` json,
	`blocksUsed` json,
	`validationResult` json,
	`reflexionAttempts` int DEFAULT 0,
	`errorMessage` text,
	`generationTimeMs` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	CONSTRAINT `generations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `projects` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`stack` enum('flutter','react','nextjs','node','python') NOT NULL DEFAULT 'flutter',
	`status` enum('active','archived','completed') NOT NULL DEFAULT 'active',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `projects_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `rule_violations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`ruleId` int NOT NULL,
	`generationId` int,
	`attemptedAction` text NOT NULL,
	`violationType` varchar(64) NOT NULL,
	`wasBlocked` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `rule_violations_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `solution_blocks` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`name` varchar(255) NOT NULL,
	`description` text,
	`category` enum('auth','crud','ui_layout','ui_widget','service','model','util','config','navigation','state','api','media','storage') NOT NULL,
	`stack` enum('flutter','react','nextjs','node','python','universal') NOT NULL,
	`files` json NOT NULL,
	`dependencies` json,
	`tags` json,
	`isLocked` boolean NOT NULL DEFAULT false,
	`testedCount` int NOT NULL DEFAULT 0,
	`successRate` int NOT NULL DEFAULT 100,
	`lastUsedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `solution_blocks_id` PRIMARY KEY(`id`)
);
