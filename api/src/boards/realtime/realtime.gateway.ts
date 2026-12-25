import { JwtService } from '@nestjs/jwt'
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets'
import { randomUUID } from 'node:crypto'
import { Server, Socket } from 'socket.io'
import type { JwtPayload } from '../../auth/auth.types'
import { BoardAccessService } from '../shared/board-access.service'

interface SocketData {
  userId?: number
}

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000',
  },
  namespace: 'boards',
})
export class RealtimeGateway implements OnGatewayConnection {
  @WebSocketServer()
  server!: Server

  constructor(
    private readonly jwtService: JwtService,
    private readonly boardAccess: BoardAccessService,
  ) {}

  async handleConnection(client: Socket) {
    const auth = client.handshake.auth as Record<string, unknown>
    const token = auth.token

    if (typeof token !== 'string' || !token) {
      client.disconnect(true)
      return
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token)
      const data = client.data as SocketData
      data.userId = payload.sub
      await client.join(this.userRoom(payload.sub))
      client.emit('connected', { userId: payload.sub })
    } catch {
      client.disconnect(true)
    }
  }

  @SubscribeMessage('board:join')
  async handleBoardJoin(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { boardId?: number },
  ) {
    const userId = this.currentUserId(client)
    const boardId = Number(body?.boardId)

    if (!Number.isInteger(boardId) || boardId <= 0) {
      throw new WsException('Invalid board id')
    }

    try {
      await this.boardAccess.assertMember(boardId, userId)
    } catch {
      throw new WsException('Board not found')
    }

    await client.join(this.boardRoom(boardId))

    return { boardId }
  }

  @SubscribeMessage('board:leave')
  async handleBoardLeave(
    @ConnectedSocket() client: Socket,
    @MessageBody() body: { boardId?: number },
  ) {
    const boardId = Number(body?.boardId)

    if (Number.isInteger(boardId) && boardId > 0) {
      await client.leave(this.boardRoom(boardId))
    }

    return { boardId }
  }

  emitToBoard(boardId: number, event: string, data: unknown) {
    this.server
      .to(this.boardRoom(boardId))
      .emit(event, this.envelope(boardId, data))
  }

  emitToUser(userId: number, event: string, data: unknown) {
    this.server
      .to(this.userRoom(userId))
      .emit(event, this.envelope(undefined, data))
  }

  evictUserFromBoard(userId: number, boardId: number): void {
    this.server.in(this.userRoom(userId)).socketsLeave(this.boardRoom(boardId))
  }

  private envelope(boardId: number | undefined, data: unknown) {
    return {
      eventId: randomUUID(),
      boardId,
      occurredAt: new Date().toISOString(),
      data,
    }
  }

  private currentUserId(client: Socket): number {
    const data = client.data as SocketData

    if (!data.userId) {
      throw new WsException('Unauthorized')
    }

    return data.userId
  }

  private boardRoom(boardId: number) {
    return `board:${boardId}`
  }

  private userRoom(userId: number) {
    return `user:${userId}`
  }
}
