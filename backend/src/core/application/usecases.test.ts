import {
  computePercentDiff,
  computeCB,
  compliantFlag,
  greedyPoolAllocation,
} from './usecases';
import { TARGET_INTENSITY_2025 } from '../domain/types';

describe('Use Cases', () => {
  describe('computePercentDiff', () => {
    it('should calculate positive percent difference correctly', () => {
      const result = computePercentDiff(100, 80);
      expect(result).toBe(25); // (100/80 - 1) * 100 = 25%
    });

    it('should calculate negative percent difference correctly', () => {
      const result = computePercentDiff(80, 100);
      expect(result).toBeCloseTo(-20, 5); // (80/100 - 1) * 100 = -20%
    });

    it('should return 0 when values are equal', () => {
      const result = computePercentDiff(100, 100);
      expect(result).toBe(0);
    });
  });

  describe('computeCB', () => {
    it('should calculate positive CB for compliant route', () => {
      const actualIntensity = 85.0; // Below target
      const fuelConsumption = 5000; // tonnes
      const result = computeCB(actualIntensity, fuelConsumption);
      const expected = (TARGET_INTENSITY_2025 - actualIntensity) * (fuelConsumption * 41000);
      expect(result).toBeGreaterThan(0);
      expect(result).toBeCloseTo(expected, 2);
    });

    it('should calculate negative CB for non-compliant route', () => {
      const actualIntensity = 95.0; // Above target
      const fuelConsumption = 5000; // tonnes
      const result = computeCB(actualIntensity, fuelConsumption);
      const expected = (TARGET_INTENSITY_2025 - actualIntensity) * (fuelConsumption * 41000);
      expect(result).toBeLessThan(0);
      expect(result).toBeCloseTo(expected, 2);
    });

    it('should return 0 when intensity equals target', () => {
      const result = computeCB(TARGET_INTENSITY_2025, 5000);
      expect(result).toBe(0);
    });
  });

  describe('compliantFlag', () => {
    it('should return true for compliant intensity', () => {
      const result = compliantFlag(85.0);
      expect(result).toBe(true);
    });

    it('should return true for intensity equal to target', () => {
      const result = compliantFlag(TARGET_INTENSITY_2025);
      expect(result).toBe(true);
    });

    it('should return false for non-compliant intensity', () => {
      const result = compliantFlag(95.0);
      expect(result).toBe(false);
    });
  });

  describe('greedyPoolAllocation', () => {
    it('should allocate surplus to deficits correctly', () => {
      const members = [
        { shipId: 'S1', cb: 100 },
        { shipId: 'S2', cb: -50 },
        { shipId: 'S3', cb: -30 },
      ];

      const result = greedyPoolAllocation(members);
      expect(result).toHaveLength(3);
      
      const s1 = result.find(r => r.shipId === 'S1');
      const s2 = result.find(r => r.shipId === 'S2');
      const s3 = result.find(r => r.shipId === 'S3');

      expect(s1?.before).toBe(100);
      expect(s1?.after).toBe(20); // 100 - 50 - 30 = 20
      expect(s2?.before).toBe(-50);
      expect(s2?.after).toBe(0); // -50 + 50 = 0
      expect(s3?.before).toBe(-30);
      expect(s3?.after).toBe(0); // -30 + 30 = 0
    });

    it('should throw error if pool sum is negative', () => {
      const members = [
        { shipId: 'S1', cb: -100 },
        { shipId: 'S2', cb: -50 },
      ];

      expect(() => greedyPoolAllocation(members)).toThrow('Pool sum must be >= 0');
    });

    it('should handle all surplus members', () => {
      const members = [
        { shipId: 'S1', cb: 100 },
        { shipId: 'S2', cb: 50 },
      ];

      const result = greedyPoolAllocation(members);
      expect(result).toHaveLength(2);
      expect(result[0]?.after).toBe(100);
      expect(result[1]?.after).toBe(50);
    });

    it('should enforce deficit ship cannot exit worse', () => {
      const members = [
        { shipId: 'S1', cb: 100 },
        { shipId: 'S2', cb: -50 },
      ];

      // This should not throw because S2 will get 50, making it 0 (better)
      const result = greedyPoolAllocation(members);
      const s2 = result.find(r => r.shipId === 'S2');
      expect(s2?.after).toBeGreaterThan(s2?.before);
      expect(s2?.after).toBe(0); // Should be improved from -50 to 0
    });

    it('should enforce surplus ship cannot exit negative', () => {
      const members = [
        { shipId: 'S1', cb: 50 },
        { shipId: 'S2', cb: -30 },
      ];

      const result = greedyPoolAllocation(members);
      const s1 = result.find(r => r.shipId === 'S1');
      expect(s1?.after).toBeGreaterThanOrEqual(0);
      // S1 should have 20 left (50 - 30)
      expect(s1?.after).toBe(20);
    });

    it('should handle complex allocation with multiple surpluses and deficits', () => {
      const members = [
        { shipId: 'S1', cb: 200 },
        { shipId: 'S2', cb: 100 },
        { shipId: 'S3', cb: -80 },
        { shipId: 'S4', cb: -120 },
        { shipId: 'S5', cb: -50 },
      ];

      const result = greedyPoolAllocation(members);
      const sumAfter = result.reduce((sum, r) => sum + r.after, 0);
      expect(sumAfter).toBeGreaterThanOrEqual(0);

      // All deficits should be improved
      result.forEach(r => {
        const original = members.find(m => m.shipId === r.shipId);
        if (original && original.cb < 0) {
          expect(r.after).toBeGreaterThanOrEqual(original.cb);
        }
      });
    });
  });
});

