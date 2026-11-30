import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full'
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./components/dashboard/dashboard.component').then(m => m.DashboardComponent),
    title: 'Dashboard - SMART PALM'
  },
  {
    path: 'iot-monitoring',
    loadComponent: () =>
      import('./components/iot-monitoring/iot-monitoring.component').then(m => m.IotMonitoringComponent),
    title: 'IoT Monitoring - SMART PALM'
  },
  {
    path: 'ai-prediction',
    loadComponent: () =>
      import('./components/ai-prediction/ai-prediction.component').then(m => m.AiPredictionComponent),
    title: 'AI Prediction - SMART PALM'
  },
  {
    path: 'weather',
    loadComponent: () =>
      import('./components/weather/weather.component').then(m => m.WeatherComponent),
    title: 'Weather - SMART PALM'
  },
  {
    path: 'water-fertilizer',
    loadComponent: () =>
      import('./components/water-fertilizer/water-fertilizer.component').then(m => m.WaterFertilizerComponent),
    title: 'Water & Fertilizer - SMART PALM'
  },
  {
    path: 'farm-management',
    loadComponent: () =>
      import('./components/farm-management/farm-management.component').then(m => m.FarmManagementComponent),
    title: 'Farm Management - SMART PALM'
  },
  {
    path: 'production',
    loadComponent: () =>
      import('./components/production/production.component').then(m => m.ProductionComponent),
    title: 'Production - SMART PALM'
  },
  {
    path: 'finance',
    loadComponent: () =>
      import('./components/finance/finance.component').then(m => m.FinanceComponent),
    title: 'Finance - SMART PALM'
  },
  {
    path: 'activities',
    loadComponent: () =>
      import('./components/activity/activity.component').then(m => m.ActivityComponent),
    title: 'Activities - SMART PALM'
  },
  {
    path: 'settings',
    loadComponent: () =>
      import('./components/settings/settings.component').then(m => m.SettingsComponent),
    title: 'Settings & Simulation - SMART PALM'
  },
  {
    path: '**',
    redirectTo: 'dashboard'
  }
];
