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
  /** 用户手动加入的待办状态 */
  todoStatus: "open" | "done" | null;
}

/** 会话内截图统计（不随分页变化，用于导航与概览展示） */
export interface ShotCounts {
  total: number;
  favorites: number;
  unfiled: number;
  byFolder: Record<string, number>;
  byDocType: Record<string, number>;
  byTag: Record<string, number>;
  /** 用户自定义标签库（可能还没有任何截图使用，计数为 0） */
  customTags: string[];
  pending: number;
  failed: number;
  done: number;
  todo: number;
  openTodos: number;
}

/** GET /api/shots 分页响应 */
export interface ShotListResponse {
  shots: Shot[];
  nextCursor: string | null;
  counts: ShotCounts;
}

export interface TripDay {
  date: string;
  shots: Shot[];
}

/** 按地点与时间自动聚合出的一段行程 */
export interface Trip {
  key: string;
  location: string;
  name: string;
  startDate: string;
  endDate: string;
  shots: Shot[];
  days: TripDay[];
}

/** GET /api/timeline：即将到期 + 自动行程 + 手动待办 */
export interface TimelineResponse {
  due: Shot[];
  trips: Trip[];
  todos: Shot[];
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
  todoStatus?: "open" | "done" | null;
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
  total: number;
  hasMore: boolean;
  degraded: boolean;
  mode: SearchMode;
  /** 一句话答案；没有可依据的答案时为 null */
  answer: string | null;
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
