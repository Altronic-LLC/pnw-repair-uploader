// =============================================================================
// Device-shape detection for the capture flow.
//
// On a phone or tablet the operating system has a real photo gallery, so the
// user may want to upload a picture they already took rather than shooting a
// new one. On the kiosk desktop there is no gallery worth opening, so that
// choice is hidden and the live camera is the only path.
//
// This is a UX hint, not a security or capability guarantee — the gallery
// button is just a file input, which works everywhere if it does get shown.
// =============================================================================

/**
 * True on a touch-first device (phone / tablet), where the native file picker
 * opens the photo gallery.
 *
 * Coarse pointer + touch support is a far better signal than sniffing the user
 * agent: it catches iPads reporting themselves as desktop Safari, and it does
 * not misfire on touchscreen laptops (which report a fine pointer as well).
 */
export function isTouchDevice(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;
  const coarse = window.matchMedia?.("(pointer: coarse)").matches ?? false;
  const touch = navigator.maxTouchPoints > 0;
  return coarse && touch;
}
