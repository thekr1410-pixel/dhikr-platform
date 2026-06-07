CREATE TABLE `agenda_items` (
	`id` int AUTO_INCREMENT NOT NULL,
	`meetingId` int NOT NULL,
	`title` varchar(500) NOT NULL,
	`description` text,
	`order` int NOT NULL DEFAULT 1,
	`status` enum('معلق','مناقش','مؤجل','منتهٍ') NOT NULL DEFAULT 'معلق',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `agenda_items_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `attendance` (
	`id` int AUTO_INCREMENT NOT NULL,
	`meetingId` int NOT NULL,
	`memberName` varchar(200) NOT NULL,
	`status` enum('حاضر','معتذر','غائب') NOT NULL DEFAULT 'حاضر',
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `attendance_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `evidences` (
	`id` int AUTO_INCREMENT NOT NULL,
	`recommendationId` int NOT NULL,
	`type` enum('صورة','PDF','Word','رابط','أخرى') NOT NULL,
	`name` varchar(300) NOT NULL,
	`url` text NOT NULL,
	`fileKey` varchar(500),
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	CONSTRAINT `evidences_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `ideas` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(300) NOT NULL,
	`description` text,
	`status` enum('جديدة','تحت الدراسة','معتمدة','مؤجلة','مرفوضة') NOT NULL DEFAULT 'جديدة',
	`convertedToRecommendationId` int,
	`createdBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `ideas_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `meetings` (
	`id` int AUTO_INCREMENT NOT NULL,
	`title` varchar(300) NOT NULL,
	`type` enum('عادي','طارئ','دوري','استثنائي') NOT NULL DEFAULT 'عادي',
	`date` timestamp NOT NULL,
	`startTime` varchar(10),
	`endTime` varchar(10),
	`secretary` varchar(200),
	`summary` text,
	`status` enum('مجدول','جارٍ','منتهٍ','ملغى') NOT NULL DEFAULT 'مجدول',
	`createdBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `meetings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `members` (
	`id` int AUTO_INCREMENT NOT NULL,
	`name` varchar(200) NOT NULL,
	`role` varchar(100),
	`phone` varchar(20),
	`email` varchar(320),
	`isActive` boolean NOT NULL DEFAULT true,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `members_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `recommendations` (
	`id` int AUTO_INCREMENT NOT NULL,
	`meetingId` int,
	`title` varchar(500) NOT NULL,
	`description` text,
	`assignee` varchar(200),
	`dueDate` timestamp,
	`status` enum('لم يبدأ','جاري التنفيذ','منجزة','متأخرة','في الانتظار','ملغاة') NOT NULL DEFAULT 'لم يبدأ',
	`waitingReason` enum('بانتظار اعتماد','بانتظار ميزانية','بانتظار اعتماد مجلس الإدارة','بانتظار جهة خارجية','سبب آخر'),
	`waitingReasonOther` text,
	`journeyStage` int NOT NULL DEFAULT 2,
	`createdBy` int,
	`createdAt` timestamp NOT NULL DEFAULT (now()),
	`updatedAt` timestamp NOT NULL DEFAULT (now()) ON UPDATE CURRENT_TIMESTAMP,
	CONSTRAINT `recommendations_id` PRIMARY KEY(`id`)
);
