# 🚀 Evently — Tadbirlarni Boshqarish Platformasi (Frontend)

**Evently** — O'zbekistondagi eng so'nggi IT seminarlar, master-klasslar va amaliy treninglarni topish, ro'yxatdan o'tish, QR-chiptalarni olish hamda tashkilotchilar uchun tadbirlar, ishtirokchilar va bildirishnomalarni boshqarishga mo'ljallangan zamonaviy veb-platforma.

Ushbu loyiha Django REST Framework backendiga to'liq integratsiya qilingan bo'lib, eng zamonaviy frontend texnologiyalari asosida strict TypeScript bilan ishlab chiqilgan.

---

## 🌟 Asosiy Imkoniyatlar

1. **Autentifikatsiya & Foydalanuvchi Profili**:
   - JWT orqali xavfsiz ro'yxatdan o'tish va tizimga kirish.
   - Avtomatik token yangilanishi (Silent refresh interceptor).
   - Shaxsiy ma'lumotlarni tahrirlash (Ism, familiya, telefon raqami).
   - Telegram bot bilan hisobni ulash (Deep link).

2. **Tadbirlar Katalogi & Qidiruv**:
   - Real vaqtda jonli qidiruv (Debounce bilan).
   - Tadbir turlari (`seminar`, `masterclass`, `training`) va holatlari (`open`, `full`, `closed`) bo'yicha filtrlash.
   - Boshlanish sanasi va yangiligi bo'yicha tartiblash (Ordering).
   - Bepul o'rinlar soni va sig'im foizi indikatori.

3. **Foydalanuvchi Amallari & QR Chiptalar**:
   - Bir bosishda tadbirga ro'yxatdan o'tish va arizani bekor qilish.
   - Chiroyli elektron QR-chipta modali (Tadbirga kirish uchun skanerlashga tayyor).
   - Sevimli tadbirlarni saqlash (Favorites).

4. **Tashkilotchi (Admin) Boshqaruv Markazi**:
   - Umumiy ko'rsatkichlar (KPI kartalari: Jami tadbirlar, faol tadbirlar, qatnashuvchilar, to'lish darajasi).
   - Recharts grafiklari: Tadbirlar to'lish darajasi va turlar bo'yicha taqsimot.
   - Yangi tadbir yaratish, tahrirlash, yopish va o'chirish.
   - Qatnashuvchilar ro'yxati va Microsoft Excel uchun moslashtirilgan UTF-8 BOM qo'llab-quvvatlovchi **CSV eksport**.
   - Tadbir zaliga kiritish va chiptalarni skanerlash (**Check-in modali**).
   - **Avtomatik Telegram Eslatmalar Hisoblagichi (Reminders Center)**: 24 soat va 1 soat oldin yuborilishi kerak bo'lgan eslatmalarni aniq soniyagacha hisoblaydi, holatlarini ko'rsatadi va xabarnoma shablonini taqdim etadi.

5. **Yuqori Unumdorlik & UI/UX**:
   - Kun/Tun (Dark/Light) rejimi.
   - Mobil moslashuvchanlik (Mobil bottom navigatsiya, ixcham kartalar).
   - React `lazy()` va dinamik chunking orqali chaqmoqdek tez yuklanish.
   - Dinamik SEO sarlavhalari (`<title>`, `<meta>`).
   - Xatoliklarni ushlovchi Error Boundary va zamonaviy 404 sahifasi.

---

## 🛠 Texnologiyalar Steki

- **Framework**: React 18, Vite 5, TypeScript (Strict rejim)
- **Dizayn & Stillar**: Tailwind CSS, shadcn/ui primitivlari, Lucide React ikonkalari
- **Marshrutlash (Routing)**: React Router v6
- **Server So'rovlari**: TanStack Query v5 (React Query), Axios
- **Formalar & Validatsiya**: React Hook Form, Zod
- **Grafiklar**: Recharts
- **Xabarnomalar**: Sonner (Toast)

---

## ⚙️ O'rnatish va Ishga Tushirish

### 1. Talablar
- Node.js: `v18.0.0` yoki undan yuqori
- npm yoki yarn

### 2. Repozitoriyani klonlash va bog'liqliklarni o'rnatish
```bash
git clone https://github.com/<username>/Project-evently-frontend.git
cd Project-evently-frontend/Frontend-evently-web
npm install
```

### 3. Muhit o'zgaruvchilarini sozlash (`.env`)
Loyiha ildizida `.env` faylini yarating (yoki `.env.example` dan nusxalang):

```env
VITE_API_URL=https://13.61.105.126.sslip.io
VITE_TELEGRAM_BOT_USERNAME=myeventlyBot
```

### 4. Dasturni dev rejimida ishga tushirish
```bash
npm run dev
```
Dastur brauzerda ochiladi: `http://localhost:5173`

### 5. Production uchun yig'ish (Build)
```bash
npm run build
```
Natija `dist/` papkasiga saqlanadi. Tekshirish uchun:
```bash
npm run preview
```

---

## 📁 Loyiha Strukturasi

```text
src/
├── api/             # Axios instansiyasi, interceptorlar va barcha backend endpointlari
├── components/      # Umumiy UI komponentlar (Navbar, Footer, ErrorBoundary, ThemeToggle)
│   ├── auth/        # Himoyalangan yo'llar (ProtectedRoute, AdminRoute, GuestRoute)
│   ├── events/      # EventCard, EventCover
│   ├── tickets/     # QrTicketModal
│   └── ui/          # shadcn/ui primitivlari (Button, Input, Badge, Dialog, Skeleton)
├── context/         # AuthContext va global autentifikatsiya holati
├── hooks/           # useAuth, usePageTitle, useFavorites, useDebounce
├── lib/             # Sana, qatnashuvchilar CSV, eslatmalar hisoblash utilitalari
├── pages/           # Sahifalar: Home, Events, EventDetail, MyTickets, Profile, NotFound
│   ├── auth/        # LoginPage, RegisterPage
│   └── organizer/   # Tashkilotchi Dashboard, AttendeesModal, CheckInModal, ReminderManagerModal
├── types/           # Barcha TypeScript turlari va interfeyslari
├── App.tsx          # Asosiy yo'naltirish, lazy loading va Error Boundary
└── main.tsx         # Kirish nuqtasi
```

---

## 🔔 Telegram Bot va Eslatmalar Boshqaruvi

1. **Bot bilan bog'lanish**: Foydalanuvchi profiliga kirib "Telegramni ulash" tugmasini bosadi va botga yo'naltiriladi (`/start <token>`).
2. **Admin Panel Eslatmalar Markazi**:
   - Tadbirlar ro'yxatida har bir tadbir uchun "Eslatma" tugmasi mavjud.
   - 24-soatlik va 1-soatlik eslatma muddatlari frontend tomonidan avtomatik hisoblab boriladi.
   - Vaqti yetganda tugma ajratib ko'rsatiladi va admin tayyor formatlangan xabarni bir bosishda nusxalab yuborishi yoki tizimda yuborilgan deb belgilashi mumkin.

---

## 📄 Litsenziya
Loyiha ta'lim va tijoriy foydalanish uchun ochiq. Barcha huquqlar himoyalangan.
