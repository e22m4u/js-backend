## @e22m4u/js-backend

![npm version](https://badge.fury.io/js/@e22m4u%2Fjs-backend.svg)
![license](https://img.shields.io/badge/license-mit-blue.svg)

Backend-фреймворк для Node.js: источники данных, модели, ресурсы,
валидация входящих данных и OpenAPI документ.

- Создание проекта через CLI одной командой.
- Источники данных, модели, ресурсы и маршруты описываются декларативно.
- Статические маршруты для файлов и документации.
- Встроенные операции над данными модели.
- Ресурсы без модели для health, webhooks и других эндпоинтов.
- Валидация `params`, `query` и `body` по объявленным типам.
- Проекции моделей и OpenAPI документ 3.1.2.
- Глобальные и локальные хуки `preHandler` и `postHandler`.

## Содержание

- [Установка](#установка)
- [Импорт](#импорт)
- [Создание проекта](#создание-проекта)
- [Структура проекта](#структура-проекта)
- [Описание](#описание)
  - [Терминология](#терминология)
- [Источник данных](#источник-данных)
  - [Адаптеры](#адаптеры)
- [Модель](#модель)
  - [Свойства](#свойства)
  - [Связи](#связи)
  - [Репозиторий](#репозиторий)
- [Ресурс](#ресурс)
  - [Встроенные операции](#встроенные-операции)
  - [Пользовательские операции](#пользовательские-операции)
  - [Переопределение операций](#переопределение-операций)
  - [Ресурс без модели](#ресурс-без-модели)
  - [Хуки](#хуки)
- [Маршрут](#маршрут)
  - [Статический маршрут](#статический-маршрут)
- [Опции приложения](#опции-приложения)
- [OpenAPI](#openapi)
- [Ошибки](#ошибки)
- [Тестирование](#тестирование)
- [Лицензия](#лицензия)

## Установка

Требуется Node.js 22 и выше.

```bash
npm install @e22m4u/js-backend
```

## Импорт

Пакет поддерживает ESM и CommonJS.

*ESM*

```js
import {Application, DataType} from '@e22m4u/js-backend';
```

*CommonJS*

```js
const {Application, DataType} = require('@e22m4u/js-backend');
```

## Создание проекта

Новый проект создается командой CLI:

```bash
npx @e22m4u/js-backend@latest create my-api
cd my-api
npm start
```

Команда копирует в каталог проекта файлы шаблона и устанавливает
зависимости. В созданном проекте доступны команды:

- `npm start` - запуск сервера;
- `npm run dev` - запуск сервера с перезапуском при изменении файлов.

Флаги команды `create`:

| Флаг | Описание |
|---|---|
| `-t, --template <name>` | название шаблона проекта |
| `--no-install` | не устанавливать зависимости |
| `-f, --force` | разрешить запись в непустой каталог |
| `-h, --help` | справка по команде |
| `-v, --version` | версия пакета |

Без флага `--template` CLI предлагает выбрать шаблон в интерактивном
терминале и выводит название и описание каждого варианта, а в
неинтерактивном режиме использует шаблон по умолчанию.
Актуальный список шаблонов и параметры команды приведены в справке
`npx @e22m4u/js-backend create --help`.

## Структура проекта

Проект состоит из точки входа `index.js` и каталога `src`:

```text
src/
  boot/
  datasources/
  models/
  resources/
  routes/
index.js
```

Каталог `src` передается приложению опцией `autoload`.

| Каталог | Назначение |
|---|---|
| `boot` | императивная подготовка до загрузки деклараций |
| `datasources` | источники данных и подключения к базам |
| `models` | модели, их свойства и связи |
| `resources` | HTTP-ресурсы моделей и отдельные эндпоинты |
| `routes` | пользовательские и статические маршруты приложения |

Каждый файл экспортирует по умолчанию функцию (в том числе `async`),
которая получает единственный аргумент `app` - экземпляр приложения:

```js
export default app => {
  // объявление сущности или подготовка в boot
};
```

Экземпляр предоставляет методы:

- `defineDatasource` - объявляет источник данных;
- `defineModel` - объявляет модель;
- `defineResource` - объявляет ресурс;
- `defineRoute` - объявляет пользовательский маршрут;
- `defineStaticRoute` - объявляет статический маршрут;
- `addHook` - добавляет глобальный HTTP-хук или lifecycle-хук;
- `getRepository` - возвращает репозиторий модели;
- `getService` - возвращает сервис, создавая его при необходимости;
- `getRegisteredService` - возвращает зарегистрированный сервис;
- `hasService` - проверяет наличие сервиса в контейнере;
- `addService` - добавляет конструктор сервиса в контейнер;
- `useService` - добавляет конструктор и создаёт экземпляр сервиса;
- `setService` - регистрирует готовый экземпляр сервиса.

Каталог `boot` загружается первым и предназначен для императивной
подготовки: загрузки переменных окружения и конфигурации, настройки
логгера или SDK, общей инициализации. Во время выполнения `boot` обычные
модели и репозитории еще не объявлены; для общих сущностей можно
использовать методы фасада `define*`:

```js
export default async app => {
  // подготовка окружения, логгера, SDK
};
```

Каталоги обходятся нерекурсивно, файлы сортируются по имени. Порядок
загрузки фиксирован:

1. `boot`
2. `datasources`
3. `models`
4. `resources`
5. `routes`

Отсутствующие стандартные каталоги пропускаются. Явные пути задаются
объектом:

```js
autoload: {
  boot: '/app/src/boot',
  datasources: '/app/src/datasources',
  models: '/app/src/models',
  resources: '/app/src/resources',
  routes: '/app/src/routes',
}
```

Точка входа создает приложение, собирает его и запускает сервер:

```js
import http from 'node:http';
import path from 'node:path';
import {Application} from '@e22m4u/js-backend';

const app = new Application({
  basePath: '/api',
  staticBaseDir: import.meta.dirname,
  openApi: true,
  autoload: path.join(import.meta.dirname, 'src'),
});

await app.build();

const server = http.createServer(app.handleRequest);

server.listen(3000, 'localhost');
```

Метод `build()` асинхронный и вызывается до старта сервера. Он
загружает каталоги `autoload`, проверяет декларации, строит маршруты и
выполняет lifecycle-хуки (сейчас доступен `afterBuild`).

## Описание

Приложение собирается из источников данных, моделей, ресурсов и
маршрутов:

```mermaid
flowchart TD

  APP[Application]
  DS[Источник данных]
  AD[Адаптер]
  M[Модель]
  REP[Репозиторий]
  RES[Ресурс]
  RT[Маршрут]

  APP --> DS
  APP --> RES
  APP --> RT
  DS --> AD
  M --> DS
  REP --> M
  RES --> M
```

- **Источник данных** задает подключение к базе через *адаптер*;
- **Модель** описывает свойства и связи документа;
- **Репозиторий** читает и записывает данные модели;
- **Ресурс** публикует операции с моделью по HTTP;
- **Маршрут** объявляет отдельный HTTP-эндпоинт без привязки к модели.

## Источник данных

Источник данных объявляется в каталоге `datasources`:

```js
export default app => {
  app.defineDatasource({
    name: 'db',
    adapter: 'memory',
  });
};
```

- `name` - имя источника, на которое ссылаются модели;
- `adapter` - имя адаптера базы данных.

### Адаптеры

Адаптер выбирается полем `adapter` и подключается по имени. Пакеты
адаптеров имеют общее правило имени
`@e22m4u/js-repository-<name>-adapter`.

| Адаптер | Описание | Установка |
|---|---|---|
| `memory` | база данных в памяти процесса | встроенный |
| `mongodb` | MongoDB | `@e22m4u/js-repository-mongodb-adapter` |

Внешний адаптер устанавливается отдельным пакетом:

```bash
npm install @e22m4u/js-repository-mongodb-adapter
```

Импортировать адаптер не нужно, приложение находит его по имени.
Параметры подключения передаются в определении источника данных:

```js
export default app => {
  app.defineDatasource({
    name: 'db',
    adapter: 'mongodb',
    host: '127.0.0.1',
    port: 27017,
    database: 'myDatabase',
  });
};
```

Список параметров приведен в документации пакета адаптера.

## Модель

Модель объявляется в каталоге `models`:

```js
import {DataType} from '@e22m4u/js-backend';

export default app => {
  app.defineModel({
    name: 'user',
    datasource: 'db',
    properties: {
      name: {
        type: DataType.STRING,
        required: true,
      },
      email: DataType.STRING,
      password: DataType.STRING,
      createdAt: {
        type: DataType.STRING,
        default: () => new Date().toISOString(),
      },
    },
    hidden: ['password'],
    readOnly: ['createdAt'],
  });
};
```

- `name` - имя модели;
- `datasource` - имя источника данных;
- `properties` - свойства модели, их типы и обязательность;
- `relations` - связи с другими моделями;
- `hidden` - свойства, исключаемые из ответов;
- `readOnly` - свойства, исключаемые из входящих данных.

Модель не публикует HTTP-маршруты. Для появления эндпоинтов
объявляется ресурс.

### Свойства

Свойства объявляются в поле `properties`. Тип задается константами
`DataType`:

| Тип | Значение |
|---|---|
| `DataType.STRING` | строка |
| `DataType.NUMBER` | число |
| `DataType.BOOLEAN` | логическое значение |
| `DataType.ARRAY` | массив |
| `DataType.OBJECT` | объект |
| `DataType.ANY` | любое значение |

```js
properties: {
  name: {
    type: DataType.STRING,
    required: true,
  },
  age: {
    type: DataType.NUMBER,
    default: 18,
  },
  active: DataType.BOOLEAN,
}
```

- `type` - тип значения свойства;
- `required` - обязательность свойства;
- `default` - значение по умолчанию или функция, возвращающая его.

Свойство можно задать сокращенно типом (`active: DataType.BOOLEAN`) или
объектом с опциями, как у `name` и `age` в примере выше.

### Связи

Связи объявляются в поле `relations` и включаются в выборку опцией
`include`:

```js
relations: {
  roles: {
    type: RelationType.REFERENCES_MANY,
    model: 'role',
  },
},
```

| Тип | Описание |
|---|---|
| `RelationType.BELONGS_TO` | ссылка на целевую модель по идентификатору |
| `RelationType.HAS_ONE` | обратная сторона `belongsTo`, одна запись |
| `RelationType.HAS_MANY` | обратная сторона `belongsTo`, много записей |
| `RelationType.REFERENCES_MANY` | ссылка на записи целевой модели массивом |

- `type` - тип связи;
- `model` - имя целевой модели;
- `foreignKey` - свойство внешнего ключа, необязательное поле.

### Репозиторий

Метод `getRepository` возвращает репозиторий модели:

```js
const userRepository = app.getRepository('user');
```

| Метод | Описание |
|---|---|
| `create(data)` | создает запись |
| `find(filter)` | возвращает массив записей |
| `findOne(filter)` | возвращает первую подходящую запись |
| `findById(id, filter)` | возвращает запись по идентификатору |
| `count(where)` | возвращает количество записей |
| `exists(id)` | проверяет наличие записи |
| `patchById(id, data)` | изменяет запись по идентификатору |
| `patch(data, where)` | изменяет подходящие записи |
| `replaceById(id, data)` | заменяет запись по идентификатору |
| `replaceOrCreate(data)` | заменяет или создает запись |
| `delete(where)` | удаляет подходящие записи |
| `deleteById(id)` | удаляет запись по идентификатору |

Методы возвращают `Promise`. Фильтр чтения поддерживает поля `where`,
`order`, `limit`, `skip`, `fields` и `include`:

```js
const users = await app.getRepository('user').find({
  where: {active: true},
  order: 'name ASC',
  limit: 10,
  fields: ['id', 'name'],
});
```

Условия `where` поддерживают операторы:

- `eq`
- `neq`
- `gt`
- `lt`
- `gte`
- `lte`
- `inq`
- `nin`
- `between`
- `exists`
- `like`
- `nlike`
- `ilike`
- `nilike`
- `regexp`

А также логические операторы `and` и `or`.

## Ресурс

Ресурс публикует модель по HTTP и объявляется в каталоге `resources`:

```js
export default app => {
  app.defineResource({
    model: 'user',
    path: '/users',
    expose: ['find', 'findById', 'create'],
  });
};
```

- `model` - имя модели ресурса;
- `path` - базовый путь, по умолчанию `/${pluralize(model)}`;
- `expose` - имена публикуемых операций, без поля публикуются все;
- `operations` - пользовательские операции;
- `overrides` - частичное переопределение встроенных и пользовательских
  операций;
- `preHandler` и `postHandler` - локальные хуки всех операций ресурса.

Пустой `expose: []` отключает маршруты ресурса.

### Встроенные операции

Ресурс с моделью получает встроенные операции:

| Операция | Метод и путь | Ответ |
|---|---|---|
| `find` | `GET {path}` | массив записей |
| `findById` | `GET {path}/:id` | запись или `404` |
| `count` | `GET {path}/count` | `{count: number}` |
| `create` | `POST {path}` | созданная запись, `201` |
| `patchById` | `PATCH {path}/:id` | измененная запись |
| `replaceById` | `PUT {path}/:id` | замененная запись |
| `deleteById` | `DELETE {path}/:id` | пустой ответ, `204` |

Тело запроса валидируется по проекциям модели. Ошибки валидации
возвращаются со статусом `400`.

Операции `find`, `findById`, `create`, `patchById` и `replaceById`
поддерживают query-параметр `filter` в виде JSON-строки:

```http
GET /users?filter={"where":{"name":"Alice"},"limit":10}
```

Объект фильтра может содержать `where`, `include`, `fields`, `order`,
`limit` и `skip`. Операция `count` принимает параметр `where`.

Схемы `filter` и `where` описаны встроенными data-only моделями
`filterClause` и `whereClause`: они регистрируются автоматически, не
создают таблиц и репозиториев, а их имена зарезервированы. Имена моделей
экспортируются из корня пакета как `FILTER_CLAUSE_MODEL_NAME` и
`WHERE_CLAUSE_MODEL_NAME`. В пользовательской операции, которая
использует `filter` или `where`, параметр объявляется ссылкой на
встроенную модель:

```js
import {
  DataType,
  FILTER_CLAUSE_MODEL_NAME,
  WHERE_CLAUSE_MODEL_NAME,
} from '@e22m4u/js-backend';

query: {
  filter: {
    type: DataType.OBJECT,
    model: FILTER_CLAUSE_MODEL_NAME,
  },
  where: {
    type: DataType.OBJECT,
    model: WHERE_CLAUSE_MODEL_NAME,
  },
}
```

### Пользовательские операции

Пользовательская операция объявляется в поле `operations`:

```js
import {DataType} from '@e22m4u/js-backend';

export default app => {
  app.defineResource({
    model: 'user',
    path: '/users',
    operations: {
      activate: {
        method: 'POST',
        path: '/:id/activate',
        params: {id: DataType.NUMBER},
        body: {reason: {type: DataType.STRING, required: true}},
        returns: 'user',
        handler: async ctx => {
          return app
            .getRepository('user')
            .patchById(ctx.params.id, {active: true});
        },
      },
    },
  });
};
```

- `method` и `path` - HTTP-метод и путь относительно ресурса;
- `params`, `query`, `body` - описание параметров и тела запроса;
- `returns` - описание ответа, например имя модели;
- `status` - код ответа от `200` до `299`;
- `preHandler` и `postHandler` - локальные хуки операции;
- `handler` - функция обработчика, получающая контекст запроса.

Без поля `status` ответ получает `200`, а при пустом результате `204`.
Из ответа удаляются свойства `hidden`, из входящих данных - `readOnly`.

### Переопределение операций

Поле `overrides` задает поверхностный патч существующей встроенной или
объявленной операции в `operations`. Переопределяются только указанные поля,
остальные (`method`, `path`, `status`, схемы, хуки) сохраняются.

```js
import {operations} from '@e22m4u/js-backend';

export default app => {
  app.defineResource({
    model: 'user',
    overrides: {
      create: {
        handler: async ctx => {
          if (typeof ctx.body?.email === 'string') {
            ctx.body = {
              ...ctx.body,
              email: ctx.body.email.toLowerCase(),
            };
          }
          return operations.create(ctx);
        },
      },
    },
  });
};
```

Здесь у встроенной `create` заменяется только `handler`: путь, статус `201`,
валидация `body`/`query` и OpenAPI остаются прежними. Встроенные handler-ы
экспортируются как `operations` и вызываются явно.

`overrides` можно применять и к операциям из `operations`, и к ресурсам без
модели. В отличие от полной подмены через `operations`, патч не требует
повторять декларацию операции. Имя операции и поля патча проверяются при
`defineResource`, а итоговая объединенная декларация - при `build()`.

### Ресурс без модели

Ресурс без поля `model` содержит только пользовательские операции:

```js
export default app => {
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
};
```

Для такого ресурса обязательны `path` и непустой объект `operations`.

### Хуки

- `preHandler(ctx)` выполняется до обработчика; возврат значения
  заменяет результат и пропускает основной обработчик (`handler`).
- `postHandler(ctx, data)` получает данные обработчика и может вернуть
  новое значение ответа.

Хуки задаются глобально в опциях приложения, на уровне ресурса и локально в
операции или маршруте `defineRoute`.

Глобальный HTTP-хук добавляется методом `app.addHook(type, hook)`.
Тип хука задаётся строкой или константой `RouterHookType`
(`preHandler`, `postHandler`, `onRequest`, `onDefineRoute`),
а `hook` - функция-обработчик. Метод возвращает `app`.

### Lifecycle-хуки приложения

Метод `app.addHook` также принимает lifecycle-хуки приложения
(`ApplicationHookType`). Сейчас доступен единственный хук -
`ApplicationHookType.AFTER_BUILD` (`afterBuild`). Он выполняется после
завершения `build()`, когда модели, репозитории и маршруты уже готовы,
и получает собранный экземпляр `Application`:

```js
import {ApplicationHookType} from '@e22m4u/js-backend';

app.addHook(ApplicationHookType.AFTER_BUILD, async builtApp => {
  const repository = builtApp.getRepository('user');
  await repository.create({username: 'admin'});
});
```

Хук можно зарегистрировать и из каталога `boot`, где файл получает экземпляр
приложения и вызывает `app.addHook`. Метод `build()` ожидает хуки
последовательно в порядке регистрации. Ошибка хука отклоняет `build()` и
не позволяет приложению считаться собранным. Повторный `build()` после
успешной сборки хуки не запускает. Регистрация lifecycle-хука после
завершения `build()` выбрасывает `InvalidArgumentError`.

Порядок выполнения:

1. глобальный `preHandler`,
2. `preHandler` ресурса,
3. `preHandler` операции,
4. `handler` обработчик,
5. `postHandler` операции,
6. `postHandler` ресурса,
7. глобальный `postHandler`.

Внутреннее удаление `readOnly` выполняется до хуков, а удаление `hidden`
из ответа - после них.

## Маршрут

Каталог `routes` содержит пользовательские маршруты, не привязанные к
модели:

```js
export default app => {
  app.defineRoute({
    method: 'GET',
    path: '/',
    handler: () => 'Hello World!',
  });
};
```

Метод `defineRoute` принимает объект с полями `method`, `path`,
`params`, `query`, `body`, `preHandler`, `postHandler` и `handler`:

```js
import {DataType} from '@e22m4u/js-backend';

export default app => {
  app.defineRoute({
    method: 'POST',
    path: '/users/:id/activate',
    params: {id: DataType.NUMBER},
    query: {dryRun: DataType.BOOLEAN},
    body: {reason: {type: DataType.STRING, required: true}},
    handler: ctx => ({id: ctx.params.id, reason: ctx.body.reason}),
  });
};
```

- `method` и `path` - HTTP-метод и абсолютный путь маршрута;
- `params`, `query`, `body` - описание параметров и тела запроса;
- `preHandler` и `postHandler` - локальные хуки маршрута;
- `handler` - функция обработчика, получающая контекст запроса.

Свойство в `params`, `query` и `body` задается типом (`DataType.STRING`)
или объектом с опциями (`{type: DataType.STRING, required: true}`), как и
свойство модели. Корневое значение `body` может быть именем модели,
скалярным типом, массивом из одного элемента или картой свойств.

Значения `params`, `query` и `body` валидируются до вызова обработчика,
ошибки возвращаются со статусом `400`. В `body` и `query` доступны
ссылки на модели: имя модели, `userPartial` для частичного тела и
`{type: DataType.OBJECT, model: 'user'}` для свойства. Свойства
`readOnly` удаляются из входящих данных, а `hidden` из ответа не
удаляются: декларация маршрута не описывает ответ.

Маршруты загружаются последними и не входят в OpenAPI документ.
Префикс `basePath` к ним не применяется. Поля `returns`, `status` и
`description` не поддерживаются и приводят к `InvalidArgumentError`.
Совпадение `method` и `path` с маршрутом ресурса, другим маршрутом или
путем документа OpenAPI обнаруживается в `build()` до применения
изменений.

### Статический маршрут

Статический маршрут как и обычные маршруты объявляется в каталоге `routes`
с помощью специального метода `defineStaticRoute`:

```js
// src/routes/docs.js
import getSwaggerUiPath from 'swagger-ui-dist/absolute-path.js';

export default app => {
  app.defineStaticRoute({
    urlPath: '/docs',
    fsPath: 'swagger/index.html',
  });

  app.defineStaticRoute({
    urlPath: '/docs/assets',
    fsPath: getSwaggerUiPath(),
  });
};
```

Поля определения:

- `urlPath` - абсолютный URL-путь (начинается с `/`), по которому отдается
  файл или каталог;
- `fsPath` - путь файловой системы к файлу или каталогу.

Относительный `fsPath` разрешается относительно опции `staticBaseDir`
(абсолютный путь к базовому каталогу). Если `staticBaseDir` не задан,
`fsPath` должен быть абсолютным. Например, при
`staticBaseDir: import.meta.dirname` путь `swagger/index.html` указывает
на `swagger/index.html` в корне проекта.

`defineStaticRoute` проверяет, что `urlPath` начинается с `/`, а `fsPath`
указывает на существующий файл или каталог. Метод возвращает `this`.
Как и остальные `define*`, его нельзя вызывать после запуска `build()`.

Статический маршрут имеет приоритет при совпадении URL с обычным
маршрутом. Если файл не найден, запрос обрабатывается обычными
маршрутами. Поддерживаются методы `GET` и `HEAD`. Префикс `basePath`,
OpenAPI и хуки к статическим маршрутам не применяются. Файлы начинают
отдаваться после успешного `build()`.

## Опции приложения

Конструктор `Application` поддерживает следующие варианты вызова:

```js
new Application();
new Application(options);
new Application(container);
new Application(container, options);
```

`container` - экземпляр `ServiceContainer` из `@e22m4u/js-service`
(реэкспортируется пакетом). Если контейнер не передан, приложение создаёт
собственный; если передан - использует его, регистрируя в нём себя под
классом `Application`.

Объект `options` необязателен и поддерживает поля:

- `basePath` - префикс маршрутов ресурсов;
- `staticBaseDir` - абсолютный путь базового каталога для статических маршрутов;
- `openApi` - документ OpenAPI: `true` или объект с полями документа
  (`info`, `components`, `security`, `servers` и т.д.) и служебным `path`;
- `preHandler` и `postHandler` - глобальные хуки;
- `autoload` - путь к каталогу или объект с явными путями
  (`boot`, `datasources`, `models`, `resources`, `routes`).

```js
new Application({
  basePath: '/api',
  staticBaseDir: '/app',
  openApi: {
    path: '/docs.json',
    info: {title: 'My API', version: '1.0.0'},
    components: {
      securitySchemes: {
        bearerAuth: {type: 'http', scheme: 'bearer'},
      },
    },
  },
  preHandler: () => {},
  postHandler: [() => {}],
  autoload: '/app/src',
});
```

Методы экземпляра:

- `defineDatasource(definition)` - объявляет источник данных;
- `defineModel(definition)` - объявляет модель;
- `defineResource(definition)` - объявляет ресурс;
- `defineRoute(definition)` - объявляет пользовательский маршрут;
- `defineStaticRoute(definition)` - объявляет статический маршрут;
- `addHook(type, hook)` - добавляет глобальный или lifecycle-хук;
- `build()` - собирает приложение;
- `getRepository(modelName)` - возвращает репозиторий модели;
- `handleRequest(req, res)` - обрабатывает HTTP-запрос.

`Application` наследует `Service` и использует собственный или переданный
`ServiceContainer`: `app.container`, `app.getService(ctor, ...args)`,
`app.getRegisteredService(ctor, ...args)`, `app.hasService(ctor)`,
`app.addService(ctor, ...args)`, `app.useService(ctor, ...args)` и
`app.setService(ctor, instance)`. Сервисы доступны в обработчиках через
`ctx.container`, а сам `app` зарегистрирован под классом `Application`.
Реестры `ModelMetaRegistry`, `ResourceRegistry` и `ApplicationHookRegistry`
также являются сервисами: их можно заранее зарегистрировать в переданном
контейнере, чтобы приложение использовало пользовательские экземпляры.

## OpenAPI

OpenAPI документ отключен по умолчанию. Включение выполняется опцией
`openApi: true` или объектом с корневыми полями OpenAPI (`info`,
`components`, `security`, `servers` и т.д.) и служебным `path`. Поле
`path` задаёт адрес документа и в сам документ не попадает; остальные
поля объединяются с базовым OpenAPI-документом (например, можно
объявить `components.securitySchemes`). Документ формируется в формате
3.1.2 по маршрутам ресурсов.

Путь документа по умолчанию `/openapi.json`, `basePath` к нему не
применяется. Для каждой модели в `components.schemas` регистрируются
проекции `user`, `userInput` и `userPartialInput`; встроенные модели
`filterClause` и `whereClause` также дают свои компоненты. Query-параметры
`filter` и `where` ссылаются на `filterClauseInput` и `whereClauseInput`.
Документируются только успешные ответы операций; ошибки `400`, `404` и
`500` остаются рантайм-поведением и в OpenAPI не описываются.

## Ошибки

- `NotFoundError` - статус `404`, запись не найдена;
- ошибки валидации `params`, `query` и `body` - статус `400`;
- `InvalidArgumentError` - ошибки деклараций, сборки и конфликтов
  маршрутов;
- прочие исключения - статус `500`.

## Тестирование

```bash
npm run test
npm run test:coverage
npm run build:cjs
```

## Лицензия

MIT
