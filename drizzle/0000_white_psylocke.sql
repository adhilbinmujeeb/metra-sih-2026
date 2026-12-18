CREATE TABLE `activity` (
	`id` text PRIMARY KEY NOT NULL,
	`application_id` text,
	`actor_id` text NOT NULL,
	`actor_name` text NOT NULL,
	`event` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_activity_application` ON `activity` (`application_id`);--> statement-breakpoint
CREATE TABLE `applications` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`instrument_id` text NOT NULL,
	`organization` text NOT NULL,
	`kind` text NOT NULL,
	`status` text NOT NULL,
	`assignee_id` text,
	`scheduled_at` text,
	`observations` text,
	`readings` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`sample` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_applications_owner` ON `applications` (`owner_id`);--> statement-breakpoint
CREATE INDEX `idx_applications_assignee` ON `applications` (`assignee_id`);--> statement-breakpoint
CREATE INDEX `idx_applications_instrument` ON `applications` (`instrument_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_applications_open_instrument` ON `applications` (`instrument_id`) WHERE "applications"."status" IN ('Pending','Scheduled','Under review');--> statement-breakpoint
CREATE TABLE `attachments` (
	`id` text PRIMARY KEY NOT NULL,
	`application_id` text NOT NULL,
	`owner_id` text NOT NULL,
	`name` text NOT NULL,
	`mime` text NOT NULL,
	`size` integer NOT NULL,
	`storage_key` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE INDEX `idx_attachments_application` ON `attachments` (`application_id`);--> statement-breakpoint
CREATE TABLE `certificates` (
	`id` text PRIMARY KEY NOT NULL,
	`application_id` text NOT NULL,
	`instrument_id` text NOT NULL,
	`owner_id` text NOT NULL,
	`number` text NOT NULL,
	`token` text NOT NULL,
	`issue_date` text NOT NULL,
	`valid_until` text NOT NULL,
	`officer_name` text NOT NULL,
	`payload` text NOT NULL,
	`hash` text NOT NULL,
	`sample` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_certificates_application` ON `certificates` (`application_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_certificates_token` ON `certificates` (`token`);--> statement-breakpoint
CREATE UNIQUE INDEX `idx_certificates_number` ON `certificates` (`number`);--> statement-breakpoint
CREATE INDEX `idx_certificates_owner` ON `certificates` (`owner_id`);--> statement-breakpoint
CREATE TABLE `instruments` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`name` text NOT NULL,
	`category` text NOT NULL,
	`serial` text NOT NULL,
	`manufacturer` text NOT NULL,
	`model` text NOT NULL,
	`capacity` text NOT NULL,
	`division` text NOT NULL,
	`address` text NOT NULL,
	`district` text NOT NULL,
	`sample` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `idx_instruments_owner_serial` ON `instruments` (`owner_id`,`serial`);--> statement-breakpoint
CREATE TABLE `members` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`email` text NOT NULL,
	`organization` text NOT NULL,
	`role` text NOT NULL,
	`requested_role` text,
	`district` text NOT NULL,
	`sample` integer DEFAULT 0 NOT NULL,
	`alert_read_at` text,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `settings` (
	`id` text PRIMARY KEY NOT NULL,
	`value` text NOT NULL
);
