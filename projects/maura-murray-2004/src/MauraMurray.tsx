import React from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import wordsData from "../public/words.json";
import propsData from "../data/props.json";

export interface WordTiming {
  word: string;
  start: number;
  end: number;
  probability?: number;
  segment?: number;
}

export interface WordsPayload {
  audio: string;
  language: string;
  duration: number;
  words: WordTiming[];
}

export interface BeatMetaTile {
  label: string;
  value: string;
}

export interface BeatMotion {
  preset: "archivalKenBurns" | "clippingReveal" | "evidencePulse";
  zoomStart?: number;
  zoomEnd?: number;
  panX?: number;
  panY?: number;
  highlightStartOffset?: number;
  sweepFrames?: number;
}

export interface BeatSpec {
  id: string;
  startFrame: number;
  endFrame: number;
  type: "atmosphere_img" | "archival_img" | "newspaper_card";
  asset?: string;
  source?: string;
  headline?: string;
  quote?: string;
  highlightPhrase?: string;
  stampText?: string;
  captionOverlay?: string;
  revealCueText?: string;
  revealFrame?: number;
  metaTiles?: BeatMetaTile[];
  motion: BeatMotion;
}

export interface CaseProps {
  project: string;
  caseHeader: string;
  fps: number;
  durationFrames: number;
  audioFile: string;
  wordsFile: string;
  captionDictionary: Record<string, string>;
  beats: BeatSpec[];
}

const payload = wordsData as WordsPayload;
const caseProps = propsData as CaseProps;

const TOKENS = {
  bg: "#0F0F11",
  ink: "#E5E5E5",
  muted: "#8A8F98",
  amber: "#D4A359",
  crimson: "#9E2A2B",
  cardBg: "rgba(20, 20, 24, 0.96)",
  tileBg: "rgba(15, 15, 17, 0.92)",
};

const DICTIONARY_ENTRIES = Object.entries(caseProps.captionDictionary || {}).sort(
  (a, b) => b[0].length - a[0].length
);

function sanitizeToken(raw: string): string {
  let token = raw.replace(/\s+/g, " ").trim();
  const upper = token.toUpperCase();
  for (const [key, value] of DICTIONARY_ENTRIES) {
    if (upper === key.toUpperCase()) {
      return value;
    }
  }
  return token;
}

function buildSanitizedWords(words: WordTiming[]): WordTiming[] {
  const result: WordTiming[] = [];
  for (let i = 0; i < words.length; i++) {
    const cur = words[i];
    const next = words[i + 1];
    if (
      cur.word.trim().toLowerCase() === "self" &&
      next &&
      next.word.trim().toLowerCase() === "-service"
    ) {
      result.push({ ...cur, word: "cell" });
      result.push({ ...next, word: "service" });
      i++;
      continue;
    }
    result.push({
      ...cur,
      word: sanitizeToken(cur.word),
    });
  }
  return result;
}

const SANITIZED_WORDS = buildSanitizedWords(payload.words || []);

const KaraokeCaptions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const currentSec = frame / fps;

  const activeIdx = SANITIZED_WORDS.findIndex(
    (w) => currentSec >= w.start - 0.04 && currentSec <= w.end + 0.18
  );

  let anchorIdx = activeIdx;
  if (anchorIdx === -1) {
    for (let i = SANITIZED_WORDS.length - 1; i >= 0; i--) {
      if (SANITIZED_WORDS[i].start <= currentSec) {
        anchorIdx = i;
        break;
      }
    }
  }
  if (anchorIdx === -1) return null;

  const windowStart = Math.floor(anchorIdx / 5) * 5;
  const chunk = SANITIZED_WORDS.slice(windowStart, windowStart + 5);
  const lastInChunk = chunk[chunk.length - 1];
  if (!lastInChunk || currentSec > lastInChunk.end + 0.85) return null;

  return (
    <div
      style={{
        position: "absolute",
        top: 1380,
        left: 72,
        right: 72,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "10px 14px",
        padding: "16px 24px",
        backgroundColor: "rgba(15, 15, 17, 0.9)",
        border: "1px solid rgba(212, 163, 89, 0.35)",
        zIndex: 30,
      }}
    >
      {chunk.map((w, idx) => {
        const globalIdx = windowStart + idx;
        const isActive = globalIdx === anchorIdx;
        return (
          <span
            key={`${globalIdx}-${w.start}`}
            style={{
              fontSize: 36,
              fontWeight: isActive ? 800 : 600,
              color: isActive ? TOKENS.amber : TOKENS.ink,
              letterSpacing: "0.02em",
              lineHeight: 1.2,
            }}
          >
            {w.word}
          </span>
        );
      })}
    </div>
  );
};

const CaseHeader: React.FC<{ header: string; stampText?: string }> = ({
  header,
  stampText,
}) => (
  <div
    style={{
      position: "absolute",
      top: 72,
      left: 72,
      right: 72,
      display: "flex",
      justifyContent: "space-between",
      alignItems: "center",
      gap: 16,
      zIndex: 20,
    }}
  >
    <div
      style={{
        fontSize: 22,
        fontWeight: 700,
        letterSpacing: "0.14em",
        color: TOKENS.muted,
        textTransform: "uppercase",
      }}
    >
      {header}
    </div>
    {stampText ? (
      <div
        style={{
          fontSize: 20,
          fontWeight: 800,
          letterSpacing: "0.14em",
          color: TOKENS.ink,
          backgroundColor: TOKENS.crimson,
          padding: "6px 14px",
          textTransform: "uppercase",
        }}
      >
        {stampText}
      </div>
    ) : null}
  </div>
);

const MetaTiles: React.FC<{ tiles?: BeatMetaTile[] }> = ({ tiles }) => {
  if (!tiles || tiles.length === 0) return null;
  return (
    <div
      style={{
        position: "absolute",
        top: 140,
        left: 72,
        right: 72,
        display: "grid",
        gridTemplateColumns: `repeat(${tiles.length}, 1fr)`,
        gap: 14,
        zIndex: 20,
      }}
    >
      {tiles.map((t) => (
        <div
          key={`${t.label}-${t.value}`}
          style={{
            backgroundColor: TOKENS.tileBg,
            border: "1px solid rgba(229,229,229,0.14)",
            borderTop: `3px solid ${TOKENS.amber}`,
            padding: "12px 16px",
          }}
        >
          <div
            style={{
              fontSize: 16,
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: TOKENS.muted,
              textTransform: "uppercase",
            }}
          >
            {t.label}
          </div>
          <div
            style={{
              marginTop: 4,
              fontSize: 26,
              fontWeight: 800,
              color: TOKENS.ink,
            }}
          >
            {t.value}
          </div>
        </div>
      ))}
    </div>
  );
};

const BeatView: React.FC<{ beat: BeatSpec; caseHeader: string }> = ({
  beat,
  caseHeader,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const duration = Math.max(beat.endFrame - beat.startFrame, 1);

  const isOutro = beat.id === "outro_loop";
  const outroStartLocal = Math.max(duration - 120, 0);
  const pulse = isOutro
    ? 1 + 0.025 * Math.sin(((frame - outroStartLocal) / fps) * Math.PI * 2)
    : 1;

  const zoom =
    interpolate(
      frame,
      [0, duration],
      [beat.motion.zoomStart ?? 1, beat.motion.zoomEnd ?? 1],
      {
        extrapolateLeft: "clamp",
        extrapolateRight: "clamp",
        easing: Easing.inOut(Easing.cubic),
      }
    ) * pulse;

  const panX = interpolate(frame, [0, duration], [0, (beat.motion.panX ?? 0) * 12], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const panY = interpolate(frame, [0, duration], [0, (beat.motion.panY ?? 0) * 12], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const revealLocalFrame =
    typeof beat.revealFrame === "number"
      ? Math.max(0, beat.revealFrame - beat.startFrame)
      : beat.motion.highlightStartOffset ?? 14;

  const revealUnlocked =
    typeof beat.revealFrame === "number" ? frame >= revealLocalFrame : true;

  const sweepProgress = interpolate(
    frame,
    [revealLocalFrame, revealLocalFrame + (beat.motion.sweepFrames ?? 24)],
    [0, 1],
    {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
      easing: Easing.out(Easing.cubic),
    }
  );

  const cardEntry = spring({
    frame,
    fps,
    config: { damping: 22, mass: 0.85 },
  });

  const effectiveStamp =
    beat.id === "clipping_refused_help" || beat.id === "clipping_locked_car"
      ? revealUnlocked
        ? beat.stampText
        : undefined
      : beat.stampText;

  return (
    <AbsoluteFill style={{ backgroundColor: TOKENS.bg, overflow: "hidden" }}>
      <CaseHeader header={caseHeader} stampText={effectiveStamp} />
      <MetaTiles tiles={beat.metaTiles} />

      {beat.type === "newspaper_card" ? (
        <div
          style={{
            position: "absolute",
            top: 430,
            left: 72,
            right: 72,
            height: 550,
            backgroundColor: TOKENS.cardBg,
            border: "1px solid rgba(212, 163, 89, 0.45)",
            borderLeft: `6px solid ${TOKENS.amber}`,
            padding: "40px 38px",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            transform: `translateY(${interpolate(cardEntry, [0, 1], [28, 0])}px)`,
            opacity: interpolate(cardEntry, [0, 1], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            }),
          }}
        >
          <div
            style={{
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: "0.14em",
              color: TOKENS.amber,
              textTransform: "uppercase",
            }}
          >
            {beat.source}
          </div>
          <div
            style={{
              fontSize: 44,
              fontWeight: 900,
              color: TOKENS.ink,
              lineHeight: 1.12,
              textTransform: "uppercase",
            }}
          >
            {beat.headline}
          </div>
          <div
            style={{
              fontSize: 32,
              fontWeight: 500,
              color: TOKENS.ink,
              lineHeight: 1.45,
            }}
          >
            “{beat.quote}”
          </div>
          {beat.highlightPhrase ? (
            <div
              style={{
                position: "relative",
                overflow: "hidden",
                padding: "10px 16px",
                backgroundColor: "rgba(212, 163, 89, 0.14)",
                borderLeft: `4px solid ${TOKENS.amber}`,
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  width: `${sweepProgress * 100}%`,
                  backgroundColor: "rgba(212, 163, 89, 0.22)",
                }}
              />
              <span
                style={{
                  position: "relative",
                  fontSize: 24,
                  fontWeight: 700,
                  color: TOKENS.amber,
                }}
              >
                KEY ANCHOR: {beat.highlightPhrase}
              </span>
            </div>
          ) : null}
        </div>
      ) : (
        <div
          style={{
            position: "absolute",
            top: 420,
            left: 72,
            right: 72,
            height: 580,
            overflow: "hidden",
            border: "1px solid rgba(229,229,229,0.18)",
          }}
        >
          {beat.asset ? (
            <Img
              src={staticFile(beat.asset)}
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                filter:
                  beat.type === "atmosphere_img"
                    ? "grayscale(75%) contrast(1.12)"
                    : "grayscale(45%) contrast(1.08)",
                transform: `scale(${zoom}) translate3d(${panX}px, ${panY}px, 0)`,
              }}
            />
          ) : null}
        </div>
      )}

      {beat.captionOverlay ? (
        <div
          style={{
            position: "absolute",
            top: 1060,
            left: 72,
            right: 72,
            textAlign: "center",
            fontSize: 34,
            fontWeight: 800,
            color: TOKENS.amber,
            letterSpacing: "0.06em",
          }}
        >
          {beat.captionOverlay}
        </div>
      ) : null}
    </AbsoluteFill>
  );
};

export const MauraMurray: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: TOKENS.bg }}>
      <Audio src={staticFile(caseProps.audioFile)} />

      {caseProps.beats.map((beat) => (
        <Sequence
          key={beat.id}
          from={beat.startFrame}
          durationInFrames={Math.max(beat.endFrame - beat.startFrame, 1)}
        >
          <BeatView beat={beat} caseHeader={caseProps.caseHeader} />
        </Sequence>
      ))}

      <KaraokeCaptions />
    </AbsoluteFill>
  );
};
