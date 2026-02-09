SELECT tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'feed_posts';

SELECT * FROM pg_policies WHERE tablename = 'feed_posts';
