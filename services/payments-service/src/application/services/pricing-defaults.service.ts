import { Injectable } from '@nestjs/common';
import { PricingFamily, PricingRulesByFamily } from '../../domain/pricing/pricing.types';

@Injectable()
export class PricingDefaultsService {
  getGlobalDefaults(): Array<{
    family: Exclude<PricingFamily, 'AGENCY_ROUTE_PRICING'>;
    rules: PricingRulesByFamily[Exclude<PricingFamily, 'AGENCY_ROUTE_PRICING'>];
  }> {
    return [
      {
        family: 'ANNOUNCEMENT_PRICING',
        rules: {
          currency: 'XAF',
          tiers: [
            {
              default: {
                id: 'announcement-tier-1',
                minValueFcfa: 0,
                maxValueFcfa: 100000,
                platformPercent: 5,
              },
              byCategory: [],
            },
            {
              default: {
                id: 'announcement-tier-2',
                minValueFcfa: 100000,
                maxValueFcfa: 500000,
                platformPercent: 4,
              },
              byCategory: [],
            },
            {
              default: {
                id: 'announcement-tier-3',
                minValueFcfa: 500000,
                maxValueFcfa: null,
                platformPercent: 3,
              },
              byCategory: [],
            },
          ],
        },
      },
      {
        family: 'PAYMENT_PROVIDER_PRICING',
        rules: {
          currency: 'XAF',
          providers: [
            {
              provider: 'MOMO',
              paymentPercent: 1,
            },
            {
              provider: 'OM',
              paymentPercent: 1,
            },
          ],
        },
      },
      {
        family: 'TRANSPORTER_PRICING',
        rules: {
          currency: 'XAF',
          distanceUnit: 'KM',
          tiers: [
            {
              default: {
                id: 'transporter-tier-1',
                minValueFcfa: 0,
                maxValueFcfa: 100000,
                pricePerKmFcfa: 35,
              },
              byCategory: [],
            },
            {
              default: {
                id: 'transporter-tier-2',
                minValueFcfa: 100000,
                maxValueFcfa: null,
                pricePerKmFcfa: 45,
              },
              byCategory: [],
            },
          ],
        },
      },
      {
        family: 'RELAY_POINT_PRICING',
        rules: {
          currency: 'XAF',
          tiers: [
            {
              default: {
                id: 'relay-tier-1',
                minValueFcfa: 0,
                maxValueFcfa: 100000,
                relayPercent: 2,
              },
              byCategory: [],
            },
            {
              default: {
                id: 'relay-tier-2',
                minValueFcfa: 100000,
                maxValueFcfa: null,
                relayPercent: 1.5,
              },
              byCategory: [],
            },
          ],
        },
      },
      {
        family: 'PAYOUT_PROVIDER_PRICING',
        rules: {
          currency: 'XAF',
          minimumPayoutFcfa: 5000,
          providers: [
            {
              provider: 'MOMO',
              payoutPercent: 1,
            },
            {
              provider: 'OM',
              payoutPercent: 1,
            },
          ],
        },
      },
    ];
  }
}
