import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { HarvestRecord, MonthlyProductionSummary } from '../models/production.model';
import { ToastService } from './toast.service';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class ProductionService {
  private harvestsSignal = signal<HarvestRecord[]>([]);
  public readonly harvests = this.harvestsSignal.asReadonly();

  // Reference Fresh Fruit Bunch (FFB) Market Price (Baht/kg)
  public readonly referencePalmPrice = signal<number>(this.loadReferencePrice());
  public readonly palmPriceChange = signal<number>(0.15);

  private loadReferencePrice(): number {
    const saved = localStorage.getItem('smart_palm_ref_price');
    const parsed = saved ? parseFloat(saved) : NaN;
    return !isNaN(parsed) && parsed > 0 ? parsed : 7.20;
  }

  public updateReferencePalmPrice(newPrice: number) {
    if (newPrice <= 0) return;
    const prev = this.referencePalmPrice();
    const rounded = Number(newPrice.toFixed(2));
    this.palmPriceChange.set(Number((rounded - prev).toFixed(2)));
    this.referencePalmPrice.set(rounded);
    localStorage.setItem('smart_palm_ref_price', String(rounded));
    this.toastService.success('อัปเดตราคาปาล์มสำเร็จ', `ตั้งราคาปาล์มสดอ้างอิงเป็น ${rounded.toFixed(2)} บาท/กก. แล้ว`);
  }

  // Summary Computeds
  public readonly totalWeightKg = computed(() => {
    return this.harvestsSignal().reduce((sum, h) => sum + h.weightKg, 0);
  });

  public readonly totalRevenue = computed(() => {
    return this.harvestsSignal().reduce((sum, h) => sum + h.totalAmount, 0);
  });

  public readonly latestHarvest = computed(() => {
    const list = this.harvestsSignal();
    return list.length > 0 ? list[0] : null;
  });

  public readonly averagePricePerKg = computed(() => {
    const list = this.harvestsSignal();
    if (list.length === 0) return 0;
    const totalRev = this.totalRevenue();
    const totalWt = this.totalWeightKg();
    return totalWt > 0 ? Number((totalRev / totalWt).toFixed(2)) : 0;
  });

  private authService = inject(AuthService);

  constructor(private toastService: ToastService) {
    effect(() => {
      const user = this.authService.currentUser();
      this.loadInitialHarvests(user?.id ?? 'guest');
    });
  }

  private getStorageKey(userId?: string): string {
    const uid = userId ?? this.authService.currentUser()?.id ?? 'guest';
    return `smart_palm_harvests_${uid}`;
  }

  private loadInitialHarvests(userId: string) {
    const saved = localStorage.getItem(this.getStorageKey(userId));
    if (saved) {
      try {
        this.harvestsSignal.set(JSON.parse(saved));
        return;
      } catch (e) {
        console.error('Error loading harvests', e);
      }
    }

    if (userId !== 'usr-admin-01') {
      this.harvestsSignal.set([]);
      return;
    }

    // Default Seed Harvest Records (Surat Thani oil palm market)
    const initialHarvests: HarvestRecord[] = [
      {
        id: 'harv-001',
        date: '2026-11-25',
        plotId: 'plot-003',
        plotName: 'แปลงห้วยยอดอัจฉริยะ (โซน C)',
        weightKg: 4250,
        pricePerKg: 7.20,
        totalAmount: 30600,
        buyerName: 'บริษัท สหอุตสาหกรรมน้ำมันปาล์ม จำกัด (มหาชน)',
        oilPercentage: 20.4,
        qualityGrade: 'A',
        notes: 'ทะลายสุกกำลังดี สีส้มอมแดง ไม่มีผลดิบปน',
        createdAt: '2026-11-25T14:30:00'
      },
      {
        id: 'harv-002',
        date: '2026-11-22',
        plotId: 'plot-002',
        plotName: 'แปลงวังวิเศษ (โซน B)',
        weightKg: 8600,
        pricePerKg: 7.15,
        totalAmount: 61490,
        buyerName: 'โรงงานสกัดปาล์มน้ำมัน พุนพิน ไบโอ',
        oilPercentage: 19.8,
        qualityGrade: 'A',
        notes: 'เก็บเกี่ยวรอบปกติ ทะลายขนาดกลาง-ใหญ่สม่ำเสมอ',
        createdAt: '2026-11-22T16:00:00'
      },
      {
        id: 'harv-003',
        date: '2026-11-18',
        plotId: 'plot-001',
        plotName: 'แปลงสุวรรณปาล์ม (โซน A)',
        weightKg: 6100,
        pricePerKg: 7.25,
        totalAmount: 44225,
        buyerName: 'ลานเทเจริญโชค กาญจนดิษฐ์',
        oilPercentage: 21.0,
        qualityGrade: 'A',
        notes: 'คุณภาพดีเยี่ยม เปอร์เซ็นต์น้ำมันสูงตามเกณฑ์มาตรฐาน',
        createdAt: '2026-11-18T15:20:00'
      },
      {
        id: 'harv-004',
        date: '2026-11-05',
        plotId: 'plot-002',
        plotName: 'แปลงวังวิเศษ (โซน B)',
        weightKg: 7900,
        pricePerKg: 6.95,
        totalAmount: 54905,
        buyerName: 'โรงงานสกัดปาล์มน้ำมัน พุนพิน ไบโอ',
        oilPercentage: 19.2,
        qualityGrade: 'B',
        notes: 'มีทางใบติดเล็กน้อย ผ่านการตรวจคัดเกรด',
        createdAt: '2026-11-05T13:45:00'
      },
      {
        id: 'harv-005',
        date: '2026-10-25',
        plotId: 'plot-001',
        plotName: 'แปลงสุวรรณปาล์ม (โซน A)',
        weightKg: 5800,
        pricePerKg: 6.80,
        totalAmount: 39440,
        buyerName: 'ลานเทเจริญโชค กาญจนดิษฐ์',
        oilPercentage: 19.5,
        qualityGrade: 'B',
        notes: 'รอบต้นฤดูผลผลิต',
        createdAt: '2026-10-25T15:00:00'
      },
      {
        id: 'harv-006',
        date: '2026-10-10',
        plotId: 'plot-003',
        plotName: 'แปลงห้วยยอดอัจฉริยะ (โซน C)',
        weightKg: 3900,
        pricePerKg: 6.70,
        totalAmount: 26130,
        buyerName: 'บริษัท สหอุตสาหกรรมน้ำมันปาล์ม จำกัด (มหาชน)',
        oilPercentage: 18.9,
        qualityGrade: 'B',
        notes: 'รอบเก็บเกี่ยวเดือนตุลาคม',
        createdAt: '2026-10-10T14:00:00'
      }
    ];

    this.harvestsSignal.set(initialHarvests);
    this.saveToStorage();
  }

  public addHarvest(record: Omit<HarvestRecord, 'id' | 'totalAmount' | 'createdAt'>): HarvestRecord {
    const totalAmount = Number((record.weightKg * record.pricePerKg).toFixed(2));
    const newRecord: HarvestRecord = {
      ...record,
      id: 'harv-' + Date.now(),
      totalAmount,
      createdAt: new Date().toISOString()
    };

    this.harvestsSignal.update(list => [newRecord, ...list]);
    this.saveToStorage();
    this.toastService.success('บันทึกผลผลิตสำเร็จ', `บันทึกยอดผลผลิต ${record.weightKg.toLocaleString()} กก. มูลค่า ฿${totalAmount.toLocaleString()} เรียบร้อยแล้ว`);
    return newRecord;
  }

  public updateHarvest(id: string, updates: Partial<HarvestRecord>) {
    this.harvestsSignal.update(list =>
      list.map(h => {
        if (h.id === id) {
          const updated = { ...h, ...updates };
          if (updates.weightKg !== undefined || updates.pricePerKg !== undefined) {
            updated.totalAmount = Number((updated.weightKg * updated.pricePerKg).toFixed(2));
          }
          return updated;
        }
        return h;
      })
    );
    this.saveToStorage();
    this.toastService.success('อัปเดตสำเร็จ', 'แก้ไขข้อมูลผลผลิตเรียบร้อยแล้ว');
  }

  public deleteHarvest(id: string) {
    this.harvestsSignal.update(list => list.filter(h => h.id !== id));
    this.saveToStorage();
    this.toastService.info('ลบข้อมูลแล้ว', 'ลบรายการผลผลิตเรียบร้อยแล้ว');
  }

  // Monthly summary aggregation for chart
  public getMonthlySummaries(): MonthlyProductionSummary[] {
    const list = this.harvestsSignal();
    const map = new Map<string, { weight: number; revenue: number }>();

    // Pre-populate months
    const months = [
      { key: '2026-06', label: 'มิ.ย.' },
      { key: '2026-07', label: 'ก.ค.' },
      { key: '2026-08', label: 'ส.ค.' },
      { key: '2026-09', label: 'ก.ย.' },
      { key: '2026-10', label: 'ต.ค.' },
      { key: '2026-11', label: 'พ.ย.' }
    ];

    months.forEach(m => map.set(m.key, { weight: 0, revenue: 0 }));

    // Mock baseline for earlier months
    map.set('2026-06', { weight: 14200, revenue: 92300 });
    map.set('2026-07', { weight: 15800, revenue: 104280 });
    map.set('2026-08', { weight: 17100, revenue: 114570 });
    map.set('2026-09', { weight: 16400, revenue: 111520 });

    list.forEach(h => {
      const monthKey = h.date.substring(0, 7);
      if (map.has(monthKey)) {
        const cur = map.get(monthKey)!;
        cur.weight += h.weightKg;
        cur.revenue += h.totalAmount;
      } else {
        map.set(monthKey, { weight: h.weightKg, revenue: h.totalAmount });
      }
    });

    return months.map(m => {
      const data = map.get(m.key) || { weight: 0, revenue: 0 };
      const avgPrice = data.weight > 0 ? Number((data.revenue / data.weight).toFixed(2)) : 0;
      return {
        month: m.label,
        monthKey: m.key,
        totalWeightKg: data.weight,
        totalRevenue: data.revenue,
        avgPricePerKg: avgPrice
      };
    });
  }

  private saveToStorage() {
    try {
      localStorage.setItem(this.getStorageKey(), JSON.stringify(this.harvestsSignal()));
    } catch (e) {
      console.error(e);
    }
  }
}
