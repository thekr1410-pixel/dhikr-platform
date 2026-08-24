ALTER TABLE `tasks` MODIFY COLUMN `assignee` enum('عبدالله زاهر الشهري','عبدالله ناصر الشهري','عبدالله زاهر','عبدالله ناصر','أخرى') NOT NULL;
UPDATE `tasks` SET `assignee` = 'عبدالله زاهر' WHERE `assignee` = 'عبدالله زاهر الشهري';
UPDATE `tasks` SET `assignee` = 'عبدالله ناصر' WHERE `assignee` = 'عبدالله ناصر الشهري';
UPDATE `recommendations` SET `assignee` = 'عبدالله زاهر' WHERE `assignee` IN ('عبدالله زاهر الشهري', 'عبدالله علي الشهري');
UPDATE `recommendations` SET `assignee` = 'عبدالله ناصر' WHERE `assignee` = 'عبدالله ناصر الشهري';
ALTER TABLE `tasks` MODIFY COLUMN `assignee` enum('عبدالله زاهر','عبدالله ناصر','أخرى') NOT NULL;
