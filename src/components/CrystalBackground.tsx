import { useRef, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";

const crystalVertexShader = `
  varying vec3 vNormal;
  varying vec3 vPosition;
  void main() {
    vNormal = normalize(normalMatrix * normal);
    vPosition = (modelViewMatrix * vec4(position, 1.0)).xyz;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const crystalFragmentShader = `
  precision mediump float;
  varying vec3 vNormal;
  varying vec3 vPosition;
  uniform float uTime;

  #define PI 3.14159265359
  #define TAU 6.28318530718

  const vec3 coreColor = vec3(0.15, 0.4, 0.9);

  float glowIntensity(vec3 normal, vec3 viewDir) {
    float dotNV = max(dot(normal, viewDir), 0.0);
    float fresnel = pow(1.0 - dotNV, 3.0);
    return fresnel * 0.8;
  }

  float crystalPattern(vec3 pos) {
    float scale = 8.0;
    vec3 p = pos * scale;
    float t = uTime * 0.5;
    float pattern = sin(p.x + t) * sin(p.y * 0.8 + t * 0.7) * sin(p.z * 1.2 + t * 1.3);
    float ripple = sin(length(p.xy) * 2.0 - t * 2.0) * 0.5 + 0.5;
    return pattern * ripple * 0.5 + 0.5;
  }

  void main() {
    vec3 viewDir = normalize(-vPosition);
    float glow = glowIntensity(vNormal, viewDir);
    float pattern = crystalPattern(vPosition);

    vec3 baseColor = vec3(0.05, 0.08, 0.15);
    vec3 energyColor = vec3(0.3, 0.6, 1.0);

    vec3 color = mix(baseColor, energyColor, pattern);
    color = mix(color, coreColor, pattern * glow * 2.0);
    color += vec3(0.2, 0.5, 1.0) * glow * 1.5;

    float alpha = 0.85 + glow * 0.15;
    gl_FragColor = vec4(color, alpha);
  }
`;

function Crystal({ position, scale, rotationSpeed }: {
  position: [number, number, number];
  scale: number;
  rotationSpeed: number;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);
  const startTime = useRef(performance.now());

  const uniforms = useMemo(
    () => ({
      uTime: { value: 0 },
    }),
    []
  );

  useFrame(() => {
    if (meshRef.current) {
      meshRef.current.rotation.x += rotationSpeed * 0.3;
      meshRef.current.rotation.y += rotationSpeed * 0.5;
    }
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value =
        (performance.now() - startTime.current) * 0.001;
    }
  });

  return (
    <mesh ref={meshRef} position={position} scale={scale}>
      <octahedronGeometry args={[1, 0]} />
      <shaderMaterial
        ref={materialRef}
        vertexShader={crystalVertexShader}
        fragmentShader={crystalFragmentShader}
        uniforms={uniforms}
        transparent
        side={THREE.DoubleSide}
      />
    </mesh>
  );
}

function CrystalScene() {
  const crystals = useMemo(() => {
    const items: {
      position: [number, number, number];
      scale: number;
      speed: number;
    }[] = [];
    for (let i = 0; i < 8; i++) {
      items.push({
        position: [
          (Math.random() - 0.5) * 8,
          (Math.random() - 0.5) * 6,
          (Math.random() - 0.5) * 4 - 2,
        ],
        scale: 0.3 + Math.random() * 0.8,
        speed: 0.002 + Math.random() * 0.005,
      });
    }
    return items;
  }, []);

  return (
    <>
      <ambientLight intensity={0.3} />
      <pointLight position={[5, 5, 5]} intensity={0.5} color="#38BDF8" />
      <pointLight position={[-5, -5, 3]} intensity={0.3} color="#818CF8" />
      {crystals.map((c, i) => (
        <Crystal
          key={i}
          position={c.position}
          scale={c.scale}
          rotationSpeed={c.speed}
        />
      ))}
    </>
  );
}

export function CrystalBackground() {
  return (
    <div className="absolute inset-0 z-0">
      <Canvas
        camera={{ position: [0, 0, 5], fov: 60 }}
        gl={{ antialias: true, alpha: true }}
        style={{ background: "transparent" }}
      >
        <CrystalScene />
      </Canvas>
    </div>
  );
}
