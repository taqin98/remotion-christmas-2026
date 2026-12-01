import React from 'react';
import { Composition, Folder } from 'remotion';
import {
  Countdown2027Master,
  countdown2027Schema,
  FireworksGoldMaster,
  fireworksGoldSchema,
  Kinetic2027Master,
  kinetic2027Schema,
} from './compositions/niche1';
import {
  FestiveWipeMaster,
  festiveWipeSchema,
  SnowfallOverlayMaster,
  snowfallOverlaySchema,
  SparkleDustMaster,
  sparkleDustSchema,
} from './compositions/niche2';
import {
  FrostedGlassMaster,
  frostedGlassSchema,
  GoldenBokehMaster,
  goldenBokehSchema,
  RibbonRefractionMaster,
  ribbonRefractionSchema,
} from './compositions/niche3';
import {
  FestiveBentoMaster,
  festiveBentoSchema,
  GreetingFrameMaster,
  greetingFrameSchema,
  SnowflakeGridMaster,
  snowflakeGridSchema,
} from './compositions/niche4';
import {
  HolidayLowerThirdMaster,
  holidayLowerThirdSchema,
  PromoBadgeMaster,
  promoBadgeSchema,
  RibbonBannerMaster,
  ribbonBannerSchema,
} from './compositions/niche5';
import {
  BeatRingsMaster,
  beatRingsSchema,
  GoldTunnelMaster,
  goldTunnelSchema,
  LaserGrid2027Master,
  laserGrid2027Schema,
} from './compositions/niche6';
import {
  AuroraSnowMaster,
  auroraSnowSchema,
  EmberGlowMaster,
  emberGlowSchema,
  WinterNightSkyMaster,
  winterNightSkySchema,
} from './compositions/niche7';
import {
  ChampagneCausticsMaster,
  champagneCausticsSchema,
  StarlightOrbsMaster,
  starlightOrbsSchema,
  VelvetSilkMaster,
  velvetSilkSchema,
} from './compositions/niche8';

import {
  FairyLightCurtainMaster,
  fairyLightCurtainSchema,
  GoldenSpiralTreeMaster,
  goldenSpiralTreeSchema,
  HangingBaublesMaster,
  hangingBaublesSchema,
  HangingSnowflakesMaster,
  hangingSnowflakesSchema,
  HangingStarsMaster,
  hangingStarsSchema,
} from './compositions/niche9';
import {
  CometArcSkyMaster,
  cometArcSkySchema,
  CrystalMandalaMaster,
  crystalMandalaSchema,
  MidnightClockworkMaster,
  midnightClockworkSchema,
  PaperCutVillageMaster,
  paperCutVillageSchema,
  SnowGlobeDioramaMaster,
  snowGlobeDioramaSchema,
} from './compositions/niche10';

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
      <Folder name="Niche-1-NewYear-2027">
        <Composition
          id="M01-Countdown2027"
          component={Countdown2027Master}
          schema={countdown2027Schema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={330}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M01',
            variantKey: 'm01a',
            theme: 'midnight2027' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 330,
            startNumber: 10,
            ringStyle: 'thinArc' as const,
            showProgressRing: true,
          }}
        />
        <Composition
          id="M02-Kinetic2027"
          component={Kinetic2027Master}
          schema={kinetic2027Schema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M02',
            variantKey: 'm02a',
            theme: 'midnight2027' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            rows: 5,
            slantAngle: -6,
            shimmerStrength: 0.7,
          }}
        />
        <Composition
          id="M03-FireworksGold"
          component={FireworksGoldMaster}
          schema={fireworksGoldSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M03',
            variantKey: 'm03a',
            theme: 'midnight2027' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            burstCount: 6,
            trailLength: 0.75,
            sparkDensity: 140,
          }}
        />
      </Folder>

      <Folder name="Niche-2-Holiday-Overlays">
        <Composition
          id="M04-SnowfallOverlay"
          component={SnowfallOverlayMaster}
          schema={snowfallOverlaySchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M04',
            variantKey: 'm04a',
            theme: 'nordicFrost' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            bgMode: 'alpha' as const,
            flakeCount: 140,
            windDrift: 0.25,
            bokehBlur: 0.65,
          }}
        />
        <Composition
          id="M05-SparkleDust"
          component={SparkleDustMaster}
          schema={sparkleDustSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={300}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M05',
            variantKey: 'm05a',
            theme: 'midnight2027' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 300,
            bgMode: 'alpha' as const,
            particleCount: 160,
            direction: 'upward' as const,
            twinkleSpeed: 2,
          }}
        />
        <Composition
          id="M06-FestiveWipe"
          component={FestiveWipeMaster}
          schema={festiveWipeSchema}
          width={3840}
          height={2160}
          fps={60}
          durationInFrames={90}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M06',
            variantKey: 'm06a',
            theme: 'crimsonGold' as const,
            width: 3840,
            height: 2160,
            fps: 60,
            durationInFrames: 90,
            bgMode: 'alpha' as const,
            direction: 'diagonal' as const,
            ribbonCount: 4,
            shimmer: true,
          }}
        />
      </Folder>

      <Folder name="Niche-3-Bokeh-Frost">
        <Composition
          id="M07-GoldenBokeh"
          component={GoldenBokehMaster}
          schema={goldenBokehSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M07',
            variantKey: 'm07a',
            theme: 'crimsonGold' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            orbCount: 42,
            softness: 0.78,
            colorMix: 'warmCrimson' as const,
          }}
        />
        <Composition
          id="M08-FrostedGlass"
          component={FrostedGlassMaster}
          schema={frostedGlassSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M08',
            variantKey: 'm08a',
            theme: 'nordicFrost' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            fluteDensity: 20,
            blurRadius: 0.7,
            dispersion: 0.004,
          }}
        />
        <Composition
          id="M09-RibbonRefraction"
          component={RibbonRefractionMaster}
          schema={ribbonRefractionSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M09',
            variantKey: 'm09a',
            theme: 'crimsonGold' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            waveCount: 3,
            ribbonTwist: 1.4,
            sheen: 0.65,
          }}
        />
      </Folder>

      <Folder name="Niche-4-Festive-Grids">
        <Composition
          id="M10-SnowflakeGrid"
          component={SnowflakeGridMaster}
          schema={snowflakeGridSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M10',
            variantKey: 'm10a',
            theme: 'nordicFrost' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            gridDensity: 6,
            strokeWeight: 2,
            rotationStep: 30,
          }}
        />
        <Composition
          id="M11-GreetingFrame"
          component={GreetingFrameMaster}
          schema={greetingFrameSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M11',
            variantKey: 'm11a',
            theme: 'crimsonGold' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            borderStyle: 'doubleGold' as const,
            ornamentDensity: 'low' as const,
            marginRatio: 0.14,
          }}
        />
        <Composition
          id="M12-FestiveBento"
          component={FestiveBentoMaster}
          schema={festiveBentoSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M12',
            variantKey: 'm12a',
            theme: 'crimsonGold' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            columns: 6,
            rows: 4,
            cornerRadius: 20,
            centerClear: true,
          }}
        />
      </Folder>

      <Folder name="Niche-5-Sale-Overlays">
        <Composition
          id="M13-HolidayLowerThird"
          component={HolidayLowerThirdMaster}
          schema={holidayLowerThirdSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={240}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M13',
            variantKey: 'm13a',
            theme: 'crimsonGold' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 240,
            bgMode: 'alpha' as const,
            layout: 'pillBar' as const,
            accentDot: true,
            barWidth: 960,
          }}
        />
        <Composition
          id="M14-PromoBadge"
          component={PromoBadgeMaster}
          schema={promoBadgeSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={180}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M14',
            variantKey: 'm14a',
            theme: 'crimsonGold' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 180,
            bgMode: 'alpha' as const,
            badgeShape: 'ribbonSeal' as const,
            size: 420,
            pulseGlow: true,
          }}
        />
        <Composition
          id="M15-RibbonBanner"
          component={RibbonBannerMaster}
          schema={ribbonBannerSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={240}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M15',
            variantKey: 'm15a',
            theme: 'crimsonGold' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 240,
            bgMode: 'alpha' as const,
            bannerWidth: 1680,
            trimThickness: 4,
            foldEnds: true,
          }}
        />
      </Folder>

      <Folder name="Niche-6-Party-VJ-2027">
        <Composition
          id="M16-GoldTunnel"
          component={GoldTunnelMaster}
          schema={goldTunnelSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M16',
            variantKey: 'm16a',
            theme: 'midnight2027' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            ringShape: 'arch' as const,
            tunnelSpeed: 1,
            ringCount: 18,
          }}
        />
        <Composition
          id="M17-LaserGrid2027"
          component={LaserGrid2027Master}
          schema={laserGrid2027Schema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M17',
            variantKey: 'm17a',
            theme: 'midnight2027' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            beamCount: 16,
            gridSpeed: 1,
            horizonGlow: 0.85,
          }}
        />
        <Composition
          id="M18-BeatRings"
          component={BeatRingsMaster}
          schema={beatRingsSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M18',
            variantKey: 'm18a',
            theme: 'midnight2027' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            ringCount: 12,
            pulseFrequency: 2,
            shimmerArcs: true,
          }}
        />
      </Folder>

      <Folder name="Niche-7-Winter-Ambient">
        <Composition
          id="M19-AuroraSnow"
          component={AuroraSnowMaster}
          schema={auroraSnowSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M19',
            variantKey: 'm19a',
            theme: 'nordicFrost' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            curtainCount: 3,
            snowDensity: 65,
            waveSpeed: 1,
          }}
        />
        <Composition
          id="M20-EmberGlow"
          component={EmberGlowMaster}
          schema={emberGlowSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M20',
            variantKey: 'm20a',
            theme: 'crimsonGold' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            emberCount: 85,
            warmthBias: 0.85,
            driftSpeed: 1,
          }}
        />
        <Composition
          id="M21-WinterNightSky"
          component={WinterNightSkyMaster}
          schema={winterNightSkySchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M21',
            variantKey: 'm21a',
            theme: 'nordicFrost' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            starCount: 180,
            twinkleRate: 1.4,
            nebulaSoftness: 0.6,
          }}
        />
      </Folder>

      <Folder name="Niche-8-Luxury-Candlelight">
        <Composition
          id="M22-ChampagneCaustics"
          component={ChampagneCausticsMaster}
          schema={champagneCausticsSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M22',
            variantKey: 'm22a',
            theme: 'midnight2027' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            causticScale: 3.4,
            softness: 0.65,
            shimmerLevel: 0.8,
          }}
        />
        <Composition
          id="M23-VelvetSilk"
          component={VelvetSilkMaster}
          schema={velvetSilkSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M23',
            variantKey: 'm23a',
            theme: 'crimsonGold' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            foldCount: 2.5,
            sheenIntensity: 0.6,
            drapeAngle: 18,
          }}
        />
        <Composition
          id="M24-StarlightOrbs"
          component={StarlightOrbsMaster}
          schema={starlightOrbsSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M24',
            variantKey: 'm24a',
            theme: 'crimsonGold' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            orbCount: 16,
            haloSoftness: 0.82,
            warmRays: true,
          }}
        />
      </Folder>
      <Folder name="Niche-9-Holiday-Decor-Motion">
        <Composition
          id="M25-HangingStars"
          component={HangingStarsMaster}
          schema={hangingStarsSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M25',
            variantKey: 'm25a',
            theme: 'midnight2027' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            starCount: 9,
            starStyle: 'facetedGold' as const,
            bokehDensity: 16,
            swingAmount: 0.85,
          }}
        />
        <Composition
          id="M26-HangingSnowflakes"
          component={HangingSnowflakesMaster}
          schema={hangingSnowflakesSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M26',
            variantKey: 'm26a',
            theme: 'crimsonGold' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            strandCount: 8,
            flakeStyle: 'mixed' as const,
            snowDensity: 180,
            swingAmount: 0.8,
            vignette: 0.7,
          }}
        />
        <Composition
          id="M27-HangingBaubles"
          component={HangingBaublesMaster}
          schema={hangingBaublesSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M27',
            variantKey: 'm27a',
            theme: 'crimsonGold' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            baubleCount: 7,
            baubleStyle: 'mixed' as const,
            sparkleDensity: 14,
            swingAmount: 0.85,
          }}
        />
        <Composition
          id="M28-FairyLightCurtain"
          component={FairyLightCurtainMaster}
          schema={fairyLightCurtainSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M28',
            variantKey: 'm28a',
            theme: 'crimsonGold' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            strandCount: 18,
            finialStyle: 'starDrops' as const,
            glowIntensity: 1.05,
            twinkleSpeed: 2,
          }}
        />
        <Composition
          id="M29-GoldenSpiralTree"
          component={GoldenSpiralTreeMaster}
          schema={goldenSpiralTreeSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M29',
            variantKey: 'm29a',
            theme: 'midnight2027' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            treeAlign: 'right' as const,
            ribbonStyle: 'goldRibbon' as const,
            particleCount: 240,
            glowIntensity: 1.1,
          }}
        />
      </Folder>
      <Folder name="Niche-10-Holiday-Diorama-Craft">
        <Composition
          id="M30-SnowGlobeDiorama"
          component={SnowGlobeDioramaMaster}
          schema={snowGlobeDioramaSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M30',
            variantKey: 'm30a',
            theme: 'nordicFrost' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            globeAlign: 'right' as const,
            sceneStyle: 'pineCabin' as const,
            snowDensity: 80,
            glassGlow: 1.0,
          }}
        />
        <Composition
          id="M31-MidnightClockwork"
          component={MidnightClockworkMaster}
          schema={midnightClockworkSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M31',
            variantKey: 'm31a',
            theme: 'midnight2027' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            dialAlign: 'right' as const,
            gearDensity: 'skeleton' as const,
            handMotion: 'sweep' as const,
            glowIntensity: 1.0,
          }}
        />
        <Composition
          id="M32-CrystalMandala"
          component={CrystalMandalaMaster}
          schema={crystalMandalaSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M32',
            variantKey: 'm32a',
            theme: 'nordicFrost' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            symmetryFold: '12' as const,
            prismStyle: 'frostPrism' as const,
            ringLayers: 4,
            glowIntensity: 1.05,
          }}
        />
        <Composition
          id="M33-PaperCutVillage"
          component={PaperCutVillageMaster}
          schema={paperCutVillageSchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M33',
            variantKey: 'm33a',
            theme: 'nordicFrost' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            moonStyle: 'fullMoon' as const,
            villageStyle: 'nordicCabins' as const,
            snowDensity: 110,
            warmWindows: true,
          }}
        />
        <Composition
          id="M34-CometArcSky"
          component={CometArcSkyMaster}
          schema={cometArcSkySchema}
          width={3840}
          height={2160}
          fps={30}
          durationInFrames={450}
          calculateMetadata={calculateMasterMetadata}
          defaultProps={{
            masterId: 'M34',
            variantKey: 'm34a',
            theme: 'midnight2027' as const,
            width: 3840,
            height: 2160,
            fps: 30,
            durationInFrames: 450,
            arcCount: 3,
            starPosition: 'topRight' as const,
            trailStyle: 'goldComet' as const,
            sparkleDensity: 48,
          }}
        />
      </Folder>
    </>
  );
};
