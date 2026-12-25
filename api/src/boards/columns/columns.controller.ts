import {
  Body,
  Controller,
  Delete,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common'
import type { AuthUser } from '../../auth/auth.types'
import { CurrentUser } from '../../auth/current-user.decorator'
import { JwtAuthGuard } from '../../auth/jwt-auth.guard'
import type { BoardColumn } from '../shared/board.types'
import { ColumnsService } from './columns.service'
import { CreateColumnDto } from './dto/create-column.dto'
import { ReorderColumnsDto } from './dto/reorder-columns.dto'
import { UpdateColumnDto } from './dto/update-column.dto'

@Controller()
@UseGuards(JwtAuthGuard)
export class ColumnsController {
  constructor(private readonly columnsService: ColumnsService) {}

  @Post('boards/:boardId/columns')
  create(
    @CurrentUser() user: AuthUser,
    @Param('boardId', ParseIntPipe) boardId: number,
    @Body() dto: CreateColumnDto,
  ): Promise<BoardColumn> {
    return this.columnsService.create(boardId, user.id, dto)
  }

  @Patch('columns/:id')
  update(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) columnId: number,
    @Body() dto: UpdateColumnDto,
  ): Promise<BoardColumn> {
    return this.columnsService.update(columnId, user.id, dto)
  }

  @Delete('columns/:id')
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) columnId: number,
  ): Promise<{ columnId: number }> {
    return this.columnsService.remove(columnId, user.id)
  }

  @Post('boards/:boardId/columns/reorder')
  reorder(
    @CurrentUser() user: AuthUser,
    @Param('boardId', ParseIntPipe) boardId: number,
    @Body() dto: ReorderColumnsDto,
  ): Promise<{ columnIds: number[]; columnsVersion: number }> {
    return this.columnsService.reorder(boardId, user.id, dto)
  }
}
