import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets'

import { Server, Socket } from 'socket.io'

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  transports: ['websocket'],
  namespace: 'chat',
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server

  handleConnection(client: Socket) {
    console.log(`[PID ${process.pid}] Client connected: ${client.id}`)
  }

  handleDisconnect(client: Socket) {
    console.log(`[PID ${process.pid}] Client disconnected: ${client.id}`)
  }

  // Kiểm tra client đang kết nối instance nào
  @SubscribeMessage('get-worker')
  handleGetWorker(@ConnectedSocket() client: Socket) {
    return {
      socketId: client.id,
      pid: process.pid,
      port: process.env.PORT,
    }
  }

  // Join room
  @SubscribeMessage('join-room')
  handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() roomId: string,
  ) {
    client.join(roomId)

    console.log(`[PID ${process.pid}] ${client.id} joined ${roomId}`)

    return {
      message: 'Joined room successfully',
      roomId,
      socketId: client.id,
      pid: process.pid,
    }
  }

  // Gửi message
  @SubscribeMessage('send-message')
  handleSendMessage(
    @ConnectedSocket() client: Socket,
    @MessageBody()
    payload: {
      roomId: string
      message: string
    },
  ) {
    console.log(`[PID ${process.pid}] Message sent to ${payload.roomId}`)

    this.server.to(payload.roomId).emit('new-message', {
      senderId: client.id,
      message: payload.message,
      roomId: payload.roomId,
      pid: process.pid,
      createdAt: new Date().toISOString(),
    })
  }
}
