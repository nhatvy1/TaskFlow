import { IoAdapter } from '@nestjs/platform-socket.io'
import { Server, ServerOptions } from 'socket.io'
import { createAdapter } from '@socket.io/redis-adapter'
import { createClient } from 'redis'

export class RedisIoAdapter extends IoAdapter {
  private adapterConstructor!: ReturnType<typeof createAdapter>
  private clientsToClose: { quit: () => Promise<unknown> }[] = []

  async connectToRedis(): Promise<void> {
    const url = process.env.REDIS_URL ?? 'redis://localhost:6379'
    const pubClient = createClient({ url })
    const subClient = pubClient.duplicate()

    await Promise.all([pubClient.connect(), subClient.connect()])

    this.clientsToClose = [pubClient, subClient]
    this.adapterConstructor = createAdapter(pubClient, subClient)
  }

  async disconnect(): Promise<void> {
    await Promise.allSettled(this.clientsToClose.map((client) => client.quit()))
    this.clientsToClose = []
  }

  createIOServer(port: number, options?: ServerOptions): Server {
    const server = super.createIOServer(port, options) as Server
    server.adapter(this.adapterConstructor)
    return server
  }
}
