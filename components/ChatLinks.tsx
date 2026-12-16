"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { chatLooksClosed, openChat } from "@/lib/chat";

/**
 * While A2P is being registered, every link to the contact page (the "free
 * quote" buttons, "Contact" in the menu, "Check my area", ...) opens the chat
 * instead. Rendered from app/layout.tsx only while `contactOpensChat` is true
 * in lib/site.ts, so turning the quote form back on undoes this too.
 *
 * If the chat hasn't loaded (slow connection, blocked script) the link just
 * goes to the contact page as normal.
 */
export function ChatLinks() {
  const router = useRouter();

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      // Leave new-tab and modified clicks alone.
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const link = e.target instanceof Element ? e.target.closest("a[href]") : null;
      if (!(link instanceof HTMLAnchorElement) || (link.target && link.target !== "_self")) return;
      const url = new URL(link.href);
      if (url.origin !== window.location.origin || url.pathname.replace(/\/$/, "") !== "/contact") return;

      if (!openChat()) return;
      // Stops next/link navigating; the link's own onClick (closing the phone
      // menu) still runs.
      e.preventDefault();
      // Fallback if the widget was still starting up and didn't open.
      window.setTimeout(() => {
        if (chatLooksClosed()) router.push("/contact");
      }, 1000);
    };
    // Capture on window runs before React's handlers on the document.
    window.addEventListener("click", onClick, true);
    return () => window.removeEventListener("click", onClick, true);
  }, [router]);

  return null;
}
