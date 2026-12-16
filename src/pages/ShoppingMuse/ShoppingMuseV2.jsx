import React, { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, RotateCcw, SendHorizontal, Check, ArrowRight, Lock } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useMuse } from '../../context/MuseContext';
import { useCart } from '../../context/CartContext';
import { useCurrency } from '../../context/CurrencyContext';
import { useSession } from '../../context/SessionContext';
import { CURRENCY_OPTIONS } from '../../helpers/currencyConstants';
import { Helper } from '../../helpers/helper';
import { resolveVoice } from '../../helpers/voiceConstants';
import { useGroqConversation } from '../../hooks/useGroqConversation';
import { personalizationService } from '../../services/personalizationService';
import { ProductCard } from '../../components/ProductCard/ProductCard';
import { MicButton } from '../../components/MicButton/MicButton';
import { LiveMicButton } from '../../components/LiveMicButton/LiveMicButton';
import { MuseIcon } from '../../icons/MuseIcon/MuseIcon';
import { AddToBagIcon } from '../../icons/AddToBagIcon/AddToBagIcon';
import { MuseCheckout } from './MuseCheckout';
import { QuickActionsBar } from '../../components/QuickActionsBar/QuickActionsBar';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import useEmblaCarousel from 'embla-carousel-react';
import styles from './ShoppingMuseV2.module.css';

const ENABLE_TYPEWRITER = false;
const MAX_SELECTED_PRODUCTS = 4;

const hasRenderableMuseBlocks = (blocks) => blocks.some((block) => (
  (block.type === 'recommendation' && block.data.some((item) => item.slots?.length > 0))
  || (block.type === 'redirect' && block.data?.url)
));

const CONSTANTS = {
  TITLE: 'Personal Shopper',
  SUBTITLE: '',
  RESET_CHAT: 'Reset Chat',
  RESET: 'Reset',
  PLACEHOLDER: 'Ask me anything...',
  WELCOME_PLACEHOLDER: 'What are you looking for?',
  POWERED_BY: 'Powered by AI',
  THINKING: 'Thinking...',
  INITIAL_BOT_MESSAGE: "I'm here to help you find the perfect products. Just tell me what you need!",
  ERROR_BOT_MESSAGE: 'I\'m having a bit of trouble connecting right now. Please try again in a moment.',
  FALLBACK_BOT_MESSAGE: 'I\'m sorry, I couldn\'t find a specific answer for that. How else can I help you?',
};

const getProductSizes = (product) => {
  const sizes = product['type:array:sizes'];
  return Array.isArray(sizes) ? sizes.filter(Boolean) : [];
};

const SizeSelect = ({ product, selectedSize, onSizeChange }) => {
  const sizes = getProductSizes(product);
  if (sizes.length === 0) return null;
  return (
    <select
      className={styles.sizeSelect}
      value={selectedSize || ''}
      onChange={(e) => onSizeChange(product, e.target.value)}
      aria-label={`Size for ${product.name}`}
    >
      <option value="">Select size</option>
      {sizes.map((size) => (
        <option key={size} value={size}>{`US ${size}`}</option>
      ))}
    </select>
  );
};

const MuseCarousel = ({ slots, onProductSelect, selectedProducts, selectedSizes, onSizeChange, onNavigate, emblaApiRef }) => {
  const [emblaRef, emblaApi] = useEmblaCarousel({ 
    align: 'start',
    containScroll: 'trimSnaps',
    dragFree: true
  });

  // Expose embla API to parent component
  useEffect(() => {
    if (emblaApiRef) {
      emblaApiRef.current = emblaApi;
    }
  }, [emblaApi, emblaApiRef]);

  const handleSelectToggle = useCallback((e, product) => {
    e.stopPropagation();
    onProductSelect && onProductSelect(product);
  }, [onProductSelect]);

  return (
    <div className={styles.embla} ref={emblaRef}>
      <div className={styles.emblaContainer}>
        {slots.map((product, pIdx) => {
          const productKey = product.id || product.sku || `product-${pIdx}`;
          const isSelected = selectedProducts?.some(p => (p.id || p.sku) === productKey);
          return (
            <div
              key={`${productKey}-${pIdx}`}
              className={styles.emblaSlide}
            >
              <div className={styles.productCardWrapper}>
                <ProductCard
                  product={product}
                  compact={true}
                  addToCartPosition='bottom'
                  onNavigate={onNavigate}
                  hideAddToCart={true}
                />
                <SizeSelect product={product} selectedSize={selectedSizes?.[productKey]} onSizeChange={onSizeChange} />
                <button
                  className={`${styles.selectButton} ${isSelected ? styles.selectButtonActive : ''}`}
                  onClick={(e) => handleSelectToggle(e, product)}
                  aria-label="Select product"
                >
                  {isSelected ? <Check size={16} /> : <Check size={16} />}
                  <span>{isSelected ? 'Selected' : 'Select'}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const MuseProductList = ({ slots, onProductSelect, selectedProducts, selectedSizes, onSizeChange, onNavigate }) => {
  const handleSelectToggle = useCallback((e, product) => {
    e.stopPropagation();
    onProductSelect && onProductSelect(product);
  }, [onProductSelect]);

  return (
    <div className={styles.productList}>
      {slots.map((product, pIdx) => {
        const productKey = product.id || product.sku || `product-${pIdx}`;
        const isSelected = selectedProducts?.some(p => (p.id || p.sku) === productKey);
        return (
          <div key={`${productKey}-${pIdx}`} className={styles.productCardWrapper}>
            <ProductCard
              product={product}
              compact={true}
              addToCartPosition='bottom'
              onNavigate={onNavigate}
              hideAddToCart={true}
            />
            <SizeSelect product={product} selectedSize={selectedSizes?.[productKey]} onSizeChange={onSizeChange} />
            <button
              className={`${styles.selectButton} ${isSelected ? styles.selectButtonActive : ''}`}
              onClick={(e) => handleSelectToggle(e, product)}
              aria-label="Select product"
            >
              <Check size={16} />
              <span>{isSelected ? 'Selected' : 'Select'}</span>
            </button>
          </div>
        );
      })}
    </div>
  );
};

const MuseWidgetBlock = ({ widget, onProductSelect, selectedProducts, selectedSizes, onSizeChange, onNavigate, museResults }) => {
  const emblaApiRef = useRef(null);
  const showList = museResults === 'list';

  const scrollPrev = useCallback(() => emblaApiRef.current?.scrollPrev(), []);
  const scrollNext = useCallback(() => emblaApiRef.current?.scrollNext(), []);

  return (
    <div className={styles.widgetBlock}>
      {(widget.title || !showList) && (
        <div className={styles.widgetHeader}>
          {widget.title && <h4 className={styles.widgetTitle}>{widget.title}</h4>}
          {!showList && (
            <div className={styles.widgetNavButtons}>
              <button className={styles.widgetNavButton} onClick={scrollPrev} aria-label="Previous">
                <ChevronLeft size={16} />
              </button>
              <button className={styles.widgetNavButton} onClick={scrollNext} aria-label="Next">
                <ChevronRight size={16} />
              </button>
            </div>
          )}
        </div>
      )}
      {showList ? (
        <MuseProductList
          slots={widget.slots}
          onProductSelect={onProductSelect}
          selectedProducts={selectedProducts}
          selectedSizes={selectedSizes}
          onSizeChange={onSizeChange}
          onNavigate={onNavigate}
        />
      ) : (
        <MuseCarousel
          slots={widget.slots}
          onProductSelect={onProductSelect}
          selectedProducts={selectedProducts}
          selectedSizes={selectedSizes}
          onSizeChange={onSizeChange}
          onNavigate={onNavigate}
          emblaApiRef={emblaApiRef}
        />
      )}
    </div>
  );
};

const MuseHomeV2 = ({ config, products, isLoadingProducts, onSubmit, onClose }) => {
  const [query, setQuery] = useState('');
  const [isFullHeroImage, setIsFullHeroImage] = useState(false);
  const [isHeroImageLoaded, setIsHeroImageLoaded] = useState(false);
  const hero = config.hero || {};
  const categories = Array.isArray(config.categories) ? config.categories : [];
  const popularProducts = config.popularProducts || {};
  const disclaimer = config.disclaimer || {};
  const disclaimerLinks = Array.isArray(disclaimer.links) ? disclaimer.links : [];

  useEffect(() => {
    setIsFullHeroImage(false);
    setIsHeroImageLoaded(false);
  }, [hero.bluredImage, hero.imageUrl]);

  const handleSubmit = (event) => {
    event.preventDefault();
    if (query.trim()) onSubmit(query.trim());
  };

  return (
    <div className={styles.home}>
      <section className={styles.homeHero}>
        {(hero.bluredImage || hero.imageUrl) && (
          <img
            className={`${styles.homeHeroImage} ${isHeroImageLoaded ? styles.homeHeroImageLoaded : ''}`}
            src={isFullHeroImage ? hero.imageUrl : hero.bluredImage || hero.imageUrl}
            alt=""
            aria-hidden="true"
            decoding="async"
            onLoad={() => {
              if (!isFullHeroImage && hero.imageUrl && hero.bluredImage) {
                setIsFullHeroImage(true);
              } else {
                setIsHeroImageLoaded(true);
              }
            }}
          />
        )}
        <div className={styles.homeHeroOverlay} />
        <div className={styles.homeHeader}>
          <div className={styles.homeBrand}>
            <span className={styles.homeBrandIcon}><MuseIcon color="currentColor" size={20} /></span>
            <h1>{config.name || 'Shopping Muse'}</h1>
          </div>
          <button className={styles.homeCloseButton} onClick={onClose} aria-label="Close">
            <X size={22} />
          </button>
        </div>
        <div className={styles.homeHeroContent}>
          <h2>{hero.title || 'Find your next signature look'}</h2>
          {hero.subtitle && <p>{hero.subtitle}</p>}
          {hero.cta?.label && hero.cta?.query && (
            <button className={styles.homeCta} onClick={() => onSubmit(hero.cta.query)}>
              {hero.cta.label}
              <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
        <form className={styles.homeSearchForm} onSubmit={handleSubmit}>
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={config.inputPlaceholder || CONSTANTS.PLACEHOLDER}
            aria-label="Ask Shopping Muse"
            maxLength={150}
          />
          <button type="submit" disabled={!query.trim()} aria-label="Send message">
            <SendHorizontal size={22} />
          </button>
        </form>
      </section>

      <div className={styles.homeContent}>
        <section className={`${styles.homeSection} dy-muse-home-categories-section`}>
          {categories.length > 0 && (
            <>
              <h2>{config.categoryTitle || 'What are you looking for?'}</h2>
              
              <div className={`${styles.homeCategories}`}>
                {categories.map((category, index) => (
                  <button key={`${category.label}-${index}`} onClick={() => category.query && onSubmit(category.query)} disabled={!category.query}>
                    {category.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </section>

        <section className={styles.homeSection}>
          <h2>{popularProducts.title || 'Popular picks'}</h2>
          {products.length > 0 ? (
            <div className={styles.homeProducts}>
              {products.map((product, index) => (
                <ProductCard
                  key={product.slotId || product.sku || product.id || index}
                  product={product}
                  className={styles.homeProductCard}
                  onNavigate={onClose}
                />
              ))}
            </div>
          ) : isLoadingProducts ? (
            <div className={styles.homeProductsLoading} aria-label="Loading recommendations" />
          ) : null}
        </section>
      </div>

      {(disclaimer.text || disclaimerLinks.length > 0) && (
        <footer className={styles.homeFooter}>
          {disclaimer.text && <span>{disclaimer.text}</span>}
          {disclaimerLinks.length > 0 && (
            <span className={styles.homeFooterLinks}>
              {disclaimerLinks.map((link, index) => (
                <a key={`${link.label}-${index}`} href={link.url} target="_blank" rel="noopener noreferrer">
                  {link.label}
                </a>
              ))}
            </span>
          )}
        </footer>
      )}
    </div>
  );
};

const ComparisonTableHeader = ({ children, products, ...props }) => {
  const heading = React.Children.toArray(children).join('').toLowerCase();
  const product = products?.find(({ name }) => name && heading.includes(name.toLowerCase()));
  const image = product?.image || product?.image_url || product?.imageUrl;

  return (
    <th {...props}>
      {image && (
        <span className={styles.comparisonProductImageFrame}>
          <img src={Helper.getProductImage(image)} alt={product.name} className={styles.comparisonProductImage} />
        </span>
      )}
      {children}
    </th>
  );
};

export const ShoppingMuseV2 = () => {
  const { cart, cartId, syncCartFromServer } = useCart();
  const { lang } = useCurrency();
  const { clearMuseChat } = useSession();
  const { isMuseOpen, closeMuse, pendingQuery, clearPendingQuery, museConfig } = useMuse();
  
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isAddingToCart, setIsAddingToCart] = useState(false);
  const [isLiveMic, setIsLiveMic] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState([]);
  const [selectedSizes, setSelectedSizes] = useState({});
  const [ttsState, setTtsState] = useState(null);
  const [homeProducts, setHomeProducts] = useState([]);
  const [isLoadingHomeProducts, setIsLoadingHomeProducts] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  
  const isLiveMicRef = useRef(false);
  const isSpeakingRef = useRef(false);
  const liveMicButtonRef = useRef(null);
  const messagesListRef = useRef(null);
  const messagesEndRef = useRef(null);
  const lastBubbleRef = useRef(null);
  const lastProcessedQueryRef = useRef(null);
  const inputRef = useRef(null);
  const ttsCharRef = useRef(0);
  const ttsMsgRef = useRef(null);
  const ttsIntervalRef = useRef(null);

  const langLabel = CURRENCY_OPTIONS.find(o => o.lang === lang)?.langLabel ?? lang;
  const MESSAGE_MAX_LEN = 150;
  const museName = museConfig.museName;
  const museResults = museConfig.museResults;
  const homeConfig = museConfig.homeV2 || {};
  const homeProductsConfig = homeConfig.popularProducts || {};
  const homeVersion = museConfig.homeVersion;
  const showHome = homeVersion === 'v2' && messages.length === 0 && !isLoading;

  useEffect(() => {
    const blurredImageUrl = homeConfig.hero?.bluredImage;
    if (!blurredImageUrl) return;

    const image = new Image();
    image.src = blurredImageUrl;
  }, [homeConfig.hero?.bluredImage]);

  // Muse's cart mutations happen out-of-band (DY calls our cart API async on its own
  // timeline), so poll a couple of times after any turn instead of guessing one delay
  const reconcileCartFromServer = useCallback(() => {
    setTimeout(() => syncCartFromServer(cartId), 1500);
    setTimeout(() => syncCartFromServer(cartId), 4000);
  }, [syncCartFromServer, cartId]);

  useEffect(() => {
    isLiveMicRef.current = isLiveMic;
  }, [isLiveMic]);

  useEffect(() => {
    const selector = homeProductsConfig.selector;
    if (!isMuseOpen || !showHome || typeof selector !== 'string' || !selector) return;

    let cancelled = false;
    setIsLoadingHomeProducts(true);
    personalizationService.getRecommendations({ selectors: [selector], cart })
      .then((data) => {
        if (cancelled) return;
        const choice = data?.choices?.[0];
        const variation = choice?.variations?.[0];
        const rawSlots = variation?.payload?.data?.slots || [];
        const limit = Number.isFinite(Number(homeProductsConfig.limit)) ? Number(homeProductsConfig.limit) : 4;
        setHomeProducts(rawSlots.slice(0, limit).map((slot) => ({
          ...slot,
          ...slot.productData,
          decisionId: choice?.decisionId,
          variationId: variation?.id,
          slotId: slot.slotId,
        })));
      })
      .catch(() => {
        if (!cancelled) setHomeProducts([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoadingHomeProducts(false);
      });

    return () => { cancelled = true; };
  }, [isMuseOpen, showHome, homeProductsConfig.selector, homeProductsConfig.limit, cart]);

  useEffect(() => {
    if (!isMuseOpen || !messagesListRef.current) return;
    const list = messagesListRef.current;
    // Scroll to bottom after a small delay to allow animations to complete
    const t = setTimeout(() => {
      list.scrollTop = list.scrollHeight;
    }, 100);
    return () => clearTimeout(t);
  }, [isMuseOpen, messages, isLoading]);

  useEffect(() => {
    if (isMuseOpen && !isLoading) inputRef.current?.focus();
  }, [isMuseOpen, isLoading]);

  const speakBotMessage = useCallback((text, msgId) => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    clearInterval(ttsIntervalRef.current);
    isSpeakingRef.current = true;
    ttsMsgRef.current = { id: msgId, fullText: text };
    ttsCharRef.current = 0;

    if (ENABLE_TYPEWRITER) {
      setTtsState({ msgId, visibleText: '' });
      const tokens = text.split(' ');
      let idx = 0;
      ttsIntervalRef.current = setInterval(() => {
        idx++;
        const visible = tokens.slice(0, idx).join(' ');
        ttsCharRef.current = visible.length;
        setTtsState({ msgId, visibleText: visible });
        if (idx >= tokens.length) clearInterval(ttsIntervalRef.current);
      }, 400);
    }

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang;

    const cleanup = () => {
      clearInterval(ttsIntervalRef.current);
      setTtsState(null);
      ttsMsgRef.current = null;
      isSpeakingRef.current = false;
    };

    const assignVoiceAndSpeak = () => {
      const voice = resolveVoice(lang);
      if (voice) utterance.voice = voice;
      utterance.onend = cleanup;
      utterance.onerror = cleanup;
      window.speechSynthesis.speak(utterance);
    };

    const voices = window.speechSynthesis.getVoices();
    if (voices.length) {
      assignVoiceAndSpeak();
    } else {
      window.speechSynthesis.onvoiceschanged = () => {
        window.speechSynthesis.onvoiceschanged = null;
        assignVoiceAndSpeak();
      };
    }
  }, [lang]);

  const interruptSpeech = useCallback(() => {
    if (!isSpeakingRef.current || !ttsMsgRef.current) return;
    window.speechSynthesis.cancel();
    clearInterval(ttsIntervalRef.current);
    const { id, fullText } = ttsMsgRef.current;
    const truncated = ttsCharRef.current > 0 ? fullText.slice(0, ttsCharRef.current) : fullText;
    setMessages(prev => prev.map(m => m.id === id ? { ...m, text: truncated } : m));
    setTtsState(null);
    ttsMsgRef.current = null;
    isSpeakingRef.current = false;
  }, []);

  const handleClose = () => {
    liveMicButtonRef.current?.stop();
    isLiveMicRef.current = false;
    interruptSpeech();
    closeMuse();
  };

  const appendBotMessage = useCallback((text, widgets = [], blocks = []) => {
    const botMessage = {
      id: Date.now() + 1,
      type: 'bot',
      text,
      widgets,
      blocks,
      timestamp: new Date()
    };
    setMessages(prev => [...prev, botMessage]);
    if (isLiveMicRef.current) speakBotMessage(botMessage.text, botMessage.id);
  }, [speakBotMessage]);

  const { sendToGroq, resetGroq } = useGroqConversation({
    cart,
    lang,
    onMessage: (text, isBot) => {
      if (isBot) {
        appendBotMessage(text, [], []);
        setIsLoading(false);
      }
    },
    onMuseResult: (response) => {
      appendBotMessage(response.answer || CONSTANTS.FALLBACK_BOT_MESSAGE, response.widgets || [], response.blocks || []);
      setIsLoading(false);
    },
    onError: () => {
      appendBotMessage(CONSTANTS.ERROR_BOT_MESSAGE, [], []);
      setIsLoading(false);
    },
  });

  const handleProductSelect = useCallback((product) => {
    setSelectedProducts(prev => {
      const productKey = product.id || product.sku;
      const isSelected = prev.some(p => (p.id || p.sku) === productKey);
      if (isSelected) {
        return prev.filter(p => (p.id || p.sku) !== productKey);
      } else {
        // Limit to MAX_SELECTED_PRODUCTS
        if (prev.length >= MAX_SELECTED_PRODUCTS) {
          return prev;
        }
        return [...prev, product];
      }
    });
  }, []);

  const handleSizeChange = useCallback((product, size) => {
    const productKey = product.id || product.sku;
    setSelectedSizes(prev => ({ ...prev, [productKey]: size }));
  }, []);

  const handleCompare = useCallback(() => {
    const names = selectedProducts.map(p => p.name).join(', ');
    const query = `Compare: ${names}`;
    handleSendMessage(query, undefined, selectedProducts);
  }, [selectedProducts]);

  const handleFindSimilar = useCallback(() => {
    const skus = selectedProducts.map(p => p.sku || p.id).join(', ');
    const query = `Find items similar to: ${skus}`;
    handleSendMessage(query);
  }, [selectedProducts]);

  const handleAskAbout = useCallback(() => {
    const names = selectedProducts.map(p => p.name).join(', ');
    const query = `Tell me more about ${names}`;
    handleSendMessage(query);
  }, [selectedProducts]);

  const handleAddToCart = useCallback(async () => {
    if (selectedProducts.length === 0) return;

    const needsSize = selectedProducts.filter(p => getProductSizes(p).length > 0 && !selectedSizes[p.id || p.sku]);
    if (needsSize.length > 0) {
      setMessages(prev => [...prev, {
        id: Date.now() + 1,
        type: 'bot',
        text: `Please choose a size for ${needsSize.map(p => p.name).join(', ')} before adding to cart.`,
        blocks: [],
        timestamp: new Date()
      }]);
      return;
    }

    setIsAddingToCart(true);

    // Track the add to cart action
    personalizationService.trackMuseEvent({
      name: 'Muse Add to Cart',
      properties: {
        dyType: 'muse-add-to-cart-v2',
        productCount: selectedProducts.length,
        productSkus: selectedProducts.map(p => p.sku || p.id).join(','),
        cartId
      },
      cart
    });

    try {
      // Send add to cart request to Muse without redirecting
      // Cart will be updated by external service via WebSocket
      const response = await personalizationService.getMuseResponseV2({
        query: `Add items to cart: ${selectedProducts.map(p => {
          const size = selectedSizes[p.id || p.sku];
          return `${p.sku} (${p.name}${size ? `, size US ${size}` : ''})`;
        }).join(', ')}`,
        cart,
        cartId,
        action: 'addToCart'
      });

      // Show confirmation message from Muse
      const confirmationMessage = {
        id: Date.now() + 1,
        type: 'bot',
        text: response.answer || `Added ${selectedProducts.length} item(s) to your cart. Ready to continue shopping?`,
        widgets: [],
        blocks: response.blocks || [],
        timestamp: new Date()
      };

      setMessages(prev => [...prev, confirmationMessage]);

      // Deselect all products after adding to cart
      setSelectedProducts([]);
      setSelectedSizes({});
    } catch (error) {
      console.error('Error adding to cart via Muse:', error);
      const errorMessage = {
        id: Date.now() + 1,
        type: 'bot',
        text: 'Sorry, I had trouble adding those items to your cart. Please try again.',
        blocks: [],
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsAddingToCart(false);
      // Muse's cart mutation happens out-of-band (DY calls our cart API async), so the
      // WebSocket push can be missed or delayed. Reconcile directly so pages like
      // Checkout never see a stale/empty cart without requiring a manual refresh.
      reconcileCartFromServer();
    }
  }, [selectedProducts, selectedSizes, cart, cartId, syncCartFromServer, reconcileCartFromServer]);

  useEffect(() => {
    document.body.style.overflow = isMuseOpen ? 'hidden' : '';
    if (isMuseOpen && window.DY && typeof window.DY.API === 'function') {
      window.DY.API('event', {
        name: 'Muse Chat Open',
        properties: { museVersion: 'muse-v2' },
      });
    }
    return () => { document.body.style.overflow = ''; };
  }, [isMuseOpen]);

  useEffect(() => {
    if (!isMuseOpen) return;
    if (pendingQuery !== null) {
      const { query: q } = pendingQuery;
      clearPendingQuery();
      if (lastProcessedQueryRef.current === pendingQuery) return;
      lastProcessedQueryRef.current = pendingQuery;
      if (q) {
        handleSendMessage(q);
      } else if (homeVersion === 'v1' && messages.length === 0) {
        handleSendMessage('');
      }
    }
  }, [isMuseOpen, pendingQuery, homeVersion, messages.length]);

  const handleSendMessage = async (text, displayText, comparisonProducts = null) => {
    if (!text.trim()) {
      const botMessage = {
        id: Date.now() + 1,
        type: 'bot',
        text: CONSTANTS.INITIAL_BOT_MESSAGE,
        widgets: [],
        blocks: [],
        timestamp: new Date()
      };
      setMessages(prev => [...prev, botMessage]);
      return;
    }

    const userMessage = {
      id: Date.now(),
      type: 'user',
      text: displayText || text,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    personalizationService.trackMuseEvent({
      name: 'Muse Message Sent',
      properties: {
        museVersion: 'muse-v2',
        message: displayText || text,
        selectedProducts: selectedProducts.length,
        cartId
      },
      cart
    });

    try {
      const response = await personalizationService.getMuseResponseV2({
        query: text,
        cart,
        cartId,
        selectedProducts: selectedProducts.map(p => ({ id: p.id || p.sku, name: p.name, sku: p.sku }))
      });

      const botMessage = {
        id: Date.now() + 1,
        type: 'bot',
        text: response.answer || CONSTANTS.FALLBACK_BOT_MESSAGE,
        widgets: response.widgets || [],
        blocks: response.blocks || [],
        comparisonProducts,
        timestamp: new Date()
      };

      if (response.widgets && response.widgets.length > 0) {
        personalizationService.trackMuseEvent({
          name: 'Muse Engagement',
          properties: {
            museVersion: 'muse-v2',
            widgetCount: response.widgets.length,
            selectedProducts: selectedProducts.length
          },
          cart
        });
      }

      setMessages(prev => [...prev, botMessage]);
      if (isLiveMicRef.current) speakBotMessage(botMessage.text, botMessage.id);
    } catch (error) {
      console.error('Error getting Muse response:', error);
      const errorMessage = {
        id: Date.now() + 1,
        type: 'bot',
        text: CONSTANTS.ERROR_BOT_MESSAGE,
        blocks: [],
        timestamp: new Date()
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
      // Any Muse turn can involve an out-of-band cart mutation on DY's side (e.g. it
      // decided to add/remove items), so reconcile here too, not just after explicit ATC
      reconcileCartFromServer();
    }
  };

  const handleReset = () => {
    interruptSpeech();
    liveMicButtonRef.current?.stop();
    setTtsState(null);
    setMessages([]);
    setSelectedProducts([]);
    setSelectedSizes({});
    lastProcessedQueryRef.current = null;
    resetGroq();
    clearMuseChat();
    if (homeVersion === 'v1') handleSendMessage('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    interruptSpeech();
    liveMicButtonRef.current?.stop();
    handleSendMessage(input);
  };

  return (
    <AnimatePresence>
      {isMuseOpen && (
        <>
          <motion.div
            className={styles.backdrop}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
          />
          <motion.div
            className={styles.panel}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
          >
            {showHome ? (
              <MuseHomeV2
                config={{ ...homeConfig, name: museName, disclaimer: museConfig.disclaimer }}
                products={homeProducts}
                isLoadingProducts={isLoadingHomeProducts}
                onSubmit={handleSendMessage}
                onClose={handleClose}
              />
            ) : (
              <>
            <div className={styles.header}>
              <div className={styles.headerTop}>
                <div className={styles.logoContainer}>
                  <div className={styles.museIcon}>
                    <MuseIcon color="currentColor" size={16} />
                  </div>
                  <h1 className={styles.title}>{museName}</h1>
                </div>
                <div className={styles.headerActions}>
                  <button
                    onClick={handleReset}
                    className={styles.resetButton}
                    title={CONSTANTS.RESET_CHAT}
                  >
                    <RotateCcw size={18} />
                  </button>
                  <button
                    onClick={handleClose}
                    className={styles.closeButton}
                    title="Close"
                  >
                    <X size={18} />
                  </button>
                </div>
              </div>
            </div>

              <div className={styles.chatContainer}>
                  <div className={styles.messagesList} ref={messagesListRef}>
                    <AnimatePresence initial={false}>
                      {messages.map((msg) => (
                        <motion.div
                          key={msg.id}
                          transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                          initial={{ opacity: 0, y: 10 }}
                          animate={{ opacity: 1, y: 0 }}
                          className={`${styles.messageWrapper} ${msg.type === 'user' ? styles.userWrapper : styles.botWrapper}`}
                        >
                          <div className={styles.messageContent}>
                            <div
                              className={styles.messageBubble}
                              ref={messages[messages.length - 1]?.id === msg.id ? lastBubbleRef : null}
                            >
                              <div className={styles.messageText}>
                                <ReactMarkdown
                                  remarkPlugins={[remarkGfm]}
                                  components={{
                                    th: ({ children, ...props }) => (
                                      <ComparisonTableHeader {...props} products={msg.comparisonProducts}>
                                        {children}
                                      </ComparisonTableHeader>
                                    )
                                  }}
                                >
                                  {ttsState?.msgId === msg.id ? ttsState.visibleText : msg.text}
                                </ReactMarkdown>
                              </div>
                            </div>

                            {msg.blocks && hasRenderableMuseBlocks(msg.blocks) && ttsState?.msgId !== msg.id && (
                              <div className={styles.widgetsContainer}>
                                {museResults === 'list' && msg.blocks.some((block) => (
                                  block.type === 'recommendation'
                                  && block.data.some((item) => item.slots?.length > 0)
                                )) && (
                                  <MuseWidgetBlock
                                    widget={{
                                      slots: msg.blocks.flatMap((block) => block.type === 'recommendation'
                                        ? block.data.flatMap((item) => item.slots || [])
                                        : [])
                                    }}
                                    onProductSelect={handleProductSelect}
                                    selectedProducts={selectedProducts}
                                    selectedSizes={selectedSizes}
                                    onSizeChange={handleSizeChange}
                                    onNavigate={handleClose}
                                    museResults={museResults}
                                  />
                                )}
                                {msg.blocks.map((block, bIdx) => {
                                  if (block.type === 'recommendation') {
                                    if (museResults === 'list') return null;
                                    return block.data.map((item, itemIdx) => {
                                      return (
                                        <MuseWidgetBlock
                                          key={`${bIdx}-${itemIdx}`}
                                          widget={{
                                            title: item.title || 'Recommendations',
                                            slots: item.slots || []
                                          }}
                                          onProductSelect={handleProductSelect}
                                          selectedProducts={selectedProducts}
                                          selectedSizes={selectedSizes}
                                          onSizeChange={handleSizeChange}
                                          onNavigate={handleClose}
                                          museResults={museResults}
                                        />
                                      );
                                    });
                                  }
                                  if (block.type === 'redirect' && block.data?.type?.toLowerCase() === 'checkout') {
                                    return (
                                      <button
                                        key={bIdx}
                                        type="button"
                                        className={styles.placeOrderButton}
                                        onClick={() => setIsCheckoutOpen(true)}
                                      >
                                        <Lock size={16} /> Place order
                                      </button>
                                    );
                                  }
                                  if (block.type === 'redirect' && block.data?.url) {
                                    const buttonLabel = block.data.type
                                      ? block.data.type.charAt(0).toUpperCase() + block.data.type.slice(1).toLowerCase()
                                      : 'Click here';
                                    return (
                                      <button
                                        key={bIdx}
                                        onClick={() => window.location.href = block.data.url}
                                        className={styles.redirectButton}
                                      >
                                        {buttonLabel}
                                      </button>
                                    );
                                  }
                                  return null;
                                })}
                              </div>
                            )}

                            <span className={styles.timestamp}>
                              {msg.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}
                            </span>
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                    {(isLoading || isAddingToCart) && (
                      <motion.div
                        layout
                        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className={`${styles.messageWrapper} ${styles.botWrapper}`}
                      >
                        <div className={styles.messageContent}>
                          <div className={styles.loadingBubble}>
                            <span className={styles.typingDot} />
                            <span className={styles.typingDot} />
                            <span className={styles.typingDot} />
                          </div>
                        </div>
                      </motion.div>
                    )}
                    <div ref={messagesEndRef} style={{ height: '1px', scrollMarginBottom: '2rem' }} />
                  </div>

                  {selectedProducts.length > 0 && (
                    <div className={styles.selectedProductsBar}>
                      {selectedProducts.map((product) => (
                        <div key={product.id || product.sku} className={styles.selectedProductThumbnail}>
                          <img src={Helper.getProductImage(product.image_url)} alt={product.name} />
                          <button
                            className={styles.removeButton}
                            onClick={() => handleProductSelect(product)}
                            aria-label={`Remove ${product.name}`}
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {selectedProducts.length > 0 && (
                    <QuickActionsBar
                      selectedProducts={selectedProducts}
                      onCompare={handleCompare}
                      onFindSimilar={handleFindSimilar}
                      onAskAbout={handleAskAbout}
                      onAddToCart={handleAddToCart}
                      isAddingToCart={isAddingToCart}
                    />
                  )}

                  <form onSubmit={handleSubmit} className={styles.inputArea}>
                    <div className={styles.inputWrapper}>
                      <input
                        ref={inputRef}
                        type="text"
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        placeholder={CONSTANTS.PLACEHOLDER}
                        className={styles.input}
                        disabled={isLoading}
                        maxLength={MESSAGE_MAX_LEN}
                      />
                      <span className={`${styles.charCount} ${input.length >= 140 ? styles.charCountWarning : ''}`}>
                        {input.length}/{MESSAGE_MAX_LEN}
                      </span>
                    </div>
                    <MicButton
                      isDisabled={isLoading || isLiveMic}
                      onTranscript={(t) => setInput(prev => prev ? `${prev} ${t}` : t)}
                      lang={lang}
                      tooltip={`Voice language: ${langLabel}`}
                      className={styles.mic}
                    />
                    <LiveMicButton
                      ref={liveMicButtonRef}
                      lang={lang}
                      isDisabled={isLoading}
                      onTranscript={(text, displayText) => {
                        interruptSpeech();
                        const userMessage = {
                          id: Date.now(),
                          type: 'user',
                          text: displayText || text,
                          timestamp: new Date()
                        };
                        setMessages(prev => [...prev, userMessage]);
                        setIsLoading(true);
                        sendToGroq(text, displayText);
                      }}
                      onActiveChange={setIsLiveMic}
                      onSoundStart={() => { if (isSpeakingRef.current) interruptSpeech(); }}
                      tooltip={`Live language: ${langLabel}`}
                      className={styles.liveMic}
                    />
                    {selectedProducts.length > 0 && (
                      <button
                        type="button"
                        className={styles.checkoutButton}
                        onClick={handleAddToCart}
                        title="Add selected items to cart"
                      >
                        <AddToBagIcon size={20} />
                      </button>
                    )}
                    <button
                      type="submit"
                      className={styles.sendButton}
                      disabled={!input.trim() || isLoading}
                    >
                      <SendHorizontal size={20} />
                    </button>
                  </form>
                </div>
              </>
            )}
            <AnimatePresence>
              {isCheckoutOpen && (
                <MuseCheckout onClose={() => setIsCheckoutOpen(false)} onComplete={() => { setIsCheckoutOpen(false); handleClose(); }} />
              )}
            </AnimatePresence>
            </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};
