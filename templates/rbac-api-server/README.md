# RBAC API server

Шаблон REST API с пользователями, ролями, аутентификацией по access-токенам и
ролевой моделью доступа (RBAC).

## Запуск

```bash
npm install
npm start
```

Для разработки с перезапуском при изменении файлов:

```bash
npm run dev
```

После сборки приложения автоматически создаётся администратор:

- имя пользователя: `admin`;
- пароль: `admin`.

Создание администратора выполняется в хуке `afterBuild`, который
регистрируется в `src/boot/bootstrap-admin.js`. Поэтому `await app.build()`
завершается только после создания администратора, а ошибка bootstrap
отклоняет сборку и не позволяет запустить сервер.

Шаблон использует in-memory адаптер источника данных: пользователи, роли и
access-токены сбрасываются при каждом перезапуске.

### Переменные окружения

| Переменная                 | По умолчанию | Назначение                                                        |
| -------------------------- | ------------ | ----------------------------------------------------------------- |
| `HOST`                     | `localhost`  | Адрес, на котором слушает HTTP-сервер                             |
| `PORT`                     | `3000`       | Порт HTTP-сервера                                                 |
| `ADMIN_USERNAME`           | `admin`      | Имя администратора, создаваемого при старте                       |
| `ADMIN_PASSWORD`           | `admin`      | Пароль администратора                                             |
| `ACCESS_TOKEN_TTL_SECONDS` | `86400`      | Время жизни access-токена в секундах                              |

## Аутентификация

Пароли хранятся в виде `scrypt`-хешей со случайной солью. Access-токены -
случайные bearer-токены; в базе хранится только их SHA-256-хеш. Время жизни
токена задаётся переменной `ACCESS_TOKEN_TTL_SECONDS` (по умолчанию `86400`,
то есть одни сутки).

Вход для получения bearer-токена:

```http
POST /api/auth/login
Content-Type: application/json

{"username": "admin", "password": "admin"}
```

Полученный токен передаётся в заголовке:

```http
Authorization: Bearer <accessToken>
```

Истёкшие и отозванные токены отклоняются с `401`. Запросы без обязательной
роли отклоняются с `403`.

### Хуки авторизации

Проверка токена и роли выполняется локальными хуками `preHandler`:

- `src/hooks/require-auth.js` - `requireAuth(ctx)` проверяет bearer-токен,
  находит пользователя и записывает `ctx.state.user` и
  `ctx.state.accessToken`. Экземпляр приложения берется из контейнера
  запроса (`ctx.container.get(Application)`), поэтому хук не нуждается в
  фабрике и используется как обычная функция. Повторный вызов хука не
  выполняет запросы к репозиториям;
- `src/hooks/require-role.js` - `requireRole(roleName)` вызывает
  `requireAuth` и проверяет наличие роли у текущего пользователя;
- `src/hooks/require-admin.js` - готовый хук `requireAdmin`, созданный
  через `requireRole` для роли `admin`.

Хуки подключаются в декларациях ресурсов и операций: `preHandler: requireAuth`
в `src/resources/auth.js` и `preHandler: requireAdmin` в
`src/resources/user.js` и `src/resources/role.js`.

## Эндпоинты

Все маршруты приложения используют префикс `/api` (`basePath`):

- `GET /api` - служебный ответ с uptime и временем сервера;
- `POST /api/auth/login` - вход и выдача access-токена;
- `GET /api/auth/me` - текущий аутентифицированный пользователь;
- `POST /api/auth/logout` - отзыв текущего access-токена;
- `/api/users` - управление пользователями (встроенные операции CRUD и
  `count`), требуется роль `admin`;
- `/api/roles` - управление ролями (встроенные операции CRUD и `count`),
  требуется роль `admin`.

Swagger UI доступен по адресу `/docs`, документ OpenAPI - по адресу
`/openapi.json`. Эти адреса не входят в `basePath`. Раздача Swagger UI
объявлена статическими маршрутами в `src/routes/docs.js`. В документе
объявлена схема безопасности `bearerAuth` в `components.securitySchemes`.

## Структура проекта

```text
.
├── index.js
├── package.json
├── swagger/index.html
└── src/
    ├── boot/
    │   └── bootstrap-admin.js
    ├── constants/
    ├── datasources/
    ├── hooks/
    ├── models/
    ├── resources/
    ├── routes/
    │   └── docs.js
    ├── use-cases/
    └── utils/
```

Файлы в `src/` загружаются автоматически (`autoload`): каждый файл
экспортирует default-функцию, которая получает экземпляр `app` и вызывает
`define*`.
