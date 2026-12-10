import { joinWaitlistSchema } from "@nabhya/shared";
import { type FormEvent, useState } from "react";
import { landingColors } from "@/constants/design-system";
import { apiErrorMessage } from "@/lib/api";
import { http } from "@/lib/api/http";
import "@/components/landing/landing.css";

const style = Object.fromEntries(
	Object.entries(landingColors).map(([name, value]) => [
		`--landing-${name}`,
		value,
	]),
) as React.CSSProperties;

export default function JoinWaitlist() {
	const [ngoName, setNgoName] = useState("");
	const [website, setWebsite] = useState("");
	const [email, setEmail] = useState("");
	const [errors, setErrors] = useState<Record<string, string>>({});
	const [pending, setPending] = useState(false);
	const [complete, setComplete] = useState(false);

	async function submit(event: FormEvent<HTMLFormElement>) {
		event.preventDefault();
		const result = joinWaitlistSchema.safeParse({ ngoName, website, email });
		if (!result.success) {
			setErrors(
				Object.fromEntries(
					result.error.issues.map((issue) => [
						String(issue.path[0]),
						issue.message,
					]),
				),
			);
			return;
		}
		setErrors({});
		setPending(true);
		try {
			await http.post("/waitlist", { ngoName, website, email });
			setComplete(true);
		} catch (error) {
			setErrors({ form: apiErrorMessage(error) });
		} finally {
			setPending(false);
		}
	}

	return (
		<div className="nabhya-landing waitlist-page" style={style}>
			<header className="landing-container waitlist-header">
				<a href="/" className="waitlist-brand" aria-label="Nabhya home">
					Nabhya<span>.</span>
				</a>
				<a href="/" className="landing-text-link">
					Back to home <span aria-hidden="true">↗</span>
				</a>
			</header>
			<main className="landing-container waitlist-main">
				<div className="waitlist-intro">
					<p className="landing-eyebrow">
						<span /> FOR NGOs
					</p>
					<h1>
						Good work deserves
						<br />
						<em>good company.</em>
					</h1>
					<p>
						Tell us about your organisation. We’ll email you when a place opens
						on Nabhya.
					</p>
					<div className="waitlist-note">
						<strong>One short form.</strong>
						<br />
						Your NGO name, website if you have one, and the email where we can
						reach you.
					</div>
				</div>
				<div className="waitlist-panel">
					{complete ? (
						<div role="status" className="waitlist-success">
							<p className="landing-eyebrow">YOU’RE ON THE LIST</p>
							<h2>We’ll be in touch.</h2>
							<p>
								Thanks for telling us about {ngoName.trim()}. We’ll write to{" "}
								{email.trim()} when it’s your turn.
							</p>
							<a className="landing-button landing-button-primary" href="/">
								Back to Nabhya
							</a>
						</div>
					) : (
						<form onSubmit={submit} noValidate>
							<h2>Join the waitlist</h2>
							<p className="waitlist-form-subtitle">
								Share a few details so we can get in touch.
							</p>
							<label htmlFor="ngo-name">NGO name</label>
							<input
								id="ngo-name"
								name="ngoName"
								autoComplete="organization"
								value={ngoName}
								onChange={(event) => setNgoName(event.target.value)}
								aria-invalid={!!errors.ngoName}
								aria-describedby={errors.ngoName ? "ngo-error" : undefined}
								maxLength={160}
								required
								placeholder="Your organisation’s name"
							/>
							{errors.ngoName && (
								<p id="ngo-error" className="waitlist-error">
									{errors.ngoName}
								</p>
							)}
							<label htmlFor="website">
								Website <span>Optional</span>
							</label>
							<input
								id="website"
								name="website"
								type="url"
								autoComplete="url"
								value={website}
								onChange={(event) => setWebsite(event.target.value)}
								aria-invalid={!!errors.website}
								aria-describedby={errors.website ? "website-error" : undefined}
								maxLength={500}
								placeholder="https://yourngo.org"
							/>
							{errors.website && (
								<p id="website-error" className="waitlist-error">
									{errors.website}
								</p>
							)}
							<label htmlFor="email">Email address</label>
							<input
								id="email"
								name="email"
								type="email"
								autoComplete="email"
								value={email}
								onChange={(event) => setEmail(event.target.value)}
								aria-invalid={!!errors.email}
								aria-describedby={errors.email ? "email-error" : undefined}
								maxLength={254}
								required
								placeholder="you@yourngo.org"
							/>
							{errors.email && (
								<p id="email-error" className="waitlist-error">
									{errors.email}
								</p>
							)}
							{errors.form && (
								<p role="alert" className="waitlist-error waitlist-form-error">
									{errors.form}
								</p>
							)}
							<button
								type="submit"
								disabled={pending}
								className="landing-button landing-button-primary"
							>
								{pending ? "Sending…" : "Join the waitlist"}
								<span aria-hidden="true">↗</span>
							</button>
							<p className="waitlist-privacy">
								We’ll only email you about joining Nabhya.
							</p>
						</form>
					)}
				</div>
			</main>
		</div>
	);
}
