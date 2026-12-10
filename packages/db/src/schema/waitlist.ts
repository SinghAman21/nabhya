import {
	pgTable,
	timestamp,
	uniqueIndex,
	uuid,
	varchar,
} from "drizzle-orm/pg-core";

export const waitlistEntries = pgTable(
	"waitlist_entries",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		ngoName: varchar("ngo_name", { length: 160 }).notNull(),
		website: varchar("website", { length: 500 }),
		email: varchar("email", { length: 254 }).notNull(),
		createdAt: timestamp("created_at", { withTimezone: true })
			.defaultNow()
			.notNull(),
	},
	(table) => [uniqueIndex("waitlist_entries_email_unique").on(table.email)],
);
