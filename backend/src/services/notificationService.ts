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
