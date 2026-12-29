import type {
  MoodBoardItem,
  MoodPost,
  Order,
  Product,
  Recommendation,
  Report,
} from '@/lib/types';
import productsJson from './products.json';

export const MOCK_PRODUCTS: Product[] = productsJson as Product[];

export const MOCK_MOOD_BOARD: MoodBoardItem[] = [
  {
    id: '22222222-2222-4222-8222-000000000001',
    mood: 'stressed',
    message:
      'Finals week is hitting really hard and my desk feels like a warzone. Something tiny, cozy, and sweet would help me breathe.',
    budget: 500,
    preferences: ['sweet', 'calming', 'study'],
    created_at: '2026-12-28T14:20:00Z',
    is_mine: false,
  },
  {
    id: '22222222-2222-4222-8222-000000000002',
    mood: 'tired',
    message:
      'Pulled three late nights finishing a project and forgot to rest. Looking for a little pick-me-up for the weekend.',
    budget: 400,
    preferences: ['cozy', 'vanilla', 'gentle'],
    created_at: '2026-12-28T09:15:00Z',
    is_mine: false,
  },
  {
    id: '22222222-2222-4222-8222-000000000003',
    mood: 'happy',
    message:
      'Just aced my presentation today and want to celebrate with a small surprise treat from a stranger! Surprise me!',
    budget: 600,
    preferences: ['pastel', 'cute', 'chocolate'],
    created_at: '2026-12-27T18:45:00Z',
    is_mine: true,
  },
  {
    id: '22222222-2222-4222-8222-000000000004',
    mood: 'sad',
    message:
      'Rainy weather and feeling a bit down after moving to a new room. A warm candle or notebook to write in sounds comforting.',
    budget: 550,
    preferences: ['warm', 'stationery', 'comfort'],
    created_at: '2026-12-27T11:30:00Z',
    is_mine: false,
  },
  {
    id: '22222222-2222-4222-8222-000000000005',
    mood: 'excited',
    message:
      'Starting my very first internship on Monday! Build me a cheerful starter kit so I walk in smiling.',
    budget: 450,
    preferences: ['stationery', 'aesthetic', 'pastel'],
    created_at: '2026-12-26T16:05:00Z',
    is_mine: false,
  },
  {
    id: '22222222-2222-4222-8222-000000000006',
    mood: 'lonely',
    message:
      'Most of my friends went home for the break and the hostel is super quiet tonight. A kind note and a tiny gift would mean a lot.',
    budget: 350,
    preferences: ['sweet', 'cute', 'warm note'],
    created_at: '2026-12-26T08:50:00Z',
    is_mine: false,
  },
];

export const MOCK_MY_POSTS: MoodPost[] = [
  {
    id: '22222222-2222-4222-8222-000000000003',
    user_id: 'demo-user-1',
    mood: 'happy',
    message:
      'Just aced my presentation today and want to celebrate with a small surprise treat from a stranger! Surprise me!',
    budget: 600,
    preferences: ['pastel', 'cute', 'chocolate'],
    status: 'open',
    created_at: '2026-12-27T18:45:00Z',
  },
  {
    id: '22222222-2222-4222-8222-000000000007',
    user_id: 'demo-user-1',
    mood: 'stressed',
    message:
      'Prepping for lab viva tomorrow morning. Really need something sweet and calming for my desk.',
    budget: 500,
    preferences: ['chocolate', 'candle'],
    status: 'open',
    created_at: '2026-12-25T15:10:00Z',
  },
];

export const MOCK_RECEIVED_RECOMMENDATIONS: Recommendation[] = [
  {
    id: '33333333-3333-4333-8333-000000000001',
    mood_post_id: '22222222-2222-4222-8222-000000000007',
    recommender_id: 'stranger-1',
    note: 'You have got this! Light the candle while you revise and reward yourself with chocolate after every chapter.',
    status: 'pending',
    created_at: '2026-12-26T12:00:00Z',
    items: [
      {
        recommendation_id: '33333333-3333-4333-8333-000000000001',
        product_id: MOCK_PRODUCTS[0].id,
        quantity: 1,
        product: MOCK_PRODUCTS[0],
      },
      {
        recommendation_id: '33333333-3333-4333-8333-000000000001',
        product_id: MOCK_PRODUCTS[2].id,
        quantity: 1,
        product: MOCK_PRODUCTS[2],
      },
    ],
  },
  {
    id: '33333333-3333-4333-8333-000000000002',
    mood_post_id: '22222222-2222-4222-8222-000000000003',
    recommender_id: 'stranger-2',
    note: 'Huge congrats on your presentation! Here is a truffle box and some cute stickers to celebrate your win.',
    status: 'pending',
    created_at: '2026-12-28T07:30:00Z',
    items: [
      {
        recommendation_id: '33333333-3333-4333-8333-000000000002',
        product_id: MOCK_PRODUCTS[1].id,
        quantity: 1,
        product: MOCK_PRODUCTS[1],
      },
      {
        recommendation_id: '33333333-3333-4333-8333-000000000002',
        product_id: MOCK_PRODUCTS[5].id,
        quantity: 1,
        product: MOCK_PRODUCTS[5],
      },
    ],
  },
];

export const MOCK_SENT_RECOMMENDATIONS: Recommendation[] = [
  {
    id: '33333333-3333-4333-8333-000000000003',
    mood_post_id: '22222222-2222-4222-8222-000000000001',
    recommender_id: 'demo-user-1',
    note: 'Exams pass so fast even when they feel endless. Take a break with chocolate and pastel pens!',
    status: 'pending',
    created_at: '2026-12-28T16:00:00Z',
    items: [
      {
        recommendation_id: '33333333-3333-4333-8333-000000000003',
        product_id: MOCK_PRODUCTS[0].id,
        quantity: 1,
        product: MOCK_PRODUCTS[0],
      },
      {
        recommendation_id: '33333333-3333-4333-8333-000000000003',
        product_id: MOCK_PRODUCTS[3].id,
        quantity: 1,
        product: MOCK_PRODUCTS[3],
      },
    ],
  },
];

export const MOCK_ORDERS: Order[] = [
  {
    id: '44444444-4444-4444-8444-000000000001',
    user_id: 'demo-user-1',
    recommendation_id: null,
    total: 580,
    delivery_fee: 100,
    full_name: 'Aarav Sharma',
    phone: '9800000000',
    address: 'Patan Durbar Square, Lalitpur',
    payment_status: 'paid',
    order_status: 'shipped',
    transaction_uuid: 'txn-demo-0001',
    payment_ref: '000AB12',
    created_at: '2026-12-24T11:20:00Z',
    items: [
      {
        order_id: '44444444-4444-4444-8444-000000000001',
        product_id: MOCK_PRODUCTS[4].id,
        quantity: 1,
        unit_price: 300,
        product: MOCK_PRODUCTS[4],
      },
      {
        order_id: '44444444-4444-4444-8444-000000000001',
        product_id: MOCK_PRODUCTS[3].id,
        quantity: 1,
        unit_price: 180,
        product: MOCK_PRODUCTS[3],
      },
    ],
  },
  {
    id: '44444444-4444-4444-8444-000000000002',
    user_id: 'demo-user-1',
    recommendation_id: '33333333-3333-4333-8333-000000000001',
    total: 450,
    delivery_fee: 100,
    full_name: 'Sita Gurung',
    phone: '9800000001',
    address: 'Thamel, Kathmandu',
    payment_status: 'paid',
    order_status: 'placed',
    transaction_uuid: 'txn-demo-0002',
    payment_ref: '000CD34',
    created_at: '2026-12-28T13:10:00Z',
    items: [
      {
        order_id: '44444444-4444-4444-8444-000000000002',
        product_id: MOCK_PRODUCTS[0].id,
        quantity: 1,
        unit_price: 150,
        product: MOCK_PRODUCTS[0],
      },
      {
        order_id: '44444444-4444-4444-8444-000000000002',
        product_id: MOCK_PRODUCTS[2].id,
        quantity: 1,
        unit_price: 200,
        product: MOCK_PRODUCTS[2],
      },
    ],
  },
];

export const MOCK_REPORTS: Report[] = [
  {
    id: '55555555-5555-4555-8555-000000000001',
    reporter_id: 'demo-user-2',
    mood_post_id: '22222222-2222-4222-8222-000000000006',
    recommendation_id: null,
    reason: 'Checking moderation workflow on anonymous post.',
    created_at: '2026-12-28T15:00:00Z',
  },
];

export function getProductById(id: string): Product | undefined {
  return MOCK_PRODUCTS.find((p) => p.id === id);
}

export function getRecommendationById(id: string): Recommendation | undefined {
  return [...MOCK_RECEIVED_RECOMMENDATIONS, ...MOCK_SENT_RECOMMENDATIONS].find(
    (r) => r.id === id,
  );
}
