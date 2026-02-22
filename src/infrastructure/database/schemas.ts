import {
  boolean,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';

export const userRoleEnum = pgEnum('user_role_enum', ['user', 'writer', 'editor', 'admin']);

export const articleStatusEnum = pgEnum('article_status_enum', [
  'draft',
  'published',
  'archived',
  'scheduled',
  'unlisted',
]);

export const membershipTierEnum = pgEnum('membership_tier_enum', [
  'free',
  'member',
  'founding_member',
]);

export const notificationTypeEnum = pgEnum('notification_type_enum', [
  'new_follower',
  'new_clap',
  'new_comment',
  'comment_reply',
  'article_published',
  'mention',
  'publication_invite',
]);

export const publicationRoleEnum = pgEnum('publication_role_enum', ['writer', 'editor', 'admin']);

export const reportReasonEnum = pgEnum('report_reason_enum', [
  'spam',
  'harassment',
  'hate_speech',
  'misinformation',
  'copyright',
  'other',
]);

export const reportStatusEnum = pgEnum('report_status_enum', [
  'pending',
  'reviewed',
  'action_taken',
  'dismissed',
]);

export const users = pgTable(
  'users',
  {
    id: text('id').primaryKey().notNull(),
    username: varchar('username', { length: 50 }).notNull().unique(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    password: varchar('password', { length: 255 }).notNull(),
    lastLoggedInAt: timestamp('last_logged_in_at', { withTimezone: true }),

    // Profile
    name: varchar('name', { length: 100 }).notNull(),
    bio: text('bio'),
    avatar: text('avatar').notNull(),
    coverImageUrl: text('cover_image_url'),

    // Social Links
    websiteUrl: text('website_url'),
    twitterHandle: text('twitter_handle'),
    linkedinUrl: text('linkedin_url'),

    // Settings
    role: userRoleEnum('role').notNull().default('user'),
    membershipTier: membershipTierEnum('membership_tier').notNull().default('free'),
    emailVerified: boolean('email_verified').notNull().default(false),
    isWriter: boolean('is_writer').notNull().default(false),
    allowEmailNotifications: boolean('allow_email_notifications').default(true).notNull(),

    // Monetization
    stripeCustomerId: varchar('stripe_customer_id', { length: 255 }),
    stripeConnectAccountId: varchar('stripe_connect_account_id', {
      length: 255,
    }),

    // Stats
    followerCount: integer('follower_count').notNull().default(0),
    followingCount: integer('following_count').notNull().default(0),

    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('users_email_idx').on(table.email),
    index('users_username_idx').on(table.username),
  ]
);

export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    tokenHash: text('token_hash').notNull(),
    family: uuid('family').notNull(),
    isRevoked: boolean('is_revoked').default(false).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
    userAgent: text('user_agent'),
    ipAddress: varchar('ip_address', { length: 45 }),
  },
  table => [
    index('refresh_tokens_user_id_idx').on(table.userId),
    index('refresh_tokens_token_idx').on(table.tokenHash),
    index('refresh_tokens_expires_at_idx').on(table.expiresAt),
  ]
);

export const userFollows = pgTable(
  'user_follows',
  {
    followerId: text('follower_id').references(() => users.id, {
      onDelete: 'cascade',
    }),
    followingId: text('following_id').references(() => users.id, {
      onDelete: 'cascade',
    }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  table => [
    primaryKey({
      name: 'user_follows_pk',
      columns: [table.followerId, table.followingId],
    }),
    index('user_follows_follower_idx').on(table.followerId),
    index('user_follows_following_idx').on(table.followingId),
  ]
);

export const publications = pgTable(
  'publications',
  {
    id: varchar('id', { length: 75 }).primaryKey(),
    slug: varchar('slug', { length: 255 }).notNull().unique(),
    name: varchar('name', { length: 100 }).notNull(),
    description: text('description'),
    tagline: varchar('tagline', { length: 255 }),

    // Branding
    logoUrl: text('logo_url'),
    headerImageUrl: text('header_image_url'),
    faviconUrl: text('favicon_url'),
    accentColor: varchar('accent_color', { length: 7 }),

    // Settings
    customDomain: varchar('custom_domain', { length: 255 }),
    twitterHandle: text('twitter_handle'),
    facebookPage: text('facebook_page'),

    // Owner
    ownerId: varchar('owner_id', { length: 75 }).references(() => users.id, {
      onDelete: 'cascade',
    }),

    // Stats
    followerCount: integer('follower_count').default(0).notNull(),
    articleCount: integer('article_count').default(0).notNull(),

    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  table => [
    uniqueIndex('publications_slug_unique_idx').on(table.slug),
    index('publications_owner_idx').on(table.ownerId),
  ]
);

export const publicationMembers = pgTable(
  'publication_members',
  {
    publicationId: varchar('publication_id', { length: 75 }).references(() => publications.id, {
      onDelete: 'cascade',
    }),
    userId: varchar('user_id', { length: 75 }).references(() => users.id, {
      onDelete: 'cascade',
    }),
    role: publicationRoleEnum('role').notNull().default('writer'),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  table => [
    primaryKey({
      name: 'publication_members_pk',
      columns: [table.publicationId, table.userId],
    }),
    index('publication_members_publication_idx').on(table.publicationId),
    index('publication_members_user_idx').on(table.userId),
  ]
);

export const publicationFollows = pgTable(
  'publication_follows',
  {
    userId: varchar('user_id', { length: 75 }).references(() => users.id, {
      onDelete: 'cascade',
    }),
    publicationId: varchar('publication_id', { length: 75 }).references(() => publications.id, {
      onDelete: 'cascade',
    }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  table => [
    primaryKey({
      name: 'publication_follows_pk',
      columns: [table.userId, table.publicationId],
    }),
    index('publication_follows_user_idx').on(table.userId),
    index('publication_follows_publication_idx').on(table.publicationId),
  ]
);

export const tags = pgTable(
  'tags',
  {
    id: varchar('id', { length: 75 }).primaryKey(),
    slug: varchar('slug', { length: 255 }).notNull().unique(),
    name: varchar('name', { length: 100 }).notNull(),
    description: text('description'),
    imageUrl: text('image_url'),

    isFeatured: boolean('is_featured').notNull().default(false),

    // Stats
    articleCount: integer('article_count').default(0).notNull(),
    followerCount: integer('follower_count').default(0).notNull(),

    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  table => [
    uniqueIndex('tags_slug_unique_idx').on(table.slug),
    index('tags_featured_idx').on(table.isFeatured),
  ]
);

export const tagFollows = pgTable(
  'tag_follows',
  {
    userId: varchar('user_id', { length: 75 }).references(() => users.id, {
      onDelete: 'cascade',
    }),
    tagId: varchar('tag_id', { length: 75 }).references(() => tags.id, {
      onDelete: 'cascade',
    }),
    createdAt: timestamp('created_at').notNull().defaultNow(),
  },
  table => [
    primaryKey({
      name: 'tag_follows_pk',
      columns: [table.userId, table.tagId],
    }),
    index('tag_follows_user_idx').on(table.userId),
    index('tag_follows_tag_idx').on(table.tagId),
  ]
);

export const series = pgTable(
  'series',
  {
    id: varchar('id', { length: 75 }).primaryKey(),
    slug: varchar('slug', { length: 255 }).notNull(),
    title: varchar('title', { length: 100 }).notNull(),
    description: text('description'),
    coverImageUrl: text('cover_image_url'),

    authorId: varchar('author_id', { length: 75 })
      .notNull()
      .references(() => users.id, {
        onDelete: 'cascade',
      }),
    publicationId: varchar('publication_id', { length: 75 }).references(() => publications.id, {
      onDelete: 'set null',
    }),

    // Stats
    articleCount: integer('article_count').default(0).notNull(),

    createdAt: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updated_at').notNull().defaultNow(),
  },
  table => [
    uniqueIndex('series_author_slug_unique_idx').on(table.authorId, table.slug),
    index('series_publication_idx').on(table.publicationId),
    index('series_author_idx').on(table.authorId),
  ]
);

export const articles = pgTable(
  'articles',
  {
    id: varchar('id', { length: 75 }).primaryKey(),
    slug: text('slug').notNull(),

    // Content
    title: varchar('title', { length: 300 }).notNull(),
    subtitle: text('subtitle'),
    content: text('content').notNull(),
    excerpt: text('excerpt'),

    // SEO & Meta
    metaTitle: text('meta_title'),
    metaDescription: text('meta_description'),
    canonicalUrl: text('canonical_url'),

    // Media
    coverImageUrl: text('cover_image_url'),
    coverrImageAlt: text('cover_image_alt'),
    coverImageCaption: text('cover_image_caption'),

    // Authorship
    authorId: varchar('author_id', { length: 75 })
      .notNull()
      .references(() => users.id, {
        onDelete: 'cascade',
      }),
    publicationId: varchar('publication_id', { length: 75 }).references(() => publications.id, {
      onDelete: 'set null',
    }),
    seriesId: varchar('series_id', { length: 75 }).references(() => series.id, {
      onDelete: 'set null',
    }),
    seriesOrder: integer('series_order'),

    // Status and Visibility
    status: articleStatusEnum('status').notNull().default('draft'),
    isMemberOnly: boolean('is_member_only').notNull().default(false),
    isPinned: boolean('is_pinned').notNull().default(false),
    allowComments: boolean('allow_comments').notNull().default(true),

    // Reading
    readingTimeMinutes: integer('reading_time_minutes').notNull().default(0),
    wordCount: integer('word_count').notNull().default(0),

    // Status (denormalized)
    viewCount: integer('view_count').notNull().default(0),
    readCount: integer('read_count').notNull().default(0),
    clapCount: integer('clap_count').notNull().default(0),
    commentCount: integer('comment_count').notNull().default(0),
    bookmarkCount: integer('bookmark_count').notNull().default(0),

    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    publishedAt: timestamp('published_at'),
    scheduledAt: timestamp('scheduled_at'),
  },
  table => [
    uniqueIndex('articles_author_slug_unique_idx').on(table.authorId, table.slug),
    index('articles_author_idx').on(table.authorId),
    index('articles_publication_idx').on(table.publicationId),
    index('articles_series_idx').on(table.seriesId),
    index('articles_status_idx').on(table.status),
    index('articles_published_at_idx').on(table.publishedAt),
  ]
);

export const articleTags = pgTable(
  'article_tags',
  {
    articleId: varchar('article_id', { length: 75 })
      .notNull()
      .references(() => articles.id, {
        onDelete: 'cascade',
      }),
    tagId: varchar('tag_id', { length: 75 })
      .notNull()
      .references(() => tags.id, {
        onDelete: 'cascade',
      }),
    isPrimary: boolean('is_primary').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => [
    primaryKey({
      name: 'article_tags_pk',
      columns: [table.articleId, table.tagId],
    }),
    index('article_tags_article_idx').on(table.articleId),
    index('article_tags_tag_idx').on(table.tagId),
  ]
);

export const articleRevisions = pgTable(
  'article_revisions',
  {
    id: varchar('id', { length: 75 }).primaryKey(),
    articleId: varchar('article_id', { length: 75 })
      .notNull()
      .references(() => articles.id, { onDelete: 'cascade' }),
    title: varchar('title', { length: 300 }).notNull(),
    subtitle: text('sub_title'),
    content: text('content').notNull(),

    revisionNumber: integer('revision_number').notNull(),
    createdBy: varchar('created_by', { length: 75 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => [uniqueIndex('article_revisions_unique_idx').on(table.articleId, table.revisionNumber)]
);

export const claps = pgTable(
  'claps',
  {
    id: varchar('id', { length: 75 }).primaryKey(),
    articleId: varchar('article_id', { length: 75 })
      .notNull()
      .references(() => articles.id, { onDelete: 'cascade' }),
    userId: varchar('user_id', { length: 75 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    count: integer('count').notNull().default(1),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => [
    uniqueIndex('claps_unique_idx').on(table.articleId, table.userId),
    index('claps_article_idx').on(table.articleId),
    index('claps_user_idx').on(table.userId),
  ]
);

export const comments = pgTable(
  'comments',
  {
    id: varchar('id', { length: 75 }).primaryKey(),
    articleId: varchar('article_id', { length: 75 })
      .notNull()
      .references(() => articles.id, { onDelete: 'cascade' }),
    authorId: varchar('author_id', { length: 75 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    // Nested comments
    parentId: varchar('parent_id', { length: 75 }),
    rootId: varchar('root_id', { length: 75 }),
    depth: integer('depth').notNull().default(0),

    content: text('content').notNull(),

    // Stats
    clapCount: integer('clap_count').notNull().default(0),
    replyCount: integer('reply_count').notNull().default(0),

    // Moderation
    isEdited: boolean('is_edited').notNull().default(false),
    isHidden: boolean('is_hidden').notNull().default(false),

    // Timestamps
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => [
    index('comments_article_idx').on(table.articleId),
    index('comments_author_idx').on(table.authorId),
    index('comments_parent_idx').on(table.parentId),
    index('comments_root_idx').on(table.rootId),
  ]
);

export const commentClaps = pgTable(
  'comment_claps',
  {
    commentId: varchar('comment_id', { length: 75 })
      .notNull()
      .references(() => comments.id, { onDelete: 'cascade' }),
    userId: varchar('user_id', { length: 75 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    count: integer('count').notNull().default(1),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => [
    primaryKey({
      name: 'comment_claps_pk',
      columns: [table.commentId, table.userId],
    }),
    index('comment_claps_comment_idx').on(table.commentId),
    index('comment_claps_user_idx').on(table.userId),
  ]
);

export const redingLists = pgTable(
  'reding_lists',
  {
    id: varchar('id', { length: 75 }).primaryKey(),
    userId: varchar('user_id', { length: 75 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    name: varchar('name', { length: 100 }).notNull(),
    description: text('description'),
    isPublic: boolean('is_public').notNull().default(false),
    articleCount: integer('article_count').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  table => [index('reding_lists_user_idx').on(table.userId)]
);

export const bookmarks = pgTable(
  'bookmarks',
  {
    userId: varchar('user_id', { length: 75 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    articleId: varchar('article_id', { length: 75 })
      .notNull()
      .references(() => articles.id, { onDelete: 'cascade' }),
    listId: varchar('list_id', { length: 75 }).references(() => redingLists.id, {
      onDelete: 'set null',
    }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => [
    primaryKey({
      name: 'bookmarks_pk',
      columns: [table.userId, table.articleId],
    }),
    index('bookmarks_user_idx').on(table.userId),
    index('bookmarks_article_idx').on(table.articleId),
    index('bookmarks_list_idx').on(table.listId),
  ]
);

export const readingHistory = pgTable(
  'reading_history',
  {
    id: varchar('id', { length: 75 }).primaryKey(),
    userId: varchar('user_id', { length: 75 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    articleId: varchar('article_id', { length: 75 })
      .notNull()
      .references(() => articles.id, { onDelete: 'cascade' }),
    readPercentage: integer('read_percentage').notNull().default(0),
    isCompleted: boolean('is_completed').notNull().default(false),
    timeSpentSeconds: integer('time_spent_seconds').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
    completedAt: timestamp('completed_at'),
  },
  table => [
    uniqueIndex('reading_history_unique_idx').on(table.userId, table.articleId),
    index('reading_history_user_idx').on(table.userId),
    index('reading_history_article_idx').on(table.articleId),
  ]
);

export const notifications = pgTable(
  'notifications',
  {
    id: varchar('id', { length: 75 }).primaryKey(),
    userId: varchar('user_id', { length: 75 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    type: notificationTypeEnum('type').notNull(),

    // Polymorphic references
    actorId: varchar('actor_id', { length: 75 }).references(() => users.id, {
      onDelete: 'cascade',
    }),
    articleId: varchar('article_id', { length: 75 }).references(() => articles.id, {
      onDelete: 'cascade',
    }),
    commentId: varchar('comment_id', { length: 75 }).references(() => comments.id, {
      onDelete: 'cascade',
    }),

    data: jsonb('data'),
    isRead: boolean('is_read').notNull().default(false),
    readAt: timestamp('read_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => [
    index('notifications_user_idx').on(table.userId),
    index('notifications_user_unread_idx').on(table.userId, table.isRead),
    index('notifications_created_at_idx').on(table.createdAt),
  ]
);

export const emailSubscribers = pgTable(
  'email_subscribers',
  {
    id: varchar('id', { length: 75 }).primaryKey(),
    email: varchar('email', { length: 255 }).notNull().unique(),
    userId: varchar('user_id', { length: 75 }).references(() => users.id, {
      onDelete: 'set null',
    }),
    publicationId: varchar('publication_id', { length: 75 }).references(() => publications.id, {
      onDelete: 'cascade',
    }),
    authorId: varchar('author_id', { length: 75 }).references(() => users.id, {
      onDelete: 'cascade',
    }),

    isConfirmed: boolean('is_confirmed').default(false).notNull(),
    confirmToken: varchar('confirm_token', { length: 100 }),
    unsubscribeToken: varchar('unsubscribe_token', { length: 100 }).notNull(),

    createdAt: timestamp('created_at').defaultNow().notNull(),
    confirmedAt: timestamp('confirmed_at'),
    unsubscribedAt: timestamp('unsubscribed_at'),
  },
  table => [
    uniqueIndex('email_subs_email_publication_idx').on(table.email, table.publicationId),
    uniqueIndex('email_subscribers_email_author_idx').on(table.email, table.authorId),
  ]
);

export const reports = pgTable(
  'reports',
  {
    id: varchar('id', { length: 75 }).primaryKey(),
    reporterId: varchar('reporter_id', { length: 75 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    // What's being reported
    articleId: varchar('article_id', { length: 75 }).references(() => articles.id, {
      onDelete: 'cascade',
    }),
    commentId: varchar('comment_id', { length: 75 }).references(() => comments.id, {
      onDelete: 'cascade',
    }),
    userId: varchar('user_id', { length: 75 }).references(() => users.id, {
      onDelete: 'cascade',
    }),

    reason: reportReasonEnum('reason').notNull(),
    description: text('description'),
    status: reportStatusEnum('status').default('pending').notNull(),

    reviewedBy: varchar('reviewed_by', { length: 75 }).references(() => users.id),
    reviewedAt: timestamp('reviewed_at'),
    resolution: text('resolution'),

    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  table => [
    index('reports_reporter_idx').on(table.reporterId),
    index('reports_status_idx').on(table.status),
  ]
);
