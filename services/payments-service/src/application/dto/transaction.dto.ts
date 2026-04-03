import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class TransactionDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ enum: ['IN', 'OUT'] })
  direction: 'IN' | 'OUT';

  @ApiProperty()
  amount: number;

  @ApiProperty()
  type: string;

  @ApiProperty({ enum: ['pending', 'completed', 'failed', 'cancelled'] })
  status: 'pending' | 'completed' | 'failed' | 'cancelled';

  @ApiProperty()
  label: string;

  @ApiProperty()
  balanceAfter: number;

  @ApiProperty()
  referenceType: string;

  @ApiProperty()
  referenceId: string;

  @ApiPropertyOptional()
  fromWalletId?: string | null;

  @ApiPropertyOptional()
  toWalletId?: string | null;

  @ApiProperty({ type: Object, additionalProperties: true })
  metadata: Record<string, unknown>;

  @ApiProperty()
  occurredAt: Date;
}

export class TransactionsResponseDto {
  @ApiProperty({ type: [TransactionDto] })
  items: TransactionDto[];

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: 0 })
  offset: number;

  @ApiProperty({ example: 120 })
  total: number;
}
