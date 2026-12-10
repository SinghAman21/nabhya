import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import dotenv from "dotenv";
import { Client } from "pg";

/**
 * One-time repair for development databases where db:push applied 0016–0019
 * without updating Drizzle's migration history. This does not run SQL from
 * those migrations: it verifies their effects and records their hashes.
 *
 * Run without --apply to audit. Stop the server and take a backup before --apply.
 */
dotenv.config({ path: "../../apps/server/.env" });

const apply = process.argv.includes("--apply");
const url = process.env.DIRECT_URL || process.env.DATABASE_URL;
if (!url) throw new Error("DIRECT_URL or DATABASE_URL is required");

const migrationDir = resolve("src/migrations");
const journal = JSON.parse(
	readFileSync(resolve(migrationDir, "meta/_journal.json"), "utf8"),
) as { entries: Array<{ tag: string; when: number }> };
const baseline = journal.entries.find(
	(entry) => entry.tag === "0015_remove_legacy_post_tags",
);
const pushed = [
	"0016_hours_served",
	"0017_org_soft_delete",
	"0018_payout_profiles_and_transfers",
	"0019_payout_notification_types",
].map((tag) => {
	const entry = journal.entries.find((candidate) => candidate.tag === tag);
	if (!entry) throw new Error(`Migration ${tag} is missing from the journal`);
	const sql = readFileSync(resolve(migrationDir, `${tag}.sql`));
	return {
		tag,
		when: entry.when,
		hash: createHash("sha256").update(sql).digest("hex"),
	};
});
if (!baseline) throw new Error("Migration 0015 is missing from the journal");

const requiredColumns: Record<string, string[]> = {
	event_applications: ["hours_served"],
	organizations: ["status_reason", "deleted_at", "deleted_by"],
	organization_payout_profiles: [
		"id",
		"organization_id",
		"legal_entity_name",
		"business_type",
		"pan",
		"bank_account_encrypted",
		"bank_account_last4",
		"ifsc",
		"bank_name",
		"bank_branch",
		"account_holder_name",
		"signatory_name",
		"signatory_email",
		"signatory_phone",
		"signatory_dob",
		"signatory_pan",
		"signatory_address",
		"razorpay_account_id",
		"razorpay_stakeholder_id",
		"razorpay_status",
		"status_reason",
		"requirements_due",
		"is_penny_drop_verified",
		"penny_drop_registered_name",
		"activated_at",
		"created_at",
		"updated_at",
	],
	donations: [
		"wants_80g",
		"donor_pan",
		"donor_address",
		"platform_fee_minor",
		"transfer_amount_minor",
		"destination_account_id",
		"razorpay_transfer_id",
		"transfer_status",
		"transfer_failure_reason",
	],
};
const requiredEnums: Record<string, string[]> = {
	org_status: ["DELETED"],
	razorpay_onboarding_status: [
		"NOT_STARTED",
		"SUBMITTED",
		"UNDER_REVIEW",
		"ACTIVATED",
		"NEEDS_CLARIFICATION",
		"REJECTED",
		"SUSPENDED",
	],
	transfer_status: ["PENDING", "PROCESSED", "FAILED", "REVERSED"],
	notification_type: ["PAYOUT_ACTIVATED", "PAYOUT_ONBOARDING_FAILED"],
};
const requiredIndexes = [
	"org_payout_profiles_org_unique",
	"org_payout_profiles_rzp_acc_unique",
	"org_payout_profiles_status_idx",
];
const requiredConstraints = [
	"organizations_deleted_by_users_id_fk",
	"organization_payout_profiles_organization_id_organizations_id_fk",
];

const client = new Client({
	connectionString: url,
	connectionTimeoutMillis: 10_000,
});
let inTransaction = false;
try {
	await client.connect();
	if (apply) {
		await client.query("BEGIN");
		inTransaction = true;
		await client.query(
			"LOCK TABLE drizzle.__drizzle_migrations IN EXCLUSIVE MODE",
		);
	}

	const history = await client.query<{ created_at: string }>(
		"SELECT created_at FROM drizzle.__drizzle_migrations ORDER BY created_at DESC LIMIT 1",
	);
	if (Number(history.rows[0]?.created_at) !== baseline.when) {
		throw new Error(
			"Expected migration history to stop at 0015; refusing to change it",
		);
	}
	const missing: string[] = [];
	for (const [table, names] of Object.entries(requiredColumns)) {
		const result = await client.query<{ column_name: string }>(
			"SELECT column_name FROM information_schema.columns WHERE table_schema = 'public' AND table_name = $1",
			[table],
		);
		const found = new Set(result.rows.map((row) => row.column_name));
		for (const name of names)
			if (!found.has(name)) missing.push(`${table}.${name}`);
	}
	for (const [name, labels] of Object.entries(requiredEnums)) {
		const result = await client.query<{ enumlabel: string }>(
			"SELECT e.enumlabel FROM pg_enum e JOIN pg_type t ON t.oid = e.enumtypid JOIN pg_namespace n ON n.oid = t.typnamespace WHERE n.nspname = 'public' AND t.typname = $1",
			[name],
		);
		const found = new Set(result.rows.map((row) => row.enumlabel));
		for (const label of labels)
			if (!found.has(label)) missing.push(`${name}.${label}`);
	}
	for (const name of requiredIndexes) {
		const result = await client.query(
			"SELECT 1 FROM pg_indexes WHERE schemaname = 'public' AND indexname = $1",
			[name],
		);
		if (!result.rowCount) missing.push(`index ${name}`);
	}
	for (const name of requiredConstraints) {
		const result = await client.query(
			"SELECT 1 FROM pg_constraint c JOIN pg_namespace n ON n.oid = c.connamespace WHERE n.nspname = 'public' AND c.conname = $1",
			[name],
		);
		if (!result.rowCount) missing.push(`constraint ${name}`);
	}
	if (missing.length) {
		throw new Error(
			`Schema does not match migrations 0016–0019:\n${missing.join("\n")}`,
		);
	}
	const waitlist = await client.query(
		"SELECT to_regclass('public.waitlist_entries') AS table_name",
	);
	if (waitlist.rows[0]?.table_name) {
		throw new Error(
			"waitlist_entries already exists; inspect migration 0020 before repairing history",
		);
	}

	if (!apply) {
		console.log(
			"Schema matches 0016–0019; history stops at 0015. Run again with --apply after a backup.",
		);
	} else {
		for (const entry of pushed) {
			await client.query(
				"INSERT INTO drizzle.__drizzle_migrations (hash, created_at) VALUES ($1, $2)",
				[entry.hash, entry.when],
			);
		}
		await client.query("COMMIT");
		inTransaction = false;
		console.log("Recorded 0016–0019. Run pnpm db:migrate to apply 0020.");
	}
} catch (error) {
	if (inTransaction) await client.query("ROLLBACK");
	throw error;
} finally {
	await client.end().catch(() => {});
}
