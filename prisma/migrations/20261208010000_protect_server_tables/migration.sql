-- Prisma accesses these tables through its server-side database role.
-- Supabase browser roles have no direct access to the application tables.
DO $$
DECLARE
  app_table text;
  api_role text;
BEGIN
  FOREACH app_table IN ARRAY ARRAY[
    'users', 'accounts', 'sessions', 'verification_tokens',
    'password_reset_tokens', 'email_verification_tokens', 'categories', 'tags',
    'articles', 'article_tags', 'comments', 'comment_votes',
    'bookmarks', 'media_files', 'tournaments', 'teams',
    'matches', 'reels', 'galleries', 'gallery_images',
    'ad_positions', 'advertisements', 'breaking_news', 'web_stories',
    'page_views', 'site_settings', 'newsletter_subscriptions', 'quick_links',
    'audit_logs', 'holidays', 'panchang_data', 'gold_silver_prices',
    'forex_rates', 'rashifal', 'content_pages', 'menus',
    'homepage_sections', 'live_blogs', 'live_blog_posts'
  ] LOOP
    EXECUTE format('ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY', current_schema(), app_table);
    FOR api_role IN SELECT rolname FROM pg_roles WHERE rolname IN ('anon', 'authenticated')
    LOOP
      EXECUTE format('REVOKE ALL ON TABLE %I.%I FROM %I', current_schema(), app_table, api_role);
    END LOOP;
  END LOOP;
END
$$;
