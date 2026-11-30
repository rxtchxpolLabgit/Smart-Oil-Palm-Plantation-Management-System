export type NotificationType = 
  | 'moisture_low' 
  | 'ph_alert' 
  | 'sensor_offline' 
  | 'rain_incoming' 
  | 'task_due'
  | 'system';

export type NotificationSeverity = 'info' | 'warning' | 'danger' | 'success';

export interface SystemNotification {
  id: string;
  type: NotificationType;
  severity: NotificationSeverity;
  title: string;
  message: string;
  timestamp: string; // ISO
  read: boolean;
  linkRoute?: string;
  badgeLabel?: string;
}

export interface ToastMessage {
  id: string;
  title: string;
  message: string;
  type: 'success' | 'warning' | 'danger' | 'info';
  durationMs?: number;
}
