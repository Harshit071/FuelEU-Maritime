import { Router } from 'express';
import { prisma } from '../shared/prisma';
import { computePercentDiff, compliantFlag } from '../core/application/usecases';

export const routesRouter = Router();

routesRouter.get('/', async (req, res) => {
  const vesselType = req.query.vesselType as string | undefined;
  const fuelType = req.query.fuelType as string | undefined;
  const year = req.query.year ? Number(req.query.year) : undefined;

  const where: any = {};
  if (vesselType) where.vessel_type = vesselType;
  if (fuelType) where.fuel_type = fuelType;
  if (year) where.year = year;

  const routes = await prisma.routes.findMany({
    where,
    orderBy: { id: 'asc' }
  });
  
  res.json(routes.map((r: any) => ({
    id: r.id,
    routeId: r.route_id,
    shipId: r.ship_id,
    vesselType: r.vessel_type,
    fuelType: r.fuel_type,
    year: r.year,
    ghgIntensity: r.ghg_intensity,
    fuelConsumption: r.fuel_consumption,
    distance: r.distance,
    totalEmissions: r.total_emissions,
    isBaseline: r.is_baseline
  })));
});

routesRouter.post('/:id/baseline', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ error: 'Invalid route ID' });
    }
    
    await prisma.$transaction([
      prisma.routes.updateMany({ data: { is_baseline: false }, where: {} }),
      prisma.routes.update({ where: { id }, data: { is_baseline: true } }),
    ]);
    res.json({ ok: true });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to set baseline' });
  }
});

routesRouter.get('/comparison', async (_req, res) => {
  try {
    const baseline = await prisma.routes.findFirst({ where: { is_baseline: true } });
    if (!baseline) {
      return res.status(400).json({ error: 'No baseline set' });
    }
    
    const others = await prisma.routes.findMany({
      where: { NOT: { id: baseline.id } }
    });
    
    const data = others.map((r: any) => ({
      routeId: r.route_id,
      baseline: baseline.ghg_intensity,
      comparison: r.ghg_intensity,
      percentDiff: computePercentDiff(r.ghg_intensity, baseline.ghg_intensity),
      compliant: compliantFlag(r.ghg_intensity)
    }));
    
    res.json({
      baseline: baseline.route_id,
      baselineIntensity: baseline.ghg_intensity,
      data
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || 'Failed to fetch comparison' });
  }
});
