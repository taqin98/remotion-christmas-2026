import React, { useMemo } from 'react';
import { ThreeCanvas } from '@remotion/three';
import * as THREE from 'three';
import { OklchColor } from '../../utils/colorMath';
import { FULLSCREEN_VERTEX_SHADER } from '../../shaders/commonGlsl';

export type ShaderUniformValue = number | THREE.Vector2 | THREE.Vector3;

export interface FullScreenShaderQuadProps {
  width: number;
  height: number;
  fragmentShader: string;
  uniforms: Record<string, ShaderUniformValue>;
}

export const oklchToVec3 = (color: OklchColor): THREE.Vector3 =>
  new THREE.Vector3(color.l, color.c, color.h);

export const FullScreenShaderQuad: React.FC<FullScreenShaderQuadProps> = ({
  width,
  height,
  fragmentShader,
  uniforms,
}) => {
  const stableUniforms = useMemo(() => {
    const initialized: Record<string, THREE.IUniform> = {};
    for (const [key, value] of Object.entries(uniforms)) {
      if (value instanceof THREE.Vector2 || value instanceof THREE.Vector3) {
        initialized[key] = { value: value.clone() };
      } else {
        initialized[key] = { value };
      }
    }
    return initialized;
    // Keyed strictly on fragmentShader so R3F keeps the same uniform object identity across frames.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fragmentShader]);

  // Synchronously update uniform values during render so every frame is deterministic.
  for (const [key, value] of Object.entries(uniforms)) {
    const target = stableUniforms[key];
    if (!target) {
      stableUniforms[key] = {
        value:
          value instanceof THREE.Vector2 || value instanceof THREE.Vector3
            ? value.clone()
            : value,
      };
      continue;
    }

    if (value instanceof THREE.Vector2 && target.value instanceof THREE.Vector2) {
      target.value.copy(value);
    } else if (
      value instanceof THREE.Vector3 &&
      target.value instanceof THREE.Vector3
    ) {
      target.value.copy(value);
    } else {
      target.value = value;
    }
  }

  return (
    <ThreeCanvas
      width={width}
      height={height}
      flat
      linear
      dpr={1}
      gl={{
        antialias: false,
        alpha: false,
        preserveDrawingBuffer: true,
      }}
      style={{ width, height, display: 'block' }}
    >
      <mesh frustumCulled={false}>
        <planeGeometry args={[2, 2]} />
        <shaderMaterial
          vertexShader={FULLSCREEN_VERTEX_SHADER}
          fragmentShader={fragmentShader}
          uniforms={stableUniforms}
          toneMapped={false}
          depthWrite={false}
          depthTest={false}
        />
      </mesh>
    </ThreeCanvas>
  );
};

