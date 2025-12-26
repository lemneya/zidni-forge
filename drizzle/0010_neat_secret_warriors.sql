CREATE TABLE `audit_logs` (
	`id` int AUTO_INCREMENT NOT NULL,
	`timestamp` timestamp NOT NULL DEFAULT (now()),
	`userId` int,
	`openIdMasked` varchar(16),
	`auditRole` enum('owner','admin','staff','readonly','none') NOT NULL DEFAULT 'none',
	`auditAction` enum('AUTH_LOGIN','AUTH_DENIED','AUTH_LOGOUT','PROJECT_CREATE','PROJECT_UPDATE','PROJECT_DELETE','PROJECT_GET','GENERATION_REQUEST','GENERATION_RESULT','GENERATION_FAILED','SETTINGS_UPDATE','ALLOWLIST_CHANGE','API_KEY_CHANGE') NOT NULL,
	`resourceType` enum('auth','project','generation','settings','allowlist','api_key','system') NOT NULL,
	`resourceId` varchar(64),
	`requestId` varchar(64) NOT NULL,
	`ip` varchar(45),
	`userAgent` text,
	`metaJson` json,
	`auditStatus` enum('success','fail') NOT NULL,
	`errorCode` varchar(32),
	`errorMessage` text,
	CONSTRAINT `audit_logs_id` PRIMARY KEY(`id`)
);
