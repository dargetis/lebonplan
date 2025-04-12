import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AuthService } from '../services/auth.service';
import { LoginDto } from '../dto/login.dto';
import { ResendCodeDto } from '../dto/resend-code.dto';
import { ForgetPasswordDto } from '../dto/forget-password.dto';
import { RegisterDto } from '../dto/register.dto';
import { ResetPasswordDto } from '../dto/reset-password.dto';
import { VerifyAccountDto } from '../dto/verify-account.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('verify-account')
  async verifyAccount(@Body() dto: VerifyAccountDto) {
    return this.authService.verifyAccount(dto.email, dto.code);
  }

  @Post('resend-code')
  async resendCode(@Body() dto: ResendCodeDto) {
    return this.authService.resendVerificationCode(dto.email);
  }

  // Demande de réinitialisation du mot de passe (public)
  @Post('forget-password')
  async forgetPassword(@Body() dto: ForgetPasswordDto) {
    return this.authService.sendForgetPasswordEmail(dto.email);
  }

  @Post('reset-password')
  async resetPasswordWithToken(@Body() dto: ResetPasswordDto) {
    return this.authService.resetPasswordWithOTP(
      dto.email,
      dto.code,
      dto.newPassword,
    );
  }
}
