 # Дизайн `@e22m4u/js-backend`

Черновик архитектуры и принятых решений. Код ещё не создан, README будет
написан позже на основе этого документа.

## Зачем нужен `js-backend`

Соседние пакеты семейства дают механизмы, но не знают о сценарии «модель
репозитория → REST-ресурс». `js-repository` хранит и читает данные,
`js-repository-json-schema` строит JSON Schema модели, `js-trie-router`
занимается HTTP, `js-trie-router-json-schema` валидирует уже готовую схему
маршрута, `js-trie-router-openapi` и `js-openapi` собирают переданные
метаданные в OpenAPI-документ. Ни один из них не создаёт маршруты
`GET /users`, не выбирает input/output-проекции, не вызывает
`repository.find`/`create`, не проставляет `404`/`201` и не вырезает
`hidden`/`readOnly`.

`js-backend` — прикладной слой (opinionated REST-фреймворк), который
объединяет эти механизмы и задаёт конвенции:

- превращает модель с объявленным REST-ресурсом (`defineResource`) в набор
  встроенных REST-маршрутов;
- строит из каждой объявленной модели три REST-проекции (`user`,
  `userInput`, `userPartialInput`) и регистрирует их как OpenAPI-компоненты
  (при включённом OpenAPI) и именованные JSON Schema;
- формирует для каждого маршрута `meta.jsonSchema` и, при включённом OpenAPI,
  `meta.openApi`, чтобы встроенные сервисы роутера выполнили валидацию и
  документацию;
- реализует встроенные операции через репозиторий, включая статусы
  `201`/`204` и маппинг `404`;
- применяет политики полей `hidden`/`readOnly` в рантайме;
- компилирует пользовательские операции ресурсов, включая ресурсы без
  модели (немодельные эндпоинты).

Здесь не реализуются заново ни роутинг, ни AJV-валидация, ни ORM, ни сборка
OpenAPI: пакет готовит входные данные для соседних модулей и связывает их в
`build()`. Без него они остаются набором строительных блоков, которые для
каждой модели пришлось бы склеивать вручную.

Аналогия с LoopBack 2/3: `js-repository` играет роль ORM и коннекторов,
`js-trie-router` — HTTP-remoting, `js-repository-json-schema` — генератор
JSON Schema, `js-trie-router-json-schema` — runtime-валидация,
`js-trie-router-openapi` и `js-openapi` — сборка Swagger-документа. Роль
`model.json` + `remoteMethod` + автогенерации встроенных REST-эндпоинтов
и их OpenAPI-описаний выполняет `js-backend`.

## 1. Назначение

`@e22m4u/js-backend` — самодостаточный backend-фреймворк: установить пакет,
объявить источник данных, модели и ресурсы — и получить REST API с
валидацией запросов и, при необходимости, OpenAPI-документом. По назначению
это замена `PersistedModel` из LoopBack 2/3 без CLI и генерации кода:
модель объявляется декларативно и может не иметь REST-ресурса; модель без
`datasource` существует как data-only схема и ссылка — без репозитория и
встроенных операций. REST-ресурс (`defineResource`) добавляет
HTTP-представление модели — встроенные операции и/или пользовательские
операции. Ресурс может быть объявлен без модели — тогда он содержит только
пользовательские операции для немодельных эндпоинтов (health, webhooks и
т. п.). Модель без ресурса не публикует HTTP-маршруты, но может иметь
репозиторий, если задан `datasource` (LoopBack 3 `public: false`).

Вне рамок пакета остаются авторизация (реализуется через локальные или
глобальные `preHandler`), Swagger UI и валидация ответов (п. 14).

Ключевое требование: **потребитель не должен знать о внутренних модулях**.
Пользовательский код импортирует только `@e22m4u/js-backend`. Внутренние
модули входят в зависимости пакета: отдельно устанавливать и импортировать
их не нужно.

Внутри пакет собирает:

| Модуль | Роль |
|---|---|
| `@e22m4u/js-trie-router` | HTTP, маршрутизация, контекст запроса, отправка ответа |
| `@e22m4u/js-trie-router-json-schema` | валидация `params`/`query`/`body` через AJV |
| `@e22m4u/js-trie-router-openapi` | регистрация операций в OpenAPI-документе |
| `@e22m4u/js-openapi` | сборка и сериализация документа |
| `@e22m4u/js-repository` | модели, репозитории, адаптеры, валидация фильтров |
| `@e22m4u/js-repository-json-schema` | JSON Schema из определения модели |
| `@e22m4u/js-autoload` | загрузка деклараций из каталогов в `build()` |

Адаптеры принадлежат `@e22m4u/js-repository`: `memory` встроен, а внешние
адаптеры (например, `mongodb` из пакета
`@e22m4u/js-repository-mongodb-adapter`) устанавливаются отдельно. Пользователь
знает только имя адаптера: `adapter: 'memory'` или `adapter: 'mongodb'`.
`AdapterLoader` сам выполняет `import('@e22m4u/js-repository-<name>-adapter')`,
поэтому пакет адаптера достаточно установить — импортировать его не нужно.
`js-backend` не импортирует конкретные адаптеры и не ведёт собственный реестр;
доступные адаптеры и параметры подключения описаны в README (раздел
«Адаптеры»), а актуальный перечень ведётся в `@e22m4u/js-repository`.

## 2. Публичный контракт

```js
import {
  Application,  // фасад
  operations,   // встроенные операции: find, findById, count, ...
  DataType,     // реэкспорт js-repository
  RelationType, // реэкспорт js-repository
  Repository,   // реэкспорт js-repository (для пользовательского репозитория)
} from '@e22m4u/js-backend';
```

Типы размещены рядом с модулями, как в пакетах `@e22m4u/*`:
`src/types.d.ts` содержит `ModelDefinition` (расширяет тип `js-repository`
необязательными `hidden` и `readOnly`), `ResourceDefinition`,
`OperationDeclaration` (включая локальные `preHandler`/`postHandler`),
`RouteDeclaration` (декларативный маршрут `defineRoute`), `FilterClause` и
`OperationHook`; `src/application.d.ts` — `Application` и `ApplicationOptions`;
`src/operations/index.d.ts` — `operations` и `BuiltinOperations`;
`src/errors/not-found-error.d.ts` — `NotFoundError`. Файл `src/index.d.ts`
остаётся barrel-файлом и реэкспортирует публичный API, включая `Repository`
и `RequestContext`.

Встроенные операции пакета экспортируются как `operations` — карта
handler-ов `find`, `findById`, `count`, `create`, `patchById`, `replaceById`,
`deleteById` (п. 7, 9, 13). Поле `operations` в `ResourceDefinition` —
пользовательская карта операций ресурса; это разные сущности, в тексте они
называются «встроенные операции» и «операции ресурса».

Хуки не образуют отдельного API: `preHandler`/`postHandler` операции и
внутренние хуки пакета (`removeReadOnly`/`stripHidden`) передаются в
`RouteDefinition` как локальные хуки маршрута, а опции `Application` с теми
же именами регистрируют глобальные хуки через `TrieRouter.addHook`. Порядок
вызова и short-circuit определяет `js-trie-router` (п. 10).

Никаких JSON Schema / OpenAPI терминов в публичном API нет: модель
описывается синтаксисом репозитория (`properties`, `required`, `default`,
`relations`) плюс необязательные `hidden` и `readOnly` — политики видимости
полей. HTTP-представление объявляется отдельно через `defineResource`:
`model?`, `path?`, `expose?`, `operations?`; у операции из `operations` есть
необязательное поле `status` (п. 6, 9, 10). Отдельный пользовательский
маршрут объявляется через `defineRoute`: `method`, `path`, `params?`,
`query?`, `body?`, `handler` (п. 11). Модель без `datasource` —
data-only (нет репозитория и встроенных операций); модель без ресурса не
публикует маршруты; ресурс без `model` состоит только из пользовательских
операций (п. 11).

Терминология: **datasource** — источник данных `js-repository`; **resource**
(«REST-ресурс») — декларация HTTP-представления модели или немодельных
операций. Для ресурса используется имя `resources`/`defineResource`, а не
`collections`/`defineCollection`: коллекция в `js-repository` — сущность
хранения, а ресурс может быть и немодельным.

Поля `hidden` и `readOnly` не передаются в `js-repository`: они вырезаются
из определения до вызова `DatabaseSchema.defineModel` (п. 6).

## 3. Пример приложения целиком

```
src/
  datasources/db.js
  models/user.js
  resources/user.js
  resources/health.js
index.js
```

`index.js`:

```js
import http from 'node:http';
import path from 'node:path';
import {Application} from '@e22m4u/js-backend';

const app = new Application({
  basePath: '/api',
  openApi: {info: {title: 'My API', version: '1.0.0'}},
  autoload: path.join(import.meta.dirname, 'src'),
});

await app.build();

const server = http.createServer(app.handleRequest);
server.listen(3000, 'localhost');
// REST  → http://localhost:3000/api/users
// Docs  → http://localhost:3000/openapi.json
```

`src/datasources/db.js`:

```js
export default app => {
  app.defineDatasource({name: 'db', adapter: 'memory'});
};
```

`src/models/user.js`:

```js
import {DataType} from '@e22m4u/js-backend';

export default app => {
  app.defineModel({
    name: 'user',
    datasource: 'db',
    properties: {
      name: {type: DataType.STRING, required: true},
      email: {type: DataType.STRING, required: true},
      password: {type: DataType.STRING, required: true},
      createdAt: {type: DataType.STRING,
                  default: () => new Date().toISOString()},
    },
    hidden: ['password'],    // не попадает в ответ
    readOnly: ['createdAt'], // не принимается во вход
  });
};
```

`src/resources/user.js`:

```js
import {DataType, operations} from '@e22m4u/js-backend';

export default app => {
  app.defineResource({
    model: 'user',
    path: '/users',
    expose: ['find', 'findById', 'create', 'activate'],
    operations: {
      create: {                       // своя операция на POST /users;
                                      // подменяет встроенную create
        method: 'POST',
        path: '/',
        status: 201,
        body: 'user',
        returns: 'user',
        handler: async ctx => {
          const user = await operations.create(ctx);
          await sendWelcomeEmail(user);
          return user;
        },
      },
      activate: {                     // пользовательская операция ресурса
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

`src/resources/health.js` — ресурс без модели:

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

## 4. Опции конструктора

```js
new Application({
  basePath: '',        // префикс всех маршрутов; по умолчанию пусто
  openApi: undefined,  // необязательно; отсутствие или false — документ не
                       // формируется и маршрут документа не создаётся;
                       // true | {info?, path?}:
                       //   true — '/openapi.json'
                       //   path — абсолютный адрес документа, не префиксуется
                       //          basePath; по умолчанию '/openapi.json'
  preHandler: [],      // глобальные хуки роутера; функция или массив функций
  postHandler: [],     // регистрируются через TrieRouter.addHook для всех маршрутов
  autoload: undefined, // путь к каталогу или {datasources?, models?, resources?, routes?}
});
```

`autoload` принимает:

```js
autoload: '/abs/path/src'
// корневой каталог должен существовать; ищет стандартные подпапки
// datasources/, models/, resources/, routes/; отсутствующие подпапки
// пропускаются

autoload: {
  datasources: '/abs/path/src/datasources',
  models: '/abs/path/src/models',
  resources: '/abs/path/src/resources',
  routes: '/abs/path/src/routes',
}
// явный список каталогов; отсутствие указанного каталога — ошибка build()
```

Каталог загружается нерекурсивно через `@e22m4u/js-autoload`, папки
обходятся в фиксированном порядке:
`datasources` → `models` → `resources` → `routes`. Для каждого каталога
вызывается `invokeFromDir(dir, app)`: единственный аргумент `app` — фасад
приложения с методами `defineDatasource`, `defineModel`, `defineResource`,
`defineRoute` и `getRepository`. Модули
каталогов должны экспортировать по умолчанию функцию
`export default app => { ... }`. Пользовательские маршруты объявляются
декларативно через `app.defineRoute` и входят в общий план `build()` (п. 11,
16). Пути к каталогам рекомендуется передавать абсолютными
(`path.join(import.meta.dirname, 'src')`), чтобы не зависеть от
`process.cwd()`. Имена файлов сортируются и не должны использоваться как
способ задать порядок между моделями или ресурсами — `build()` разрешает
ссылки после загрузки всех файлов.

Поведение:

- `preHandler`/`postHandler` опций — глобальные хуки `TrieRouter`: каждая
  функция регистрируется через
  `router.addHook(RouterHookType.PRE_HANDLER/POST_HANDLER, hook)` и
  действует на все маршруты роутера (встроенные, пользовательские,
  немодельные и `defineRoute`) по правилам `js-trie-router`; локальные хуки
  задаются в операции и передаются в `RouteDefinition` для
  `router.defineRoute` (п. 10);
- в конструкторе регистрируются встроенные сервисы: `TrieRouterJsonSchema`
  и `TrieRouterOpenApi` (только при включённом `openApi`); оба
  подписываются на `ON_DEFINE_ROUTE` и должны быть зарегистрированы **до**
  `build()` — поэтому wiring спрятан внутри пакета;
- декларации `defineDatasource`/`defineModel`/`defineResource`/`defineRoute`
  накапливаются до `build()`; `build()` асинхронно загружает `autoload`
  (если задан), затем проверяет конфигурацию, генерирует схемы,
  регистрирует компоненты и определяет маршруты;
- `Application` всегда создаёт собственный `TrieRouter`; опции `router` нет,
  внешний роутер не принимается, весь сервис-контейнер принадлежит
  `Application`;
- если сервис уже зарегистрирован (`hasService`), повторно он не
  регистрируется;
- если `openApi` включён (`true` или объект), в конструкторе объявляется
  маршрут документа по `openApi.path` (по умолчанию `/openapi.json`) с
  `meta: {openApi: false}`, чтобы документ не попал сам в себя; если
  `openApi` не задан или `false`, маршрут документа не создаётся;
  `meta.openApi` — это метаданные маршрута для `TrieRouterOpenApi`
  (`OAOperationObject | boolean`), а не настройка `Application`; отсутствие
  ключа равносильно `false` (маршрут не попадает в документ);
- `DatabaseSchema` берётся из контейнера через `getService`, ссылка
  сохраняется в поле (повторный `getService(Ctor, ...args)` создаёт новый
  экземпляр и перезаписывает регистрацию — так нельзя).

## 5. API фасада

```js
app.defineDatasource(def)   // → this
app.defineModel(def)        // → this
app.defineResource(def)     // → this
app.defineRoute(def)        // → this, декларативный маршрут
app.build()                 // → Promise<this>, асинхронная сборка
app.getRepository(name)     // → Repository
app.handleRequest(req, res) // привязан к экземпляру; встраивание в свой http-сервер
```

`Application` — обычный класс (не `Service`): пользователь создаёт его через
`new`, а не через контейнер.

`defineDatasource`, `defineModel`, `defineResource` и `defineRoute` только
накапливают декларации; порядок объявления моделей и ресурсов произволен.
`build()` вызывается один раз после всех деклараций и до старта сервера:
асинхронно загружает `autoload` (если задан), затем синхронно проверяет
конфигурацию, генерирует схемы, регистрирует компоненты, определяет
маршруты и компилирует валидаторы. `build()` идемпотентен: повторный вызов
после успешной сборки возвращает `Promise<this>` с тем же `this` без
повторной работы; параллельные
вызовы во время сборки ожидают один и тот же внутренний промис. Вызовы
`define*` после запуска `build()` (включая фазу автозагрузки) выбрасывают
`InvalidArgumentError`; внутренний загрузчик использует приватный механизм
декларации. Публичного `load()` нет: автозагрузка — часть `build()`.

`handleRequest` привязан к экземпляру в конструкторе
(`this.handleRequest = this.handleRequest.bind(this)`), поэтому его можно
передавать как callback без потери контекста:
`http.createServer(app.handleRequest)`. Он не выполняет компиляцию: до
завершения `build()` (включая время ожидания автозагрузки) отдаёт быструю
ошибку конфигурации, после `build()` — делегирует запрос в роутер.

Роутер и его сервис-контейнер внутренние: публичного доступа к ним нет,
внешний `TrieRouter` не подключается. Все маршруты объявляются
декларативно (ресурсы и `defineRoute`) и входят в общий план `build()`;
модельные, немодельные маршруты ресурсов и маршруты `defineRoute`
появляются в роутере только после сборки. Подмена конструктора
репозитория также не входит в публичный контракт.

## 6. Определение модели и ресурса

### Модель: `defineModel`

Модель — обычное определение `js-repository` (`name`, `datasource`,
`properties`, `relations`, `base`, ...) плюс необязательные массивы
`hidden` и `readOnly`. Это политики видимости полей: `hidden` исключает
свойство из ответов и output-проекций, `readOnly` — из входных проекций и
тела запроса. Оба поля вырезаются из определения до вызова
`DatabaseSchema.defineModel` (`const {hidden, readOnly, ...modelDef} = def`),
поэтому репозиторий никогда не видит эти ключи. `js-repository` не
запрещает неизвестные ключи в определении модели, но передавать их туда
нельзя: `hidden`/`readOnly` не относятся к хранению.

Снимок (`cloneDeep`) нормализованных `hidden`/`readOnly` живёт в
собственном реестре пакета (`ModelMetaRegistry`); мутации исходного объекта
после `defineModel` ни на что не влияют. Локально в `defineModel`
проверяется только форма: каждый список — массив непустых строк без
повторов, иначе `InvalidArgumentError`. Принадлежность имён свойствам
модели проверяется в `build()` по фактическому набору свойств, включая
`base`; поэтому наследник может явно скрыть унаследованное свойство.

**Модель не публикует HTTP-маршруты сама по себе.** Она доступна через
`app.getRepository(name)` (если у неё есть `datasource`), связи и `include`, а
также как ссылка в `properties` другой модели и в `body`/`query`/`returns`
операций любого ресурса (включая ресурсы без модели). Проекции строятся для
всех объявленных моделей: её три компонента регистрируются в `build()` как
именованные JSON Schema, а при включённом OpenAPI — ещё и как компоненты
документа (п. 8). Это аналог `public: false` из
LoopBack 3: отсутствие `defineResource` убирает только HTTP-маршруты.

```js
app.defineModel({name: 'city', datasource: 'db', properties: {...}});
// ↑ только данные: собственных маршрутов нет; проекции строятся в build()

app.defineModel({
  name: 'user',
  datasource: 'db',
  properties: {...},
  hidden: ['password'],    // исключить из ответов и из проекции user
  readOnly: ['createdAt'], // исключить из входных проекций и из body
});
```

Правила `defineModel`:

- `hidden`/`readOnly` необязательны; допустимы только массивы непустых
  строк с уникальными именами; иное значение — `InvalidArgumentError` при
  `defineModel`. `hidden ∩ readOnly` допустим: свойство не попадает ни в
  ответ, ни во вход;
- имена в `hidden`/`readOnly` проверяются в `build()` по эффективному
  набору свойств модели (с учётом `base`); неизвестное имя —
  `InvalidArgumentError`;
- **наследование через `base` отложено (MVP):** `hidden`/`readOnly`
  применяются только к модели, где объявлены, и не объединяются со
  списками базовой модели. Наследник повторяет нужные имена у себя.
  Метаданные хранятся отдельно (`ModelMetaRegistry`), поэтому позднее
  объединение по `base` можно добавить без изменения публичного контракта;
- поля `hidden`/`readOnly` не передаются в `js-repository`; остальные поля
  определения валидируются и регистрируются через
  `DatabaseSchema.defineModel`;
- модель без `datasource` допустима как data-only схема и как ссылка в
  операциях/свойствах: репозитория и встроенных операций у неё нет, но
  проекции в OpenAPI/JSON Schema строятся как у всех моделей; ресурс с
  `model` для такой модели невозможен — ошибка `build()` (п. 12).

### Ресурс: `defineResource`

Ресурс — отдельная от модели декларация HTTP-представления:

```js
app.defineResource({
  model: 'user',          // необязательно
  path: '/users',         // по умолчанию '/' + pluralize(model); обязателен без model
  expose: ['find', 'findById', 'create', 'activate'], // необязательно
  operations: {...},      // необязательно с model; обязательно без model
});
```

`model` связывает ресурс с моделью реестра. Если `model` указан, ресурс
получает встроенные операции (`find`, `findById`, `count`, `create`,
`patchById`, `replaceById`, `deleteById`) и может добавить пользовательские
`operations`;
для модели, как и для любой объявленной модели, строятся три проекции
(п. 8). Если `model` опущен, ресурс состоит только из пользовательских
`operations` (немодельные эндпоинты: health, webhooks, login и т. п.):
встроенных операций и собственных компонентов у него нет, а `operations`
обязателен и не должен быть пустым; `body`/`query`/`returns` таких операций
могут ссылаться на любые модели реестра, проекции которых уже строятся
независимо от ресурсов (п. 11).
Ресурс без модели — единственный способ объявить немодельный эндпоинт.

Поля и правила `defineResource`:

- `model` — необязательное имя модели. Если задано, модель должна быть
  объявлена и иметь `datasource` (проверка в `build()`). Повторный
  `defineResource` с той же моделью — `InvalidArgumentError` уже при
  `defineResource`: один ресурс на модель;
- `path` — строка, начинающаяся с `/`, без завершающего `/` (исключение —
  корень `/`); если `model` задан, `path` необязателен и по умолчанию равен
  `'/' + pluralize(model)` (`user` → `/users`, `city` → `/cities`), где
  `pluralize` — внутренний хелпер `src/utils/pluralize.js`; без `model`
  `path` обязателен; `basePath` из опций `Application` добавляется при
  сборке. Некорректный `path` — `InvalidArgumentError` при `defineResource`;
- `expose` — массив имён операций. При наличии `model` допустимы имена
  встроенных операций (п. 7) и ключи `operations`; без `model` — только
  ключи `operations`. Неизвестное имя — `InvalidArgumentError` локально
  при `defineResource`: список допустимых имён известен сразу. Отсутствие
  `expose` (или `undefined`) означает все допустимые операции ресурса:
  с `model` — все семь встроенных и все объявленные `operations`; без
  `model` — все объявленные `operations`. `[]` — ни одной; отдельного
  значения `'*'` нет. Если имя совпадает с ключом `operations`, публикуется
  пользовательская операция и полностью заменяет встроенную (п. 9);
- `operations` — карта пользовательских операций (п. 10). С `model` может
  отсутствовать; без `model` обязателен, должен быть непустым объектом.
  Декларации операций проверяются локально в `defineResource` независимо
  от `expose`: `method`, `path`, объявленные `:segment`, `status`, типы
  групп `params`/`query`/`body`/`returns`, локальные
  `preHandler`/`postHandler` (функция или массив функций) (п. 10). Маршрут
  создаётся только для операции, попавшей в эффективный `expose`;
- снимок ресурса (`cloneDeep`) и нормализованный `path` хранятся в
  `ResourceRegistry`; мутации исходного объекта после `defineResource` ни
  на что не влияют. `expose` и `operations` читаются один раз в
  `defineResource`; удалить маршрут в рантайме нельзя (`PathTrie.add` и
  `RouteRegistry.defineRoute` не имеют обратной операции, у
  `OADocumentBuilder` нет `removeOperation`); конфигурация фиксируется в
  `build()`;
- ресурс с `model` при `build()` публикует маршруты опубликованных операций;
  компоненты и JSON Schema строятся для всех объявленных моделей независимо
  от ресурсов (п. 8). `expose: []` оставляет модель без маршрутов, но её
  проекции остаются (например, чтобы применять `hidden`/`readOnly` в
  ссылках). Ресурс без `model` собственных компонентов не создаёт; его
  операции могут ссылаться на любые модели реестра, проекции которых уже
  зарегистрированы (п. 11);
- локальные проверки `defineResource` не требуют других моделей; в
  `build()` проверяются существование модели, наличие у неё `datasource`,
  ссылки в `operations` и дубликаты маршрутов;
- имена встроенных операций совпадают с методами `Repository` (`find`,
  `findById`, `count`, `create`, `patchById`, `replaceById`, `deleteById`) —
  второго словаря нет;
- handler-ы встроенных операций доступны пользователю через публичный
  экспорт `operations` из `@e22m4u/js-backend`; пользовательская операция
  может вызвать их явно (`operations.create(ctx)`), не наследуя ничего от
  встроенной декларации (п. 9);
- карта `methods` (настройки отдельной встроенной операции: свой
  путь/статус) **не вводится**: `expose` + `operations` (подмена по имени,
  включая `status` операции) покрывают потребности (п. 16).

## 7. Встроенные операции

Встроенные операции существуют только у ресурса с `model`. Маршрут
создаётся для каждой операции из эффективного набора `expose` ресурса:
без `expose` — все семь встроенных и все объявленные пользовательские
операции, массив — только перечисленные, `[]` — ни одной. Если имя
совпадает с ключом `operations`, используется пользовательская операция
(п. 9). Ресурс без `model` встроенных операций не имеет и содержит только
свои `operations` (п. 11). Таблица ниже — полный набор встроенных
операций; `{path}` — `path` ресурса.

Термины: **CRUD** — набор операций над данными (create/read/update/delete),
независимо от транспорта. **REST** — способ выразить их HTTP-методами и
ресурсными путями (`PATCH /users/:id`); в RPC-стиле операция стоит в пути
(`POST /patchUser/:id`). Здесь операции названы `find`, `findById`, `count`,
`create`, `patchById`, `replaceById`, `deleteById` и публикуются как
**REST-маршруты**
(«встроенные маршруты», «встроенные операции»), а не «CRUD-маршруты».

| Операция | Маршрут | Тело запроса | Ответ |
|---|---|---|---|
| `find` | `GET {path}` | — | `200`, массив `user` |
| `findById` | `GET {path}/:id` | — | `200` `user`, `404` |
| `count` | `GET {path}/count` | — | `200`, `{count: number}` |
| `create` | `POST {path}` | `userInput` | `201`, `user` |
| `patchById` | `PATCH {path}/:id` | `userPartialInput` | `200` `user`, `404` |
| `replaceById` | `PUT {path}/:id` | `userInput` | `200` `user`, `404` |
| `deleteById` | `DELETE {path}/:id` | — | `204`, `404` |

Операция `count` подсчитывает записи модели и возвращает объект
`{count: number}`. Она принимает query-параметр `where` с JSON-объектом
условия и не использует `filter`. В OpenAPI `where` описывается как
query-параметр с media type `application/json`, а ответ — inline-схемой
`{type: 'object', properties: {count: {type: 'integer'}},
required: ['count']}`.

Встроенная операция, имя которой совпало с ключом `operations`,
полностью заменяется пользовательской (п. 9) — встроенный маршрут в план
не попадает. Если пользовательская операция имеет другое имя, но её
`method` и полный путь совпали с маршрутом опубликованной встроенной
операции, в план попадут оба маршрута: `build()` обнаружит дубликат до
мутаций (п. 12), а `js-trie-router` останется страховкой.

Handler-ы встроенных операций экспортируются как `operations` и могут
вызываться из пользовательских операций явно: `operations.find(ctx)`,
`operations.create(ctx)` и т. д. (п. 9). Handler самодостаточен в части
доступа к данным: получает модель из внутреннего `ctx.meta.resource.model`,
репозиторий — из контейнера и маппит «не найдено» в `404`; route-обвязка
встроенного маршрута для его вызова не требуется. `ctx.meta` — это
`RequestContext.meta` (геттер к `route.meta`); пакет записывает туда
`resource: {model, path}` (у ресурса без модели `model` отсутствует) для
всех маршрутов ресурса, а не только для встроенных.
Входную валидацию, включая `filter`/`where`, выполняет `TrieRouterJsonSchema`, а не
handler.

`filter` — query-параметр операций `find`, `findById`, `create`,
`patchById` и `replaceById`, объявляется в `meta.jsonSchema.query` как
объект (`where`, `include`, `fields`, `order`, `limit`, `skip`) и
передаётся JSON-строкой. Операция `count` использует единственный
query-параметр `where` с JSON-схемой `{type: 'object'}`. Оба параметра
передаются одной JSON-строкой:

```http
GET /users?filter={"where":{"id":1}}
GET /users/count?where={"id":1}
```

На проводе значение — одна JSON-строка (в реальном запросе она
URL-кодируется: `?filter=%7B%22where%22%3A%7B%22id%22%3A1%7D%7D`). В
OpenAPI такой параметр описывается через media type, а не через `schema` на
уровне Parameter Object:

```js
{
  name: 'filter',
  in: 'query',
  required: false,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        properties: { /* where, include, fields, order, limit, skip */ },
        examples: [{where: {id: 0}}],
      },
    },
  },
}
```

`schema` и `content` одновременно у Parameter Object не указываются:
валидация `js-openapi` допускает ровно один из этих ключей, а `content` —
ровно один media type. `examples` остаются внутри `schema` media type, а не
на его уровне.

Bracket-синтаксис (`?filter[where][id]=1`) не поддерживается: штатный
`RequestQueryParser` роутера использует `querystring.parse` и вернул бы
такие ключи плоскими (`'filter[where][id]': '1'`), а отдельный парсер
ради второго синтаксиса в пакет не входит. Повторяющиеся ключи
(`?filter=...&filter=...`) для query-объектов и массивов тоже не
используются: значение передаётся одной JSON-строкой.

Разбор JSON-строки и проверку `filter`/`where` выполняет встроенный
`TrieRouterJsonSchema` (`parseJsonParameters` + AJV): схема `query` объявляет
эти параметры объектами, поэтому строка `{"where":{"id":1}}` превращается в
объект до AJV-валидации. Если строка не является корректным JSON или
результат не соответствует объявленному типу `object`/`array`, срабатывает
валидация `query` → `400`. Встроенный handler не вызывает `WhereClauseTool`
и другие `*ClauseTool` и не проверяет `filter`/`where` самостоятельно: он
получает уже разобранные значения `ctx.query.filter`/`ctx.query.where` и
передаёт их в репозиторий. Такое поведение одинаково для маршрута и для
явного вызова `operations.find(ctx)` или `operations.count(ctx)` из
пользовательской операции, если её `meta.jsonSchema.query` объявляет
соответствующий параметр.

JSON-разбор и AJV-валидация `query` выполняются для всех объявленных
query-параметров; внутренний локальный хук `removeReadOnly` получает уже
разобранные значения, поэтому `readOnly`-свойства внутри вложенных
query-объектов вырезаются.
`Repository.find`/memory-адаптер не проверяют тип `filter` централизованно:
`*ClauseTool` проверяет уже `where`
внутри объектного фильтра, а не-объектная строка может быть
проигнорирована. Поэтому гарантированный `400` по невалидному
`filter`/`where` даёт `TrieRouterJsonSchema`; ошибки аргументов репозитория
остаются `InvalidArgumentError` без `statusCode` (`500`).

Внутренние локальные хуки маршрута, добавляемые пакетом: `removeReadOnly` в
`preHandler` и `stripHidden` в `postHandler` (п. 8); это обычные локальные
хуки `RouteDefinition`, как и хуки операции, а не отдельный API и не
глобальные хуки.

## 8. Проекции, схемы и примеры

Три проекции строятся для каждой модели, объявленной через `defineModel`,
независимо от наличия `defineResource`, `datasource` и ссылок. Они всегда
регистрируются как именованные JSON Schema через
`TrieRouterJsonSchema.defineSchema`, а при включённом OpenAPI — как три
OpenAPI-компонента (п. 10). Для data-only модели (без
`datasource`) состав тот же:

| Компонент | Состав | Где используется |
|---|---|---|
| `user` | свойства, кроме `hidden`, + первичный ключ + внешние ключи связей | ответы всех операций, `returns` в `operations` ресурса |
| `userInput` | свойства, кроме `hidden`, `readOnly` и первичного ключа; `required` как в модели | `create` (POST), `replaceById` (PUT), `body` и `query` в `operations` ресурса |
| `userPartialInput` | как `userInput`, но без `required` (все свойства опциональны) | `patchById` (PATCH), `userPartial` в `body` пользовательских операций |

Имена не привязаны к одной операции: `userInput` — полный входной набор
для `create` и `replaceById`, `userPartialInput` — частичный для `patchById`
и для ссылок `userPartial` в `operations` ресурса (в `body` суффикс `Input`
дописывается сам, подробно в п. 10). В `query` ссылка на модель всегда
использует `userInput`; суффикс `Partial` в `query` запрещён.

У data-only модели `hidden` и `readOnly` могут быть заданы в `defineModel`
(п. 6); если они не заданы, `city` содержит все свойства (плюс PK и FK
связей), `cityInput` — все свойства, кроме PK, с `required` как в модели, а
`cityPartialInput` — то же без `required`.

Схемы **плоские**: скаляры, PK и FK-ключи связей (`belongsTo` → `ownerId`,
полиморфная связь дополнительно `ownerType`, `referencesMany` → `roleIds`).
Связи не разворачиваются: `include` работает только в рантайме, поэтому
вложенных объектов в компонентах нет. При этом `stripHidden` в рантайме
рекурсивно применяет `hidden` целевых моделей к связям, развёрнутым
`include`.

Проекции строятся напрямую через
`JsonSchemaGenerator.genSchema(modelName, {excludeProperties, refFactory})`
из контейнера, отдельного сервиса проекций нет:

- `user` — `excludeProperties: hidden`;
- `userInput` — `excludeProperties: [...hidden, ...readOnly, PK]`;
- `userPartialInput` — те же исключения, что у `userInput`, затем
  `delete schema.required`.

`refFactory` подставляет ссылку на компонент того же вида:
`user` → `city`, `userInput` → `cityInput`,
`userPartialInput` → `cityPartialInput`. `genSchema` уже исключает
свойства из `properties`, не добавляет их в `required` и не инжектит
скрытые PK/FK/дискриминаторы. Тип даты — это строка (`type: 'string'`),
отдельного типа `date` в `DataType` нет.

Примеры значений проставляются через стандартное ключевое слово JSON Schema
2020-12 `examples` (`build-empty-example.js`) в **OpenAPI-копиях** схем: это
свойства компонентов, свойства inline-схем `params`/`query`/`body` и `schema`
параметров, включая `schema` внутри `content['application/json']` у
query-объектов и массивов. `buildEmptyExample` обходит обе формы
(`parameter.schema` и `parameter.content['application/json'].schema`).
`examples` — массив примеров значения свойства; Swagger UI берёт первый
элемент, поэтому значения видны прямо в полях примера запроса/ответа:

- `string` → `examples: ['']`, `number` → `examples: [0]`,
  `boolean` → `examples: [false]`, `array` → `examples: [[]]`,
  `object` → `examples: [{}]` с заполненными свойствами,
  `any` (схема `{}`) → `examples: ['']`;
- у массива `examples: [[]]` — это пример значения `[]`, а не пустой список
  примеров;
- если у свойства есть `default`, пример равен ему (`examples: [default]`),
  иначе используется значение по типу — так `examples` не перекрывает
  `default` в Swagger UI (приоритет: `examples` → `default` → `example`);
- `$ref` при построении объектного примера разрешается и разворачивается
  рекурсивно, но сам узел `$ref` в схеме остаётся ссылкой;
- `null` не генерируется никогда.

Массив `examples` ставится только внутри `schema` (в том числе внутри
`content['application/json'].schema`): у Parameter Object и Media Type Object
`examples` — это map Example Object'ов, а на уровень `content`/media type
массив примеров не ставится. `examples` — стандартное аннотационное ключевое
слово JSON Schema 2020-12: `Ajv2020` в strict-режиме его принимает и
игнорирует при валидации, поэтому конфликта с AJV нет. В `meta.jsonSchema`
и в именованные схемы `defineSchema` примеры можно не добавлять — валидатору
они не нужны.

Рантайм-поведение `hidden` и `readOnly`:

- `hidden` вырезается из ответа внутренним локальным `postHandler` маршрута
  (`stripHidden`) — **после** локальных `postHandler` операции, чтобы их
  результат тоже не утёк (в пользовательских операциях — только у свойств,
  объявленных ссылками на модель в `returns`, рекурсивно, включая массивы);
- `readOnly` вырезается из входящих данных внутренним локальным
  `preHandler` маршрута (`removeReadOnly`).
  Полагаться на AJV нельзя: `removeAdditional: true` удаляет только то,
  что запрещено ключом `additionalProperties: false`, а генератор схем
  этот ключ не ставит (и ставить не должен — иначе клиент получит `400`
  за лишнее поле вместо мягкого удаления); в пользовательских операциях — у
  свойств-ссылок на модель в `body` и в JSON-разобранных значениях `query`,
  рекурсивно;
- `coerceTypes: true` и `useDefaults: true` в AJV включены встроенным
  сервисом валидации, поэтому `params` приводятся к объявленным типам, а
  `default` из определения свойства подставляется в тело — и для встроенных
  операций, и для пользовательских операций.

## 9. Пользовательская операция вместо встроенной

Если ключ в `operations` ресурса совпадает с именем встроенной операции
(`find`, `findById`, `count`, `create`, `patchById`, `replaceById`,
`deleteById`),
то при публикации этого имени используется пользовательская операция:
встроенная операция в план не попадает. Подмена возможна только у ресурса
с `model`; у ресурса без модели встроенных операций нет. Подмена полная,
без наследования: `method`, `path`, `params`, `query`, `body`, `returns`,
`status`, `handler`, локальные `preHandler`/`postHandler` и документация
берутся только из пользовательской операции. Если имя не попало в массив
`expose`, не публикуется ни встроенная, ни пользовательская операция.
Чтобы оставить встроенную операцию, не объявляйте пользовательскую с тем же
ключом.

```js
import {operations} from '@e22m4u/js-backend';

app.defineResource({
  model: 'user',
  path: '/users',
  expose: ['find', 'findById', 'create'], // create — пользовательская операция
  operations: {
    create: {                      // подменяет встроенную create
      method: 'POST',
      path: '/',
      status: 201,
      body: 'user',                // → userInput по месту объявления
      returns: 'user',
      preHandler: [checkAuth],
      postHandler: [logResult],
      handler: async ctx => {
        const user = await operations.create(ctx);
        await sendWelcomeEmail(user);
        return user;
      },
    },
  },
});
```

Здесь `create` из `operations` заменяет встроенную `create`: маршрута
`POST /users` от встроенной операции нет, а `find` и `findById` остаются
встроенными `GET /users` и `GET /users/:id`. Если `expose` не указан,
публикуются все операции, и подмена `create` действует так же; если
`expose` содержит только `['find', 'findById']`, пользовательская `create`
тоже не публикуется.

Если пользовательская операция имеет другое имя (например, `register`), а
её `method` и нормализованный полный путь совпали с маршрутом
опубликованной встроенной операции, это не подмена: в план попадут оба
маршрута. То же относится к двум пользовательским операциям с одинаковым
маршрутом и к маршрутам разных ресурсов (включая ресурсы без модели).
Дубликат `method` + нормализованного полного пути обнаруживается в плане
`build()` до регистрации (п. 12); `js-trie-router` тоже реагирует на
дубликат при регистрации и остаётся страховкой.

Полный путь — `path` ресурса + `path` операции; `path: '/'` означает корень
ресурса (`/users` для `path: '/users'`), а не `/users/`. Сравнение идёт по
нормализованному полному пути: `POST /users` не конфликтует с `GET /users`.

Пользовательская операция не наследует поведение встроенной: у неё свои
`params`, `query`, `body`, `returns`, `status`, `handler`, локальные
`preHandler`/`postHandler`, а также своя документация в OpenAPI (`body`,
`returns`, `status`, `description`). Не наследуются маппинг `404`, статусы
`201`/`204`, схемы, документация и хуки встроенной операции; входная
валидация определяется только `meta.jsonSchema` самой пользовательской
операции. `meta.resource` — внутренний plain-объект `{model, path}` (у
ресурса без модели `model` отсутствует), а не наследуемое поле операции: он
выставляется для всех маршрутов ресурса, включая пользовательские. Общее
поведение пользовательской операции сохраняется: валидация
`meta.jsonSchema` (включая JSON-разбор `query`), OpenAPI из декларации,
вырезание `readOnly`/`hidden` у свойств-ссылок на модели в
`body`/`query`/`returns` (п. 10).

Чтобы переиспользовать логику встроенной операции, её handler
импортируется из публичного экспорта `operations` и вызывается явно в
handler-е пользовательской операции: `operations.find(ctx)`,
`operations.findById(ctx)`, `operations.count(ctx)`, `operations.create(ctx)`,
`operations.patchById(ctx)`, `operations.replaceById(ctx)`,
`operations.deleteById(ctx)`. Это именно вызов функции, а не наследование:
декларация (`method`, `path`, `params`, `query`, `body`, `returns`, `status`,
`description`, хуки) полностью остаётся пользовательской. Handler
встроенной операции самодостаточен в части доступа к данным: берёт модель
из `ctx.meta.resource.model`, репозиторий — из контейнера и преобразует
«не найдено» в `NotFoundError` (`404`); он не зависит от route-обвязки
встроенного маршрута. Входную валидацию `filter`/`where` выполняет
`TrieRouterJsonSchema` по `meta.jsonSchema.query`; handler встроенной
операции не разбирает и не проверяет `filter`/`where` сам. Он доступен
только в ресурсе с `model`; в ресурсе без модели вызов встроенной
операции — ошибка (нет модели и репозитория). Если пользовательская операция
использует `filter` или `where`, она объявляет `query` по общим правилам
(п. 10). `hidden`/`readOnly`
применяются по собственным объявлениям пользовательской операции: если она
не объявила ссылки на модель в `body`/`query`/`returns`, автоматического
вырезания нет.

Рекомендация для README: HTTP-специфику (заголовки, побочные эффекты, форма
ответа) держать в хендлере операции, правила данных — в модели и адаптере.

## 10. Пользовательские операции ресурса: `operations`

Ориентир — `remoteMethod` из LoopBack 2/3, но без JSON Schema и OpenAPI в
пользовательском коде: только типы `DataType` и имена моделей.

`operations` — поле ресурса (`defineResource`), а не модели; поэтому
пользовательские операции доступны и ресурсу с `model`, и ресурсу без
модели (п. 11). Имена `operations` участвуют в `expose` наравне со
встроенными: без `expose` публикуются все объявленные операции, массив —
только перечисленные, `[]` — ни одной; у ресурса без модели допустимы
только имена `operations`. Если ключ совпадает с именем встроенной
операции, действует полная подмена (п. 9). Декларации всех `operations`
проверяются локально в `defineResource` независимо от `expose`, но маршрут
создаётся только для опубликованной операции.

| LoopBack 3 | js-backend |
|---|---|
| `model.json` → `methods[name]` | `operations[name]` в ресурсе |
| `http: {verb, path}` | `method`, `path` (относительно `path` ресурса) |
| `accepts[].http.source = 'path' \| 'query'` | группы `params` / `query` |
| `accepts[].http.source = 'body'` | `body` |
| `accepts[].type = 'number' \| 'User' \| ['string']` | `DataType.NUMBER` / `{type: DataType.OBJECT, model: 'user'}` / `DataType.ARRAY` + `itemType`/`itemModel` |
| `accepts[].required` | `required: true` в определении свойства |
| `returns: {type: 'User'}` | `returns: 'user'` (или `['user']` — массив) |
| `http.status` | `status` (необязательное целое `200–299`; по умолчанию `200`/`204` по данным) |
| `description` | необязательное поле `description` (строка), `summary` генерируется (`POST /users/:id/activate`) |
| `beforeRemote` / `afterRemote` | `preHandler` / `postHandler` (функция или массив функций; локальные хуки `RouteDefinition`) |

```js
app.defineResource({
  model: 'user',
  path: '/users',
  operations: {
    activate: {
      method: 'POST',
      path: '/:id/activate',
      description: 'Активирует пользователя',  // необязательно, для OpenAPI
      params: {id: DataType.NUMBER},
      body: {reason: {type: DataType.STRING, required: true}},
      returns: 'user',
      preHandler: [checkAuth],              // локальный preHandler маршрута
      postHandler: [logResult],             // локальный postHandler маршрута
      handler: async ctx => {...},          // ctx.params.id уже number
    },
  },
});
```

### Синтаксис: тот же, что у `properties`

Внутри `params`, `query`, `body` действует **ровно тот же** синтаксис
определения свойства, что и в `defineModel.properties`
(`property-definition.d.ts:7-23`):

```js
email:  DataType.STRING
email:  {type: DataType.STRING, required: true}
city:   {type: DataType.OBJECT, model: 'city'}                  // → $ref
tags:   {type: DataType.ARRAY, itemType: DataType.STRING}
cities: {type: DataType.ARRAY, itemType: DataType.OBJECT, itemModel: 'city'}
```

Отличия только на верхнем уровне и по месту применения:

1. **Корень.** В `properties` корень всегда карта. В `body`/`returns` корень
   может быть ссылкой на модель или тип: `'user'`, `['user']`, `'string'`,
   `['string']`. Строка резолвится как в LB3: сначала имя модели в реестре,
   затем `DataType`; иначе — ошибка. Объект на верхнем уровне **всегда**
   карта свойств, никогда не одно определение свойства. Имя модели
   допускается для любой модели реестра, включая data-only (без `datasource`)
   и модель без ресурса: отсутствие ресурса убирает только собственные
   маршруты, отсутствие `datasource` — только репозиторий и встроенные
   операции, но не ссылки и не проекции. Проекции (`city`, `cityInput`,
   `cityPartialInput`) строятся при `build()` для всех объявленных моделей
   (п. 8). Порядок объявления моделей не важен: `build()` разрешает все
   ссылки после всех деклараций. Модель, которая нигде не объявлена, —
   `InvalidArgumentError` при `build()`.

   **Проекция выбирается по месту объявления, а не по форме ссылки:**
   любая ссылка на модель внутри `body` или `query` — корневая (`'user'`,
   `['user']`, только для `body`) или вложенная
   (`{type: DataType.OBJECT, model: 'user'}`, `itemModel: 'user'`) —
   резолвится в input-проекцию `userInput`; любая внутри `returns` — в
   компонент ответа `user`. Для этих свойств работают те же `removeReadOnly`
   (вход) и `stripHidden` (выход), что у встроенных операций, рекурсивно,
   включая массивы (у data-only модели списки `hidden`/`readOnly` могут быть
   пусты, поэтому вырезать нечего); для произвольных карт свойств без ссылок
   на модели проекций и вырезания нет. Связи, развёрнутые через `include`,
   обрабатываются так же рекурсивно по `relations` целевых моделей
   (`belongsTo`/`hasOne` — объект, `hasMany`/`referencesMany` — массив;
   полиморфная `belongsTo` разрешается по дискриминатору), поэтому
   `hidden`/`readOnly` действуют на вложенные relation-документы и при
   `returns` именем модели, и при явной карте свойств.

   **Частичная ссылка.** В `body` (только там) к имени модели можно
   добавить суффикс `Partial`: `body: 'userPartial'`, `['userPartial']`,
   `{type: DataType.OBJECT, model: 'userPartial'}`, `itemModel: 'userPartial'`
   → `$ref` на `userPartialInput` (как у `patchById`: все свойства
   опциональны). Суффикс `Input` при этом дописывается так же, как для
   обычной модели. Имя `userPartial` — виртуальное: в реестре моделей его
   нет, и резолвинг идёт в порядке: точное имя модели (для любой модели,
   включая data-only, без отката к `Partial`), затем `<модель>Partial`
   для любой модели (с ресурсом или data-only), затем `DataType`, иначе
   ошибка. В `returns` `userPartial` — `InvalidArgumentError`: частичного
   вывода не бывает, возвращается полная модель `user`. В `query` суффикс
   `Partial` тоже запрещён (`InvalidArgumentError` при `build()`):
   query-ссылка на модель всегда использует input-проекцию `userInput`.
   Конфликт имён (`user` и реальная модель `userPartial`) даёт совпадение
   компонента `userPartialInput` — `InvalidArgumentError` при `build()` до
   регистрации компонентов. Разрешение `Partial`-ссылок фиксируется в
   `build()`.
2. **Ограничения по месту.**
   - `params` — только `string | number | boolean | any` и массивы из них;
     `object`, `model`, `itemModel` запрещены.
   - `query` — скаляры и массивы скаляров (как в `params`), а также `object`
     и массивы объектов, включая ссылки `model`/`itemModel`. Корень `query`
     всегда остаётся картой query-параметров: ссылка на модель допустима
     значением свойства, но не как `query: 'city'`. Для ссылок используется
     input-проекция (`userInput`), как для `body`; `Partial` в `query`
     запрещён.
   - во всех группах запрещены storage-ключи `primaryKey`, `columnName`,
     `columnType`, `unique` (они про хранение, не про провод).
3. **JSON в `query`.** Если query-свойство (после разрешения `$ref`) имеет
   тип `object` или `array`, на проводе оно передаётся одной JSON-строкой:
   `?filter={"where":{"id":1}}`, `?tags=["news","updates"]`. В
   `meta.jsonSchema.query` свойство остаётся `object`/`array`/`$ref` — по
   этому типу `TrieRouterJsonSchema.parseJsonParameters` разбирает строку до
   AJV; если строка не JSON или результат не соответствует типу, валидация
   возвращает `400`. Повторяющиеся ключи и bracket-синтаксис для таких полей
   не используются.
4. **`relations` нет.** Связь выражается свойством
   `{type: DataType.OBJECT, model: 'city'}` → `$ref` на компонент.
5. Карты свойств операции **не попадают в модель**: не влияют на хранение,
   не порождают FK-поля, не участвуют в валидации репозитория.

**OpenAPI для query.** В `meta.openApi.parameters`:

- скаляр (`string`/`number`/`boolean`/`any`) →
  `{name, in: 'query', schema}`;
- `object`/`array`/`$ref` → `{name, in: 'query', content:
  {'application/json': {schema}}}`; `schema` и `content` одновременно не
  указываются, `style`/`explode` не задаются, `examples` остаются внутри
  `schema` media type.

Для ссылки `{type: DataType.OBJECT, model: 'city'}` в `meta.jsonSchema.query`
получается `{$ref: 'cityInput'}`, а в OpenAPI —
`content: {'application/json': {schema: {$ref: '#/components/schemas/cityInput'}}}`;
для `itemModel: 'city'` — `type: 'array', items: {$ref: 'cityInput'}` и та же
обёртка `content['application/json']`. Рантайм-схема при этом не меняется:
обёртка `content['application/json'].schema` появляется только в
`meta.openApi`.

`any` (схема `{}`) — исключение: у `any` `parseJsonParameters` не видит
`object`/`array` и оставляет значение строкой.

`path` операции — строка, начинающаяся с `/`, без завершающего `/`
(исключение — `/`), относительно `path` ресурса. `required` для всех
объявленных path-параметров выставляется автоматически.
Необъявленный `:segment` из `path` — ошибка `InvalidArgumentError` при
`defineResource` (защита от опечаток). `body` в MVP — формы, разбираемые
парсером тела роутера: JSON-тело допускает корневые `'user'`, `['user']`,
`'userPartial'`, `['userPartial']`, `'string'`, `['string']` и карты
свойств, urlencoded — только карту свойств.

### Статус ответа

`status` — необязательное поле декларации операции: целое `200–299`
(аналог `http.status` из LoopBack 3).

- Без `status` роутер отдаёт `200`, если хендлер вернул значение, и `204`
  при `null`/`undefined`. В OpenAPI ответ документируется как `200`; для
  операции без тела, которая должна быть описана как `204`, укажите
  `status: 204`.
- С `status` `Application` выставляет его HTTP-ответу всегда, в том числе
  когда хендлер вернул `null`/`undefined`: обвязка операции завершает пустой
  ответ с объявленным статусом, не отдавая его `RouterDataSender`.
  `returns` описывает тело под этим статусом, а `meta.openApi.responses`
  получает ключ `String(status)`.
- `status: 204` допустим только без `returns`; тело ответа не отправляется.
- Нецелое значение, значение вне `200–299`, `status: 204` вместе с `returns`
  — `InvalidArgumentError` при `defineResource`.

### Хуки операции

`preHandler` и `postHandler` — необязательные поля декларации операции:
функция или массив функций. В `defineResource` проверяется форма (иначе
`InvalidArgumentError`), а при сборке они передаются в `RouteDefinition` для
`router.defineRoute` как локальные `preHandler`/`postHandler` маршрута.
Пакет не наследует их от встроенной операции и не добавляет к ним отдельной
обёртки.

Семантика и порядок — ровно как в `js-trie-router`:

1. глобальные `preHandler` (зарегистрированные через `Application` или
   `router.addHook`);
2. локальные `preHandler` маршрута: сначала внутренний `removeReadOnly`
   пакета, затем `preHandler` операции;
3. handler операции;
4. локальные `postHandler` маршрута: сначала хуки операции, затем
   внутренний `stripHidden`;
5. глобальные `postHandler`.

`preHandler(ctx)` получает контекст запроса; не-`undefined` результат
используется как данные ответа и пропускает handler (но не `postHandler`).
Отправленный вручную ответ через `ctx.response` завершает обработку.
`postHandler(ctx, data)` получает данные handler-а и может вернуть новое
значение — оно заменяет отправляемые данные. Внутренние локальные хуки
маршрута, добавляемые пакетом (`removeReadOnly` в `preHandler`, `stripHidden`
в `postHandler`), — такие же локальные хуки `RouteDefinition`, как и хуки
операции; `stripHidden` выполняется после локальных `postHandler` операции
(п. 8). Глобальные хуки из опций `Application` действуют на все маршруты
роутера, а не только на встроенные.

### Во что компилируется

```
params/query/body → property-map → JSON Schema (общий _mapPropertyToSchema)
                 │   refFactory по месту: body/query → 'userInput',
                 │                 body + Partial → 'userPartialInput',
                 │                         returns → 'user'
                 ├→ meta.jsonSchema.params/query/body
                 │    → parseJsonParameters + AJV: разбор JSON, валидация, приведение типов
                 ├→ meta.openApi.parameters/requestBody → документация + примеры
                 │    query: scalar → parameters[].schema
                 │    query: object/array/$ref → parameters[].content['application/json'].schema
                 │    body → requestBody.content['application/json'].schema
status           → ключ meta.openApi.responses (по умолчанию 200)
returns          → $ref на зарегистрированный компонент → content ответа
```

Ссылки на модели в `meta.jsonSchema` — это `{$ref: 'userInput'}` или
`{$ref: 'userPartialInput'}` (имя без `#/components/...`): базовые проекции
регистрируются как именованные схемы через публичный
`TrieRouterJsonSchema.defineSchema` (`$id`) при `build()` для всех
объявленных моделей (включая data-only), поэтому вложенные модели и циклы
разрешаются валидатором без разворачивания. `js-backend` не
импортирует AJV и не управляет его инстансами напрямую: `defineSchema` сам
добавляет схемы в AJV-инстансы сервиса, а `parseJsonParameters` внутри
сервиса разворачивает `$ref` и определяет тип query-поля. Регистрация
выполняется до `router.defineRoute`, чтобы хук `TrieRouterJsonSchema` успел
скомпилировать `meta.jsonSchema` с разрешением ссылок. В `meta.openApi` те
же ссылки — `{$ref: '#/components/schemas/userInput'}` /
`userPartialInput`, а у query-объектов/массивов они лежат внутри
`content['application/json'].schema`.

Пример внутреннего результата для `activate`:

```js
meta.jsonSchema = {
  params: {type: 'object', properties: {id: {type: 'number'}}, required: ['id']},
  body: {type: 'object', properties: {reason: {type: 'string'}},
         required: ['reason']},
};
meta.openApi = {
  tags: ['user'],
  summary: 'POST /users/:id/activate',
  description: 'Активирует пользователя',
  parameters: [{name: 'id', in: 'path', required: true,
                schema: {type: 'number', examples: [0]}}],
  requestBody: {required: true,
                content: {'application/json': {
                  schema: {type: 'object',
                           properties: {reason: {type: 'string', examples: ['']}},
                           required: ['reason']}}}},
  responses: {200: {description: 'OK', content: {'application/json': {
    schema: {$ref: '#/components/schemas/user'}}}}},
};
```

Для операции с query-объектом и массивом:

```js
meta.jsonSchema.query = {
  type: 'object',
  properties: {
    filter: {type: 'object',
             properties: {where: {type: 'object',
                                  properties: {id: {type: 'number'}}}}},
    tags: {type: 'array', items: {type: 'string'}},
  },
};
meta.openApi.parameters = [
  {
    name: 'filter',
    in: 'query',
    content: {
      'application/json': {
        schema: {
          type: 'object',
          properties: {where: {type: 'object',
                               properties: {id: {type: 'number'}}}},
          examples: [{where: {id: 0}}],
        },
      },
    },
  },
  {
    name: 'tags',
    in: 'query',
    content: {
      'application/json': {
        schema: {type: 'array', items: {type: 'string'}, examples: [['']]},
      },
    },
  },
];
```

Реализация переиспользует существующее, второго генератора нет:

- `ResourceSchemaGenerator extends JsonSchemaGenerator` с методом
  `genSchemaFromProperties(propertiesDef)` — перебор карты и вызов
  `_mapPropertyToSchema` (типы, `itemType`/`itemModel`, `default`,
  `$ref` через `refFactory`), сбор `required`;
- валидация декларации — приватный `_validateProperty` того же
  `PropertiesDefinitionValidator` (те же правила и тексты ошибок), **без**
  `PrimaryKeysDefinitionValidator`: тот требует явный `primaryKey`, если в
  карте есть свойство `id`, а `params: {id: DataType.NUMBER}` — частый случай;
- общий хелпер формирования OpenAPI query-параметра: скаляр → `schema`,
  `object`/`array`/`$ref` → `content['application/json'].schema`; его
  используют и `filter`/`where` встроенных операций, и пользовательские `query`;
- `buildEmptyExample` проставляет `examples` в OpenAPI-копии схем (п. 8),
  включая вложенный `schema` внутри `content['application/json']`;
- компоненты/проекции всех объявленных моделей (включая data-only)
  регистрируются в `build()` до определения маршрутов, а базовые JSON Schema
  — через `TrieRouterJsonSchema.defineSchema` (не напрямую в AJV).

**Временное решение до релиза.** Обращения к приватным
`_mapPropertyToSchema` и `_validateProperty` — осознанный компромисс на
этапе разработки: нужная логика уже есть в соседних пакетах, а публичные
методы для произвольных карт свойств пока не добавлены. Перед релизом
`js-backend` в `js-repository-json-schema` и `js-repository` добавляются
публичные методы, и пакет переводится на них (п. 15, фаза 6).

Встроенные сервисы подхватывают всё сами: `TrieRouterOpenApi` кладёт
объект `meta.openApi` в документ как есть, а `TrieRouterJsonSchema`
компилирует `meta.jsonSchema`, разбирает JSON в `query` и возвращает
приведённые значения в `ctx.params`/`query`/`body`.

## 11. Ресурс без модели: немодельные операции

Немодельные эндпоинты (health, webhooks, login и т. п.) объявляются
ресурсом без `model`:

```js
app.defineResource({
  path: '/webhooks/payment',
  operations: {
    receive: {
      method: 'POST',
      path: '/',
      body: {event: {type: DataType.STRING, required: true}},
      returns: {accepted: {type: DataType.BOOLEAN}},
      handler: async ctx => {...},
    },
    status: {
      method: 'GET',
      path: '/status',
      handler: async () => ({ok: true}),
    },
  },
});
```

Правила:

- `model` отсутствует; `path` обязателен (по умолчанию подставлять нечего)
  и проверяется по тем же правилам, что и `path` ресурса (п. 6);
- `operations` обязателен и должен быть непустым объектом; встроенных
  операций у такого ресурса нет, поэтому `expose` может содержать только
  ключи `operations`. Отсутствие `expose` публикует все объявленные
  операции; `expose: []` не публикует ни одной (и компонентов у ресурса
  всё равно нет). Неизвестное имя в `expose`, включая имена встроенных
  операций, — `InvalidArgumentError` при `defineResource` (п. 6, 12);
- собственных OpenAPI-компонентов и проекций ресурс не создаёт; операции
  проходят ту же локальную валидацию декларации, что и операции
  модельного ресурса (`method`, `path`, `:segment`, `status`, типы
  `params`/`query`/`body`/`returns`, `preHandler`/`postHandler`, `handler`),
  и компилируются в
  `meta.jsonSchema`/`meta.openApi` как обычно (п. 10); query-объекты и
  массивы работают по общему правилу — JSON-строка и
  `content['application/json']` в OpenAPI;
- `body`/`query`/`returns` могут ссылаться на модели реестра (включая
  data-only); их три проекции уже строятся при `build()` для всех
  объявленных моделей (п. 8, 10). Ссылка на ещё не объявленную модель
  разрешается в `build()`;
- маршруты ресурса участвуют в общей проверке дубликатов `method` +
  нормализованного полного пути наравне со встроенными и пользовательскими
  операциями ресурсов и маршрутами `defineRoute`; `basePath` добавляется
  при сборке;
- `defineResource` после `build()` — `InvalidArgumentError`, как и для
  остальных деклараций.

### Декларативный маршрут: `defineRoute`

Пользовательский маршрут объявляется методом `defineRoute`:

```js
app.defineRoute({
  method: 'POST',
  path: '/users/:id/activate',
  params: {id: DataType.NUMBER},
  body: 'userPartial',
  handler: async ctx => {...},
});
```

Правила:

- допустимые поля — только `method`, `path`, `params`, `query`, `body` и
  `handler`; `returns`, `status`, `description`, `preHandler`/`postHandler`
  и любые другие ключи — `InvalidArgumentError` («not supported») при
  `defineRoute`;
- `method` из общего списка HTTP-методов, `path` проверяется
  `validatePathOption`, каждый `:param` объявлен в `params`, `params` —
  только скалярные типы, `query` — plain-объект, `body` — строка, объект
  или массив из одного элемента; `primaryKey`/`columnName`/`columnType`/
  `unique` запрещены, как и в операциях (п. 10);
- `params`/`query`/`body` компилируются в `meta.jsonSchema` через общий
  `compileOperationSchemas`; ссылки на модели (`'user'`, `'userPartial'`,
  `{type: DataType.OBJECT, model: 'city'}`) разрешаются в `build()`;
  `readOnly`-свойства удаляются хуком `createRemoveReadOnlyHook`;
- `returns` нет, поэтому `createStripHiddenHook` не подключается и
  `meta.openApi` не задаётся: маршрут не входит в OpenAPI документ;
- `meta.resource` не задаётся, `basePath` не применяется: путь маршрута
  абсолютный (п. 12);
- дубликаты `method` + нормализованный путь проверяются в общем плане
  `build()` до мутаций наравне с маршрутами ресурсов и путём документа
  OpenAPI (`InvalidArgumentError`, п. 12);
- `defineRoute` после запуска `build()` — `InvalidArgumentError`, как и
  для остальных деклараций; снимок декларации (`cloneDeep`) сохраняется в
  `_routeDefinitions`;
- публичного доступа к `TrieRouter` нет: маршрут объявляется только
  через `defineRoute` (п. 5).

## 12. Ошибки

- собственный класс `NotFoundError` (`404`) с полем `statusCode`; тело
  ответа формирует `RouterErrorSender`; `BadRequestError` не вводится —
  ошибки валидации `400` формирует `js-trie-router-json-schema`;
- `findById`/`patchById`/`replaceById`/`deleteById`: адаптер бросает
  `InvalidArgumentError` без `statusCode`, наш хендлер перехватывает
  «не найдено» и бросает `NotFoundError` → `404`;
- ошибки валидации `params`/`query`/`body`, включая невалидный JSON в
  query-объекте/массиве или несоответствие объявленному типу, приходят от
  встроенной валидации как `400` с перечнем нарушений;
- ошибки `filter`/`where` (невалидный JSON, несоответствие схеме
  `object`/`array`) приходят от `TrieRouterJsonSchema` в общем потоке
  валидации `query` как `400`; handler-ы `filter`/`where` не проверяют.
  Ошибки аргументов `js-repository` вне валидации `filter`/`where` остаются
  `InvalidArgumentError` без `statusCode` (`500`) (п. 7, 14);
- `InvalidArgumentError` при `defineModel` — локальные ошибки декларации:
  неверная форма `hidden`/`readOnly` (не массив, не строка, пустое имя,
  дубликат), а также ошибки определения модели, которые бросает
  `DatabaseSchema.defineModel` (`name`, `properties`, ...). Принадлежность
  имён `hidden`/`readOnly` свойствам модели здесь не проверяется: она
  зависит от `base` и входит в `build()`;
- `InvalidArgumentError` при `defineResource` — локальные ошибки
  декларации, не требующие других моделей:
  - отсутствие/неверный тип `path`, `path` без ведущего `/` или с
    завершающим `/` (кроме корня `/`); отсутствие `path` без `model`;
  - ресурс без `model` без `operations` или с пустым `operations`;
  - повторный ресурс для той же модели;
  - неизвестная операция в `expose` (для ресурса с `model` допустимы
    встроенные операции и ключи `operations`, для ресурса без `model` —
    только ключи `operations`); неверные типы `expose`, `operations`,
    `model`;
  - незадекларированный `:param` в `path` операции, невалидный `status`
    (не целое `200–299` или `204` вместе с `returns`), неверные типы и
    структура групп `params`/`query`/`body`/`returns`, локальных
    `preHandler`/`postHandler` (не функция и не массив функций),
    отсутствующий или не являющийся функцией `handler`;
  - дубликаты маршрутов здесь не проверяются: эффективный набор зависит от
    `expose`, подмены по имени, `basePath` и других ресурсов, поэтому
    проверка входит в план `build()`;
- `InvalidArgumentError` при `build()` — ошибки, требующие всех моделей и
  глобального состояния:
  - ресурс с `model` ссылается на неизвестную модель или модель без
    `datasource`;
  - имя в `hidden`/`readOnly` не найдено в эффективном наборе свойств
    модели (с учётом `base`);
  - неизвестная модель в ссылке (`properties` с `model`/`itemModel`,
    `relations`, `body`/`query`/`returns`/вложенные ссылки операций),
    конфликт компонентов `userPartialInput`, неоднозначная `Partial`-ссылка,
    `Partial`-ссылка в `query`;
  - дубликат `method` + нормализованного полного пути среди всех
    планируемых маршрутов: эффективные встроенные операции ресурсов с
    `model` после подмены по имени, пользовательские `operations` всех
    ресурсов (включая ресурсы без модели) и другие ошибки регистрации
    компонентов и маршрутов;
- `build()` после фазы загрузки `autoload` выполняет проверку и генерацию
  плана до мутаций, чтобы ошибка не оставляла частично зарегистрированных
  компонентов и маршрутов; проверка дубликатов входит в план, а
  `js-trie-router` (`PathTrie.add`) при регистрации бросает `Errorf` с
  текстом `The duplicate path ... has a different value.` и остаётся
  страховкой. Текст ошибки дубликата в плане содержит имена конфликтующих
  операций и подсказку: изменить маршрут или выбрать нужное имя в
  `expose`. Ошибка загрузки файла автозагрузки пробрасывается как есть;
  сборка при этом не отмечается завершённой;
- вызов `defineDatasource`/`defineModel`/`defineResource` после запуска
  `build()` (включая фазу автозагрузки) — `InvalidArgumentError`
  (конфигурация зафиксирована); внутренний загрузчик использует приватный
  механизм;
- `handleRequest` до завершения `build()` — быстрая ошибка конфигурации без
  компиляции схем: `Application` проверяет флаг сборки и отдаёт ошибку
  через `RouterErrorSender`;
- прочие исключения → `500` без утечки внутренних деталей (поведение
  `RouterErrorSender`).

## 13. Внутренняя архитектура

```
package.json                  // type: module, exports
src/index.js                  // публичный экспорт (Application, operations, ...)
src/index.d.ts                // barrel типов: реэкспорт публичного API и js-repository
src/types.d.ts                // общие публичные типы (ModelDefinition, ResourceDefinition, ...)
src/application.js            // фасад: wiring, декларации, build, handleRequest, ...
src/application.d.ts          // Application, ApplicationOptions
src/autoload.js               // внутренний загрузчик через js-autoload
src/resource-registry.js      // модельные и немодельные ресурсы
src/model-meta-registry.js    // hidden/readOnly по имени модели
src/schema-generator.js       // ResourceSchemaGenerator (подкласс JsonSchemaGenerator)
src/operation-helpers/*.js    // функции операций: файл = функция (декларации, схемы, хуки, status)
src/operations/index.js       // публичная карта встроенных операций (экспортируется как operations)
src/operations/index.d.ts     // BuiltinOperations и тип константы operations
src/operations/*.js           // handler-ы: модель/репозиторий/404; без проверки filter/where
src/utils/build-empty-example.js
src/utils/build-query-parameter.js
src/utils/apply-base-path.js
src/utils/is-plain-object.js
src/utils/pluralize.js        // внутренний хелпер: копия функции из js-repository-mongodb-adapter
src/utils/validate-path-option.js
src/errors/not-found-error.js
src/errors/not-found-error.d.ts
src/**/*.spec.js              // спеки рядом с модулями, как в соседних пакетах
```

Декларации (без генерации схем и маршрутов):

1. `defineDatasource(def)` → `DatabaseSchema.defineDatasource(def)`.
2. `defineModel(def)`:
   - `const {hidden: hiddenDef, readOnly: readOnlyDef, ...modelDef} = def`;
   - проверка формы `hidden`/`readOnly` (массивы уникальных непустых строк),
     затем `DatabaseSchema.defineModel(modelDef)` — репозиторий получает
     определение без этих ключей;
   - снимок `hiddenDef`/`readOnlyDef` сохраняется в `ModelMetaRegistry` по
     имени модели; наследование через `base` в MVP не объединяется;
   - модель может ссылаться на ещё не объявленные модели; компоненты,
     схемы и маршруты не создаются.
3. `defineResource(def)`:
   - `model` необязателен; при наличии проверяется тип и отсутствие уже
     объявленного ресурса для этой модели;
   - `path` нормализуется (`'/' + pluralize(model)` при наличии модели,
     иначе обязателен) и проверяется локально;
   - `operations` при необходимости проверяется локально вместе с `expose`
     (допустимые имена: семь встроенных + ключи `operations` при
     наличии `model`, только ключи `operations` без `model`; у операций
     проверяются и локальные `preHandler`/`postHandler`);
   - ресурс без `model` требует непустой `operations`;
   - снимок ресурса (`cloneDeep`) сохраняется в `ResourceRegistry`:
     модельные — по имени модели, немодельные — отдельным списком;
   - ссылки на модели и дубликаты маршрутов не проверяются, они входят в
     план `build()`.
4. Загрузка `autoload` — не отдельный публичный метод, а первый шаг
   `build()`: для каждого каталога (`datasources`, `models`, `resources`,
   `routes` по порядку) вызывается `invokeFromDir(dir, app)` с фасадом
   приложения. Функции из файлов объявляют источники, модели, ресурсы и
   маршруты через приватный механизм (внешние вызовы `define*` во время
   сборки запрещены).

`build()` — асинхронная сборка (`Promise<this>`; повторный вызов после
успеха возвращает `Promise<this>` с тем же `this`, параллельные вызовы
разделяют один внутренний промис):

1. Если задан `autoload`, загрузить каталоги в порядке `datasources` →
   `models` → `resources` → `routes`; при строковом значении корневой
   каталог должен существовать, отсутствующие стандартные подпапки
   пропускаются; при явном
   объекте отсутствие указанного каталога — ошибка. На время сборки
   выставляется `_building`; ошибка загрузки пробрасывается, `_building`
   сбрасывается, `_built` не выставляется.
2. После загрузки — проверка межмодельных и глобальных условий (локальные
   проверены в `defineModel`/`defineResource`): у каждого ресурса с `model`
   модель существует и имеет `datasource`; имена `hidden`/`readOnly`
   существуют в эффективном наборе свойств (с учётом `base`, через
   `ModelDefinitionUtils.getPropertiesDefinitionInBaseModelHierarchy`
   из `js-repository`); все ссылки
   на модели (`properties` с `model`/`itemModel`, `relations`, `operations`
   `body`/`query`/`returns`/вложенные ссылки, `defineRoute`
   `body`/`query`/вложенные ссылки), конфликты компонентов
   (`userPartialInput`), неоднозначные `Partial`-ссылки, `Partial` в `query`.
3. `JsonSchemaGenerator` из контейнера строит для каждой объявленной модели
   (включая data-only и модели без ресурса) три базовые проекции (`user`,
   `userInput`, `userPartialInput`) прямыми вызовами
   `genSchema(modelName, {excludeProperties, refFactory})`: для partial
   удаляется `required`. Замыкание ссылок не вычисляется; циклы и взаимные
   ссылки допустимы. Базовые схемы передаются в
   `TrieRouterJsonSchema.defineSchema` без `examples`, а OpenAPI-копии
   получают `examples` через `buildEmptyExample`.
4. Формирование плана компонентов и маршрутов до мутаций. Эффективный набор
   операций ресурса: отсутствие `expose` — все допустимые операции
   (встроенные + ключи `operations` для ресурса с `model`; только
   `operations` для ресурса без модели); массив — только перечисленные;
   `[]` — пусто. Для каждого имени выбирается пользовательская операция из
   `operations`, если ключ совпадает с именем (полная замена встроенной,
   без наследования), иначе встроенная (только у ресурса с `model`).
   Для каждого маршрута план хранит `meta.resource = {model, path}`
   (выставляется и для встроенных, и для пользовательских маршрутов
   ресурса; у ресурса без модели `model` отсутствует), локальные
   `preHandler`/`postHandler` операции и внутренние локальные хуки
   `removeReadOnly`/`stripHidden`; handler встроенной операции
   импортируется из `src/operations` и самодостаточен в части
   модели/репозитория/`404` (без проверки `filter`/`where`). Ресурс без модели
   собственных компонентов не создаёт. Для каждого query-параметра план
   хранит `meta.jsonSchema.query` и OpenAPI-форму: скаляр → `schema`,
   `object`/`array`/`$ref` → `content['application/json'].schema`.
   Отдельно в план попадают декларации `defineRoute`: путь абсолютный (без
   `basePath`), `meta.resource`/`meta.openApi` не задаются,
   `meta.jsonSchema` строится общим `compileOperationSchemas` (включая
   ссылки на модели), подключается только `removeReadOnly`. До мутаций
   проверяются дубликаты `method` + нормализованного полного пути среди
   всех планируемых маршрутов ресурсов и `defineRoute`, а также пути
   документа OpenAPI.
5. Применение плана: если зарегистрирован `TrieRouterOpenApi`, компоненты
   с примерами регистрируются в `OADocumentBuilder`; если зарегистрирован
   `TrieRouterJsonSchema`, базовые проекции без `examples` регистрируются
   вызовами его публичного `defineSchema({$id, ...})` до
   `router.defineRoute`. `js-backend` не импортирует AJV и не управляет его
   инстансами напрямую: `defineSchema` сам добавляет именованные схемы в
   AJV-инстансы сервиса, а `parseJsonParameters` внутри сервиса
   разворачивает `$ref`. Затем `router.defineRoute` для всех маршрутов —
   `TrieRouterJsonSchema` компилирует валидаторы здесь, до старта сервера.
6. Флаг `_built` и сброс `_building`; после него `handleRequest` делегирует
   в роутер без генерации/компиляции, а внешние `define*` выбрасывают
   `InvalidArgumentError`.

`ResourceRegistry` хранит модельные ресурсы в карте по имени модели
(карту используют handler-ы встроенных операций и `getRepository`), а
немодельные — списком. `meta.resource` — внутренний plain-объект
`{model, path}`: он выставляется для всех маршрутов ресурса (встроенных и
пользовательских), поэтому handler встроенной операции можно явно вызвать
из пользовательской (`operations.create(ctx)`), взяв модель из
`ctx.meta.resource.model` и репозиторий из контейнера. Объект остаётся
`cloneDeep`-безопасным (только сериализуемые данные, без функций и живых
объектов). `src/operations/index.js` экспортируется из корня пакета как
`operations`; отдельные файлы `src/operations/*.js` остаются внутренними.
`operations` ресурса — публичная карта пользовательских операций, с этим
модулем не связанная. В пользовательской операции доступны и
`operations.<name>(ctx)`, и `app.getRepository(...)`.

`Application` в конструкторе регистрирует глобальные `preHandler`/
`postHandler` через `TrieRouter.addHook` с типами
`RouterHookType.PRE_HANDLER`/`POST_HANDLER`; при сборке маршрута
`operation-helpers` (файл = функция) компилирует схемы и локальные хуки
операции для `RouteDefinition` и добавляет внутренние локальные хуки
маршрута `removeReadOnly`/`stripHidden` в его `preHandler`/`postHandler`
(обычные хуки `js-trie-router`, не отдельный API).
`ModelMetaRegistry` хранит `hidden`/`readOnly` отдельно от
`js-repository`, чтобы позднее добавить объединение по `base`.

Зависимости: `js-trie-router`, `js-trie-router-json-schema`,
`js-trie-router-openapi`, `js-repository`, `js-repository-json-schema`,
`js-autoload` (`js-openapi` — транзитивно, напрямую нужен только для типов
и `OADocumentBuilder`, который доступен через контейнер роутера при
включённом `openApi`). `js-backend` не импортирует `ajv` и не работает
с AJV-инстансами напрямую: регистрация именованных схем идёт только через
`TrieRouterJsonSchema.defineSchema`, а разбор JSON query — через
`parseJsonParameters` этого сервиса. `pluralize` не является внешней
зависимостью: `src/utils/pluralize.js` — внутренняя копия функции из
`@e22m4u/js-repository-mongodb-adapter` (`src/utils/pluralize.js`) с
собственными тестами; пакет не импортирует адаптер и не добавляет
npm-зависимостей.

## 14. Ограничения и подводные камни

- **Нет удаления маршрутов в рантайме** (см. п. 6): конфигурация ресурса
  фиксируется в `defineResource`, а вся конфигурация — в `build()`; после
  запуска `build()` вызовы `defineDatasource`/`defineModel`/`defineResource`
  выбрасывают `InvalidArgumentError`.
- **`build()` асинхронный и до старта сервера**: `define*` → `await
  app.build()` → `http.createServer(app.handleRequest)`; `build()`
  идемпотентен и возвращает `Promise<this>`. `handleRequest` до завершения
  `build()` отдаёт быструю ошибку конфигурации; на первом запросе после
  `build()` генерации и компиляции схем нет.
- **Автозагрузка — это `@e22m4u/js-autoload`**: загрузка нерекурсивная,
  берутся только `.js/.mjs/.cjs`, пропускаются `*.test.js`, `*.spec.js` и
  каталоги, файлы сортируются по имени, вызываются только `export default`
  функции (классы пропускаются), ошибки не проглатываются, асинхронные
  функции ожидаются. Пути лучше передавать абсолютными; относительный путь
  зависит от `process.cwd()`. В `datasources`/`models`/`resources`/`routes`
  default-функция получает единственный аргумент `app` — фасад приложения;
  файлы `routes` объявляют маршруты через `app.defineRoute`, и они входят
  в план `build()` (п. 11, 16). Файл декларации должен вызывать
  `define*` внутри default-функции, а не на уровне модуля — Node кеширует
  загруженные модули, поэтому модульные побочные эффекты не должны быть
  источником деклараций.
- **OpenAPI документ опционален**: при отсутствии `openApi` или
  `openApi: false` документ не формируется, `TrieRouterOpenApi` не
  регистрируется, `/openapi.json` не создаётся и `build()` не обращается к
  `OADocumentBuilder`. При `openApi: true` документ доступен по
  `/openapi.json`; объект `{info?, path?}` переопределяет адрес документа
  (`path` абсолютный, начинается с `/`, `basePath` к нему не применяется).
  Валидация запросов при этом всегда включена: `TrieRouterJsonSchema`
  регистрируется в конструкторе, `build()` вызывает `defineSchema` и
  выполняет JSON-разбор `query` независимо от `openApi`.
- **`filter`/`where` валидируются только `TrieRouterJsonSchema`**: handler-ы
  встроенных операций не вызывают `*ClauseTool` и не проверяют
  `filter`/`where`. JSON-разбор `query` выполняется всегда, поэтому в
  handler приходит уже разобранное значение; `Repository.find`/memory-адаптер
  тип `filter` централизованно не проверяют (не-объектная строка может быть
  проигнорирована). Ошибка аргументов репозитория — `InvalidArgumentError`
  без `statusCode` (`500`), а не `400`; гарантированный `400` по
  невалидному `filter`/`where` даёт валидация `TrieRouterJsonSchema`.
- **Модель не публикует маршруты сама по себе**: модель без
  `defineResource` не создаёт HTTP-маршрутов, но её проекции (OpenAPI-
  компоненты при включённом `openApi` и именованные JSON Schema) строятся
  для всех объявленных моделей, включая data-only (без
  `datasource`). `defineResource` нужен только для публикации маршрутов.
  Ресурс с `model` без `expose` публикует все семь встроенных операций и
  все объявленные `operations`, включая `deleteById`/`replaceById`; массив
  `expose` ограничивает набор, а `expose: []` оставляет модель без
  маршрутов (проекции остаются). Ресурс без `model` содержит только свои
  `operations` и собственных компонентов не создаёт.
- **`hidden`/`readOnly` не наследуются через `base` (MVP)**: списки
  действуют только на модели, где объявлены; наследник повторяет нужные
  имена у себя. Проверка имён идёт в `build()` по эффективному набору
  свойств (с учётом `base`), поэтому скрыть унаследованное свойство можно
  явно. Метаданные хранятся в `ModelMetaRegistry` отдельно от
  `js-repository`; объединение по `base` можно добавить позже без изменения
  контракта. Сами списки вырезаются из определения перед
  `DatabaseSchema.defineModel` — это внутренняя деталь пакета.
- **Ссылки на data-only модель разрешены**: `body`/`query`/`returns`/
  `{model}`/`itemModel` любой операции и свойства другой модели могут
  указывать на любую модель реестра, включая data-only (без `datasource`) и
  модель без ресурса; её проекции строятся при `build()` для всех
  объявленных моделей, независимо от ссылок. Порядок объявления не важен;
  модель, не объявленная нигде, — `InvalidArgumentError` при `build()`.
  `hidden`/`readOnly` у data-only модели задаются в `defineModel` (п. 6):
  если они не заданы, `returns` отдаёт все свойства, а `body`/`query`
  исключают только PK.
- **Имя модели с суффиксом `Partial`** конфликтует с частичной проекцией
  (`user` + `userPartial` → общий компонент `userPartialInput`):
  `InvalidArgumentError` при `build()` до регистрации компонентов;
  разрешение `Partial`-ссылок фиксируется в `build()`.
- **Внешний `TrieRouter` не принимается**: опции `router` нет, `Application`
  всегда создаёт собственный роутер и владеет сервис-контейнером;
  публичного доступа к роутеру нет (п. 5), поэтому все маршруты проходят
  через декларативный план `build()` (дубликаты, компоненты, схемы).
- Даты — строки, в схеме `{type: 'string'}`.
- `any` (схема `{}`) даёт пустой пример (`examples: ['']`) и в `query` не
  разбирается как JSON: значение остаётся строкой.
- `hidden ∩ readOnly` — свойство недоступно и на чтение, и на запись.
- **Подмена встроенных операций по имени**: если ключ `operations`
  совпадает с именем встроенной операции, она полностью заменяется
  пользовательской без наследования. Пользовательская операция не наследует
  маппинг `404`, статусы, схемы, документацию и хуки встроенной операции —
  всё это нужно объявить самой. Логика встроенной операции доступна явно
  через публичный `operations` (`operations.create(ctx)` и т. п.); handler
  самодостаточен в части модели/репозитория/`404`: модель он получает из
  `ctx.meta.resource.model`, репозиторий — из контейнера. `meta.resource`
  (`{model, path}`) выставляется для всех маршрутов ресурса; `filter`/`where`
  handler не валидирует. Если имя не попало в `expose`, не публикуется ни
  встроенная, ни пользовательская операция; совпадение `method` +
  нормализованного полного пути у маршрутов с разными именами — ошибка в
  плане `build()`.
- **Дубликаты маршрутов и `js-trie-router`**: `RouteRegistry.defineRoute`
  вызывает `PathTrie.add` с ключом `method + '/' + path`; при повторном пути
  с другим значением `PathTrie` бросает `Errorf('The duplicate path ... has a
  different value.')`. Это происходит уже при регистрации, после
  компонентов и схем, поэтому `build()` проверяет дубликаты в плане до
  мутаций, а роутер остаётся страховкой; это касается и маршрутов ресурсов
  без модели.
- **Хуки — только `js-trie-router`**: глобальные `preHandler`/`postHandler`
  из опций `Application` регистрируются через `router.addHook` и действуют
  на все маршруты; локальные хуки операции передаются в `RouteDefinition`.
  Внутренние локальные хуки пакета (`removeReadOnly` в `preHandler`,
  `stripHidden` в `postHandler`) — такие же локальные хуки `RouteDefinition`,
  без отдельного API; `stripHidden` выполняется после локальных `postHandler`
  операции. Своей семантики наследования хуков нет; порядок и short-circuit
  — по `js-trie-router` (п. 10).
- Встроенные операции экспортируются как `operations` и доступны в ресурсе с
  `model`; в ресурсе без модели вызов встроенной операции — ошибка (нет
  модели и репозитория). В пользовательской операции доступны и
  `operations.<name>(ctx)`, и `app.getRepository(...)`.
- Пользовательские операции поддерживают query-объекты и массивы, включая
  ссылки на модели в `query`: на проводе это JSON-строка, в OpenAPI —
  `content: {'application/json': {schema}}`; `Partial` в `query` запрещён.
  Вложенные body-схемы с `relations` не поддерживаются. Успешный статус
  задаётся полем `status` (`200–299`), а без него фактический ответ — `200`
  с телом или `204` без тела, при этом OpenAPI документирует `200` (для
  `204` укажите `status: 204`).
- `filter`/`where` передаются только JSON-строкой; bracket-синтаксис
  `filter[where][id]` и повторяющиеся ключи не поддерживаются (штатный
  `RequestQueryParser` вернул бы плоские ключи, для него нужен отдельный
  парсер). Это же правило действует для любого query-поля типа
  `object`/`array`: одна JSON-строка; в OpenAPI —
  `content['application/json'].schema`.
- Swagger UI, валидация ответов и авторизация в пакет не входят
  (авторизация — через локальные или глобальные `preHandler`).
- До релиза `ResourceSchemaGenerator` использует приватные
  `_mapPropertyToSchema` и `_validateProperty` соседних пакетов; это
  временный компромисс, а не публичный контракт — перед релизом нужны
  публичные методы в `js-repository-json-schema` и `js-repository` (п. 10,
  п. 15).

## 15. План реализации

| Фаза | Содержание |
|---|---|
| 1 | `package.json` с `@e22m4u/js-autoload`, каркас `Application` (wiring, `defineDatasource`/`defineModel`/`defineResource`, асинхронный `build()` с внутренней автозагрузкой, `handleRequest`, `getRepository`), `hidden`/`readOnly` в `defineModel` через `ModelMetaRegistry` (без наследования `base`), `src/utils/pluralize.js` с тестами (локальная копия, без npm-зависимости) и `defineResource` с необязательной моделью, путём по умолчанию `'/' + pluralize(model)` и локальной проверкой `path`/`expose`/`operations`, `openApi` по умолчанию выключен (маршрут документа только при включённой опции, путь из `openApi.path`), встроенные `find`/`findById`/`create`, проекции через `JsonSchemaGenerator.genSchema`, общий хелпер query-параметра (скаляр → `schema`, object/array → `content['application/json'].schema`) |
| 2 | `patchById`/`replaceById`/`deleteById`, `filter` как JSON-строка в `meta.jsonSchema.query` (разбор и валидация через `TrieRouterJsonSchema`, без проверки в handler-ах), маппинг `404`, рантайм `hidden`/`readOnly` (компоненты, output/input, включая JSON-разобранные query-объекты), проверка имён `hidden`/`readOnly` в `build()` по эффективному набору свойств |
| 3 | `src/operations` как публичный экспорт `operations` (handler-ы самодостаточны в части модели/репозитория/`404`: `meta.resource = {model, path}` для всех маршрутов ресурса; `filter`/`where` не проверяют), `ResourceRegistry`, локальные ошибки `expose`/`operations`, локальные `preHandler`/`postHandler` операции в `RouteDefinition`, внутренние локальные хуки `removeReadOnly`/`stripHidden`, глобальные `preHandler`/`postHandler` через `TrieRouter.addHook`, операция `count` (`where` → `{count: number}`) |
| 4 | `operations` ресурса: валидатор декларации (`params`/`query`/`body`/`returns`/`status`/`preHandler`/`postHandler`), `expose` по умолчанию «все допустимые операции», подмена встроенных операций по имени (явный вызов `operations.<name>(ctx)`), ресурс без модели (немодельные операции), query-объекты/массивы и ссылки на модели в `query` (JSON-строка, OpenAPI `content['application/json']`, `Partial` запрещён), проверка дубликатов `method` + нормализованного полного пути в плане `build()` до мутаций (`js-trie-router` — страховка), `ResourceSchemaGenerator`, регистрация проекций всех объявленных моделей (включая data-only) в `build()` — OpenAPI-компоненты при включённом `openApi`, именованные JSON Schema через `TrieRouterJsonSchema.defineSchema` — без замыкания ссылок, компиляция в `meta`, примеры в OpenAPI; тесты на путь документа и отключённый `openApi` |
| 5 | `README.md` по этому документу, `.d.ts`, пример запуска на `localhost:3000` с `await app.build()`, `autoload` и `http.createServer(app.handleRequest)`; примеры импорта `operations` и локальных/глобальных хуков |
| 6 | Перед релизом: публичные методы генерации схемы из карты свойств в `js-repository-json-schema` и валидации карты свойств в `js-repository`, перевод `js-backend` с приватных `_mapPropertyToSchema`/`_validateProperty` |

## 16. Зафиксированные решения

1. `openApi` по умолчанию выключен: без опции документ не формируется,
   `TrieRouterOpenApi` не регистрируется и `/openapi.json` не создаётся.
   `openApi: true` включает документ по `/openapi.json`; `{info?, path?}`
   переопределяет путь (абсолютный, с ведущим `/`, `basePath` не
   применяется). Маршрут самого документа объявляется с `meta.openApi:
   false`, чтобы не попасть в свой документ; `meta.openApi` — метаданные
   маршрута для `TrieRouterOpenApi` (`OAOperationObject | boolean`), а не
   настройка `Application`.
2. Карта `methods` не вводится: `expose` + `operations` с подменой
   встроенной операции по имени, статус — полем `status` операции;
   неизвестное имя в `expose` — `InvalidArgumentError` локально при
   `defineResource`.
3. Предварительная проверка дубликатов `method` + нормализованного полного
   пути остаётся в плане `build()` до мутаций; `js-trie-router` — страховка.
4. Фасад называется `Application` (`ApplicationOptions`), без алиаса
   `Backend`; в примерах используется `app`.
5. `defineModel` описывает данные и политики полей (`hidden`/`readOnly`);
   `defineResource` описывает REST-конфигурацию и может не указывать `model`.
   Модель без `datasource` — data-only: нет репозитория и встроенных
   операций; модель без `defineResource` не публикует маршруты, но может
   иметь репозиторий. Проекции (OpenAPI-компоненты при включённом `openApi`
   и именованные JSON Schema) строятся для всех
   объявленных моделей, включая data-only; замыкание ссылок не
   используется. Ресурс без модели содержит только непустой `operations`,
   требует `path`, не имеет встроенных операций и собственных компонентов.
   `expose` по умолчанию — все допустимые операции ресурса; `[]` — ни одной;
   `'*'` нет.
6. Наследование `hidden`/`readOnly` через `base` отложено на MVP; имена
   проверяются в `build()` по эффективному набору свойств (с учётом `base`),
   сами списки действуют только на объявившей модели.
7. Единый асинхронный `build()` с внутренней автозагрузкой через
   `@e22m4u/js-autoload`; каталоги `datasources`, `models`, `resources`,
   `routes` в фиксированном порядке; файлы получают единственный аргумент
   `app` — фасад приложения. Публичного `load()` нет;
   `define*` после запуска `build()` — ошибка; `handleRequest` до завершения
   `build()` — ошибка конфигурации.
8. Термины `resources`/`defineResource` сохранены; `collections` не
   используется. В документации различаются datasource (источник данных) и
   resource (REST-ресурс).
9. `defineRoute` — декларативный метод `Application` для пользовательских
   маршрутов: только `method`, `path`, `params?`, `query?`, `body?`,
   `handler` (без `returns`/`status`/хуков и без OpenAPI), общий план
   `build()` с проверкой дубликатов до мутаций, `readOnly` удаляется,
   `basePath` не применяется. Немодельные эндпоинты по-прежнему могут
   объявляться ресурсом без модели (п. 11).
10. Публичного `getRouter()` нет: роутер остаётся внутренним, а маршруты
    объявляются только декларативно и входят в общий план `build()`.
    Подмена конструктора репозитория (`setRepositoryCtor`) в публичный
    контракт не входит.
11. Query-поля типа `object`/`array` (включая массивы объектов и ссылки на
    модели) передаются одной JSON-строкой; в `meta.jsonSchema.query` они
    остаются `object`/`array`/`$ref`, а в OpenAPI документируются через
    `content: {'application/json': {schema}}` без `schema` на уровне
    Parameter Object, `style`/`explode` и примеров на уровне media type.
    Bracket-синтаксис и повторяющиеся ключи не поддерживаются. Ссылки в
    `query` используют input-проекцию `userInput`, `Partial` в `query`
    запрещён, `any` не разбирается как JSON.
12. `js-backend` не импортирует AJV и не управляет его инстансами напрямую:
    именованные схемы регистрируются только через
    `TrieRouterJsonSchema.defineSchema`, а JSON-разбор query выполняет
    `parseJsonParameters` этого сервиса.
13. Встроенные операции экспортируются из корня пакета как `operations`
    (`find`, `findById`, `count`, `create`, `patchById`, `replaceById`,
    `deleteById`). Наследования от встроенной операции нет: пользовательская
    операция полностью заменяет её декларацией; handler встроенной операции
    можно вызвать явно (`operations.create(ctx)`), он самодостаточен в части
    модели/репозитория/`404`: модель получает из `ctx.meta.resource.model`,
    репозиторий — из контейнера. `meta.resource` — внутренний plain-объект
    `{model, path}` (без функций и живых объектов), выставляемый для всех
    маршрутов ресурса; у ресурса без модели `model` отсутствует. `filter`/`where`
    handler не проверяет — это делает `TrieRouterJsonSchema` по
    `meta.jsonSchema.query`.
14. Хуки делегированы `js-trie-router`: глобальные `preHandler`/`postHandler`
    из опций `Application` регистрируются через `router.addHook` и
    действуют на все маршруты; локальные хуки операции передаются в
    `RouteDefinition`; внутренние локальные хуки пакета (`removeReadOnly` в
    `preHandler`, `stripHidden` в `postHandler`) — такие же локальные хуки
    маршрута (`removeReadOnly` — первый среди локальных `preHandler`,
    `stripHidden` — последний среди локальных `postHandler`). Отдельного
    наследования или своей семантики хуков нет.
15. Опции `router` нет: `Application` всегда создаёт собственный
    `TrieRouter` и владеет контейнером; публичного доступа к роутеру нет.
16. `defineResource.path` при наличии `model` необязателен и по умолчанию
    равен `'/' + pluralize(model)`; без `model` обязателен. `pluralize` —
    внутренний хелпер `src/utils/pluralize.js` (копия функции из
    `js-repository-mongodb-adapter`, с тестами), без внешней зависимости;
    путь всегда начинается с `/`.
17. `filter`/`where` встроенных операций валидируются только
    `TrieRouterJsonSchema` (JSON-разбор + AJV → `400`); handler-ы не вызывают
    `*ClauseTool`; memory-адаптер может проигнорировать не-объектный
    `filter`.
18. Валидация запросов всегда включена: опции `validation` нет,
    `TrieRouterJsonSchema` регистрируется в конструкторе, `meta.jsonSchema`
    и именованные JSON Schema формируются в `build()` безусловно. Отказ от
    проверки возможен только на уровне декларации пользовательской
    операции: не объявлять `query`/`body` или использовать тип `any`.

