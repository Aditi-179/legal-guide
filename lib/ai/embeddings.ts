import { pipeline, FeatureExtractionPipeline } from "@xenova/transformers";

let extractor: FeatureExtractionPipeline | null = null;

export async function getEmbedding(text: string): Promise<number[]> {
  if (!extractor) {
    console.log("Loading embedding model (all-mpnet-base-v2)...");
    extractor = await pipeline("feature-extraction", "Xenova/all-mpnet-base-v2");
    console.log("Embedding model loaded.");
  }

  const output = await extractor(text, { pooling: "mean", normalize: true });
  return Array.from(output.data as Float32Array);
}
