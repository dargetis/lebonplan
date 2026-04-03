import { Injectable } from '@nestjs/common';
import { EventStore } from '@ocoda/event-sourcing';
import { OwnerType } from '../domain/enums/owner-type.enum';
import { WalletAggregate } from '../domain/aggregates/wallet.aggregate';
import { WalletCurrency } from '../domain/events/financial-events';

@Injectable()
export class WalletEventRepository {
  constructor(private readonly eventStore: EventStore) {}

  async getByOwner(
    ownerType: OwnerType,
    ownerId: string,
    currency: WalletCurrency = 'XAF',
  ): Promise<WalletAggregate> {
    const wallet = WalletAggregate.create(ownerType, ownerId, currency);
    await wallet.loadFromHistory(this.eventStore.getEvents(wallet.stream));
    return wallet;
  }

  async save(wallet: WalletAggregate): Promise<void> {
    const events = wallet.commit();
    if (events.length === 0) {
      return;
    }

    await this.eventStore.appendEvents(wallet.stream, wallet.version, events);
  }
}
