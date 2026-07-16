import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useToast } from './ToastContext';

const CartContext = createContext(null);

function loadCart() {
  try {
    const saved = JSON.parse(localStorage.getItem('naturebloom_cart') || '[]');
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(loadCart);
  const { showToast } = useToast();


  useEffect(() => {
    function handleStorage(event) {
      if (event.key !== 'naturebloom_cart') return;
      try {
        const saved = JSON.parse(event.newValue || '[]');
        setItems(Array.isArray(saved) ? saved : []);
      } catch {
        setItems([]);
      }
    }

    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  function save(next) {
    const normalized = Array.isArray(next) ? next : [];
    setItems(normalized);
    localStorage.setItem('naturebloom_cart', JSON.stringify(normalized));
  }

  function addToCart(product, type = 'plant') {
    const price = Number(product.discount_price || product.price || 0);
    const existing = items.find((i) => i.id === product.id && i.type === type);
    let next;
    if (existing) {
      next = items.map((i) => i.id === product.id && i.type === type ? { ...i, quantity: i.quantity + 1 } : i);
      showToast(`${product.name} quantity updated in cart`, 'success');
    } else {
      next = [...items, { id: product.id, type, name: product.name, price, image_url: product.image_url, quantity: 1 }];
      showToast(`${product.name} added to cart`, 'success');
    }
    save(next);
  }

  function updateQty(id, type, quantity) {
    const q = Math.max(1, Number(quantity));
    save(items.map((i) => i.id === id && i.type === type ? { ...i, quantity: q } : i));
    showToast('Cart quantity updated', 'info');
  }

  function removeItem(id, type) {
    const removed = items.find((i) => i.id === id && i.type === type);
    save(items.filter((i) => !(i.id === id && i.type === type)));
    showToast(`${removed?.name || 'Item'} removed from cart`, 'info');
  }

  function clearCart() { save([]); }

  const subtotal = useMemo(() => items.reduce((sum, i) => sum + Number(i.price) * Number(i.quantity), 0), [items]);
  const deliveryFee = subtotal >= 5000 || subtotal === 0 ? 0 : 450;
  const total = subtotal + deliveryFee;
  const count = items.reduce((sum, i) => sum + i.quantity, 0);

  return <CartContext.Provider value={{ items, addToCart, updateQty, removeItem, clearCart, subtotal, deliveryFee, total, count }}>{children}</CartContext.Provider>;
}

export function useCart() { return useContext(CartContext); }
