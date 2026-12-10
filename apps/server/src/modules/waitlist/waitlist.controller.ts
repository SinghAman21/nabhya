import type { JoinWaitlistInput, WaitlistQuery } from "@nabhya/shared";
import { joinWaitlistSchema, waitlistQuerySchema } from "@nabhya/shared";
import { Body, Controller, Get, Inject, Post, Query } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import { Throttle } from "@nestjs/throttler";
import { Public, Roles } from "../../common/decorators";
import { ZodValidationPipe } from "../../common/pipes";
import { WaitlistService } from "./waitlist.service";

@ApiTags("Waitlist")
@Controller("waitlist")
export class WaitlistController {
	constructor(
		@Inject(WaitlistService) private readonly service: WaitlistService,
	) {}

	@Public()
	@Post()
	@Throttle({ default: { limit: 5, ttl: 60_000 } })
	@ApiOperation({ summary: "Join the NGO waitlist" })
	join(
		@Body(new ZodValidationPipe(joinWaitlistSchema)) input: JoinWaitlistInput,
	) {
		return this.service.join(input);
	}

	@Get("admin")
	@Roles("superadmin")
	@ApiBearerAuth("access-token")
	@ApiOperation({ summary: "List NGO waitlist submissions" })
	list(
		@Query(new ZodValidationPipe(waitlistQuerySchema)) query: WaitlistQuery,
	) {
		return this.service.list(query);
	}
}
