import { BadRequestException, Injectable } from '@nestjs/common';
import {
  AgencyRoutePricingRules,
  AnnouncementPricingRules,
  PaymentProviderPricingRules,
  PayoutProviderPricingRules,
  PricingFamily,
  PricingRulesByFamily,
  RelayPointPricingRules,
  TransporterPricingRules,
} from '../../domain/pricing/pricing.types';
import { normalizeSymmetricRouteKey } from '@lebonplan/shared-pricing';

@Injectable()
export class PricingRulesValidatorService {
  validate<TFamily extends PricingFamily>(
    family: TFamily,
    rawRules: unknown,
  ): PricingRulesByFamily[TFamily] {
    if (!this.isRecord(rawRules)) {
      throw new BadRequestException('rules must be an object');
    }

    switch (family) {
      case 'ANNOUNCEMENT_PRICING':
        return this.validateAnnouncementPricingRules(rawRules) as PricingRulesByFamily[TFamily];
      case 'PAYMENT_PROVIDER_PRICING':
        return this.validatePaymentProviderPricingRules(rawRules) as PricingRulesByFamily[TFamily];
      case 'TRANSPORTER_PRICING':
        return this.validateTransporterPricingRules(rawRules) as PricingRulesByFamily[TFamily];
      case 'RELAY_POINT_PRICING':
        return this.validateRelayPointPricingRules(rawRules) as PricingRulesByFamily[TFamily];
      case 'AGENCY_ROUTE_PRICING':
        return this.validateAgencyRoutePricingRules(rawRules) as PricingRulesByFamily[TFamily];
      case 'PAYOUT_PROVIDER_PRICING':
        return this.validatePayoutProviderPricingRules(rawRules) as PricingRulesByFamily[TFamily];
      default:
        throw new BadRequestException(`Unsupported pricing family: ${String(family)}`);
    }
  }

  private validateAnnouncementPricingRules(
    rules: Record<string, unknown>,
  ): AnnouncementPricingRules {
    this.assertOnlyAllowedKeys(rules, ['currency', 'tiers'], 'rules');
    this.assertCurrency(rules.currency);

    this.validateTierList(
      rules.tiers,
      'tiers',
      (tierRecord, fieldPrefix) => {
        this.assertOnlyAllowedKeys(
          tierRecord,
          ['id', 'minValueFcfa', 'maxValueFcfa', 'platformPercent'],
          fieldPrefix,
        );
        this.assertNonNegativeNumber(
          tierRecord.platformPercent,
          `${fieldPrefix}.platformPercent`,
        );
      },
      (overrideRecord, fieldPrefix) => {
        this.assertOnlyAllowedKeys(
          overrideRecord,
          ['categoryId', 'platformPercent'],
          fieldPrefix,
        );
        this.assertNonNegativeNumber(
          overrideRecord.platformPercent,
          `${fieldPrefix}.platformPercent`,
        );
      },
    );

    return rules as AnnouncementPricingRules;
  }

  private validatePaymentProviderPricingRules(
    rules: Record<string, unknown>,
  ): PaymentProviderPricingRules {
    this.assertOnlyAllowedKeys(rules, ['currency', 'providers'], 'rules');
    this.assertCurrency(rules.currency);

    const providers = this.assertArray(rules.providers, 'providers');
    const usedProviders = new Set<string>();
    providers.forEach((provider, index) => {
      const providerRecord = this.assertRecord(provider, `providers[${index}]`);
      this.assertOnlyAllowedKeys(
        providerRecord,
        ['provider', 'paymentPercent'],
        `providers[${index}]`,
      );
      this.assertEnum(providerRecord.provider, ['MOMO', 'OM'], `providers[${index}].provider`);
      const providerValue = providerRecord.provider as string;
      if (usedProviders.has(providerValue)) {
        throw new BadRequestException(`providers[${index}].provider is duplicated`);
      }
      usedProviders.add(providerValue);
      this.assertNonNegativeNumber(providerRecord.paymentPercent, `providers[${index}].paymentPercent`);
    });

    return rules as PaymentProviderPricingRules;
  }

  private validateTransporterPricingRules(
    rules: Record<string, unknown>,
  ): TransporterPricingRules {
    this.assertOnlyAllowedKeys(rules, ['currency', 'distanceUnit', 'tiers'], 'rules');
    this.assertCurrency(rules.currency);
    this.assertEnum(rules.distanceUnit, ['KM'], 'distanceUnit');

    this.validateTierList(
      rules.tiers,
      'tiers',
      (tierRecord, fieldPrefix) => {
        this.assertOnlyAllowedKeys(
          tierRecord,
          ['id', 'minValueFcfa', 'maxValueFcfa', 'pricePerKmFcfa'],
          fieldPrefix,
        );
        this.assertNonNegativeNumber(
          tierRecord.pricePerKmFcfa,
          `${fieldPrefix}.pricePerKmFcfa`,
        );
      },
      (overrideRecord, fieldPrefix) => {
        this.assertOnlyAllowedKeys(
          overrideRecord,
          ['categoryId', 'pricePerKmFcfa'],
          fieldPrefix,
        );
        this.assertNonNegativeNumber(
          overrideRecord.pricePerKmFcfa,
          `${fieldPrefix}.pricePerKmFcfa`,
        );
      },
    );

    return rules as TransporterPricingRules;
  }

  private validateRelayPointPricingRules(
    rules: Record<string, unknown>,
  ): RelayPointPricingRules {
    this.assertOnlyAllowedKeys(rules, ['currency', 'tiers'], 'rules');
    this.assertCurrency(rules.currency);

    this.validateTierList(
      rules.tiers,
      'tiers',
      (tierRecord, fieldPrefix) => {
        this.assertOnlyAllowedKeys(
          tierRecord,
          ['id', 'minValueFcfa', 'maxValueFcfa', 'relayPercent'],
          fieldPrefix,
        );
        this.assertNonNegativeNumber(tierRecord.relayPercent, `${fieldPrefix}.relayPercent`);
      },
      (overrideRecord, fieldPrefix) => {
        this.assertOnlyAllowedKeys(
          overrideRecord,
          ['categoryId', 'relayPercent'],
          fieldPrefix,
        );
        this.assertNonNegativeNumber(overrideRecord.relayPercent, `${fieldPrefix}.relayPercent`);
      },
    );

    return rules as RelayPointPricingRules;
  }

  private validateAgencyRoutePricingRules(
    rules: Record<string, unknown>,
  ): AgencyRoutePricingRules {
    this.assertOnlyAllowedKeys(rules, ['currency', 'routes'], 'rules');
    this.assertCurrency(rules.currency);
    const routes = this.assertArray(rules.routes, 'routes');
    if (routes.length === 0) {
      throw new BadRequestException('routes must contain at least one route');
    }

    const seenRouteKeys = new Set<string>();
    routes.forEach((route, routeIndex) => {
      const routeRecord = this.assertRecord(route, `routes[${routeIndex}]`);
      this.assertOnlyAllowedKeys(routeRecord, ['routeKey', 'tiers'], `routes[${routeIndex}]`);

      const normalizedRouteKey = this.assertNormalizedRouteKey(
        routeRecord.routeKey,
        `routes[${routeIndex}].routeKey`,
      );
      if (seenRouteKeys.has(normalizedRouteKey)) {
        throw new BadRequestException(`routes[${routeIndex}].routeKey is duplicated`);
      }
      seenRouteKeys.add(normalizedRouteKey);
      routeRecord.routeKey = normalizedRouteKey;

      this.validateTierList(
        routeRecord.tiers,
        `routes[${routeIndex}].tiers`,
        (tierRecord, fieldPrefix) => {
          this.assertOnlyAllowedKeys(
            tierRecord,
            ['id', 'minValueFcfa', 'maxValueFcfa', 'agencyPercent'],
            fieldPrefix,
          );
          this.assertNonNegativeNumber(tierRecord.agencyPercent, `${fieldPrefix}.agencyPercent`);
        },
        (overrideRecord, fieldPrefix) => {
          this.assertOnlyAllowedKeys(
            overrideRecord,
            ['categoryId', 'agencyPercent'],
            fieldPrefix,
          );
          this.assertNonNegativeNumber(overrideRecord.agencyPercent, `${fieldPrefix}.agencyPercent`);
        },
      );
    });

    return rules as AgencyRoutePricingRules;
  }

  private validatePayoutProviderPricingRules(
    rules: Record<string, unknown>,
  ): PayoutProviderPricingRules {
    this.assertOnlyAllowedKeys(rules, ['currency', 'minimumPayoutFcfa', 'providers'], 'rules');
    this.assertCurrency(rules.currency);
    this.assertNonNegativeNumber(rules.minimumPayoutFcfa, 'minimumPayoutFcfa');

    const providers = this.assertArray(rules.providers, 'providers');
    const usedProviders = new Set<string>();
    providers.forEach((provider, index) => {
      const providerRecord = this.assertRecord(provider, `providers[${index}]`);
      this.assertOnlyAllowedKeys(
        providerRecord,
        ['provider', 'payoutPercent'],
        `providers[${index}]`,
      );
      this.assertEnum(providerRecord.provider, ['MOMO', 'OM'], `providers[${index}].provider`);
      const providerValue = providerRecord.provider as string;
      if (usedProviders.has(providerValue)) {
        throw new BadRequestException(`providers[${index}].provider is duplicated`);
      }
      usedProviders.add(providerValue);
      this.assertNonNegativeNumber(providerRecord.payoutPercent, `providers[${index}].payoutPercent`);
    });

    return rules as PayoutProviderPricingRules;
  }

  private validateTierList(
    value: unknown,
    field: string,
    validateDefaultFields: (tierRecord: Record<string, unknown>, fieldPrefix: string) => void,
    validateCategoryFields: (tierRecord: Record<string, unknown>, fieldPrefix: string) => void,
  ): void {
    const tiers = this.sortTiersByMinValue(this.assertArray(value, field));

    let expectedMin = 0;
    let sawUnlimitedTier = false;

    tiers.forEach((tier, index) => {
      const tierRecord = this.assertRecord(tier, `${field}[${index}]`);
      const defaultRecord = this.assertRecord(tierRecord.default, `${field}[${index}].default`);

      const minValueFcfa = this.assertNonNegativeNumberAndReturn(
        defaultRecord.minValueFcfa,
        `${field}[${index}].default.minValueFcfa`,
      );
      const maxValueFcfa = this.assertNullableNumberAndReturn(
        defaultRecord.maxValueFcfa,
        `${field}[${index}].default.maxValueFcfa`,
      );

      this.assertString(defaultRecord.id, `${field}[${index}].default.id`);
      validateDefaultFields(defaultRecord, `${field}[${index}].default`);

      if (sawUnlimitedTier) {
        throw new BadRequestException(`${field}[${index}] is invalid because no tier can appear after an unlimited tier`);
      }

      if (index === 0 && minValueFcfa !== 0) {
        throw new BadRequestException(`${field}[0].default.minValueFcfa must start at 0`);
      }

      if (minValueFcfa !== expectedMin) {
        throw new BadRequestException(
          `${field}[${index}].default.minValueFcfa must be ${expectedMin} to keep tiers continuous`,
        );
      }

      if (maxValueFcfa !== null && maxValueFcfa <= minValueFcfa) {
        throw new BadRequestException(
          `${field}[${index}].default.maxValueFcfa must be greater than minValueFcfa`,
        );
      }

      const byCategory = this.assertArray(tierRecord.byCategory, `${field}[${index}].byCategory`);
      const seenCategories = new Set<string>();

      byCategory.forEach((override, overrideIndex) => {
        const overrideRecord = this.assertRecord(
          override,
          `${field}[${index}].byCategory[${overrideIndex}]`,
        );
        const categoryId = this.assertStringAndReturn(
          overrideRecord.categoryId,
          `${field}[${index}].byCategory[${overrideIndex}].categoryId`,
        );

        if (seenCategories.has(categoryId)) {
          throw new BadRequestException(
            `${field}[${index}].byCategory[${overrideIndex}].categoryId is duplicated for this tier`,
          );
        }

        seenCategories.add(categoryId);
        validateCategoryFields(
          overrideRecord,
          `${field}[${index}].byCategory[${overrideIndex}]`,
        );
      });

      if (maxValueFcfa === null) {
        sawUnlimitedTier = true;
      } else {
        expectedMin = maxValueFcfa;
      }
    });

    if (tiers.length > 0 && !sawUnlimitedTier) {
      throw new BadRequestException(`${field} must end with an unlimited tier`);
    }
  }

  private assertCurrency(value: unknown): void {
    this.assertEnum(value, ['XAF'], 'currency');
  }

  private assertArray(value: unknown, field: string): unknown[] {
    if (!Array.isArray(value)) {
      throw new BadRequestException(`${field} must be an array`);
    }

    return value;
  }

  private assertRecord(value: unknown, field: string): Record<string, unknown> {
    if (!this.isRecord(value)) {
      throw new BadRequestException(`${field} must be an object`);
    }

    return value;
  }

  private assertNormalizedRouteKey(value: unknown, field: string): string {
    const routeKey = this.assertStringAndReturn(value, field);

    try {
      const normalized = normalizeSymmetricRouteKey(routeKey);
      if (normalized !== routeKey) {
        throw new BadRequestException(`${field} must already be normalized as ${normalized}`);
      }

      return normalized;
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new BadRequestException(
        `${field} must match countrycode:cityname|countrycode:cityname in lowercase english`,
      );
    }
  }
  private assertString(value: unknown, field: string): void {
    this.assertStringAndReturn(value, field);
  }

  private assertStringAndReturn(value: unknown, field: string): string {
    if (typeof value !== 'string' || value.trim().length === 0) {
      throw new BadRequestException(`${field} must be a non-empty string`);
    }

    return value;
  }

  private assertOnlyAllowedKeys(
    record: Record<string, unknown>,
    allowedKeys: string[],
    field: string,
  ): void {
    const disallowed = Object.keys(record).filter((key) => !allowedKeys.includes(key));
    if (disallowed.length > 0) {
      throw new BadRequestException(
        `${field} contains unsupported fields: ${disallowed.join(', ')}`,
      );
    }
  }

  private sortTiersByMinValue(value: unknown[]): unknown[] {
    return value.sort((left, right) => {
      const leftRecord = this.isRecord(left) ? left : null;
      const rightRecord = this.isRecord(right) ? right : null;
      const leftDefault = leftRecord && this.isRecord(leftRecord.default) ? leftRecord.default : null;
      const rightDefault = rightRecord && this.isRecord(rightRecord.default) ? rightRecord.default : null;
      const leftMin = leftDefault && typeof leftDefault.minValueFcfa === 'number'
        ? leftDefault.minValueFcfa
        : Number.POSITIVE_INFINITY;
      const rightMin = rightDefault && typeof rightDefault.minValueFcfa === 'number'
        ? rightDefault.minValueFcfa
        : Number.POSITIVE_INFINITY;

      return leftMin - rightMin;
    });
  }

  private assertNonNegativeNumber(value: unknown, field: string): void {
    this.assertNonNegativeNumberAndReturn(value, field);
  }

  private assertNonNegativeNumberAndReturn(value: unknown, field: string): number {
    if (typeof value === 'number') {
      if (Number.isNaN(value) || value < 0) {
        throw new BadRequestException(`${field} must be a non-negative number`);
      }
      return value;
    }

    if (typeof value === 'string') {
      const normalized = value.trim().replace(',', '.');
      const parsed = Number(normalized);
      if (!Number.isNaN(parsed) && Number.isFinite(parsed) && parsed >= 0) {
        return parsed;
      }
    }

    throw new BadRequestException(`${field} must be a non-negative number`);
  }

  private assertNullableNumberAndReturn(value: unknown, field: string): number | null {
    if (value === null || value === undefined) {
      return null;
    }

    return this.assertNonNegativeNumberAndReturn(value, field);
  }

  private assertEnum(value: unknown, allowedValues: string[], field: string): void {
    if (typeof value !== 'string' || !allowedValues.includes(value)) {
      throw new BadRequestException(`${field} must be one of: ${allowedValues.join(', ')}`);
    }
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}

