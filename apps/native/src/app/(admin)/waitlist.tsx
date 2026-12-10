import type { Paginated, WaitlistEntry } from "@nabhya/shared";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Linking, View } from "react-native";
import { AdminScreen } from "@/components/admin/list-chrome";
import {
	EmptyState,
	ErrorState,
	SkeletonList,
	Surface,
} from "@/components/screen-shell";
import { Button } from "@/components/ui/button";
import { Body, Caption, Label } from "@/components/ui/typography";
import { useTheme } from "@/hooks/use-theme";
import { useMedia } from "@/hooks/useMedia";
import { apiErrorMessage, http, queryKeys } from "@/lib/api";

export default function AdminWaitlist() {
	const { spacing, colors } = useTheme();
	const { isDesktop } = useMedia();
	const [page, setPage] = useState(1);
	const query = useQuery({
		queryKey: queryKeys.adminWaitlist(page),
		queryFn: () =>
			http.getPage<WaitlistEntry>("/waitlist/admin", { page, limit: 50 }),
	});
	const data = query.data as Paginated<WaitlistEntry> | undefined;
	return (
		<AdminScreen
			title="NGO waitlist"
			subtitle="Organisations interested in joining Nabhya"
			refreshing={query.isRefetching}
			onRefresh={() => void query.refetch()}
		>
			{query.isPending ? (
				<SkeletonList count={5} />
			) : query.isError ? (
				<ErrorState
					message={apiErrorMessage(query.error)}
					onRetry={() => void query.refetch()}
				/>
			) : !data?.items.length ? (
				<EmptyState
					title="No submissions yet"
					description="NGOs who join the waitlist will appear here."
				/>
			) : (
				<View style={{ gap: spacing[3] }}>
					<Caption>
						{data.meta.total}{" "}
						{data.meta.total === 1 ? "submission" : "submissions"} · Page {page}{" "}
						of {data.meta.totalPages}
					</Caption>
					<Surface style={{ padding: 0 }}>
						{isDesktop && (
							<View
								style={{
									flexDirection: "row",
									padding: spacing[4],
									borderBottomWidth: 1,
									borderBottomColor: colors.border.hairline,
								}}
							>
								<Label style={{ flex: 2 }}>NGO</Label>
								<Label style={{ flex: 2 }}>Email</Label>
								<Label style={{ flex: 2 }}>Website</Label>
								<Label style={{ flex: 1 }}>Joined</Label>
							</View>
						)}
						{data.items.map((entry) => (
							<View
								key={entry.id}
								style={{
									flexDirection: isDesktop ? "row" : "column",
									gap: spacing[2],
									padding: spacing[4],
									borderBottomWidth: 1,
									borderBottomColor: colors.border.hairline,
								}}
							>
								<Body style={{ flex: isDesktop ? 2 : undefined }}>
									{entry.ngoName}
								</Body>
								<Body
									style={{ flex: isDesktop ? 2 : undefined }}
									onPress={() => void Linking.openURL(`mailto:${entry.email}`)}
								>
									{entry.email}
								</Body>
								<Body
									style={{ flex: isDesktop ? 2 : undefined }}
									onPress={
										entry.website
											? () => void Linking.openURL(entry.website as string)
											: undefined
									}
								>
									{entry.website ?? "—"}
								</Body>
								<Caption style={{ flex: isDesktop ? 1 : undefined }}>
									{new Date(entry.createdAt).toLocaleDateString()}
								</Caption>
							</View>
						))}
					</Surface>
					<View
						style={{ flexDirection: "row", justifyContent: "space-between" }}
					>
						<Button
							variant="outline"
							disabled={page === 1}
							onPress={() => setPage((value) => value - 1)}
						>
							Previous
						</Button>
						<Button
							variant="outline"
							disabled={!data.meta.hasMore}
							onPress={() => setPage((value) => value + 1)}
						>
							Next
						</Button>
					</View>
				</View>
			)}
		</AdminScreen>
	);
}
