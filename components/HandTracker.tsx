import React, { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import { store } from '../store';

const HandTracker: React.FC = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [status, setStatus] = useState<'initializing' | 'ready' | 'error'>('initializing');
  
  useEffect(() => {
    let handLandmarker: HandLandmarker | null = null;
    let animationFrameId: number;

    const setupMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.0/wasm"
        );
        
        handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: `https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task`,
            delegate: "GPU"
          },
          runningMode: "VIDEO",
          numHands: 2
        });

        startWebcam();
      } catch (error) {
        console.error("Error initializing MediaPipe:", error);
        setStatus('error');
      }
    };

    const startWebcam = async () => {
      if (!videoRef.current) return;
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ 
          video: { 
            width: { ideal: 640 }, 
            height: { ideal: 480 },
            frameRate: { ideal: 30 }
          } 
        });
        videoRef.current.srcObject = stream;
        
        // Wait for video to contain data before starting detection loop
        videoRef.current.onloadeddata = () => {
          setStatus('ready');
          predictWebcam();
        };
      } catch (err) {
        console.error("Error accessing webcam:", err);
        setStatus('error');
      }
    };

    const predictWebcam = () => {
      if (!handLandmarker || !videoRef.current) return;
      
      animationFrameId = requestAnimationFrame(predictWebcam);
      
      if (videoRef.current.videoWidth > 0 && videoRef.current.currentTime > 0) {
        try {
            const startTimeMs = performance.now();
            const result = handLandmarker.detectForVideo(videoRef.current, startTimeMs);
            
            if (result.landmarks && result.landmarks.length > 0) {
              const handCount = result.landmarks.length;
              
              // --- 1. Calculate Tension (Fist for Bomb) ---
              // Check all hands, take max tension
              let maxTension = 0;
              for (const landmarks of result.landmarks) {
                  const wrist = landmarks[0];
                  const tip = landmarks[12]; // Middle finger tip
                  const mcp = landmarks[9];  // Middle finger MCP
                  
                  const distTip = Math.sqrt((tip.x-wrist.x)**2 + (tip.y-wrist.y)**2);
                  const distMcp = Math.sqrt((mcp.x-wrist.x)**2 + (mcp.y-wrist.y)**2);
                  
                  // Open hand ratio > 1.5, Fist ratio < 1.0
                  const ratio = distTip / distMcp;
                  // Map: 1.5 -> 0 (Relaxed), 0.8 -> 1 (Fist)
                  const t = 1 - Math.min(Math.max((ratio - 0.8) / 0.7, 0), 1);
                  if (t > maxTension) maxTension = t;
              }

              // --- 2. Interaction Modes ---
              let distance = store.metrics.distance; // Persist previous if not updating
              let rotX = store.metrics.rotation.x;
              let rotY = store.metrics.rotation.y;

              if (handCount === 2) {
                 // ** Two Hands: Pinch/Zoom Mode **
                 const hand1 = result.landmarks[0][9];
                 const hand2 = result.landmarks[1][9];
                 
                 const dx = hand1.x - hand2.x;
                 const dy = hand1.y - hand2.y;
                 const rawDist = Math.sqrt(dx*dx + dy*dy);
                 
                 // Normalize distance for scale factor
                 // 0.1 (close) -> 0.0, 0.6 (far) -> 1.0
                 distance = Math.min(Math.max((rawDist - 0.1) * 2.0, 0), 1);
                 
              } else if (handCount === 1) {
                 // ** Single Hand: Rotation Mode **
                 const hand = result.landmarks[0][9];
                 // Map x (0..1) to Rotation Y (-PI..PI)
                 // Map y (0..1) to Rotation X (-PI/2..PI/2)
                 // Invert X because moving hand left should rotate object left (around Y axis)
                 rotY = (hand.x - 0.5) * Math.PI * 2; 
                 rotX = (hand.y - 0.5) * Math.PI;
              }

              store.updateMetrics({
                isOpen: true,
                handCount,
                distance,
                rotation: { x: rotX, y: rotY },
                tension: maxTension
              });
            } else {
               // No hands: relax tension, keep last known position/scale
               store.updateMetrics({ 
                 isOpen: false, 
                 handCount: 0, 
                 tension: 0 
               });
            }
        } catch (e) {
            console.warn("Detection error:", e);
        }
      }
    };

    setupMediaPipe();

    return () => {
      if (videoRef.current && videoRef.current.srcObject) {
         const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
         tracks.forEach(track => track.stop());
      }
      if (handLandmarker) handLandmarker.close();
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <div className="fixed bottom-4 left-4 z-50">
      <video 
        ref={videoRef} 
        className="absolute bottom-0 left-0 w-32 h-24 object-cover opacity-0 pointer-events-none" 
        autoPlay 
        playsInline 
        muted 
      />
      <div className="flex items-center gap-2 px-3 py-1.5 bg-black/50 backdrop-blur-md rounded-full border border-white/10">
        <div className={`w-2 h-2 rounded-full ${status === 'ready' ? 'bg-emerald-400 animate-pulse' : status === 'error' ? 'bg-red-500' : 'bg-amber-400'}`} />
        <span className="text-xs font-medium text-white/70">
          {status === 'ready' ? 'Vision Active' : status === 'initializing' ? 'Initializing...' : 'Camera Error'}
        </span>
      </div>
    </div>
  );
};

export default HandTracker;