const KEY = "snaprevive_session";

export function getSessionId(): string {
  const fromUrl = new URL(window.location.href).searchParams.get("session");
  if (fromUrl) {
    localStorage.setItem(KEY, fromUrl);
    return fromUrl;
  }
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = createId();
    localStorage.setItem(KEY, id);
  }
  return id;
}

/** crypto.randomUUID 只在安全上下文可用，普通 HTTP 局域网访问时退回随机串 */
function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
