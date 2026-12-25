import { config } from "dotenv";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";
import { embedTexts } from "../src/lib/embedding";
import type { ParsedShotFields } from "../src/lib/modelJson";
import { paths } from "../src/paths";
import { buildShotText } from "../src/pipeline";

config({ path: join(paths.root, ".env") });

interface RenderOptions {
  key: string;
  brand: string;
  title: string;
  subtitle?: string;
  background: string;
  accent: string;
  rows: Array<[string, string]>;
  footer?: string;
}

interface DemoItem {
  render: RenderOptions;
  fields: ParsedShotFields;
}

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

const FONT = "Microsoft YaHei, PingFang SC, Noto Sans CJK SC, sans-serif";

function renderScreenshot(options: RenderOptions): Promise<Buffer> {
  const width = 720;
  const height = 1280;
  const rows = options.rows
    .map(([label, value], index) => {
      const y = 360 + index * 118;
      return `<text x="84" y="${y}" font-size="24" fill="#8a8f98" font-family="${FONT}">${escapeXml(label)}</text>
        <text x="84" y="${y + 42}" font-size="32" font-weight="600" fill="#1c1c1e" font-family="${FONT}">${escapeXml(value)}</text>`;
    })
    .join("");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
    <rect width="${width}" height="${height}" fill="${options.background}"/>
    <text x="48" y="58" font-size="24" fill="#6b7280" font-family="${FONT}">9:41</text>
    <text x="${width - 150}" y="58" font-size="22" fill="#6b7280" font-family="${FONT}">5G  100%</text>
    <rect x="40" y="104" width="${width - 80}" height="${height - 176}" rx="30" fill="#ffffff"/>
    <rect x="40" y="104" width="${width - 80}" height="12" rx="6" fill="${options.accent}"/>
    <text x="84" y="186" font-size="28" fill="${options.accent}" font-family="${FONT}">${escapeXml(options.brand)}</text>
    <text x="84" y="266" font-size="44" font-weight="700" fill="#111827" font-family="${FONT}">${escapeXml(options.title)}</text>
    ${
      options.subtitle
        ? `<text x="84" y="312" font-size="26" fill="#6b7280" font-family="${FONT}">${escapeXml(options.subtitle)}</text>`
        : ""
    }
    ${rows}
    ${
      options.footer
        ? `<text x="${width / 2}" y="${height - 86}" text-anchor="middle" font-size="22" fill="#9ca3af" font-family="${FONT}">${escapeXml(options.footer)}</text>`
        : ""
    }
  </svg>`;
  return sharp(Buffer.from(svg)).png().toBuffer();
}

function fields(input: {
  title: string;
  summary: string;
  docType: ParsedShotFields["docType"];
  contentTime: string | null;
  location: string | null;
  tags: string[];
  ocrText: string;
  entities?: ParsedShotFields["entities"];
}): ParsedShotFields {
  return {
    title: input.title,
    summary: input.summary,
    docType: input.docType,
    contentTime: input.contentTime,
    location: input.location,
    entities: input.entities ?? [],
    tags: input.tags,
    ocrText: input.ocrText,
  };
}

const ITEMS: DemoItem[] = [
  {
    render: {
      key: "hz-train",
      brand: "铁路 12306",
      title: "杭州东 · 高铁票",
      subtitle: "G7501 · 二等座",
      background: "#e8f1ff",
      accent: "#2f6fed",
      rows: [
        ["出发", "上海虹桥 08:15"],
        ["到达", "杭州东 09:12"],
        ["日期", "2026-12-10 周四"],
        ["车厢座位", "07 车 12F"],
        ["票价", "¥73.00"],
      ],
      footer: "凭身份证进站 · 请提前 30 分钟",
    },
    fields: fields({
      title: "杭州高铁票",
      summary:
        "12 月 10 日从上海虹桥到杭州东的高铁票，G7501 次，二等座 07 车 12F，票价 73 元。",
      docType: "订单支付",
      contentTime: "2026-12-10",
      location: "杭州",
      tags: ["杭州", "高铁", "行程"],
      ocrText:
        "铁路12306 G7501 上海虹桥 08:15 杭州东 09:12 2026-12-10 二等座 07车12F ¥73.00",
      entities: [
        { type: "order_no", value: "G7501" },
        { type: "amount", value: "73" },
      ],
    }),
  },
  {
    render: {
      key: "hz-hotel",
      brand: "携程旅行",
      title: "西湖边·庭院民宿",
      subtitle: "12-10 至 12-12 · 2 晚",
      background: "#eef8f0",
      accent: "#2f9e63",
      rows: [
        ["入住", "2026-12-10 14:00"],
        ["退房", "2026-12-12 12:00"],
        ["房型", "庭院大床房"],
        ["地址", "杭州市西湖区北山街"],
        ["实付", "¥868.00"],
      ],
      footer: "订单号 88230417 · 到店出示",
    },
    fields: fields({
      title: "杭州民宿订单",
      summary:
        "12 月 10 日入住西湖边庭院民宿，12 日退房，两晚共 868 元，地址在杭州市西湖区北山街。",
      docType: "订单支付",
      contentTime: "2026-12-10",
      location: "杭州市西湖区",
      tags: ["杭州", "酒店", "住宿"],
      ocrText:
        "携程旅行 西湖边庭院民宿 入住 2026-12-10 退房 2026-12-12 庭院大床房 杭州市西湖区北山街 实付 ¥868.00 订单号 88230417",
      entities: [
        { type: "order_no", value: "88230417" },
        { type: "amount", value: "868" },
      ],
    }),
  },
  {
    render: {
      key: "hz-boat",
      brand: "西湖游船",
      title: "西湖手划船票",
      subtitle: "12-11 10:00 · 2 人",
      background: "#e9f7f6",
      accent: "#0f9b8e",
      rows: [
        ["日期", "2026-12-11 周五"],
        ["时段", "10:00 - 11:00"],
        ["人数", "2 人"],
        ["取票点", "湖滨二公园码头"],
        ["金额", "¥110.00"],
      ],
      footer: "请提前 15 分钟到码头取票",
    },
    fields: fields({
      title: "西湖手划船票",
      summary: "12 月 11 日上午 10 点西湖手划船，2 人，在湖滨二公园码头取票，共 110 元。",
      docType: "凭证票据",
      contentTime: "2026-12-11",
      location: "杭州西湖",
      tags: ["杭州", "门票", "西湖"],
      ocrText: "西湖游船 手划船票 2026-12-11 10:00 2人 湖滨二公园码头 ¥110.00",
      entities: [{ type: "amount", value: "110" }],
    }),
  },
  {
    render: {
      key: "hz-food",
      brand: "大众点评",
      title: "湖滨银泰 · 新白鹿",
      subtitle: "12-11 18:30 · 2 人",
      background: "#fff4e8",
      accent: "#e5812f",
      rows: [
        ["取号", "A032"],
        ["前面", "6 桌"],
        ["预计", "18:40 就餐"],
        ["地址", "杭州湖滨银泰 in77"],
        ["人均", "¥85"],
      ],
      footer: "过号请重新取号",
    },
    fields: fields({
      title: "杭州餐厅取号",
      summary: "12 月 11 日晚在湖滨银泰新白鹿取号 A032，前面还有 6 桌，人均约 85 元。",
      docType: "订单支付",
      contentTime: "2026-12-11",
      location: "杭州湖滨",
      tags: ["杭州", "餐厅", "取号"],
      ocrText: "大众点评 新白鹿 湖滨银泰 A032 前面6桌 18:40 就餐 杭州湖滨银泰 in77 人均¥85",
      entities: [{ type: "order_no", value: "A032" }],
    }),
  },
  {
    render: {
      key: "hz-return",
      brand: "铁路 12306",
      title: "杭州东 · 返程票",
      subtitle: "G7592 · 二等座",
      background: "#e8f1ff",
      accent: "#2f6fed",
      rows: [
        ["出发", "杭州东 16:20"],
        ["到达", "上海虹桥 17:18"],
        ["日期", "2026-12-12 周六"],
        ["座位", "03 车 08A"],
        ["票价", "¥73.00"],
      ],
      footer: "凭身份证进站 · 请提前 30 分钟",
    },
    fields: fields({
      title: "杭州返程高铁票",
      summary: "12 月 12 日从杭州东返回上海虹桥的高铁票，G7592 次，16:20 出发，票价 73 元。",
      docType: "订单支付",
      contentTime: "2026-12-12",
      location: "杭州东",
      tags: ["杭州", "高铁", "返程"],
      ocrText: "铁路12306 G7592 杭州东 16:20 上海虹桥 17:18 2026-12-12 二等座 03车08A ¥73.00",
      entities: [
        { type: "order_no", value: "G7592" },
        { type: "amount", value: "73" },
      ],
    }),
  },
  {
    render: {
      key: "invoice-taxi",
      brand: "电子发票",
      title: "网约车电子发票",
      subtitle: "2026-12-01 · 已开票",
      background: "#eef2ff",
      accent: "#4f5bd5",
      rows: [
        ["发票代码", "031002400211"],
        ["发票号码", "88293017"],
        ["项目", "运输服务*客运服务费"],
        ["金额", "¥46.50"],
        ["购买方", "个人"],
      ],
      footer: "电子发票与纸质发票具有同等法律效力",
    },
    fields: fields({
      title: "网约车电子发票",
      summary: "12 月 1 日网约车电子发票，金额 46.5 元，发票号码 88293017，可用于报销。",
      docType: "凭证票据",
      contentTime: "2026-12-01",
      location: null,
      tags: ["发票", "报销", "打车"],
      ocrText: "电子发票 发票代码 031002400211 发票号码 88293017 运输服务 客运服务费 ¥46.50 购买方 个人",
      entities: [
        { type: "order_no", value: "88293017" },
        { type: "amount", value: "46.5" },
      ],
    }),
  },
  {
    render: {
      key: "reimburse-notice",
      brand: "项目群 · 财务",
      title: "报销材料提交提醒",
      subtitle: "12-08 18:00 截止",
      background: "#eaf7ef",
      accent: "#1f9d55",
      rows: [
        ["截止时间", "2026-12-08 18:00"],
        ["提交方式", "财务共享盘"],
        ["需要材料", "发票 + 行程单"],
        ["备注", "逾期本月不再受理"],
        ["发起人", "财务小林"],
      ],
      footer: "收到请回复 1",
    },
    fields: fields({
      title: "报销截止提醒",
      summary: "财务通知：12 月 8 日 18:00 前提交报销材料，需要发票和行程单，逾期本月不再受理。",
      docType: "通知公告",
      contentTime: "2026-12-08",
      location: null,
      tags: ["报销", "截止", "财务"],
      ocrText: "项目群 财务 报销材料提交提醒 截止时间 2026-12-08 18:00 财务共享盘 发票 行程单 逾期本月不再受理 财务小林",
      entities: [{ type: "date", value: "2026-12-08" }],
    }),
  },
  {
    render: {
      key: "event-poster",
      brand: "设计分享会",
      title: "AI 产品设计夜谈",
      subtitle: "12-13 19:30 · 上海",
      background: "#f3ecff",
      accent: "#7c4dff",
      rows: [
        ["时间", "2026-12-13 19:30"],
        ["地点", "上海·静安设计中心"],
        ["嘉宾", "三位一线产品设计师"],
        ["报名", "扫码进群"],
        ["费用", "免费"],
      ],
      footer: "座位有限 · 请提前报名",
    },
    fields: fields({
      title: "AI 产品设计夜谈",
      summary: "12 月 13 日晚 19:30 在上海静安设计中心举办 AI 产品设计夜谈，免费，需扫码报名。",
      docType: "海报活动",
      contentTime: "2026-12-13",
      location: "上海",
      tags: ["活动", "海报", "设计"],
      ocrText: "AI 产品设计夜谈 2026-12-13 19:30 上海 静安设计中心 三位一线产品设计师 扫码进群 免费",
      entities: [{ type: "date", value: "2026-12-13" }],
    }),
  },
  {
    render: {
      key: "id-card",
      brand: "证件",
      title: "身份证信息",
      subtitle: "请勿外传",
      background: "#e8eef7",
      accent: "#40587a",
      rows: [
        ["姓名", "林 晓"],
        ["号码", "310***********2418"],
        ["住址", "上海市静安区"],
        ["签发", "2024-06-01"],
        ["有效期", "2024-2034"],
      ],
      footer: "本图为演示数据，非真实证件",
    },
    fields: fields({
      title: "身份证信息",
      summary: "一张身份证照片，姓名林晓，住址上海市静安区，属于敏感证件信息。",
      docType: "证件信息",
      contentTime: null,
      location: null,
      tags: ["证件", "身份证", "隐私"],
      ocrText: "身份证 姓名 林晓 号码 310***********2418 住址 上海市静安区 签发 2024-06-01 有效期 2024-2034",
      entities: [{ type: "person", value: "林晓" }],
    }),
  },
  {
    render: {
      key: "sh-hotel",
      brand: "美团酒店",
      title: "外滩江景酒店",
      subtitle: "11-20 至 11-21 · 1 晚",
      background: "#eef4fb",
      accent: "#2b6cb0",
      rows: [
        ["入住", "2026-11-20 15:00"],
        ["退房", "2026-11-21 12:00"],
        ["房型", "江景大床房"],
        ["地址", "上海黄浦区中山东一路"],
        ["实付", "¥699.00"],
      ],
      footer: "订单号 77120488 · 到店出示",
    },
    fields: fields({
      title: "上海外滩酒店",
      summary: "11 月 20 日入住外滩江景酒店，21 日退房，一晚 699 元，地址在黄浦区中山东一路。",
      docType: "订单支付",
      contentTime: "2026-11-20",
      location: "上海",
      tags: ["上海", "酒店", "外滩"],
      ocrText: "美团酒店 外滩江景酒店 入住2026-11-20 退房2026-11-21 江景大床房 上海黄浦区中山东一路 ¥699.00",
      entities: [
        { type: "order_no", value: "77120488" },
        { type: "amount", value: "699" },
      ],
    }),
  },
  {
    render: {
      key: "sh-food",
      brand: "大众点评",
      title: "外滩十八号晚餐",
      subtitle: "11-21 19:00 · 2 人",
      background: "#fbeeee",
      accent: "#c53030",
      rows: [
        ["日期", "2026-11-21 周六"],
        ["时间", "19:00"],
        ["人数", "2 人"],
        ["地址", "上海黄浦区中山东一路"],
        ["人均", "¥260"],
      ],
      footer: "建议提前 10 分钟到店",
    },
    fields: fields({
      title: "外滩晚餐预订",
      summary: "11 月 21 日晚 19:00 在外滩十八号用餐，2 人，人均约 260 元。",
      docType: "订单支付",
      contentTime: "2026-11-21",
      location: "上海外滩",
      tags: ["上海", "餐厅", "外滩"],
      ocrText: "大众点评 外滩十八号 晚餐 2026-11-21 19:00 2人 上海黄浦区中山东一路 人均¥260",
      entities: [{ type: "amount", value: "260" }],
    }),
  },
];

async function main() {
  const imagesDir = join(paths.seedDir, "images");
  const resultsDir = join(paths.seedDir, "results");
  await mkdir(imagesDir, { recursive: true });
  await mkdir(resultsDir, { recursive: true });

  for (const item of ITEMS) {
    const buffer = await renderScreenshot(item.render);
    await writeFile(join(imagesDir, `${item.render.key}.png`), buffer);

    let embedding: number[] = [];
    try {
      const [vector] = await embedTexts([buildShotText(item.fields)]);
      embedding = vector ?? [];
    } catch (error) {
      console.warn(`embedding failed for ${item.render.key}: ${(error as Error).message}`);
    }
    await writeFile(
      join(resultsDir, `${item.render.key}.json`),
      JSON.stringify({ fields: item.fields, embedding, raw: {} }, null, 2),
    );
    console.log(`generated ${item.render.key}`);
  }
  console.log(`done: ${ITEMS.length} demo screenshots`);
}

await main();
