import type { DocType, Entity } from "@snaprevive/shared";

export interface IndexedShot {
  id: string;
  title: string;
  summary: string;
  docType: DocType;
  contentTime: string | null;
  location: string | null;
  entities: Entity[];
  tags: string[];
  ocrText: string;
  embedding: number[];
  capturedAt: string;
}
