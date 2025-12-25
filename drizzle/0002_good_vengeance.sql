CREATE TABLE `council_agents` (
	`id` int AUTO_INCREMENT NOT NULL,
	`agentType` enum('sage','critic','builder','guard','advocate') NOT NULL,
	`name` varchar(64) NOT NULL,
	`description` text NOT NULL,
	`systemPrompt` text NOT NULL,
	`expertise` json,
	`voteWeight` int NOT NULL DEFAULT 1,
	`avatarEmoji` varchar(8) NOT NULL,
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `council_agents_id` PRIMARY KEY(`id`),
	CONSTRAINT `council_agents_agentType_unique` UNIQUE(`agentType`)
);
--> statement-breakpoint
CREATE TABLE `council_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`generationId` int NOT NULL,
	`projectId` int NOT NULL,
	`userId` int NOT NULL,
	`topic` text NOT NULL,
	`context` text,
	`status` enum('pending','debating','voting','consensus_reached','deadlocked','completed') NOT NULL DEFAULT 'pending',
	`consensusType` enum('majority','supermajority','unanimous','weighted') NOT NULL DEFAULT 'majority',
	`finalDecision` text,
	`confidenceScore` int,
	`totalRounds` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	CONSTRAINT `council_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `council_votes` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sessionId` int NOT NULL,
	`agentType` enum('sage','critic','builder','guard','advocate') NOT NULL,
	`vote` enum('approve','reject','approve_with_changes','abstain') NOT NULL,
	`confidence` int NOT NULL DEFAULT 50,
	`reasoning` text,
	`requiredChanges` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `council_votes_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `debate_arguments` (
	`id` int AUTO_INCREMENT NOT NULL,
	`roundId` int NOT NULL,
	`agentType` enum('sage','critic','builder','guard','advocate') NOT NULL,
	`position` enum('support','oppose','modify','abstain') NOT NULL,
	`argument` text NOT NULL,
	`reasoning` text,
	`suggestedChanges` json,
	`confidence` int NOT NULL DEFAULT 50,
	`referencesRules` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `debate_arguments_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `debate_rounds` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sessionId` int NOT NULL,
	`roundNumber` int NOT NULL,
	`topic` text NOT NULL,
	`status` enum('active','completed') NOT NULL DEFAULT 'active',
	`summary` text,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	CONSTRAINT `debate_rounds_id` PRIMARY KEY(`id`)
);
