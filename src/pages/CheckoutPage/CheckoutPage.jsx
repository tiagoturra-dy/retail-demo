import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';
import { useCurrency } from '../../context/CurrencyContext';
import { checkoutService } from '../../services/checkoutService';
import { Helper } from '../../helpers/helper';
import { CreditCardArt } from '../../icons/CreditCardArt/CreditCardArt';
import { ClickToPayButton } from '../../components/ClickToPayButton/ClickToPayButton';
import styles from './CheckoutPage.module.css';
import { gaPurchase } from '../../lib/gaEvents';

const DEFAULT_ADDRESS = {
  name: 'John Smith',
  address1: '123 Highland Rd',
  city: 'Some Creek',
  state: 'GA',
  zip: '30303',
  country: 'United States',
  phone: '4045551212',
  email: 'JSmith@email.com',
};

export const CheckoutPage = () => {
  const navigate = useNavigate();
  const { cart, subtotal, clearCart } = useCart();
  const { user } = useAuth();
  const { formatPrice } = useCurrency();
  const [promoOpen, setPromoOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [shippingMethod, setShippingMethod] = useState('free');

  const freeEligible = subtotal >= Helper.getFreeShippingThreshold();
  const shippingOptions = [
    { id: 'free', label: 'Free shipping', description: `Free on orders over ${formatPrice(Helper.getFreeShippingThreshold())}`, fee: 0, disabled: !freeEligible },
    { id: 'fast', label: 'Same-day delivery', description: 'Delivered today', fee: Helper.getFastDeliveryRate() },
    { id: 'scheduled', label: 'Scheduled delivery', description: 'Pick a delivery window', fee: Helper.getScheduledDeliveryRate() },
  ];
  const selectedOption = shippingOptions.find(o => o.id === shippingMethod && !o.disabled)
    || shippingOptions.find(o => !o.disabled);
  const shippingFee = selectedOption.fee;

  const taxes = parseFloat((subtotal * 0.02).toFixed(2));
  const total = parseFloat((subtotal + taxes + shippingFee).toFixed(2));

  const userAddress = user
    ? {
        name: DEFAULT_ADDRESS.name,
        address1: DEFAULT_ADDRESS.address1,
        city: DEFAULT_ADDRESS.city,
        state: DEFAULT_ADDRESS.state,
        zip: DEFAULT_ADDRESS.zip,
        country: DEFAULT_ADDRESS.country,
        phone: DEFAULT_ADDRESS.phone,
        email: DEFAULT_ADDRESS.email,
      }
    : DEFAULT_ADDRESS;

  const handleBuyNow = async () => {
    setIsProcessing(true);
    const result = await checkoutService.processCheckout({ cart, total });
    setIsProcessing(false);
    if (result.success) {
      gaPurchase({ orderId: result.orderId, cart, total, tax: taxes, shipping: shippingFee });
      clearCart();
      navigate('/thank-you', { state: { orderId: result.orderId } });
    }
  };

  return (
    <div className={styles.checkoutPage}>
      <div className={styles.checkoutContainer}>
        <h1 className={styles.checkoutTitle}>Checkout</h1>

        <div className={styles.checkoutGrid}>
          {/* ── Left column ── */}
          <div className={styles.checkoutLeft}>
            {/* My Information */}
            <div className={styles.infoBox}>
              <div className={styles.infoBoxHeader}>
                <span className={styles.infoBoxLabel}>MY INFORMATION</span>
                <button className={styles.changeBtn}>CHANGE</button>
              </div>
              <div className={styles.infoBoxContent}>
                <p>{userAddress.name}</p>
                <p>{userAddress.address1}</p>
                <p>{userAddress.city}, {userAddress.state}</p>
                <p>{userAddress.zip}</p>
                <p>{userAddress.country}</p>
                <p>{userAddress.phone}</p>
                <p>{userAddress.email}</p>
              </div>
            </div>

            {/* Shipping */}
            <fieldset className={styles.shippingBox}>
              <legend className={styles.infoBoxLabel}>SHIPPING</legend>
              {shippingOptions.map(option => (
                <label
                  key={option.id}
                  className={`${styles.shippingOption} ${selectedOption.id === option.id ? styles.shippingSelected : ''} ${option.disabled ? styles.shippingDisabled : ''}`}
                >
                  <input
                    type="radio"
                    name="shipping"
                    value={option.id}
                    checked={selectedOption.id === option.id}
                    disabled={option.disabled}
                    onChange={() => setShippingMethod(option.id)}
                  />
                  <span className={styles.shippingText}>
                    <span className={styles.shippingName}>{option.label}</span>
                    <span className={styles.shippingDesc}>{option.description}</span>
                  </span>
                  <span className={styles.shippingPrice}>{option.fee === 0 ? 'FREE' : formatPrice(option.fee)}</span>
                </label>
              ))}
            </fieldset>

            {/* Payment */}
            <div className={styles.infoBox}>
              <div className={styles.infoBoxHeader}>
                <span className={styles.infoBoxLabel}>PAYMENT</span>
                <button className={styles.changeBtn}>CHANGE</button>
              </div>
              <div className={styles.paymentContent}>
                <CreditCardArt width={64} last4="1234" />
                <span className={styles.paymentLabel}>
                  <span className={styles.cardType}>Mastercard</span>
                  <span className={styles.cardNumber}>•••• 1234</span>
                </span>
              </div>
            </div>

            {/* Promotion */}
            <div className={styles.promoBox}>
              <button className={styles.promoHeader} onClick={() => setPromoOpen(p => !p)}>
                <span>PROMOTION</span>
                <span className={styles.promoToggle}>{promoOpen ? '−' : '+'}</span>
              </button>
              {promoOpen && (
                <div className={styles.promoBody}>
                  <input className={styles.promoInput} type="text" placeholder="Enter promo code" />
                  <button className={styles.promoApply}>APPLY</button>
                </div>
              )}
            </div>

            {/* Actions — desktop */}
            <div className={styles.actionsDesktop}>
              <Link to="/cart" className={styles.returnBtn}>
                <ArrowLeft size={14} /> RETURN TO CART
              </Link>
              <button
                className={styles.buyNowBtn}
                onClick={handleBuyNow}
                disabled={isProcessing}
              >
                {isProcessing ? 'PROCESSING...' : 'BUY NOW'}
              </button>
              <ClickToPayButton items={cart} shippingFee={shippingFee} onComplete={clearCart} size={110} />
            </div>
          </div>

          {/* ── Right column ── */}
          <div className={styles.checkoutRight}>
            {/* Cart items */}
            <div className={styles.itemsList}>
              {cart.map((item, i) => (
                <div key={item.id} className={`${styles.checkoutItem} ${i < cart.length - 1 ? styles.checkoutItemBorder : ''}`}>
                  <img
                    src={Helper.getProductImage(item.image_url || item.image)}
                    alt={item.name}
                    className={styles.itemImage}
                  />
                  <div className={styles.itemDetails}>
                    <p className={styles.itemName}>{item.name}</p>
                    {item.color && <p className={styles.itemAttr}>Color: {item.color}</p>}
                    {item.size && <p className={styles.itemAttr}>Size: {item.size}</p>}
                  </div>
                  <div className={styles.itemPriceCol}>
                    {item.oldPrice && item.oldPrice > item.price ? (
                      <>
                        <p className={`${styles.itemPrice} ${styles.itemPriceSale}`}>{formatPrice(item.price * item.quantity)}</p>
                        <p className={styles.itemPriceOriginal}>{formatPrice(item.oldPrice * item.quantity)}</p>
                      </>
                    ) : (
                      <p className={styles.itemPrice}>{formatPrice(item.price * item.quantity)}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Order Summary */}
            <div className={styles.summaryBox}>
              <h2 className={styles.summaryTitle}>Order Summary</h2>
              <div className={styles.summaryRows}>
                <div className={styles.summaryRow}>
                  <span>Subtotal</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <div className={styles.summaryRow}>
                  <span>Taxes</span>
                  <span>{formatPrice(taxes)}</span>
                </div>
                <div className={styles.summaryRow}>
                  <span>Shipping</span>
                  <span>{formatPrice(shippingFee)}</span>
                </div>
              </div>
              <div className={styles.summaryTotal}>
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions — mobile */}
        <div className={styles.actionsMobile}>
          <button
            className={styles.buyNowBtn}
            onClick={handleBuyNow}
            disabled={isProcessing}
          >
            {isProcessing ? 'PROCESSING...' : 'BUY NOW'}
          </button>
          <ClickToPayButton items={cart} shippingFee={shippingFee} onComplete={clearCart} size={140} />
          <Link to="/cart" className={styles.returnBtnMobile}>
            <ArrowLeft size={14} /> RETURN TO CART
          </Link>
        </div>
      </div>
    </div>
  );
};
