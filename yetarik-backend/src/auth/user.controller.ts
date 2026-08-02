import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import type {UserPayload } from './decorators/current-user.decorator';
import  { CurrentUser } from './decorators/current-user.decorator';


@Controller('users')
export class UserController {
  @Get('me')
  @UseGuards(AuthGuard('jwt'))
  getProfile(@CurrentUser() user: UserPayload) {
    return {
      message: 'Authenticated successfully',
      user,
    };
  }
}