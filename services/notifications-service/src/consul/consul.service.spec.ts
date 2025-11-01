import { Test, TestingModule } from '@nestjs/testing';
import { ConsulService } from './consul.service';
import Consul from 'consul';

jest.mock('consul');

describe('ConsulService', () => {
  let service: ConsulService;
  let consulMock: any;
  const fetchMock = jest.fn();

  beforeEach(async () => {
    consulMock = {
      agent: {
        service: {
          register: jest.fn().mockResolvedValue(undefined),
          deregister: jest.fn().mockResolvedValue(undefined),
        },
      },
    };
    (Consul as unknown as jest.Mock).mockImplementation(() => consulMock);
    (global as any).fetch = fetchMock.mockResolvedValue({ ok: true });

    const module: TestingModule = await Test.createTestingModule({
      providers: [ConsulService],
    }).compile();

    service = module.get<ConsulService>(ConsulService);
  });

  it('registerService registers in consul when healthy', async () => {
    await service.registerService();
    expect(consulMock.agent.service.register).toHaveBeenCalled();
  });

  it('registerService retries on failure', async () => {
    fetchMock.mockRejectedValueOnce(new Error('fail')).mockResolvedValue({ ok: true });
    await service.registerService();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('onModuleDestroy deregisters service', async () => {
    await service.onModuleDestroy();
    expect(consulMock.agent.service.deregister).toHaveBeenCalled();
  });
});
