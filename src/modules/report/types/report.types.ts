export type ReportDimension = 'day' | 'week' | 'month' | 'year';

export enum PointCheckResult {
  NOT_FOUND = 'NOT_FOUND',
  NO_AFFECTED_AREA = 'NO_AFFECTED_AREA',
  INSIDE = 'INSIDE',
  OUTSIDE = 'OUTSIDE',
}

export interface PointCheckResponse {
  code: PointCheckResult;
  message: string;
  isInside: boolean | null;
  distance?: number;
  eventId?: string;
  eventTitle?: string;
}

export type ExportType = 'alarm' | 'workorder' | 'device' | 'event';

export interface Point {
  longitude: number;
  latitude: number;
}

export interface AlarmStatsItem {
  period: string;
  total: number;
  critical: number;
  major: number;
  minor: number;
  warning: number;
  processed: number;
  processingRate: number;
  avgProcessingTime: number;
}

export interface AlarmStatsResult {
  items: AlarmStatsItem[];
  summary: {
    total: number;
    processed: number;
    processingRate: number;
    avgProcessingTime: number;
  };
}

export interface WorkorderStatsItem {
  period: string;
  total: number;
  pending: number;
  processing: number;
  completed: number;
  closed: number;
  highPriority: number;
  mediumPriority: number;
  lowPriority: number;
  completionRate: number;
  avgProcessingTime: number;
}

export interface WorkorderStatsResult {
  items: WorkorderStatsItem[];
  summary: {
    total: number;
    completed: number;
    completionRate: number;
    avgProcessingTime: number;
  };
}

export interface DeviceStatsItem {
  deviceId: string;
  deviceCode: string;
  deviceName: string;
  deviceType: string;
  onlineRate: number;
  reportRate: number;
  abnormalCount: number;
  totalReports: number;
  period: string;
}

export interface DeviceStatsResult {
  items: DeviceStatsItem[];
  summary: {
    totalDevices: number;
    onlineDevices: number;
    averageOnlineRate: number;
    averageReportRate: number;
    totalAbnormalCount: number;
  };
}

export interface DutyStatsItem {
  userId: string;
  username: string;
  realName: string;
  dutyCount: number;
  alarmProcessed: number;
  workorderProcessed: number;
  period: string;
}

export interface DutyStatsResult {
  items: DutyStatsItem[];
  summary: {
    totalDutyCount: number;
    totalAlarmProcessed: number;
    totalWorkorderProcessed: number;
  };
}

export interface WaterSupplyEventWithArea {
  id: string;
  eventNo: string;
  eventType: string;
  title: string;
  description: string;
  status: string;
  affectedAreaWkt?: string;
  affectedAreaCoordinates?: Point[];
  affectedAddress?: string;
  affectedPopulation?: number;
  startTime: Date;
  estimatedEndTime?: Date;
  actualEndTime?: Date;
  cause?: string;
  measures?: string;
  affectedArea?: number;
  createdById: string;
  createdAt: Date;
  updatedAt: Date;
}

export const EXPORT_SHEET_NAMES: Record<ExportType, string> = {
  alarm: '告警列表',
  workorder: '工单列表',
  device: '设备列表',
  event: '停水事件列表',
};

export const EXPORT_COLUMNS = {
  alarm: [
    { header: '告警编号', key: 'alarmNo', width: 25 },
    { header: '告警级别', key: 'alarmLevel', width: 12 },
    { header: '告警标题', key: 'alarmTitle', width: 30 },
    { header: '告警内容', key: 'alarmContent', width: 50 },
    { header: '设备名称', key: 'deviceName', width: 20 },
    { header: '状态', key: 'status', width: 12 },
    { header: '首次发生时间', key: 'firstOccurTime', width: 20 },
    { header: '发生次数', key: 'occurCount', width: 10 },
  ],
  workorder: [
    { header: '工单编号', key: 'workorderNo', width: 25 },
    { header: '标题', key: 'title', width: 30 },
    { header: '描述', key: 'description', width: 50 },
    { header: '状态', key: 'status', width: 12 },
    { header: '优先级', key: 'priority', width: 12 },
    { header: '创建时间', key: 'createdAt', width: 20 },
    { header: '处理人', key: 'assignedToName', width: 15 },
  ],
  device: [
    { header: '设备编号', key: 'deviceCode', width: 20 },
    { header: '设备名称', key: 'deviceName', width: 25 },
    { header: '设备类型', key: 'deviceType', width: 15 },
    { header: '状态', key: 'status', width: 12 },
    { header: '地址', key: 'address', width: 30 },
    { header: '安装日期', key: 'installationDate', width: 15 },
    { header: '最后上报时间', key: 'lastReportAt', width: 20 },
  ],
  event: [
    { header: '事件编号', key: 'eventNo', width: 25 },
    { header: '事件类型', key: 'eventType', width: 15 },
    { header: '标题', key: 'title', width: 25 },
    { header: '描述', key: 'description', width: 40 },
    { header: '状态', key: 'status', width: 15 },
    { header: '影响地址', key: 'affectedAddress', width: 30 },
    { header: '影响人口', key: 'affectedPopulation', width: 10 },
    { header: '开始时间', key: 'startTime', width: 20 },
    { header: '预计结束时间', key: 'estimatedEndTime', width: 20 },
    { header: '实际结束时间', key: 'actualEndTime', width: 20 },
  ],
};
