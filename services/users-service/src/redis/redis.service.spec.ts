import { RedisService } from './redis.service';
import Redis from 'ioredis';

jest.mock('ioredis');

describe('RedisService', () => {
  let service: RedisService;
  let redisMock: jest.Mocked<Redis>;

  beforeEach(() => {
    // Mock d'une instance de Redis
    redisMock = {
      set: jest.fn(),
      get: jest.fn(),
      del: jest.fn(),
      quit: jest.fn(),
    } as unknown as jest.Mocked<Redis>;

    // Remplace l'implémentation de new Redis()
    (Redis as unknown as jest.Mock).mockImplementation(() => redisMock);

    service = new RedisService();
  });

  it('should set code in redis with correct TTL', async () => {
    await service.setCode('user@example.com', '123456', 300);
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(redisMock.set).toHaveBeenCalledWith(
      'verification:user@example.com',
      '123456',
      'EX',
      300,
    );
  });

  it('should get code from redis', async () => {
    redisMock.get.mockResolvedValue('123456');
    const code = await service.getCode('user@example.com');
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(redisMock.get).toHaveBeenCalledWith('verification:user@example.com');
    expect(code).toBe('123456');
  });

  it('should delete code from redis', async () => {
    await service.deleteCode('user@example.com');
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(redisMock.del).toHaveBeenCalledWith('verification:user@example.com');
  });

  it('should quit redis on module destroy', async () => {
    await service.onModuleDestroy();
    // eslint-disable-next-line @typescript-eslint/unbound-method
    expect(redisMock.quit).toHaveBeenCalled();
  });
});
