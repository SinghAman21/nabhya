import { db } from "@nabhya/db";
import { Global, Module } from "@nestjs/common";

export const DB_TOKEN = "DRIZZLE_DB";

/**
 * Global module that provides the Drizzle database instance.
 * Decorated with @Global() so any module can inject it without
 * needing to import DatabaseModule explicitly.
 *
 * Inject with: @Inject(DB_TOKEN) private db: typeof db
 *
 * Schema changes are applied explicitly with pnpm db:migrate. Boot must never
 * push the schema: push updates tables without advancing migration history.
 */
@Global()
@Module({
	providers: [
		{
			provide: DB_TOKEN,
			useValue: db,
		},
	],
	exports: [DB_TOKEN],
})
export class DatabaseModule {}
