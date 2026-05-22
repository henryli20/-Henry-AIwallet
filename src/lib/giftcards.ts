// Bitrefill-style Gift Card Module
// Mock data simulating Bitrefill API responses for demo purposes

export interface GiftCardProduct {
  id: string;
  name: string;
  brand: string;
  description: string;
  logo: string; // path to logo image
  logoBg: string; // background color for logo card
  country: string;
  currency: string;
  variants: GiftCardVariant[];
  discount: string;
  rating: number; // 0-5
  ratingCount: number;
  tags: string[];
  features: string[]; // bullet points like on Bitrefill
  redeemMethod: string;
}

export interface GiftCardVariant {
  id: string;
  value: number;
  priceUSD: number;
  priceCNY?: number;
}

export interface GiftCardOrder {
  id: string;
  productId: string;
  variantId: string;
  variantValue: number;
  email: string;
  paymentMethod: "ethereum" | "usdt" | "usdc";
  paymentAddress: string;
  amountCrypto: string;
  amountUSD: number;
  status: "pending" | "paid" | "delivered";
  createdAt: number;
  paidAt?: number;
  redeemCode?: string;
}

export interface GiftCardHolding {
  productId: string;
  variantValue: number;
  variantId: string;
  amountUSD: number;
  purchasedAt: number;
}

const ETH_PRICE = 2115;
export const USD_TO_CNY = 6.85;

export function usdToCNY(usd: number): string {
  return "¥" + (usd * USD_TO_CNY).toFixed(2);
}

export function convertToCrypto(amountUSD: number, method: "ethereum" | "usdt" | "usdc"): string {
  switch (method) {
    case "ethereum": return (amountUSD / ETH_PRICE).toFixed(6);
    case "usdt":
    case "usdc":
      return amountUSD.toFixed(2);
  }
}

export function getCryptoSymbol(method: "ethereum" | "usdt" | "usdc"): string {
  switch (method) {
    case "ethereum": return "ETH";
    case "usdt": return "USDT";
    case "usdc": return "USDC";
  }
}

export const PAYMENT_ADDRESSES: Record<string, string> = {
  ethereum: "0x742d35Cc6634C0532925a3b844Bc9e7595f0bEb",
  usdt: "0xA0b86a33E6441e6C7D3D4B4f6c8d2E1a5B9C7D3",
  usdc: "0xF1a2B3c4D5e6F7a8B9c0D1e2F3a4B5c6D7e8F9a0",
};

// ── Mock products (simulating Bitrefill /products API) ──

// Products without variants (use getProductVariants(productId) for variants)
export const GIFT_CARD_PRODUCTS: Omit<GiftCardProduct, "variants">[] = [
  {
    id: "walmart-us",
    name: "沃尔玛礼品卡",
    brand: "Walmart",
    description: "美国沃尔玛超市通用礼品卡，可用于门店及线上购物",
    logo: "/walmart-logo.png",
    logoBg: "#0071CE",
    country: "US",
    currency: "USD",
    discount: "1% OFF",
    rating: 4.2,
    ratingCount: 56,
    tags: ["购物", "超市", "美国"],
    features: ["4000+ 门店可用：杂货、家居、电子", "通过电子邮件即时交付", "使用加密货币、卡支付"],
    redeemMethod: "店内兑换",
  },
  {
    id: "jd-cn",
    name: "京东 E 卡",
    brand: "京东",
    description: "京东商城通用 E 卡，可购买自营商品全品类",
    logo: "/jd-logo.png",
    logoBg: "#E4393C",
    country: "CN",
    currency: "CNY",
    discount: "2% OFF",
    rating: 4.7,
    ratingCount: 328,
    tags: ["电商", "中国", "京东"],
    features: ["电子产品、时尚单品、家电及优质品牌好物", "通过电子邮件即时交付", "使用加密货币、卡支付"],
    redeemMethod: "京东钱包兑换",
  },
];

// Unified USD integer denominations: $5, $10, $25, $50, $100, $500
// priceUSD = face value in USD (integer)
// CNY display = value * 6.85 (rounded to 2 decimal places, for display only)
const DENOMINATIONS = [5, 10, 25, 50, 100, 500];

export function getProductVariants(productId: string): GiftCardVariant[] {
  const prefix = productId === "walmart-us" ? "w" : productId === "jd-cn" ? "j" : "x";
  return DENOMINATIONS.map((val) => ({
    id: `${prefix}-${val}`,
    value: val,
    priceUSD: val, // USD integer face value
  }));
}

// ── localStorage for orders ──

const ORDERS_KEY = "hw_giftcard_orders";
const HOLDINGS_KEY = "hw_giftcard_holdings";

export function loadOrders(): GiftCardOrder[] {
  try { const raw = localStorage.getItem(ORDERS_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
}

export function saveOrder(order: GiftCardOrder) {
  const orders = loadOrders();
  orders.unshift(order);
  localStorage.setItem(ORDERS_KEY, JSON.stringify(orders));
}

export function updateOrderStatus(id: string, status: GiftCardOrder["status"], redeemCode?: string) {
  const orders = loadOrders();
  localStorage.setItem(ORDERS_KEY, JSON.stringify(
    orders.map((o) => o.id === id ? { ...o, status, paidAt: Date.now(), redeemCode } : o)
  ));
}

export function getOrderById(id: string): GiftCardOrder | null {
  return loadOrders().find((o) => o.id === id) || null;
}

// ── Gift card holdings (shopping card asset pool) ──

export function loadHoldings(): GiftCardHolding[] {
  try { const raw = localStorage.getItem(HOLDINGS_KEY); return raw ? JSON.parse(raw) : []; } catch { return []; }
}

export function addHolding(holding: GiftCardHolding) {
  const holdings = loadHoldings();
  holdings.unshift(holding);
  localStorage.setItem(HOLDINGS_KEY, JSON.stringify(holdings));
}

export function getTotalGiftCardValueUSD(): number {
  return loadHoldings().reduce((sum, h) => sum + h.amountUSD, 0);
}

// ── Sepolia API for account creation time ──

export async function fetchAccountCreationTime(address: string): Promise<string | null> {
  try {
    const response = await fetch(
      `https://api-sepolia.etherscan.io/api?module=account&action=txlist&address=${address}&page=1&offset=1&sort=asc`
    );
    const data = await response.json();
    if (data.status === "1" && data.result?.length > 0) {
      const ts = parseInt(data.result[0].timeStamp) * 1000;
      return new Date(ts).toLocaleString("zh-CN", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });
    }
    return "暂无交易记录";
  } catch { return null; }
}
