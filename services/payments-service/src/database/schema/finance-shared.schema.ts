import { pgEnum } from 'drizzle-orm/pg-core';
import { OWNER_TYPES } from '../../domain/enums/owner-type.enum';

export const ownerTypeEnum = pgEnum('wallet_owner_type', OWNER_TYPES);
export const walletCurrencyEnum = pgEnum('wallet_currency', ['XAF']);
