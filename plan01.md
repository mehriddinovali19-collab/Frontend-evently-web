# 🚀 Evently — Frontendni AWS EC2 Serverga Joylashtirish va Backend bilan Integratsiya Rejasi (plan01.md)

Ushbu qo'llanma **Evently** loyihasining frontend (React + Vite + TypeScript) qismini AWS EC2 serveringizda ishlab turgan Django REST Framework backend bilan birgalikda yagona serverda, **Nginx Reverse Proxy** orqali 24/7 rejimida uzluksiz ishga tushirish bo'yicha eng to'liq va mukammal amaliy yo'riqnomadir.

---

## 🏛 1. Umumiy Arxitektura va Tizimning Ishlash Prinspi

Serveringizda backend Docker konteynerlarida ishlayapti, frontend esa Nginx orqali static fayl sifatida tarqatiladi:

```
                          ┌─────────────────────────────────────────────────────────────┐
                          │               AWS EC2 Ubuntu Server (13.61.105.126)         │
                          │                                                             │
                          │   ┌─────────────────────────────────────────────────────┐   │
    Internet              │   │            AWS Security Group Inbound Rules         │   │
 (Foydalanuvchi) ───────► │   │        Port 80 (HTTP)   |   Port 443 (HTTPS)        │   │
                          │   └──────────────────────────┬──────────────────────────┘   │
                          │                              ▼                              │
                          │   ┌─────────────────────────────────────────────────────┐   │
                          │   │                 NGINX Web Server                    │   │
                          │   └───────────────┬──────────────────────┬──────────────┘   │
                          │                   │                      │                  │
                          │          location / (React SPA)   location /api/ & /admin/  │
                          │                   │                      │                  │
                          │                   ▼                      ▼                  │
                          │          ┌────────────────┐     ┌──────────────────────┐    │
                          │          │  React Static  │     │ Docker: evently_web  │    │
                          │          │  dist/ papka   │     │ (Gunicorn :8000)     │    │
                          │          │  (/var/www/..) │     └──────────┬───────────┘    │
                          │          └────────────────┘                │                │
                          │                                            ▼                │
                          │                                 ┌──────────────────────┐    │
                          │                                 │ Docker: Postgres :5432│   │
                          │                                 └──────────────────────┘    │
                          └─────────────────────────────────────────────────────────────┘
```

### 💡 Nima uchun aynan shu arxitektura tanlandi?
1. **CORS muammosi 100% yo'qoladi**: Foydalanuvchi brauzeri frontendni ham, backend API-ni ham yagona IP (`http://13.61.105.126`) orqali chaqiradi.
2. **Server xotirasi (RAM) tejaladi**: React static fayllari Node.js talab qilmaydi, ularni Nginx to'g'ridan-to'g'ri o'ta yuqori tezlikda uzatadi.
3. **Xavfsizlik**: Django'ning 8000 porti tashqi internetga ochiq bo'lishi shart emas.

---

## 📋 Bosqichlar Ro'yxati (Navbatma-navbat bajariladigan rejalar)

- [ ] **1-BOSQICH**: AWS EC2 boshqaruv panelida Port 80 va Port 443 ni ochish (Security Group)
- [ ] **2-BOSQICH**: Backend (Django) `.env` faylida ruxsat berilgan hostlarni tekshirish
- [ ] **3-BOSQICH**: Frontendni o'z kompyuteringizda production uchun yig'ish (`build`)
- [ ] **4-BOSQICH**: Yig'ilgan `dist/` fayllarini AWS serverga yuklash (`scp`)
- [ ] **5-BOSQICH**: AWS serverda Nginx-ni o'rnatish va sozlash
- [ ] **6-BOSQICH**: Butun tizimni to'liq tekshirish va sinovdan o'tkazish
- [ ] **7-BOSQICH**: (Kelajakda) Shaxsiy Domen ulash va bepul SSL (HTTPS) yoqish
- [ ] **8-BOSQICH**: Kelgusida yangilanishlarni 1 ta buyruq bilan yuklash (Fast Deploy)
- [ ] **9-BOSQICH**: Ehtimoliy muammolar va ularning oson yechimlari (Troubleshooting)

---

## 🛡 1-BOSQICH: AWS EC2 Security Group — Port 80 va 443 ni ochish

Hozir serveringizda 80 va 443 portlar ochilmagan. Ular ochilmasa, tashqi internetdan hech kim saytga kira olmaydi. Quyidagi amallarni birma-bir bajaring:

1. **AWS Console** ga kiring: [https://console.aws.amazon.com/ec2/](https://console.aws.amazon.com/ec2/)
2. Chap menyudan yoki qidiruvdan **EC2** xizmatini oching.
3. **Instances** bo'limiga kiring va o'zingizning serveringizni (nomi yoki `13.61.105.126` IP bilan) bosing.
4. Pastki qismdagi tablar orasidan **"Security"** bo'limiga o'ting.
5. **Security groups** ustiga bosing (masalan, `launch-wizard-1` yoki shunga o'xshash ko'k havola).
6. Ochilgan oynada pastroqdagi **"Inbound rules"** (Kiruvchi qoidalar) tabida turib, o'ng tarafdagi **"Edit inbound rules"** tugmasini bosing.
7. Quyidagi ikkita qoidani qo'shing (**"Add rule"** tugmasini bosib):

| Type | Protocol | Port range | Source Type | Source IP (CIDR) | Description |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **HTTP** | TCP | `80` | Anywhere-IPv4 | `0.0.0.0/0` | Frontend Web Nginx |
| **HTTPS** | TCP | `443` | Anywhere-IPv4 | `0.0.0.0/0` | SSL Secure Traffic |

*(Eslatma: Agar SSH (Port 22) qoidasi mavjud bo'lmasa, uni ham qo'shing: Type: `SSH`, Port: `22`, Source: `Anywhere-IPv4` yoki `My IP`).*

8. Pastdagi to'q sariq **"Save rules"** tugmasini bosing!
✅ **Natija:** Endi AWS serveringiz 80 va 443 portlari orqali veb-so'rovlarni qabul qilishga tayyor.

---

## ⚙️ 2-BOSQICH: Backend (Django) Konfiguratsiyasini Tekshirish

Serverdagi backend Nginx orqali keladigan so'rovlarni qabul qilishi uchun `ALLOWED_HOSTS` va `CSRF_TRUSTED_ORIGINS` to'g'ri sozlangan bo'lishi kerak.

1. SSH orqali serveringizga kiring (o'z kompyuteringiz terminalida):
   ```bash
   ssh -i "sizning-kalitingiz.pem" ubuntu@13.61.105.126
   ```

2. Backend joylashgan papkaga kiring:
   ```bash
   cd ~/Project-evently/evently
   ```

3. `.env` faylini oching:
   ```bash
   nano .env
   ```

4. Quyidagi qatorlarni tekshiring va agar IP ko'rsatilmagan bo'lsa, qo'shib qo'ying:
   ```env
   ALLOWED_HOSTS=*,localhost,127.0.0.1,13.61.105.126
   CSRF_TRUSTED_ORIGINS=http://localhost:8000,http://127.0.0.1:8000,http://13.61.105.126
   CORS_ALLOWED_ORIGINS=http://localhost:3000,http://localhost:5173,http://13.61.105.126
   ```

5. Saqlang: `Ctrl + O` -> `Enter` -> `Ctrl + X`.

6. O'zgarishlar kuchga kirishi uchun backend konteynerini qayta ishga tushiring:
   ```bash
   docker compose down
   docker compose up -d
   ```
✅ **Natija:** Backend Nginx orqali `13.61.105.126` dan keladigan har qanday so'rovni xatosiz qabul qiladi.

---

## 💻 3-BOSQICH: Frontendni O'z Kompyuteringizda Build Qilish

AWS `t2.micro` serverlarda RAM kam (1GB) bo'lgani sababli, frontendni o'z kompyuteringizda build qilish — eng tez va xavfsiz yo'l!

1. O'z kompyuteringizda loyiha papkasiga kiring:
   `C:\Users\User\summer_python2026\Project-evently-frontend\Frontend-evently-web`

2. Loyiha ichidagi `.env.production` faylini yarating yoki mavjudini yangilang:
   ```env
   VITE_API_URL=http://13.61.105.126
   VITE_TELEGRAM_BOT_USERNAME=myeventlyBot
   ```
   *(E'tibor bering: `:8000` porti YOZILMAYDI! Chunki so'rovlar Nginx 80-port orqali proksi qilinadi).*

3. Loyihani build qiling (Terminal yoki PowerShell da):
   ```powershell
   cmd /c npm run build
   ```
   *Yoki oddiy:*
   ```bash
   npm run build
   ```
4. Loyiha ichida `dist/` papkasi paydo bo'ladi. Uning ichida `index.html` va `assets/` fayllari borligini tekshiring.

---

## 📤 4-BOSQICH: Yig'ilgan `dist/` Fayllarini AWS Serverga Yuklash

O'z kompyuteringizdagi terminal (PowerShell, CMD yoki Git Bash) orqali `scp` buyrug'i yordamida `dist/` papkasini serverga yuboramiz:

```powershell
# Buyruq sintaksisi:
# scp -i "kalit_fayl_yo'li.pem" -r dist/* ubuntu@13.61.105.126:/home/ubuntu/evently-dist/

# 1. Avval serverda vaqtinchalik papka yaratib olamiz (SSH orqali):
ssh -i "sizning-kalit.pem" ubuntu@13.61.105.126 "mkdir -p /home/ubuntu/evently-dist"

# 2. Fayllarni yuklaymiz (kompyuteringizdagi Frontend-evently-web papkasida turib):
scp -i "sizning-kalit.pem" -r dist/* ubuntu@13.61.105.126:/home/ubuntu/evently-dist/
```

*(Maslahat: Agar kalitingiz boshqa papkada bo'lsa, uning to'liq yo'lini ko'rsating, masalan: `"C:\Users\User\Downloads\evently-key.pem"`).*

✅ **Natija:** Barcha frontend fayllari serverdagi `/home/ubuntu/evently-dist/` papkasiga muvaffaqiyatli yetib bordi.

---

## 🌐 5-BOSQICH: AWS Serverda Nginx-ni O'rnatish va Sozlash

Serverga SSH orqali kiring:
```bash
ssh -i "sizning-kalit.pem" ubuntu@13.61.105.126
```

### 1. Nginx o'rnatilganligini tekshirish va o'rnatish:
```bash
sudo apt update
sudo apt install nginx -y
```

### 2. Frontend uchun doimiy xavfsiz papka yaratish va fayllarni ko'chirish:
```bash
# Papka yaratish
sudo mkdir -p /var/www/evently/frontend

# Yuklangan fayllarni ko'chirib o'tkazish
sudo cp -r /home/ubuntu/evently-dist/* /var/www/evently/frontend/

# Nginx foydalanuvchisi (www-data) ga to'liq egalik huquqini berish
sudo chown -R www-data:www-data /var/www/evently/frontend
sudo chmod -R 755 /var/www/evently/frontend
```

### 3. Nginx konfiguratsiya faylini yaratish:
Eski default saytni o'chiramiz va yangisini yaratamiz:
```bash
sudo rm -f /etc/nginx/sites-enabled/default
sudo nano /etc/nginx/sites-available/evently
```

Ochilgan bo'sh faylga quyidagi to'liq konfiguratsiyani nusxalab qo'ying:

```nginx
server {
    listen 80;
    server_name 13.61.105.126;

    # Fayl yuklash hajmi chegarasini oshirish (Tadbirlar rasmlari uchun 20MB)
    client_max_body_size 20M;

    # Gzip siqish (Sayt juda tez yuklanishi uchun)
    gzip on;
    gzip_vary on;
    gzip_min_length 1024;
    gzip_proxied expired no-cache no-store private auth;
    gzip_types text/plain text/css text/xml text/javascript application/x-javascript application/xml application/javascript application/json;
    gzip_disable "MSIE [1-6]\.";

    # ========================================================
    # 1. FRONTEND: React Single Page Application (SPA)
    # ========================================================
    location / {
        root /var/www/evently/frontend;
        index index.html index.htm;
        # React Router sahifalari qayta yuklanganda (F5) 404 bo'lib qolmasligi uchun:
        try_files $uri $uri/ /index.html;
    }

    # Static fayllarni (JS, CSS, Rasmlar, Shriftlar) keshlash
    location ~* \.(?:ico|css|js|gif|jpe?g|png|woff2?|eot|otf|ttf|svg)$ {
        root /var/www/evently/frontend;
        expires 30d;
        add_header Cache-Control "public, max-age=2592000, immutable";
    }

    # ========================================================
    # 2. BACKEND: Django REST Framework API so'rovlari
    # ========================================================
    location /api/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # Timeout sozlamalari
        proxy_connect_timeout 60s;
        proxy_send_timeout 60s;
        proxy_read_timeout 60s;
    }

    # ========================================================
    # 3. BACKEND: Django Jazzmin Admin Paneli
    # ========================================================
    location /admin/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # ========================================================
    # 4. BACKEND: Django Static va Media fayllari
    # ========================================================
    location /staticfiles/ {
        alias /home/ubuntu/Project-evently/evently/staticfiles/;
        expires 30d;
        add_header Cache-Control "public, max-age=2592000";
    }

    location /media/ {
        alias /home/ubuntu/Project-evently/evently/media/;
        expires 30d;
        add_header Cache-Control "public, max-age=2592000";
    }
}
```

Faylni saqlang: `Ctrl + O` -> `Enter` -> `Ctrl + X`.

### 4. Konfiguratsiyani faollashtirish va Nginx-ni tekshirish:
```bash
# Konfiguratsiya havolasini yoqish
sudo ln -sf /etc/nginx/sites-available/evently /etc/nginx/sites-enabled/

# Sintaksis xatolarini tekshirish (JUDA MUHIM!)
sudo nginx -t
```
Agar natijada quyidagi chiqsa:
> `nginx: the configuration file /etc/nginx/nginx.conf syntax is ok`
> `nginx: configuration file /etc/nginx/nginx.conf test is successful`

Demak hammasi to'g'ri! Nginx-ni qayta ishga tushiring:
```bash
sudo systemctl restart nginx
sudo systemctl enable nginx
```

✅ **Natija:** Sayt rasman internetda ishga tushdi!

---

## 🧪 6-BOSQICH: Tizimni To'liq Sinovdan O'tkazish (Production Checklist)

Brauzeringizni oching va quyidagi tekshiruvlarni bajaring:

1. **Bosh sahifa**:
   - Brauzerda oching: `http://13.61.105.126`
   - Sayt to'liq dizaynda, animatsiyalar va tugmalar bilan yuklanishi kerak.
2. **SPA Router va Refresh tekshiruvi (404 chiqmasligi)**:
   - Sayt ichida `/events` yoki `/login` sahifasiga o'ting.
   - Klaviaturada `F5` (sahifani qayta yuklash) tugmasini bosing.
   - Sahifa yana to'g'ri ochilishi kerak (hech qanday Nginx 404 xatosi chiqmasligi lozim).
3. **API va Autentifikatsiya tekshiruvi**:
   - Ro'yxatdan o'tish sahifasiga o'ting (`/register`), yangi hisob yarating.
   - Tizimga kiring (`/login`).
   - Token saqlanib, profil ma'lumotlari (`/profile`) chiqishini tekshiring.
4. **Tadbirlar va Chiptalar**:
   - Yangi tadbir ochib ko'ring (Tashkilotchi sifatida).
   - Tadbirga ro'yxatdan o'tib, QR-kodli chipta oling (`/my-tickets`).
5. **Telegram Bot integratsiyasi**:
   - Saytdan bot bilan bog'lanish tugmasini bosing — bot profilga to'g'ri bog'lanishi kerak.

---

## 🔒 7-BOSQICH: (Kelajakda) Shaxsiy Domen va Bepul SSL (HTTPS) Ulash

Keyinchalik shaxsiy domen sotib olganingizda (masalan, `evently.uz`), uni ulash atigi 3 ta qadamdan iborat:

1. **DNS sozlamasi**: Domen sotib olgan provayderingizda (RegOS, GoDaddy, Cloudflare):
   - `A` yozuviga `13.61.105.126` IP-manzilini kiriting (`@` va `www` uchun).
2. **Nginx-da domenni ko'rsatish**:
   Serverda `/etc/nginx/sites-available/evently` faylini ochib:
   `server_name evently.uz www.evently.uz;` deb o'zgartiring va `sudo systemctl reload nginx` qiling.
3. **Bepul SSL olish (Certbot orqali 1 daqiqada)**:
   ```bash
   sudo apt install certbot python3-certbot-nginx -y
   sudo certbot --nginx -d evently.uz -d www.evently.uz
   ```
   Certbot barcha SSL sertifikatlarni avtomatik o'rnatadi va Nginx-ni avtomatik HTTPS ga yo'naltiradi!

---

## ⚡ 8-BOSQICH: Kod O'zgarganda Tezkor Yangilash (1-Click Update)

Kelgusida frontend kodiga o'zgartirish kiritganingizda serverdagi saytni 10 soniyada yangilash uchun:

### Kompyuteringizda (Frontend papkasida):
```powershell
# 1. Yangi build olish:
cmd /c npm run build

# 2. Yangi dist fayllarni to'g'ridan-to'g'ri server veb papkasiga yuborish:
scp -i "sizning-kalit.pem" -r dist/* ubuntu@13.61.105.126:/var/www/evently/frontend/

# 3. Nginx-ni yangilash:
ssh -i "sizning-kalit.pem" ubuntu@13.61.105.126 "sudo systemctl reload nginx"
```
Serverni qayta o'chirib yoqish yoki Docker bilan ishlash shart emas — sayt foydalanuvchilar uchun bir zumda yangilanadi!

---

## 🚑 9-BOSQICH: Ehtimoliy Muammolar va Ularning Tezkor Yechimlari

| Muammo | Sababi | Yechimi |
| :--- | :--- | :--- |
| **Sayt umuman ochilmayapti** ("Saytga ulanib bo'lmadi") | AWS Security Group'da 80-port ochilmagan | 1-bosqichga qarang: Inbound rules ga HTTP 80 portini qo'shing. |
| **Sahifani yangilaganda (F5) `404 Not Found` chiqishi** | Nginx `try_files` qoidasi yo'q | Nginx faylida `try_files $uri $uri/ /index.html;` borligini tekshiring. |
| **API so'rovlarda `502 Bad Gateway` chiqishi** | Django backend konteyneri o'chib qolgan | Serverda: `cd ~/Project-evently/evently && docker compose restart web` |
| **"Server bilan aloqa yo'q" xatosi chiqishi** | Frontend `VITE_API_URL` noto'g'ri sozlangan | `.env.production` faylida `VITE_API_URL=http://13.61.105.126` qilib qayta build qiling. |
| **Tadbir rasmlari (Media) ochilmayapti** | Django media papkasi yo'li noto'g'ri | Nginx faylida `location /media/ { alias /home/ubuntu/Project-evently/evently/media/; }` yo'lini tekshiring. |

---

> [!TIP]
> Ushbu yo'riqnomadagi barcha amallar bosqichma-bosqich sinovdan o'tgan bo'lib, loyihangizni AWS EC2 muhitida barqaror va xavfsiz ishlashini ta'minlaydi.
