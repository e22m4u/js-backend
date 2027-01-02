# RBAC API server

REST API сервер с пользователями, ролями, аутентификацией по
access-токенам и ролевой моделью доступа (RBAC). Проект создан из шаблона
`rbac-api-server` пакета
[@e22m4u/js-backend](https://www.npmjs.com/package/@e22m4u/js-backend).

## Запуск

```bash
npm install
npm start
```

Для разработки с перезапуском при изменении файлов:

```bash
npm run dev
```

Сервер слушает `http://localhost:3000`, документация доступна по адресу
`http://localhost:3000/docs`.

После сборки приложения создается администратор:

- имя пользователя: `admin`;
- пароль: `admin`.

Создание администратора выполняется в lifecycle-хуке `afterBuild`, который
регистрируется в `src/modules/user/user.boot.js`. Поэтому `await app.build()`
завершается только после создания администратора, а ошибка bootstrap
отклоняет сборку и не позволяет запустить сервер.

Шаблон использует in-memory адаптер источника данных: пользователи, роли и
access-токены сбрасываются при каждом перезапуске.

### Переменные окружения

| переменная | по умолчанию | назначение |
|---|---|---|
| `HOST` | `localhost` | адрес, на котором слушает HTTP-сервер |
| `PORT` | `3000` | порт HTTP-сервера |
| `ADMIN_USERNAME` | `admin` | имя администратора, создаваемого при старте |
| `ADMIN_PASSWORD` | `admin` | пароль администратора |
| `ACCESS_TOKEN_TTL_SECONDS` | `86400` | время жизни access-токена в секундах |

## Модели

### Модель user

| свойство | тип | параметры |
|---|---|---|
| `username` | `string` | обязательное, уникальное |
| `password` | `string` | обязательное, хранится в виде хеша |
| `roleIds` | `number[]` | внешний ключ связи `roles` |
| `roles` | связь | `referencesMany` на модель `role` |

*i. Опция `hidden: ['password']` исключает хеш пароля из ответов API.*

### Модель role

| свойство | тип | параметры |
|---|---|---|
| `name` | `string` | обязательное, уникальное |

### Модель accessToken

| свойство | тип | параметры |
|---|---|---|
| `tokenHash` | `string` | обязательное, уникальное, хранится в виде хеша |
| `userId` | `number` | обязательное, внешний ключ связи `user` |
| `createdAt` | `string` | по умолчанию текущее время в ISO |
| `expiresAt` | `number` | обязательное, время истечения в миллисекундах |
| `user` | связь | `belongsTo` на модель `user` |

*i. Опция `hidden: ['tokenHash']` исключает хеш токена из ответов API.*

## Аутентификация

Пароли хранятся в виде `scrypt`-хешей со случайной солью. Access-токены -
случайные bearer-токены; в базе хранится только их SHA-256-хеш. Время
жизни токена задается переменной `ACCESS_TOKEN_TTL_SECONDS` (по умолчанию
`86400`, то есть одни сутки).

Вход для получения bearer-токена:

```http
POST /api/auth/login
Content-Type: application/json

{"username": "admin", "password": "admin"}
```

*i. Ответ содержит поля `accessToken` и `user`; пользователь возвращается
вместе с ролями.*

Полученный токен передается в заголовке:

```http
Authorization: Bearer <accessToken>
```

Истекшие и отозванные токены отклоняются с `401`. Запросы без
обязательной роли отклоняются с `403`.

### Хуки авторизации

Проверка токена и роли выполняется локальными хуками `preHandler`:

- `src/modules/auth/hooks/require-auth.js` - `requireAuth(ctx)` проверяет
  bearer-токен, находит пользователя и записывает `ctx.state.user` и
  `ctx.state.accessToken`. Экземпляр приложения берется из контейнера
  запроса (`ctx.container.get(Application)`), поэтому хук не нуждается в
  фабрике и используется как обычная функция. Повторный вызов хука не
  выполняет запросы к репозиториям;
- `src/modules/auth/hooks/require-role.js` - `requireRole(roleName)`
  вызывает `requireAuth` и проверяет наличие роли у текущего пользователя.

Хуки подключаются в декларациях ресурсов и операций:
`preHandler: requireAuth` в `src/modules/auth/auth.resource.js` и
`preHandler: requireRole(USER_ROLES.ADMIN)` в
`src/modules/user/user.resource.js` и `src/modules/role/role.resource.js`.
Хук создается один раз на уровне модуля, поэтому фабрика `requireRole` не
вызывается на каждый запрос.

### Хеширование пароля при записи

Ресурс `user` переопределяет встроенные операции `create`, `patchById` и
`replaceById`, добавляя локальный хук `preHandler`
(`src/modules/user/utils/hash-password-in-body.js`). Хук заменяет поле
`password` тела запроса на его `scrypt`-хеш, поэтому клиент передает
пароль в открытом виде, а в ответах поле отсутствует из-за опции
`hidden`.

*i. Встроенные операции и их переопределение описаны в README фреймворка
[@e22m4u/js-backend](https://github.com/e22m4u/js-backend#readme).*

## Эндпоинты

Ресурсы приложения публикуются с префиксом `/api`, который задан опцией
`basePath` в `index.js`.

| метод и путь | доступ | описание |
|---|---|---|
| `GET /` | без аутентификации | строка с uptime и временем сервера |
| `POST /api/auth/login` | без аутентификации | вход и выдача access-токена |
| `GET /api/auth/me` | bearer-токен | текущий пользователь вместе с ролями |
| `POST /api/auth/logout` | bearer-токен | отзыв текущего access-токена |
| `/api/users`, `/api/users/:id`, `/api/users/count` | роль `admin` | управление пользователями |
| `/api/roles`, `/api/roles/:id`, `/api/roles/count` | роль `admin` | управление ролями |

*i. Маршрут `GET /` объявлен методом `defineRoute` в
`src/modules/app/main.routes.js`. Префикс `basePath` к таким маршрутам не
применяется, поэтому служебный ответ доступен в корне, а не по адресу
`/api`.*

Операции ресурсов `user` и `role` встроенные: `find`, `findById`,
`count`, `create`, `patchById`, `replaceById` и `deleteById`. Все они
требуют роль `admin` через локальный хук ресурса.

Пример запроса с токеном:

```bash
TOKEN=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"username": "admin", "password": "admin"}' | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)

curl http://localhost:3000/api/auth/me -H "Authorization: Bearer $TOKEN"
curl http://localhost:3000/api/users -H "Authorization: Bearer $TOKEN"
```

### Документация API

Swagger UI доступен по адресу `/docs`, документ OpenAPI - по адресу
`/openapi.json`. Эти адреса не входят в `basePath`. Раздача Swagger UI
объявлена статическими маршрутами в `src/modules/app/docs.routes.js`. В
документе объявлена схема безопасности `bearerAuth` в
`components.securitySchemes`.

## Структура проекта

```txt
.
├── src
│   └── modules
│       ├── app
│       │   ├── db.datasource.js
│       │   ├── docs.routes.js
│       │   └── main.routes.js
│       ├── auth
│       │   ├── access-token.model.js
│       │   ├── auth.resource.js
│       │   ├── hooks
│       │   │   ├── require-auth.js
│       │   │   └── require-role.js
│       │   └── utils
│       │       ├── create-http-error.js
│       │       ├── find-access-token.js
│       │       ├── get-bearer-token.js
│       │       ├── hash-access-token.js
│       │       ├── hash-user-password.js
│       │       ├── issue-access-token.js
│       │       ├── revoke-access-token.js
│       │       └── verify-user-password.js
│       ├── role
│       │   ├── role.model.js
│       │   ├── role.resource.js
│       │   └── user-roles.js
│       └── user
│           ├── user.boot.js
│           ├── user.model.js
│           ├── user.resource.js
│           └── utils
│               └── hash-password-in-body.js
├── swagger
│   └── index.html
├── index.js
└── package.json
```

| файл или каталог | назначение |
|---|---|
| `index.js` | опции приложения, сборка и запуск HTTP-сервера |
| `src/modules/app` | источник данных `db`, служебный маршрут и маршруты Swagger UI |
| `src/modules/auth` | модель `accessToken`, ресурс `auth`, хуки и утилиты токенов и паролей |
| `src/modules/role` | модель и ресурс `role`, имена ролей |
| `src/modules/user` | модель и ресурс `user`, создание администратора, хеширование пароля |
| `swagger/index.html` | страница Swagger UI |

Файлы в `src/modules` загружаются автоматически (`autoload`). Каждый
модуль - это каталог `src/modules/<name>`, а декларациями считаются
только файлы с суффиксами `*.boot.js`, `*.datasource.js`, `*.model.js`,
`*.resource.js` и `*.routes.js`. Такой файл экспортирует default-функцию,
которая получает экземпляр `app` и вызывает `define*`. Фазы выполняются
в порядке `boot`, `datasources`, `models`, `resources` и `routes`, а
внутри фазы модули обходятся по алфавиту. Каталоги `hooks` и `utils`
загрузчик не читает, их файлы подключаются через `import` из деклараций.

*i. Описание фреймворка, опции приложения и методы `define*` приведены в
README пакета
[@e22m4u/js-backend](https://github.com/e22m4u/js-backend#readme).*


