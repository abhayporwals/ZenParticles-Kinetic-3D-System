import * as THREE from 'three';
import { ShapeType } from '../types';

const getRandomPointInSphere = (radius: number) => {
  const u = Math.random();
  const v = Math.random();
  const theta = 2 * Math.PI * u;
  const phi = Math.acos(2 * v - 1);
  const r = Math.cbrt(Math.random()) * radius;
  const sinPhi = Math.sin(phi);
  return new THREE.Vector3(
    r * sinPhi * Math.cos(theta),
    r * sinPhi * Math.sin(theta),
    r * Math.cos(phi)
  );
};

export const generateParticles = (type: ShapeType, count: number): Float32Array => {
  const positions = new Float32Array(count * 3);
  const tempVec = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    let x = 0, y = 0, z = 0;

    switch (type) {
      case ShapeType.SPHERE: {
        const p = getRandomPointInSphere(2);
        x = p.x; y = p.y; z = p.z;
        break;
      }
      case ShapeType.HEART: {
        // Parametric Heart
        const phi = Math.random() * Math.PI * 2;
        const theta = Math.random() * Math.PI;
        // Modified spherical coordinates for heart shape
        const r = 2 - 2 * Math.sin(theta) + Math.sin(theta) * (Math.sqrt(Math.abs(Math.cos(theta))) / (Math.sin(theta) + 1.4));
        // Simple 3D heart approximation
        const t = Math.random() * Math.PI * 2;
        const u = Math.random() * Math.PI; // 0 to PI
        
        // Heart formula (approximate)
        x = 16 * Math.pow(Math.sin(t), 3);
        y = 13 * Math.cos(t) - 5 * Math.cos(2*t) - 2 * Math.cos(3*t) - Math.cos(4*t);
        z = (Math.random() - 0.5) * 5; 
        
        // Scale down
        x *= 0.15; y *= 0.15; z *= 0.5;
        
        // Randomize inside volume slightly
        x += (Math.random() - 0.5) * 0.2;
        y += (Math.random() - 0.5) * 0.2;
        break;
      }
      case ShapeType.FLOWER: {
        // Rose/Flower curve
        const k = 4; // number of petals
        const theta = Math.random() * Math.PI * 2;
        const r = Math.cos(k * theta);
        const radius = 2.5;
        
        // Map to 3D surface (like a bowl flower)
        const phi = (Math.random() - 0.5) * 1.5; 
        
        x = radius * r * Math.cos(theta) * Math.cos(phi);
        y = radius * r * Math.sin(theta) * Math.cos(phi);
        z = radius * Math.sin(phi) * 0.5;
        
        // Add some depth noise
        z += (Math.random() - 0.5) * 0.5;
        break;
      }
      case ShapeType.SATURN: {
        // 70% Planet, 30% Rings
        if (Math.random() > 0.3) {
           // Sphere
           const p = getRandomPointInSphere(1.2);
           x = p.x; y = p.y; z = p.z;
        } else {
           // Ring (Annulus)
           const angle = Math.random() * Math.PI * 2;
           const dist = 1.8 + Math.random() * 1.5; // Inner to Outer radius
           x = Math.cos(angle) * dist;
           z = Math.sin(angle) * dist;
           y = (Math.random() - 0.5) * 0.1; // Thin disk
           
           // Tilt the ring
           const tilt = 0.4;
           const tempY = y * Math.cos(tilt) - z * Math.sin(tilt);
           const tempZ = y * Math.sin(tilt) + z * Math.cos(tilt);
           y = tempY;
           z = tempZ;
        }
        break;
      }
      case ShapeType.BUDDHA: {
        // Abstract Meditating Figure (Point Cloud Construction)
        const part = Math.random();
        
        if (part < 0.2) {
          // Head
          const p = getRandomPointInSphere(0.6);
          x = p.x; y = p.y + 1.8; z = p.z;
        } else if (part < 0.6) {
          // Body (Torso - Egg shape)
          const p = getRandomPointInSphere(1.1);
          x = p.x * 1.2; y = p.y * 1.4; z = p.z * 0.8;
        } else {
          // Legs/Base (Flattened sphere/disk)
          const theta = Math.random() * Math.PI * 2;
          const rad = Math.random() * 2.0;
          x = Math.cos(theta) * rad;
          z = Math.sin(theta) * rad;
          y = -1.5 + (Math.random() * 1.0); // Base height
          
          // Curve legs inward slightly
          if (Math.abs(x) > 1) y -= 0.5;
        }
        break;
      }
      case ShapeType.FIREWORKS: {
        // Just a dense center for now, will explode based on physics
        const p = getRandomPointInSphere(0.2);
        x = p.x; y = p.y; z = p.z;
        break;
      }
    }

    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
  }

  return positions;
};