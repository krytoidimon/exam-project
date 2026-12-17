# exam-project

Учебное приложение «Библиотека»: регистрация и вход через Supabase Auth,
роли `user` / `admin` в таблице `profiles`, панель администратора с CRUD по таблице `books`.

**Стек:** Node.js, Express 5, Vite, Tailwind CSS 4, Supabase (Auth + Postgres).

## Установка

```bash
npm install
```

## Supabase

1. Создайте проект на https://supabase.com.
2. SQL Editor → New query → вставьте содержимое `supabase/schema.sql` → Run.
3. Authentication → Providers → Email: для экзамена удобно отключить «Confirm email».
4. Project Settings → API: скопируйте **Project URL** и **anon public key** в файл `.env`:

```
PORT=3000
VITE_SUPABASE_URL=https://xxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJ...
```

## Сборка и запуск

```bash
npm run build   # сборка фронтенда из src/ в public/
npm start       # Express-сервер на http://localhost:3000
```

Для разработки: `npm run dev`. Проверка сборки: `npm run preview`.

## Проверка

1. Зарегистрируйтесь на `/register.html` — в Authentication → Users появится аккаунт, в таблице `profiles` — строка с `role = user`.
2. Войдите на `/index.html` — обычному пользователю будет показано «Нет доступа».
3. В SQL Editor выполните `update public.profiles set role = 'admin' where email = 'ваш@email.com';` и войдите снова — откроется `/admin.html`.

## Docker

```bash
docker build -t exam-project \
  --build-arg VITE_SUPABASE_URL=... \
  --build-arg VITE_SUPABASE_ANON_KEY=... .
docker run -p 3000:3000 exam-project
```
