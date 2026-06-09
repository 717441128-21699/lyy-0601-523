import * as dayjs from 'dayjs';

export function generateId(prefix: string): string {
  const timestamp = dayjs().format('YYYYMMDDHHmmss');
  const random = Math.random().toString(36).substring(2, 8).toUpperCase();
  return `${prefix}${timestamp}${random}`;
}

export function generateAlarmNo(): string {
  return generateId('ALM');
}

export function generateWorkorderNo(): string {
  return generateId('WO');
}

export function generateEventNo(): string {
  return generateId('EVT');
}

export function generateAppId(): string {
  return 'APP' + Math.random().toString(36).substring(2, 10).toUpperCase();
}

export function generateAppSecret(): string {
  return (
    Math.random().toString(36).substring(2, 16) + Math.random().toString(36).substring(2, 16)
  ).toUpperCase();
}

export function generateDeduplicationKey(
  deviceId: string,
  metricName: string,
  alarmLevel: string,
): string {
  return `alarm:dedupe:${deviceId}:${metricName}:${alarmLevel}`;
}
