import { matchPath } from 'react-router-dom';

export const Helper = {
  getAmplienceImageUrl: (imageObject) => {
    if (imageObject?.defaultHost && imageObject?.endpoint && imageObject?.name) {
      return `https://${imageObject.defaultHost}/i/${imageObject.endpoint}/${imageObject.name}`;
    }
    return '';
  },
  getProductImage: (image) => {
    if (!image) return '';
    return image.startsWith('/') ? `https://se-demo-retail.use1.dev.pub.dydy.io/${image}` : image
  },
  getProducCategoriesDisplay: (categories) => {
    return Array.isArray(categories) ? 
      categories.slice(0, 3).join(' • ') : 
      categories.split('|').slice(0, 3).join(' • ')
  },
  /**
   * 1. Generates a random rating between 0 and 5.
   * @param {number} precision - Number of decimal places (default is 1).
   */
  getRandomRating: (precision = 1) => {
    const randomValue = 4 + Math.random() * 1; // Generates a number between 4 and 5
    return parseFloat(randomValue.toFixed(precision));
  },
  /**
   * 2. Generates a random number of reviews.
   * @param {number} max - The upper limit of reviews (default 2500).
   */
  getRandomReviewCount: (max = 2500) => {
    return Math.floor(Math.random() * (max + 1));
  },
  getDYContext: (cart = []) => {
    const location = window.location;
    let context = { type: 'OTHER' };

    switch(true) {
      case location.pathname === '/':
        context = { type: 'HOMEPAGE' }
        break
      case location.pathname.includes('/category/'):
        const categoryMatch = matchPath('/category/:categoryName', location.pathname)
        const search = new URLSearchParams(location.search)
        const data = [categoryMatch.params.categoryName]
        search.get('sub') ? data.push(search.get('sub')) : ''
        search.get('item') ? data.push(search.get('item')) : ''
        context = { type: 'CATEGORY', data }
        break
      case location.pathname.includes('/product/'):
        const productMatch = matchPath('/product/:productId', location.pathname)
        if (productMatch) {
          context = { type: 'PRODUCT', data: [productMatch.params.productId] }
        }
        break
      case location.pathname.includes('/cart'):
        const itemIds = cart.map(item => String(item.id))
        context = { type: 'CART', data: itemIds }
        break
      case location.pathname === '/search':
        const query = new URLSearchParams(location.search).get('q')
        context = query ? { type: 'OTHER', data: [query] } : { type: 'OTHER' }
        break
    }
    return context;
  },
  getStoredValue: (name) => {
    // Check localStorage first
    const localValue = window.localStorage.getItem(name);
    if (localValue !== null) return localValue;

    const match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : null;
  },
  setStoredValue: (name, value, days = 365, path = '/') => {
    // Set in localStorage
    try {
      window.localStorage.setItem(name, value);
    } catch (e) {
      console.warn(`[setStoredValue] localStorage unavailable for key "${name}":`, e);
    }

    // Set in cookies
    let expires = "";
    if (days) {
      const date = new Date();
      date.setTime(date.getTime() + (days * 24 * 60 * 60 * 1000));
      expires = `; expires=${date.toUTCString()}`;
    }
    const secure = window.location.protocol === 'https:' ? '; Secure' : '';
    document.cookie = `${name}=${encodeURIComponent(value ?? "")}${expires}; path=${path}; SameSite=Lax${secure}`;
  },
  removeStoredValue: (name) => {
    // Remove from localStorage
    window.localStorage.removeItem(name);

    // Remove from cookies
    const host = window.location.hostname;
    const base = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`;
    
    document.cookie = base;
    document.cookie = `${base}; domain=${host}`;
    document.cookie = `${base}; domain=.${host.split('.').slice(-2).join('.')}`;
  },
  parseDelimitedConfigList: (value) => {
    if (typeof value !== 'string') return [];

    return value
      .split(/[|,]/)
      .map((item) => item.trim())
      .filter(Boolean);
  },
  getFreeShippingThreshold: () => {
    const threshold = Number(window.__dyRuntimeConfig?.config?.shipping?.freeThreshold);
    return Number.isFinite(threshold) ? threshold : 175;
  },
  getShippingValue: () => {
    const fee = Number(window.__dyRuntimeConfig?.config?.shipping?.fee);
    return Number.isFinite(fee) ? fee : 15;
  },
  getFastDeliveryRate: () => {
    const rate = Number(window.__dyRuntimeConfig?.config?.shipping?.fastDeliveryRate);
    return Number.isFinite(rate) ? rate : 25;
  },
  getScheduledDeliveryRate: () => {
    const rate = Number(window.__dyRuntimeConfig?.config?.shipping?.scheduledDeliveryRate);
    return Number.isFinite(rate) ? rate : 10;
  },
  getPublicIpAddress: async () => {
    try {
      const response = await fetch('https://api.ipify.org/?format=json')
      if (!response.ok) {
        throw new Error('Error fetching public IP address')
      }
      const data = await response.json()
      return data.ip
    } catch (error) {
      console.error('Could not get IP address', error)
    }
  },
  getDeviceType: (ua) => {
    switch (true) {
      // ODMB (Smart TVs and Media Boxes)
      case /SmartTV|AppleTV|HbbTV|Roku|DTV|OTT-Box|Large Screen/i.test(ua):
        return 'ODMB'
      // Kiosk
      case /Kiosk|Provisio|SiteKiosk|Flashpoint/i.test(ua):
        return 'kiosk'
      // Tablet
      case /iPad|PlayBook|Kindle|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobi/i.test(ua)):
        return 'tablet'
      // Smartphone
      case /Mobi|iPhone|Android|Windows Phone/i.test(ua):
        return 'smartphone'
      default:
        return 'desktop'
    }
  },
  isBot: (ua = '') => {
    return /bot|crawl|spider|slurp|mediapartners|googlebot|bingbot|yandex|baiduspider|duckduckbot|facebookexternalhit|linkedinbot|twitterbot|semrushbot|ahrefsbot/i.test(ua)
  },
  getBrowserData: async () => {
    const ua = navigator.userAgent

    // 1. Get the UserAgent
    const userAgent = ua

    // 2. Determine Type (ODMB, Kiosk, Tablet, Smartphone, Desktop)
    const type = Helper.getDeviceType(ua)

    // 3. Get Browser Name (Simple Logic)
    let browser = 'Unknown'
    if (ua.includes('Firefox')) browser = 'Firefox'
    else if (ua.includes('Chrome')) browser = 'Chrome'
    else if (ua.includes('Opera') || ua.includes('OPR')) browser = 'Opera'
    else if (ua.includes('Safari')) browser = 'Safari'
    else browser = 'Other'

    return {
      userAgent,
      type,
      browser,
    }
  },
  getDyApiPreviewToken: () => {
    const params = new URLSearchParams(window.location.search)
    return params.get('dyApiPreview')
  },
  isInDyApiPreviewMode: () => {
    return !!Helper.getDyApiPreviewToken()
  }
}