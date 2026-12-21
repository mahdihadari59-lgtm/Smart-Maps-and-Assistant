/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import type { TrafficReportSeverity, TrafficReportStatus, TrafficReportType } from './trafficReport.ts';

export interface VoiceReport {
  id: string;
  type: TrafficReportType;
  severity: TrafficReportSeverity;
  title: string;
  transcript: string;
  city: string;
  lat: number;
  lon: number;
  durationSec: number;
  mimeType: string;
  audioSizeBytes: number;
  reporterId: string;
  reporterName: string;
  status: TrafficReportStatus;
  visibility: 'public';
  confirmations: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CreateVoiceReportInput {
  type: TrafficReportType;
  severity: TrafficReportSeverity;
  title: string;
  transcript: string;
  city: string;
  lat: number;
  lon: number;
  durationSec: number;
  mimeType: string;
  audioDataUrl: string;
  audioSizeBytes: number;
}

export const VOICE_REPORT_BOUNDS = {
  titleMin: 3,
  titleMax: 120,
  transcriptMax: 1000,
  cityMin: 2,
  cityMax: 60,
  reporterNameMax: 60,
  minLat: 25.0,
  maxLat: 28.6,
  minLon: 52.5,
  maxLon: 59.5,
  minDurationSec: 1,
  maxDurationSec: 60,
  recommendedMaxDurationSec: 45,
  maxAudioBytes: 480000,
  maxAudioDataUrlChars: 650000,
} as const;
