export const CHECKOUT_DRAFT_KEY = 'naturebloom_checkout_draft';
const CART_KEY = 'naturebloom_cart';
const MAX_DRAFT_AGE_MS = 24 * 60 * 60 * 1000;

function parseJson(value, fallback = null) {
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function getStoredCart() {
  const cart = parseJson(localStorage.getItem(CART_KEY) || '[]', []);
  return Array.isArray(cart) ? cart : [];
}

function cartFingerprint(items = getStoredCart()) {
  if (!Array.isArray(items) || items.length === 0) return '';
  return items
    .map((item) => `${item.type || 'plant'}:${item.id}:${Number(item.quantity) || 1}`)
    .sort()
    .join('|');
}

function isRecent(draft) {
  const time = Date.parse(draft?.updatedAt || draft?.createdAt || '');
  return Number.isFinite(time) && Date.now() - time <= MAX_DRAFT_AGE_MS;
}

export function readCheckoutDraft({ requireCartMatch = false } = {}) {
  const draft = parseJson(localStorage.getItem(CHECKOUT_DRAFT_KEY) || 'null');
  if (!draft || !isRecent(draft)) {
    if (draft) localStorage.removeItem(CHECKOUT_DRAFT_KEY);
    return null;
  }

  if (requireCartMatch) {
    const currentFingerprint = cartFingerprint();
    if (!currentFingerprint || draft.cartFingerprint !== currentFingerprint) return null;
  }

  return draft;
}

export function saveCheckoutDraft(values, items = getStoredCart()) {
  if (!Array.isArray(items) || items.length === 0) {
    localStorage.removeItem(CHECKOUT_DRAFT_KEY);
    return null;
  }

  const previous = readCheckoutDraft() || {};
  const now = new Date().toISOString();
  const next = {
    ...previous,
    ...values,
    cartFingerprint: cartFingerprint(items),
    createdAt: previous.createdAt || now,
    updatedAt: now
  };
  localStorage.setItem(CHECKOUT_DRAFT_KEY, JSON.stringify(next));
  return next;
}

export function clearCheckoutDraft() {
  localStorage.removeItem(CHECKOUT_DRAFT_KEY);
}

export function getSafeReturnTo(value, fallback = '/profile') {
  if (typeof value !== 'string' || !value.startsWith('/')) return fallback;
  if (['/login', '/register', '/checkout'].includes(value)) return fallback;
  if (value.startsWith('/admin') || value.startsWith('/delivery')) return fallback;
  return value;
}
