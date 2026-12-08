"use client";

type EventType = "page_view" | "product_view" | "add_to_cart" | "whatsapp_click" | "order_created";

function sessionId(): string {
  try {
    let id = localStorage.getItem("vv_sid");
    if (!id) {
      id = (crypto.randomUUID?.() ?? Math.random().toString(36).slice(2)).replace(/-/g, "").slice(0, 24);
      localStorage.setItem("vv_sid", id);
    }
    return id;
  } catch {
    return "";
  }
}

/** Fire-and-forget analytics event (feeds the dashboard). Never throws. */
export function track(type: EventType, productId?: number) {
  try {
    const body = JSON.stringify({
      type,
      product: productId ?? null,
      path: location.pathname.slice(0, 300),
      referrer: document.referrer.slice(0, 300),
      session_id: sessionId(),
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/public/events/", new Blob([body], { type: "application/json" }));
    } else {
      fetch("/api/public/events/", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true });
    }
  } catch {
    /* ignore */
  }
}
