## @e22m4u/js-backend

![npm version](https://badge.fury.io/js/@e22m4u%2Fjs-backend.svg)
![license](https://img.shields.io/badge/license-mit-blue.svg)

Backend-фреймворк для Node.js: источники данных, модели, ресурсы,
валидация входящих данных и OpenAPI-документ.

- Создание проекта через CLI одной командой.
- Источники данных, модели, ресурсы и маршруты описываются декларативно.
- Статические маршруты для файлов и документации.
- Встроенные операции над данными модели.
- Ресурсы без модели для health, webhooks и других эндпоинтов.
- Валидация `params`, `query` и `body` по объявленным типам.
- Проекции моделей и OpenAPI-документ 3.1.2.
- Глобальные и локальные хуки `preHandler` и `postHandler`.

## Содержание

- [Установка](#установка)
- [Импорт](#импорт)
- [Описание](#описание)
  - [Терминология](#терминология)
- [Базовый пример](#базовый-пример)
- [Создание проекта](#создание-проекта)
- [Структура проекта](#структура-проекта)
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
  - [Lifecycle-хуки приложения](#lifecycle-хуки-приложения)
- [Маршрут](#маршрут)
  - [Контекст запроса](#контекст-запроса)
  - [Статический маршрут](#статический-маршрут)
- [Загрузка файлов](#загрузка-файлов)
  - [Схема OpenAPI](#схема-openapi)
- [CORS](#cors)
- [Опции приложения](#опции-приложения)
- [Сервис-контейнер](#сервис-контейнер)
  - [Свой сервис](#свой-сервис)
  - [Регистрация сервиса](#регистрация-сервиса)
  - [Использование сервиса](#использование-сервиса)
  - [Время жизни сервиса](#время-жизни-сервиса)
  - [Иерархия контейнеров](#иерархия-контейнеров)
  - [Подмена и пересоздание](#подмена-и-пересоздание)
  - [Методы контейнера](#методы-контейнера)
- [Справочник API](#справочник-api)
  - [Метод defineDatasource](#метод-definedatasource)
  - [Метод defineModel](#метод-definemodel)
  - [Метод defineResource](#метод-defineresource)
  - [Метод defineRoute](#метод-defineroute)
  - [Метод defineStaticRoute](#метод-definestaticroute)
  - [Метод addHook](#метод-addhook)
  - [Метод build](#метод-build)
  - [Метод getRepository](#метод-getrepository)
  - [Метод handleRequest](#метод-handlerequest)
  - [Метод getService](#метод-getservice)
  - [Метод getRegisteredService](#метод-getregisteredservice)
  - [Метод hasService](#метод-hasservice)
  - [Метод addService](#метод-addservice)
  - [Метод useService](#метод-useservice)
  - [Метод setService](#метод-setservice)
- [OpenAPI](#openapi)
- [Ошибки](#ошибки)
- [Ограничения](#ограничения)
- [Отладка](#отладка)
- [Тесты](#тесты)
- [Лицензия](#лицензия)

## Установка

Требуется Node.js 22 и выше.

```bash
npm install @e22m4u/js-backend
```

## Импорт

Модуль поддерживает ESM и CommonJS стандарты.

*ESM*

```js
import {Application, DataType} from '@e22m4u/js-backend';
```

*CommonJS*

```js
const {Application, DataType} = require('@e22m4u/js-backend');
```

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
  SRT[Статический маршрут]

  APP --> DS
  APP --> RES
  APP --> RT
  APP --> SRT
  DS --> AD
  M --> DS
  REP --> M
  RES --> M
```

- *Источник данных* - задает подключение к базе через адаптер;
- *Адаптер* - реализует взаимодействие с конкретной базой данных;
- *Модель* - описывает свойства и связи документа;
- *Репозиторий* - читает и записывает данные модели;
- *Ресурс* - публикует операции с моделью по HTTP;
- *Маршрут* - объявляет отдельный HTTP-эндпоинт без привязки к модели;
- *Статический маршрут* - отдает по URL файлы и каталоги.

### Терминология

Описание ключевых понятий.

- **Источник данных** (*Datasource*) - именованная конфигурация
подключения к базе данных. Содержит название адаптера и параметры
соединения.

- **Адаптер** (*Adapter*) - реализация взаимодействия с конкретной базой
данных. Подключается по имени пакета
`@e22m4u/js-repository-<name>-adapter`.

- **Модель** (*Model*) - описание структуры документа. Содержит свойства,
связи и проекции `hidden` и `readOnly`.

- **Свойство** (*Property*) - описание отдельного поля модели. Определяет
тип значения, обязательность наличия и значение по умолчанию.

- **Связь** (*Relation*) - отношение между моделями, включаемое в выборку
опцией `include`.

- **Проекция** (*Projection*) - набор свойств модели для конкретного
случая: `user` для ответа, `userInput` для входящих данных и
`userPartialInput` для частичного обновления.

- **Репозиторий** (*Repository*) - интерфейс чтения и записи данных
модели.

- **Ресурс** (*Resource*) - публикация операций модели по HTTP.

- **Операция** (*Operation*) - эндпоинт ресурса с HTTP-методом, путем,
схемами запроса и обработчиком.

- **Маршрут** (*Route*) - эндпоинт, объявленный вне ресурса.

- **Статический маршрут** (*Static route*) - эндпоинт, который отдает по
URL файлы и каталоги.

- **Сервис-контейнер** (*Service container*, DI, Dependency Injection,
IoC) - контейнер зависимостей приложения и сервисов фреймворка
(см. [Сервис-контейнер](#сервис-контейнер)).

*i. Понятия «источник данных», «модель», «свойство», «связь» и
«репозиторий» принадлежат пакету
[@e22m4u/js-repository](https://www.npmjs.com/package/@e22m4u/js-repository)
и описаны в его документации.*

## Базовый пример

Пример повторяет шаблон `base-api-server`, который создается командой
`create` (см. [Создание проекта](#создание-проекта)). Объявления
размещаются по каталогам `src`.

```txt
.
├── src
│   ├── datasources
│   │   └── db.js
│   ├── models
│   │   └── task.js
│   └── resources
│       └── task.js
└── index.js
```

Источник данных.

```js
// src/datasources/db.js
export default app => {
  app.defineDatasource({
    name: 'db',
    adapter: 'memory',
  });
};
```

Модель.

```js
// src/models/task.js
import {DataType} from '@e22m4u/js-backend';

export default app => {
  app.defineModel({
    name: 'task',
    datasource: 'db',
    properties: {
      title: {
        type: DataType.STRING,
        required: true,
        unique: true,
      },
      completed: {
        type: DataType.BOOLEAN,
        default: false,
      },
      createdAt: {
        type: DataType.STRING,
        default: () => new Date().toISOString(),
      },
    },
    readOnly: ['createdAt'],
  });
};
```

Ресурс.

```js
// src/resources/task.js
export default app => {
  app.defineResource({
    model: 'task',
  });
};
```

Точка входа создает приложение, собирает его и запускает сервер.

```js
// index.js
import http from 'node:http';
import path from 'node:path';
import {Application} from '@e22m4u/js-backend';

const app = new Application({
  basePath: '/api',
  openApi: true,
  autoload: path.join(import.meta.dirname, 'src'),
});

await app.build();

const server = http.createServer(app.handleRequest);

server.listen(3000, 'localhost');
```

Запуск сервера.

```bash
node index.js
```

Запросы к созданному эндпоинту.

```js
// POST /api/tasks {"title": "First task"}
// -> 201 Created
// {"id":1,"title":"First task","completed":false,"createdAt":"2027-01-01T00:00:00.000Z"}

// GET /api/tasks
// -> 200 OK
// [{"id":1,"title":"First task","completed":false,"createdAt":"2027-01-01T00:00:00.000Z"}]

// GET /api/tasks/999
// -> 404 Not Found
// {"error": {"message": "Model \"task\" with id 999 was not found."}}
```

Заголовок `Content-Type` ответа определяется типом данных: для объекта,
массива, числа и логического значения это `application/json`, для строки
`text/plain`, для буфера и потока `application/octet-stream`. Пустой
результат операции отправляется со статусом `204` и без тела.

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

**Флаги команды `create`**

| флаг | описание |
|---|---|
| `-t, --template <name>` | название шаблона проекта |
| `--no-install` | не устанавливать зависимости |
| `-f, --force` | разрешить запись в непустой каталог |
| `-h, --help` | справка по команде |
| `-v, --version` | версия пакета |

**Шаблоны**

| шаблон | описание |
|---|---|
| [`base-api-server`](templates/base-api-server/README.md) | REST API сервер с ресурсом `task` и Swagger UI |
| [`hello-world`](templates/hello-world/README.md) | минимальный веб-сервер с одним маршрутом |
| [`rbac-api-server`](templates/rbac-api-server/README.md) | REST API сервер с пользователями, ролями, аутентификацией и RBAC |

Без флага `--template` CLI предлагает выбрать шаблон в интерактивном
терминале и выводит название и описание каждого варианта, а в
неинтерактивном режиме использует шаблон по умолчанию. Актуальный список
шаблонов и параметры команды приведены в справке
`npx @e22m4u/js-backend create --help`.

## Структура проекта

Проект состоит из точки входа `index.js` и каталога `src`, который
передается приложению опцией `autoload`. Поддерживаются две структуры:
линейная (каталоги по фазам загрузки) и модульная (каталог `modules` с
подкаталогами по доменным модулям).

**Линейная структура**

```txt
.
├── src
│   ├── boot
│   ├── datasources
│   ├── models
│   ├── resources
│   └── routes
└── index.js
```

| каталог | назначение |
|---|---|
| `boot` | императивная подготовка до загрузки деклараций |
| `datasources` | источники данных и подключения к базам |
| `models` | модели, их свойства и связи |
| `resources` | HTTP-ресурсы моделей и отдельные эндпоинты |
| `routes` | пользовательские и статические маршруты приложения |

**Модульная структура**

```txt
.
├── src
│   └── modules
│       ├── task
│       │   ├── task.boot.js
│       │   ├── task.datasource.js
│       │   ├── task.model.js
│       │   ├── task.resource.js
│       │   ├── task.routes.js
│       │   └── helpers
│       │       └── ...
│       └── user
│           ├── user.model.js
│           └── user.resource.js
└── index.js
```

В модульной структуре загружаются только файлы модуля с перечисленными
ниже суффиксами (расширения `.js`, `.mjs`, `.cjs`):

| суффикс | фаза | аналог в линейной структуре |
|---|---|---|
| `*.boot.js` | `boot` | каталог `boot` |
| `*.datasource.js` | `datasources` | каталог `datasources` |
| `*.model.js` | `models` | каталог `models` |
| `*.resource.js` | `resources` | каталог `resources` |
| `*.routes.js` | `routes` | каталог `routes` |

Например, `modules/task/task.model.js` объявляет модель, а
`modules/task/role.model.js` - еще одну модель того же модуля. Остальные
файлы модуля и его подкаталоги загрузчиком не читаются: их подключают через
`import` из файлов-деклараций (хуки, use-case-ы, вспомогательные функции).

Каждый файл экспортирует по умолчанию функцию (в том числе `async`),
которая получает единственный аргумент `app` - экземпляр приложения:

```js
export default app => {
  // объявление сущности или подготовка в boot
};
```

В файлах каталога `src` доступны декларативные методы экземпляра:

- `defineDatasource` - объявляет источник данных;
- `defineModel` - объявляет модель;
- `defineResource` - объявляет ресурс;
- `defineRoute` - объявляет пользовательский маршрут;
- `defineStaticRoute` - объявляет статический маршрут;
- `addHook` - добавляет глобальный HTTP-хук или lifecycle-хук.

*i. Сигнатуры методов описаны в разделе [Справочник API](#справочник-api),
а работа с сервисами - в разделе
[Сервис-контейнер](#сервис-контейнер).*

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

В модульной структуре фазы выполняются в том же порядке, а внутри фазы
каталоги модулей обходятся по алфавиту (числовые имена сортируются как
числа: `m2` раньше `m10`). Если в проекте есть и линейные каталоги, и
`modules`, сначала загружается линейный каталог фазы, затем модули этой же
фазы. Смешивать структуры в одном проекте технически возможно, но не
рекомендуется.

Отсутствующие стандартные каталоги пропускаются. Каталог `modules`
подхватывается автоматически, если он есть рядом с линейными каталогами;
его отсутствие ошибкой не считается. Явные пути задаются объектом:

```js
autoload: {
  boot: '/app/src/boot',
  datasources: '/app/src/datasources',
  models: '/app/src/models',
  resources: '/app/src/resources',
  routes: '/app/src/routes',
  modules: '/app/src/modules',
}
```

*i. Отсутствие каталога по явно указанному ключу является ошибкой.*

Файл, имя которого совпало с суффиксом, но который не экспортирует функцию
по умолчанию, ошибкой не считается: он пропускается, как и в линейной
структуре (именованные экспорты и классы не вызываются).

Файл модуля, в котором суффикс декларации записан в другом числе
(`*.boots.js`, `*.datasources.js`, `*.models.js`, `*.resources.js`,
`*.route.js`), ошибкой является: `build()` завершается с
`InvalidArgumentError` до загрузки деклараций и указывает допустимый
суффикс. Проверяются только файлы верхнего уровня модуля с расширениями
`.js`, `.mjs`, `.cjs`, у которых перед суффиксом есть префикс: файл
`models.js` и файлы подкаталогов модуля не проверяются.

Метод `build()` асинхронный и вызывается до старта сервера. Он загружает
каталоги `autoload`, проверяет декларации, строит маршруты и выполняет
lifecycle-хуки приложения, описанные в разделе
[Lifecycle-хуки приложения](#lifecycle-хуки-приложения).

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

**Параметры**

- `name: string` имя источника данных, на которое ссылаются модели;
- `adapter: string` имя адаптера базы данных.

*i. Параметры подключения передаются в том же объекте определения:
`host`, `port`, `database` и другие. Состав параметров определяется
адаптером.*

### Адаптеры

Адаптер выбирается полем `adapter` и подключается по имени. Пакеты
адаптеров имеют общее правило имени
`@e22m4u/js-repository-<name>-adapter`.

| адаптер | описание | установка |
|---|---|---|
| `memory` | база данных в памяти процесса | встроенный |
| `mongodb` | MongoDB | [`@e22m4u/js-repository-mongodb-adapter`](https://www.npmjs.com/package/@e22m4u/js-repository-mongodb-adapter) |

**Пример**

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

*i. Список параметров подключения приведен в документации пакета
адаптера.*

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

**Параметры**

- `name: string` имя модели;
- `datasource: string` имя источника данных;
- `properties: object` свойства модели, их типы и обязательность;
- `relations: object` связи с другими моделями;
- `hidden: string[]` свойства, исключаемые из ответов;
- `readOnly: string[]` свойства, исключаемые из входящих данных.

*i. Модель не публикует HTTP-маршруты. Для появления эндпоинтов
объявляется [ресурс](#ресурс).*

### Свойства

Свойства объявляются в поле `properties`. Тип задается константами
`DataType`:

- `DataType.ANY` разрешено любое значение;
- `DataType.STRING` только значение типа `string`;
- `DataType.NUMBER` только значение типа `number`;
- `DataType.BOOLEAN` только значение типа `boolean`;
- `DataType.ARRAY` только значение типа `array`;
- `DataType.OBJECT` только значение типа `object`.

**Пример**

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

Свойство задается сокращенно типом (`active: DataType.BOOLEAN`) или
объектом с опциями, как `name` и `age` в примере выше.

**Параметры свойства**

- `type: DataType` тип значения свойства;
- `required: boolean` обязательность наличия свойства;
- `default: any` значение по умолчанию или функция, возвращающая его;
- `unique: boolean | string` проверять значение на уникальность;
- `primaryKey: boolean` объявить свойство первичным ключом;
- `columnName: string` переопределение названия колонки;
- `columnType: string` тип колонки (определяется адаптером);
- `itemType: DataType` тип элемента массива (для `DataType.ARRAY`);
- `model: string` модель объекта (для `DataType.OBJECT`);
- `itemModel: string` модель элемента массива (для `DataType.ARRAY`).

*i. Описание типов и проверок свойств принадлежит пакету
[@e22m4u/js-repository](https://www.npmjs.com/package/@e22m4u/js-repository)
(см. раздел «Свойства» его документации).*

*i. Опции `hidden` и `readOnly` объявляются в модели, а не в свойстве.
Списки должны содержать имена существующих свойств модели без повторов,
иначе `build()` выбрасывает `InvalidArgumentError`.*

### Связи

Связи объявляются в поле `relations` и включаются в выборку опцией
`include`:

```js
relations: {
  roles: {
    type: RelationType.REFERENCES_MANY,
    model: 'role',
  },
}
```

| тип | описание |
|---|---|
| `RelationType.BELONGS_TO` | ссылка на целевую модель по идентификатору |
| `RelationType.HAS_ONE` | обратная сторона `belongsTo`, одна запись |
| `RelationType.HAS_MANY` | обратная сторона `belongsTo`, много записей |
| `RelationType.REFERENCES_MANY` | ссылка на записи целевой модели массивом |

**Параметры**

- `type: RelationType` тип связи;
- `model: string` имя целевой модели;
- `foreignKey: string` свойство внешнего ключа, необязательное поле.

### Репозиторий

Метод `getRepository` возвращает репозиторий модели:

```js
const userRepository = app.getRepository('user');
```

| метод | описание |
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

**Операторы `where`**

- `eq`, `neq`, `gt`, `lt`, `gte`, `lte`, `inq`, `nin`, `between`,
  `exists`, `like`, `nlike`, `ilike`, `nilike`, `regexp`;
- логические операторы `and` и `or`.

*i. Условие допускает сокращенную запись: `{active: true}` равнозначно
`{active: {eq: true}}`. Описание методов, фильтрации и операторов
приведено в документации пакета
[@e22m4u/js-repository](https://www.npmjs.com/package/@e22m4u/js-repository).*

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

**Параметры**

- `model: string` имя модели ресурса;
- `path: string` базовый путь, по умолчанию `/${pluralize(model)}`;
- `expose: string[]` имена публикуемых операций, без поля публикуются все;
- `operations: object` пользовательские операции
  (см. [Пользовательские операции](#пользовательские-операции));
- `overrides: object` частичное переопределение встроенных и
  пользовательских операций
  (см. [Переопределение операций](#переопределение-операций));
- `preHandler: OperationHook | OperationHook[]` локальные хуки всех
  операций ресурса;
- `postHandler: OperationHook | OperationHook[]` локальные хуки всех
  операций ресурса.

*i. Пустой `expose: []` отключает маршруты ресурса. Неизвестные опции
ресурса, включая опечатки, приводят к `InvalidArgumentError`.*

### Встроенные операции

Ресурс с моделью получает встроенные операции:

| операция | метод и путь | ответ |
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

```js
// GET /users?filter={"where":{"name":"Alice"},"limit":10}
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

**Параметры операции**

- `method: string` HTTP-метод операции;
- `path: string` путь относительно пути ресурса;
- `params: object` описание параметров пути;
- `query: object` описание query-параметров;
- `body: object` описание тела запроса;
- `returns: string | object` описание ответа, например имя модели;
- `status: number` код ответа от `200` до `299`;
- `openApi: boolean | object` OpenAPI-метаданные операции;
- `preHandler: OperationHook | OperationHook[]` локальные хуки операции;
- `postHandler: OperationHook | OperationHook[]` локальные хуки операции;
- `handler: (ctx: RequestContext) => any` обработчик операции.

*i. Без поля `status` ответ получает `200`, а при пустом результате `204`.
Из ответа удаляются свойства `hidden`, из входящих данных - `readOnly`.*

*i. Верхнеуровневой опции `description` нет: описание операции задаётся
только в `openApi`, например `openApi: {description: '...'}`. Неизвестные
опции операции, включая опечатки, приводят к `InvalidArgumentError`.*

**OpenAPI-метаданные операции**

Операции ресурсов документируются автоматически, поэтому `openApi: true`
равен отсутствию поля. Поле `openApi` нужно, чтобы исключить операцию из
документа (`false`) или переопределить верхнеуровневые поля операции
(`summary`, `description`, `requestBody`, `responses`, `parameters`,
`tags`, ...). Неуказанные поля остаются сгенерированными, а сам объект
проверяется `OADocumentBuilder` в `build()`.

**Пример**

Операция `activate` получает собственные `summary` и `description`,
а описание тела из `body` и ответ остаются сгенерированными.

```js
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
      openApi: {
        summary: 'Активация пользователя',
        description: 'Устанавливает признак active указанной записи.',
      },
      handler: async ctx => {
        return app
          .getRepository('user')
          .patchById(ctx.params.id, {active: true});
      },
    },
  },
});
```

*i. Поле `openApi` доступно и в `overrides`, например
`overrides: {create: {openApi: {summary: 'Создать пользователя'}}}`.*

*i. Описание тела загрузки файла в поле `requestBody` приведено в разделе
[Загрузка файлов](#загрузка-файлов).*

### Переопределение операций

Поле `overrides` задает поверхностный патч существующей встроенной или
объявленной операции в `operations`. Переопределяются только указанные
поля, остальные (`method`, `path`, `status`, схемы, хуки) сохраняются.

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

- `preHandler(ctx)` выполняется до обработчика; возврат значения заменяет
  результат и пропускает основной обработчик (`handler`);
- `postHandler(ctx, data)` получает данные обработчика и может вернуть
  новое значение ответа.

Хуки задаются глобально в опциях приложения, на уровне ресурса и локально
в операции или маршруте `defineRoute`.

Глобальный HTTP-хук добавляется методом `app.addHook(type, hook)`. Тип
хука задается строкой или константой `RouterHookType` (`preHandler`,
`postHandler`, `onRequest`, `onDefineRoute`), а `hook` - функция-обработчик.
Метод возвращает `app`.

**Пример**

```js
import {RouterHookType} from '@e22m4u/js-backend';

export default app => {
  app.addHook(RouterHookType.PRE_HANDLER, async ctx => {
    // проверка доступа до вызова обработчика
  });
};
```

Порядок выполнения:

1. глобальный `preHandler`,
2. `preHandler` ресурса,
3. `preHandler` операции,
4. `handler` обработчик,
5. `postHandler` операции,
6. `postHandler` ресурса,
7. глобальный `postHandler`.

*i. Внутреннее удаление `readOnly` выполняется до хуков, а удаление
`hidden` из ответа - после них.*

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

Хук можно зарегистрировать и из каталога `boot`, где файл получает
экземпляр приложения и вызывает `app.addHook`. Метод `build()` ожидает
хуки последовательно в порядке регистрации.

Ошибка хука отклоняет `build()` и не позволяет приложению считаться
собранным. Повторный `build()` после успешной сборки хуки не запускает.
Регистрация lifecycle-хука после завершения `build()` выбрасывает
`InvalidArgumentError`.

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

**Параметры**

- `method: string` HTTP-метод маршрута;
- `path: string` абсолютный путь маршрута;
- `params: object` описание параметров пути;
- `query: object` описание query-параметров;
- `body: object` описание тела запроса;
- `openApi: boolean | object` OpenAPI-метаданные маршрута;
- `preHandler: OperationHook | OperationHook[]` локальные хуки маршрута;
- `postHandler: OperationHook | OperationHook[]` локальные хуки маршрута;
- `handler: (ctx: RequestContext) => any` обработчик маршрута.

**Пример**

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

*i. Опции хранилища `primaryKey`, `columnName`, `columnType` и `unique`
в описании `params`, `query` и `body` недопустимы и приводят к
`InvalidArgumentError`. Свойства `params` могут иметь только скалярный
тип или массив скалярных типов.*

Маршруты загружаются последними и не входят в OpenAPI-документ, если не
задана опция `openApi`. Префикс `basePath` к ним не применяется. Поля
`returns` и `status` не поддерживаются и приводят к
`InvalidArgumentError`, как и неизвестные опции маршрута (включая
опечатки). Совпадение `method` и `path` с маршрутом ресурса, другим
маршрутом или путем документа OpenAPI обнаруживается в `build()` до
применения изменений.

**Документирование маршрута**

По умолчанию маршруты в OpenAPI-документ не входят. Опция `openApi`
включает маршрут в документ: сгенерированное описание содержит параметры
`params` и `query`, тело запроса из `body` и ответ `200`, а объект в
`openApi` поверхностно переопределяет верхнеуровневые поля операции.

```js
export default app => {
  app.defineRoute({
    method: 'GET',
    path: '/health',
    openApi: {summary: 'Проверка доступности сервиса'}, // или openApi: true
    handler: () => ({status: 'ok'}),
  });
};
```

*i. Пример маршрута загрузки файла с описанием `multipart/form-data`
приведен в разделе [Загрузка файлов](#загрузка-файлов). Ошибки декларации
`openApi` возникают в `defineRoute`, а ошибки полей объекта - в
`build()`.*

### Контекст запроса

Обработчики операций, маршрутов и хуков получают контекст запроса
`RequestContext` пакета `@e22m4u/js-trie-router`. В `handler` контекст
передается единственным аргументом, а в `postHandler` - вторым
аргументом вместе с данными обработчика.

**Поля**

- `container: ServiceContainer` контейнер запроса, дочерний от контейнера
  приложения (см. [Сервис-контейнер](#сервис-контейнер));
  дополнительно содержит `RequestContext`, `IncomingMessage` и
  `ServerResponse`;
- `request: IncomingMessage` исходный запрос Node.js;
- `response: ServerResponse` исходный ответ Node.js;
- `route: Route` сопоставленный маршрут;
- `method: string` HTTP-метод запроса;
- `path: string` путь запроса с query-строкой;
- `pathname: string` путь запроса без query-строки;
- `params: object` параметры пути;
- `query: object` query-параметры;
- `headers: object` заголовки запроса;
- `cookies: object` cookies запроса;
- `body: any` разобранное тело запроса;
- `state: object` объект для данных, передаваемых между хуками;
- `meta: RouteMeta` метаданные маршрута.

**Пример**

```js
app.defineRoute({
  method: 'GET',
  path: '/whoami',
  handler: ctx => ({
    method: ctx.method,
    pathname: ctx.pathname,
    query: ctx.query,
    userAgent: ctx.headers['user-agent'],
  }),
});
```

*i. Валидатор записывает приведенные значения обратно в контекст,
поэтому в обработчик `params`, `query` и `body` попадают уже
преобразованные данные.*

### Статический маршрут

Статический маршрут как и обычные маршруты объявляется в каталоге `routes`
с помощью метода `defineStaticRoute`:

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

**Параметры**

- `urlPath: string` абсолютный URL-путь (начинается с `/`), по которому
  отдается файл или каталог;
- `fsPath: string` путь файловой системы к файлу или каталогу.

*i. Относительный `fsPath` разрешается относительно опции `staticBaseDir`
(абсолютный путь к базовому каталогу). Если `staticBaseDir` не задан,
`fsPath` должен быть абсолютным. Например, при
`staticBaseDir: import.meta.dirname` путь `swagger/index.html` указывает
на `swagger/index.html` в корне проекта.*

`defineStaticRoute` проверяет, что `urlPath` начинается с `/`, а `fsPath`
указывает на существующий файл или каталог. Неизвестные опции, помимо
`urlPath` и `fsPath`, приводят к `InvalidArgumentError`. Метод возвращает
`this`. Как и остальные `define*`, его нельзя вызывать после запуска
`build()`.

Статический маршрут имеет приоритет при совпадении URL с обычным
маршрутом. Если файл не найден, запрос обрабатывается обычными
маршрутами. Поддерживаются методы `GET` и `HEAD`. Префикс `basePath`,
OpenAPI и хуки к статическим маршрутам не применяются. Файлы начинают
отдаваться после успешного `build()`. CORS включается опцией `cors`
приложения и применяется ко всем маршрутам (см. [CORS](#cors)).

## Загрузка файлов

Тело запроса разбирается только для типов `text/plain` и `application/json`.
Запрос с типом `multipart/form-data` получает статус `415`, пока тип не указан
в опции `ignoredMediaTypes` приложения
(см. [Опции приложения](#опции-приложения)).

```js
new Application({
  autoload: '/app/src',
  ignoredMediaTypes: ['multipart/form-data'],
});
```

Игнорируемый тип не разбирается маршрутизатором, поэтому `ctx.body` остается
`undefined`, поток `ctx.request` передается обработчику без чтения, а
лимит `requestBodyBytesLimit` не проверяется.

**Пример маршрута**

```js
import {createWriteStream} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {Readable} from 'node:stream';
import {pipeline} from 'node:stream/promises';

export default app => {
  app.defineRoute({
    method: 'POST',
    path: '/files/upload',
    // OpenAPI схема (опционально)
    openApi: {
      summary: 'Загрузка файла',
      requestBody: {
        required: true,
        content: {
          'multipart/form-data': {
            schema: {
              type: 'object',
              properties: {file: {type: 'string', format: 'binary'}},
              required: ['file'],
            },
          },
        },
      },
    },
    // Поле `body` в декларации на загрузку файлов не объявляется,
    // иначе запрос получит статус `400` с ошибкой валидации.
    // Тот же подход применяется к типу `application/octet-stream`.
    handler: async ctx => {
      const request = new Request('http://localhost/', {
        method: 'POST',
        headers: {'content-type': ctx.headers['content-type']},
        body: Readable.toWeb(ctx.request),
        duplex: 'half',
      });
      // Метод `Request.formData()` читает поток целиком в память,
      // поэтому размер загружаемых данных стоит ограничить в обработчике
      // до его вызова, например подсчетом байтов или проверкой заголовка
      // `content-length`, а при превышении выбрасывать исключение
      // со свойством `statusCode` равным `413`.
      const formData = await request.formData();
      const file = formData.get('file');
      const path = '/app/uploads/' + randomUUID();
      await pipeline(file.stream(), createWriteStream(path));
      return {name: file.name, size: file.size};
    },
  });
};
```

*i. Маршрут попадает в OpenAPI-документ только при заданной опции
`openApi`, а схема тела задается в ней же.*

**Пример операции**

```js
import {Readable} from 'node:stream';

export default app => {
  app.defineResource({
    model: 'file',
    operations: {
      upload: {
        method: 'POST',
        path: '/upload',
        returns: 'file',
        status: 201,
        // OpenAPI схема (опционально)
        openApi: {
          summary: 'Загрузка файла',
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  properties: {file: {type: 'string', format: 'binary'}},
                  required: ['file'],
                },
              },
            },
          },
        },
        handler: async ctx => {
          const request = new Request('http://localhost/', {
            method: 'POST',
            headers: {'content-type': ctx.headers['content-type']},
            body: Readable.toWeb(ctx.request),
            duplex: 'half',
          });
          const formData = await request.formData();
          const file = formData.get('file');
          return app
            .getRepository('file')
            .create({name: file.name, size: file.size});
        },
      },
    },
  });
};
```

*i. Операция `upload` объявлена с путем `/upload` относительно пути
ресурса, поэтому запрос отправляется на `POST /files/upload`. Модель `file`
объявляется в каталоге `models` с полями `name` и `size`.*

*i. Пример ограничен созданием записи с метаданными, содержимое файла не
сохраняется.*

### Схема OpenAPI

Обычно схема тела в OpenAPI-документе формируется по полю `body`, которое
в таких операциях (загрузка файла) не объявляется, поэтому `requestBody`
задается в поле `openApi`. Объект `openApi` поверхностно переопределяет
верхнеуровневые поля операции, и указанный `requestBody` полностью заменяет
сгенерированное описание тела. Формат `binary` включает в Swagger UI
выбор файла, а массив свойств этого формата позволяет передать
несколько файлов.

```js
openApi: {
  requestBody: {
    required: true,
    content: {
      'multipart/form-data': {
        schema: {
          type: 'object',
          properties: {
            files: {
              type: 'array',
              items: {type: 'string', format: 'binary'},
            },
          },
          required: ['files'],
        },
      },
    },
  },
},
```

Ответ операции документируется по полям `returns` и `status`, поэтому
пример операции описывает ответ `201` со схемой модели `file`, а пример
маршрута описывает ответ `200`.

## CORS

Опция `cors` включает кросс-доменные запросы для всех запросов
приложения: статических маршрутов, маршрутов `TrieRouter` (включая
ответы `404`) и ответа об ошибке конфигурации до вызова `build()`.

```js
new Application({
  // разрешить запросы с любых источников
  cors: true,
});
```

Значение `true` включает CORS с параметрами по умолчанию
(`{origin: true}`). Объект передается в
[@e22m4u/js-trie-router-cors](https://www.npmjs.com/package/@e22m4u/js-trie-router-cors)
как есть, что позволяет указать разрешенные источники, методы, заголовки,
`credentials` и время кэширования preflight-ответа:

```js
new Application({
  cors: {
    origin: ['https://example.com', /\.example\.com$/],
    methods: 'GET, POST',
    allowedHeaders: 'Content-Type, Authorization',
    credentials: true,
    maxAge: 3600,
  },
});
```

Опция `cors` несовместима с предварительно зарегистрированным в контейнере
сервисом `TrieRouterCors`: конструктор выбрасывает `InvalidArgumentError`,
так как такой сервис мог включить хук `onRequest` и CORS применялся бы к
запросам дважды.

## Опции приложения

Варианты вызова конструктора `Application`.

Сигнатура:

```ts
constructor(container: ServiceContainer, options?: ApplicationOptions);
constructor(options?: ApplicationOptions);
```

`container` - экземпляр `ServiceContainer` из `@e22m4u/js-service`
(реэкспортируется пакетом). Если контейнер не передан, приложение создает
собственный; если передан - использует его, регистрируя в нем себя под
классом `Application`.

**Параметры**

- `basePath: string` префикс маршрутов ресурсов;
- `staticBaseDir: string` абсолютный путь базового каталога статических
  маршрутов;
- `cors: boolean | TrieRouterCorsOptions` включение CORS: `true` включает
  CORS с параметрами по умолчанию (`{origin: true}`), объект передается в
  `TrieRouterCors` как есть (см. [CORS](#cors));
- `openApi: boolean | object` документ OpenAPI: `true` или объект с полями
  документа (`info`, `components`, `security`, `servers` и т.д.) и
  служебным `path`;
- `preHandler: OperationHook | OperationHook[]` глобальный хук
  (см. [Хуки](#хуки));
- `postHandler: OperationHook | OperationHook[]` глобальный хук
  (см. [Хуки](#хуки));
- `autoload: string | object` путь к каталогу или объект с явными путями
  (`boot`, `datasources`, `models`, `resources`, `routes`, `modules`);
- `requestBodyBytesLimit: number` лимит размера тела запроса в байтах,
  по умолчанию `512 * 1024` (512 КБ), значение `0` отключает лимит;
- `ignoredMediaTypes: string[]` типы содержимого тела, которые не
  разбираются (по умолчанию пустой массив). Список приводится к нижнему
  регистру и дедуплицируется и заменяет значения по умолчанию. Типы без
  парсера, в том числе `application/octet-stream` и `multipart/form-data`,
  отвечают статусом `415` (см. [Ограничения](#ограничения)).

**Пример**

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
  cors: true,
  autoload: '/app/src',
  requestBodyBytesLimit: 1024 * 1024,
  ignoredMediaTypes: ['application/xml'],
});
```

`Application` наследует `Service` и хранит сервисы в сервис-контейнере.
Сам `Application` зарегистрирован в контейнере под собственным классом.
Контейнер приложения доступен как `app.container`, а в обработчиках - как
`ctx.container` (см. [Контекст запроса](#контекст-запроса)). Работа с
сервисами описана в разделе [Сервис-контейнер](#сервис-контейнер).

## Сервис-контейнер

Dependency Injection (DI), или внедрение зависимостей, во фреймворке
реализован через сервис-контейнер - инверсию управления (IoC) по
паттерну «сервис-локатор». Зависимости не создаются вручную через `new`,
а запрашиваются из контейнера `ServiceContainer` пакета
[@e22m4u/js-service](https://www.npmjs.com/package/@e22m4u/js-service)
(реэкспортируется пакетом): контейнер создает экземпляр при первом
обращении и возвращает его же при повторном, поэтому сервис существует в
контейнере в единственном экземпляре.

На сервисах построено само приложение: `Application` наследует `Service`
и владеет контейнером (`app.container`), а реестры метаданных, база
схем, маршрутизатор, CORS и статические маршруты - сервисы этого
контейнера.

### Свой сервис

Сервис - класс, наследующий `Service`. Наследование дает доступ к методу
`getService`, через который запрашиваются зависимости, а контейнер
передается сервису первым аргументом конструктора.

```js
import {Service} from '@e22m4u/js-backend';

class LoggerService {
  log(message) {
    console.log(`[LOG]: ${message}`);
  }
}

class CacheService extends Service {
  constructor(container, options = {}) {
    super(container);
    this.ttl = options.ttl;
    this.items = new Map();
  }

  read(key) {
    this.getService(LoggerService).log(`read ${key}`);
    return this.items.get(key);
  }

  write(key, value) {
    this.items.set(key, value);
  }
}
```

*i. Контейнер передается первым аргументом конструктора только классам,
у которых `static kinds` содержит `'Service'` (так делают наследники
`Service`). Класс без наследования создается без контейнера и вызывать
`getService` не может.*

### Регистрация сервиса

Сервис регистрируется в контейнере приложения тремя способами:

- `addService(ctor, ...args)` - регистрирует конструктор, экземпляр
  создается при первом обращении с указанными аргументами;
- `useService(ctor, ...args)` - регистрирует конструктор и создает
  экземпляр сразу;
- `setService(ctor, service)` - связывает конструктор с готовым
  экземпляром.

Сервис, зарегистрированный в контейнере приложения, существует в одном
экземпляре на всё время жизни приложения
(см. [Время жизни сервиса](#время-жизни-сервиса)).

Регистрация выполняется в файле каталога `boot` (его фасад `app` содержит
методы работы с сервисами) или в контейнере, переданном конструктору
приложения:

```js
// src/boot/10-services.js
export default app => {
  app.useService(CacheService, {ttl: 60_000});
};
```

### Использование сервиса

- в сервисе: `this.getService(CacheService)`;
- в обработчике: `ctx.container.get(CacheService)`;
- из приложения: `app.getService(CacheService)`.

```js
import {DataType} from '@e22m4u/js-backend';

app.defineRoute({
  method: 'GET',
  path: '/cache/:key',
  params: {key: DataType.STRING},
  handler: ctx => ({
    value: ctx.container.get(CacheService).read(ctx.params.key),
  }),
});
```

*i. Контейнер запроса (`ctx.container`) - дочерний от контейнера
приложения, поэтому зарегистрированные в приложении сервисы доступны из
него напрямую. Если же класс нигде не регистрировался, обращение
`ctx.container.get(Some)` создаст отдельный экземпляр на время запроса
(см. [Время жизни сервиса](#время-жизни-сервиса)).*

### Время жизни сервиса

Время жизни сервиса определяется контейнером, в котором находится его
экземпляр:

- сервис, зарегистрированный в контейнере приложения через `addService`,
  `useService` или `setService`, живет столько же, сколько приложение:
  экземпляр создается при первом обращении (или сразу при `useService`)
  и возвращается во всех запросах и во всех местах, где запрашивается;
- класс, который не регистрировался, но запрошен через контейнер запроса
  `ctx.container`, получает отдельный экземпляр в этом контейнере, то
  есть живет один запрос.

Сервис на все приложение - это обычная регистрация сервиса в
`Application`:

```js
class CounterService extends Service {
  count = 0;

  increment() {
    this.count += 1;
    return this.count;
  }
}

const app = new Application();
app.addService(CounterService);

app.defineRoute({
  method: 'GET',
  path: '/count',
  handler: ctx => ({count: ctx.container.get(CounterService).increment()}),
});
```

Здесь `CounterService` зарегистрирован один раз, поэтому `count` растет
от запроса к запросу: `1`, `2`, `3` и далее. Контейнер приложения
создается конструктором `Application` (или передается в него) и живет
столько же, сколько объект приложения, поэтому состояние сервиса
сохраняется до завершения работы процесса.

Без `app.addService` экземпляр создается в контейнере запроса, поэтому
состояние не сохраняется и счетчик всегда равен единице:

```js
const app = new Application();

// CounterService не зарегистрирован
app.defineRoute({
  method: 'GET',
  path: '/count',
  handler: ctx => ({count: ctx.container.get(CounterService).increment()}),
});
```

Здесь каждый запрос возвращает `{"count":1}`: экземпляр создается
контейнером запроса и отбрасывается вместе с ним.

*i. Методов освобождения ресурсов фреймворк не вызывает: если сервису
нужно закрывать соединения или таймеры, это делает код приложения при
завершении работы.*

### Иерархия контейнеров

У контейнера может быть родитель: контейнер приложения создает для
каждого запроса дочерний контейнер, который дополнительно содержит
`RequestContext`, `IncomingMessage` и `ServerResponse`
(см. [Контекст запроса](#контекст-запроса)). Методы `get`, `has` и
`getRegistered` при отсутствии конструктора в текущем контейнере
обращаются к родительскому, поэтому в обработчике доступны и сервисы
приложения, и объекты запроса. Родитель доступен методами `getParent()`
и `hasParent()`.

`getRegistered` отличается от `get` тем, что выбрасывает ошибку, если
конструктор не был зарегистрирован через `addService`, `useService` или
`setService`; остальные методы работают с любым классом.

### Подмена и пересоздание

`setService` (или `container.set`) заменяет реализацию сервиса,
например, в тестах:

```js
app.setService(CacheService, {read: () => 'mock'});
```

Передача аргументов в `getService(ctor, ...args)` пересоздает экземпляр
сервиса с новыми аргументами.

Сервисы фреймворка устроены так же: реестры `ModelMetaRegistry`,
`ResourceRegistry` и `ApplicationHookRegistry` можно заранее
зарегистрировать в переданном контейнере, чтобы приложение использовало
пользовательские экземпляры. Исключение - `TrieRouterCors`: при
включенной опции `cors` его предварительная регистрация запрещена
(см. [CORS](#cors)).

### Методы контейнера

| `ServiceContainer` | `Application` | описание |
|---|---|---|
| `get` | `getService` | существующий или новый экземпляр |
| `getRegistered` | `getRegisteredService` | экземпляр только зарегистрированного конструктора |
| `has` | `hasService` | наличие конструктора в контейнере или родителе |
| `add` | `addService` | регистрация конструктора |
| `use` | `useService` | регистрация конструктора и создание экземпляра |
| `set` | `setService` | регистрация готового экземпляра |
| `getParent`, `hasParent` | - | родительский контейнер |

*i. Сигнатуры методов описаны в справочнике начиная с
[Метод getService](#метод-getservice).*

## Справочник API

Пакет экспортирует:

- `Application` - класс приложения
  (см. [Опции приложения](#опции-приложения));
- `operations` - встроенные обработчики операций ресурса;
- `ApplicationHookType`, `ApplicationHookRegistry` - lifecycle-хуки
  приложения;
- `ModelMetaRegistry`, `ResourceRegistry` - реестры метаданных моделей и
  ресурсов;
- `NotFoundError` - ошибка со статусом `404`;
- `FILTER_CLAUSE_MODEL_NAME`, `WHERE_CLAUSE_MODEL_NAME` - имена встроенных
  data-only моделей `filterClause` и `whereClause`;
- `DataType`, `RelationType`, `Repository`, `InvalidArgumentError` -
  реэкспорт из
  [@e22m4u/js-repository](https://www.npmjs.com/package/@e22m4u/js-repository);
- `RouterHookType` - реэкспорт из
  [@e22m4u/js-trie-router](https://www.npmjs.com/package/@e22m4u/js-trie-router);
- `TrieRouterCors` - реэкспорт из
  [@e22m4u/js-trie-router-cors](https://www.npmjs.com/package/@e22m4u/js-trie-router-cors);
- `Service`, `ServiceContainer` - реэкспорт из
  [@e22m4u/js-service](https://www.npmjs.com/package/@e22m4u/js-service).

### Метод defineDatasource

Объявляет источник данных (см. [Источник данных](#источник-данных)).

Сигнатура:

```ts
defineDatasource(datasourceDef: DatasourceDefinition): this;
```

**Параметры**

- `datasourceDef: DatasourceDefinition` определение источника данных.

**Пример**

```js
app.defineDatasource({
  name: 'db',
  adapter: 'memory',
});
```

### Метод defineModel

Объявляет модель (см. [Модель](#модель)).

Сигнатура:

```ts
defineModel(modelDefinition: ModelDefinition): this;
```

**Параметры**

- `modelDefinition: ModelDefinition` определение модели с опциями
  `hidden` и `readOnly`.

**Пример**

```js
app.defineModel({
  name: 'user',
  datasource: 'db',
  properties: {
    name: {type: DataType.STRING, required: true},
  },
});
```

### Метод defineResource

Объявляет ресурс (см. [Ресурс](#ресурс)).

Сигнатура:

```ts
defineResource(resourceDefinition: ResourceDefinition): this;
```

**Параметры**

- `resourceDefinition: ResourceDefinition` определение ресурса.

**Пример**

```js
app.defineResource({
  model: 'user',
});
```

### Метод defineRoute

Объявляет пользовательский маршрут (см. [Маршрут](#маршрут)).

Сигнатура:

```ts
defineRoute(routeDefinition: RouteDeclaration): this;
```

**Параметры**

- `routeDefinition: RouteDeclaration` определение маршрута.

**Пример**

```js
app.defineRoute({
  method: 'GET',
  path: '/',
  handler: () => 'Hello World!',
});
```

### Метод defineStaticRoute

Объявляет статический маршрут
(см. [Статический маршрут](#статический-маршрут)).

Сигнатура:

```ts
defineStaticRoute(staticRouteDefinition: StaticRouteDefinition): this;
```

**Параметры**

- `staticRouteDefinition: StaticRouteDefinition` определение статического
  маршрута.

**Пример**

```js
app.defineStaticRoute({
  urlPath: '/docs',
  fsPath: 'swagger/index.html',
});
```

### Метод addHook

Добавляет глобальный HTTP-хук или lifecycle-хук приложения
(см. [Хуки](#хуки)).

Сигнатура:

```ts
addHook(type: RouterHookType, hook: RouterHook): this;
addHook(type: ApplicationHookType, hook: ApplicationHook): this;
```

**Параметры**

- `type: RouterHookType | ApplicationHookType` тип хука;
- `hook: Function` функция-обработчик.

**Пример**

```js
import {
  ApplicationHookType,
  RouterHookType,
} from '@e22m4u/js-backend';

app.addHook(RouterHookType.POST_HANDLER, (ctx, data) => data);
app.addHook(ApplicationHookType.AFTER_BUILD, async builtApp => {
  await builtApp.getRepository('user').create({name: 'admin'});
});
```

### Метод build

Загружает каталоги `autoload`, проверяет декларации, строит маршруты и
выполняет lifecycle-хуки.

Сигнатура:

```ts
build(): Promise<this>;
```

### Метод getRepository

Возвращает репозиторий модели (см. [Репозиторий](#репозиторий)).

Сигнатура:

```ts
getRepository(modelName: string): Repository;
```

**Параметры**

- `modelName: string` имя модели.

### Метод handleRequest

Обрабатывает HTTP-запрос и записывает ответ. Метод передается в
`http.createServer`.

Сигнатура:

```ts
handleRequest(
  request: IncomingMessage,
  response: ServerResponse,
): Promise<void>;
```

**Пример**

```js
const server = http.createServer(app.handleRequest);
```

### Метод getService

Возвращает экземпляр сервиса: существующий или созданный при вызове.
Экземпляр создается при первом обращении, а переданные аргументы
приводят к созданию нового экземпляра.

Сигнатура:

```ts
getService<T extends object>(ctor: Constructor<T>, ...args: any[]): T;
```

**Параметры**

- `ctor: Constructor<T>` класс сервиса;
- `args: any[]` аргументы конструктора при создании экземпляра.

**Пример**

```js
class CacheService {}

const metaRegistry = app.getService(ModelMetaRegistry);
const cache = app.getService(CacheService);
const sameCache = app.getService(CacheService); // тот же экземпляр
```

*i. Метод унаследован от `Service` пакета
[@e22m4u/js-service](https://www.npmjs.com/package/@e22m4u/js-service), как
и остальные методы работы с сервисами. Классы, наследующие `Service`,
получают сервис-контейнер первым аргументом конструктора. Контейнер
`ServiceContainer` предоставляет те же методы без суффикса `Service`:
`get`, `getRegistered`, `has`, `add`, `use`, `set`.*

### Метод getRegisteredService

Возвращает экземпляр сервиса так же, как
[getService](#метод-getservice), но только для конструктора,
зарегистрированного в контейнере. Для незарегистрированного конструктора
выбрасывает ошибку.

Сигнатура:

```ts
getRegisteredService<T extends object>(ctor: Constructor<T>, ...args: any[]): T;
```

**Параметры**

- `ctor: Constructor<T>` класс сервиса;
- `args: any[]` аргументы конструктора при создании экземпляра.

**Пример**

```js
class CacheService {}

app.addService(CacheService);
const cache = app.getRegisteredService(CacheService);
```

### Метод hasService

Проверяет наличие сервиса в контейнере: зарегистрированного конструктора
или созданного экземпляра.

Сигнатура:

```ts
hasService<T extends object>(ctor: Constructor<T>): boolean;
```

**Параметры**

- `ctor: Constructor<T>` класс сервиса.

**Пример**

```js
class CacheService {}

app.addService(CacheService);
console.log(app.hasService(CacheService)); // true
console.log(app.hasService(class OtherService {})); // false
```

### Метод addService

Регистрирует конструктор сервиса в контейнере без создания экземпляра.
Экземпляр создается при первом обращении через
[getService](#метод-getservice) и живет столько же, сколько приложение
(см. [Время жизни сервиса](#время-жизни-сервиса)). Возвращает `this`.

Сигнатура:

```ts
addService<T extends object>(ctor: Constructor<T>, ...args: any[]): this;
```

**Параметры**

- `ctor: Constructor<T>` класс сервиса;
- `args: any[]` аргументы конструктора, передаваемые при создании
  экземпляра.

**Пример**

```js
class CacheService {
  constructor(ttl) {
    this.ttl = ttl;
  }
}

app.addService(CacheService, 60000);

// экземпляр создается при обращении
const cache = app.getService(CacheService);
console.log(cache.ttl); // 60000
```

### Метод useService

Регистрирует конструктор сервиса и создает экземпляр сразу. Экземпляр
живет столько же, сколько приложение
(см. [Время жизни сервиса](#время-жизни-сервиса)). Возвращает `this`.

Сигнатура:

```ts
useService<T extends object>(ctor: Constructor<T>, ...args: any[]): this;
```

**Параметры**

- `ctor: Constructor<T>` класс сервиса;
- `args: any[]` аргументы конструктора при создании экземпляра.

**Пример**

```js
class CacheService {}

app.useService(CacheService); // экземпляр создан сразу
const cache = app.getService(CacheService);
```

### Метод setService

Связывает конструктор сервиса с готовым экземпляром, который затем
используется на всё время жизни приложения
(см. [Время жизни сервиса](#время-жизни-сервиса)). Возвращает `this`.

Сигнатура:

```ts
setService<T extends object>(ctor: Constructor<T>, service: T): this;
```

**Параметры**

- `ctor: Constructor<T>` класс сервиса;
- `service: T` готовый экземпляр сервиса.

**Пример**

```js
class CacheService {}

const cache = new CacheService();
app.setService(CacheService, cache);

console.log(app.getService(CacheService) === cache); // true
```

*i. Метод позволяет подменить сервис приложения, например в тестах.*

## OpenAPI

OpenAPI-документ отключен по умолчанию. Включение выполняется опцией
`openApi: true` или объектом с корневыми полями OpenAPI (`info`,
`components`, `security`, `servers` и т.д.) и служебным `path`.

Поле `path` задает адрес документа и в сам документ не попадает; остальные
поля объединяются с базовым OpenAPI-документом (например, можно объявить
`components.securitySchemes`). Документ формируется в формате 3.1.2 по
маршрутам ресурсов.

Путь документа по умолчанию `/openapi.json`, `basePath` к нему не
применяется. Для каждой модели в `components.schemas` регистрируются
проекции `user`, `userInput` и `userPartialInput`; встроенные модели
`filterClause` и `whereClause` также дают свои компоненты. Query-параметры
`filter` и `where` ссылаются на `filterClauseInput` и `whereClauseInput`.

Операции ресурсов документируются автоматически. Поле `openApi` в
декларации операции или маршрута исключает её из документа (`false`) либо
поверхностно переопределяет сгенерированное описание (объект). Маршруты
`defineRoute` попадают в документ только с этим полем.

*i. Ручное описание путей можно передать в корневом поле `paths` опции
`openApi` приложения, однако сгенерированные операции ресурсов
перезаписывают совпадающие путь и метод.*

*i. Документируются только успешные ответы операций; ошибки `400`, `404` и
`500` остаются рантайм-поведением и в OpenAPI не описываются.*

## Ошибки

Ответ с ошибкой содержит объект с единственным полем `error`.

```json
{
  "error": {
    "message": "Model \"task\" with id 999 was not found."
  }
}
```

Поле `message` присутствует всегда, а свойства `code` и `details`
добавляются, если они объявлены в исключении. Ответ отправляется с
заголовком `Content-Type: application/json; charset=utf-8`.

**Ошибка валидации**

```json
{
  "error": {
    "message": "Request body validation failed.",
    "details": [
      {
        "instancePath": "/body",
        "schemaPath": "taskInput/required",
        "keyword": "required",
        "params": {
          "missingProperty": "title"
        },
        "message": "must have required property 'title'"
      }
    ]
  }
}
```

**Коды статусов**

| статус | причина |
|---|---|
| `400` | ошибки валидации `params`, `query` и `body` (в том числе отсутствие `body`, если тип содержимого игнорируется), некорректный JSON в теле запроса |
| `404` | запись не найдена (`NotFoundError`) |
| `413` | тело запроса превышает лимит `requestBodyBytesLimit` (если лимит не отключён) |
| `415` | неподдерживаемый `Content-Type` тела запроса (кроме типов из `ignoredMediaTypes`) |
| `500` | прочие исключения обработчика |

*i. Код статуса берется из свойств `statusCode` или `status` исключения,
а при их отсутствии используется `500`. Обработка ошибок описана в
документации пакета
[@e22m4u/js-trie-router](https://www.npmjs.com/package/@e22m4u/js-trie-router).*

*i. `InvalidArgumentError` сообщает об ошибках деклараций, сборки и
конфликтов маршрутов. Она возникает при регистрации сущностей и в
`build()`, то есть до обработки запросов.*

## Ограничения

- **Размер тела запроса.**  
  По умолчанию тело запроса ограничено 512 КБ, при превышении
  возвращается статус `413`. Лимит задаётся опцией
  `requestBodyBytesLimit`, значение `0` отключает ограничение. Опции
  маршрутизатора в `Application` не передаются: доступны только лимит
  тела и список игнорируемых типов содержимого.

- **Игнорируемые типы содержимого.**  
  Разбираются только `text/plain` и `application/json`, поэтому по
  умолчанию тело с типом `application/octet-stream` или
  `multipart/form-data` получает статус `415`. Опция `ignoredMediaTypes`
  по умолчанию пуста. Тело игнорируемого типа не разбирается, `ctx.body`
  остается `undefined`, а лимит `requestBodyBytesLimit` не проверяется.
  Порядок настройки загрузки файлов приведен в разделе
  [Загрузка файлов](#загрузка-файлов).

- **Уникальность свойства.**  
  Нарушение опции `unique` возвращает статус `500`, а не `409`.

- **Фильтрация в query.**  
  Параметры `filter` и `where` передаются JSON-строкой и не разбиваются
  на отдельные query-параметры.

- **Проекции модели.**  
  Опции `hidden` и `readOnly` объявляются только на уровне модели и не
  задаются для отдельного свойства.

- **Пользовательские маршруты.**  
  Маршруты, объявленные методом `defineRoute`, не входят в
  OpenAPI-документ, если не задана опция `openApi`. Поля `returns` и
  `status`, а также `basePath` к ним не применяются.

- **Статические маршруты.**  
  Поддерживаются методы `GET` и `HEAD`; префикс `basePath`, OpenAPI и
  хуки не применяются.

- **Описание ошибок в OpenAPI.**  
  Документируются только успешные ответы операций, поэтому схемы ошибок
  `400`, `404` и `500` клиентам не передаются.

- **Объявление после сборки.**  
  Методы `define*` и регистрация lifecycle-хуков после `build()`
  выбрасывают `InvalidArgumentError`.

## Отладка

Установка переменной `DEBUG` включает вывод логов.

```bash
DEBUG=jsTrieRouter* node index.js
```

*i. Собственное пространство имен у пакета отсутствует. Сообщения
маршрутизатора выводятся под пространством `jsTrieRouter`, статического
маршрутизатора - под `jsHttpStaticRouter`. Пространства пакетов
[@e22m4u/js-trie-router](https://www.npmjs.com/package/@e22m4u/js-trie-router)
и
[@e22m4u/js-http-static-router](https://www.npmjs.com/package/@e22m4u/js-http-static-router)
перечисляются через запятую, например
`DEBUG=jsTrieRouter*,jsHttpStaticRouter*`.*

## Тесты

```bash
npm run test
npm run test:coverage
npm run build:cjs
```

## Лицензия

MIT
