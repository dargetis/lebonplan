import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from '../controllers/auth.controller';
import { AuthService } from '../services/auth.service';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';
import { ResendCodeDto } from '../dto/resend-code.dto';
import { ForgetPasswordDto } from '../dto/forget-password.dto';
import { ResetPasswordDto } from '../dto/verify-reset-code.dto';

describe('AuthController', () => {
  let controller: AuthController;
  let authService: AuthService;

  const mockAuthService = {
    register: jest.fn(),
    login: jest.fn(),
    verifyAccount: jest.fn(),
    resendVerificationCode: jest.fn(),
    sendForgetPasswordEmail: jest.fn(),
    resetPasswordWithOTP: jest.fn(),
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
      const dto: ForgetPasswordDto = { email: 'test@example.com' };

      await controller.sendForgetPasswordEmail(dto);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(authService.sendForgetPasswordEmail).toHaveBeenCalledWith(
        dto.email,
      );
    });
  });

  describe('resetPasswordWithToken', () => {
    it('should call authService.resetPasswordWithOTP with dto fields', async () => {
      const dto: ResetPasswordDto = {
        email: 'test@example.com',
        code: '123456',
        newPassword: 'newpass123',
      };

      await controller.resetPasswordWithToken(dto);
      // eslint-disable-next-line @typescript-eslint/unbound-method
      expect(authService.resetPasswordWithOTP).toHaveBeenCalledWith(
        dto.email,
        dto.code,
        dto.newPassword,
      );
    });
  });
});
