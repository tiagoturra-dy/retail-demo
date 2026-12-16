import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';
import { checkoutService } from '../../services/checkoutService';
import { Helper } from '../../helpers/helper';
import { gaPurchase } from '../../lib/gaEvents';
import { MastercardClickToPayLogo } from '../../icons/MastercardClickToPayLogo/MastercardClickToPayLogo';
import styles from './ClickToPayButton.module.css';

// Without `items`, pays for the whole cart and clears it afterwards.
export const ClickToPayButton = ({ items, shippingFee, onComplete, className = '', size = 120 }) => {
  const navigate = useNavigate();
  const { cart, clearCart } = useCart();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleClick = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const orderItems = items || cart;
    if (isProcessing || !orderItems.length) return;

    setIsProcessing(true);
    const subtotal = orderItems.reduce((sum, item) => sum + item.price * (item.quantity || 1), 0);
    const taxes = parseFloat((subtotal * 0.02).toFixed(2));
    const shipping = shippingFee ?? (subtotal >= Helper.getFreeShippingThreshold() ? 0 : Helper.getShippingValue());
    const total = parseFloat((subtotal + taxes + shipping).toFixed(2));

    const result = await checkoutService.processCheckout({ cart: orderItems, total });
    setIsProcessing(false);
    if (!result.success) return;

    gaPurchase({ orderId: result.orderId, cart: orderItems, total, tax: taxes, shipping });
    if (!items) clearCart();
    onComplete?.();
    navigate('/thank-you', { state: { orderId: result.orderId } });
  };

  return (
    <button
      type="button"
      className={`${styles.clickToPayBtn} ${className}`}
      onClick={handleClick}
      disabled={isProcessing}
      aria-label="Pay with Mastercard Click to Pay"
    >
      <MastercardClickToPayLogo size={size} />
    </button>
  );
};
