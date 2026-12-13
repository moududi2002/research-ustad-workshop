// backend/src/class/controllers/class-finance.controller.ts
//
// Investment & Earning (Admin / Super Admin).
//   finance.view   : lists and the report
//   finance.manage : add, edit, delete (and upload invoices)

import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { ClassAuthGuard } from '../auth/class-auth.guard';
import { ClassRoles } from '../auth/class-roles.decorator';
import { CreateFinanceEntryDto, UpdateFinanceEntryDto } from '../dto/class-finance.dto';
import { ClassFinanceService } from '../services/class-finance.service';
import { ClassSessionUser } from '../types/class.types';

const userOf = (req: Request) => (req as any).classUser as ClassSessionUser;
const ipOf = (req: Request) => req.ip || 'unknown';

// Super Admin always; an Admin needs the permission (manage also allows view).
function need(user: ClassSessionUser, level: 'view' | 'manage') {
  if (user.role === 'super_admin') return;
  const keys = level === 'view' ? ['finance.view', 'finance.manage'] : ['finance.manage'];
  if (!keys.some((key) => user.permissions.includes(key))) {
    throw new ForbiddenException('You do not have permission for Investment & Earning.');
  }
}

@Controller('class/finance')
@UseGuards(ClassAuthGuard)
@ClassRoles('admin', 'super_admin')
export class ClassFinanceController {
  constructor(private readonly finance: ClassFinanceService) {}

  @Get('entries')
  list(
    @Req() req: Request,
    @Query('kind') kind?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('search') search?: string,
    @Query('category') category?: string,
  ) {
    need(userOf(req), 'view');
    return this.finance.list({ kind, from, to, search, category });
  }

  @Get('report')
  report(@Req() req: Request, @Query('from') from?: string, @Query('to') to?: string) {
    need(userOf(req), 'view');
    return this.finance.report({ from, to });
  }

  @Post('entries')
  create(@Body() dto: CreateFinanceEntryDto, @Req() req: Request) {
    need(userOf(req), 'manage');
    return this.finance.create(userOf(req), dto, ipOf(req));
  }

  @Patch('entries/:id')
  update(@Param('id') id: string, @Body() dto: UpdateFinanceEntryDto, @Req() req: Request) {
    need(userOf(req), 'manage');
    return this.finance.update(userOf(req), id, dto, ipOf(req));
  }

  @Delete('entries/:id')
  remove(@Param('id') id: string, @Req() req: Request) {
    need(userOf(req), 'manage');
    return this.finance.remove(userOf(req), id, ipOf(req));
  }
}
