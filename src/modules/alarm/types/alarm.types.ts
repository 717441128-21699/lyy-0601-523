import { AlarmLevel } from '@prisma/client';

export interface CreateAlarmParams {
  deviceId: string;
  metricName: string;
  alarmLevel: AlarmLevel;
  metricValue: number;
  thresholdValue: number;
  alarmType?: string;
  alarmTitle?: string;
  alarmContent?: string;
}

export interface AlarmNotificationData {
  alarmId: string;
  alarmNo: string;
  deviceId: string;
  alarmLevel: AlarmLevel;
  alarmTitle: string;
  alarmContent: string;
  firstOccurTime: Date;
}

export interface MergeAlarmsParams {
  mainAlarmId: string;
  alarmIds: string[];
}

export const ALARM_DEDUPLICATION_TTL = 300;

export const REQUIRES_AUDIT_LEVELS: AlarmLevel[] = [AlarmLevel.CRITICAL, AlarmLevel.MAJOR];

export const ALARM_ESCALATION_TIMEOUT = 3600000;

export const ALARM_CLEANUP_DAYS = 30;
