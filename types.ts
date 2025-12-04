export enum ShapeType {
  SPHERE = 'Sphere',
  HEART = 'Heart',
  FLOWER = 'Flower',
  SATURN = 'Saturn',
  BUDDHA = 'Buddha', // Abstract representation
  FIREWORKS = 'Fireworks'
}

export interface ParticleState {
  shape: ShapeType;
  color: string;
  particleCount: number;
}

export interface HandMetrics {
  isOpen: boolean; // Are hands detected?
  distance: number; // Normalized distance between hands (0 to 1) for scaling
  tension: number; // Normalized tension (fist closed amount) 0 to 1 for bomb
  rotation: { x: number; y: number }; // Rotation targets from single hand
  handCount: number; // 0, 1, or 2
}