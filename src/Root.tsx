import React from 'react';
import { Composition, Folder } from 'remotion';
import {
  SampleLoopMaster,
  sampleLoopSchema,
} from './compositions/sampleLoop';
import {
  SampleOverlayMaster,
  sampleOverlaySchema,
} from './compositions/sampleOverlay';

const calculateMasterMetadata = ({
  props,
}: {
  props: {
    width: number;
    height: number;
    fps: number;
    durationInFrames: number;
  };
}) => ({
  width: Number(props.width),
  height: Number(props.height),
  fps: Number(props.fps),
  durationInFrames: Number(props.durationInFrames),
});

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Niche-1-Sample-Loops">
        <Composition
          id="M01-SampleLoop"
          component={SampleLoopMaster}
          schema={sampleLoopSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M01',
            variantKey: 'm01a',
            theme: 'glassAccent' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            waveDensity: 3.0,
            flowSpeed: 1,
            grainStrength: 0.015,
          }}
        />
      </Folder>

      <Folder name="Niche-2-Sample-Overlays">
        <Composition
          id="M02-SampleOverlay"
          component={SampleOverlayMaster}
          schema={sampleOverlaySchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={180}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M02',
            variantKey: 'm02a',
            theme: 'midnightDark' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 180,
            bgMode: 'alpha' as const,
            accentWidth: 520,
            cornerRadius: 28,
          }}
        />
      </Folder>
    </>
  );
};

