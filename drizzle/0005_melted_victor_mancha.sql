CREATE TABLE `user_api_keys` (
	`id` int AUTO_INCREMENT NOT NULL,
	`userId` int NOT NULL,
	`provider` enum('openai','anthropic','google','elevenlabs','stability','replicate','suno','runway','pika','zhipu','deepseek','mistral','groq','together','minimax') NOT NULL,
	`keyName` varchar(128) NOT NULL,
	`encryptedKey` text NOT NULL,
	`keyPrefix` varchar(16),
	`isValid` boolean NOT NULL DEFAULT true,
	`lastValidatedAt` timestamp,
	`lastUsedAt` timestamp,
	`usageCount` int NOT NULL DEFAULT 0,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `user_api_keys_id` PRIMARY KEY(`id`)
);
