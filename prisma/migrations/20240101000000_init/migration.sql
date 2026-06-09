-- Enable PostGIS extension
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;

-- CreateEnum
CREATE TYPE "UserRole" AS ENUM ('ADMIN', 'DISPATCHER', 'INSPECTOR', 'VIEWER');

-- CreateEnum
CREATE TYPE "DeviceType" AS ENUM ('WATER_PRESSURE', 'WATER_LEVEL', 'FLOW_METER', 'VALVE', 'WATER_QUALITY');

-- CreateEnum
CREATE TYPE "DeviceStatus" AS ENUM ('ONLINE', 'OFFLINE', 'FAULT', 'MAINTENANCE');

-- CreateEnum
CREATE TYPE "AlarmLevel" AS ENUM ('CRITICAL', 'MAJOR', 'MINOR', 'WARNING');

-- CreateEnum
CREATE TYPE "AlarmStatus" AS ENUM ('PENDING', 'PROCESSING', 'ACKNOWLEDGED', 'CLOSED', 'ESCALATED');

-- CreateEnum
CREATE TYPE "WorkorderStatus" AS ENUM ('PENDING', 'ASSIGNED', 'PROCESSING', 'COMPLETED', 'CLOSED', 'ESCALATED', 'EXPIRED');

-- CreateEnum
CREATE TYPE "DutyShift" AS ENUM ('MORNING', 'AFTERNOON', 'NIGHT');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('SMS', 'APP', 'EMAIL', 'WECHAT');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('PENDING', 'SENT', 'FAILED', 'READ');

-- CreateEnum
CREATE TYPE "CredentialStatus" AS ENUM ('ACTIVE', 'EXPIRED', 'REVOKED');

-- CreateEnum
CREATE TYPE "WaterSupplyStatus" AS ENUM ('NORMAL', 'WARNING', 'INTERRUPTED', 'RESTORED');

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "realName" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "role" "UserRole" NOT NULL DEFAULT 'VIEWER',
    "department" TEXT,
    "avatar" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "lastLoginAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Device" (
    "id" TEXT NOT NULL,
    "deviceCode" TEXT NOT NULL,
    "deviceName" TEXT NOT NULL,
    "deviceType" "DeviceType" NOT NULL,
    "status" "DeviceStatus" NOT NULL DEFAULT 'ONLINE',
    "location" geometry(Point, 4326),
    "address" TEXT,
    "longitude" DOUBLE PRECISION,
    "latitude" DOUBLE PRECISION,
    "installationDate" TIMESTAMP(3),
    "manufacturer" TEXT,
    "model" TEXT,
    "description" TEXT,
    "lastReportAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Device_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeviceThreshold" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "metricName" TEXT NOT NULL,
    "warningMin" DOUBLE PRECISION,
    "warningMax" DOUBLE PRECISION,
    "criticalMin" DOUBLE PRECISION,
    "criticalMax" DOUBLE PRECISION,
    "unit" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DeviceThreshold_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DeviceDataReport" (
    "id" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "reportTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metricName" TEXT NOT NULL,
    "metricValue" DOUBLE PRECISION NOT NULL,
    "unit" TEXT NOT NULL,
    "isAbnormal" BOOLEAN NOT NULL DEFAULT false,
    "alarmLevel" "AlarmLevel",
    "rawData" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "DeviceDataReport_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Alarm" (
    "id" TEXT NOT NULL,
    "alarmNo" TEXT NOT NULL,
    "deviceId" TEXT NOT NULL,
    "alarmLevel" "AlarmLevel" NOT NULL,
    "alarmType" TEXT NOT NULL,
    "alarmTitle" TEXT NOT NULL,
    "alarmContent" TEXT NOT NULL,
    "metricName" TEXT,
    "metricValue" DOUBLE PRECISION,
    "thresholdValue" DOUBLE PRECISION,
    "status" "AlarmStatus" NOT NULL DEFAULT 'PENDING',
    "firstOccurTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastOccurTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "occurCount" INTEGER NOT NULL DEFAULT 1,
    "mergedAlarmIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "deduplicationKey" TEXT NOT NULL,
    "ackAt" TIMESTAMP(3),
    "ackBy" TEXT,
    "closeAt" TIMESTAMP(3),
    "closeBy" TEXT,
    "closeReason" TEXT,
    "requiresAudit" BOOLEAN NOT NULL DEFAULT false,
    "auditPassed" BOOLEAN,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Alarm_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AlarmAudit" (
    "id" TEXT NOT NULL,
    "alarmId" TEXT NOT NULL,
    "auditorId" TEXT NOT NULL,
    "auditResult" BOOLEAN NOT NULL,
    "auditOpinion" TEXT,
    "auditTime" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AlarmAudit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Workorder" (
    "id" TEXT NOT NULL,
    "workorderNo" TEXT NOT NULL,
    "alarmId" TEXT,
    "deviceId" TEXT,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "WorkorderStatus" NOT NULL DEFAULT 'PENDING',
    "priority" "AlarmLevel" NOT NULL,
    "type" TEXT NOT NULL,
    "assignedToId" TEXT,
    "assignedAt" TIMESTAMP(3),
    "expectedFinishTime" TIMESTAMP(3),
    "actualFinishTime" TIMESTAMP(3),
    "escalated" BOOLEAN NOT NULL DEFAULT false,
    "escalatedAt" TIMESTAMP(3),
    "escalateLevel" INTEGER NOT NULL DEFAULT 0,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Workorder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WorkorderLog" (
    "id" TEXT NOT NULL,
    "workorderId" TEXT NOT NULL,
    "operatorId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "remark" TEXT,
    "beforeStatus" "WorkorderStatus",
    "afterStatus" "WorkorderStatus",
    "attachmentUrls" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "WorkorderLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DutyRoster" (
    "id" TEXT NOT NULL,
    "dutyDate" TIMESTAMP(3) NOT NULL,
    "shift" "DutyShift" NOT NULL,
    "userId" TEXT NOT NULL,
    "isBackup" BOOLEAN NOT NULL DEFAULT false,
    "remark" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DutyRoster_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "DutyContact" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "position" TEXT NOT NULL,
    "isOnCall" BOOLEAN NOT NULL DEFAULT false,
    "priority" INTEGER NOT NULL DEFAULT 0,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "DutyContact_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WaterSupplyEvent" (
    "id" TEXT NOT NULL,
    "eventNo" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "status" "WaterSupplyStatus" NOT NULL DEFAULT 'INTERRUPTED',
    "affectedArea" geometry(Polygon, 4326),
    "affectedAddress" TEXT,
    "affectedPopulation" INTEGER,
    "startTime" TIMESTAMP(3) NOT NULL,
    "estimatedEndTime" TIMESTAMP(3),
    "actualEndTime" TIMESTAMP(3),
    "cause" TEXT,
    "measures" TEXT,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WaterSupplyEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subscription" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "alarmLevel" "AlarmLevel"[] DEFAULT ARRAY[]::"AlarmLevel"[],
    "alarmTypes" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "deviceIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "channels" "NotificationChannel"[] DEFAULT ARRAY[]::"NotificationChannel"[],
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Notification" (
    "id" TEXT NOT NULL,
    "userId" TEXT,
    "workorderId" TEXT,
    "alarmId" TEXT,
    "channel" "NotificationChannel" NOT NULL,
    "title" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "status" "NotificationStatus" NOT NULL DEFAULT 'PENDING',
    "sentAt" TIMESTAMP(3),
    "readAt" TIMESTAMP(3),
    "retryCount" INTEGER NOT NULL DEFAULT 0,
    "errorMessage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Notification_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ApiCredential" (
    "id" TEXT NOT NULL,
    "appId" TEXT NOT NULL,
    "appSecret" TEXT NOT NULL,
    "appName" TEXT NOT NULL,
    "description" TEXT,
    "allowedIps" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "CredentialStatus" NOT NULL DEFAULT 'ACTIVE',
    "expiresAt" TIMESTAMP(3),
    "lastUsedAt" TIMESTAMP(3),
    "usageCount" INTEGER NOT NULL DEFAULT 0,
    "createdById" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ApiCredential_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SystemConfig" (
    "id" TEXT NOT NULL,
    "configKey" TEXT NOT NULL,
    "configValue" TEXT NOT NULL,
    "description" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SystemConfig_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "User_username_key" ON "User"("username");
CREATE INDEX "User_username_idx" ON "User"("username");
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE UNIQUE INDEX "Device_deviceCode_key" ON "Device"("deviceCode");
CREATE INDEX "Device_deviceType_idx" ON "Device"("deviceType");
CREATE INDEX "Device_status_idx" ON "Device"("status");
CREATE INDEX "Device_deviceCode_idx" ON "Device"("deviceCode");
CREATE INDEX "Device_location_idx" ON "Device" USING GIST("location");

-- CreateIndex
CREATE UNIQUE INDEX "DeviceThreshold_deviceId_metricName_key" ON "DeviceThreshold"("deviceId", "metricName");
CREATE INDEX "DeviceThreshold_deviceId_idx" ON "DeviceThreshold"("deviceId");

-- CreateIndex
CREATE INDEX "DeviceDataReport_deviceId_reportTime_idx" ON "DeviceDataReport"("deviceId", "reportTime");
CREATE INDEX "DeviceDataReport_reportTime_idx" ON "DeviceDataReport"("reportTime");
CREATE INDEX "DeviceDataReport_isAbnormal_idx" ON "DeviceDataReport"("isAbnormal");

-- CreateIndex
CREATE UNIQUE INDEX "Alarm_alarmNo_key" ON "Alarm"("alarmNo");
CREATE INDEX "Alarm_deviceId_idx" ON "Alarm"("deviceId");
CREATE INDEX "Alarm_status_idx" ON "Alarm"("status");
CREATE INDEX "Alarm_alarmLevel_idx" ON "Alarm"("alarmLevel");
CREATE INDEX "Alarm_firstOccurTime_idx" ON "Alarm"("firstOccurTime");
CREATE INDEX "Alarm_deduplicationKey_idx" ON "Alarm"("deduplicationKey");

-- CreateIndex
CREATE INDEX "AlarmAudit_alarmId_idx" ON "AlarmAudit"("alarmId");
CREATE INDEX "AlarmAudit_auditorId_idx" ON "AlarmAudit"("auditorId");

-- CreateIndex
CREATE UNIQUE INDEX "Workorder_workorderNo_key" ON "Workorder"("workorderNo");
CREATE INDEX "Workorder_status_idx" ON "Workorder"("status");
CREATE INDEX "Workorder_assignedToId_idx" ON "Workorder"("assignedToId");
CREATE INDEX "Workorder_createdAt_idx" ON "Workorder"("createdAt");
CREATE INDEX "Workorder_alarmId_idx" ON "Workorder"("alarmId");

-- CreateIndex
CREATE INDEX "WorkorderLog_workorderId_idx" ON "WorkorderLog"("workorderId");
CREATE INDEX "WorkorderLog_operatorId_idx" ON "WorkorderLog"("operatorId");
CREATE INDEX "WorkorderLog_createdAt_idx" ON "WorkorderLog"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "DutyRoster_dutyDate_shift_userId_key" ON "DutyRoster"("dutyDate", "shift", "userId");
CREATE INDEX "DutyRoster_dutyDate_idx" ON "DutyRoster"("dutyDate");
CREATE INDEX "DutyRoster_userId_idx" ON "DutyRoster"("userId");

-- CreateIndex
CREATE INDEX "DutyContact_isOnCall_idx" ON "DutyContact"("isOnCall");
CREATE INDEX "DutyContact_department_idx" ON "DutyContact"("department");

-- CreateIndex
CREATE UNIQUE INDEX "WaterSupplyEvent_eventNo_key" ON "WaterSupplyEvent"("eventNo");
CREATE INDEX "WaterSupplyEvent_status_idx" ON "WaterSupplyEvent"("status");
CREATE INDEX "WaterSupplyEvent_startTime_idx" ON "WaterSupplyEvent"("startTime");
CREATE INDEX "WaterSupplyEvent_affectedArea_idx" ON "WaterSupplyEvent" USING GIST("affectedArea");

-- CreateIndex
CREATE INDEX "Subscription_userId_idx" ON "Subscription"("userId");

-- CreateIndex
CREATE INDEX "Notification_userId_idx" ON "Notification"("userId");
CREATE INDEX "Notification_status_idx" ON "Notification"("status");
CREATE INDEX "Notification_channel_idx" ON "Notification"("channel");
CREATE INDEX "Notification_createdAt_idx" ON "Notification"("createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "ApiCredential_appId_key" ON "ApiCredential"("appId");
CREATE INDEX "ApiCredential_appId_idx" ON "ApiCredential"("appId");
CREATE INDEX "ApiCredential_status_idx" ON "ApiCredential"("status");

-- CreateIndex
CREATE UNIQUE INDEX "SystemConfig_configKey_key" ON "SystemConfig"("configKey");
CREATE INDEX "SystemConfig_configKey_idx" ON "SystemConfig"("configKey");

-- AddForeignKey
ALTER TABLE "DeviceThreshold" ADD CONSTRAINT "DeviceThreshold_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DeviceDataReport" ADD CONSTRAINT "DeviceDataReport_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Alarm" ADD CONSTRAINT "Alarm_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AlarmAudit" ADD CONSTRAINT "AlarmAudit_alarmId_fkey" FOREIGN KEY ("alarmId") REFERENCES "Alarm"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "AlarmAudit" ADD CONSTRAINT "AlarmAudit_auditorId_fkey" FOREIGN KEY ("auditorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Workorder" ADD CONSTRAINT "Workorder_alarmId_fkey" FOREIGN KEY ("alarmId") REFERENCES "Alarm"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Workorder" ADD CONSTRAINT "Workorder_deviceId_fkey" FOREIGN KEY ("deviceId") REFERENCES "Device"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Workorder" ADD CONSTRAINT "Workorder_assignedToId_fkey" FOREIGN KEY ("assignedToId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Workorder" ADD CONSTRAINT "Workorder_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WorkorderLog" ADD CONSTRAINT "WorkorderLog_workorderId_fkey" FOREIGN KEY ("workorderId") REFERENCES "Workorder"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "WorkorderLog" ADD CONSTRAINT "WorkorderLog_operatorId_fkey" FOREIGN KEY ("operatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "DutyRoster" ADD CONSTRAINT "DutyRoster_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WaterSupplyEvent" ADD CONSTRAINT "WaterSupplyEvent_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subscription" ADD CONSTRAINT "Subscription_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_workorderId_fkey" FOREIGN KEY ("workorderId") REFERENCES "Workorder"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Notification" ADD CONSTRAINT "Notification_alarmId_fkey" FOREIGN KEY ("alarmId") REFERENCES "Alarm"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApiCredential" ADD CONSTRAINT "ApiCredential_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
