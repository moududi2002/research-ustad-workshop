# Classroom backend (Research Foundation Course — live activities)

পুরোনো `Research-Ustad-Class/backend` প্রায় হুবহু এখানে আনা হয়েছে। Database (MongoDB) আর data যেমন ছিল তেমনই থাকবে। শুধু login বদলেছে:

- Activity/ice-breaker-এর admin API আর socket এখন **LMS login** (`class_token` cookie) চেনে। LMS backend-কে জিজ্ঞেস করে (`GET /api/class/classroom/authz`) ব্যবহারকারী কে।
  - Admin / Super Admin: সব কাজ।
  - Teacher: শুধু নিজের class-এর activity, আর শুধু slide-এর ভেতরের কাজ (`start`, `next`, `goto`, `reveal`, live count দেখা)। Timer, close, end, reset, উত্তর লুকানো — শুধু admin।
- পুরোনো admin login (Bearer token) এখনো কাজ করে, যাতে বদলের সময় পুরোনো panel চালু রাখা যায়।
- `package.json`-এ আগে থেকে না থাকা তিনটা package যোগ করা হয়েছে: `@nestjs/event-emitter`, `@nestjs/schedule`, `puppeteer` (code এগুলো ব্যবহার করত)।

## Server-এ চালু করা

```bash
cd classroom-backend
cp ../../Research-Ustad-Class/backend/.env .env   # পুরোনো .env (পথ নিজের মতো)
# .env-এ যোগ করুন: LMS_API_URL=http://127.0.0.1:4000
# CORS_ORIGINS-এ https://workshop.researchustad.org থাকতে হবে
npm ci
npm run build
pm2 delete research-ustad-api        # পুরোনো class backend (একই নাম, একই port 4001)
pm2 start ecosystem.config.js && pm2 save
```

## Nginx (workshop.researchustad.org-এর server block-এ)

LMS-এর `/api/` আগের মতোই port 4000-এ যাবে। নিচের দুটো আরও নির্দিষ্ট path, তাই এগুলো classroom backend-এ যাবে:

```nginx
location /api/fc-batch01/ {
    proxy_pass http://127.0.0.1:4001;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}

location /classroom-socket.io/ {
    proxy_pass http://127.0.0.1:4001/socket.io/;
    proxy_http_version 1.1;
    proxy_set_header Upgrade $http_upgrade;
    proxy_set_header Connection "upgrade";
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_read_timeout 3600s;
}
```

তারপর `sudo nginx -t && sudo systemctl reload nginx`।

## Frontend (LMS) env — ঐচ্ছিক

সব default-এ একই site ধরা আছে, সাধারণত কিছু লাগবে না:

- `LMS_INTERNAL_API_URL` — Next.js server থেকে LMS backend (default: `NEXT_PUBLIC_API_URL`)। একই server-এ হলে `http://127.0.0.1:4000` দিলে দ্রুত হয়।
- `NEXT_PUBLIC_CLASSROOM_API_URL`, `NEXT_PUBLIC_CLASSROOM_SOCKET_URL` — খালি = একই site।
- `NEXT_PUBLIC_CLASSROOM_SOCKET_PATH` — default `/classroom-socket.io`।

## LMS-এ কী লাগবে

- Research Foundation Course-এর batch-এ program `rfc-2026` linked থাকতে হবে (একাধিক থাকলে পুরোনোটা Batch 01; অথবা LMS backend-এ `CLASSROOM_FC_BATCH01_BATCH_CODE=<batch code>`)।
- Routine-এ ৫টা class ক্রমানুসারে (module order, তারপর class order) → Class 01–05। প্রতিটি class-এ teacher assign করুন।
- Class শুরুর ৩ ঘণ্টা পর শেষ ধরা হয়। Routine-এ duration ৩ ঘণ্টার বেশি দিলে সময় বাড়ে, status "completed" দিলে সঙ্গে সঙ্গে শেষ।
- Classroom Management (admin menu) পাতায় কোন slide কোন LMS class-এর সাথে মিলেছে তা দেখা যায়।
