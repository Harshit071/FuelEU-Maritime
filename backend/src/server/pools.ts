import { Router } from 'express';
import { prisma } from '../shared/prisma';
import { greedyPoolAllocation } from '../core/application/usecases';

export const poolsRouter = Router();

poolsRouter.post('/', async (req, res) => {
  try {
    const year = Number(req.body?.year || 2025);
    const members: { shipId: string }[] = req.body?.members || [];

    if (!members || members.length === 0) {
      return res.status(400).json({ error: 'At least one member is required' });
    }

    // Get adjusted CB for all members
    const shipIds = members.map(m => m.shipId);
    const compliance = await prisma.ship_compliance.findMany({
      where: { year, ship_id: { in: shipIds } }
    });

    // Calculate adjusted CB for each ship (CB - banked + applied)
    const inputs = await Promise.all(
      shipIds.map(async (shipId) => {
        const base = compliance.find((c: any) => c.ship_id === shipId);
        if (!base) {
          return { shipId, cb: 0 };
        }

        const banked = await prisma.bank_entries.aggregate({
          _sum: { amount_gco2eq: true },
          where: { ship_id: shipId, year }
        });
        const applied = await prisma.bank_applications.aggregate({
          _sum: { amount_gco2eq: true },
          where: { ship_id: shipId, year }
        });

        const bankedSum = banked._sum.amount_gco2eq || 0;
        const appliedSum = applied._sum.amount_gco2eq || 0;
        const adjustedCB = base.cb_gco2eq - bankedSum + appliedSum;

        return { shipId, cb: adjustedCB };
      })
    );

    // Validate and allocate
    const allocated = greedyPoolAllocation(inputs);

    // Create pool and members
    const pool = await prisma.pools.create({ data: { year } });
    
    for (const a of allocated) {
      await prisma.pool_members.create({
        data: {
          pool_id: pool.id,
          ship_id: a.shipId,
          cb_before: a.before,
          cb_after: a.after
        }
      });
    }

    res.json({
      id: pool.id,
      year,
      members: allocated.map(m => ({
        shipId: m.shipId,
        cb_before: m.before,
        cb_after: m.after
      }))
    });
  } catch (error: any) {
    res.status(400).json({ error: error.message || 'Failed to create pool' });
  }
});
