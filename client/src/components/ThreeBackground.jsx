import React, { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

function ReactiveScene({ theme, pointerRef, pulseRef }) {
  const groupRef = useRef(null);
  const outerRingRef = useRef(null);
  const innerCoreRef = useRef(null);
  const particlesRef = useRef(null);
  const cursorLightRef = useRef(null);

  const isDark = theme === 'noir';
  const primaryColor = isDark ? '#ff8811' : '#ea580c';
  const secondaryColor = isDark ? '#ffae42' : '#fdba74';

  // Generate a 3D starfield / particle cloud around the scene
  const particlePositions = useMemo(() => {
    const count = 260;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      positions[i3] = (Math.random() - 0.5) * 16;
      positions[i3 + 1] = (Math.random() - 0.5) * 10;
      positions[i3 + 2] = (Math.random() - 0.5) * 10 - 1;
    }
    return positions;
  }, []);

  useFrame((state, delta) => {
    const t = state.clock.elapsedTime;
    const px = pointerRef.current.x;
    const py = pointerRef.current.y;

    // Decay click pulse smoothly back to 0
    pulseRef.current = THREE.MathUtils.lerp(pulseRef.current, 0, Math.min(1, delta * 5));
    const pulseScale = 1 + pulseRef.current * 0.25;

    if (groupRef.current) {
      // Smoothly tilt the entire 3D cluster toward the mouse cursor
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        px * 0.55 + t * 0.12,
        Math.min(1, delta * 4)
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(
        groupRef.current.rotation.x,
        -py * 0.4 + Math.sin(t * 0.4) * 0.08,
        Math.min(1, delta * 4)
      );
      groupRef.current.scale.setScalar(pulseScale);
    }

    if (innerCoreRef.current) {
      innerCoreRef.current.rotation.y -= delta * 0.35;
      innerCoreRef.current.rotation.z += delta * 0.2;
    }

    if (outerRingRef.current) {
      outerRingRef.current.rotation.x = Math.PI / 3 + py * 0.3;
      outerRingRef.current.rotation.z += delta * 0.25;
    }

    if (particlesRef.current) {
      particlesRef.current.rotation.y = THREE.MathUtils.lerp(
        particlesRef.current.rotation.y,
        px * 0.2 + t * 0.03,
        Math.min(1, delta * 2)
      );
      particlesRef.current.rotation.x = THREE.MathUtils.lerp(
        particlesRef.current.rotation.x,
        -py * 0.15,
        Math.min(1, delta * 2)
      );
    }

    if (cursorLightRef.current) {
      cursorLightRef.current.position.x = THREE.MathUtils.lerp(cursorLightRef.current.position.x, px * 5, Math.min(1, delta * 8));
      cursorLightRef.current.position.y = THREE.MathUtils.lerp(cursorLightRef.current.position.y, py * 3.5, Math.min(1, delta * 8));
    }
  });

  return (
    <>
      <ambientLight intensity={isDark ? 0.55 : 0.8} />
      <pointLight position={[5, 5, 5]} intensity={2.1} color={primaryColor} />
      <pointLight position={[-5, -4, 3]} intensity={1.1} color={secondaryColor} />
      <pointLight ref={cursorLightRef} position={[0, 0, 3]} intensity={1.8} distance={8} color={primaryColor} />

      {/* Central 3D Reactive Core */}
      <group ref={groupRef} position={[2.4, 0.2, -2]}>
        {/* Wireframe Outer Icosahedron */}
        <mesh>
          <icosahedronGeometry args={[1.65, 1]} />
          <meshStandardMaterial
            color={primaryColor}
            emissive={primaryColor}
            emissiveIntensity={isDark ? 0.55 : 0.25}
            wireframe
            transparent
            opacity={isDark ? 0.42 : 0.28}
          />
        </mesh>

        {/* Inner Glowing Octahedron */}
        <mesh ref={innerCoreRef}>
          <octahedronGeometry args={[0.85, 0]} />
          <meshStandardMaterial
            color={secondaryColor}
            emissive={primaryColor}
            emissiveIntensity={isDark ? 0.8 : 0.35}
            wireframe
            transparent
            opacity={isDark ? 0.55 : 0.35}
          />
        </mesh>

        {/* Orbiting Energy Ring */}
        <mesh ref={outerRingRef}>
          <torusGeometry args={[2.35, 0.025, 16, 80]} />
          <meshStandardMaterial
            color={primaryColor}
            emissive={primaryColor}
            emissiveIntensity={0.6}
            transparent
            opacity={isDark ? 0.5 : 0.3}
          />
        </mesh>
      </group>

      {/* Floating Orange Particle Field */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={particlePositions.length / 3}
            array={particlePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <pointsMaterial
          size={0.045}
          color={primaryColor}
          transparent
          opacity={isDark ? 0.65 : 0.4}
          sizeAttenuation
        />
      </points>
    </>
  );
}

export default function ThreeBackground({ theme = 'noir' }) {
  const pointerRef = useRef({ x: 0, y: 0 });
  const pulseRef = useRef(0);
  const neonRef = useRef(null);
  const neonPosRef = useRef({ targetX: -300, targetY: -300, x: -300, y: -300 });

  useEffect(() => {
    const onPointerMove = (e) => {
      pointerRef.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointerRef.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
      neonPosRef.current.targetX = e.clientX;
      neonPosRef.current.targetY = e.clientY;
    };

    const onPointerDown = () => {
      pulseRef.current = 1;
    };

    let rafId = 0;
    const animateNeon = () => {
      const p = neonPosRef.current;
      p.x += (p.targetX - p.x) * 0.18;
      p.y += (p.targetY - p.y) * 0.18;
      if (neonRef.current) {
        neonRef.current.style.transform = `translate3d(${p.x - 140}px, ${p.y - 140}px, 0)`;
      }
      rafId = requestAnimationFrame(animateNeon);
    };
    rafId = requestAnimationFrame(animateNeon);

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
    };
  }, []);

  return (
    <>
      {/* Subtle Neon Cursor Aura */}
      <div
        ref={neonRef}
        aria-hidden="true"
        className="fixed top-0 left-0 w-[280px] h-[280px] rounded-full pointer-events-none z-20 transition-opacity duration-300"
        style={{
          transform: 'translate3d(-300px, -300px, 0)',
          background:
            theme === 'noir'
              ? 'radial-gradient(circle, rgba(255, 136, 17, 0.18) 0%, rgba(255, 115, 0, 0.08) 38%, transparent 70%)'
              : 'radial-gradient(circle, rgba(234, 88, 12, 0.14) 0%, rgba(251, 146, 60, 0.06) 38%, transparent 70%)',
          filter: 'blur(10px)',
        }}
      />

      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      >
        <Canvas
          camera={{ position: [0, 0, 6], fov: 50 }}
          dpr={[1, 1.5]}
          gl={{ alpha: true, antialias: true }}
        >
          <ReactiveScene theme={theme} pointerRef={pointerRef} pulseRef={pulseRef} />
        </Canvas>
      </div>
    </>
  );
}
