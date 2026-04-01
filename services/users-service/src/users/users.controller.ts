import {
  Controller,
  Get,
  Param,
  Put,
  Patch,
  Body,
  UseGuards,
  ParseIntPipe,
  Post,
  Req,
  ForbiddenException,
  Query,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { DverifyAuthGuard } from '../auth/guards/dverify-auth.guard';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { RoleDto } from '../roles/dto/role.dto';
import { ApiBearerAuth } from '@nestjs/swagger';
import { RateSellerDto } from './dto/rate-seller.dto';
import { ApiRateSeller } from './decorators/user.swagger';
import { SearchUserDto } from './dto/search-user.dto';
import { Public } from '../common/decorators/public.decorator';

@ApiBearerAuth('access-token')
@Controller('users')
@UseGuards(DverifyAuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) { }

  @Get()
  @Roles('admin')
  async findAll() {
    return this.usersService.findAll();
  }

  @Get('search')
  @Roles('admin', 'agency_owner')
  async searchUsers(@Query() query: SearchUserDto) {
    return this.usersService.searchUsers(query);
  }

  @Get('profile/me')
  async getProfile(@Req() req: RequestWithUser) {
    const userId = req.user.id;
    return this.usersService.findById(userId);
  }

  @Public()
  @Get('public/:id')
  async findPublicById(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findPublicById(id);
  }

  @Get('check-username')
  async checkUsername(
    @Req() req: RequestWithUser,
    @Query('username') username: string,
  ) {
    return this.usersService.checkUsernameAvailability(
      username ?? '',
      req.user.id,
    );
  }

  @Get(':id')
  @Roles('admin')
  async findById(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findById(id);
  }

  @Patch(':id')
  @Roles('admin')
  updateStatus(
    @Param('id', ParseIntPipe) userId: number,
    @Body() body: UpdateUserStatusDto,
  ) {
    return this.usersService.updateStatus(userId, body);
  }

  @Put()
  async updateProfile(
    @Req() req: RequestWithUser,
    @Body() body: UpdateProfileDto,
  ) {
    return this.usersService.updateProfile(req.user.id, body);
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
  @Roles('admin')
  async addRole(
    @Param('id', ParseIntPipe) userId: number,
    @Body() body: RoleDto,
  ) {
    return this.usersService.addRole(body.role, userId);
  }

  @Post(':id/remove-role')
  @Roles('admin')
  async removeRole(
    @Param('id', ParseIntPipe) userId: number,
    @Body() body: RoleDto,
  ) {
    return this.usersService.removeRole(body.role, userId);
  }

  @Get(':id/list-roles')
  @Roles('admin')
  async listRoles(@Param('id', ParseIntPipe) userId: number) {
    return this.usersService.listRoles(userId);
  }
}
