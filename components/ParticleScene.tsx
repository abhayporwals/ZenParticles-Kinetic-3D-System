import React, { useMemo, useRef, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { store } from '../store';
import { ShapeType } from '../types';
import { generateParticles } from '../utils/geometry';

// Fix for JSX Intrinsic Elements: Augment 'react' module's JSX namespace
declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      points: any;
      bufferGeometry: any;
      bufferAttribute: any;
      shaderMaterial: any;
      ambientLight: any;
    }
  }
}

// Fallback: Augment global JSX namespace
declare global {
  namespace JSX {
    interface IntrinsicElements {
      points: any;
      bufferGeometry: any;
      bufferAttribute: any;
      shaderMaterial: any;
      ambientLight: any;
    }
  }
}

// Clean Shader: No noise, perfect shape, supports Bomb explosion
const particleVertexShader = `
  uniform float uTime;
  uniform float uSize;
  uniform float uExplosion; // 0 to 1, triggered by fist
  
  attribute vec3 targetPosition;
  attribute float randomOffset;
  
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vec3 pos = position; // Current morphed position

    // --- Bomb Effect (Fist) ---
    // Explosive force from center
    vec3 explosionDir = normalize(pos);
    float explosionDist = uExplosion * 15.0; // Blast radius
    // Add some randomness to the explosion speed per particle
    float randomSpeed = 0.5 + randomOffset * 0.5;
    pos += explosionDir * explosionDist * randomSpeed;

    // Standard MVP
    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    
    // Size Attenuation
    gl_PointSize = uSize * (8.0 / -mvPosition.z);
    
    // Opacity
    // Fade out as it explodes
    vAlpha = 1.0 - (uExplosion * 0.8);
  }
`;

const particleFragmentShader = `
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    // Sharp, clean particle
    float r = distance(gl_PointCoord, vec2(0.5, 0.5));
    if (r > 0.5) discard;
    
    // Mild glow
    float glow = 1.0 - (r * 2.0);
    glow = pow(glow, 1.5);
    
    gl_FragColor = vec4(uColor, vAlpha * glow);
  }
`;

const Particles: React.FC = () => {
  const mesh = useRef<THREE.Points>(null);
  const [currentShape, setCurrentShape] = useState<ShapeType>(store.shape);
  const [targetColor, setTargetColor] = useState(new THREE.Color(store.color));
  
  const count = store.particleCount;
  
  // Current positions (simulation state)
  const [positions, setPositions] = useState<Float32Array>(() => generateParticles(currentShape, count));
  // Target positions (for morphing)
  const [targets, setTargets] = useState<Float32Array>(() => generateParticles(currentShape, count));
  
  const randoms = useMemo(() => {
    const arr = new Float32Array(count);
    for(let i=0; i<count; i++) arr[i] = Math.random();
    return arr;
  }, [count]);

  const uniforms = useMemo(() => ({
    uTime: { value: 0 },
    uSize: { value: 3.0 }, // Slightly smaller for cleaner look
    uColor: { value: new THREE.Color(store.color) },
    uExplosion: { value: 0 },
  }), []);

  useEffect(() => {
    const unsub = store.subscribe(() => {
      if (store.shape !== currentShape) {
        const newTargets = generateParticles(store.shape, count);
        setTargets(newTargets);
        setCurrentShape(store.shape);
      }
      setTargetColor(new THREE.Color(store.color));
    });
    return unsub;
  }, [currentShape, count]);

  // Main Logic Loop
  useFrame((state, delta) => {
    if (!mesh.current) return;

    mesh.current.material.uniforms.uTime.value = state.clock.elapsedTime;
    mesh.current.material.uniforms.uColor.value.lerp(targetColor, 0.05);

    const { distance, tension, rotation, handCount } = store.metrics;

    // --- 1. Rotation Control (Single Hand) ---
    // Smoothly interpolate to target rotation
    if (handCount === 1) {
       // Target rotation based on hand position
       const targetRotX = rotation.x;
       const targetRotY = rotation.y;
       
       mesh.current.rotation.x = THREE.MathUtils.lerp(mesh.current.rotation.x, targetRotX, delta * 3);
       mesh.current.rotation.y = THREE.MathUtils.lerp(mesh.current.rotation.y, targetRotY, delta * 3);
    } else if (handCount === 0) {
       // Auto-rotate slowly when idle
       mesh.current.rotation.y += delta * 0.1;
    }

    // --- 2. Scale Control (Two Hands) ---
    // Base scale 1.0. Pinch out adds to it.
    // distance is 0..1. Map to Scale 0.5 .. 2.5
    const targetScale = 0.8 + (distance * 2.5);
    const currentScale = mesh.current.scale.x;
    const smoothScale = THREE.MathUtils.lerp(currentScale, targetScale, delta * 4);
    mesh.current.scale.setScalar(smoothScale);

    // --- 3. Bomb Effect (Fist Tension) ---
    // If tension > 0.6, trigger explosion
    const targetExplosion = tension > 0.6 ? (tension - 0.6) * 2.5 : 0;
    // Map to uniform
    mesh.current.material.uniforms.uExplosion.value = THREE.MathUtils.lerp(
        mesh.current.material.uniforms.uExplosion.value,
        targetExplosion,
        delta * 5
    );

    // --- 4. Shape Morphing ---
    const posAttr = mesh.current.geometry.attributes.position;
    const currentPos = posAttr.array as Float32Array;
    const lerpFactor = 3.0 * delta; 
    let needsUpdate = false;
    
    // Optimization: stride loop
    for (let i = 0; i < count; i++) {
        const ix = i * 3;
        
        const cx = currentPos[ix];
        const cy = currentPos[ix+1];
        const cz = currentPos[ix+2];
        
        const tx = targets[ix];
        const ty = targets[ix+1];
        const tz = targets[ix+2];
        
        // Easing function
        if (Math.abs(tx - cx) > 0.001 || Math.abs(ty - cy) > 0.001 || Math.abs(tz - cz) > 0.001) {
             currentPos[ix] += (tx - cx) * lerpFactor;
             currentPos[ix+1] += (ty - cy) * lerpFactor;
             currentPos[ix+2] += (tz - cz) * lerpFactor;
             needsUpdate = true;
        }
    }
    
    if (needsUpdate) {
        posAttr.needsUpdate = true;
    }
  });

  return (
    <points ref={mesh}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
        <bufferAttribute 
          attach="attributes-randomOffset"
          count={count}
          array={randoms}
          itemSize={1}
        />
      </bufferGeometry>
      <shaderMaterial
        attach="material"
        vertexShader={particleVertexShader}
        fragmentShader={particleFragmentShader}
        uniforms={uniforms}
        transparent
        depthWrite={false}
        blending={THREE.AdditiveBlending}
      />
    </points>
  );
};

const ParticleScene: React.FC = () => {
  return (
    <div className="absolute inset-0 z-0 bg-black">
      <Canvas camera={{ position: [0, 0, 7], fov: 60 }} dpr={[1, 2]}>
        <ambientLight intensity={0.5} />
        {/* Simple Camera - logic is now on the Mesh Scale/Rotation */}
        <Particles />
      </Canvas>
    </div>
  );
};

export default ParticleScene;