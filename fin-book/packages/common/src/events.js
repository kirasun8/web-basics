export class InMemoryEventBus {
  constructor() {
    this.handlers = new Map();
  }

  on(event, handler) {
    if (!this.handlers.has(event)) {
      this.handlers.set(event, new Set());
    }
    const set = this.handlers.get(event);
    set.add(handler);
    return () => set.delete(handler);
  }

  async emit(event, payload) {
    const set = this.handlers.get(event);
    if (!set) return;
    for (const handler of set) {
      await handler(payload);
    }
  }
}