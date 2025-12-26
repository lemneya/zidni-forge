CREATE TABLE `agent_context` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`contextType` enum('project_info','code_snippet','decision','error_fix','user_feedback','successful_pattern','failed_pattern') NOT NULL,
	`title` varchar(255) NOT NULL,
	`content` text NOT NULL,
	`importance` enum('low','medium','high','critical') NOT NULL DEFAULT 'medium',
	`tags` json,
	`projectId` int,
	`sessionId` varchar(64),
	`expiresAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `agent_context_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `agent_memory` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`sessionId` varchar(64) NOT NULL,
	`memoryRole` enum('user','agent','council','system') NOT NULL,
	`content` text NOT NULL,
	`command` varchar(64),
	`taskId` varchar(64),
	`stepId` varchar(64),
	`confidence` decimal(5,4),
	`metadata` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `agent_memory_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `agent_preferences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`prefCategory` enum('coding_style','framework','language','architecture','ui_preference','communication','workflow','tools') NOT NULL,
	`prefKey` varchar(128) NOT NULL,
	`prefValue` text NOT NULL,
	`confidence` decimal(5,4) NOT NULL DEFAULT '0.5',
	`occurrences` int NOT NULL DEFAULT 1,
	`lastUsed` timestamp NOT NULL DEFAULT (now()),
	`prefSource` enum('explicit','inferred','default') NOT NULL DEFAULT 'inferred',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `agent_preferences_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `agent_thoughts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`sessionId` varchar(64) NOT NULL,
	`taskId` varchar(64) NOT NULL,
	`thoughtType` enum('planning','reasoning','researching','coding','debugging','validating','waiting','asking') NOT NULL,
	`content` text NOT NULL,
	`thoughtStatus` enum('active','completed','cancelled','paused') NOT NULL DEFAULT 'active',
	`confidence` decimal(5,4),
	`progress` int DEFAULT 0,
	`userFeedback` enum('accepted','rejected','modified','none') DEFAULT 'none',
	`userComment` text,
	`startedAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `agent_thoughts_id` PRIMARY KEY(`id`)
);
