import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common'
import { CurrentUser } from '../../auth/current-user.decorator'
import type { AuthUser } from '../../auth/auth.types'
import { JwtAuthGuard } from '../../auth/jwt-auth.guard'
import type {
  BoardDetail,
  BoardMember,
  BoardSummary,
} from '../shared/board.types'
import { BoardsService } from './boards.service'
import { AddBoardMemberDto } from './dto/add-board-member.dto'
import { CreateBoardDto } from './dto/create-board.dto'
import { UpdateBoardDto } from './dto/update-board.dto'

@Controller('boards')
@UseGuards(JwtAuthGuard)
export class BoardsController {
  constructor(private readonly boardsService: BoardsService) {}

  @Get()
  findAll(@CurrentUser() user: AuthUser): Promise<BoardSummary[]> {
    return this.boardsService.findAllForUser(user.id)
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body() dto: CreateBoardDto,
  ): Promise<BoardSummary> {
    return this.boardsService.create(user.id, dto)
  }

  @Get(':id')
  findOne(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) boardId: number,
  ): Promise<BoardDetail> {
    return this.boardsService.findByIdForUser(boardId, user.id)
  }

  @Patch(':id')
  rename(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) boardId: number,
    @Body() dto: UpdateBoardDto,
  ): Promise<BoardSummary> {
    return this.boardsService.rename(boardId, user.id, dto)
  }

  @Delete(':id')
  remove(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) boardId: number,
  ): Promise<{ boardId: number }> {
    return this.boardsService.remove(boardId, user.id)
  }

  @Post(':id/members')
  addMember(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) boardId: number,
    @Body() dto: AddBoardMemberDto,
  ): Promise<BoardMember> {
    return this.boardsService.addMember(boardId, user.id, dto)
  }

  @Delete(':id/members/:userId')
  removeMember(
    @CurrentUser() user: AuthUser,
    @Param('id', ParseIntPipe) boardId: number,
    @Param('userId', ParseIntPipe) memberId: number,
  ): Promise<{ userId: number }> {
    return this.boardsService.removeMember(boardId, user.id, memberId)
  }
}
