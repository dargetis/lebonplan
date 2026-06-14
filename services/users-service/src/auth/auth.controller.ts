import { Body, Controller, Headers, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { Public } from '@lebonplan/shared-auth';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { LoginProviderDto } from './dto/login-provider.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';
import { ResendCodeDto } from './dto/resend-code.dto';
import { SendForgetPasswordEmailDto } from './dto/forget-password.dto';
import { RegisterDto } from './dto/register.dto';
import { verifyResetCodeDto } from './dto/verify-reset-code.dto';
import { VerifyAccountDto } from './dto/verify-account.dto';
import { ResetPasswordWithTokenDto } from './dto/reset-password-with-token.dto';
import {
  ApiForgetPassword,
  ApiLogin,
  ApiProviderLogin,
  ApiRegister,
  ApiResendVerificationCode,
  ApiResetPassword,
  ApiVerifyAccount,
  ApiVerifyResetCode,
} from './decorators/auth-swagger.decorators';

@Public()
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  @ApiRegister()
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @ApiLogin()
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post('login/provider')
  @ApiProviderLogin()
  async loginWithProvider(@Body() dto: LoginProviderDto) {
    return this.authService.loginWithProvider(dto);
  }

  @Post('refresh-session')
  async refreshSession(@Body() dto: RefreshTokenDto) {
    return this.authService.refreshSession(dto.refreshToken);
  }

  @Post('logout')
  async logout(@Body() dto: RefreshTokenDto) {
    return this.authService.logout(dto.refreshToken);
  }

  @ApiVerifyAccount()
  @Post('verify-account')
  async verifyAccount(@Body() dto: VerifyAccountDto) {
    return this.authService.verifyAccount(dto.email, dto.code);
  }

  @ApiResendVerificationCode()
  @Post('resend-code')
  async resendCode(@Body() dto: ResendCodeDto) {
    return this.authService.resendVerificationCode(dto.email);
  }

  @ApiForgetPassword()
  @Post('forget-password/email')
  async sendForgetPasswordEmail(@Body() dto: SendForgetPasswordEmailDto) {
    return this.authService.sendForgetPasswordEmail(dto.email);
  }

  @Post('forget-password/code')
  @ApiVerifyResetCode()
  async verifyResetCode(@Body() dto: verifyResetCodeDto) {
    return this.authService.verifyResetCode(dto.email, dto.code);
  }

  @Post('forget-password/reset')
  @ApiResetPassword()
  @ApiBearerAuth('access-token')
  @ApiParam({
    name: 'Authorization',
    required: false,
    description: 'Token JWT au format Bearer',
  })
  async resetPasswordWithToken(
    @Headers('Authorization') authorization: string,
    @Body() dto: ResetPasswordWithTokenDto,
  ) {
    const token = authorization?.replace(/^Bearer\s/, '');
    return this.authService.resetPasswordWithToken(token, dto.newPassword);
  }
}
