import { Test, TestingModule } from '@nestjs/testing';
import { ConsulService } from './consul.service';
import Consul from 'consul';

jest.mock('consul');

describe('ConsulService', () => {
  let service: ConsulService;
  let consulMock: any;

  beforeEach(async () => {
    consulMock = {
      agent: {
        service: {
          list: jest.fn().mockResolvedValue({
            serviceA: { Service: 'service-a', Address: '1.1.1.1', Port: 1111 },
          }),
        },
      },
    };
    (Consul as unknown as jest.Mock).mockImplementation(() => consulMock);

    const module: TestingModule = await Test.createTestingModule({
      providers: [ConsulService],
    }).compile();

    service = module.get<ConsulService>(ConsulService);
  });

  it('returns service url if found', async () => {
    const url = await service.getServiceUrl('service-a');
    expect(url).toBe('http://1.1.1.1:1111');
  });

  it('returns null if not found', async () => {
    consulMock.agent.service.list.mockResolvedValue({});
    const url = await service.getServiceUrl('missing');
    expect(url).toBeNull();
  });

  it('returns null on error', async () => {
    consulMock.agent.service.list.mockRejectedValue(new Error('boom'));
    const url = await service.getServiceUrl('service-a');
    expect(url).toBeNull();
  });
});
