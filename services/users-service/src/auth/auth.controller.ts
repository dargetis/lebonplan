import { Body, Controller, Post, Headers, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { ResendCodeDto } from './dto/resend-code.dto';
import { SendForgetPasswordEmailDto } from './dto/forget-password.dto';
import { RegisterDto } from './dto/register.dto';
import { verifyResetCodeDto } from './dto/verify-reset-code.dto';
import { VerifyAccountDto } from './dto/verify-account.dto';
import { ResetPasswordWithTokenDto } from './dto/reset-password-with-token.dto';
import {
  ApiForgetPassword,
  ApiLogin,
  ApiRegister,
  ApiResendVerificationCode,
  ApiResetPassword,
  ApiVerifyAccount,
  ApiVerifyResetCode,
} from './decorators/auth-swagger.decorators';
import { ApiBearerAuth, ApiParam } from '@nestjs/swagger';
import { DverifyAuthGuard } from './guards/dverify-auth.guard';
import { RequestWithUser } from './interfaces/request-with-user.interface';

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

  @Post('refresh-session')
  @UseGuards(DverifyAuthGuard)
  @ApiBearerAuth('access-token')
  async refreshSession(@Req() req: RequestWithUser) {
    return this.authService.refreshSession(req.user.id);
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
    @Headers('Authorization')
    authorization: string,
    @Body() dto: ResetPasswordWithTokenDto,
  ) {
    const token = authorization?.replace(/^Bearer\s/, '');
    // console.log(request.headers.get('Authorization'));
    return this.authService.resetPasswordWithToken(token, dto.newPassword);
  }

  //@Post('reset-password')
  //async resetPasswordWithOTP(@Body() dto: ResetPasswordDto) {
  //  return this.authService.resetPasswordWithOTP(
  //   dto.email,
  //    dto.code,
  //    dto.newPassword,
  //);
  //}
}
