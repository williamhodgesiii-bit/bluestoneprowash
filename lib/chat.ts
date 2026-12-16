// The LeadConnector chat widget's public API (loaded from app/layout.tsx).
// https://help.gohighlevel.com/support/solutions/articles/48001191051
type ChatWidgetApi = {
  openWidget?: () => void;
  isActive?: () => boolean;
};

declare global {
  interface Window {
    leadConnector?: { chatWidget?: ChatWidgetApi };
  }
}

function widget() {
  return typeof window === "undefined" ? undefined : window.leadConnector?.chatWidget;
}

/** True once the chat has loaded and can be opened from our own buttons. */
export function chatReady() {
  return typeof widget()?.openWidget === "function";
}

/** For useSyncExternalStore: calls back once the chat has loaded. */
export function subscribeChatReady(onReady: () => void) {
  const id = window.setInterval(() => {
    if (!chatReady()) return;
    window.clearInterval(id);
    onReady();
  }, 500);
  return () => window.clearInterval(id);
}

/** Opens the chat. Returns false if it hasn't loaded, so the caller can fall back. */
export function openChat() {
  const chat = widget();
  if (typeof chat?.openWidget !== "function") return false;
  try {
    chat.openWidget();
    return true;
  } catch {
    return false;
  }
}

/** False only when the widget says for certain that it isn't open. */
export function chatLooksClosed() {
  try {
    return widget()?.isActive?.() === false;
  } catch {
    return false;
  }
}
