import { HandMetrics, ShapeType } from './types';

// Using a vanilla subscription pattern for high-frequency loop updates (60fps)
// to avoid React reconciliation overhead for physics parameters.

class InteractionStore {
  // Reactive state (slow updates)
  public shape: ShapeType = ShapeType.SATURN;
  public color: string = '#6366f1'; // Indigo-500
  public particleCount: number = 15000;

  // Physics state (fast updates)
  public metrics: HandMetrics = {
    isOpen: false,
    distance: 0,
    tension: 0,
    rotation: { x: 0, y: 0 },
    handCount: 0
  };

  private listeners: Set<() => void> = new Set();
  private physicsListeners: Set<(metrics: HandMetrics) => void> = new Set();

  // For UI Components
  subscribe(callback: () => void) {
    this.listeners.add(callback);
    return () => {
      this.listeners.delete(callback);
    };
  }

  // For Three.js Loop
  subscribePhysics(callback: (metrics: HandMetrics) => void) {
    this.physicsListeners.add(callback);
    return () => {
      this.physicsListeners.delete(callback);
    };
  }

  setShape(shape: ShapeType) {
    this.shape = shape;
    this.notify();
  }

  setColor(color: string) {
    this.color = color;
    this.notify();
  }

  updateMetrics(newMetrics: Partial<HandMetrics>) {
    this.metrics = { ...this.metrics, ...newMetrics };
    // Notify physics listeners directly
    this.physicsListeners.forEach(cb => cb(this.metrics));
  }

  private notify() {
    this.listeners.forEach(cb => cb());
  }
}

export const store = new InteractionStore();