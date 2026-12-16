import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { X, Lock, ChevronRight, Check } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useCurrency } from '../../context/CurrencyContext';
import { Helper } from '../../helpers/helper';
import { checkoutService } from '../../services/checkoutService';
import { gaPurchase } from '../../lib/gaEvents';
import { CreditCardArt } from '../../icons/CreditCardArt/CreditCardArt';
import { MastercardClickToPayLogo } from '../../icons/MastercardClickToPayLogo/MastercardClickToPayLogo';
import styles from './MuseCheckout.module.css';

const SECURED_MS = 2200;
const VERIFYING_MS = 2200;
const SUCCESS_MS = 2000;

const McCircles = ({ flip = false }) => (
  <svg className={flip ? styles.circlesFlip : styles.circles} width="92" height="92" viewBox="0 0 92 92" aria-hidden="true">
    <circle cx="32" cy="46" r="26" fill="#F5230F" />
    <circle cx="60" cy="46" r="26" fill="#F0A02C" fillOpacity="0.95" />
    <path d="M46 25.5a26 26 0 0 1 0 41 26 26 0 0 1 0-41Z" fill="#F46A1B" />
  </svg>
);

export const MuseCheckout = ({ onClose, onComplete }) => {
  const navigate = useNavigate();
  const { cart, clearCart } = useCart();
  const { formatPrice } = useCurrency();
  const [stage, setStage] = useState('confirm');
  const timers = useRef([]);

  const subtotal = cart.reduce((sum, item) => sum + item.price * (item.quantity || 1), 0);
  const taxes = parseFloat((subtotal * 0.02).toFixed(2));
  const shipping = subtotal >= Helper.getFreeShippingThreshold() ? 0 : Helper.getShippingValue();
  const total = parseFloat((subtotal + taxes + shipping).toFixed(2));

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };

  const handlePay = async () => {
    setStage('secured');
    const orderItems = cart;
    // Tracking failures must not block the demo transaction.
    const orderPromise = checkoutService.processCheckout({ cart: orderItems, total }).catch(() => null);

    later(() => setStage('verifying'), SECURED_MS);
    later(() => setStage('success'), SECURED_MS + VERIFYING_MS);
    later(async () => {
      const result = await orderPromise;
      const orderId = result?.orderId;
      gaPurchase({ orderId, cart: orderItems, total, tax: taxes, shipping });
      clearCart();
      onComplete();
      navigate('/thank-you', { state: { orderId } });
    }, SECURED_MS + VERIFYING_MS + SUCCESS_MS);
  };

  return (
    <motion.div
      className={styles.scrim}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <motion.div
        className={styles.sheet}
        role="dialog"
        aria-modal="true"
        aria-label="Confirm payment"
        initial={{ y: 40, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
      >
        {stage === 'confirm' && (
          <div className={styles.confirm}>
            <div className={styles.confirmHeader}>
              <MastercardClickToPayLogo size={96} />
              <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close">
                <X size={18} />
              </button>
            </div>

            <div className={styles.cardRow}>
              <CreditCardArt width={64} />
              <span className={styles.cardInfo}>
                <span className={styles.cardType}>World Elite Mastercard</span>
                <span className={styles.cardNumber}>•••• 1234</span>
              </span>
              <ChevronRight size={20} aria-hidden="true" />
            </div>

            <div className={styles.totalBlock}>
              <span className={styles.totalLabel}>Total</span>
              <span className={styles.totalValue}>{formatPrice(total)}</span>
            </div>

            <button type="button" className={styles.payBtn} onClick={handlePay}>
              <Lock size={16} /> PAY
            </button>
          </div>
        )}

        {stage === 'secured' && (
          <div className={styles.status} role="status">
            <McCircles flip />
            <p>Your transaction is secured by Mastercard</p>
          </div>
        )}

        {stage === 'verifying' && (
          <div className={styles.status} role="status">
            <McCircles />
            <p>Verifying your passkey...</p>
          </div>
        )}

        {stage === 'success' && (
          <div className={styles.status} role="status">
            {/* Placeholder until the success video is provided. */}
            <motion.div
              className={styles.check}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18 }}
            >
              <Check size={44} strokeWidth={3} />
            </motion.div>
            <p>Payment complete</p>
          </div>
        )}
      </motion.div>
    </motion.div>
  );
};
