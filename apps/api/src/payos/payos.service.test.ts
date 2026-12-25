import assert from 'node:assert/strict';
import { test } from 'node:test';

import { PayosStatus } from '@repo/db';
import type { PayosPayment } from '@repo/db';
import type { PrismaService } from '@repo/db/nest';

import { PayosService } from './payos.service';

/** Just enough of Prisma for markPaid: one payment row, gifts in a list. */
function fakePrisma() {
  const row = { status: PayosStatus.PENDING as PayosStatus };
  const gifts: unknown[] = [];
  const tx = {
    payosPayment: {
      updateMany: ({ where }: { where: { status: { not: PayosStatus } } }) => {
        if (row.status === where.status.not) return { count: 0 };
        row.status = PayosStatus.PAID;
        return { count: 1 };
      },
      update: () => ({}),
    },
    gift: {
      create: ({ data }: { data: unknown }) => {
        gifts.push(data);
        return { id: `gift-${gifts.length}` };
      },
    },
  };
  const prisma = {
    $transaction: (fn: (t: typeof tx) => unknown) => fn(tx),
  } as unknown as PrismaService;
  return { prisma, gifts };
}

test('a payment becomes exactly one gift, whoever reports it first', async () => {
  const { prisma, gifts } = fakePrisma();
  const service = new PayosService(prisma) as unknown as {
    markPaid(p: PayosPayment, paid: object): Promise<boolean>;
  };
  const payment = {
    id: 'p1',
    orderCode: 1n,
    giverName: 'Lan',
    side: 'BRIDE',
    message: null,
    invitationId: null,
  } as unknown as PayosPayment;
  const paid = {
    amount: 500_000,
    reference: 'r1',
    counterAccountName: null,
    paidAt: new Date(),
  };

  assert.equal(await service.markPaid(payment, paid), true); // webhook
  assert.equal(await service.markPaid(payment, paid), false); // guest polling
  assert.equal(gifts.length, 1);
  assert.equal((gifts[0] as { amount: bigint }).amount, 500_000n);
});
