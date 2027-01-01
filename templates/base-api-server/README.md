# Base API server

REST API сервер с моделью `task`, встроенными операциями CRUD и Swagger
UI. Проект создан из шаблона `base-api-server` пакета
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

Шаблон использует in-memory адаптер источника данных: задачи
сбрасываются при каждом перезапуске.

### Переменные окружения

| переменная | по умолчанию | назначение |
|---|---|---|
| `HOST` | `localhost` | адрес, на котором слушает HTTP-сервер |
| `PORT` | `3000` | порт HTTP-сервера |

## Документация API

Swagger UI доступен по адресу `/docs`, документ OpenAPI - по адресу
`/openapi.json`. Адреса не входят в `basePath`.

Раздача Swagger UI объявлена статическими маршрутами в
`src/routes/docs.js`: страница `swagger/index.html` отдается маршрутом
`/docs`, ассеты пакета `swagger-ui-dist` - маршрутом `/docs/assets`.

## Эндпоинты

Ресурс `task` публикуется по пути `/api/tasks`, префикс `/api` задан
опцией `basePath` в `index.js`.

| метод и путь | ответ |
|---|---|
| `GET /` | строка с uptime и временем сервера |
| `GET /api/tasks` | массив задач |
| `GET /api/tasks/:id` | задача или `404` |
| `GET /api/tasks/count` | `{count: number}` |
| `POST /api/tasks` | созданная задача, `201` |
| `PATCH /api/tasks/:id` | измененная задача |
| `PUT /api/tasks/:id` | замененная задача |
| `DELETE /api/tasks/:id` | пустой ответ, `204` |

*i. Маршрут `GET /` объявлен методом `defineRoute` в
`src/routes/main.js`. Префикс `basePath` к таким маршрутам не
применяется, поэтому служебный ответ доступен в корне, а не по адресу
`/api`.*

Примеры запросов:

```bash
curl http://localhost:3000/

curl -X POST http://localhost:3000/api/tasks \
  -H 'Content-Type: application/json' \
  -d '{"title": "First task"}'

curl http://localhost:3000/api/tasks
```

Ответы:

```js
// POST /api/tasks {"title": "First task"}
// -> 201 Created
// {"id":1,"title":"First task","completed":false,"createdAt":"2027-01-01T00:00:00.000Z"}

// GET /api/tasks/999
// -> 404 Not Found
// {"error": {"message": "Model \"task\" with id 999 was not found."}}
```

Операции `find`, `findById`, `create`, `patchById` и `replaceById`
принимают query-параметр `filter` в виде JSON-строки:

```bash
curl 'http://localhost:3000/api/tasks?filter={"where":{"completed":false}}'
```

## Модель task

Модель объявлена в `src/models/task.js` и использует источник данных `db`
с адаптером `memory` (`src/datasources/db.js`).

| свойство | тип | параметры |
|---|---|---|
| `title` | `string` | обязательное, уникальное |
| `completed` | `boolean` | по умолчанию `false` |
| `createdAt` | `string` | по умолчанию текущее время в ISO |

Опция `readOnly: ['createdAt']` исключает свойство из входящих данных:
значение `createdAt` задается только значением по умолчанию при создании
записи и не принимается из тела запроса.

*i. Нарушение уникальности `title` возвращает статус `500`, а не `409`
(см. раздел «Ограничения» README фреймворка).*

## Структура проекта

```txt
.
├── src
│   ├── datasources
│   │   └── db.js
│   ├── models
│   │   └── task.js
│   ├── resources
│   │   └── task.js
│   └── routes
│       ├── docs.js
│       └── main.js
├── swagger
│   └── index.html
├── index.js
└── package.json
```

| файл | назначение |
|---|---|
| `index.js` | опции приложения, сборка и запуск HTTP-сервера |
| `src/datasources/db.js` | источник данных `db` с адаптером `memory` |
| `src/models/task.js` | модель `task` |
| `src/resources/task.js` | ресурс `task` со встроенными операциями |
| `src/routes/main.js` | служебный маршрут `GET /` |
| `src/routes/docs.js` | статические маршруты Swagger UI |
| `swagger/index.html` | страница Swagger UI |

Каталог `src` передается приложению опцией `autoload`. Каждый файл
каталога экспортирует по умолчанию функцию, которая получает экземпляр
приложения и объявляет сущность, поэтому новые модели, ресурсы и маршруты
не требуют ручной регистрации.

*i. Описание фреймворка, опции приложения и методы `define*` приведены в
README пакета
[@e22m4u/js-backend](https://github.com/e22m4u/js-backend#readme).*

