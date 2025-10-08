import { Test, TestingModule } from '@nestjs/testing';
import { GenericProxyController } from './proxy.controller';
import { DiscoveryService } from '../discovery/discovery.service';
import { PassThrough } from 'stream';
import { request as undiciRequest } from 'undici';

jest.mock('undici', () => ({ request: jest.fn() }));

describe('GenericProxyController', () => {
  let controller: GenericProxyController;
  let discovery: DiscoveryService;

  beforeEach(async () => {
    discovery = { resolve: jest.fn().mockResolvedValue('http://target') } as any;
    const module: TestingModule = await Test.createTestingModule({
      controllers: [GenericProxyController],
      providers: [{ provide: DiscoveryService, useValue: discovery }],
    }).compile();

    controller = module.get<GenericProxyController>(GenericProxyController);
  });

  it('proxies request and pipes response', async () => {
    const resStream = new PassThrough();
    const reqStream = new PassThrough();
    (undiciRequest as jest.Mock).mockResolvedValue({
      statusCode: 200,
      headers: { foo: 'bar' },
      body: resStream,
    });
    const req: any = Object.assign(reqStream, { method: 'GET', headers: {}, originalUrl: '/users/test' });
    const res: any = Object.assign(new PassThrough(), {
      status: jest.fn().mockReturnThis(),
      setHeader: jest.fn(),
    });

    await controller.proxy('users', req, res);

    expect(discovery.resolve).toHaveBeenCalledWith('users');
    expect(res.status).toHaveBeenCalledWith(200);
    expect(res.setHeader).toHaveBeenCalledWith('foo', 'bar');
  });

  it('throws on request error', async () => {
    (undiciRequest as jest.Mock).mockRejectedValue(new Error('fail'));
    await expect(
      controller.proxy('users', { method: 'GET', headers: {}, originalUrl: '/users' } as any, { status: jest.fn(), setHeader: jest.fn() } as any),
    ).rejects.toThrow('Proxy error: fail');
  });
});
