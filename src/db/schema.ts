import {
  boolean,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
  index,
} from "drizzle-orm/pg-core";

export const scrapeJobs = pgTable("scrape_jobs", {
  id: uuid("id").defaultRandom().primaryKey(),
  keywords: text("keywords").notNull(),
  requested: integer("requested").notNull(),
  found: integer("found").notNull().default(0),
  checked: integer("checked").notNull().default(0),
  inactiveSkipped: integer("inactive_skipped").notNull().default(0),
  status: text("status").notNull().default("running"),
  error: text("error"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const scrapedVideos = pgTable(
  "scraped_videos",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    jobId: uuid("job_id")
      .notNull()
      .references(() => scrapeJobs.id, { onDelete: "cascade" }),
    position: integer("position").notNull(),
    videoId: text("video_id").notNull(),
    url: text("url").notNull(),
    title: text("title").notNull().default(""),
    channel: text("channel").notNull().default(""),
    duration: text("duration").notNull().default(""),
    views: text("views").notNull().default(""),
    published: text("published").notNull().default(""),
    thumbnail: text("thumbnail").notNull().default(""),
    keyword: text("keyword").notNull().default(""),
    active: boolean("active").notNull().default(true),
  },
  (t) => [index("scraped_videos_job_idx").on(t.jobId)],
);

export type ScrapeJob = typeof scrapeJobs.$inferSelect;
export type ScrapedVideo = typeof scrapedVideos.$inferSelect;
