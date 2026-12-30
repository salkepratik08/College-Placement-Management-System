SELECT TABLE_NAME,CONSTRAINT_NAME,DELETE_RULE,UPDATE_RULE FROM information_schema.referential_constraints WHERE constraint_schema=DATABASE();
SELECT TABLE_NAME,INDEX_NAME,GROUP_CONCAT(column_name ORDER BY seq_in_index) FROM information_schema.statistics WHERE table_schema=DATABASE() AND non_unique=0 GROUP BY TABLE_NAME,INDEX_NAME;
SELECT TABLE_NAME,COLUMN_NAME,IS_NULLABLE FROM information_schema.columns WHERE table_schema=DATABASE();
SELECT constraint_name FROM information_schema.check_constraints WHERE constraint_schema=DATABASE();
