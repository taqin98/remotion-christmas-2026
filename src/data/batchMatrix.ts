import clipsMetadataJson from './clips-metadata.json';
import { MasterCompositionProps, NicheId } from '../config/masterRegistry';

export interface AdobeStockMetadata {
  filename: string;
  title: string;
  categoryName: string;
  categoryId: number;
  keywords: string[];
  releases: string;
}

export interface ShutterstockMetadata {
  filename: string;
  description: string;
  categories: string[];
  keywords: string[];
  matureContent: 'No' | 'Yes';
  editorial: 'No' | 'Yes';
}

export interface ClipMatrixEntry {
  clipNumber: number;
  filename: string;
  formatLabel: string;
  niche: NicheId;
  masterId: string;
  variantKey: string;
  compositionId: string;
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
  codec: 'h264' | 'prores';
  proresProfile: '4444' | null;
  pixelFormat: 'yuv420p' | 'yuva444p10le';
  crf: number | null;
  imageFormat: 'jpeg' | 'png';
  inputProps: MasterCompositionProps;
  adobeStock: AdobeStockMetadata;
  shutterstock: ShutterstockMetadata;
}

export const CLIPS_METADATA = clipsMetadataJson as ClipMatrixEntry[];

export const BATCH_MATRIX = CLIPS_METADATA.map((clip) => ({
  filename: clip.filename,
  compositionId: clip.compositionId,
  width: clip.width,
  height: clip.height,
  fps: clip.fps,
  durationInFrames: clip.durationInFrames,
  codec: clip.codec,
  proresProfile: clip.proresProfile,
  pixelFormat: clip.pixelFormat,
  crf: clip.crf,
  imageFormat: clip.imageFormat,
  inputProps: clip.inputProps,
}));

