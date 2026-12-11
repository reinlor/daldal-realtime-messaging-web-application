const activePulseTimers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>();

export function jumpToChatMessage(messageId: string) {
  const article = document.getElementById(`message-${messageId}`);
  if (!article) return false;

  article.scrollIntoView({ behavior: "smooth", block: "center" });
  const bubble = article.querySelector<HTMLElement>("[data-message-bubble]");
  if (bubble) {
    const activeTimer = activePulseTimers.get(bubble);
    if (activeTimer) clearTimeout(activeTimer);
    bubble.classList.remove("message-jump-pulse");
    void bubble.offsetWidth;
    bubble.classList.add("message-jump-pulse");
    activePulseTimers.set(bubble, setTimeout(() => {
      bubble.classList.remove("message-jump-pulse");
      activePulseTimers.delete(bubble);
    }, 1900));
  }
  return true;
}
