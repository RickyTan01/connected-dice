const key = "popoverAlignment";

export function getPopoverAlignment(): "LEFT" | "RIGHT" {
  const popoverAlignment = localStorage.getItem(key);
  if (!popoverAlignment || !["LEFT", "RIGHT"].includes(popoverAlignment))
    return "RIGHT";
  return popoverAlignment as "LEFT" | "RIGHT";
}
export function setPopoverAlignment(popoverAlignment: "LEFT" | "RIGHT") {
  localStorage.setItem(key, popoverAlignment);
}
