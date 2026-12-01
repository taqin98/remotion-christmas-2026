import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { MasterCompositionProps } from '../config/masterRegistry';
import { THEMES } from '../config/themes';
import { getCircularPhase, getOverlayBackground } from '../utils/loopMath';

export const MasterScaffold: React.FC<MasterCompositionProps> = ({
  masterId,
  variantKey,
  theme,
  bgMode,
}) => {
  const frame = useCurrentFrame();
  const { width, height, durationInFrames } = useVideoConfig();
  const { progress, cosTheta, sinTheta } = getCircularPhase(
    frame,
    durationInFrames
  );
  const palette = THEMES[theme];
  const isOverlay = bgMode === 'alpha' || bgMode === 'greenScreen';
  const scale = Math.min(width / 3840, height / 2160);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: isOverlay
          ? getOverlayBackground(bgMode)
          : palette.hex.background,
        alignItems: 'center',
        justifyContent: 'center',
        fontFamily: 'system-ui, -apple-system, sans-serif',
      }}
    >
      <div
        style={{
          width: 960 * scale,
          padding: `${56 * scale}px ${72 * scale}px`,
          borderRadius: 36 * scale,
          backgroundColor: palette.hex.surface,
          border: `${3 * scale}px solid ${palette.hex.accent}`,
          color: palette.hex.textPrimary,
          display: 'flex',
          flexDirection: 'column',
          gap: 20 * scale,
          transform: `translate(${cosTheta * 28 * scale}px, ${sinTheta * 18 * scale}px)`,
        }}
      >
        <div
          style={{
            fontSize: 56 * scale,
            fontWeight: 700,
            letterSpacing: '0.04em',
            color: palette.hex.accent,
          }}
        >
          {masterId} · {variantKey.toUpperCase()}
        </div>
        <div style={{ fontSize: 32 * scale, opacity: 0.9 }}>
          Theme: {palette.label} · {width}×{height} · Loop{' '}
          {Math.round(progress * 100)}%
        </div>
      </div>
    </AbsoluteFill>
  );
};

