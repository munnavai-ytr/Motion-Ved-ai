import { z } from 'zod';

export const EDIT_SPEC_VERSION = 2 as const;
export const EDIT_SPEC_FPS = 30 as const;
export const MAX_TIMELINE_SECONDS = 300;
export const MAX_AV_TRACKS = 12;
export const MAX_INPUT_VIDEO_BYTES = 300 * 1024 * 1024;

export const EDIT_FORMATS = ['9:16', '16:9', '1:1'] as const;
export type EditFormat = (typeof EDIT_FORMATS)[number];

export const VIDEO_FITS = ['cover', 'contain', 'blur'] as const;
export type VideoFit = (typeof VIDEO_FITS)[number];

export const CAPTION_POSITIONS = ['bottom', 'center'] as const;
export type CaptionPosition = (typeof CAPTION_POSITIONS)[number];

export const FORMAT_DIMENSIONS: Record<
  EditFormat,
  { width: number; height: number }
> = {
  '9:16': { width: 1080, height: 1920 },
  '16:9': { width: 1920, height: 1080 },
  '1:1': { width: 1080, height: 1080 },
};

export const COLOR_GRADES = [
  'none',
  'warm',
  'cool',
  'vintage',
  'noir',
  'vibrant',
] as const;
export type ColorGradePreset = (typeof COLOR_GRADES)[number];

export const OVERLAY_X_POSITIONS = ['left', 'center', 'right'] as const;
export type OverlayX = (typeof OVERLAY_X_POSITIONS)[number];

export const OVERLAY_Y_POSITIONS = ['top', 'center', 'bottom'] as const;
export type OverlayY = (typeof OVERLAY_Y_POSITIONS)[number];

export const ColorGradeSchema = z.enum(COLOR_GRADES);
export const EditFormatSchema = z.enum(EDIT_FORMATS);

export const VideoTrackSchema = z
  .object({
    kind: z.literal('video'),
    mediaId: z.string().trim().min(1, 'VideoTrack.mediaId is required'),
    startAt: z.number().finite().min(0, 'VideoTrack.startAt must be >= 0'),
    inPoint: z.number().finite().min(0, 'VideoTrack.inPoint must be >= 0'),
    outPoint: z.number().finite().positive('VideoTrack.outPoint must be > 0'),
    volume: z.number().finite().min(0).max(2).optional(),
    speed: z.number().finite().min(0.5).max(2).optional(),
    colorGrade: z.string().trim().optional(),
    fit: z.enum(VIDEO_FITS).optional(),
  })
  .refine((t) => t.outPoint > t.inPoint, {
    message: 'VideoTrack.outPoint must be greater than inPoint',
    path: ['outPoint'],
  });

export const AudioTrackSchema = z
  .object({
    kind: z.literal('audio'),
    mediaId: z.string().trim().min(1, 'AudioTrack.mediaId is required'),
    startAt: z.number().finite().min(0, 'AudioTrack.startAt must be >= 0'),
    inPoint: z.number().finite().min(0, 'AudioTrack.inPoint must be >= 0'),
    outPoint: z.number().finite().positive().optional(),
    volume: z.number().finite().min(0).max(2),
    fadeIn: z.number().finite().min(0).optional(),
    fadeOut: z.number().finite().min(0).optional(),
    loop: z.boolean().optional(),
  })
  .refine(
    (t) => t.outPoint === undefined || t.outPoint > t.inPoint,
    {
      message: 'AudioTrack.outPoint must be greater than inPoint',
      path: ['outPoint'],
    }
  );

export const OverlayBorderSchema = z.object({
  color: z.string().trim().min(1, 'Overlay border color is required'),
  width: z.number().finite().min(0).max(64),
});

export const OverlayTrackSchema = z.object({
  kind: z.literal('overlay'),
  mediaId: z.string().trim().min(1, 'OverlayTrack.mediaId is required'),
  startAt: z.number().finite().min(0, 'OverlayTrack.startAt must be >= 0'),
  duration: z.number().finite().positive('OverlayTrack.duration must be > 0'),
  x: z.enum(OVERLAY_X_POSITIONS),
  y: z.enum(OVERLAY_Y_POSITIONS),
  scale: z.number().finite().min(0.1).max(1),
  opacity: z.number().finite().min(0).max(1),
  shadow: z.boolean().optional(),
  border: OverlayBorderSchema.optional(),
});

export const MGTrackSchema = z.object({
  kind: z.literal('mg'),
  specJson: z.string().trim().min(1, 'MGTrack.specJson is required'),
  startAt: z.number().finite().min(0, 'MGTrack.startAt must be >= 0'),
  duration: z.number().finite().positive('MGTrack.duration must be > 0'),
});

export const TrackSchema = z.discriminatedUnion('kind', [
  VideoTrackSchema,
  AudioTrackSchema,
  OverlayTrackSchema,
  MGTrackSchema,
]);

export const CaptionSchema = z
  .object({
    text: z.string().trim().min(1, 'Caption.text is required'),
    start: z.number().finite().min(0, 'Caption.start must be >= 0'),
    end: z.number().finite().positive('Caption.end must be > 0'),
    position: z.enum(CAPTION_POSITIONS).default('bottom'),
  })
  .refine((c) => c.end > c.start, {
    message: 'Caption.end must be greater than start',
    path: ['end'],
  });

export const EditSpecSchema = z.object({
  v: z.literal(EDIT_SPEC_VERSION),
  format: EditFormatSchema,
  fps: z.literal(EDIT_SPEC_FPS),
  totalSeconds: z
    .number()
    .finite()
    .positive('totalSeconds must be > 0')
    .max(MAX_TIMELINE_SECONDS, `totalSeconds must be <= ${MAX_TIMELINE_SECONDS}`),
  colorGrade: ColorGradeSchema.optional(),
  tracks: z.array(TrackSchema).min(1, 'EditSpec must include at least one track'),
  captions: z.array(CaptionSchema).optional(),
});

export const EDIT_SPEC_JSON_SCHEMA: Record<string, unknown> = {
  type: 'OBJECT',
  required: ['v', 'format', 'fps', 'totalSeconds', 'tracks'],
  properties: {
    v: { type: 'INTEGER', nullable: false },
    format: {
      type: 'STRING',
      enum: [...EDIT_FORMATS],
      nullable: false,
    },
    fps: { type: 'INTEGER', nullable: false },
    totalSeconds: { type: 'NUMBER', nullable: false },
    colorGrade: {
      type: 'STRING',
      enum: [...COLOR_GRADES],
      nullable: true,
    },
    captions: {
      type: 'ARRAY',
      nullable: true,
      items: {
        type: 'OBJECT',
        required: ['text', 'start', 'end', 'position'],
        properties: {
          text: { type: 'STRING', nullable: false },
          start: { type: 'NUMBER', nullable: false },
          end: { type: 'NUMBER', nullable: false },
          position: {
            type: 'STRING',
            enum: [...CAPTION_POSITIONS],
            nullable: false,
          },
        },
      },
    },
    tracks: {
      type: 'ARRAY',
      nullable: false,
      items: {
        type: 'OBJECT',
        required: ['kind', 'startAt'],
        properties: {
          kind: {
            type: 'STRING',
            enum: ['video', 'audio', 'overlay', 'mg'],
            nullable: false,
          },
          mediaId: { type: 'STRING', nullable: true },
          startAt: { type: 'NUMBER', nullable: false },
          inPoint: { type: 'NUMBER', nullable: true },
          outPoint: { type: 'NUMBER', nullable: true },
          volume: { type: 'NUMBER', nullable: true },
          speed: { type: 'NUMBER', nullable: true },
          colorGrade: { type: 'STRING', nullable: true },
          fit: {
            type: 'STRING',
            enum: [...VIDEO_FITS],
            nullable: true,
          },
          fadeIn: { type: 'NUMBER', nullable: true },
          fadeOut: { type: 'NUMBER', nullable: true },
          loop: { type: 'BOOLEAN', nullable: true },
          duration: { type: 'NUMBER', nullable: true },
          x: {
            type: 'STRING',
            enum: [...OVERLAY_X_POSITIONS],
            nullable: true,
          },
          y: {
            type: 'STRING',
            enum: [...OVERLAY_Y_POSITIONS],
            nullable: true,
          },
          scale: { type: 'NUMBER', nullable: true },
          opacity: { type: 'NUMBER', nullable: true },
          shadow: { type: 'BOOLEAN', nullable: true },
          border: {
            type: 'OBJECT',
            nullable: true,
            required: ['color', 'width'],
            properties: {
              color: { type: 'STRING', nullable: false },
              width: { type: 'NUMBER', nullable: false },
            },
          },
          specJson: { type: 'STRING', nullable: true },
        },
      },
    },
  },
};

export type VideoTrack = z.infer<typeof VideoTrackSchema>;
export type AudioTrack = z.infer<typeof AudioTrackSchema>;
export type OverlayBorder = z.infer<typeof OverlayBorderSchema>;
export type OverlayTrack = z.infer<typeof OverlayTrackSchema>;
export type MGTrack = z.infer<typeof MGTrackSchema>;
export type Track = z.infer<typeof TrackSchema>;
export type CaptionItem = z.infer<typeof CaptionSchema>;
export type EditSpec = z.infer<typeof EditSpecSchema>;

export type NormalizeEditSpecResult =
  | { ok: true; spec: EditSpec; warnings: string[] }
  | { ok: false; errors: string[] };

export interface MediaMetaEntry {
  kind: 'video' | 'image' | 'audio' | 'file';
  duration?: number;
}

export interface FillTrackDefaultsResult {
  rawSpec: unknown;
  warnings: string[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampWithWarning(
  val: number,
  min: number,
  max: number,
  label: string,
  warnings: string[]
): number {
  if (val < min) {
    warnings.push(`${label} (${val}) was clamped to minimum ${min}.`);
    return min;
  }
  if (val > max) {
    warnings.push(`${label} (${val}) was clamped to maximum ${max}.`);
    return max;
  }
  return val;
}

function isKnownColorGrade(value: string): value is ColorGradePreset {
  return (COLOR_GRADES as readonly string[]).includes(value);
}

function isKnownVideoFit(value: string): value is VideoFit {
  return (VIDEO_FITS as readonly string[]).includes(value);
}

function stripNullOptionalKeys(
  obj: Record<string, unknown>,
  keys: readonly string[]
): void {
  for (const key of keys) {
    if (obj[key] === null) {
      delete obj[key];
    }
  }
}

function roundTime(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function isMissingNumber(value: unknown): boolean {
  return value === undefined || value === null || typeof value !== 'number' || !Number.isFinite(value);
}

function clampNumber(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export interface FillTrackDefaultsOptions {
  targetSeconds?: number;
  adjustToAudioTiming?: boolean;
  referenceMediaIds?: ReadonlyArray<string>;
}

export function fillTrackDefaults(
  rawSpec: unknown,
  mediaMeta: Record<string, MediaMetaEntry>,
  options?: FillTrackDefaultsOptions
): FillTrackDefaultsResult {
  const warnings: string[] = [];
  let parsed: unknown = rawSpec;

  if (typeof rawSpec === 'string') {
    try {
      parsed = JSON.parse(rawSpec) as unknown;
    } catch {
      return { rawSpec, warnings };
    }
  }

  if (!isRecord(parsed) || !Array.isArray(parsed.tracks) || parsed.tracks.length === 0) {
    return { rawSpec: parsed, warnings };
  }

  const rawTracks: unknown[] = parsed.tracks;
  const nextSpec: Record<string, unknown> = { ...parsed };
  const refSet = new Set(options?.referenceMediaIds ?? []);

  const audioTrackDurations: number[] = [];
  for (const [id, entry] of Object.entries(mediaMeta)) {
    if (
      !refSet.has(id) &&
      entry.kind === 'audio' &&
      typeof entry.duration === 'number' &&
      Number.isFinite(entry.duration) &&
      entry.duration > 0
    ) {
      audioTrackDurations.push(Math.min(MAX_TIMELINE_SECONDS, Math.ceil(entry.duration)));
    }
  }
  const fallbackAudioTotal =
    audioTrackDurations.length > 0 ? Math.max(...audioTrackDurations) : undefined;

  const rawTotal = nextSpec.totalSeconds;
  const hasValidTotal =
    typeof rawTotal === 'number' && Number.isFinite(rawTotal) && rawTotal > 0;
  const explicitTarget =
    typeof options?.targetSeconds === 'number' &&
    Number.isFinite(options.targetSeconds) &&
    options.targetSeconds > 0
      ? Math.min(options.targetSeconds, MAX_TIMELINE_SECONDS)
      : undefined;

  const totalForSlot =
    explicitTarget !== undefined && options?.adjustToAudioTiming
      ? explicitTarget
      : hasValidTotal
        ? Math.min(rawTotal as number, MAX_TIMELINE_SECONDS)
        : explicitTarget ?? fallbackAudioTotal ?? 15;

  if (options?.adjustToAudioTiming && explicitTarget !== undefined) {
    if (!hasValidTotal || Math.abs((rawTotal as number) - explicitTarget) > 0.75) {
      nextSpec.totalSeconds = roundTime(explicitTarget);
      warnings.push(`Synced totalSeconds to ${roundTime(explicitTarget)}s audio timing.`);
    } else {
      nextSpec.totalSeconds = roundTime(Math.min(rawTotal as number, MAX_TIMELINE_SECONDS));
    }
  } else if (hasValidTotal && (rawTotal as number) > MAX_TIMELINE_SECONDS) {
    nextSpec.totalSeconds = MAX_TIMELINE_SECONDS;
    warnings.push(`Clamped totalSeconds to maximum ${MAX_TIMELINE_SECONDS}s.`);
  } else if (!hasValidTotal) {
    nextSpec.totalSeconds = roundTime(totalForSlot);
  }

  const videoTrackCount = rawTracks.filter(
    (t) => isRecord(t) && t.kind === 'video'
  ).length;
  const slot = clampNumber(
    totalForSlot / Math.max(1, videoTrackCount),
    1.5,
    MAX_TIMELINE_SECONDS
  );

  let runningTimelineSec = 0;

  const mappedTracks = rawTracks.map((rawTrack, idx) => {
    if (!isRecord(rawTrack)) return rawTrack;
    const track: Record<string, unknown> = { ...rawTrack };
    const trackNum = idx + 1;
    const mediaId = typeof track.mediaId === 'string' ? track.mediaId.trim() : '';
    const meta = mediaId ? mediaMeta[mediaId] : undefined;
    const knownDur =
      meta &&
      typeof meta.duration === 'number' &&
      Number.isFinite(meta.duration) &&
      meta.duration > 0
        ? meta.duration
        : undefined;

    if (track.kind === 'video') {
      if (isMissingNumber(track.startAt) || (track.startAt as number) < 0) {
        track.startAt = roundTime(runningTimelineSec);
        warnings.push(`Filled missing start time for track ${trackNum}`);
      }

      if (isMissingNumber(track.speed) || (track.speed as number) <= 0) {
        track.speed = 1;
      }
      const effectiveSpeed = clampNumber(track.speed as number, 0.5, 2);

      const isImageStill = meta?.kind === 'image';
      const maxSourceDur = !isImageStill && knownDur !== undefined ? knownDur : undefined;

      let filledTrim = false;
      let inPoint: number;
      if (isMissingNumber(track.inPoint) || (track.inPoint as number) < 0) {
        inPoint = isImageStill ? 0 : 0.3;
        filledTrim = true;
      } else {
        inPoint = track.inPoint as number;
      }

      if (maxSourceDur !== undefined) {
        const maxIn = Math.max(0, maxSourceDur - 0.5);
        if (inPoint > maxIn) {
          inPoint = maxIn;
          filledTrim = true;
        }
      }

      let outPoint: number;
      if (isMissingNumber(track.outPoint) || (track.outPoint as number) <= 0) {
        filledTrim = true;
        if (maxSourceDur !== undefined) {
          const upperCap = maxSourceDur > 0.7 ? maxSourceDur - 0.2 : maxSourceDur;
          outPoint = Math.min(upperCap, inPoint + slot);
        } else {
          outPoint = inPoint + slot;
        }
      } else {
        outPoint = track.outPoint as number;
      }

      if (maxSourceDur !== undefined) {
        if (outPoint > maxSourceDur) {
          outPoint = maxSourceDur;
          filledTrim = true;
        }
        if (outPoint < inPoint + 0.5) {
          if (maxSourceDur >= inPoint + 0.5) {
            outPoint = Math.min(maxSourceDur, inPoint + 0.5);
            filledTrim = true;
          } else if (maxSourceDur >= 0.5) {
            inPoint = Math.max(0, maxSourceDur - 0.5);
            outPoint = maxSourceDur;
            filledTrim = true;
          } else {
            inPoint = 0;
            outPoint = Math.max(0.1, maxSourceDur);
            filledTrim = true;
          }
        }
      } else if (outPoint < inPoint + 0.5) {
        outPoint = inPoint + 0.5;
        filledTrim = true;
      }

      track.inPoint = roundTime(inPoint);
      track.outPoint = roundTime(outPoint);
      if (filledTrim) {
        warnings.push(`Filled missing trim points for track ${trackNum}`);
      }

      const clipDur = Math.max(
        0.1,
        ((track.outPoint as number) - (track.inPoint as number)) / effectiveSpeed
      );
      runningTimelineSec = (track.startAt as number) + clipDur;
    } else if (track.kind === 'audio') {
      if (isMissingNumber(track.startAt) || (track.startAt as number) < 0) {
        track.startAt = 0;
        warnings.push(`Filled missing start time for track ${trackNum}`);
      }

      let inPoint =
        !isMissingNumber(track.inPoint) && (track.inPoint as number) >= 0
          ? (track.inPoint as number)
          : 0;
      if (knownDur !== undefined && inPoint >= knownDur) {
        inPoint = 0;
      }
      track.inPoint = roundTime(inPoint);

      if (!isMissingNumber(track.outPoint)) {
        let outPoint = track.outPoint as number;
        if (knownDur !== undefined && outPoint > knownDur) {
          outPoint = knownDur;
        }
        if (outPoint <= inPoint) {
          if (knownDur !== undefined && knownDur > inPoint + 0.2) {
            outPoint = knownDur;
          } else {
            delete track.outPoint;
            outPoint = -1;
          }
        }
        if (outPoint > inPoint) {
          track.outPoint = roundTime(outPoint);
        }
      }
    } else if (track.kind === 'overlay') {
      if (isMissingNumber(track.startAt) || (track.startAt as number) < 0) {
        track.startAt = 0;
        warnings.push(`Filled missing start time for track ${trackNum}`);
      }
      if (isMissingNumber(track.duration) || (track.duration as number) <= 0) {
        track.duration = 2.5;
        warnings.push(`Filled missing duration for track ${trackNum}`);
      }
      if (isMissingNumber(track.scale)) {
        track.scale = 0.25;
      }
      if (isMissingNumber(track.opacity)) {
        track.opacity = 1;
      }
    } else if (track.kind === 'mg') {
      if (isMissingNumber(track.startAt) || (track.startAt as number) < 0) {
        track.startAt = roundTime(runningTimelineSec);
        warnings.push(`Filled missing start time for track ${trackNum}`);
      }
      if (isMissingNumber(track.duration) || (track.duration as number) <= 0) {
        track.duration = 2.5;
        warnings.push(`Filled missing duration for track ${trackNum}`);
      } else if ((track.duration as number) > 5) {
        track.duration = 5;
        warnings.push(`Clamped MG duration for track ${trackNum} to 5s`);
      }
      runningTimelineSec = (track.startAt as number) + (track.duration as number);
    }

    return track;
  });

  // Proportionally scale video/image clip trims to align with audio/target timing when requested
  if (options?.adjustToAudioTiming && videoTrackCount > 0) {
    const mgDurTotal = mappedTracks.reduce<number>((sum, t) => {
      if (isRecord(t) && t.kind === 'mg' && typeof t.duration === 'number') {
        return sum + t.duration;
      }
      return sum;
    }, 0);

    const visualBudget = Math.max(0.5, totalForSlot - mgDurTotal);
    const videoIndices: number[] = [];
    let currentVisualSum = 0;

    mappedTracks.forEach((t, idx) => {
      if (!isRecord(t) || t.kind !== 'video') return;
      videoIndices.push(idx);
      const spd = typeof t.speed === 'number' && t.speed > 0 ? t.speed : 1;
      const inP = typeof t.inPoint === 'number' ? t.inPoint : 0;
      const outP = typeof t.outPoint === 'number' ? t.outPoint : inP + 1;
      currentVisualSum += Math.max(0.1, (outP - inP) / spd);
    });

    if (
      videoIndices.length > 0 &&
      currentVisualSum > 0 &&
      Math.abs(currentVisualSum - visualBudget) > 0.75
    ) {
      const ratio = visualBudget / currentVisualSum;
      let allocated = 0;
      const desiredTimelineDurs: number[] = [];
      const maxTimelineCaps: number[] = [];

      for (const idx of videoIndices) {
        const t = mappedTracks[idx] as Record<string, unknown>;
        const mediaId = typeof t.mediaId === 'string' ? t.mediaId.trim() : '';
        const meta = mediaId ? mediaMeta[mediaId] : undefined;
        const isImageStill = meta?.kind === 'image';
        const spd = typeof t.speed === 'number' && t.speed > 0 ? t.speed : 1;
        const inP = typeof t.inPoint === 'number' ? t.inPoint : 0;
        const outP = typeof t.outPoint === 'number' ? t.outPoint : inP + 1;
        const curDur = Math.max(0.1, (outP - inP) / spd);

        const maxDur =
          !isImageStill &&
          meta &&
          typeof meta.duration === 'number' &&
          Number.isFinite(meta.duration) &&
          meta.duration > 0
            ? meta.duration / spd
            : MAX_TIMELINE_SECONDS;

        const targetClipDur = clampNumber(curDur * ratio, 0.5, maxDur);
        desiredTimelineDurs.push(targetClipDur);
        maxTimelineCaps.push(maxDur);
        allocated += targetClipDur;
      }

      // If video source caps left unallocated time and flexible tracks (e.g. images) remain, distribute proportionally
      let remaining = visualBudget - allocated;
      if (remaining > 0.5) {
        const flexibleIndices = desiredTimelineDurs
          .map((dur, i) => ({ i, headroom: Math.max(0, maxTimelineCaps[i] - dur) }))
          .filter((x) => x.headroom > 0.1);
        const totalHeadroom = flexibleIndices.reduce((s, x) => s + x.headroom, 0);
        if (totalHeadroom > 0) {
          for (const item of flexibleIndices) {
            const add = Math.min(
              item.headroom,
              (item.headroom / totalHeadroom) * remaining
            );
            desiredTimelineDurs[item.i] += add;
          }
          remaining = Math.max(0, remaining - totalHeadroom);
        }
      }

      videoIndices.forEach((trackIdx, pos) => {
        const t = mappedTracks[trackIdx] as Record<string, unknown>;
        const mediaId = typeof t.mediaId === 'string' ? t.mediaId.trim() : '';
        const meta = mediaId ? mediaMeta[mediaId] : undefined;
        const isImageStill = meta?.kind === 'image';
        const knownDur =
          !isImageStill &&
          meta &&
          typeof meta.duration === 'number' &&
          Number.isFinite(meta.duration) &&
          meta.duration > 0
            ? meta.duration
            : undefined;
        const spd = typeof t.speed === 'number' && t.speed > 0 ? t.speed : 1;
        const neededSourceSpan = desiredTimelineDurs[pos] * spd;

        let inP = typeof t.inPoint === 'number' ? t.inPoint : 0;
        let outP = inP + neededSourceSpan;
        if (knownDur !== undefined && outP > knownDur) {
          outP = knownDur;
          inP = Math.max(0, knownDur - neededSourceSpan);
        }
        t.inPoint = roundTime(inP);
        t.outPoint = roundTime(Math.max(inP + 0.1, outP));
      });

      // Recompute sequential startAt across visual & MG tracks sorted by original startAt
      const sequentialIndices = mappedTracks
        .map((t, idx) => ({
          idx,
          origStart: isRecord(t) && typeof t.startAt === 'number' ? t.startAt : idx,
          isSeq: isRecord(t) && (t.kind === 'video' || t.kind === 'mg'),
        }))
        .filter((x) => x.isSeq)
        .sort((a, b) => a.origStart - b.origStart);

      let cursor = 0;
      for (const item of sequentialIndices) {
        const t = mappedTracks[item.idx] as Record<string, unknown>;
        t.startAt = roundTime(cursor);
        if (t.kind === 'video') {
          const spd = typeof t.speed === 'number' && t.speed > 0 ? t.speed : 1;
          const dur = Math.max(
            0.1,
            ((t.outPoint as number) - (t.inPoint as number)) / spd
          );
          cursor += dur;
        } else if (t.kind === 'mg') {
          cursor += typeof t.duration === 'number' ? t.duration : 2.5;
        }
      }

      warnings.push(
        `Adjusted clip trim allocations proportionally to fit ${roundTime(totalForSlot)}s audio timing.`
      );
    }
  }

  nextSpec.tracks = mappedTracks;
  return { rawSpec: nextSpec, warnings };
}

export function normalizeEditSpec(raw: unknown): NormalizeEditSpecResult {
  const warnings: string[] = [];
  let parsedInput: unknown = raw;

  if (typeof raw === 'string') {
    try {
      parsedInput = JSON.parse(raw) as unknown;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Invalid JSON string';
      return { ok: false, errors: [`Failed to parse EditSpec JSON: ${message}`] };
    }
  }

  if (!isRecord(parsedInput)) {
    return { ok: false, errors: ['EditSpec must be a JSON object.'] };
  }

  const candidate: Record<string, unknown> = { ...parsedInput };
  stripNullOptionalKeys(candidate, ['colorGrade', 'captions']);

  if (candidate.v === undefined) {
    candidate.v = EDIT_SPEC_VERSION;
    warnings.push('Missing "v" field; defaulted to 2.');
  }

  if (candidate.fps === undefined) {
    candidate.fps = EDIT_SPEC_FPS;
    warnings.push('Missing "fps" field; defaulted to 30.');
  } else if (typeof candidate.fps === 'number' && candidate.fps !== EDIT_SPEC_FPS) {
    warnings.push(`fps (${candidate.fps}) normalized to ${EDIT_SPEC_FPS}.`);
    candidate.fps = EDIT_SPEC_FPS;
  }

  if (typeof candidate.colorGrade === 'string') {
    const trimmed = candidate.colorGrade.trim().toLowerCase();
    if (!isKnownColorGrade(trimmed)) {
      warnings.push(
        `Unknown top-level colorGrade "${candidate.colorGrade}"; defaulted to "none".`
      );
      candidate.colorGrade = 'none';
    } else {
      candidate.colorGrade = trimmed;
    }
  }

  if (Array.isArray(candidate.captions)) {
    candidate.captions = candidate.captions
      .filter((entry): entry is Record<string, unknown> => isRecord(entry))
      .map((entry) => {
        const next: Record<string, unknown> = { ...entry };
        if (typeof next.position === 'string') {
          const pos = next.position.trim().toLowerCase();
          next.position = pos === 'center' ? 'center' : 'bottom';
        } else if (next.position === undefined || next.position === null) {
          next.position = 'bottom';
        }
        return next;
      });
  }

  if (Array.isArray(candidate.tracks)) {
    candidate.tracks = candidate.tracks.map((rawTrack, index) => {
      if (!isRecord(rawTrack)) return rawTrack;
      const track: Record<string, unknown> = { ...rawTrack };
      stripNullOptionalKeys(track, [
        'mediaId',
        'inPoint',
        'outPoint',
        'volume',
        'speed',
        'colorGrade',
        'fit',
        'fadeIn',
        'fadeOut',
        'loop',
        'duration',
        'x',
        'y',
        'scale',
        'opacity',
        'shadow',
        'border',
        'specJson',
      ]);
      const kind = track.kind;

      if (kind === 'video') {
        if (typeof track.volume === 'number' && Number.isFinite(track.volume)) {
          track.volume = clampWithWarning(
            track.volume,
            0,
            2,
            `tracks[${index}].volume`,
            warnings
          );
        }
        if (typeof track.speed === 'number' && Number.isFinite(track.speed)) {
          track.speed = clampWithWarning(
            track.speed,
            0.5,
            2,
            `tracks[${index}].speed`,
            warnings
          );
        }
        if (typeof track.colorGrade === 'string') {
          const normalizedGrade = track.colorGrade.trim().toLowerCase();
          if (normalizedGrade && !isKnownColorGrade(normalizedGrade)) {
            warnings.push(
              `tracks[${index}].colorGrade "${track.colorGrade}" is not a built-in preset; keeping custom value or ignoring during render.`
            );
          }
          track.colorGrade = normalizedGrade;
        }
        if (typeof track.fit === 'string') {
          const normalizedFit = track.fit.trim().toLowerCase();
          if (!isKnownVideoFit(normalizedFit)) {
            warnings.push(
              `tracks[${index}].fit "${track.fit}" is unknown; defaulted to "cover".`
            );
            track.fit = 'cover';
          } else {
            track.fit = normalizedFit;
          }
        }
      } else if (kind === 'audio') {
        if (track.inPoint === undefined) {
          track.inPoint = 0;
          warnings.push(`tracks[${index}].inPoint defaulted to 0.`);
        }
        if (track.volume === undefined) {
          track.volume = 1;
          warnings.push(`tracks[${index}].volume defaulted to 1.`);
        } else if (typeof track.volume === 'number' && Number.isFinite(track.volume)) {
          track.volume = clampWithWarning(
            track.volume,
            0,
            2,
            `tracks[${index}].volume`,
            warnings
          );
        }
      } else if (kind === 'overlay') {
        if (track.x === undefined) {
          track.x = 'center';
          warnings.push(`tracks[${index}].x defaulted to "center".`);
        }
        if (track.y === undefined) {
          track.y = 'center';
          warnings.push(`tracks[${index}].y defaulted to "center".`);
        }
        if (typeof track.scale === 'number' && Number.isFinite(track.scale)) {
          track.scale = clampWithWarning(
            track.scale,
            0.1,
            1,
            `tracks[${index}].scale`,
            warnings
          );
        }
        if (typeof track.opacity === 'number' && Number.isFinite(track.opacity)) {
          track.opacity = clampWithWarning(
            track.opacity,
            0,
            1,
            `tracks[${index}].opacity`,
            warnings
          );
        }
      }

      return track;
    });
  }

  const result = EditSpecSchema.safeParse(candidate);
  if (!result.success) {
    const errors = result.error.issues.map((issue) => {
      const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
      return `${path}: ${issue.message}`;
    });
    return { ok: false, errors };
  }

  const spec = result.data;

  const avCount = spec.tracks.filter(
    (t) => t.kind === 'video' || t.kind === 'audio'
  ).length;
  if (avCount > MAX_AV_TRACKS) {
    return {
      ok: false,
      errors: [
        `Too many video/audio tracks (${avCount}). Maximum allowed is ${MAX_AV_TRACKS}.`,
      ],
    };
  }

  const videoTracks = spec.tracks.filter(
    (t): t is VideoTrack => t.kind === 'video'
  );
  const mgTracks = spec.tracks.filter((t): t is MGTrack => t.kind === 'mg');
  if (videoTracks.length === 0 && mgTracks.length === 0) {
    warnings.push('No VideoTrack present; compositor will generate a black base canvas.');
  }

  return { ok: true, spec, warnings };
}

