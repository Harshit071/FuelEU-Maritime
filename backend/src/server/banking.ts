import { Router } from 'express';
import { prisma } from '../shared/prisma';

export const bankingRouter = Router();

bankingRouter.get('/records', async (req, res) => {
  try {
    const shipId = req.query.shipId as string | undefined;
    const year = req.query.year ? Number(req.query.year) : 2025;

    const where: any = { year };
    if (shipId) where.ship_id = shipId;

    const records = await prisma.bank_entries.findMany({
      where,
      orderBy: { id: 'desc' }
    });
    
    res.json(records.map((r: any) => ({
      id: r.id,
      shipId: r.ship_id,
      year: r.year,
      amount_gco2eq: r.amount_gco2eq
    })));
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch banking records' });
  }
});

bankingRouter.post('/bank', async (req, res) => {
  try {
    const shipId = String(req.body?.shipId || '');
    const year = req.body?.year ? Number(req.body.year) : 2025;

    if (!shipId) {
      return res.status(400).json({ error: 'shipId is required' });
    }

    const cb = await prisma.ship_compliance.findUnique({
      where: { ship_id_year: { ship_id: shipId, year } }
    });

    if (!cb) {
      return res.status(404).json({ error: `No compliance record found for ship ${shipId} in year ${year}. Please compute CB first.` });
    }

    const cbVal = cb.cb_gco2eq;
    if (cbVal <= 0) {
      return res.status(400).json({ error: 'CB must be positive to bank' });
    }

    // Check available CB (after subtracting already banked amounts)
    const alreadyBanked = await prisma.bank_entries.aggregate({
      _sum: { amount_gco2eq: true },
      where: { ship_id: shipId, year }
    });
    const alreadyApplied = await prisma.bank_applications.aggregate({
      _sum: { amount_gco2eq: true },
      where: { ship_id: shipId, year }
    });
    
    const availableCB = cbVal - (alreadyBanked._sum.amount_gco2eq || 0) + (alreadyApplied._sum.amount_gco2eq || 0);
    
    if (availableCB <= 0) {
      return res.status(400).json({ error: 'No available CB to bank' });
    }

    const entry = await prisma.bank_entries.create({
      data: { ship_id: shipId, year, amount_gco2eq: availableCB }
    });
    
    res.json({
      ok: true,
      entry: {
        id: entry.id,
        shipId: entry.ship_id,
        year: entry.year,
        amount_gco2eq: entry.amount_gco2eq
      },
      cb_before: cbVal,
      applied: alreadyApplied._sum.amount_gco2eq || 0,
      cb_after: availableCB - entry.amount_gco2eq
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to bank CB' });
  }
});

bankingRouter.post('/apply', async (req, res) => {
  try {
    const shipId = String(req.body?.shipId || '');
    const year = req.body?.year ? Number(req.body.year) : 2025;
    const amount = Number(req.body?.amount || 0);

    if (!shipId) {
      return res.status(400).json({ error: 'shipId is required' });
    }

    if (amount <= 0) {
      return res.status(400).json({ error: 'Amount must be positive' });
    }

    const banked = await prisma.bank_entries.aggregate({
      _sum: { amount_gco2eq: true },
      where: { ship_id: shipId, year }
    });
    const applied = await prisma.bank_applications.aggregate({
      _sum: { amount_gco2eq: true },
      where: { ship_id: shipId, year }
    });
    
    const available = (banked._sum.amount_gco2eq || 0) - (applied._sum.amount_gco2eq || 0);
    
    if (amount > available) {
      return res.status(400).json({ error: `Amount exceeds available banked. Available: ${available}` });
    }

    const cb = await prisma.ship_compliance.findUnique({
      where: { ship_id_year: { ship_id: shipId, year } }
    });
    
    const cb_before = (cb?.cb_gco2eq || 0) - (banked._sum.amount_gco2eq || 0) + (applied._sum.amount_gco2eq || 0);

    const app = await prisma.bank_applications.create({
      data: { ship_id: shipId, year, amount_gco2eq: amount }
    });
    
    const cb_after = cb_before + amount;
    
    res.json({
      ok: true,
      application: {
        id: app.id,
        shipId: app.ship_id,
        year: app.year,
        amount_gco2eq: app.amount_gco2eq
      },
      cb_before,
      applied: amount,
      cb_after
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to apply banked surplus' });
  }
});
