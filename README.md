## @e22m4u/js-backend

![npm version](https://badge.fury.io/js/@e22m4u%2Fjs-backend.svg)
![license](https://img.shields.io/badge/license-mit-blue.svg)

Backend-фреймворк для Node.js с декларативными моделями, ресурсами,
валидацией входящих данных и генерацией OpenAPI документа.

- Декларативное описание моделей и REST-ресурсов.
- Встроенные операции над данными модели.
- Ресурсы без модели для health, webhooks и других эндпоинтов.
- Валидация `params`, `query` и `body` по объявленным типам.
- Проекции моделей и OpenAPI документ 3.1.2.
- Глобальные и локальные хуки `preHandler` и `postHandler`.

## Содержание

- [Установка](#установка)
- [Импорт](#импорт)
- [Описание](#описание)
- [Базовый пример](#базовый-пример)
- [Создание проекта](#создание-проекта)
- [Адаптеры](#адаптеры)
- [Автозагрузка](#автозагрузка)
- [Опции приложения](#опции-приложения)
- [Модели](#модели)
  - [Политики полей](#политики-полей)
- [Ресурсы](#ресурсы)
- [Встроенные операции](#встроенные-операции)
  - [Фильтрация](#фильтрация)
- [Проекции и OpenAPI](#проекции-и-openapi)
- [Пользовательские операции](#пользовательские-операции)
  - [Типы параметров](#типы-параметров)
  - [Статус ответа](#статус-ответа)
  - [Хуки операции](#хуки-операции)
- [Ресурсы без модели](#ресурсы-без-модели)
- [Замена встроенных операций](#замена-встроенных-операций)
- [Ошибки](#ошибки)
- [Ограничения](#ограничения)
- [TypeScript](#typescript)
- [Тестирование](#тестирование)
- [Лицензия](#лицензия)

## Установка

Требуется Node.js 22 и выше.

```bash
npm install @e22m4u/js-backend
```

Модуль поддерживает ESM и CommonJS стандарты. Внешние адаптеры баз данных
устанавливаются отдельно (см. [Адаптеры](#адаптеры)).

## Импорт

*ESM*

```js
import {Application} from '@e22m4u/js-backend';
```

*CommonJS*

```js
const {Application} = require('@e22m4u/js-backend');
```

## Описание

`Application` объединяет декларации источников данных, моделей и ресурсов,
а затем собирает HTTP-маршруты, валидацию запросов и OpenAPI компоненты.

- **Источник данных** (*Datasource*) - именованная конфигурация подключения
  к базе данных из `@e22m4u/js-repository`.
- **Адаптер** (*Adapter*) - низкоуровневая реализация работы с конкретной
  СУБД из `@e22m4u/js-repository`; выбирается полем `adapter` источника
  данных.
- **Модель** (*Model*) - описание данных и связей; дополнительные политики
  `hidden` и `readOnly` управляют видимостью и записью свойств.
- **Ресурс** (*Resource*) - HTTP-представление модели с набором операций.
  Ресурс без модели содержит только пользовательские операции.
- **Операция** (*Operation*) - HTTP-метод, путь, описание параметров,
  обработчик и хуки.

Модель не публикует маршруты сама по себе. Для публикации REST-эндпоинтов
объявляется ресурс. Проекции моделей строятся для всех объявленных моделей,
включая модели без источника данных и без ресурса.

## Базовый пример

Пример демонстрирует источник данных `db` в памяти (встроенный адаптер
`memory`), модель `user`, ресурс `/users`, встроенные операции и OpenAPI
документ.

```js
import http from 'node:http';
import {Application, DataType} from '@e22m4u/js-backend';

const app = new Application({
  basePath: '/api',
  openApi: {
    info: {title: 'My API', version: '1.0.0'},
  },
});

app.defineDatasource({
  name: 'db',
  adapter: 'memory', // встроенный адаптер
});

app.defineModel({
  name: 'user',
  datasource: 'db',
  properties: {
    name: {type: DataType.STRING, required: true},
    email: {type: DataType.STRING},
  },
});

app.defineResource({
  model: 'user',
  path: '/users',
  expose: ['find', 'findById', 'create'],
});

await app.build();

const server = http.createServer(app.handleRequest);

server.listen(3000, 'localhost');
// REST  -> http://localhost:3000/api/users
// Docs  -> http://localhost:3000/openapi.json
```

`build()` асинхронный, идемпотентный и выполняется до запуска сервера.
Повторные вызовы возвращают тот же экземпляр `Application`. После начала
сборки вызовы `defineDatasource`, `defineModel` и `defineResource`
выбрасывают `InvalidArgumentError`. До завершения `build()` метод
`handleRequest` возвращает ошибку конфигурации.

## Создание проекта

CLI создаёт проект из одного из двух шаблонов:

| Шаблон | Описание |
|---|---|
| `api-server` (по умолчанию) | REST API с моделями `role` и `user`, связью `referencesMany`, OpenAPI и Swagger UI |
| `hello-world` | минимальный пример маршрута `GET /` без моделей и OpenAPI |

Оба шаблона объявляют корневой маршрут `GET /` в каталоге `src/routes`.
В `api-server` он возвращает имя и версию проекта, время работы сервера и
локальное время, в `hello-world` - `Hello World!`. Маршруты из `routes`
регистрируются через переданный роутер и не входят в OpenAPI документ.

Создание проекта `api-server`:

```bash
npx @e22m4u/js-backend@latest create my-api
cd my-api
npm start
```

Создание проекта `hello-world`:

```bash
npx @e22m4u/js-backend@latest create my-app --template hello-world
cd my-app
npm start
```

Команда создаёт файлы и устанавливает зависимости. Доступны опции:

- `-t, --template <name>` - шаблон проекта: `api-server` или `hello-world`
  (если флаг не указан в интерактивном терминале, CLI предложит выбрать шаблон;
  в неинтерактивном режиме используется `api-server`);
- `--no-install` - не устанавливать зависимости;
- `--force` - разрешить запись в непустой каталог;
- `--help` - показать справку;
- `--version` - показать версию пакета.

Неизвестное имя шаблона приводит к ошибке до создания каталога проекта.
Если установка не выполнялась, запустите `npm install` в созданном
каталоге. Swagger UI не входит в `@e22m4u/js-backend`, поэтому в шаблоне
`api-server` подключается отдельно: документ публикуется приложением, а
статические файлы интерфейса раздаются пакетом `swagger-ui-dist` через
`@e22m4u/js-http-static-router`. В шаблоне `hello-world` OpenAPI и
Swagger UI не используются.

Содержимое создаваемого `package.json` шаблона `api-server`:

```json
{
  "name": "my-api",
  "version": "0.0.1",
  "private": true,
  "type": "module",
  "scripts": {
    "start": "node index.js",
    "dev": "node --watch index.js"
  },
  "dependencies": {
    "@e22m4u/js-backend": "^0.0.1",
    "@e22m4u/js-http-static-router": "^0.2.5",
    "swagger-ui-dist": "^5.36.0"
  }
}
```

В шаблоне `hello-world` в `dependencies` остается только
`@e22m4u/js-backend`.

### Шаблон api-server

Структура создаваемого проекта:

```text
my-api/
  src/
    datasources/
      db.js
    models/
      role.js
      user.js
    resources/
      role.js
      user.js
    routes/
      main.js
  swagger/
    index.html
  index.js
  package.json
```

Каталог `swagger` не раздаётся как статика: файл `swagger/index.html` явно
сопоставлен с маршрутом `/docs`, поэтому путь `/swagger` недоступен.

Содержимое `src/datasources/db.js`:

```js
export default (app, dbs) => {
  dbs.defineDatasource({
    name: 'db',
    adapter: 'memory',
  });
};
```

Содержимое `src/models/role.js`:

```js
import {DataType} from '@e22m4u/js-backend';

export default (app, dbs) => {
  app.defineModel({
    name: 'role',
    datasource: 'db',
    properties: {
      name: {
        type: DataType.STRING,
        required: true,
        unique: true,
      },
    },
  });
};
```

Содержимое `src/models/user.js`:

```js
import {DataType, RelationType} from '@e22m4u/js-backend';

export default (app, dbs) => {
  app.defineModel({
    name: 'user',
    datasource: 'db',
    properties: {
      username: {
        type: DataType.STRING,
        required: true,
        unique: true,
      },
    },
    relations: {
      roles: {
        type: RelationType.REFERENCES_MANY,
        model: 'role',
        foreignKey: 'roleIds',
      },
    },
  });
};
```

Содержимое `src/resources/role.js`:

```js
export default (app, dbs) => {
  app.defineResource({
    model: 'role',
    path: '/api/roles',
  });
};
```

Содержимое `src/resources/user.js`:

```js
export default (app, dbs) => {
  app.defineResource({
    model: 'user',
    path: '/api/users',
  });
};
```

Содержимое `src/routes/main.js`:

```js
import packageJson from '../../package.json' with {type: 'json'};

export default (app, router) => {
  router.defineRoute({
    method: 'GET',
    path: '/',
    handler: () => {
      const totalSeconds = Math.floor(process.uptime());
      const days = Math.floor(totalSeconds / 86400);
      const hours = Math.floor((totalSeconds % 86400) / 3600);
      const minutes = Math.floor((totalSeconds % 3600) / 60);
      const seconds = totalSeconds % 60;
      let uptime = `${packageJson.name} v${packageJson.version} Uptime`;
      if (days) {
        uptime += ` ${days}d`;
      }
      if (days || hours) {
        uptime += ` ${hours}h`;
      }
      if (days || hours || minutes) {
        uptime += ` ${minutes}m`;
      }
      uptime += ` ${seconds}s`;
      const now = new Date();
      const timeZoneOffset = -now.getTimezoneOffset();
      const offsetSign = timeZoneOffset >= 0 ? '+' : '-';
      const offsetMinutes = Math.abs(timeZoneOffset);
      const offsetHours = String(Math.floor(offsetMinutes / 60)).padStart(
        2,
        '0',
      );
      const offsetRemainingMinutes = String(offsetMinutes % 60).padStart(
        2,
        '0',
      );
      return (
        `${uptime}\n` +
        `Server time ${now.toLocaleTimeString()} ` +
        `GMT${offsetSign}${offsetHours}${offsetRemainingMinutes}`
      );
    },
  });
};
```

Обработчик `src/routes/main.js` читает имя и версию из `package.json`,
форматирует `process.uptime()` в дни, часы, минуты и секунды, а также
добавляет локальное время с корректным смещением GMT, включая зоны с
получасовым смещением.

Содержимое `index.js` шаблона `api-server`:

```js
import http from 'node:http';
import path from 'node:path';
import {Application} from '@e22m4u/js-backend';
import {HttpStaticRouter} from '@e22m4u/js-http-static-router';
import swaggerUiDist from 'swagger-ui-dist';
import packageJson from './package.json' with {type: 'json'};

const app = new Application({
  openApi: {
    path: '/openapi.json',
    info: {
      title: packageJson.name,
      version: packageJson.version,
    },
  },
  autoload: path.join(import.meta.dirname, 'src'),
});

await app.build();

const staticRouter = new HttpStaticRouter();

staticRouter.defineRoute({
  remotePath: '/docs',
  resourcePath: path.join(import.meta.dirname, 'swagger/index.html'),
});

staticRouter.defineRoute({
  remotePath: '/docs/assets',
  resourcePath: swaggerUiDist.getAbsoluteFSPath(),
});

const server = http.createServer(async (req, res) => {
  const fileSent = await staticRouter.handleRequest(req, res);
  if (!fileSent) {
    await app.handleRequest(req, res);
  }
});

const port = Number(process.env.PORT) || 3000;

server.listen(port, 'localhost', () => {
  console.log(`Main:    http://localhost:${port}/`);
  console.log(`Users:   http://localhost:${port}/api/users`);
  console.log(`Roles:   http://localhost:${port}/api/roles`);
  console.log(`OpenAPI: http://localhost:${port}/openapi.json`);
  console.log(`Swagger: http://localhost:${port}/docs`);
});
```

Содержимое `swagger/index.html` шаблона `api-server`
(`{{projectName}}` подставляется CLI):

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{{projectName}} - Swagger UI</title>
    <link rel="stylesheet" href="/docs/assets/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="/docs/assets/swagger-ui-bundle.js"></script>
    <script src="/docs/assets/swagger-ui-standalone-preset.js"></script>
    <script>
      window.onload = () => {
        window.ui = SwaggerUIBundle({
          url: '/openapi.json',
          dom_id: '#swagger-ui',
          presets: [
            SwaggerUIBundle.presets.apis,
            SwaggerUIStandalonePreset,
          ],
          layout: 'StandaloneLayout',
        });
      };
    </script>
  </body>
</html>
```

### Шаблон hello-world

Структура создаваемого проекта:

```text
my-app/
  src/
    routes/
      main.js
  index.js
  package.json
```

Содержимое `src/routes/main.js`:

```js
export default (app, router) => {
  router.defineRoute({
    method: 'GET',
    path: '/',
    handler: () => 'Hello World!',
  });
};
```

Маршрут `GET /` возвращает строку `Hello World!`. В шаблоне нет моделей,
ресурсов, OpenAPI и Swagger UI, а `package.json` содержит только
зависимость `@e22m4u/js-backend`.

Содержимое `index.js` шаблона `hello-world`:

```js
import http from 'node:http';
import path from 'node:path';
import {Application} from '@e22m4u/js-backend';

const app = new Application({
  autoload: path.join(import.meta.dirname, 'src'),
});

await app.build();

const server = http.createServer(app.handleRequest);

const port = Number(process.env.PORT) || 3000;

server.listen(port, 'localhost', () => {
  console.log(`Main: http://localhost:${port}/`);
});
```

### Запуск и проверка

Запуск проекта:

```bash
npm start
```

После запуска `api-server` доступны:

- `GET /` - имя, версия, время работы сервера и локальное время;
- `/api/roles` - CRUD ролей;
- `/api/users` - CRUD пользователей и связь `roles`;
- `/openapi.json` - OpenAPI документ 3.1.2;
- `/docs` - Swagger UI.

Проверка запросами:

```bash
curl http://localhost:3000/

curl -X POST http://localhost:3000/api/roles \
  -H 'Content-Type: application/json' \
  -d '{"name":"admin"}'

curl -X POST http://localhost:3000/api/users \
  -H 'Content-Type: application/json' \
  -d '{"username":"alice","roleIds":[1]}'

curl http://localhost:3000/api/users
curl --globoff 'http://localhost:3000/api/users?filter={"include":"roles"}'
```

После запуска `hello-world` доступен:

- `GET /` - строка `Hello World!`.

```bash
curl http://localhost:3000/
```

`index.js` шаблона `api-server` включает OpenAPI документ и собирает
приложение до старта сервера. Корневой маршрут объявлен в
`src/routes/main.js` и загружается через `autoload`; функция файла
получает `app` и `router` и регистрирует маршрут напрямую через
`router.defineRoute`. Поэтому маршрут из `routes` не входит в
декларативный план сборки и OpenAPI документ. Статический маршрутизатор
первым обрабатывает `/docs` и `/docs/assets`: первый маршрут возвращает
страницу Swagger UI, второй раздает файлы `swagger-ui-dist`, а остальные
запросы передаются в `app.handleRequest`. Страница Swagger UI загружает
документ по адресу `/openapi.json`.

В шаблоне `api-server` поля `role.name` и `user.username` обязательны и
уникальны. Связь `roles` типа `referencesMany` хранит идентификаторы ролей
в автоматически добавляемом свойстве `roleIds` и раскрывается параметром
`include`. В шаблоне `hello-world` маршрут `src/routes/main.js`
демонстрирует регистрацию простого обработчика без моделей и ресурсов.

## Адаптеры

Источник данных выбирает адаптер по имени в поле `adapter`. Адаптеры
принадлежат `@e22m4u/js-repository`, а `@e22m4u/js-backend` только передает
имя выбранного адаптера.

| адаптер | описание | установка |
|---|---|---|
| `memory` | виртуальная база данных в памяти процесса Node.js | встроенный |
| `mongodb` | MongoDB - документо-ориентированная база данных | [`@e22m4u/js-repository-mongodb-adapter`](https://www.npmjs.com/package/@e22m4u/js-repository-mongodb-adapter) |

Внешний адаптер устанавливается отдельным пакетом по правилу
`@e22m4u/js-repository-<name>-adapter`. Импортировать его в коде не нужно:
`js-backend` предзагружает класс адаптера (без создания экземпляра и подключения
к БД) во время `build()`, чтобы точно определить типы первичных и внешних ключей.
Подключение к БД выполняется при первом обращении к репозиторию.

Пример источника данных для MongoDB:

```js
app.defineDatasource({
  name: 'db',
  adapter: 'mongodb',
  host: '127.0.0.1',
  port: 27017,
  database: 'myDatabase',
});
```

Параметры подключения конкретного адаптера передаются в том же определении
источника данных; например, для MongoDB дополнительно доступны `user`,
`password` и стандартные опции `MongoClientOptions`. Полный список
параметров приведен в документации пакета адаптера. Актуальный перечень
адаптеров и дополнительные сведения о них находятся в документации
[`@e22m4u/js-repository`](https://www.npmjs.com/package/@e22m4u/js-repository).

## Автозагрузка

Декларации и маршруты допускается размещать в отдельных файлах и загружать
через опцию `autoload`. Каталог обходится нерекурсивно, а файлы сортируются
по имени. Модули должны экспортировать по умолчанию функцию, аргументы
которой зависят от каталога:

- `datasources`, `models`, `resources` - `(app, dbs)`, где `dbs` является
  экземпляром `DatabaseSchema`;
- `routes` - `(app, router)`, где `router` является экземпляром
  `TrieRouter`.

Структура каталогов:

```text
src/
  datasources/
    db.js
  models/
    user.js
  resources/
    user.js
  routes/
    main.js
index.js
```

Содержимое `src/datasources/db.js`:

```js
export default (app, dbs) => {
  dbs.defineDatasource({name: 'db', adapter: 'memory'});
};
```

Содержимое `src/models/user.js`:

```js
import {DataType} from '@e22m4u/js-backend';

export default (app, dbs) => {
  app.defineModel({
    name: 'user',
    datasource: 'db',
    properties: {
      name: {type: DataType.STRING, required: true},
    },
  });
};
```

Содержимое `src/resources/user.js`:

```js
export default (app, dbs) => {
  app.defineResource({
    model: 'user',
    expose: ['find', 'findById'],
  });
};
```

Содержимое `src/routes/main.js`:

```js
export default (app, router) => {
  router.defineRoute({
    method: 'GET',
    path: '/',
    handler: () => 'OK',
  });
};
```

Для моделей и ресурсов предпочтительно использовать методы `app`, чтобы
сохранялись политики `hidden` и `readOnly` и проверки деклараций. Второй
аргумент `dbs` доступен для прямого обращения к `DatabaseSchema`, например
для `defineDatasource` или `defineModel`. Маршруты из `routes`
регистрируются через `router.defineRoute` и не входят в декларативный план
сборки и OpenAPI документ, если для них явно не заданы OpenAPI-метаданные.

Содержимое `index.js`:

```js
import path from 'node:path';
import {Application} from '@e22m4u/js-backend';

const app = new Application({
  openApi: true,
  autoload: path.join(import.meta.dirname, 'src'),
});

await app.build();
```

Подкаталоги стандартной структуры обходятся в порядке `datasources`,
`models`, `resources`, `routes`. Отсутствующие стандартные подкаталоги
пропускаются. Явное указание каталогов выполняется объектом:

```js
autoload: {
  datasources: '/app/src/datasources',
  models: '/app/src/models',
  resources: '/app/src/resources',
  routes: '/app/src/routes',
}
```

Отсутствие явно указанного каталога или корневого каталога является
ошибкой `build()`. Ошибки загрузки файлов пробрасываются без изменения.
Пути рекомендуется передавать абсолютными, так как относительные пути
вычисляются от `process.cwd()`.

## Опции приложения

Конструктор `Application` принимает необязательный объект параметров.

- `basePath` - префикс всех маршрутов ресурсов. Значения `''` и `/`
  оставляют маршруты без префикса. Адрес OpenAPI документа не
  префиксуется.
- `openApi` - OpenAPI документ отключен по умолчанию. Значение `true`
  включает документ по пути `/openapi.json`. Объект `{info, path}`
  задает сведения документа и абсолютный путь к нему. Маршрут документа
  не включается в собственный документ.
- `preHandler` - глобальный хук или массив хуков, выполняемых до
  обработчика для всех маршрутов.
- `postHandler` - глобальный хук или массив хуков, выполняемых после
  обработчика для всех маршрутов.
- `autoload` - путь к каталогу деклараций и маршрутов или объект с явными
  путями `datasources`, `models`, `resources` и `routes`.

```js
new Application({
  basePath: '/api',
  openApi: {
    path: '/docs.json',
    info: {title: 'My API', version: '1.0.0'},
  },
  preHandler: () => {},
  postHandler: [() => {}],
  autoload: '/app/src',
});
```

Методы экземпляра:

- `defineDatasource(datasourceDef)` - объявляет источник данных.
- `defineModel(modelDefinition)` - объявляет модель.
- `defineResource(resourceDefinition)` - объявляет ресурс.
- `build()` - асинхронно собирает приложение и возвращает `Promise<this>`.
- `getRepository(modelName)` - возвращает репозиторий модели.
- `setRepositoryCtor(Ctor)` - задает конструктор репозитория до первого
  вызова `getRepository`.
- `getRouter()` - возвращает встроенный экземпляр `TrieRouter`.
- `handleRequest(req, res)` - обрабатывает HTTP-запрос; метод привязан
  к экземпляру и может передаваться в `http.createServer`.

Методы `defineDatasource`, `defineModel`, `defineResource` и
`setRepositoryCtor` возвращают `this`. Внешний маршрутизатор не
принимается: приложение создает собственный экземпляр `TrieRouter`.
Маршруты, объявленные напрямую через `getRouter()`, не входят
в декларативный план сборки.

## Модели

Метод `defineModel` принимает определение модели
`@e22m4u/js-repository` и дополнительные политики `hidden` и `readOnly`.

```js
app.defineModel({
  name: 'user',
  datasource: 'db',
  properties: {
    name: {type: DataType.STRING, required: true},
    email: {type: DataType.STRING, required: true},
    active: DataType.BOOLEAN,
    password: {type: DataType.STRING, required: true},
    createdAt: {
      type: DataType.STRING,
      default: () => new Date().toISOString(),
    },
  },
  hidden: ['password'],
  readOnly: ['createdAt'],
});
```

Определение поддерживает свойства, связи, наследование через `base`
и остальные возможности `@e22m4u/js-repository`. Модель без источника
данных является data-only моделью: репозиторий и встроенные операции
для нее недоступны, но проекции и ссылки из операций работают.

Модель не создает HTTP-маршрутов. Для публикации маршрутов объявляется
ресурс с полем `model`. Ошибки формы определения модели обнаруживаются
при вызове `defineModel`, а ссылки на неизвестные модели и имена
`hidden` и `readOnly` проверяются в `build()`.

### Политики полей

- `hidden` - массив имен свойств, исключаемых из ответов и выходных
  проекций модели.
- `readOnly` - массив имен свойств, исключаемых из входных проекций,
  тела запроса и обновляемых данных.

Оба списка должны быть массивами непустых уникальных строк. Наличие имени
среди свойств модели проверяется в `build()` с учетом `base`. Пересечение
`hidden` и `readOnly` допустимо: свойство не попадает ни в ответ, ни
во входные данные. В текущей версии списки не объединяются со
списками базовой модели; наследник повторяет нужные имена у себя.
Значения списков фиксируются при вызове `defineModel`, поэтому
последующие изменения исходных массивов не влияют на сборку.
Политики применяются рекурсивно к связям, развёрнутым через `include`:
`belongsTo` и `hasOne` обрабатываются как объект, `hasMany` и
`referencesMany` - как массив, а полиморфная `belongsTo` разрешается по
дискриминатору. Поэтому `hidden` целевых моделей не раскрывается ни во
встроенных операциях, ни в пользовательских операциях с `returns` в виде
имени модели.

## Ресурсы

Метод `defineResource` объявляет HTTP-представление модели.

```js
app.defineResource({
  model: 'user',
  path: '/users',
  expose: ['find', 'findById', 'create', 'activate'],
  operations: {
    activate: {
      method: 'POST',
      path: '/:id/activate',
      params: {id: DataType.NUMBER},
      returns: 'user',
      handler: async ctx => {
        return app
          .getRepository('user')
          .patchById(ctx.params.id, {active: true});
      },
    },
  },
});
```

Поля ресурса:

- `model` - необязательное имя объявленной модели с источником данных.
  Один ресурс допускается для одной модели.
- `path` - базовый путь ресурса. Начинается с `/` и не содержит
  завершающего `/`, кроме корня `/`. Для ресурса с моделью путь
  необязателен и по умолчанию равен `/${pluralize(model)}`, например
  `/users` и `/cities`. Для ресурса без модели путь обязателен.
- `expose` - массив имен публикуемых операций. При отсутствии поля
  публикуются все допустимые операции ресурса. Пустой массив `[]`
  отключает все маршруты ресурса, сохраняя проекции модели.
- `operations` - карта пользовательских операций. Для ресурса с моделью
  поле необязательно; для ресурса без модели требуется непустой объект.

Неизвестное имя операции в `expose`, некорректный путь и ошибки формы
деклараций операций приводят к `InvalidArgumentError` уже при вызове
`defineResource`. Декларации операций проверяются независимо от
попадания в `expose`. Маршрут создается только для операции из
эффективного набора `expose`.

Декларации копируются при вызове `defineResource`; изменения исходных
объектов после вызова не влияют на сборку. Удаление маршрутов
в рантайме не поддерживается, конфигурация фиксируется после начала
`build()`. Дубликаты методов и полных путей, а также существование
моделей и ссылок проверяются в `build()` до регистрации маршрутов.

## Встроенные операции

Ресурс с моделью получает семь встроенных операций. Значения `{path}`
в таблице обозначают базовый путь ресурса. При отсутствии `expose`
публикуются все семь операций.

| Операция | Метод и путь | Тело | Ответ |
|---|---|---|---|
| `find` | `GET {path}` | - | `200`, массив |
| `findById` | `GET {path}/:id` | - | `200`, `404` |
| `count` | `GET {path}/count` | - | `200`, `{count: number}` |
| `create` | `POST {path}` | `userInput` | `201` |
| `patchById` | `PATCH {path}/:id` | `userPartialInput` | `200`, `404` |
| `replaceById` | `PUT {path}/:id` | `userInput` | `200`, `404` |
| `deleteById` | `DELETE {path}/:id` | - | `204`, `404` |

Тело запроса валидируется, а тело запроса и ответ документируются
по проекциям модели. Операция `count` подсчитывает записи модели и
возвращает объект с целым полем `count`. Отсутствие записи в операциях
с идентификатором преобразуется в `NotFoundError` со статусом `404`.
Ошибки валидации параметров, строки запроса и тела возвращаются со
статусом `400`.

### Фильтрация

Операции `find`, `findById`, `create`, `patchById` и `replaceById`
поддерживают query-параметр `filter` в виде одной JSON-строки:

```http
GET /users?filter={"where":{"name":"Alice"},"limit":10}
```

В реальном запросе значение кодируется в URL. Объект фильтра может
содержать поля `where`, `include`, `fields`, `order`, `limit` и `skip`.
Bracket-синтаксис `filter[where][id]` и повторяющиеся ключи не
поддерживаются.

Строка разбирается как JSON и проверяется на соответствие типу `object`.
Ошибка разбора или типа возвращает `400`.

Операция `count` не использует `filter`: она принимает query-параметр
`where` в виде одной JSON-строки с объектом условия:

```http
GET /users/count?where={"name":"Alice"}
```

`where` разбирается как JSON и проверяется на соответствие типу `object`;
ошибка разбора или типа возвращает `400`. В OpenAPI параметр `where`
описывается через media type `application/json`, а ответ `count` — как
объект с обязательным целым полем `count`.

## Проекции и OpenAPI

Для каждой объявленной модели строятся три проекции:

- `user` - свойства модели без `hidden`, первичный ключ и внешние
  ключи связей. Используется в ответах и `returns`.
- `userInput` - свойства без `hidden`, `readOnly` и первичного ключа;
  обязательность сохраняется. Используется в `body` и `query`.
- `userPartialInput` - как `userInput`, но все свойства опциональны.
  Используется в `patchById` и частичных ссылках `body`.

Схемы плоские: связи представлены внешними ключами и не разворачиваются
в вложенные объекты. При этом `hidden` целевых моделей в рантайме
применяется к связям, развёрнутым через `include`, рекурсивно. Проекции
строятся для всех моделей, включая data-only модели без источника данных и
модели без ресурса.

При включенном OpenAPI три проекции регистрируются компонентами
`components.schemas` под именами `user`, `userInput` и
`userPartialInput`. Ссылки на модели преобразуются в
`#/components/schemas/...`. В OpenAPI копии схем добавляются примеры
значений `examples`: значения по типу или `default` свойства.

OpenAPI документ отключен по умолчанию. Включение выполняется опциями
`openApi: true` или `openApi: {info, path}`. Документ содержит
маршруты всех ресурсов, параметры, тела запросов, ответы и теги.
Путь документа по умолчанию `/openapi.json`; к нему не применяется
`basePath`. Маршрут документа не включается в собственный документ.
OpenAPI документ формируется в формате 3.1.2.

Встроенный сервис разбирает JSON-значения query-параметров, приводит типы
и подставляет значения по умолчанию.

Пример подключения Swagger UI к документу `/openapi.json` приведен
в разделе [Создание проекта](#создание-проекта).

## Пользовательские операции

Пользовательские операции объявляются в поле `operations` ресурса.
Каждая операция содержит метод, путь, обработчик и необязательные
параметры, тело, описание ответа, статус и хуки.

```js
app.defineResource({
  model: 'user',
  path: '/users',
  operations: {
    activate: {
      method: 'POST',
      path: '/:id/activate',
      description: 'Activates a user',
      status: 200,
      params: {id: DataType.NUMBER},
      body: {
        reason: {type: DataType.STRING, required: true},
      },
      returns: 'user',
      preHandler: [checkAuth],
      postHandler: [logResult],
      handler: async ctx => {
        return app
          .getRepository('user')
          .patchById(ctx.params.id, {active: true});
      },
    },
  },
});
```

Поля операции:

- `method` - один из HTTP-методов `GET`, `HEAD`, `POST`, `PUT`, `PATCH`,
  `DELETE`, `OPTIONS` и `TRACE`.
- `path` - путь относительно пути ресурса. Начинается с `/` и не
  содержит завершающего `/`, кроме корня `/`. Каждый сегмент `:name`
  должен быть объявлен в `params`.
- `params` - карта path-параметров. Допускаются скалярные типы и
  массивы скалярных типов; объекты и ссылки на модели запрещены.
  Все path-параметры считаются обязательными.
- `query` - карта query-параметров. Допускаются скаляры, массивы,
  объекты, вложенные `model` и `itemModel`. Корень `query` всегда
  остается картой параметров.
- `body` - описание тела запроса: имя модели, массив из одного имени,
  скалярный тип или карта свойств.
- `returns` - описание ответа: имя модели, массив из одного имени,
  скалярный тип или карта свойств.
- `status` - целое число от `200` до `299`. Значение `204` допускается
  только без `returns`.
- `description` - необязательное описание для OpenAPI.
- `preHandler` и `postHandler` - локальные хуки операции: функция или
  массив функций.
- `handler` - обязательная функция обработчика, принимающая контекст
  запроса.

### Типы параметров

Внутри `params`, `query` и `body` действует синтаксис свойств модели:

```js
email: DataType.STRING
email: {type: DataType.STRING, required: true}
city: {type: DataType.OBJECT, model: 'city'}
tags: {type: DataType.ARRAY, itemType: DataType.STRING}
cities: {
  type: DataType.ARRAY,
  itemType: DataType.OBJECT,
  itemModel: 'city',
}
```

В корне `body` и `returns` строка разрешается сначала как имя модели,
затем как тип `DataType`. Объект в корне всегда является картой свойств.
Ссылка на модель в `body` или `query` использует входную проекцию
с суффиксом `Input`, а в `returns` - выходную проекцию модели.
В `body` допускается частичная ссылка с суффиксом `Partial`, например
`body: 'userPartial'` или `model: 'userPartial'`; она разрешается
в проекцию `userPartialInput`. В `query` и `returns` суффикс `Partial`
запрещен. Ссылки на модели разрешаются на этапе сборки, поэтому порядок
объявления моделей не имеет значения.

В `query` значения типа `object` и `array` передаются одной JSON-строкой:
`?tags=["news","updates"]`. В OpenAPI такие параметры описываются через
`content['application/json'].schema`. Ключи хранения `primaryKey`,
`columnName`, `columnType` и `unique` в группах операции запрещены.

### Статус ответа

Без поля `status` роутер возвращает `200` при наличии значения ответа
и `204` при `null` или `undefined`. В OpenAPI ответ документируется
как `200`. Для операции без тела, документируемой как `204`, задается
`status: 204`. При явном `status` указанный код устанавливается всегда,
в том числе для пустого ответа. Поле `returns` описывает тело ответа
под объявленным статусом.

### Хуки операции

Порядок выполнения хуков:

1. Глобальные `preHandler` приложения.
2. Внутреннее удаление `readOnly` и локальные `preHandler` операции.
3. Обработчик операции.
4. Локальные `postHandler` операции и внутреннее удаление `hidden`.
5. Глобальные `postHandler` приложения.

`preHandler(ctx)` получает контекст запроса. Возврат значения, отличного
от `undefined`, используется как данные ответа и пропускает обработчик,
но не `postHandler`.
`postHandler(ctx, data)` получает данные обработчика и может вернуть
новое значение для ответа. Ручная отправка ответа через `ctx.response`
завершает обработку запроса. Глобальные хуки действуют на все маршруты
приложения, включая немодельные и встроенные.

Внутреннее удаление `readOnly` работает с уже разобранными `body` и
`query`, поэтому `readOnly`-свойства внутри переданных JSON-строкой
вложенных query-объектов тоже удаляются.

## Ресурсы без модели

Немодельные эндпоинты объявляются ресурсом без поля `model`. Такой ресурс
не имеет встроенных операций, собственных проекций и OpenAPI компонентов.

```js
app.defineResource({
  path: '/health',
  operations: {
    check: {
      method: 'GET',
      path: '/',
      handler: async () => ({ok: true}),
    },
  },
});
```

Для ресурса без модели обязательны `path` и непустой объект `operations`.
Поле `expose` может содержать только имена объявленных операций; при
отсутствии `expose` публикуются все операции. Пустой массив `expose: []`
не публикует ни одной операции. Имена встроенных операций в `expose`
такого ресурса запрещены.

Операции немодельного ресурса проходят ту же локальную проверку,
валидацию запросов и генерацию OpenAPI, что и операции модели. Поля
`body`, `query` и `returns` могут ссылаться на любые объявленные модели,
включая data-only модели. Маршруты участвуют в проверке дубликатов
и получают префикс `basePath`.

## Замена встроенных операций

Если ключ в `operations` совпадает с именем встроенной операции, при
публикации используется пользовательская операция. Подмена полная:
метод, путь, параметры, тело, ответ, статус, документация, хуки
и обработчик берутся только из пользовательской декларации.

```js
import {operations} from '@e22m4u/js-backend';

app.defineResource({
  model: 'user',
  operations: {
    create: {
      method: 'POST',
      path: '/register',
      status: 201,
      body: 'user',
      returns: 'user',
      handler: async ctx => {
        const user = await operations.create(ctx);
        await sendWelcomeEmail(user);
        return user;
      },
    },
  },
});
```

В примере операция `create` заменяет встроенную операцию и публикуется
как `POST /users/register`. Логика встроенной операции доступна через
публичный экспорт `operations`: `find`, `findById`, `count`, `create`,
`patchById`, `replaceById` и `deleteById`. Каждая функция принимает
контекст запроса и получает модель из метаданных маршрута, а репозиторий
из сервис-контейнера. Встроенные обработчики доступны только ресурсам
с моделью.

Если пользовательская операция имеет другое имя, но совпадает с
встроенной операцией по методу и полному пути, сборка завершается
ошибкой `InvalidArgumentError`. Ошибка дубликата также возникает для
двух пользовательских операций и для маршрутов разных ресурсов
с одинаковым методом и нормализованным полным путем.

## Ошибки

- `NotFoundError` имеет статус `404` и поле `statusCode`. Ошибка
  возникает при отсутствии записи в `findById`, `patchById`,
  `replaceById` и `deleteById`.
- Ошибки валидации `params`, `query` и `body`, включая некорректный
  JSON в query-объекте или массиве, возвращаются со статусом `400`.
- `InvalidArgumentError` без `statusCode` выбрасывается при локальных
  ошибках деклараций и на этапе `build()`: неизвестные модели и ссылки,
  неверные имена `hidden` и `readOnly`, конфликты компонентов
  и дубликаты маршрутов.
- Вызов `defineDatasource`, `defineModel` или `defineResource` после
  начала `build()` выбрасывает `InvalidArgumentError`.
- `handleRequest` до завершения `build()` возвращает ошибку
  конфигурации вместо обработки запроса.
- Проверка конфигурации и генерация плана выполняются до регистрации
  компонентов и маршрутов, поэтому ошибка сборки не оставляет частично
  зарегистрированных сущностей. Ошибка файла автозагрузки
  пробрасывается как есть, а сборка не отмечается завершенной.
- Прочие исключения преобразуются в ответ `500` без раскрытия
  внутренних деталей.

## Ограничения

- `build()` асинхронный и выполняется до запуска HTTP-сервера.
  Конфигурация фиксируется после начала сборки, удаление маршрутов
  в рантайме не поддерживается.
- Внешний `TrieRouter` не принимается. Маршруты, объявленные вручную
  через `getRouter()`, не участвуют в плане сборки, проверке дубликатов
  и OpenAPI документе.
- Модель не публикует HTTP-маршруты без ресурса. Проекции при этом
  строятся для всех объявленных моделей.
- Списки `hidden` и `readOnly` не наследуются через `base` в текущей
  версии; наследник повторяет нужные имена у себя.
- Имя модели с суффиксом `Partial` конфликтует с частичной проекцией
  и приводит к `InvalidArgumentError` при сборке.
- Схемы моделей плоские: связи не разворачиваются, а `include`
  применяется только в рантайме; `hidden` целевых моделей при этом
  рекурсивно применяется к развёрнутым связям. Даты описываются строками.
- Тип `any` получает пустой пример и не разбирается как JSON
  в query-параметрах.
- `filter`, `where` и другие query-объекты передаются одной JSON-строкой.
  Bracket-синтаксис и повторяющиеся ключи не поддерживаются.
- Тело `application/x-www-form-urlencoded` поддерживает только карту
  свойств. Корневые ссылки на модели и скалярные типы допускаются
  для JSON-тела.
- `setRepositoryCtor` действует глобально и только до первого вызова
  `getRepository`.
- OpenAPI документ является опциональным. Валидация запросов всегда
  включена: глобального выключателя нет. Для пользовательской операции
  проверка определяется объявлением `query` и `body` (группу можно не
  объявлять или использовать тип `any`). Валидация ответов, Swagger UI
  и авторизация в пакет не входят; Swagger UI подключается отдельно
  по документу OpenAPI (см. [Создание проекта](#создание-проекта));
  авторизация реализуется через хуки.

## TypeScript

Пакет содержит декларации типов и поддерживает строгую типизацию.

```ts
import type {
  ApplicationOptions,
  ModelDefinition,
  OperationDeclaration,
  ResourceDefinition,
} from '@e22m4u/js-backend';
```

Экспортируются типы `ApplicationOptions`, `ModelDefinition`,
`ResourceDefinition`, `OperationDeclaration`, `OperationHook`,
`FilterClause`, `BuiltinOperations` и `RequestContext`, а также классы
`Application`, `Repository`, `NotFoundError` и `InvalidArgumentError`.

## Тестирование

```bash
npm run test
npm run test:coverage
npm run build:cjs
```

Команда `test` запускает проверку типов, ESLint и тесты Mocha.
Команда `test:coverage` дополнительно выводит подробный отчет покрытия.
Команда `build:cjs` собирает CommonJS версию в `dist/cjs/index.cjs`.

## Лицензия

MIT

