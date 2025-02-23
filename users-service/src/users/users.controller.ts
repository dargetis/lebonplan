import {
  Controller,
  Get,
  Param,
  Put,
  Body,
  UseGuards,
  ParseIntPipe,
  Post,
  Req,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from 'src/roles/roles.guard';
import { Roles } from 'src/roles/roles.decorator';
import { Public } from 'src/common/public.decorator';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) { }

  // Récupérer tous les utilisateurs
  @Get()
  @Roles('admin')
  async findAll() {
    return this.usersService.findAll();
  }

  // Récupérer le profil de l'utilisateur connecté
  @Get('profile/me')
  getProfile(@Req() req) {
    // req.user est déterminé par JwtStrategy.validate()
    const userId = req.user.id;
    return this.usersService.findById(userId);
  }

  // Récupérer un utilisateur par son ID
  @Get(':id')
  @Roles('admin')
  async findById(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findById(id);
  }

  // Mettre à jour le profil de l'utilisateur (téléphone, photo de profil)
  @Put()
  async updateProfile(
    @Req() req,
    @Body() body: { phone: string; profilePicture: string },
  ) {
    const userId = req.user.id;
    return this.usersService.updateProfile(userId, body.phone, body.profilePicture);
  }

  // Réinitialiser le mot de passe (ancien mot de passe, nouveau mot de passe)
  @Post('/reset-password')
  async resetPassword(
    @Req() req,
    @Body() { oldPass, newPass }: { oldPass: string; newPass: string },
  ) {
    const userId = req.user.id;
    return this.usersService.resetPassword(oldPass, newPass, userId);
  }

  // Ajouter un rôle à l'utilisateur
  @Post(':id/add-role')
  async addRole(
    @Param('id', ParseIntPipe) userId: number,
    @Body() { role }: { role: string },
  ) {
    return this.usersService.addRole(role, userId);
  }

  // Supprimer un rôle de l'utilisateur
  @Post(':id/remove-role')
  async removeRole(
    @Param('id', ParseIntPipe) userId: number,
    @Body() { role }: { role: string },
  ) {
    return this.usersService.removeRole(role, userId);
  }

  // Lister tous les rôles d'un utilisateur
  @Get(':id/list-roles')
  async listRoles(@Param('id', ParseIntPipe) userId: number) {
    return this.usersService.listRoles(userId);
  }

  // Vérifier l'email de l'utilisateur via un token
  @Public()
  @Post(':id/verify-email')
  async verifyEmail(@Param('id', ParseIntPipe) userId: number, @Body() { token }: { token: string }) {
    return this.usersService.verifyEmail(token);
  }


}
