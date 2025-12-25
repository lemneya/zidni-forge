CREATE TABLE `execution_errors` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sessionId` int NOT NULL,
	`errorType` enum('syntax','type','runtime','logic','import','build') NOT NULL,
	`severity` enum('fatal','error','warning','info') NOT NULL DEFAULT 'error',
	`errorCode` varchar(64),
	`message` text NOT NULL,
	`filePath` varchar(512),
	`lineNumber` int,
	`columnNumber` int,
	`codeSnippet` text,
	`stackTrace` text,
	`isFixed` boolean NOT NULL DEFAULT false,
	`fixedByAttemptId` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `execution_errors_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `execution_files` (
	`id` int AUTO_INCREMENT NOT NULL,
	`sessionId` int NOT NULL,
	`filePath` varchar(512) NOT NULL,
	`content` text NOT NULL,
	`version` int NOT NULL DEFAULT 1,
	`isEntryPoint` boolean NOT NULL DEFAULT false,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `execution_files_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `execution_sessions` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`projectId` int,
	`generationId` int,
	`sessionType` enum('sandbox','preview','test') NOT NULL DEFAULT 'sandbox',
	`status` enum('pending','running','success','error','timeout') NOT NULL DEFAULT 'pending',
	`runtime` enum('node','python','browser') NOT NULL DEFAULT 'node',
	`entryFile` varchar(255) NOT NULL,
	`output` text,
	`errorOutput` text,
	`exitCode` int,
	`executionTimeMs` int,
	`iterationCount` int NOT NULL DEFAULT 0,
	`maxIterations` int NOT NULL DEFAULT 5,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`completedAt` timestamp,
	CONSTRAINT `execution_sessions_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `fix_attempts` (
	`id` int AUTO_INCREMENT NOT NULL,
	`errorId` int NOT NULL,
	`sessionId` int NOT NULL,
	`attemptNumber` int NOT NULL,
	`strategy` enum('direct','context','rewrite','council') NOT NULL DEFAULT 'direct',
	`llmProvider` varchar(64) NOT NULL,
	`promptUsed` text,
	`promptTokens` int,
	`completionTokens` int,
	`originalCode` text,
	`fixedCode` text NOT NULL,
	`diffPatch` text,
	`result` enum('success','partial','failed','rejected') NOT NULL DEFAULT 'failed',
	`rejectionReason` text,
	`newErrorsIntroduced` int NOT NULL DEFAULT 0,
	`executionTimeMs` int,
	`costUsd` decimal(10,6),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `fix_attempts_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `fix_history` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`sessionId` int NOT NULL,
	`totalErrors` int NOT NULL,
	`errorsFixed` int NOT NULL,
	`totalAttempts` int NOT NULL,
	`successRate` decimal(5,2),
	`totalCostUsd` decimal(10,6),
	`totalTimeMs` int,
	`strategies` json,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `fix_history_id` PRIMARY KEY(`id`)
);
