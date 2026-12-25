import type { Shot } from "@snaprevive/shared";

/** 未来时间点的语义类型：同样是 3 天后，出行/预约/截止的说法不同 */
export type UpcomingKind = "travel" | "reservation" | "deadline" | "event" | "other";

const TRAVEL_WORDS = [
  "高铁",
  "动车",
  "火车",
  "车票",
  "机票",
  "航班",
  "机场",
  "酒店",
  "民宿",
  "入住",
  "退房",
  "行程",
  "旅行",
  "旅游",
  "景点",
  "门票",
  "打车",
  "接送",
  "返程",
  "出发",
];

const RESERVATION_WORDS = ["预约", "预订", "餐厅", "晚餐", "午餐", "用餐", "取号", "就诊", "挂号"];

const DEADLINE_WORDS = ["截止", "有效期", "过期", "到期", "缴费", "报销", "申报", "交材料"];

const EVENT_WORDS = ["活动", "讲座", "演出", "展览", "报名", "会议", "面试", "考试", "开课", "上课"];

export const UPCOMING_KIND_LABEL: Record<UpcomingKind, string> = {
  travel: "出行",
  reservation: "预约",
  deadline: "截止",
  event: "活动",
  other: "提醒",
};

function matchWords(text: string): UpcomingKind | null {
  if (TRAVEL_WORDS.some((word) => text.includes(word))) return "travel";
  if (RESERVATION_WORDS.some((word) => text.includes(word))) return "reservation";
  if (DEADLINE_WORDS.some((word) => text.includes(word))) return "deadline";
  if (EVENT_WORDS.some((word) => text.includes(word))) return "event";
  return null;
}

/** 根据标题 / 分类 / 标签判断这条截图属于哪种未来节点，摘要只作为兜底 */
export function classifyUpcoming(shot: Shot): UpcomingKind {
  // 标题、分类、标签是强信号；摘要较长，容易把“报销需要行程单”误判成出行
  const strong = [shot.title, shot.docType, ...shot.tags].join(" ");
  return matchWords(strong) ?? matchWords(shot.summary) ?? "other";
}

/** 距离日期还有多少天（本地时区，今天为 0） */
export function daysUntil(date: string): number {
  const target = new Date(`${date}T00:00:00`);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((target.getTime() - today.getTime()) / 86_400_000);
}

/** 例：3 天后出行 / 明天截止 / 今天开始 / 已出发 2 天 */
export function upcomingLabel(kind: UpcomingKind, days: number): string {
  if (days < 0) {
    const passed = -days;
    switch (kind) {
      case "travel":
        return `已出发 ${passed} 天`;
      case "deadline":
        return `已过期 ${passed} 天`;
      case "event":
        return `已结束 ${passed} 天`;
      default:
        return `已过 ${passed} 天`;
    }
  }
  const when = days === 0 ? "今天" : days === 1 ? "明天" : `${days} 天后`;
  switch (kind) {
    case "travel":
      return `${when}出行`;
    case "reservation":
      return `${when}预约`;
    case "deadline":
      return `${when}截止`;
    case "event":
      return `${when}开始`;
    default:
      return when;
  }
}
