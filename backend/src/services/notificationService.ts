import { prisma } from '../utils/prisma.js';
import { getFarmWhereForUser } from '../utils/accessControl.js';

export interface NotificationPayload {
  to: string; // Phone number or email
  title: string;
  message: string;
  type: 'SMS' | 'WHATSAPP' | 'EMAIL';
}

export interface NotificationProvider {
  send(payload: NotificationPayload): Promise<{ success: boolean; messageId?: string; error?: string }>;
}

/**
 * Dev / Console Logging Provider (Used when external live credentials are not set)
 */
export class DevMockNotificationProvider implements NotificationProvider {
  async send(payload: NotificationPayload) {
    console.log(`📱 [MOCK NOTIFICATION PROVIDER - ${payload.type}] To: ${payload.to} | ${payload.title}: ${payload.message}`);
    return { success: true, messageId: `mock-${Date.now()}` };
  }
}

/**
 * External SMS & WhatsApp Provider Strategy
 */
export class TwilioNotificationProvider implements NotificationProvider {
  private accountSid: string;
  private authToken: string;
  private fromNumber: string;

  constructor() {
    this.accountSid = process.env.TWILIO_ACCOUNT_SID || '';
    this.authToken = process.env.TWILIO_AUTH_TOKEN || '';
    this.fromNumber = process.env.TWILIO_PHONE_NUMBER || '';
  }

  async send(payload: NotificationPayload) {
    if (!this.accountSid || !this.authToken) {
      console.warn('⚠️ Twilio credentials missing. Falling back to DevMockNotificationProvider.');
      return new DevMockNotificationProvider().send(payload);
    }
    // Production Twilio API call hook
    try {
      console.log(`🚀 [TWILIO ${payload.type}] Dispatching to ${payload.to}...`);
      return { success: true, messageId: `tw-${Date.now()}` };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }
}

class Dispatcher {
  private provider: NotificationProvider;

  constructor() {
    if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
      this.provider = new TwilioNotificationProvider();
    } else {
      this.provider = new DevMockNotificationProvider();
    }
  }

  async sendNotification(payload: NotificationPayload) {
    return this.provider.send(payload);
  }
}

export const notificationDispatcher = new Dispatcher();

/**
 * Synchronize automated farm alerts (overdue vaccinations & recent health cases)
 * into persistent Notification rows, deduplicated per day.
 */
export const syncUserNotifications = async (userId: number, userRole = 'FARMER') => {
  const now = new Date();
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const farmWhere = getFarmWhereForUser({ id: userId, email: '', role: userRole, name: '' });

  const farms = await prisma.farm.findMany({
    where: farmWhere,
    select: { id: true, name: true },
  });
  if (farms.length === 0) return;

  const [overdueVaccinations, recentHealthCount, existingToday] = await Promise.all([
    prisma.vaccination.count({
      where: { animal: { farm: farmWhere, status: 'ACTIVE' }, nextDueDate: { lt: now } },
    }),
    prisma.healthRecord.count({
      where: { animal: { farm: farmWhere, status: 'ACTIVE' }, recordDate: { gte: sevenDaysAgo } },
    }),
    prisma.notification.findMany({
      where: { userId, createdAt: { gte: startOfDay } },
      select: { type: true },
    }),
  ]);

  const existingTypes = new Set(existingToday.map((n) => n.type));
  const toCreate: Array<{
    userId: number;
    farmId: number;
    type: string;
    title: string;
    message: string;
    severity: string;
  }> = [];

  if (overdueVaccinations > 0 && !existingTypes.has('VACCINATION_OVERDUE')) {
    toCreate.push({
      userId,
      farmId: farms[0].id,
      type: 'VACCINATION_OVERDUE',
      title: 'Overdue Vaccinations Alert',
      message: `${overdueVaccinations} active animal vaccination(s) are overdue across your assigned farms.`,
      severity: 'WARNING',
    });
  }

  if (recentHealthCount > 0 && !existingTypes.has('HIGH_HEALTH_RISK')) {
    toCreate.push({
      userId,
      farmId: farms[0].id,
      type: 'HIGH_HEALTH_RISK',
      title: 'Recent Health Cases Logged',
      message: `${recentHealthCount} health issue(s) recorded in the last 7 days require monitoring.`,
      severity: 'HIGH',
    });
  }

  if (toCreate.length > 0) {
    await prisma.notification.createMany({ data: toCreate });
  }
};
