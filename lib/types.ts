export type Category = 'chocolates' | 'stationery' | 'accessories' | 'candles';

export type MoodType =
  | 'happy'
  | 'stressed'
  | 'sad'
  | 'tired'
  | 'excited'
  | 'lonely';

export type MoodPostStatus = 'open' | 'purchased' | 'closed' | 'hidden';
export type RecommendationStatus = 'pending' | 'accepted' | 'declined' | 'hidden';
export type PaymentStatus = 'pending' | 'paid' | 'failed';
export type OrderStatus =
  | 'placed'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number; // whole rupees
  category: Category;
  image_url: string | null;
  stock: number;
  is_active: boolean;
  created_at: string;
}

export interface MoodBoardItem {
  id: string;
  mood: MoodType;
  message: string;
  budget: number;
  preferences: string[];
  created_at: string;
  is_mine: boolean;
}

export interface MoodPost extends Omit<MoodBoardItem, 'is_mine'> {
  user_id: string;
  status: MoodPostStatus;
}

export interface RecommendationItem {
  recommendation_id: string;
  product_id: string;
  quantity: number;
  product?: Product;
}

export interface Recommendation {
  id: string;
  mood_post_id: string;
  recommender_id: string;
  note: string;
  status: RecommendationStatus;
  created_at: string;
  items: RecommendationItem[];
}

export interface OrderItem {
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  product?: Product;
}

export interface Order {
  id: string;
  user_id: string;
  recommendation_id: string | null;
  total: number;
  delivery_fee: number;
  full_name: string;
  phone: string;
  address: string;
  payment_status: PaymentStatus;
  order_status: OrderStatus;
  transaction_uuid: string;
  payment_ref: string | null;
  created_at: string;
  items: OrderItem[];
}

export interface Report {
  id: string;
  reporter_id: string;
  mood_post_id: string | null;
  recommendation_id: string | null;
  reason: string;
  created_at: string;
}

export const MOOD_META: Record<
  MoodType,
  { label: string; emoji: string; badgeClass: string; desc: string }
> = {
  happy: {
    label: 'Happy',
    emoji: '😊',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-200',
    desc: 'Celebrate a good day',
  },
  stressed: {
    label: 'Stressed',
    emoji: '😣',
    badgeClass: 'bg-rose-100 text-rose-900 border-rose-200',
    desc: 'Take a deep breath',
  },
  sad: {
    label: 'Sad',
    emoji: '😢',
    badgeClass: 'bg-sky-100 text-sky-900 border-sky-200',
    desc: 'Needs gentle comfort',
  },
  tired: {
    label: 'Tired',
    emoji: '😴',
    badgeClass: 'bg-indigo-100 text-indigo-900 border-indigo-200',
    desc: 'Low on energy today',
  },
  excited: {
    label: 'Excited',
    emoji: '🤩',
    badgeClass: 'bg-pink-100 text-pink-900 border-pink-200',
    desc: 'Big joyful energy',
  },
  lonely: {
    label: 'Lonely',
    emoji: '🥺',
    badgeClass: 'bg-purple-100 text-purple-900 border-purple-200',
    desc: 'A warm reminder helps',
  },
};

export const CATEGORY_META: Record<
  Category,
  { label: string; emoji: string }
> = {
  chocolates: { label: 'Chocolates', emoji: '🍫' },
  candles: { label: 'Candles', emoji: '🕯️' },
  stationery: { label: 'Stationery', emoji: '📝' },
  accessories: { label: 'Accessories', emoji: '🎀' },
};

export const DELIVERY_FEE = 100;

export function formatRs(amount: number): string {
  return `Rs. ${amount}`;
}
