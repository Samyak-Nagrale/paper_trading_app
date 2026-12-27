#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/3e4b9ea9cd622875d88e1e45bbab071220daa7bbf06fc67235f422f483f39347/contract';
import startContract from '../../snapshots/3e4b9ea9cd622875d88e1e45bbab071220daa7bbf06fc67235f422f483f39347/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/b5655ebfd2fc9f653c5b4e0d4d17b70a34cc00e59013e3288b1b6c65c8bd9ae6/contract';
import endContract from '../../snapshots/b5655ebfd2fc9f653c5b4e0d4d17b70a34cc00e59013e3288b1b6c65c8bd9ae6/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'holdings',
        column: 'companyName',
        type: 'text',
        temporaryDefault: sql`''`,
      }),
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'orders',
        column: 'companyName',
        type: 'text',
        temporaryDefault: sql`''`,
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'orders',
        column: 'idempotencyKey',
        type: 'text',
      }),
      this.addUnique({
        schema: 'public',
        table: 'orders',
        constraint: 'orders_userId_idempotencyKey_key',
        columns: ['userId', 'idempotencyKey'],
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
