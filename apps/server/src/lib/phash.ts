import sharp from "sharp";
import { DUPLICATE_HAMMING_THRESHOLD } from "@snaprevive/shared";

const SIZE = 32;
const LOW = 8;

function buildCosTable(): number[][] {
  const table: number[][] = Array.from({ length: LOW }, () => new Array(SIZE).fill(0));
  for (let u = 0; u < LOW; u++) {
    for (let x = 0; x < SIZE; x++) {
      table[u][x] = Math.cos(((2 * x + 1) * u * Math.PI) / (2 * SIZE));
    }
  }
  return table;
}

const COS = buildCosTable();

export async function computePhash(input: Buffer): Promise<string> {
  const { data } = await sharp(input)
    .greyscale()
    .resize(SIZE, SIZE, { fit: "fill" })
    .raw()
    .toBuffer({ resolveWithObject: true });

  const pixels = Array.from(data);

  const coeff: number[] = [];
  for (let u = 0; u < LOW; u++) {
    for (let v = 0; v < LOW; v++) {
      if (u === 0 && v === 0) continue;
      let sum = 0;
      for (let x = 0; x < SIZE; x++) {
        for (let y = 0; y < SIZE; y++) {
          sum += pixels[x * SIZE + y] * COS[u][x] * COS[v][y];
        }
      }
      coeff.push(sum);
    }
  }

  const sorted = [...coeff].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];

  let bits = "";
  for (const value of coeff) bits += value > median ? "1" : "0";
  bits = bits.padEnd(64, "0");

  return BigInt(`0b${bits}`).toString(16).padStart(16, "0");
}

export function hammingDistance(a: string, b: string): number {
  let x = BigInt(`0x${a}`) ^ BigInt(`0x${b}`);
  let count = 0;
  while (x > 0n) {
    count += Number(x & 1n);
    x >>= 1n;
  }
  return count;
}

export function isDuplicate(a: string, b: string, threshold = DUPLICATE_HAMMING_THRESHOLD): boolean {
  return hammingDistance(a, b) <= threshold;
}
