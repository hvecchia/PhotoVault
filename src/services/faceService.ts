import * as faceapi from '@vladmandic/face-api';
import type { FaceDescriptor } from '../db/types';

// Load models from CDN — cached by browser after first load (~6 MB total)
const MODEL_URL = 'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1/model/';

export type FaceServiceStatus = 'idle' | 'loading' | 'ready' | 'error';

let status: FaceServiceStatus = 'idle';
let statusListeners: ((s: FaceServiceStatus) => void)[] = [];

function setStatus(s: FaceServiceStatus) {
  status = s;
  statusListeners.forEach(fn => fn(s));
}

export function onFaceServiceStatus(fn: (s: FaceServiceStatus) => void) {
  statusListeners.push(fn);
  return () => { statusListeners = statusListeners.filter(l => l !== fn); };
}

export function getFaceServiceStatus(): FaceServiceStatus {
  return status;
}

export async function loadFaceModels(): Promise<void> {
  if (status === 'ready') return;
  setStatus('loading');
  try {
    await Promise.all([
      faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL),
      faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL),
      faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL),
    ]);
    setStatus('ready');
  } catch (err) {
    console.error('[FaceAPI] Failed to load models:', err);
    setStatus('error');
    throw err;
  }
}

function loadImage(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = document.createElement('img');
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}

export async function detectFacesInPhoto(
  photoId: string,
  thumbnailDataUrl: string
): Promise<FaceDescriptor[]> {
  if (status !== 'ready') throw new Error('Models not loaded');

  const img = await loadImage(thumbnailDataUrl);
  const detections = await faceapi
    .detectAllFaces(img, new faceapi.SsdMobilenetv1Options({ minConfidence: 0.5 }))
    .withFaceLandmarks()
    .withFaceDescriptors();

  return detections.map(d => ({
    id: crypto.randomUUID(),
    photoId,
    descriptor: Array.from(d.descriptor),
    box: {
      x: d.detection.box.x,
      y: d.detection.box.y,
      width: d.detection.box.width,
      height: d.detection.box.height,
    },
  }));
}

// ─── Greedy clustering ───────────────────────────────────────────────────────

export function euclidean(a: number[], b: number[]): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += (a[i] - b[i]) ** 2;
  return Math.sqrt(sum);
}

export interface FaceCluster {
  centroid: number[];
  photoIds: string[];
  sampleDescriptors: number[][];
}

export function clusterFaceDescriptors(
  descriptors: FaceDescriptor[],
  threshold = 0.55
): FaceCluster[] {
  const clusters: (FaceCluster & { count: number })[] = [];

  for (const fd of descriptors) {
    let bestIdx = -1;
    let bestDist = Infinity;

    for (let i = 0; i < clusters.length; i++) {
      const dist = euclidean(fd.descriptor, clusters[i].centroid);
      if (dist < bestDist) { bestDist = dist; bestIdx = i; }
    }

    if (bestDist < threshold && bestIdx >= 0) {
      const c = clusters[bestIdx];
      // Online mean update
      const n = c.count;
      c.centroid = c.centroid.map((v, i) => (v * n + fd.descriptor[i]) / (n + 1));
      c.count++;
      if (!c.photoIds.includes(fd.photoId)) c.photoIds.push(fd.photoId);
      if (c.sampleDescriptors.length < 5) c.sampleDescriptors.push(fd.descriptor);
    } else {
      clusters.push({
        centroid: [...fd.descriptor],
        photoIds: [fd.photoId],
        sampleDescriptors: [fd.descriptor],
        count: 1,
      });
    }
  }

  // Only return clusters with at least 1 face (filter singletons from noise)
  return clusters;
}

// Crop a face from a thumbnail data URL using the stored bounding box
export function cropFaceFromThumbnail(
  thumbnailDataUrl: string,
  box: { x: number; y: number; width: number; height: number }
): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = document.createElement('img');
    img.onload = () => {
      try {
        const size = 96;
        const padding = Math.min(box.width * 0.3, 20);
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) { resolve(thumbnailDataUrl); return; }
        ctx.drawImage(
          img,
          box.x - padding, box.y - padding,
          box.width + padding * 2, box.height + padding * 2,
          0, 0, size, size
        );
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      } catch (err) {
        reject(err);
      }
    };
    img.onerror = () => resolve(thumbnailDataUrl);
    img.src = thumbnailDataUrl;
  });
}
