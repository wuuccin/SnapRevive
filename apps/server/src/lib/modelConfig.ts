export interface ModelConfig {
  apiKey: string;
  baseUrl: string;
}

export function modelConfig(): ModelConfig {
  const apiKey = process.env.DASHSCOPE_API_KEY;
  if (!apiKey) throw new Error("缺少 DASHSCOPE_API_KEY");
  return {
    apiKey,
    baseUrl: process.env.DASHSCOPE_BASE_URL ?? "https://dashscope.aliyuncs.com/compatible-mode/v1",
  };
}
