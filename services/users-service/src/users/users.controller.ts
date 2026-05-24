import {
  Body,
  Controller,
  Get,
  Patch,
  Param,
  ParseIntPipe,
  Post,
  Put,
  Query,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { ApiBearerAuth, ApiConsumes } from '@nestjs/swagger';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  AuthPayload,
  CurrentUser,
  Public,
  Roles,
} from '@lebonplan/shared-auth';
import { UsersService } from './users.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UpdateUserStatusDto } from './dto/update-user-status.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { RoleDto } from '../roles/dto/role.dto';
import { SearchUserDto } from './dto/search-user.dto';

type UploadedImageFile = {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
};

@ApiBearerAuth('access-token')
@Controller('users')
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
  async getProfile(@CurrentUser() user: AuthPayload) {
    return this.usersService.findById(user.id);
  }

  @Public()
  @Get('public/:id')
  async findPublicById(@Param('id', ParseIntPipe) id: number) {
    return this.usersService.findPublicById(id);
  }

  @Get('check-username')
  async checkUsername(
    @CurrentUser() user: AuthPayload,
    @Query('username') username: string,
  ) {
    return this.usersService.checkUsernameAvailability(
      username ?? '',
      user.id,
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
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('profilePictureFile'))
  async updateProfile(
    @CurrentUser() user: AuthPayload,
    @Body() body: UpdateProfileDto,
    @UploadedFile() profilePictureFile?: UploadedImageFile,
  ) {
    return this.usersService.updateProfile(user.id, body, profilePictureFile);
  }

  @Post('/reset-password')
  async resetPassword(
    @CurrentUser() user: AuthPayload,
    @Body() body: ResetPasswordDto,
  ) {
    return this.usersService.resetPassword(
      body.oldPass,
      body.newPass,
      user.id,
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
