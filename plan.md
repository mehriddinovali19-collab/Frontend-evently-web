# 🚀 Evently — Frontend Ish Rejasi (Implementation Plan)

Ushbu hujjat **Evently** tadbirlarni boshqarish platformasining frontend qismini Postman API to'plami va Django REST Framework backendiga 100% mos holda bosqichma-bosqich qurish bo'yicha to'liq rejani o'z ichiga oladi.

> [!NOTE]
> Ishlash tartibi: Har bir Phase (bosqich) tugagach, ish to'xtatiladi, qilingan ishlar xulosa qilinadi, loyiha ishga tushirilib tekshiriladi va foydalanuvchidan `"continue"` (davom etish) buyrug'i olingandan keyingina keyingi bosqichga o'tiladi. Har bir bosqich bitganda ushbu faylda `[x]` belgisi qo'yiladi.

---

## 📑 Mundarija
1. [Backend & Texnologiyalar Steki](#-backend--texnologiyalar-steki)
2. [Postman & OpenAPI Endpointlar Inventari](#-postman--openapi-endpointlar-inventari)
3. [Funksiyalar va Endpointlar Mosligi (Gap Analysis)](#-funksiyalar-va-endpointlar-mosligi-gap-analysis)
4. [Bosqichma-bosqich Reja (Phases)](#-bosqichma-bosqich-reja-phases)
   - [Phase 0: Loyihani O'rnatish va Arxitektura](#phase-0-loyihani-ornatish-va-arxitektura-)
   - [Phase 1: Autentifikatsiya va Foydalanuvchi Holati](#phase-1-autentifikatsiya-va-foydalanuvchi-holati-)
   - [Phase 2: Asosiy Layout va Bosh Sahifa (Home)](#phase-2-asosiy-layout-va-bosh-sahifa-home-)
   - [Phase 3: Tadbirlar Katalogi va Batafsil Ko'rish Sahifasi](#phase-3-tadbirlar-katalogi-va-batafsil-korish-sahifasi-)
   - [Phase 4: Foydalanuvchi Amallari (Ro'yxatdan o'tish, Chiptalar, Saqlanganlar)](#phase-4-foydalanuvchi-amallari-)
   - [Phase 5: Telegram Bot Integratsiyasi](#phase-5-telegram-bot-integratsiyasi-)
   - [Phase 6: Tashkilotchi (Admin) Paneli va Boshqaruv](#phase-6-tashkilotchi-admin-paneli-va-boshqaruv-)
   - [Phase 7: Profil va Sozlamalar Sahifasi](#phase-7-profil-va-sozlamalar-sahifasi-)
   - [Phase 8: Jilo berish (Polish), Sinov va Hujjatlashtirish](#phase-8-jilo-berish-polish-sinov-va-hujjatlashtirish-)
5. [Dasturni Ishga Tushirish va Tekshirish Qo'llanmasi](#-dasturni-ishga-tushirish-va-tekshirish-qollanmasi)

---

## 🛠 Backend & Texnologiyalar Steki

- **Backend Base URL**: `http://13.61.105.126:8000` (Faqat `.env` dagi `VITE_API_URL` orqali ulanadi, kodda qattiq yozilmaydi).
- **Django Admin**: `http://13.61.105.126:8000/admin/` (Frontendda qayta yozilmaydi).
- **CORS Holati**: Serverda `Access-Control-Allow-Origin: http://localhost:5173` va barcha metodlar (`GET, POST, PUT, PATCH, DELETE, OPTIONS`) allaqachon yoqilgan.
- **Frontend Steki**:
  - **Framework**: React 18 + Vite + TypeScript (Strict rejim, umuman `any` siz).
  - **Dizayn & Stillar**: Tailwind CSS + shadcn/ui komponentlar kutubxonasi + Lucide React ikonkalari.
  - **Marshrutlash (Routing)**: React Router v6.
  - **Holat & Server So'rovlari**: TanStack Query v5 (React Query) + Axios (JWT avtomatik yangilash, 401/403/404/500 global interceptor).
  - **Formalar & Validatsiya**: React Hook Form + Zod.
  - **Grafiklar**: Recharts (Tashkilotchi tahliliy paneli uchun).
  - **Til**: O'zbek tili (Lotin yozuvida), kelgusida ko'p tillilik (i18n) qo'shishga mos arxitektura.
  - **Dizayn yo'nalishi**: Zamonaviy, minimal, och va to'q (Dark/Light) rejimlar, violet/indigo gradient aksentlari, yumshoq soyalar, rounded-2xl kartalar.

---

## 📡 Postman & OpenAPI Endpointlar Inventari

Backenddagi real mavjud endpointlar ro'yxati:

| Guruh | Metod | Endpoint | Auth | Tavsifi va Request/Response |
|---|---|---|---|---|
| **Auth** | `POST` | `/api/v1/auth/register/` | Ochiq | Yangi foydalanuvchi yaratish (`email, password, password_confirm, first_name, last_name, phone_number`) -> `201 Created` |
| **Auth** | `POST` | `/api/v1/auth/login/` | Ochiq | Tizimga kirish (`email, password`) -> `{ access: string, refresh: string }` |
| **Auth** | `POST` | `/api/v1/auth/token/refresh/` | Ochiq | Access tokenni yangilash (`refresh`) -> `{ access: string }` |
| **Auth** | `GET` | `/api/v1/auth/me/` | Bearer JWT | Joriy foydalanuvchi ma'lumotlari (`id, email, first_name, last_name, phone_number, role, telegram_chat_id, date_joined`) |
| **Auth** | `PATCH` | `/api/v1/auth/me/` | Bearer JWT | Profilni tahrirlash (`first_name, last_name, phone_number`) |
| **Events** | `GET` | `/api/v1/events/` | Ixtiyoriy/JWT | Tadbirlar ro'yxati (Query: `page, search, event_type, status, upcoming, date_from, date_to, ordering`) -> `PaginatedEventList` |
| **Events** | `GET` | `/api/v1/events/{id}/` | Ixtiyoriy/JWT | Bitta tadbir tafsilotlari -> `Event` |
| **Events** | `POST` | `/api/v1/events/` | Admin (JWT) | Yangi tadbir yaratish (`title, description, event_type, location, start_at, end_at, capacity`) -> `201 Created` |
| **Events** | `PATCH` | `/api/v1/events/{id}/` | Admin (JWT) | Tadbirni qisman tahrirlash -> `Event` |
| **Events** | `DELETE`| `/api/v1/events/{id}/` | Admin (JWT) | Tadbirni butunlay o'chirish -> `204 No Content` |
| **Events** | `POST` | `/api/v1/events/{id}/close/`| Admin (JWT) | Tadbirni muddatidan oldin yopish -> `Event` |
| **Events** | `GET` | `/api/v1/events/{id}/participants/` | Admin (JWT) | Tadbirga yozilgan qatnashuvchilar ro'yxati |
| **Registrations** | `POST` | `/api/v1/events/{id}/register/` | Bearer JWT | Foydalanuvchini tadbirga yozilishi |
| **Registrations** | `POST` | `/api/v1/events/{id}/unregister/` | Bearer JWT | Tadbirdan ro'yxatdan chiqish |
| **Registrations** | `GET` | `/api/v1/me/registrations/` | Bearer JWT | Foydalanuvchining o'z arizalari (Query: `page, status=active|cancelled`) |
| **Telegram** | `POST` | `/api/v1/notifications/telegram/link/` | Bearer JWT | Telegram hisobni ulash uchun bir martalik havola (`{ link: "https://t.me/<bot>?start=..." }`) |
| **Telegram** | `POST` | `/api/v1/notifications/telegram/confirm/` | X-Bot-Secret | Bot orqali tasdiqlash (Faqat Bot ichki API si) |

---

## 🔍 Funksiyalar va Endpointlar Mosligi (Gap Analysis)

So'ralgan funksiyalar va backend imkoniyatlari o'rtasidagi to'liq tahlil:

| So'ralgan Funksiya | Backendda Mavjudmi? | Amaliy Yechim |
|---|---|---|
| **Login / Register / Refresh** | ✅ Ha | Standart JWT oqimi to'liq amalga oshiriladi. |
| **Login with Telegram** | ❌ Yo'q (Telegram OAuth yo'q) | Foydalanuvchi profiliga kirgach, "Telegramni ulash" (Deep Link) orqali ulanadi. Login sahifasida tushunarli eslatma bo'ladi. |
| **Tadbir Rasmi (Cover Image)** | ❌ Yo'q (Event modelida file/image maydoni yo'q) | Tadbir turi (`seminar`, `masterclass`, `training`) bo'yicha chiroyli mavzuli gradient kartalar va moslangan zamonaviy illlyustratsiyalar/Unsplash rasmlari ko'rsatiladi. |
| **Tadbir Narxi (Price)** | ❌ Yo'q (Event modelida faqat `capacity` va `available_seats` bor) | Barcha tadbirlar "Bepul" (Free) sifatida ko'rsatiladi, joy soni va bo'sh o'rinlar real vaqtda nazorat qilinadi. |
| **Saralash & Filtrlash** | ✅ Ha (`event_type, status, upcoming, search, ordering`) | Barcha filtrlar API parametrlariga ulanadi. |
| **Shahar (City) bo'yicha filter** | ⚠️ Qisman (`location` matn maydoni) | Matnli qidiruv yoki mijoz (client-side) lokatsiya filtri orqali qulay qilinadi. |
| **Saqlanganlar (Favorites)** | ❌ Backendda alohida endpoint yo'q | `localStorage` orqali saqlanadi va to'liq reaktiv saqlanganlar sahifasi ishlaydi. |
| **Parolni O'zgartirish** | ❌ Backendda endpoint yo'q | Profil sahifasida hisob xavfsizligi bo'limida tushuntirish va administratorga murojaat qilish imkoniyati beriladi. |
| **QR Chipta (QR Ticket)** | ⚠️ Backendda faqat `registration.id` bor | Frontendda arizaning `id`, `event` va foydalanuvchi ma'lumotlarini o'z ichiga olgan haqiqiy QR-kod avtomatik generatsiya qilinadi. |
| **Tashkilotchi Tahliliy Grafikalari** | ⚠️ Maxsus analytics endpointi yo'q | Admin huquqiga ega foydalanuvchiga `/api/v1/events/` va `/participants/` dagi real ma'lumotlar (sig'im to'lish darajasi, arizachilar soni, tadbirlar holati) asosida Recharts grafiklari tuziladi. |
| **Ishtirokchilarni CSV ga eksport qilish**| ⚠️ Backendda json formatida | Frontendda qatnashuvchilar ro'yxatidan bevosita qulay CSV yuklab olish amalga oshiriladi. |

---

## 📋 Bosqichma-bosqich Reja (Phases)

### Phase 0: Loyihani O'rnatish va Arxitektura [x]
- [x] Vite + React 18 + TypeScript loyihasini yaratish (yoki mavjud papkaga to'g'ri o'rnatish).
- [x] Strict TypeScript konfiguratsiyasini sozlash (`noImplicitAny`, qat'iy turlar).
- [x] Tailwind CSS va PostCSS konfiguratsiyasi, ranglar palitrasi (Indigo/Violet aksent, neytral kulranglar), shriftlar (Inter).
- [x] `components.json` va shadcn/ui asosiy primitivlari (Button, Input, Card, Badge, Dialog, Dropdown, Skeleton, Toast/Sonner).
- [x] Loyiha papka strukturasini shakllantirish:
  - `/src/api` — Axios instansiyasi, interceptorlar, endpoint funksiyalari.
  - `/src/types` — Barcha Postman/OpenAPI modellari uchun 100% strict TypeScript turlari.
  - `/src/components` — Qayta ishlatiluvchi UI komponentlar, Dark/Light rejim tugmasi, Skeletonlar.
  - `/src/layouts` — Asosiy Navbar, Mobil Bottom Navigation, Sidebar, Footer.
  - `/src/pages` — Sahifalar komponentlari.
  - `/src/features` — Modulli mantiq (auth, events, tickets, organizer).
  - `/src/hooks` — Maxsus hooklar (`useAuth`, `useTheme`, `useDebounce`, `useFavorites`).
  - `/src/lib` — Yordamchi utilitalar (`utils.ts`, `date.ts`).
- [x] `.env` va `.env.example` yaratish (`VITE_API_URL=http://13.61.105.126:8000`, `VITE_TELEGRAM_BOT_USERNAME`).
- [x] Axios klientini yaratish:
  - `baseURL: import.meta.env.VITE_API_URL`
  - So'rov yuborilganda `accessToken` ni avtomatik `Authorization: Bearer <token>` ga biriktirish.
  - 401 xatolikda `/api/v1/auth/token/refresh/` orqali tokenni yangilash va so'rovni qayta yuborish.
  - 403, 404, 500 xatolarini ushlash va foydalanuvchiga xabar berish.
- [x] TanStack Query (QueryClientProvider) va React Router o'rnatish.

### Phase 1: Autentifikatsiya va Foydalanuvchi Holati [x]
- [x] Auth Types yaratish (`User`, `RoleEnum`, `TokenObtainPair`, `RegisterRequest`, `LoginRequest`).
- [x] Auth API metodlari (`loginApi`, `registerApi`, `refreshTokenApi`, `getMeApi`, `updateMeApi`).
- [x] `AuthContext` va `useAuth` hook:
  - `user`, `accessToken`, `refreshToken`, `isAuthenticated`, `isAdmin`, `login`, `register`, `logout`, `updateProfile`.
  - Tokenlarni xavfsiz `localStorage`da saqlash va ilova ochilganda `getMeApi` orqali profilni yuklash.
- [x] Himoyalangan yo'llar (`ProtectedRoute`, `AdminRoute`, `GuestRoute`).
- [x] Tizimga kirish sahifasi (`/login`):
  - Chiroyli modern forma (email, password), Zod validatsiya, xatoliklar ko'rsatilishi.
  - Muvaffaqiyatli kirganda Toast xabarnoma va oldingi sahifaga yo'naltirish.
- [x] Ro'yxatdan o'tish sahifasi (`/register`):
  - Ism, familiya, telefon raqami (`+998...`), email, parol va parolni tasdiqlash.
  - Zod validatsiya, avtomatik xatolarni ko'rsatish.
- [x] Tizimdan chiqish (Logout) funksiyasi (barcha tokenlarni tozalash va toza holatga o'tish).

### Phase 2: Asosiy Layout va Bosh Sahifa (Home) [x]
- [x] Yuqori Navbar (Desktop):
  - Evently logotipi (zamonaviy gradient ikonka bilan).
  - Qidiruv paneli, tadbirlar bo'limi, saqlanganlar, tashkilotchi paneli (faqat admin uchun).
  - Foydalanuvchi profili avatari va dropdown menyusi.
  - Kun/Tun (Dark/Light mode) almashish tugmasi.
- [x] Mobil Navigatsiya (Bottom Navigation):
  - Asosiy sahifa, Qidiruv/Tadbirlar, Saqlanganlar, Mening chiptalarim, Profil.
- [x] Footer qismi: Qisqacha ma'lumot, havolalar, Telegram bot havolasi, mualliflik huquqi.
- [x] Bosh sahifa (`/`):
  - **Hero bo'limi**: Jozibador sarlavha, tezkor qidiruv maydoni, tadbirlar turini tanlash tugmalari (`seminar`, `masterclass`, `training`).
  - **Kategoriya chiplari**: Barcha turlar bo'yicha tezkor filtrlar.
  - **Tavsiya etiladigan (Upcoming) tadbirlar karuseli/to'plami**: API dan `upcoming=true` bilan yuklanadi.
  - **Eng so'nggi tadbirlar ro'yxati**.
  - Har bir bo'lim uchun yuklanish holatlari (Skeletonlar), bo'sh holat (Empty state) va xatolik holati (Error state).

### Phase 3: Tadbirlar Katalogi va Batafsil Ko'rish Sahifasi [x]
- [x] Tadbirlar katalogi sahifasi (`/events`):
  - [x] Jonli qidiruv (Search input debounce bilan).
  - [x] Kengaytirilgan filtrlar paneli (Tadbir turi: `seminar, masterclass, training`, Holat: `open, full, closed, completed`, Faqat kelgusi: `upcoming`).
  - [x] Tartiblash (Ordering: eng yangi, boshlanish vaqti bo'yicha).
  - [x] Sahifalash (Pagination) yoki qulay sahifalar o'tish boshqaruvi.
  - [x] Natijalar soni ko'rsatgichi va tozalash (Clear filters) tugmasi.
  - [x] Tadbir kartasi (Event Card): sarlavha, sana va vaqt, joylashuv, bo'sh o'rinlar indikatori, holat nishoni (Badge), saqlash (bookmark) tugmasi.
- [x] Tadbir batafsil sahifasi (`/events/:id`):
  - [x] Katta banner va tadbir sarlavhasi.
  - [x] To'liq tavsif (Description).
  - [x] Aniq sana va vaqt (boshlanish va tugash vaqtlari, O'zbekcha formatda).
  - [x] Joylashuv va xarita havolasi (Google Maps / Yandex Maps ga o'tish tugmasi).
  - [x] Tashkilotchi ma'lumoti (`organizer_email`).
  - [x] O'rinlar holati: umumiy sig'im (`capacity`), band qilinganlar (`registered_count`), qolgan bo'sh o'rinlar (`available_seats`).
  - [x] Ro'yxatdan o'tish (Register) va Ro'yxatdan chiqish (Unregister) tugmasi.
  - [x] "Telegramda ulashish" va "Telegram botda ochish" tugmalari.

### Phase 4: Foydalanuvchi Amallari [x]
- [x] Tadbirga ro'yxatdan o'tish funksiyasi:
  - [x] Agar foydalanuvchi tizimga kirmagan bo'lsa, `/login` ga yo'naltirish.
  - [x] `POST /api/v1/events/{id}/register/` so'rovi, muvaffaqiyatli bo'lsa Toast xabari va ro'yxatdan o'tgan holatini yangilash.
  - [x] O'rin qolmagan bo'lsa yoki oldin yozilgan bo'lsa xatolik xabarini ko'rsatish.
- [x] Tadbirdan chiqish (Bekor qilish) funksiyasi:
  - [x] Tasdiqlash dialog oynasi (Modal: "Haqiqatan ham tadbirdan chiqmoqchimisiz?").
  - [x] `POST /api/v1/events/{id}/unregister/` chaqiruvi, joy bo'shatiladi va ro'yxat yangilanadi.
- [x] "Mening arizalarim / Chiptalarim" sahifasi (`/my-tickets` yoki `/my-events`):
  - [x] `GET /api/v1/me/registrations/` orqali ma'lumotlarni olish.
  - [x] Ikki tab: "Faol arizalar" (`active`) va "Bekor qilinganlar" (`cancelled`).
  - [x] Chipta kartasi: Tadbir tafsilotlari, ro'yxatdan o'tilgan sana, "Chiptani ko'rish / QR kod" tugmasi.
- [x] QR Chipta Modali (QR Ticket Modal):
  - [x] Chipta ID si, ishtirokchi ismi, tadbir nomi va boshlanish vaqti bilan chiroyli elektron chipta ko'rinishi.
  - [x] Haqiqiy QR-kod (skaner qilinganda chipta ma'lumotlarini ko'rsatadi).
- [x] Saqlangan tadbirlar (Favorites) sahifasi (`/favorites`):
  - [x] `localStorage` orqali boshqariluvchi saqlangan tadbirlar ro'yxati.
  - [x] Bitta tugma bilan saqlashdan chiqarish yoki tozalash.

### Phase 5: Telegram Bot Integratsiyasi [x]
- [x] Profil va Sozlamalardagi Telegram Bloki:
  - [x] Telegram holatini tekshirish (`user.telegram_chat_id` mavjud bo'lsa — "Bog'langan", bo'lmasa — "Bog'lanmagan").
  - [x] "Telegramni ulash" tugmasi: `POST /api/v1/notifications/telegram/link/` so'rovi orqali maxsus bir martalik havola (`link`) olish va foydalanuvchini botga yo'naltirish (`t.me/<bot>?start=...`).
- [x] Tadbir sahifasida Telegram amallari:
  - [x] "Telegramda ulashish" tugmasi (Telegram Share URL formati: `https://t.me/share/url?url=...&text=...`).
  - [x] "Telegram botda ochish" tugmasi (`https://t.me/<bot_username>?start=event_<id>`).
- [x] Eslatmalar haqida ma'lumot:
  - [x] Telegram orqali tadbirdan 1 kun va 1 soat oldin avtomatik eslatmalar yuborilishi haqida tushuntirish banneri.

### Phase 6: Tashkilotchi (Admin) Paneli va Boshqaruv [x]
- [x] Rolga asoslangan kirish nazorati: Faqat `role === 'admin'` bo'lgan foydalanuvchilar kira oladi (`/organizer/*`).
- [x] Tashkilotchi Boshqaruv Paneli (Dashboard — `/organizer`):
  - [x] Umumiy ko'rsatkichlar kartalari (Jami tadbirlar, faol tadbirlar, jami ro'yxatdan o'tganlar, o'rtacha to'lish foizi).
  - [x] Recharts orqali interaktiv grafiklar (Tadbirlar bo'yicha qatnashuvchilar taqsimoti, turlar bo'yicha statistika).
- [x] Tadbirlarni boshqarish ro'yxati (`/organizer`):
  - [x] Admin tomonidan yaratilgan tadbirlar jadvali.
  - [x] Har bir tadbir uchun "Tahrirlash", "Yopish" (`close/`), "O'chirish" (`delete/`), "Qatnashuvchilar", "Check-in" tugmalari.
- [x] Yangi tadbir yaratish va Tahrirlash modali (`EventFormModal.tsx`):
  - [x] Forma: Sarlavha, tavsif, tur (`seminar, masterclass, training`), joylashuv, boshlanish va tugash vaqti (`datetime-local`), sig'im (`capacity`).
  - [x] Zod validatsiya (Boshlanish vaqti tugash vaqtidan oldin bo'lishi shart).
  - [x] `POST /api/v1/events/` va `PATCH /api/v1/events/{id}/`.
- [x] Qatnashuvchilar ro'yxati modali (`AttendeesModal.tsx`):
  - [x] `GET /api/v1/events/{id}/participants/` orqali faol qatnashuvchilarni olish.
  - [x] Qatnashuvchilar jadvali (Ism-familiya, email, telefon raqami, ro'yxatdan o'tgan vaqti).
  - [x] Jonli qidiruv (ism va telefon bo'yicha filtr).
  - [x] CSV formatida eksport qilish tugmasi (bir zumda Excel/CSV fayl yuklanadi, UTF-8 BOM qo'llab-quvvatlaydi).
- [x] Chiptani tekshirish (Check-in) modali (`CheckInModal.tsx`):
  - [x] Qatnashuvchi ID, email yoki QR-kod JSON kodi orqali ro'yxatdan tekshirish va zalga kiritish.

### Phase 7: Profil va Sozlamalar Sahifasi [x]
- [x] Profil sahifasi (`/profile`):
  - [x] Foydalanuvchining shaxsiy ma'lumotlari kartasi (Ism, familiya, email, telefon raqami, ro'yxatdan o'tgan sana, foydalanuvchi roli).
  - [x] Profilni tahrirlash formasi: `PATCH /api/v1/auth/me/` orqali ism, familiya va telefon raqamini yangilash.
  - [x] Telegram integratsiyasi holati va boshqaruvi.
  - [x] Interfeys mavzusi (Yorug' / Qorong'i rejimni saqlash).

### Phase 8: Jilo berish (Polish), Sinov va Hujjatlashtirish [x]
- [x] 404 (Sahifa topilmadi) va Error Boundary (kutilmagan xatolar tutqichi) sahifalari.
- [x] Barcha sahifalarga SEO meta teglari va sarlavhalar (`<title>`, `<meta>`).
- [x] Moslashuvchanlik (Responsive Design QA): Mobil (360px+), planshet va desktop ekranlarda to'liq tekshiruv.
- [x] Ilova tezligi va yuklanishini optimallashtirish (React lazy loading, code-splitting).
- [x] Loyihani build qilish (`npm run build`) va TypeScript xatolarini tekshirish (`tsc --noEmit`).
- [x] `README.md` hujjatini yangilash: o'rnatish, `.env` sozlamalari, ishga tushirish va deploy qilish qo'llanmasi.

---

## 🏃 Dasturni Ishga Tushirish va Tekshirish Qo'llanmasi

1. **Kutubxonalarni o'rnatish**:
   ```bash
   npm install
   ```

2. **Muhit o'zgaruvchilari (`.env`)**:
   ```env
   VITE_API_URL=http://13.61.105.126:8000
   VITE_TELEGRAM_BOT_USERNAME=myeventlyBot
   ```

3. **Lokal serverni ishga tushirish**:
   ```bash
   npm run dev
   ```
   Dastur `http://localhost:5173` manzilida ishga tushadi.

4. **Kodni tekshirish**:
   ```bash
   npm run build
   ```
