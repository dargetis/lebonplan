import { Body, Controller, Get, HttpCode, Param, ParseIntPipe, Post, UsePipes, ValidationPipe } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) { }

  @Post('register')
  @UsePipes(new ValidationPipe({ transform: true }))
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  @UsePipes(new ValidationPipe({ transform: true }))
  async login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Get(':token/verify-email')
  async verifyEmail(@Param('token') token: string) {
    return this.authService.verifyEmail(token);
  }

  // Demande de réinitialisation du mot de passe (public)

  @Post('forget-password')
  async forgetPassword(@Body('email') email: string) {
    return this.authService.SendforgetPasswordEmail(email);
  }

  @Post('reset-password-with-token')
  async resetPasswordWithToken(
    @Body('token') token: string,
    @Body('newPassword') newPassword: string,
  ) {
    const success = await this.authService.resetPasswordWithToken(token, newPassword);
    return { success, message: 'Mot de passe réinitialisé avec succès' };
  }
}
