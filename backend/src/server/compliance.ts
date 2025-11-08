import { Router } from 'express';
import { prisma } from '../shared/prisma';
import { computeCB } from '../core/application/usecases';

export const complianceRouter = Router();

// GET /compliance/cb?shipId&year
complianceRouter.get('/cb', async (req, res) => {
  try {
    const shipId = String(req.query.shipId || '');
    const year = req.query.year ? Number(req.query.year) : undefined;

    if (!shipId) {
      return res.status(400).json({ error: 'shipId is required' });
    }

    // Find route for this ship and year (or most recent)
    const route = await prisma.routes.findFirst({
      where: {
        ship_id: shipId,
        ...(year ? { year } : {})
      },
      ...(year ? {} : { orderBy: { year: 'desc' } })
    });

    if (!route) {
      return res.status(404).json({ error: `No route found for ship ${shipId}${year ? ` in year ${year}` : ''}` });
    }

    const cb = computeCB(route.ghg_intensity, route.fuel_consumption);
    const record = await prisma.ship_compliance.upsert({
      where: { ship_id_year: { ship_id: shipId, year: route.year } },
      update: { cb_gco2eq: cb },
      create: { ship_id: shipId, year: route.year, cb_gco2eq: cb }
    });
    
    res.json({ shipId, year: route.year, cb_before: cb });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to compute CB' });
  }
});

// GET /compliance/adjusted-cb?shipId&year
complianceRouter.get('/adjusted-cb', async (req, res) => {
  try {
    const shipId = req.query.shipId as string | undefined;
    const year = req.query.year ? Number(req.query.year) : 2025;

    // If no shipId, return all ships' adjusted CB
    if (!shipId) {
      const allCompliance = await prisma.ship_compliance.findMany({ where: { year } });
      const results = await Promise.all(
        allCompliance.map(async (c: any) => {
          const banked = await prisma.bank_entries.aggregate({
            _sum: { amount_gco2eq: true },
            where: { ship_id: c.ship_id, year }
          });
          const applied = await prisma.bank_applications.aggregate({
            _sum: { amount_gco2eq: true },
            where: { ship_id: c.ship_id, year }
          });
          const bankedSum = banked._sum.amount_gco2eq || 0;
          const appliedSum = applied._sum.amount_gco2eq || 0;
          const cb_before = c.cb_gco2eq;
          // Adjusted CB = original CB - banked + applied
          const cb_after = cb_before - bankedSum + appliedSum;
          return {
            shipId: c.ship_id,
            year: c.year,
            cb_before,
            applied: appliedSum,
            cb_after
          };
        })
      );
      return res.json(results);
    }

    const base = await prisma.ship_compliance.findUnique({
      where: { ship_id_year: { ship_id: shipId, year } }
    });

    if (!base) {
      return res.status(404).json({ error: `No compliance record found for ship ${shipId} in year ${year}` });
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
    const cb_before = base.cb_gco2eq;
    // Adjusted CB = original CB - banked (subtracted when banked) + applied (added when applied)
    const cb_after = cb_before - bankedSum + appliedSum;
    
    res.json({ shipId, year, cb_before, applied: appliedSum, cb_after });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch adjusted CB' });
  }
});
