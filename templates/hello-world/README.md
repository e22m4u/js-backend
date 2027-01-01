# Hello World API server

Минимальный веб-сервер с одним маршрутом. Проект создан из шаблона
`hello-world` пакета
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

Сервер слушает `http://localhost:3000`.

### Переменные окружения

| переменная | по умолчанию | назначение |
|---|---|---|
| `HOST` | `localhost` | адрес, на котором слушает HTTP-сервер |
| `PORT` | `3000` | порт HTTP-сервера |

## Эндпоинты

| метод и путь | ответ |
|---|---|
| `GET /` | `Hello World!` |

```bash
curl http://localhost:3000/
```

*i. Обработчик возвращает строку, поэтому `Content-Type` ответа -
`text/plain`.*

## Структура проекта

```txt
.
├── src
│   └── routes
│       └── main.js
├── index.js
└── package.json
```

| файл | назначение |
|---|---|
| `index.js` | создание приложения, сборка и запуск HTTP-сервера |
| `src/routes/main.js` | объявление маршрута `GET /` |

Точка входа создает `Application` с опцией `autoload` и передает
приложению каталог `src`. Каждый файл каталога экспортирует по умолчанию
функцию, которая получает экземпляр приложения и объявляет сущности:

```js
export default app => {
  app.defineRoute({
    method: 'GET',
    path: '/',
    handler: () => 'Hello World!',
  });
};
```

Новый маршрут добавляется файлом в каталоге `src/routes`, модель - в
`src/models`, ресурс - в `src/resources`, источник данных - в
`src/datasources`. Каталоги обходятся и загружаются в фиксированном
порядке, поэтому объявления не требуют ручной регистрации.

*i. Описание фреймворка, опции приложения и методы `define*` приведены в
README пакета
[@e22m4u/js-backend](https://github.com/e22m4u/js-backend#readme).*
