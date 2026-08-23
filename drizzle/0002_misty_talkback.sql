ALTER TABLE `evidences` MODIFY COLUMN `type` enum('صورة','فيديو','PDF','Word','رابط','أخرى') NOT NULL;
--> statement-breakpoint
ALTER TABLE `task_evidences` MODIFY COLUMN `type` enum('صورة','فيديو','PDF','Word','رابط','أخرى') NOT NULL;
