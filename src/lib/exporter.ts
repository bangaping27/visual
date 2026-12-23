import { toPng } from "html-to-image";
import { ArrayBufferTarget, Muxer } from "mp4-muxer";
import { ExportResolution } from "./types";

export interface VideoExportOptions {
  containerEl: HTMLElement;
  durationSec: number;
  resolution: ExportResolution;
  fps?: number;
  onProgressFrame: (progress: number) => Promise<void> | void;
  onExportProgress: (pct: number, statusLabel: string) => void;
  signal: AbortSignal;
}

export function getResolutionDimensions(res: ExportResolution): {
  width: number;
  height: number;
} {
  return res === "1080x1920"
    ? { width: 1080, height: 1920 }
    : { width: 720, height: 1280 };
}

export async function exportSnapshotPng(
  containerEl: HTMLElement,
  filename: string
): Promise<void> {
  const dataUrl = await toPng(containerEl, {
    pixelRatio: 2,
    cacheBust: true,
  });
  triggerDownload(dataUrl, filename);
}

function triggerDownload(url: string, filename: string): void {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  triggerDownload(url, filename);
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

function compositeCanvasesToFrame(
  containerEl: HTMLElement,
  targetCtx: CanvasRenderingContext2D,
  targetWidth: number,
  targetHeight: number,
  bgFallback: string
): void {
  targetCtx.fillStyle = bgFallback;
  targetCtx.fillRect(0, 0, targetWidth, targetHeight);

  const mapFilter = containerEl.dataset.hudMapFilter ?? "none";
  const mapTint = containerEl.dataset.hudMapTint ?? "transparent";

  // Draw all canvases inside containerEl in DOM order (MapLibre WebGL canvas, then particle canvas, etc.)
  const canvases = containerEl.querySelectorAll("canvas");
  canvases.forEach((canvas, idx) => {
    if (canvas.width === 0 || canvas.height === 0) return;
    // Skip minimap canvas if it has data-minimap="true" so we draw it at its positioned rect
    if (canvas.dataset.minimap === "true") {
      const parentRect = containerEl.getBoundingClientRect();
      const rect = canvas.getBoundingClientRect();
      if (parentRect.width > 0 && parentRect.height > 0) {
        const dx = ((rect.left - parentRect.left) / parentRect.width) * targetWidth;
        const dy = ((rect.top - parentRect.top) / parentRect.height) * targetHeight;
        const dw = (rect.width / parentRect.width) * targetWidth;
        const dh = (rect.height / parentRect.height) * targetHeight;
        targetCtx.save();
        targetCtx.beginPath();
        targetCtx.roundRect(dx, dy, dw, dh, 12);
        targetCtx.clip();
        targetCtx.drawImage(canvas, dx, dy, dw, dh);
        targetCtx.restore();
      }
      return;
    }
    try {
      targetCtx.save();
      if (idx === 0 && mapFilter !== "none") {
        targetCtx.filter = mapFilter;
      }
      targetCtx.drawImage(canvas, 0, 0, targetWidth, targetHeight);
      targetCtx.restore();

      if (idx === 0 && mapTint !== "transparent") {
        targetCtx.fillStyle = mapTint;
        targetCtx.fillRect(0, 0, targetWidth, targetHeight);
      }
    } catch {
      // Ignore tainted canvas if a style resource lacked CORS headers
    }
  });
}

function loadAvatarImage(src: string): Promise<HTMLImageElement | null> {
  if (!src) return Promise.resolve(null);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawCircularAvatar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  radius: number,
  ringColor: string,
  bgColor: string,
  textColor: string,
  initials: string,
  avatarImg: HTMLImageElement | null,
  lineWidth: number
): void {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.fillStyle = bgColor;
  ctx.fill();
  ctx.clip();

  if (avatarImg) {
    ctx.drawImage(avatarImg, cx - radius, cy - radius, radius * 2, radius * 2);
  } else {
    ctx.fillStyle = textColor;
    ctx.font = `700 ${Math.round(radius * 0.72)}px monospace`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(initials, cx, cy);
  }
  ctx.restore();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.strokeStyle = ringColor;
  ctx.lineWidth = lineWidth;
  ctx.stroke();
  ctx.restore();
}

function drawHudOverlayOnExportCanvas(
  ctx: CanvasRenderingContext2D,
  containerEl: HTMLElement,
  width: number,
  height: number,
  avatarImg: HTMLImageElement | null
): void {
  const title = containerEl.dataset.hudTitle ?? "Perjalanan Saya";
  const dateRange = containerEl.dataset.hudDates ?? "";
  const distanceLabel = containerEl.dataset.hudDistance ?? "";
  const cityLabel = containerEl.dataset.hudCity ?? "";
  const progress = Number.parseFloat(containerEl.dataset.hudProgress ?? "0");
  const textColor = containerEl.dataset.hudText ?? "#ffffff";
  const accentColor = containerEl.dataset.hudAccent ?? "#22d3ee";
  const cardBg = containerEl.dataset.hudCardBg ?? "rgba(255,253,249,0.95)";
  const watermark = containerEl.dataset.hudWatermark ?? "";
  const authorName = containerEl.dataset.hudAuthorName ?? "Penjelajah";
  const authorHandle = containerEl.dataset.hudAuthorHandle ?? "";
  const initials = containerEl.dataset.hudInitials ?? "TV";
  const avatarBg = containerEl.dataset.hudAvatarBg ?? "#ffffff";
  const avatarText = containerEl.dataset.hudAvatarText ?? "#09090b";
  const tapeColor = containerEl.dataset.hudTape ?? "rgba(244,114,182,0.55)";
  const cardBorder = containerEl.dataset.hudCardBorder ?? "rgba(255,255,255,0.2)";
  const totalKm = containerEl.dataset.hudTotalKm ?? "0";
  const travelDays = containerEl.dataset.hudDays ?? "0";
  const citiesCount = containerEl.dataset.hudCitiesCount ?? "0";
  const farthestKm = containerEl.dataset.hudFarthestKm ?? "0";

  const bgFallback = containerEl.dataset.hudBgFallback ?? "#09090b";
  const scale = width / 720;

  // Soft top & bottom gradient scrims so map labels never clash with HUD text
  const topGrad = ctx.createLinearGradient(0, 0, 0, 220 * scale);
  topGrad.addColorStop(0, bgFallback);
  topGrad.addColorStop(0.55, `${bgFallback}cc`);
  topGrad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = topGrad;
  ctx.fillRect(0, 0, width, 220 * scale);

  const botGrad = ctx.createLinearGradient(0, height - 180 * scale, 0, height);
  botGrad.addColorStop(0, "rgba(0,0,0,0)");
  botGrad.addColorStop(0.45, `${bgFallback}cc`);
  botGrad.addColorStop(1, bgFallback);
  ctx.fillStyle = botGrad;
  ctx.fillRect(0, height - 180 * scale, width, 180 * scale);

  // Center moving avatar marker (0% - 88%)
  if (progress < 0.88) {
    const cx = width / 2;
    const cy = height / 2;
    const pulse = 0.5 + 0.5 * Math.sin(progress * Math.PI * 16);
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, (28 + pulse * 14) * scale, 0, Math.PI * 2);
    ctx.fillStyle = accentColor;
    ctx.globalAlpha = 0.22 * (1 - pulse * 0.5);
    ctx.fill();
    ctx.restore();

    drawCircularAvatar(
      ctx,
      cx,
      cy,
      24 * scale,
      accentColor,
      avatarBg,
      avatarText,
      initials,
      avatarImg,
      3 * scale
    );
  }

  // Top-left Author Row
  const topAvatarR = 20 * scale;
  const topAvatarX = 36 * scale + topAvatarR;
  const topAvatarY = 56 * scale;
  drawCircularAvatar(
    ctx,
    topAvatarX,
    topAvatarY,
    topAvatarR,
    accentColor,
    avatarBg,
    avatarText,
    initials,
    avatarImg,
    2 * scale
  );

  ctx.save();
  ctx.fillStyle = textColor;
  ctx.font = `600 ${Math.round(19 * scale)}px sans-serif`;
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(
    authorName,
    topAvatarX + topAvatarR + 12 * scale,
    authorHandle ? topAvatarY - 9 * scale : topAvatarY
  );
  if (authorHandle) {
    ctx.globalAlpha = 0.7;
    ctx.font = `400 ${Math.round(15 * scale)}px sans-serif`;
    ctx.fillText(
      authorHandle,
      topAvatarX + topAvatarR + 12 * scale,
      topAvatarY + 11 * scale
    );
  }
  ctx.restore();

  // Header Title (borderless italic serif)
  ctx.save();
  ctx.fillStyle = textColor;
  ctx.font = `italic 400 ${Math.round(40 * scale)}px Georgia, serif`;
  ctx.textAlign = "left";
  ctx.fillText(title, 36 * scale, 128 * scale, width - 72 * scale);

  // Colored dash + date
  ctx.fillStyle = accentColor;
  ctx.fillRect(36 * scale, 148 * scale, 22 * scale, 3 * scale);

  ctx.fillStyle = textColor;
  ctx.font = `500 ${Math.round(17 * scale)}px monospace`;
  ctx.globalAlpha = 0.85;
  ctx.fillText(dateRange, 68 * scale, 154 * scale);
  ctx.restore();

  // Temporary tilted Polaroid city sticker with tape
  if (cityLabel) {
    ctx.save();
    ctx.translate(150 * scale, 215 * scale);
    ctx.rotate(-0.035);
    ctx.font = `italic 400 ${Math.round(24 * scale)}px Georgia, serif`;
    const metrics = ctx.measureText(cityLabel);
    const padX = 28 * scale;
    const boxW = metrics.width + padX * 2;
    const boxH = 48 * scale;
    ctx.shadowColor = "rgba(0,0,0,0.18)";
    ctx.shadowBlur = 12 * scale;
    ctx.fillStyle = cardBg;
    ctx.fillRect(-boxW / 2, -boxH / 2, boxW, boxH);
    ctx.shadowBlur = 0;

    // Tape strip at top center
    ctx.fillStyle = tapeColor;
    ctx.fillRect(-26 * scale, -boxH / 2 - 7 * scale, 52 * scale, 14 * scale);

    ctx.fillStyle = textColor;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(cityLabel, 0, 0);
    ctx.restore();
  }

  // Outro Final Summary Card (88% - 100%)
  if (progress >= 0.88) {
    const cardX = 36 * scale;
    const cardY = 196 * scale;
    const cardW = width - 72 * scale;
    const cardH = 230 * scale;

    ctx.save();
    ctx.shadowColor = "rgba(0,0,0,0.18)";
    ctx.shadowBlur = 24 * scale;
    ctx.fillStyle = cardBg;
    ctx.strokeStyle = cardBorder;
    ctx.lineWidth = 1.5 * scale;
    ctx.beginPath();
    ctx.roundRect(cardX, cardY, cardW, cardH, 24 * scale);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.stroke();

    ctx.fillStyle = textColor;
    ctx.globalAlpha = 0.75;
    ctx.font = `500 ${Math.round(14 * scale)}px monospace`;
    ctx.textAlign = "left";
    ctx.fillText("RINGKASAN PERJALANAN", cardX + 28 * scale, cardY + 38 * scale);

    const col1X = cardX + 28 * scale;
    const col2X = cardX + cardW / 2 + 12 * scale;
    const row1Y = cardY + 96 * scale;
    const row2Y = cardY + 174 * scale;

    const stats: Array<{ val: string; label: string; x: number; y: number }> = [
      { val: `${totalKm} km`, label: "Total Jarak", x: col1X, y: row1Y },
      { val: `${travelDays} hari`, label: "Hari Aktif", x: col2X, y: row1Y },
      { val: `${citiesCount} kota`, label: "Kota Terdeteksi", x: col1X, y: row2Y },
      { val: `${farthestKm} km`, label: "Titik Terjauh", x: col2X, y: row2Y },
    ];

    for (const s of stats) {
      ctx.globalAlpha = 1;
      ctx.fillStyle = textColor;
      ctx.font = `700 ${Math.round(28 * scale)}px monospace`;
      ctx.fillText(s.val, s.x, s.y);

      ctx.globalAlpha = 0.7;
      ctx.font = `400 ${Math.round(15 * scale)}px sans-serif`;
      ctx.fillText(s.label, s.x, s.y + 24 * scale);
    }
    ctx.restore();
  }

  // Borderless bottom distance counter + dotted progress bar
  const barY = height - 64 * scale;
  ctx.save();
  ctx.fillStyle = textColor;
  ctx.font = `600 ${Math.round(34 * scale)}px Georgia, serif`;
  ctx.textAlign = "left";
  ctx.fillText(distanceLabel, 36 * scale, barY - 18 * scale);

  const dots = 20;
  const startX = 36 * scale;
  const spanW = width - 72 * scale;
  for (let i = 0; i < dots; i++) {
    const cx = startX + (i / (dots - 1)) * spanW;
    const filled = progress >= (i + 1) / dots - 0.025;
    ctx.beginPath();
    ctx.arc(cx, barY + 8 * scale, 3 * scale, 0, Math.PI * 2);
    ctx.fillStyle = filled ? accentColor : "rgba(128,128,128,0.35)";
    ctx.fill();
  }

  if (watermark) {
    ctx.font = `400 ${Math.round(13 * scale)}px monospace`;
    const wmWidth = ctx.measureText(watermark).width + 24 * scale;
    const wmHeight = 26 * scale;
    const wmX = width - wmWidth - 28 * scale;
    const wmY = 28 * scale;
    ctx.fillStyle = cardBg;
    ctx.beginPath();
    ctx.roundRect(wmX, wmY, wmWidth, wmHeight, 999);
    ctx.fill();

    ctx.fillStyle = textColor;
    ctx.globalAlpha = 0.8;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(watermark, wmX + wmWidth / 2, wmY + wmHeight / 2);
  }
  ctx.restore();
}

export function supportsWebCodecsMp4(): boolean {
  return (
    typeof window !== "undefined" &&
    typeof VideoEncoder !== "undefined" &&
    typeof VideoFrame !== "undefined"
  );
}

export async function exportStoryVideo(options: VideoExportOptions): Promise<void> {
  const {
    containerEl,
    durationSec,
    resolution,
    fps = 30,
    onProgressFrame,
    onExportProgress,
    signal,
  } = options;

  const { width, height } = getResolutionDimensions(resolution);
  const totalFrames = Math.round(durationSec * fps);
  const offscreen = document.createElement("canvas");
  offscreen.width = width;
  offscreen.height = height;
  const ctx = offscreen.getContext("2d");
  if (!ctx) {
    throw new Error("Gagal membuat canvas context 2D untuk ekspor.");
  }

  const bgFallback = containerEl.dataset.hudBgFallback ?? "#09090b";
  const avatarImg = await loadAvatarImage(containerEl.dataset.hudAvatar ?? "");

  if (supportsWebCodecsMp4()) {
    try {
      await exportWithWebCodecsMp4({
        offscreen,
        ctx,
        containerEl,
        width,
        height,
        fps,
        totalFrames,
        bgFallback,
        avatarImg,
        onProgressFrame,
        onExportProgress,
        signal,
      });
      return;
    } catch (err) {
      if (signal.aborted) throw err;
      // Fallback to MediaRecorder WebM if H.264 codec profile is unavailable
    }
  }

  await exportWithMediaRecorderWebM({
    offscreen,
    ctx,
    containerEl,
    width,
    height,
    fps,
    totalFrames,
    bgFallback,
    avatarImg,
    onProgressFrame,
    onExportProgress,
    signal,
  });
}

interface InternalExportArgs {
  offscreen: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  containerEl: HTMLElement;
  width: number;
  height: number;
  fps: number;
  totalFrames: number;
  bgFallback: string;
  avatarImg: HTMLImageElement | null;
  onProgressFrame: (progress: number) => Promise<void> | void;
  onExportProgress: (pct: number, statusLabel: string) => void;
  signal: AbortSignal;
}

async function exportWithWebCodecsMp4(args: InternalExportArgs): Promise<void> {
  const {
    offscreen,
    ctx,
    containerEl,
    width,
    height,
    fps,
    totalFrames,
    bgFallback,
    avatarImg,
    onProgressFrame,
    onExportProgress,
    signal,
  } = args;

  const target = new ArrayBufferTarget();
  const muxer = new Muxer({
    target,
    video: {
      codec: "avc",
      width,
      height,
    },
    fastStart: "in-memory",
  });

  let encoderError: Error | null = null;
  const encoder = new VideoEncoder({
    output: (chunk, meta) => {
      muxer.addVideoChunk(chunk, meta);
    },
    error: (err) => {
      encoderError = err instanceof Error ? err : new Error(String(err));
    },
  });

  const codecConfig: VideoEncoderConfig = {
    codec: "avc1.4d002a", // H.264 Main Profile Level 4.2
    width,
    height,
    bitrate: width >= 1080 ? 6_000_000 : 3_500_000,
    framerate: fps,
  };

  const support = await VideoEncoder.isConfigSupported(codecConfig);
  if (!support.supported) {
    throw new Error("H.264 WebCodecs not supported on this device");
  }

  encoder.configure(codecConfig);

  const frameDurationUs = Math.round(1_000_000 / fps);

  for (let i = 0; i < totalFrames; i++) {
    if (signal.aborted) {
      encoder.close();
      throw new DOMException("Export dibatalkan", "AbortError");
    }
    if (encoderError) throw encoderError;

    const progress = totalFrames > 1 ? i / (totalFrames - 1) : 1;
    await onProgressFrame(progress);
    // Allow MapLibre a micro-tick to render updated camera & line source
    await new Promise((r) => requestAnimationFrame(() => r(undefined)));

    compositeCanvasesToFrame(containerEl, ctx, width, height, bgFallback);
    drawHudOverlayOnExportCanvas(ctx, containerEl, width, height, avatarImg);

    const timestampUs = i * frameDurationUs;
    const frame = new VideoFrame(offscreen, {
      timestamp: timestampUs,
      duration: frameDurationUs,
    });
    encoder.encode(frame, { keyFrame: i % (fps * 2) === 0 });
    frame.close();

    onExportProgress(
      Math.round(((i + 1) / totalFrames) * 95),
      `Merender MP4 (${i + 1}/${totalFrames} frame)...`
    );
  }

  onExportProgress(97, "Menyusun kontainer MP4...");
  await encoder.flush();
  encoder.close();
  muxer.finalize();

  const blob = new Blob([target.buffer], { type: "video/mp4" });
  onExportProgress(100, "Selesai!");
  downloadBlob(blob, `timeline-story-${width}x${height}.mp4`);
}

async function exportWithMediaRecorderWebM(args: InternalExportArgs): Promise<void> {
  const {
    offscreen,
    ctx,
    containerEl,
    width,
    height,
    fps,
    totalFrames,
    bgFallback,
    avatarImg,
    onProgressFrame,
    onExportProgress,
    signal,
  } = args;

  const mimeType = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
    ? "video/webm;codecs=vp9"
    : "video/webm";

  const stream = offscreen.captureStream(fps);
  const recorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: width >= 1080 ? 5_000_000 : 3_000_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  const stopped = new Promise<Blob>((resolve) => {
    recorder.onstop = () => {
      resolve(new Blob(chunks, { type: mimeType }));
    };
  });

  recorder.start(250);
  const frameDelayMs = Math.round(1000 / fps);

  for (let i = 0; i < totalFrames; i++) {
    if (signal.aborted) {
      recorder.stop();
      throw new DOMException("Export dibatalkan", "AbortError");
    }

    const progress = totalFrames > 1 ? i / (totalFrames - 1) : 1;
    await onProgressFrame(progress);
    await new Promise((r) => setTimeout(r, frameDelayMs));

    compositeCanvasesToFrame(containerEl, ctx, width, height, bgFallback);
    drawHudOverlayOnExportCanvas(ctx, containerEl, width, height, avatarImg);

    onExportProgress(
      Math.round(((i + 1) / totalFrames) * 95),
      `Merekam WebM (${i + 1}/${totalFrames} frame)...`
    );
  }

  recorder.stop();
  const blob = await stopped;
  onExportProgress(100, "Selesai!");
  downloadBlob(blob, `timeline-story-${width}x${height}.webm`);
}
