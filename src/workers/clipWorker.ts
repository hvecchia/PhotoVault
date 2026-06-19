import { pipeline, env, RawImage } from '@xenova/transformers';

env.allowLocalModels = false;
env.useBrowserCache = true;

type InMessage =
  | { type: 'init' }
  | { type: 'index-photo'; id: string; dataUrl: string }
  | { type: 'embed-text'; reqId: number; text: string };

let extractor: Awaited<ReturnType<typeof pipeline>> | null = null;
let labelEmbeddings: Float32Array[] | null = null;

const AUTO_TAG_LABELS = [
  'outdoor nature', 'indoor room', 'food meal',
  'animals pets', 'vehicle car', 'landscape scenery',
  'beach ocean', 'mountain hills', 'city street',
  'night scene', 'people portrait', 'architecture building',
  'sports activity', 'art painting', 'technology device',
];

async function getExtractor() {
  if (!extractor) {
    extractor = await pipeline('feature-extraction', 'Xenova/clip-vit-base-patch32', {
      quantized: true,
      progress_callback: (p: unknown) => self.postMessage({ type: 'model-progress', progress: p }),
    });
    self.postMessage({ type: 'model-ready' });
  }
  return extractor;
}

async function getLabelEmbeddings(ext: ReturnType<typeof pipeline> & ((input: unknown, opts: unknown) => Promise<{ data: Float32Array }>) ) {
  if (!labelEmbeddings) {
    const results = await Promise.all(
      AUTO_TAG_LABELS.map(label =>
        (ext as any)(`a photo of ${label}`, { pooling: 'mean', normalize: true })
          .then((o: any) => new Float32Array(o.data as Float32Array))
      )
    );
    labelEmbeddings = results;
  }
  return labelEmbeddings;
}

function dotProduct(a: Float32Array, b: Float32Array): number {
  let sum = 0;
  for (let i = 0; i < a.length; i++) sum += a[i] * b[i];
  return sum;
}

self.onmessage = async (e: MessageEvent<InMessage>) => {
  const msg = e.data;
  try {
    const ext = await getExtractor();

    if (msg.type === 'init') {
      // model loaded via getExtractor() above
      return;
    }

    if (msg.type === 'index-photo') {
      const image = await RawImage.fromURL(msg.dataUrl);
      const imgOut = await (ext as any)(image, { pooling: 'mean', normalize: true });
      const imgEmb = new Float32Array(imgOut.data as Float32Array);

      // compute auto-tags from cached label embeddings
      const labEmbs = await getLabelEmbeddings(ext as any);
      const tags = AUTO_TAG_LABELS
        .filter((_, i) => dotProduct(imgEmb, labEmbs[i]) > 0.22)
        .map(l => l.split(' ')[0]);

      self.postMessage({
        type: 'photo-indexed',
        id: msg.id,
        embedding: Array.from(imgEmb),
        autoTags: tags,
      });
    }

    if (msg.type === 'embed-text') {
      const out = await (ext as any)(msg.text, { pooling: 'mean', normalize: true });
      self.postMessage({
        type: 'text-embedding',
        reqId: msg.reqId,
        embedding: Array.from(out.data as Float32Array),
      });
    }
  } catch (err) {
    self.postMessage({ type: 'error', message: String(err) });
  }
};
