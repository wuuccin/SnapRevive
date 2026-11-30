const KEY = "snaprevive_session";

export function getSessionId(): string {
  const fromUrl = new URL(window.location.href).searchParams.get("session");
  if (fromUrl) {
    localStorage.setItem(KEY, fromUrl);
    return fromUrl;
  }
  let id = localStorage.getItem(KEY);
  if (!id) {
    id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
  }
  return id;
}
