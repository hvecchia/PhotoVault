export type ClipWorkerStatus = 'idle' | 'loading' | 'ready' | 'error';

type OutMessage =
  | { type: 'model-progress'; progress: unknown }
  | { type: 'model-ready' }
  | { type: 'photo-indexed'; id: string; embedding: number[]; autoTags: string[] }
  | { type: 'text-embedding'; reqId: number; embedding: number[] }
  | { type: 'error'; message: string };

export interface ClipCallbacks {
  onStatusChange: (status: ClipWorkerStatus) => void;
  onPhotoIndexed: (id: string, embedding: number[], autoTags: string[]) => void;
}

class ClipService {
  private worker: Worker | null = null;
  private status: ClipWorkerStatus = 'idle';
  private textCallbacks = new Map<number, (emb: number[]) => void>();
  private reqCounter = 0;

  init(callbacks: ClipCallbacks) {
    if (this.worker) return;

    this.worker = new Worker(new URL('../workers/clipWorker.ts', import.meta.url), { type: 'module' });
    this.status = 'loading';
    callbacks.onStatusChange('loading');

    this.worker.onmessage = (e: MessageEvent<OutMessage>) => {
      const msg = e.data;
      if (msg.type === 'model-ready') {
        this.status = 'ready';
        callbacks.onStatusChange('ready');
      } else if (msg.type === 'photo-indexed') {
        callbacks.onPhotoIndexed(msg.id, msg.embedding, msg.autoTags);
      } else if (msg.type === 'text-embedding') {
        this.textCallbacks.get(msg.reqId)?.(msg.embedding);
        this.textCallbacks.delete(msg.reqId);
      } else if (msg.type === 'error') {
        console.error('[CLIP Worker]', msg.message);
        this.status = 'error';
        callbacks.onStatusChange('error');
      }
    };

    this.worker.postMessage({ type: 'init' });
  }

  indexPhoto(id: string, dataUrl: string) {
    this.worker?.postMessage({ type: 'index-photo', id, dataUrl });
  }

  embedText(text: string): Promise<number[]> {
    return new Promise((resolve) => {
      const reqId = ++this.reqCounter;
      this.textCallbacks.set(reqId, resolve);
      this.worker?.postMessage({ type: 'embed-text', reqId, text });
    });
  }

  getStatus(): ClipWorkerStatus {
    return this.status;
  }
}

export const clipService = new ClipService();
