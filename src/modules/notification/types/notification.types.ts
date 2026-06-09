import { NotificationChannel, AlarmLevel } from '@prisma/client';

export interface AlarmNotificationData {
  alarmId: string;
  alarmNo: string;
  deviceId: string;
  alarmLevel: AlarmLevel;
  alarmTitle: string;
  alarmContent: string;
  firstOccurTime: Date;
}

export interface WorkorderNotificationData {
  workorderId: string;
  workorderNo: string;
  title: string;
  description: string;
  priority: AlarmLevel;
  assignedToId: string;
  assignedToName: string;
}

export interface NotificationQueueMessage {
  notificationId: string;
  userId?: string;
  channel: NotificationChannel;
  title: string;
  content: string;
  retryCount: number;
}

export interface SendNotificationParams {
  userIds?: string[];
  channels: NotificationChannel[];
  title: string;
  content: string;
  alarmId?: string;
  workorderId?: string;
}

export interface MatchSubscriptionParams {
  alarmLevel: AlarmLevel;
  alarmType: string;
  deviceId: string;
}

export interface MatchedSubscriber {
  userId: string;
  channels: NotificationChannel[];
}

export interface DutyOfficer {
  id: string;
  name: string;
  phone?: string;
  isEmergencyContact: boolean;
}

export interface EmergencySmsParams {
  phoneNumbers: string[];
  title: string;
  content: string;
  alarmId?: string;
  workorderId?: string;
}

export interface NotificationQueueMessage {
  notificationId: string;
  userId?: string;
  phoneNumber?: string;
  channel: NotificationChannel;
  title: string;
  content: string;
  retryCount: number;
}

export interface CredentialVerificationResult {
  valid: boolean;
  appId?: string;
  permissions?: string[];
  message?: string;
}

export interface SmsSendParams {
  phoneNumbers: string[];
  templateId: string;
  templateParams?: Record<string, string>;
  content?: string;
}

export interface AppMessageSendParams {
  userIds: string[];
  title: string;
  content: string;
  extra?: Record<string, any>;
}

export const NOTIFICATION_QUEUE_KEY = 'notification:queue';

export const MAX_RETRY_COUNT = 3;

export const NOTIFICATION_SERVICE = 'NOTIFICATION_SERVICE';

export const CREDENTIAL_CLEANUP_CRON = '0 0 * * *';

export const NOTIFICATION_RETRY_CRON = '*/5 * * * *';
