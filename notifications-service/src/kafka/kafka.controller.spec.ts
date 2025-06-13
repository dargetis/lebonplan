import { Test, TestingModule } from '@nestjs/testing';
import { KafkaController } from './kafka.controller';
import { NotificationsService } from '../notifications/notifications.service';
import { EmailNotificationService } from '../notifications/email-notification.service';
import { SMSNotificationService } from '../notifications/sms-notification.service';

describe('KafkaController', () => {
  let controller: KafkaController;
  let notifService: NotificationsService;
  let emailService: EmailNotificationService;
  let smsService: SMSNotificationService;

  beforeEach(async () => {
    notifService = {
      createNotification: jest.fn(),
    } as any;
    emailService = {
      createEmailNotification: jest.fn().mockResolvedValue({ id: 1 }),
      sendEmail: jest.fn(),
    } as any;
    smsService = {
      createSMSNotification: jest.fn().mockResolvedValue({ id: 1 }),
      sendSMS: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [KafkaController],
      providers: [
        { provide: NotificationsService, useValue: notifService },
        { provide: EmailNotificationService, useValue: emailService },
        { provide: SMSNotificationService, useValue: smsService },
      ],
    }).compile();

    controller = module.get<KafkaController>(KafkaController);
  });

  it('handles EMAIL events', async () => {
    await controller.handleNotificationEvent({
      type: 'EMAIL',
      data: {
        userId: 1,
        email: 'a@b.c',
        subject: 'sub',
        templateName: 'tmp',
        variables: { foo: 'bar' },
      },
    });

    expect(emailService.createEmailNotification).toHaveBeenCalled();
    expect(emailService.sendEmail).toHaveBeenCalledWith(1);
  });

  it('handles SMS events', async () => {
    await controller.handleNotificationEvent({
      type: 'SMS',
      userId: 1,
      phoneNumber: '123',
      message: 'hi',
    });
    expect(smsService.createSMSNotification).toHaveBeenCalled();
    expect(smsService.sendSMS).toHaveBeenCalledWith(1);
  });

  it('handles GENERIC events', async () => {
    await controller.handleNotificationEvent({ type: 'GENERIC', userId: 2, message: 'hello' });
    expect(notifService.createNotification).toHaveBeenCalledWith(2, 'hello');
  });

  it('ignores unknown events', async () => {
    await controller.handleNotificationEvent({ type: 'OTHER' });
    expect(notifService.createNotification).not.toHaveBeenCalled();
    expect(emailService.createEmailNotification).not.toHaveBeenCalled();
    expect(smsService.createSMSNotification).not.toHaveBeenCalled();
  });
});
