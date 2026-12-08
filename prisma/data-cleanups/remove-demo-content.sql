BEGIN;

-- Remove test activity and related records created by prisma/seed.ts and
-- prisma/demo-content.ts. Preserve site structure, categories, tags, settings,
-- the real administrator profile, and the actual holiday calendar.
DELETE FROM gorkhali_demo.comment_votes
WHERE user_id IN (SELECT id FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid')
   OR comment_id IN (
     SELECT id FROM gorkhali_demo.comments
     WHERE user_id IN (SELECT id FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid')
        OR article_id IN (SELECT id FROM gorkhali_demo.articles WHERE author_id IN (SELECT id FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid'))
   );

DELETE FROM gorkhali_demo.page_views
WHERE id LIKE 'demo-story-view-%'
   OR user_id IN (SELECT id FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid')
   OR article_id IN (SELECT id FROM gorkhali_demo.articles WHERE author_id IN (SELECT id FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid'));

DELETE FROM gorkhali_demo.breaking_news
WHERE id IN ('bn-1', 'bn-2', 'bn-3', 'bn-4', 'bn-5', 'bn-6')
   OR article_id IN (SELECT id FROM gorkhali_demo.articles WHERE author_id IN (SELECT id FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid'));

DELETE FROM gorkhali_demo.article_tags
WHERE article_id IN (SELECT id FROM gorkhali_demo.articles WHERE author_id IN (SELECT id FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid'));

DELETE FROM gorkhali_demo.bookmarks
WHERE user_id IN (SELECT id FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid')
   OR article_id IN (SELECT id FROM gorkhali_demo.articles WHERE author_id IN (SELECT id FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid'));

DELETE FROM gorkhali_demo.comments
WHERE user_id IN (SELECT id FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid')
   OR article_id IN (SELECT id FROM gorkhali_demo.articles WHERE author_id IN (SELECT id FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid'));

DELETE FROM gorkhali_demo.audit_logs
WHERE id = 'demo-editorial-audit'
   OR new_value->>'source' = 'demo'
   OR admin_id IN (SELECT id FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid');

DELETE FROM gorkhali_demo.media_files
WHERE id = 'demo-media-placeholder'
   OR (url = '/images/placeholder-news.svg' AND uploaded_by IN (SELECT id FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid'));

DELETE FROM gorkhali_demo.live_blog_posts
WHERE id LIKE 'demo-live-%'
   OR author_id IN (SELECT id FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid')
   OR live_blog_id IN (SELECT id FROM gorkhali_demo.live_blogs WHERE slug = 'demo-community-festival');

DELETE FROM gorkhali_demo.live_blogs WHERE slug = 'demo-community-festival';
DELETE FROM gorkhali_demo.web_stories WHERE slug = 'demo-from-the-newsroom';
DELETE FROM gorkhali_demo.content_pages WHERE slug = 'demo-editorial-desk';
DELETE FROM gorkhali_demo.menus WHERE id LIKE 'demo-menu-%';
DELETE FROM gorkhali_demo.homepage_sections WHERE section_key LIKE 'demo-%';
DELETE FROM gorkhali_demo.newsletter_subscriptions
WHERE source = 'demo' OR email IN ('nepali-reader@demo.invalid', 'english-reader@demo.invalid');

DELETE FROM gorkhali_demo.gallery_images WHERE gallery_id IN ('g1', 'g2', 'g3', 'g4', 'g5', 'g6');
DELETE FROM gorkhali_demo.galleries WHERE id IN ('g1', 'g2', 'g3', 'g4', 'g5', 'g6');
DELETE FROM gorkhali_demo.reels WHERE video_url = '/videos/demo-reel.mp4';

DELETE FROM gorkhali_demo.matches WHERE id IN ('m1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7');
DELETE FROM gorkhali_demo.tournaments WHERE id IN ('saff-2026', 'icc-cwc-2026', 'sa-games-2026');
DELETE FROM gorkhali_demo.teams WHERE id IN (
  'team-nepal', 'team-bangladesh', 'team-india', 'team-pakistan',
  'team-srilanka', 'team-bhutan', 'team-maldives', 'team-afghanistan'
);
DELETE FROM gorkhali_demo.advertisements
WHERE target_url = 'https://example.com' AND image_url LIKE 'https://picsum.photos/seed/ad-%';

DELETE FROM gorkhali_demo.gold_silver_prices WHERE source = 'Demo data';
DELETE FROM gorkhali_demo.forex_rates WHERE source = 'Demo data';
DELETE FROM gorkhali_demo.rashifal
WHERE ad_date = DATE '2026-12-08'
  AND prediction IN (
    'आज तपाईंको दिन शुभ रहनेछ। आर्थिक लाभको सम्भावना छ.',
    'काममा सफलता मिल्नेछ। परिवारसँगको सम्बन्ध राम्रो रहनेछ।',
    'स्वास्थ्यमा ध्यान दिनुहोस्। यात्रामा सावधान रहनुहोस्।',
    'नयाँ अवसर प्राप्त हुनसक्छ। सामाजिक सम्बन्ध बलियो हुनेछ।',
    'आत्मविश्वास बढ्नेछ। सरकारी कामकाजमा सफलता मिल्नेछ।',
    'बौद्धिक कार्यमा सफलता। अध्ययनमा रुचि बढ्नेछ।',
    'आर्थिक अवस्था सुधारिनेछ। साझेदारीमा लाभ हुनेछ।',
    'सावधानी अपनाउनुहोस्। आवेगमा नआउनुहोस्।',
    'यात्रा लाभदायक हुनेछ। शिक्षामा प्रगति हुनेछ।',
    'कार्यक्षेत्रमा प्रगति हुनेछ। नेतृत्व गुण देखाउनुहोस्।',
    'मित्रताबाट लाभ हुनेछ। सामाजिक कार्यमा सक्रिय रहनुहोस्।',
    'आध्यात्मिक रुचि बढ्नेछ। मानसिक शान्ति प्राप्त हुनेछ.'
  );
DELETE FROM gorkhali_demo.panchang_data WHERE tithi = 'नमुना तिथि' OR nakshatra = 'नमुना नक्षत्र';
DELETE FROM gorkhali_demo.holidays WHERE title = 'नमुना सामुदायिक कार्यक्रम' OR title_en = 'Demo community event';

DELETE FROM gorkhali_demo.articles
WHERE author_id IN (SELECT id FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid');

DELETE FROM gorkhali_demo.users WHERE email LIKE '%@gorkhali-demo.invalid';

COMMIT;
