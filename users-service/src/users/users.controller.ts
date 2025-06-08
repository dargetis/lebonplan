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
  ForbiddenException,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { DverifyAuthGuard } from '../auth/guards/dverify-auth.guard';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { RoleDto } from '../roles/dto/role.dto';
import { ApiBearerAuth } from '@nestjs/swagger';
import { RateSellerDto } from './dto/rate-seller.dto';
import { ApiRateSeller } from './decorators/user.swagger';

@ApiBearerAuth('access-token')
@Controller('users')
@UseGuards(DverifyAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @Roles('admin')
  async findAll() {
    return this.usersService.findAll();
  }

  @Get('profile/me')
  async getProfile(@Req() req: RequestWithUser) {
    const userId = req.user.id;
    return this.usersService.findById(userId);
  }

  @Get(':id')
  @Roles('admin')
  async findById(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findById(id);
  }

  @Put()
  async updateProfile(
    @Req() req: RequestWithUser,
    @Body() body: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(
      req.user.id,
      body.phone,
      body.profilePicture,
    );
  }

  @Post('/reset-password')
  async resetPassword(
    @Req() req: RequestWithUser,
    @Body() body: ResetPasswordDto,
  ) {
    return this.usersService.resetPassword(
      body.oldPass,
      body.newPass,
      req.user.id,
    );
  }

  @Post(':id/add-role')
  async addRole(
    @Param('id', ParseIntPipe) userId: number,
    @Body() body: RoleDto,
  ) {
    return this.usersService.addRole(body.role, userId);
  }

  @Post(':id/remove-role')
  async removeRole(
    @Param('id', ParseIntPipe) userId: number,
    @Body() body: RoleDto,
  ) {
    return this.usersService.removeRole(body.role, userId);
  }

  @Get(':id/list-roles')
  async listRoles(@Param('id', ParseIntPipe) userId: number) {
    return this.usersService.listRoles(userId);
  }
}
