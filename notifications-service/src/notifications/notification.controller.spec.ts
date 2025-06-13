import { Test, TestingModule } from '@nestjs/testing';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

describe('NotificationController', () => {
  let controller: NotificationsController;
  let service: NotificationsService;

  beforeEach(async () => {
    service = {
      createNotification: jest.fn(),
      getNotificationsForUser: jest.fn(),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [NotificationsController],
      providers: [{ provide: NotificationsService, useValue: service }],
    }).compile();

    controller = module.get<NotificationsController>(NotificationsController);
  });

  it('creates a notification', async () => {
    const dto = { userId: 1, message: 'hi' };
    await controller.createGenericNotification(dto as any);
    expect(service.createNotification).toHaveBeenCalledWith(1, 'hi');
  });

  it('gets notifications for user', async () => {
    await controller.getNotifications(5);
    expect(service.getNotificationsForUser).toHaveBeenCalledWith(5);
  });
});
