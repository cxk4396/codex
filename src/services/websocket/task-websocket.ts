import type { Server } from "node:http";
import { WebSocketServer } from "ws";
import type { TaskSocketEvent } from "../../types/entities";

export class TaskWebSocketHub {
  private readonly server: WebSocketServer;

  public constructor(httpServer: Server) {
    this.server = new WebSocketServer({ server: httpServer });
  }

  public broadcast(event: TaskSocketEvent): void {
    const payload = JSON.stringify(event);
    for (const client of this.server.clients) {
      if (client.readyState === client.OPEN) {
        client.send(payload);
      }
    }
  }
}
