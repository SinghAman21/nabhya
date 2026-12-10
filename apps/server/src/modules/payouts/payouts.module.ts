import { Module } from "@nestjs/common";
import { PayoutsController } from "./payouts.controller";
import { PayoutsService } from "./payouts.service";
import { RazorpayRouteService } from "./razorpay-route.service";

@Module({
	controllers: [PayoutsController],
	providers: [PayoutsService, RazorpayRouteService],
	exports: [PayoutsService],
})
export class PayoutsModule {}
