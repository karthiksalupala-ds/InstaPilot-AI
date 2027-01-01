const ACTIVE_ACCOUNT_KEY = "instapilot_active_account_id";
const EVENT_NAME = "instapilot:active-account-changed";

export function getActiveAccountId(): string {
  if (typeof window === "undefined") return "";
  return window.localStorage.getItem(ACTIVE_ACCOUNT_KEY) || "";
}

export function setActiveAccountId(id: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACTIVE_ACCOUNT_KEY, id);
  window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: id }));
}

export function onActiveAccountChange(cb: (id: string) => void): () => void {
  if (typeof window === "undefined") return () => undefined;
  const handler = (e: Event) => {
    const custom = e as CustomEvent<string>;
    cb(custom.detail || getActiveAccountId());
  };
  window.addEventListener(EVENT_NAME, handler);
  return () => window.removeEventListener(EVENT_NAME, handler);
}
