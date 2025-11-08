import { TARGET_INTENSITY_2025, MJ_PER_TONNE } from '../domain/types';

export function computePercentDiff(comparison: number, baseline: number): number {
  return ((comparison / baseline) - 1) * 100;
}

export function computeCB(actualIntensity: number, fuelConsumptionTonnes: number, target: number = TARGET_INTENSITY_2025): number {
  const energy = fuelConsumptionTonnes * MJ_PER_TONNE;
  return (target - actualIntensity) * energy;
}

export function compliantFlag(actualIntensity: number, target: number = TARGET_INTENSITY_2025): boolean {
  return actualIntensity <= target;
}

export function greedyPoolAllocation(members: { shipId: string; cb: number }[]): { shipId: string; before: number; after: number }[] {
  // Validate sum >= 0
  const sum = members.reduce((a, m) => a + m.cb, 0);
  if (sum < 0) throw new Error('Pool sum must be >= 0');

  // Separate
  const surplus = members.filter(m => m.cb > 0).sort((a,b)=>b.cb-a.cb);
  const deficits = members.filter(m => m.cb < 0).sort((a,b)=>a.cb-b.cb); // most negative first

  const result: Record<string, { before: number; after: number }> = {};
  members.forEach(m => { result[m.shipId] = { before: m.cb, after: m.cb }; });

  for (const s of surplus) {
    const sResult = result[s.shipId];
    if (!sResult) continue;
    let available = sResult.after;
    for (const d of deficits) {
      if (available <= 0) break;
      const dResult = result[d.shipId];
      if (!dResult) continue;
      const deficitAbs = Math.abs(dResult.after);
      if (deficitAbs === 0) continue;
      const transfer = Math.min(available, deficitAbs);
      sResult.after -= transfer; // cannot go negative
      dResult.after += transfer; // toward zero
      available -= transfer;
    }
  }

  // Enforce rules:
  // - Deficit ship cannot exit worse
  for (const m of members) {
    const r = result[m.shipId];
    if (!r) continue;
    if (m.cb < 0 && r.after < m.cb) {
      throw new Error('Deficit ship cannot exit worse');
    }
    if (m.cb > 0 && r.after < 0) {
      throw new Error('Surplus ship cannot exit negative');
    }
  }

  return Object.entries(result).map(([shipId, v]) => ({ shipId, before: v.before, after: v.after }));
}
