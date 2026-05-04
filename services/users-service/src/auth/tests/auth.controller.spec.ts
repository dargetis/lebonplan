import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from '../auth.controller';
import { AuthService } from '../auth.service';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';
import { ResendCodeDto } from '../dto/resend-code.dto';
import { SendForgetPasswordEmailDto } from '../dto/forget-password.dto';
import { ResetPasswordWithTokenDto } from '../dto/reset-password-with-token.dto';
import { RefreshTokenDto } from '../dto/refresh-token.dto';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;

  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
    logout: jest.fn(),
    verifyAccount: jest.fn(),
    resendVerificationCode: jest.fn(),
    sendForgetPasswordEmail: jest.fn(),
    resetPasswordWithOTP: jest.fn(),
    resetPasswordWithToken: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: mockAuthService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
    authService = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('register', () => {
    it('should call authService.register with dto', async () => {
      const dto: RegisterDto = {
        email: 'test@example.com',
        password: 'pass123',
      };

      await controller.register(dto);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(authService.register).toHaveBeenCalledWith(dto);
    });
  });

  describe('login', () => {
    it('should call authService.login with dto', async () => {
      const dto: LoginDto = {
        email: 'test@example.com',
        password: 'pass123',
      };

      await controller.login(dto);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(authService.login).toHaveBeenCalledWith(dto);
    });
  });

  describe('logout', () => {
    it('should call authService.logout with refresh token', async () => {
      const dto: RefreshTokenDto = {
        refreshToken: 'refresh-token',
      };

      await controller.logout(dto);
      expect(authService.logout).toHaveBeenCalledWith(dto.refreshToken);
    });
  });

  describe('verifyAccount', () => {
    it('should call authService.verifyAccount with email and code', async () => {
      const body = { email: 'test@example.com', code: '123456' };

      await controller.verifyAccount(body);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(authService.verifyAccount).toHaveBeenCalledWith(
        body.email,
        body.code,
      );
    });
  });

  describe('resendCode', () => {
    it('should call authService.resendVerificationCode with email', async () => {
      const dto: ResendCodeDto = { email: 'test@example.com' };

      await controller.resendCode(dto);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(authService.resendVerificationCode).toHaveBeenCalledWith(
        dto.email,
      );
    });
  });

  describe('forgetPassword', () => {
    it('should call authService.sendForgetPasswordEmail with email', async () => {
      const dto: SendForgetPasswordEmailDto = { email: 'test@example.com' };

      await controller.sendForgetPasswordEmail(dto);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(authService.sendForgetPasswordEmail).toHaveBeenCalledWith(
        dto.email,
      );
    });
  });

  describe('resetPasswordWithToken', () => {
    it('should call authService.resetPasswordWithToken with token and password', async () => {
      const dto: ResetPasswordWithTokenDto = { newPassword: 'newpass123' };

      await controller.resetPasswordWithToken('Bearer token', dto);
      expect(authService.resetPasswordWithToken).toHaveBeenCalledWith(
        'token',
        dto.newPassword,
      );
    });
  });
});
