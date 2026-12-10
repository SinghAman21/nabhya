import type { db as Db } from "@nabhya/db";
import { waitlistEntries } from "@nabhya/db/schema";
import type { JoinWaitlistInput, WaitlistQuery } from "@nabhya/shared";
import { ConflictException, Inject, Injectable } from "@nestjs/common";
import { count, desc } from "drizzle-orm";
import { DB_TOKEN } from "../../common/database";

@Injectable()
export class WaitlistService {
	constructor(@Inject(DB_TOKEN) private readonly db: typeof Db) {}

	async join(input: JoinWaitlistInput) {
		const email = input.email.trim().toLowerCase();
		const [entry] = await this.db
			.insert(waitlistEntries)
			.values({
				ngoName: input.ngoName.trim(),
				website: input.website?.trim() || null,
				email,
			})
			.onConflictDoNothing({ target: waitlistEntries.email })
			.returning({ id: waitlistEntries.id });
		if (!entry)
			throw new ConflictException("This email is already on the waitlist.");
		return { id: entry.id };
	}

	async list(query: WaitlistQuery) {
		const offset = (query.page - 1) * query.limit;
		const [[totalRow], items] = await Promise.all([
			this.db.select({ value: count() }).from(waitlistEntries),
			this.db
				.select()
				.from(waitlistEntries)
				.orderBy(desc(waitlistEntries.createdAt), desc(waitlistEntries.id))
				.limit(query.limit)
				.offset(offset),
		]);
		const total = totalRow?.value ?? 0;
		return {
			items,
			meta: {
				page: query.page,
				limit: query.limit,
				total,
				totalPages: Math.ceil(total / query.limit),
				hasMore: offset + items.length < total,
			},
		};
	}
}
