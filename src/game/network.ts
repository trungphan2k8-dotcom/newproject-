import type { ClientToServerMessage, ServerToClientMessage } from './protocol';

export type ConnectionState = 'offline' | 'connecting' | 'online';

export class CoupleSocketClient {
  private ws: WebSocket | null = null;
  private reconnectTimer = 0;
  private intentionallyClosed = false;
  private pendingQueue: ClientToServerMessage[] = [];
  private onMessage: (msg: ServerToClientMessage) => void;
  private onStateChange: (state: ConnectionState) => void;

  constructor(
    onMessage: (msg: ServerToClientMessage) => void,
    onStateChange: (state: ConnectionState) => void,
  ) {
    this.onMessage = onMessage;
    this.onStateChange = onStateChange;
  }

  private getWsUrl(): string {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    return `${proto}//${window.location.host}/ws`;
  }

  public connect(): Promise<void> {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    this.intentionallyClosed = false;
    this.onStateChange('connecting');

    return new Promise((resolve, reject) => {
      try {
        const ws = new WebSocket(this.getWsUrl());
        this.ws = ws;

        let settled = false;
        const timeout = window.setTimeout(() => {
          if (!settled) {
            settled = true;
            reject(new Error('Kết nối máy chủ quá thời gian.'));
          }
        }, 7000);

        ws.onopen = () => {
          window.clearTimeout(timeout);
          this.onStateChange('online');
          while (this.pendingQueue.length > 0) {
            const next = this.pendingQueue.shift();
            if (next) this.send(next);
          }
          if (!settled) {
            settled = true;
            resolve();
          }
        };

        ws.onmessage = (event) => {
          try {
            const msg = JSON.parse(String(event.data)) as ServerToClientMessage;
            this.onMessage(msg);
          } catch {
            // ignore malformed frame
          }
        };

        ws.onclose = () => {
          window.clearTimeout(timeout);
          this.onStateChange('offline');
          if (!settled) {
            settled = true;
            reject(new Error('Không thể kết nối phòng chơi online.'));
          }
          if (!this.intentionallyClosed) {
            this.scheduleReconnect();
          }
        };

        ws.onerror = () => {
          window.clearTimeout(timeout);
          if (!settled) {
            settled = true;
            reject(new Error('Lỗi kết nối WebSocket.'));
          }
        };
      } catch (err) {
        this.onStateChange('offline');
        reject(err);
      }
    });
  }

  private scheduleReconnect(): void {
    window.clearTimeout(this.reconnectTimer);
    this.reconnectTimer = window.setTimeout(() => {
      if (!this.intentionallyClosed) {
        this.connect().catch(() => {
          // retry silently on next cycle
        });
      }
    }, 3000);
  }

  public send(msg: ClientToServerMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    } else if (!this.intentionallyClosed && msg.type !== 'boat:sync') {
      this.pendingQueue.push(msg);
      if (this.pendingQueue.length > 16) this.pendingQueue.shift();
    }
  }

  public disconnect(): void {
    this.intentionallyClosed = true;
    window.clearTimeout(this.reconnectTimer);
    this.pendingQueue = [];
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.onStateChange('offline');
  }
}
