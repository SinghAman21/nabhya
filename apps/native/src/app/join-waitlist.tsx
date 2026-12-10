import { joinWaitlistSchema } from "@nabhya/shared";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useTheme } from "@/hooks/use-theme";
import { apiErrorMessage, http } from "@/lib/api";

export default function JoinWaitlistNative() {
	const { colors } = useTheme();
	const [ngoName, setNgoName] = useState("");
	const [website, setWebsite] = useState("");
	const [email, setEmail] = useState("");
	const [error, setError] = useState("");
	const [pending, setPending] = useState(false);
	const [complete, setComplete] = useState(false);
	async function submit() {
		const result = joinWaitlistSchema.safeParse({ ngoName, website, email });
		if (!result.success) {
			setError(result.error.issues[0]?.message ?? "Check your details.");
			return;
		}
		setError("");
		setPending(true);
		try {
			await http.post("/waitlist", { ngoName, website, email });
			setComplete(true);
		} catch (cause) {
			setError(apiErrorMessage(cause));
		} finally {
			setPending(false);
		}
	}
	const inputStyle = {
		borderWidth: 1,
		borderColor: colors.border.medium,
		padding: 14,
		borderRadius: 8,
		color: colors.text.primary,
	};
	return (
		<ScrollView
			style={{ flex: 1, backgroundColor: colors.background.warm }}
			contentContainerStyle={{ padding: 24, gap: 15 }}
		>
			<Text
				style={{ color: colors.text.primary, fontSize: 28, fontWeight: "600" }}
			>
				{complete ? "You’re on the list" : "Join the NGO waitlist"}
			</Text>
			<Text style={{ color: colors.text.secondary }}>
				{complete
					? `We’ll write to ${email.trim()} when it’s your turn.`
					: "Tell us about your organisation. We’ll email you when a place opens on Nabhya."}
			</Text>
			{!complete && (
				<View style={{ gap: 12 }}>
					<Text style={{ color: colors.text.primary }}>NGO name</Text>
					<TextInput
						style={inputStyle}
						value={ngoName}
						onChangeText={setNgoName}
						placeholder="Your organisation’s name"
						autoCapitalize="words"
					/>
					<Text style={{ color: colors.text.primary }}>Website (optional)</Text>
					<TextInput
						style={inputStyle}
						value={website}
						onChangeText={setWebsite}
						placeholder="https://yourngo.org"
						autoCapitalize="none"
						keyboardType="url"
					/>
					<Text style={{ color: colors.text.primary }}>Email address</Text>
					<TextInput
						style={inputStyle}
						value={email}
						onChangeText={setEmail}
						placeholder="you@yourngo.org"
						autoCapitalize="none"
						keyboardType="email-address"
					/>
					{error ? (
						<Text
							accessibilityRole="alert"
							style={{ color: colors.error.main }}
						>
							{error}
						</Text>
					) : null}
					<Pressable
						accessibilityRole="button"
						disabled={pending}
						onPress={() => void submit()}
						style={{
							backgroundColor: colors.primary.main,
							padding: 16,
							borderRadius: 8,
							alignItems: "center",
						}}
					>
						<Text style={{ color: colors.primary.contrast }}>
							{pending ? "Sending…" : "Join the waitlist"}
						</Text>
					</Pressable>
				</View>
			)}
		</ScrollView>
	);
}
