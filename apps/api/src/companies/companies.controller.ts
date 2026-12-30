import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CurrentUser } from '../auth/auth.decorators.js';
import { AccessTokenGuard } from '../auth/auth.guards.js';
import type { AuthUser } from '../auth/auth.service.js';
import { CompaniesService } from './companies.service.js';
import { CreateCompanyDto } from './dto/create-company.dto.js';

@Controller('companies')
@UseGuards(AccessTokenGuard)
export class CompaniesController {
  constructor(private readonly companies: CompaniesService) {}

  @Post()
  create(@CurrentUser() user: AuthUser, @Body() body: CreateCompanyDto) {
    return this.companies.create(user.id, body.name);
  }

  @Get()
  list(@CurrentUser() user: AuthUser) {
    return this.companies.list(user.id);
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.companies.findOne(user.id, id);
  }
}
