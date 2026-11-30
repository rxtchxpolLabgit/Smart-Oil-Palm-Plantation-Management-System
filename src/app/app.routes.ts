import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./components/auth/auth.component').then(m => m.AuthComponent),
    data: { mode: 'login' },
    title: 'เข้าสู่ระบบ - SMART PALM'
  },
  {
    path: 'register',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./components/auth/auth.component').then(m => m.AuthComponent),
    data: { mode: 'register' },
    title: 'สมัครสมาชิก - SMART PALM'
  },
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent),
    title: 'Dashboard - SMART PALM'
  },
  {
    path: 'iot-monitoring',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./components/iot-monitoring/iot-monitoring.component').then(m => m.IotMonitoringComponent),
    title: 'IoT Monitoring - SMART PALM'
  },
  {
    path: 'ai-prediction',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./components/ai-prediction/ai-prediction.component').then(m => m.AiPredictionComponent),
    title: 'AI Prediction - SMART PALM'
  },
  {
    path: 'weather',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./components/weather/weather.component').then(m => m.WeatherComponent),
    title: 'Weather - SMART PALM'
  },
  {
    path: 'water-fertilizer',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./components/water-fertilizer/water-fertilizer.component').then(m => m.WaterFertilizerComponent),
    title: 'Water & Fertilizer - SMART PALM'
  },
  {
    path: 'farm-management',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./components/farm-management/farm-management.component').then(m => m.FarmManagementComponent),
    title: 'Farm Management - SMART PALM'
  },
  {
    path: 'production',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./components/production/production.component').then(m => m.ProductionComponent),
    title: 'Production - SMART PALM'
  },
  {
    path: 'finance',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./components/finance/finance.component').then(m => m.FinanceComponent),
    title: 'Finance - SMART PALM'
  },
  {
    path: 'activities',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./components/activity/activity.component').then(m => m.ActivityComponent),
    title: 'Activities - SMART PALM'
  },
  {
    path: 'settings',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./components/settings/settings.component').then(m => m.SettingsComponent),
    title: 'Settings & Simulation - SMART PALM'
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
