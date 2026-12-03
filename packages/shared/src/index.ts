export const DOC_TYPES = [
  "聊天记录",
  "通知公告",
  "网页文章",
  "海报活动",
  "订单支付",
  "凭证票据",
  "证件信息",
  "其他",
] as const;

export type DocType = (typeof DOC_TYPES)[number];

export const DEFAULT_DOC_TYPE: DocType = "其他";

export function normalizeDocType(value: unknown): DocType {
  return typeof value === "string" && (DOC_TYPES as readonly string[]).includes(value)
    ? (value as DocType)
    : DEFAULT_DOC_TYPE;
}

export type ShotStatus = "pending" | "processing" | "done" | "failed";

export interface Entity {
  type: string;
  value: string;
  bbox?: [number, number, number, number];
}

export interface Shot {
  id: string;
  sessionId: string;
  filename: string;
  width: number;
  height: number;
  phash: string;
  dupCount: number;
  title: string;
  summary: string;
  docType: DocType;
  contentTime: string | null;
  location: string | null;
  entities: Entity[];
  tags: string[];
  ocrText: string;
  status: ShotStatus;
  error: string | null;
  capturedAt: string;
  isFavorited: boolean;
  folderId: string | null;
}

export interface Folder {
  id: string;
  sessionId: string;
  name: string;
  createdAt: string;
}

/** PATCH /api/shots/:id 可更新的字段（全部可选） */
export interface ShotPatch {
  title?: string;
  tags?: string[];
  docType?: DocType;
  isFavorited?: boolean;
  folderId?: string | null;
}

export interface SearchHit {
  id: string;
  score: number;
  reason: string;
  highlights: string[];
}

export type SearchMode = "hybrid" | "lexical" | "preset";

export interface SearchResponse {
  results: SearchHit[];
  degraded: boolean;
  mode: SearchMode;
}

export const DOC_TYPE_KEYWORDS: Record<DocType, string[]> = {
  聊天记录: ["聊天", "群", "微信", "消息", "对话"],
  通知公告: ["通知", "公告", "提醒", "截止", "缴费"],
  网页文章: ["文章", "网页", "教程", "攻略", "阅读"],
  海报活动: ["海报", "活动", "报名", "讲座", "演出", "预约"],
  订单支付: ["订单", "支付", "付款", "快递", "物流", "酒店", "机票"],
  凭证票据: ["发票", "报销", "收据", "凭证", "小票"],
  证件信息: ["证件", "身份证", "护照", "驾照", "银行卡"],
  其他: [],
};

export const DUPLICATE_HAMMING_THRESHOLD = 5;
