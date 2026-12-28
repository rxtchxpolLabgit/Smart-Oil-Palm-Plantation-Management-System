import { Injectable, signal, computed, effect, inject } from '@angular/core';
import { FarmPlot } from '../models/farm.model';
import { ToastService } from './toast.service';
import { AuthService } from './auth.service';

@Injectable({
  providedIn: 'root'
})
export class FarmService {
  private plotsSignal = signal<FarmPlot[]>([]);
  public readonly plots = this.plotsSignal.asReadonly();

  // Active selected plot on Dashboard ('all' or specific plotId)
  public readonly selectedPlotId = signal<string>('all');

  public readonly selectedPlot = computed(() => {
    const id = this.selectedPlotId();
    if (id === 'all') return null;
    return this.plotsSignal().find(p => p.id === id) ?? null;
  });

  public readonly activeAreaRai = computed(() => {
    const p = this.selectedPlot();
    return p ? p.areaRai : this.totalAreaRai();
  });

  public readonly activeTreesCount = computed(() => {
    const p = this.selectedPlot();
    return p ? p.treesCount : this.totalTrees();
  });

  public selectPlot(plotId: string) {
    this.selectedPlotId.set(plotId);
  }

  public readonly totalAreaRai = computed(() => {
    return this.plotsSignal().reduce((sum, p) => sum + p.areaRai, 0);
  });

  public readonly totalTrees = computed(() => {
    return this.plotsSignal().reduce((sum, p) => sum + p.treesCount, 0);
  });

  public readonly averagePalmAge = computed(() => {
    const list = this.plotsSignal();
    if (list.length === 0) return 0;
    const totalAge = list.reduce((sum, p) => sum + p.palmAgeYears, 0);
    return Number((totalAge / list.length).toFixed(1));
  });

  private authService = inject(AuthService);

  constructor(private toastService: ToastService) {
    effect(() => {
      const user = this.authService.currentUser();
      this.selectedPlotId.set('all');
      this.loadInitialPlots(user?.id ?? 'guest');
    });
  }

  private getStorageKey(userId?: string): string {
    const uid = userId ?? this.authService.currentUser()?.id ?? 'guest';
    return `smart_palm_plots_${uid}`;
  }

  private loadInitialPlots(userId: string) {
    const saved = localStorage.getItem(this.getStorageKey(userId));
    if (saved) {
      try {
        this.plotsSignal.set(JSON.parse(saved));
        return;
      } catch (e) {
        console.error('Error loading plots', e);
      }
    }

    // Seed account-specific plots for seeded test accounts; newly registered accounts start clean (0 plots)
    if (userId === 'usr-somchai-02') {
      this.plotsSignal.set([
        {
          id: 'plot-sc-01',
          code: 'P-PHANGNGA-01',
          name: 'แปลงโคกกลอย (พังงา)',
          areaRai: 8.0,
          treesCount: 176,
          palmAgeYears: 7,
          palmVariety: 'สุราษฎร์ธานี 7 (Surat Thani 7)',
          soilType: 'ดินร่วนปนทราย (Sandy Loam)',
          irrigationType: 'rain_fed',
          location: 'ต.โคกกลอย อ.ตะกั่วทุ่ง จ.พังงา',
          status: 'optimal',
          currentSoilMoisture: 51.0,
          currentPh: 6.0,
          lastHarvestDate: '2026-12-10',
          notes: 'สวนอาศัยน้ำฝน คลุมโคนด้วยทางใบปาล์มช่วงเข้าแล้ง',
          createdAt: '2025-05-12'
        }
      ]);
      this.saveToStorage();
      return;
    }

    if (userId === 'usr-nattapong-03') {
      this.plotsSignal.set([
        {
          id: 'plot-np-01',
          code: 'P-SONGKHLA-01',
          name: 'แปลงสะเดาวิจัย (สงขลา)',
          areaRai: 5.0,
          treesCount: 110,
          palmAgeYears: 4,
          palmVariety: 'เทเนอรา (Tenera)',
          soilType: 'ดินร่วนเหนียว (Clay Loam)',
          irrigationType: 'irrigated',
          location: 'ต.สะเดา อ.สะเดา จ.สงขลา',
          status: 'optimal',
          currentSoilMoisture: 55.2,
          currentPh: 6.3,
          lastHarvestDate: '2026-12-14',
          notes: 'แปลงทดลองตรวจวัดค่า pH และ NPK ร่วมกับระบบน้ำมินิสปริงเกอร์',
          createdAt: '2025-07-01'
        }
      ]);
      this.saveToStorage();
      return;
    }

    if (userId !== 'usr-admin-01') {
      this.plotsSignal.set([]);
      return;
    }

    // Default Seed Farm Plots
    const initialPlots: FarmPlot[] = [
      {
        id: 'plot-001',
        code: 'P-SURAT-01',
        name: 'แปลงสุวรรณปาล์ม (โซน A)',
        areaRai: 25.0,
        treesCount: 550,
        palmAgeYears: 8,
        palmVariety: 'สุราษฎร์ธานี 7 (Surat Thani 7)',
        soilType: 'ดินร่วนปนทราย (Sandy Loam)',
        irrigationType: 'irrigated',
        location: 'ต.พลายวาส อ.กาญจนดิษฐ์ จ.สุราษฎร์ธานี',
        coordinates: { lat: 9.1382, lng: 99.4712 },
        status: 'optimal',
        currentSoilMoisture: 48.5,
        currentPh: 6.2,
        lastHarvestDate: '2026-11-18',
        notes: 'ติดตั้งหัวสปริงเกอร์เหวี่ยงรอบโคนทุกต้น บำรุงแม่ปุ๋ยสม่ำเสมอ ทะลายสมบูรณ์',
        createdAt: '2024-03-15'
      },
      {
        id: 'plot-002',
        code: 'P-SURAT-02',
        name: 'แปลงวังวิเศษ (โซน B)',
        areaRai: 40.0,
        treesCount: 880,
        palmAgeYears: 12,
        palmVariety: 'เทเนอรา คอมแพ็ค (Tenera Compact)',
        soilType: 'ดินร่วนเหนียวปนทราย (Clay Sandy Loam)',
        irrigationType: 'rain_fed',
        location: 'ต.กรูด อ.พุนพิน จ.สุราษฎร์ธานี',
        coordinates: { lat: 9.1021, lng: 99.2319 },
        status: 'attention',
        currentSoilMoisture: 42.1,
        currentPh: 5.9,
        lastHarvestDate: '2026-11-22',
        notes: 'พื้นที่ลาดเอียงเล็กน้อย ระบายน้ำดี ต้องเฝ้าระวังความชื้นช่วงฤดูแล้ง',
        createdAt: '2023-08-10'
      },
      {
        id: 'plot-003',
        code: 'P-KRABI-01',
        name: 'แปลงห้วยยอดอัจฉริยะ (โซน C)',
        areaRai: 18.5,
        treesCount: 410,
        palmAgeYears: 5,
        palmVariety: 'ยูนิวานิช ดีพีวัน (Univani DxD)',
        soilType: 'ดินร่วนตะกอนน้ำพา (Alluvial Loam)',
        irrigationType: 'rain_fed',
        location: 'ต.อ่าวลึกเหนือ อ.อ่าวลึก จ.กระบี่',
        coordinates: { lat: 8.3751, lng: 98.7289 },
        status: 'optimal',
        currentSoilMoisture: 53.0,
        currentPh: 6.4,
        lastHarvestDate: '2026-11-25',
        notes: 'แปลงปาล์มวัยเริ่มให้ผลผลิตเต็มที่ ติดตั้งเซนเซอร์ IoT วัดความชื้นระดับราก 2 จุด',
        createdAt: '2025-01-20'
      }
    ];

    this.plotsSignal.set(initialPlots);
    this.saveToStorage();
  }

  public getPlotById(id: string): FarmPlot | undefined {
    return this.plotsSignal().find(p => p.id === id);
  }

  public addPlot(plot: Omit<FarmPlot, 'id' | 'createdAt'>): FarmPlot {
    const newPlot: FarmPlot = {
      ...plot,
      id: 'plot-' + Date.now(),
      createdAt: new Date().toISOString()
    };

    this.plotsSignal.update(list => [newPlot, ...list]);
    this.saveToStorage();
    this.toastService.success('เพิ่มแปลงสำเร็จ', `เพิ่ม "${newPlot.name}" (${newPlot.areaRai} ไร่) เรียบร้อยแล้ว`);
    return newPlot;
  }

  public updatePlot(id: string, updates: Partial<FarmPlot>) {
    this.plotsSignal.update(list =>
      list.map(p => p.id === id ? { ...p, ...updates } : p)
    );
    this.saveToStorage();
    this.toastService.success('บันทึกสำเร็จ', 'อัปเดตข้อมูลแปลงสวนปาล์มเรียบร้อยแล้ว');
  }

  public deletePlot(id: string) {
    const target = this.plotsSignal().find(p => p.id === id);
    if (!target) return;

    this.plotsSignal.update(list => list.filter(p => p.id !== id));
    this.saveToStorage();
    this.toastService.info('ลบแปลงแล้ว', `ลบแปลง "${target.name}" ออกจากระบบแล้ว`);
  }

  private saveToStorage() {
    try {
      localStorage.setItem(this.getStorageKey(), JSON.stringify(this.plotsSignal()));
    } catch (e) {
      console.error(e);
    }
  }
}
