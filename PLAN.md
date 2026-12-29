# MoodMart: PLAN.md

> **AI agent:** read this whole file at the start of every session. Use these table, column and route names exactly. Build one phase at a time, stop when its checks pass, and ask before changing the schema.

## 1. The idea

*"Sometimes, a stranger knows just what you need."*

1. A user anonymously posts a mood, a short message, a budget and preferences.
2. Another user sees the post and builds a surprise package from the shop catalog, with a short note.
3. The poster views the package and decides whether to buy it.
4. They pay through the eSewa sandbox, and the order appears in their account.

The shop also works normally, without posting a mood.

**Out of scope:** real delivery, live payments, chat, strangers paying for gifts, ratings, AI recommendations.

## 2. Stack

| Part | Choice |
|---|---|
| Framework | Next.js (latest, App Router, TypeScript) |
| Styling | Tailwind CSS |
| Database and auth | Supabase (Postgres, Auth, Row Level Security) |
| Supabase libraries | `@supabase/supabase-js`, `@supabase/ssr` |
| Cart state | Zustand with `persist` (localStorage) |
| Validation | Zod |
| Payments | eSewa ePay v2 sandbox |
| Hosting | Vercel |

## 3. Roles

| Role | Can do |
|---|---|
| Visitor | Browse products and the mood board, use the cart |
| Customer | Post moods, recommend to others, buy, see own orders, report content |
| Admin | All of the above, plus manage products, update order status, hide content |

"Poster" and "stranger" are not separate roles. Any customer can be either.

## 4. Pages (6)

| # | Route | Contents | Login |
|---|---|---|---|
| 1 | `/` | Hero, how it works (3 steps), featured products, latest moods | No |
| 2 | `/shop` | Grid, search, category and price filters, product details modal | No |
| 3 | `/moods` | Post-a-mood form, anonymous board, "Cheer them up" panel to build a package | To post or recommend |
| 4 | `/checkout` | Delivery form, summary, eSewa button, success/failure message | Yes |
| 5 | `/account` | Login/signup when logged out. Tabs: My moods and packages received, Packages sent, Orders | Own data |
| 6 | `/admin` | Tabs: Products, Orders, Reports | Admin |

**Shared:** navbar, cart drawer, toasts, and loading, empty and error states.

**Checkout modes:** `/checkout` buys the cart. `/checkout?rec=<id>` buys a received package and leaves the cart untouched.

## 5. Design

Follow the team's mockup, saved as `design/reference.png` (1366 x 768). Every page uses the same frame.

| Part | Spec (desktop) |
|---|---|
| Background | Plaid pattern (CSS below) |
| Header | Full width, 160px high, solid `#F1E9CC` |
| Logo | White rounded square, about 122 x 115px, top left, links to `/`. File: `/public/logo.png` |
| Nav | 4 white pills, about 242 x 106px, radius 9999px, evenly spaced: **Home, Shop, Mood Board, Account** |
| Content panel | One large white panel at 75% opacity, radius 70px, about 80px side margins, 50px below the header |

```css
body {
  background-color: #F0EBCE;
  background-image:
    linear-gradient(90deg, rgb(190 60 60/.34) 0 51px, transparent 51px 103px,
      rgb(180 160 50/.28) 103px 116px, rgb(140 40 70/.38) 116px 167px,
      rgb(180 160 50/.28) 167px 180px, transparent 180px),
    linear-gradient(180deg, rgb(190 60 60/.34) 0 51px, transparent 51px 103px,
      rgb(180 160 50/.28) 103px 116px, rgb(140 40 70/.38) 116px 167px,
      rgb(180 160 50/.28) 167px 180px, transparent 180px);
  background-size: 232px 232px;
  background-position: 90px 10px;
}
```

- Build the frame in HTML and CSS. Don't use the mockup as a background image.
- The panel grows with its content and the page scrolls.
- Text and buttons: plum `#4C1D4F`. Font: Poppins. Cards inside the panel are solid white.
- **Cart:** a floating round button at the bottom right that opens the drawer. It shows the item count.
- **Checkout and Admin** have no pill. Reach checkout from the cart, and admin from a link on the account page (admins only).
- The active pill has a plum fill with white text.
- **Below 768px:** header about 80px, smaller logo, and the 4 pills in a bottom bar. Panel margins 12px, radius 24px. Move the cart button above the bar.
- Moods: happy, stressed, sad, tired, excited, lonely, each with an emoji. Prices shown as `Rs. 150`. Product images in `/public/products/`.

## 6. Folder structure

```
app/
  page.tsx
  shop/page.tsx
  moods/page.tsx
  checkout/page.tsx
  account/page.tsx
  admin/page.tsx
  api/orders/route.ts
  api/payment/esewa/success/route.ts
  api/payment/esewa/failure/route.ts
components/
lib/supabase/{client,server,admin,proxy}.ts
lib/{esewa,validation}.ts
store/cart.ts
data/products.json
supabase/schema.sql
proxy.ts
```

## 7. Database

Save as `supabase/schema.sql` and run it once in the Supabase SQL Editor on a new project. Money is stored as whole rupees.

## 8. Backend

| Action | How |
|---|---|
| Sign up, log in, log out | Supabase Auth, email and password |
| List and search products | Select from `products` |
| Read mood board | Select from the `mood_board` view, never from `mood_posts` |
| Post or close a mood | Insert, or update `status` to `closed` |
| Send a package | RPC `submit_recommendation` |
| Decline a package | RPC `decline_recommendation` |
| Create an order | `POST /api/orders` |
| Verify payment | `GET /api/payment/esewa/success`, then RPC `mark_order_paid` |
| Admin actions | Direct queries, protected by RLS |

## 9. eSewa sandbox

- Form POST: `https://rc-epay.esewa.com.np/api/epay/main/v2/form`
- Status check: `https://rc.esewa.com.np/api/epay/transaction/status/`
- Product code: `EPAYTEST`
- Test secret: `8gBm/:&EnhH.1/q`
- Test login: ID `9806800001`, password `Nepal@123`, token `123456`

## 10. Safety and privacy

- The mood board never shows a user's name, ID or email.
- Strangers never see the poster's address, phone or orders.
- Both forms say: "Don't share your name, phone number or address."
- Posts and packages have a Report button. Admins can hide them.
- Block messages and notes that contain phone numbers, emails or links.
- A mood post is not crisis support. If a message suggests self-harm, don't publish it. Show a kind note asking them to contact someone they trust or local emergency services.
- The keyword and pattern checks must run in the database or a server route, not only in the browser. Add them in Phase 3 as a trigger on `mood_posts` and `recommendations`.

## 11. Environment variables

```
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SECRET_KEY=          # server only
NEXT_PUBLIC_SITE_URL=http://localhost:3000
ESEWA_PRODUCT_CODE=EPAYTEST
ESEWA_SECRET_KEY=             # server only
ESEWA_FORM_URL=
ESEWA_STATUS_URL=
```

## 12. Build phases

### Phase 0: Setup
- [ ] `npm run dev` works
- [ ] First commit pushed to GitHub, `.env.local` ignored

### Phase 1: UI with mock data
- [ ] All pages work at 380 px and on desktop
- [ ] Search and filters work
- [ ] Cart survives a refresh

### Phase 2: Database and auth
- [ ] Schema runs without errors
- [ ] A new signup creates a `profiles` row
- [ ] A customer cannot open `/admin`

### Phase 3: Mood flow
- [ ] Test with two accounts in two browsers
- [ ] Over-budget packages are rejected
- [ ] One user cannot read another's posts or orders

### Phase 4: Checkout and payment
- [ ] A sandbox payment marks the order `paid` and lowers stock
- [ ] Refreshing the success URL does not lower stock again
- [ ] An edited or fake success URL is rejected

### Phase 5: Admin
- [ ] Changes appear in the shop and account pages

### Phase 6: Deploy
- [ ] Payment redirects back to the live site
