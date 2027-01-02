# Дизайн `@e22m4u/js-backend`

Документ описывает внутреннее устройство пакета, ограничения и принятые
архитектурные решения. Публичный контракт (методы, опции, примеры и
справочник API) ведётся в [README.md](./README.md) и здесь не дублируется.

Статус: архитектура реализована и опубликована (0.0.1-0.0.3). Открытые
вопросы перечислены в разделе 4.

## 1. Внутренняя архитектура

### Соглашения об именовании модулей

Имя JS-модуля соответствует имени экспортируемой сущности в kebab-case:
`application.js` экспортирует класс `Application`, `resource-registry.js` -
`ResourceRegistry`, `normalize-resource-definition.js` - функцию
`normalizeResourceDefinition`. Если модуль экспортирует несколько сущностей,
его имя отражает, что именно там находится: `openapi-helpers.js` - набор
функций-хелперов OpenAPI, `operation-reference-helpers.js` - хелперы ссылок на
модели, `operation-declaration-constants.js` - константы декларации операции.
Неинформативные имена (`helpers.js`, `utils.js`, `misc.js`) не используются;
исключение - barrel-файлы `index.js`.

Правило действует по умолчанию, а не буквально: имя файла - kebab-case
основной сущности или темы модуля. `find.js` экспортирует handler `find` и
фабрику декларации `findOperation`, `filter-clause.js` - модель
`filterClauseModel`, `autoload.js` - `loadAutoload` вместе с
`AUTOLOAD_SUBDIRS` и `validateAutoloadOption`. Имя модуля описывает роль, а
не совпадает с именем класса, у `schema-generator.js`
(`ResourceSchemaGenerator`); `application-helpers/*.js` и `utils/*.js` -
наборы однотипных функций (`createOpenApiSchemaCopy`,
`normalizeResourceDefinition`, `buildQueryParameter`).

### Тесты

Тесты модуля находятся рядом с ним в файле `<module>.spec.js` и не разносятся
по отдельным тематическим файлам: все тесты `application.js` размещаются в
`application.spec.js` (а не в `application-routes.spec.js`,
`application-openapi.spec.js` и т.п.). Вспомогательные функции, нужные только
тестам (`withServer`, `createBasicUserApp`), объявляются в самом `*.spec.js`,
а не выносятся в отдельные файлы вроде `application-test-helpers.js`.

### Документация (в т.ч. README.md)

Документация ведется в техническом стиле, а не как диалог с читателем.

1. Обращаться к читателю нельзя. Ни в README.md ни в комментариях в коде.
2. Спецсимволы в прозе (тире, дефис, двоеточие, точка с запятой, многоточие,
   стрелка) избегаются, а вместо них используются запятая, скобки или
   перестройка фразы. Исключение составляют код, блоки кода, пути, имена файлов,
   таблицы, списки, и другие структуры, где символ является частью синтаксиса
   или разделителем.
3. Максимальная ширина строки 80 символов.

Правила применяются к новому и изменяемому тексту, а существующие
разделы приводятся в соответствие по мере правок.

### Карта файлов

```
README.md                     // публичная документация: API, опции, примеры, ограничения
DESIGN.md                     // этот документ: архитектура, ограничения, решения
package.json                  // type: module, exports, bin (js-backend)
build-cjs.js                  // сборка dist/cjs/index.cjs через esbuild
src/index.js                  // публичный экспорт (Application, operations, ...)
src/index.d.ts                // barrel типов: реэкспорт публичного API и js-repository
src/types.d.ts                // общие публичные типы (ModelDefinition, ResourceDefinition, ...)
src/application.js            // фасад: wiring, декларации, build, handleRequest, планирование маршрутов
src/application.d.ts          // Application, ApplicationOptions
src/application-hook-registry.js // реестр lifecycle-хуков (afterBuild); типы - application-hook-registry.d.ts
src/application-helpers/*.js  // чистые хелперы фасада: опции, OpenAPI, ссылки на модели, PK, нормализация ресурса
src/autoload.js               // внутренний загрузчик: boot → datasources → models → resources → routes (+ modules/<name>/*.<суффикс>.js)
src/resource-registry.js      // модельные и немодельные ресурсы (типы - resource-registry.d.ts)
src/model-meta-registry.js    // hidden/readOnly по имени модели (типы - model-meta-registry.d.ts)
src/schema-generator.js       // ResourceSchemaGenerator (подкласс JsonSchemaGenerator)
src/models/*.js               // встроенные data-only модели filterClause и whereClause (index.js - builtInModels)
src/operation-helpers/*.js    // функции операций: файл = функция (валидация, схемы, хуки, status)
src/operations/index.js       // публичная карта обработчиков (экспортируется как operations)
src/operations/index.d.ts     // BuiltInOperations и тип константы operations
src/operations/built-in-operations.js // внутренние фабрики деклараций встроенных операций
src/operations/*.js           // handler + фабрика декларации; без проверки filter/where
src/utils/build-empty-example.js
src/utils/build-query-parameter.js
src/utils/apply-base-path.js
src/utils/is-plain-object.js
src/utils/pluralize.js        // внутренний хелпер: копия функции из js-repository-mongodb-adapter
src/utils/validate-hooks-option.js
src/utils/validate-openapi-option.js
src/utils/validate-path-option.js
src/utils/validate-static-route-declaration.js // белый список опций статического маршрута
src/errors/not-found-error.js
src/errors/not-found-error.d.ts
src/cli.js                    // бинарь js-backend (package.json → bin)
src/cli/run-cli.js            // команда create: версия пакета, разбор флагов, запуск установки
src/cli/parse-args.js         // разбор аргументов (node:util parseArgs) и текст справки
src/cli/prompt-template.js    // интерактивный выбор шаблона проекта
src/cli/create-project.js     // копирование шаблона, подстановка {{projectName}}/{{backendVersion}}
templates/*                   // шаблоны проектов: hello-world, base-api-server, rbac-api-server
src/**/*.spec.js              // <module>.spec.js рядом с тестируемым модулем
```

### Декларации (`define*`)

Декларации (без генерации схем и маршрутов):

1. `defineDatasource(def)` → `DatabaseSchema.defineDatasource(def)`.
2. `defineModel(def)`:
   - `const {hidden: hiddenDef, readOnly: readOnlyDef, ...modelDef} = def`;
   - проверка формы `hidden`/`readOnly` (массивы уникальных непустых строк),
     затем `DatabaseSchema.defineModel(modelDef)` - репозиторий получает
     определение без этих ключей;
   - снимок `hiddenDef`/`readOnlyDef` сохраняется в `ModelMetaRegistry` по
     имени модели; наследование через `base` в MVP не объединяется;
   - модель может ссылаться на ещё не объявленные модели; компоненты,
     схемы и маршруты не создаются.
3. `defineResource(def)`:
   - ключи декларации проверяются по `RESOURCE_OPTION_NAMES` (решение 23);
   - `model` необязателен; при наличии проверяется тип и отсутствие уже
     объявленного ресурса для этой модели;
   - `path` нормализуется (`'/' + pluralize(model)` при наличии модели,
     иначе обязателен) и проверяется локально;
   - `operations` при необходимости проверяется локально вместе с `expose`
     (допустимые имена: семь встроенных + ключи `operations` при
     наличии `model`, только ключи `operations` без `model`; ключи
     операции - по `OPERATION_OPTION_NAMES`, у операций проверяются и
     локальные `preHandler`/`postHandler`);
   - ресурс без `model` требует непустой `operations`;
   - снимок ресурса (`cloneDeep`) сохраняется в `ResourceRegistry`:
     модельные - по имени модели, немодельные - отдельным списком;
   - ссылки на модели и дубликаты маршрутов не проверяются, они входят в
     план `build()`.
4. Загрузка `autoload` - не отдельный публичный метод, а первый шаг
   `build()`: для каждого каталога (`boot`, `datasources`, `models`,
   `resources`, `routes` по порядку) вызывается `invokeFromDir(dir, app)` с
   фасадом приложения (`define*`, `addHook`, `getRepository` и методы
   сервис-локатора). В каждой фазе после линейного каталога загружаются
   декларации модулей (`modules/<name>/*.<суффикс>.js`) вызовом
   `invokeFromDir({dirPath, filter}, app)` (решение 25). Функции из файлов
   объявляют источники, модели,
   ресурсы и маршруты через приватный механизм (внешние вызовы `define*` во
   время сборки запрещены). Каталог `boot` выполняется до деклараций и
   предназначен для императивной подготовки (конфигурация, логгер, SDK).
5. `defineStaticRoute(def)` - проверяет ключи декларации
   (`validateStaticRouteDeclaration`, решение 23), сразу вызывает
   `HttpStaticRouter.defineRoute(def)` и возвращает `this`; декларация не
   сохраняется в `Application` и не попадает в план `build()`. Валидация
   типов и сопоставление - в `HttpStaticRouter`; публичный вызов проверяет
   `_assertConfigMutable()`, фасад автозагрузки использует приватный
   `_defineStaticRoute`.

### Сборка `build()`

`build()` - асинхронная сборка (`Promise<this>`; повторный вызов после
успеха возвращает `Promise<this>` с тем же `this`, параллельные вызовы
разделяют один внутренний промис):

1. Если задан `autoload`, загрузить каталоги в порядке `boot` →
   `datasources` → `models` → `resources` → `routes`; при строковом
   значении корневой каталог должен существовать, отсутствующие стандартные
   подпапки пропускаются; при явном
   объекте отсутствие указанного каталога - ошибка. В каждой фазе после
   линейного каталога загружаются декларации модулей в алфавитно-числовом
   порядке имен модулей (решение 25); `modules` при строковом `autoload`
   подхватывается, если каталог существует, а явный `autoload.modules`
   проверяется как остальные ключи. На время сборки
   выставляется `_building`; ошибка загрузки пробрасывается, `_building`
   сбрасывается, `_built` не выставляется.
2. После загрузки - проверка межмодельных и глобальных условий (локальные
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
   операций ресурса: отсутствие `expose` - все допустимые операции
   (встроенные + ключи `operations` для ресурса с `model`; только
   `operations` для ресурса без модели); массив - только перечисленные;
   `[]` - пусто. Для каждого имени выбирается пользовательская операция из
   `operations`, если ключ совпадает с именем (полная замена встроенной,
   без наследования), иначе встроенная (только у ресурса с `model`).
   Декларация встроенной операции собирается внутренней фабрикой из
   `src/operations/built-in-operations.js` (method/path/status, params, query
   со ссылками на `filterClause`/`whereClause`, body, returns, handler) и
   проходит тот же общий планировщик `_planOperation` и
   `compileOperationSchemas`, что и пользовательская операция; отдельной
   генерации схем для встроенных операций нет. Для каждого маршрута план
   хранит `meta.resource = {model, path}` (выставляется и для встроенных,
   и для пользовательских маршрутов ресурса; у ресурса без модели `model`
   отсутствует), локальные `preHandler`/`postHandler` операции и внутренние
   локальные хуки `removeReadOnly`/`stripHidden`; handler встроенной
   операции самодостаточен в части модели/репозитория/`404` (без проверки
   `filter`/`where`). Ресурс без модели собственных компонентов не создаёт.
   Для каждого query-параметра план хранит `meta.jsonSchema.query` и
   OpenAPI-форму: скаляр → `schema`,
   `object`/`array`/`$ref` → `content['application/json'].schema`.
   Отдельно в план попадают декларации `defineRoute`: путь абсолютный (без
   `basePath`), `meta.resource` не задаётся, `meta.jsonSchema` строится
   общим `compileOperationSchemas` (включая ссылки на модели), подключается
   только `removeReadOnly`; `meta.openApi` генерируется тем же
   `_createOperationOpenApi` (без `tags`) и только при заданной опции
   `openApi` (решение 22). До мутаций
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
   разворачивает `$ref`. Затем `router.defineRoute` для всех маршрутов -
   `TrieRouterJsonSchema` компилирует валидаторы здесь, до старта сервера.
6. Флаг `_built = true`, затем последовательный `await` хуков
   `ApplicationHookType.AFTER_BUILD` с передачей `app`; после хуков
   сбрасывается `_building`, и `build()` возвращает `this`. Ошибка хука
   пробрасывается из `build()`, при этом `_building`, `_built` и
   `_buildPromise` сбрасываются, поэтому приложение не считается собранным.
   Хуки выполняются один раз при успешной сборке; повторный `build()`
   повторно их не запускает.
7. После успешной сборки `handleRequest` сначала вызывает
   `HttpStaticRouter.handleRequest`, а при `false` делегирует в `TrieRouter`
   без генерации/компиляции; внешние `define*` (включая
   `defineStaticRoute`) выбрасывают `InvalidArgumentError`.

### Реестры, метаданные и зависимости

`ResourceRegistry` хранит модельные ресурсы в карте по имени модели
(карту используют handler-ы встроенных операций и `getRepository`), а
немодельные - списком. `meta.resource` - внутренний plain-объект
`{model, path}`: он выставляется для всех маршрутов ресурса (встроенных и
пользовательских), поэтому handler встроенной операции можно явно вызвать
из пользовательской (`operations.create(ctx)`), взяв модель из
`ctx.meta.resource.model` и репозиторий из контейнера. Объект остаётся
`cloneDeep`-безопасным (только сериализуемые данные, без функций и живых
объектов). `src/operations/index.js` экспортируется из корня пакета как
`operations`; отдельные файлы `src/operations/*.js` и
`src/operations/built-in-operations.js` остаются внутренними.
`operations` ресурса - публичная карта пользовательских операций, с этим
модулем не связанная. В пользовательской операции доступны и
`operations.<name>(ctx)`, и `app.getRepository(...)`.

`Application` в конструкторе регистрирует глобальные `preHandler`/
`postHandler` через `TrieRouter.addHook` с типами
`RouterHookType.PRE_HANDLER`/`POST_HANDLER`; lifecycle-хуки хранит
`ApplicationHookRegistry` (сервис, разрешается через `getService`), а
`app.addHook` выбирает реестр по типу и запрещает добавлять lifecycle-хуки
после завершения `build()`. При сборке маршрута
`operation-helpers` (файл = функция) компилирует схемы и локальные хуки
операции для `RouteDefinition` и добавляет внутренние локальные хуки
маршрута `removeReadOnly`/`stripHidden` в его `preHandler`/`postHandler`
(обычные хуки `js-trie-router`, не отдельный API). Чистые преобразования
опций, OpenAPI-схем, ссылок на модели, первичных ключей и нормализации
ресурса вынесены в `src/application-helpers/*.js`; `application.js`
остаётся оркестратором деклараций, сборки и планирования маршрутов.
`ModelMetaRegistry` хранит `hidden`/`readOnly` отдельно от
`js-repository`, чтобы позднее добавить объединение по `base`.

Зависимости: `js-service`, `js-trie-router`, `js-http-static-router`,
`js-trie-router-json-schema`,
`js-trie-router-openapi`, `js-repository`, `js-repository-json-schema`,
`js-autoload` (`js-openapi` - транзитивно, напрямую нужен только для типов
и `OADocumentBuilder`, который доступен через контейнер приложения при
включённом `openApi`). `js-backend` не импортирует `ajv` и не работает
с AJV-инстансами напрямую: регистрация именованных схем идёт только через
`TrieRouterJsonSchema.defineSchema`, а разбор JSON query - через
`parseJsonParameters` этого сервиса. `pluralize` не является внешней
зависимостью: `src/utils/pluralize.js` - внутренняя копия функции из
`@e22m4u/js-repository-mongodb-adapter` с собственными тестами; пакет не
импортирует адаптер и не добавляет npm-зависимостей.

### Компиляция операций

```
params/query/body → JSON Schema (общий маппинг описаний свойств репозитория)
                 ├→ meta.jsonSchema.params/query/body
                 │    → parseJsonParameters + AJV: разбор JSON, валидация, приведение типов
                 ├→ meta.openApi.parameters/requestBody → документация + примеры
                 │    query: скаляр → parameters[].schema
                 │    query: object/array/$ref → parameters[].content['application/json'].schema
                 │    body → requestBody.content['application/json'].schema
status           → ключ meta.openApi.responses (по умолчанию 200)
returns          → $ref на зарегистрированный компонент → content ответа
```

Проекция ссылки выбирается по месту объявления, а не по форме ссылки:
`body`/`query` дают input-проекцию (`userInput`, а в `body` с суффиксом
`Partial` - `userPartialInput`), `returns` - полную модель (`user`).
В `meta.jsonSchema` ссылки записываются без пути компонентов
(`{$ref: 'userInput'}`), в `meta.openApi` - с полным путём
(`{$ref: '#/components/schemas/userInput'}`); у query-объектов и массивов
они лежат внутри `content['application/json'].schema`.

Пример внутреннего результата для операции активации:

```js
meta.jsonSchema = {
  params: {type: 'object', properties: {id: {type: 'number'}}, required: ['id']},
  body: {type: 'object', properties: {reason: {type: 'string'}},
         required: ['reason']},
};
meta.openApi = {
  tags: ['user'],
  summary: 'POST /users/:id/activate',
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

Поле `openApi` декларации накладывается на сгенерированный `meta.openApi`
поверхностно (`applyOpenApiOperationOverride` в `openapi-helpers.js`):
отсутствие поля или `true` - сгенерированное описание без изменений,
`false` - `meta.openApi` не выставляется и операция не попадает в документ,
объект - `{...generated, ...cloneDeep(user)}` (приоритет у пользователя,
верхнеуровневые поля заменяются целиком). Примеры
(`applyOpenApiOperationExamples`) проставляются до наложения, поэтому схемы
из пользовательского объекта не изменяются (решение 22).

Генерация схем не дублирует соседние пакеты:

- `ResourceSchemaGenerator extends JsonSchemaGenerator` с методом
  `genSchemaFromProperties(propertiesDef)` - перебор описания свойств и
  вызов `_mapPropertyToSchema` (типы, `itemType`/`itemModel`, `default`,
  `$ref` через `refFactory`), сбор `required`;
- валидация описания свойств операции - `_validateProperty` того же
  `PropertiesDefinitionValidator` (те же правила и тексты ошибок), **без**
  `PrimaryKeysDefinitionValidator`: тот требует явный `primaryKey`, если в
  описании есть свойство `id`, а `params: {id: DataType.NUMBER}` - частый
  случай;
- общий хелпер OpenAPI query-параметра `buildQueryParameter`
  (`src/utils/build-query-parameter.js`): скаляр → `schema`,
  `object`/`array`/`$ref` → `content['application/json'].schema`; его
  используют и `filter`/`where` встроенных операций, и пользовательские
  `query` (встроенные операции проходят через тот же общий
  `compileOperationSchemas`);
- `buildEmptyExample` проставляет `examples` в OpenAPI-копии схем, включая
  вложенный `schema` внутри `content['application/json']`;
- компоненты/проекции всех объявленных моделей (включая data-only)
  регистрируются в `build()` до определения маршрутов, а базовые JSON Schema
  - через `TrieRouterJsonSchema.defineSchema` (не напрямую в AJV).

Открытый вопрос по приватным `_mapPropertyToSchema`/`_validateProperty` -
в разделе 4.

### CLI и шаблоны

`src/cli.js` - точка входа бинаря `js-backend` (`package.json` → `bin`): она
вызывает `runCli` из `src/cli/run-cli.js` с единственной командой
`create <directory>`. Аргументы разбирает `parse-args.js` (`node:util`
`parseArgs`), шаблон в интерактивном терминале выбирает `prompt-template.js`,
копирование файлов шаблона и подстановку `{{projectName}}` /
`{{backendVersion}}` выполняет `create-project.js`; версия берётся из
`package.json` пакета. Установку зависимостей созданного проекта запускает
внешний пакетный менеджер (определяется по `npm_config_user_agent`), флаг
`--no-install` её пропускает.

Шаблоны лежат в `templates/<name>` (`hello-world`, `base-api-server`,
`rbac-api-server`), попадают в npm-тарбол (`files: templates/`) и в рантайме
пакета не импортируются - их использует только CLI. CLI не импортирует
рантайм-модули `js-backend` и зависит только от `node:*`.

## 2. Ограничения и подводные камни

- **Нет удаления маршрутов в рантайме** (решение 7): конфигурация ресурса
  фиксируется в `defineResource`, а вся конфигурация - в `build()`; после
  запуска `build()` вызовы `defineDatasource`/`defineModel`/`defineResource`/
  `defineRoute`/`defineStaticRoute` выбрасывают `InvalidArgumentError`.
- **Lifecycle-хуки только `afterBuild`**: хук получает уже собранный
  `Application` и регистрируется до завершения `build()` (в том числе из
  `boot`); после завершения `build()` регистрация lifecycle-хука выбрасывает
  `InvalidArgumentError`. `beforeBuild` намеренно не вводится: `boot`
  загружается внутри `build()`, а модели и репозитории к этому моменту ещё не
  объявлены.
- **`build()` асинхронный и до старта сервера**: `define*` → `await
  app.build()` → `http.createServer(app.handleRequest)`; `build()`
  идемпотентен и возвращает `Promise<this>`. `handleRequest` до завершения
  `build()` отдаёт быструю ошибку конфигурации; на первом запросе после
  `build()` генерации и компиляции схем нет.
- **Статические маршруты - часть `routes`, но не часть плана `build()`**:
  они объявляются через `app.defineStaticRoute({urlPath, fsPath})` в файлах
  каталога `routes` (например, `routes/docs.js`), а не отдельным сервером
  или обвязкой `handleRequest` в `index.js`. `Application` принимает
  `staticBaseDir` (передаётся в `HttpStaticRouter` как `baseDir`), не хранит
  декларации и не дублирует валидацию. `handleRequest` пробует
  `HttpStaticRouter` до `TrieRouter`; к статическим маршрутам не применяются
  `basePath`, OpenAPI и хуки, а конфликты с `TrieRouter` не проверяются в
  плане `build()` (при отсутствии файла запрос уходит в `TrieRouter`).
  CORS хуком не является: он включается опцией `cors` и применяется
  методом `applyCors` в `Application.handleRequest` до `HttpStaticRouter`
  (решение 24).
- **Автозагрузка - это `@e22m4u/js-autoload`**: загрузка нерекурсивная,
  берутся только `.js/.mjs/.cjs`, пропускаются `*.test.js`, `*.spec.js` и
  каталоги, файлы сортируются по имени, вызываются только `export default`
  функции (классы пропускаются), ошибки не проглатываются, асинхронные
  функции ожидаются. Пути лучше передавать абсолютными; относительный путь
  зависит от `process.cwd()`. В `boot`/`datasources`/`models`/`resources`/
  `routes` default-функция получает единственный аргумент `app` - фасад
  приложения с `define*`, `addHook` и методами сервис-локатора; `boot`
  выполняется первым для императивной подготовки до
  деклараций, и во время него обычные модели и репозитории еще не
  объявлены; файлы `routes` объявляют обычные маршруты через
  `app.defineRoute` (они входят в план `build()`) и статические через
  `app.defineStaticRoute` (решение 20). Файл декларации должен вызывать
  `define*` внутри default-функции, а не на уровне модуля - Node кеширует
  загруженные модули, поэтому модульные побочные эффекты не должны быть
  источником деклараций.
- **Модульная структура - это тот же `js-autoload` с опцией `filter`**
  (версия `~0.0.5`): загрузчик модулей не дублирует импорт и вызов
  default-функций, а для каждого модуля и каждой фазы вызывает
  `invokeFromDir({dirPath, filter}, app)`, где `filter` отбирает файлы по
  суффиксу (`*.boot.js`, `*.datasource.js`, `*.model.js`, `*.resource.js`,
  `*.routes.js`). Поэтому правила обработки файлов полностью совпадают с
  линейной структурой: файл с суффиксом без default-функции молча
  пропускается (это не ошибка), подкаталоги модуля не обходятся, тесты
  отсекаются самим `js-autoload`, порядок файлов внутри фазы -
  алфавитно-числовой. Список модулей и их порядок вычисляются в
  `src/autoload.js` (readdir каталога `modules`, только каталоги,
  `localeCompare` с `{numeric: true}`), фазы выполняются снаружи, модули
  внутри.
- **OpenAPI документ опционален**: при отсутствии `openApi` или
  `openApi: false` документ не формируется, `TrieRouterOpenApi` не
  регистрируется, `/openapi.json` не создаётся и `build()` не обращается к
  `OADocumentBuilder`. При `openApi: true` документ доступен по
  `/openapi.json`; объект `{path?, ...поля OpenAPI}` переопределяет адрес
  документа (`path` абсолютный, начинается с `/`, `basePath` к нему не
  применяется) и объединяет остальные поля с корневым документом
  (`info`, `components`, `security`, `servers` и т.д.); `path` в документ
  не попадает.
  Валидация запросов при этом всегда включена: `TrieRouterJsonSchema`
  регистрируется в конструкторе, `build()` вызывает `defineSchema` и
  выполняет JSON-разбор `query` независимо от `openApi`.
- **`filter`/`where` валидируются только `TrieRouterJsonSchema`**: handler-ы
  встроенных операций не вызывают `*ClauseTool` и не проверяют
  `filter`/`where`. Схемы параметров заданы input-проекциями встроенных
  data-only моделей `filterClauseInput`/`whereClauseInput`, поэтому
  `filter` и `where` валидируются по общим правилам проекций. JSON-разбор
  `query` выполняется всегда, поэтому в handler приходит уже разобранное
  значение; `Repository.find`/memory-адаптер тип `filter` централизованно
  не проверяют (не-объектная строка может быть проигнорирована). Ошибка
  аргументов репозитория - `InvalidArgumentError` без `statusCode` (`500`),
  а не `400`; гарантированный `400` по невалидному `filter`/`where` даёт
  валидация `TrieRouterJsonSchema`.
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
  `DatabaseSchema.defineModel` - это внутренняя деталь пакета.
- **Ссылки на data-only модель разрешены**: `body`/`query`/`returns`/
  `{model}`/`itemModel` любой операции и свойства другой модели могут
  указывать на любую модель реестра, включая data-only (без `datasource`) и
  модель без ресурса; её проекции строятся при `build()` для всех
  объявленных моделей, независимо от ссылок. Порядок объявления не важен;
  модель, не объявленная нигде, - `InvalidArgumentError` при `build()`.
  `hidden`/`readOnly` у data-only модели задаются в `defineModel` (решение 5):
  если они не заданы, `returns` отдаёт все свойства, а `body`/`query`
  исключают только PK.
- **Имя модели с суффиксом `Partial`** конфликтует с частичной проекцией
  (`user` + `userPartial` → общий компонент `userPartialInput`):
  `InvalidArgumentError` при `build()` до регистрации компонентов;
  разрешение `Partial`-ссылок фиксируется в `build()`.
- **Внешний `TrieRouter` не принимается**: опции `router` нет, `Application`
  наследует `Service`, владеет собственным контейнером и создаёт в нём
  роутер; выделенного доступа к роутеру нет (решение 10), поэтому декларативные
  маршруты проходят через план `build()` (дубликаты, компоненты, схемы).
  Из параметров роутера наружу вынесены только `requestBodyBytesLimit` и
  `ignoredMediaTypes` (решение 21).
  Статические маршруты - исключение: они объявляются в `routes` через
  `defineStaticRoute` и делегируются `HttpStaticRouter` (решение 20).
- Даты - строки, в схеме `{type: 'string'}`.
- `any` (схема `{}`) даёт пустой пример (`examples: ['']`) и в `query` не
  разбирается как JSON: значение остаётся строкой.
- `hidden ∩ readOnly` - свойство недоступно и на чтение, и на запись.
- **Подмена встроенных операций по имени**: если ключ `operations`
  совпадает с именем встроенной операции, она полностью заменяется
  пользовательской без наследования. Пользовательская операция не наследует
  маппинг `404`, статусы, схемы, документацию и хуки встроенной операции -
  всё это нужно объявить самой. Логика встроенной операции доступна явно
  через публичный `operations` (`operations.create(ctx)` и т. п.); handler
  самодостаточен в части модели/репозитория/`404`: модель он получает из
  `ctx.meta.resource.model`, репозиторий - из контейнера. `meta.resource`
  (`{model, path}`) выставляется для всех маршрутов ресурса; `filter`/`where`
  handler не валидирует. Если имя не попало в `expose`, не публикуется ни
  встроенная, ни пользовательская операция; совпадение `method` +
  нормализованного полного пути у маршрутов с разными именами - ошибка в
  плане `build()`.
- **Дубликаты маршрутов и `js-trie-router`**: `RouteRegistry.defineRoute`
  вызывает `PathTrie.add` с ключом `method + '/' + path`; при повторном пути
  с другим значением `PathTrie` бросает `Errorf('The duplicate path ... has a
  different value.')`. Это происходит уже при регистрации, после
  компонентов и схем, поэтому `build()` проверяет дубликаты в плане до
  мутаций, а роутер остаётся страховкой; это касается и маршрутов ресурсов
  без модели.
- **Хуки - только `js-trie-router`**: глобальные `preHandler`/`postHandler`
  из опций `Application` регистрируются через `router.addHook` и действуют
  на все маршруты; локальные хуки операции передаются в `RouteDefinition`.
  Внутренние локальные хуки пакета (`removeReadOnly` в `preHandler`,
  `stripHidden` в `postHandler`) - такие же локальные хуки `RouteDefinition`,
  без отдельного API; `stripHidden` выполняется после локальных `postHandler`
  операции. Своей семантики наследования хуков нет; порядок и short-circuit
  - по `js-trie-router` (решение 14).
- Встроенные операции экспортируются как `operations` и доступны в ресурсе с
  `model`; в ресурсе без модели вызов встроенной операции - ошибка (нет
  модели и репозитория). В пользовательской операции доступны и
  `operations.<name>(ctx)`, и `app.getRepository(...)`.
- Пользовательские операции поддерживают query-объекты и массивы, включая
  ссылки на модели в `query`: на проводе это JSON-строка, в OpenAPI -
  `content: {'application/json': {schema}}`; `Partial` в `query` запрещён.
  Вложенные body-схемы с `relations` не поддерживаются. Успешный статус
  задаётся полем `status` (`200–299`), а без него фактический ответ - `200`
  с телом или `204` без тела, при этом OpenAPI документирует `200` (для
  `204` укажите `status: 204`).
- `filter`/`where` передаются только JSON-строкой; bracket-синтаксис
  `filter[where][id]` и повторяющиеся ключи не поддерживаются (штатный
  `RequestQueryParser` вернул бы плоские ключи, для него нужен отдельный
  парсер). Это же правило действует для любого query-поля типа
  `object`/`array`: одна JSON-строка; в OpenAPI -
  `content['application/json'].schema`.
- Swagger UI, валидация ответов и авторизация в пакет не входят
  (авторизация - через локальные или глобальные `preHandler`).

## 3. Зафиксированные решения

1. `openApi` по умолчанию выключен: без опции документ не формируется,
   `TrieRouterOpenApi` не регистрируется и `/openapi.json` не создаётся.
   `openApi: true` включает документ по `/openapi.json`; объект
   `{path?, ...поля OpenAPI}` переопределяет путь (абсолютный, с ведущим
   `/`, `basePath` не применяется) и объединяет остальные поля с
   корневым OpenAPI-документом (`info`, `components`, `security`,
   `servers` и т.д.); `path` в документ не попадает, `info` при наличии
   должен быть объектом, итоговый документ валидируется
   `OADocumentBuilder`. Маршрут самого документа объявляется с `meta.openApi:
   false`, чтобы не попасть в свой документ; `meta.openApi` - метаданные
   маршрута для `TrieRouterOpenApi` (`OAOperationObject | boolean`), а не
   настройка `Application`.
2. Карта `methods` не вводится: `expose` + `operations` с подменой
   встроенной операции по имени, статус - полем `status` операции;
   неизвестное имя в `expose` - `InvalidArgumentError` локально при
   `defineResource`.
3. Предварительная проверка дубликатов `method` + нормализованного полного
   пути остаётся в плане `build()` до мутаций; `js-trie-router` - страховка.
4. Фасад называется `Application` (`ApplicationOptions`), без алиаса
   `Backend`; в примерах используется `app`.
5. `defineModel` описывает данные и политики полей (`hidden`/`readOnly`);
   `defineResource` описывает REST-конфигурацию и может не указывать `model`.
   Модель без `datasource` - data-only: нет репозитория и встроенных
   операций; модель без `defineResource` не публикует маршруты, но может
   иметь репозиторий. Проекции (OpenAPI-компоненты при включённом `openApi`
   и именованные JSON Schema) строятся для всех
   объявленных моделей, включая data-only; замыкание ссылок не
   используется. Ресурс без модели содержит только непустой `operations`,
   требует `path`, не имеет встроенных операций и собственных компонентов.
   `expose` по умолчанию - все допустимые операции ресурса; `[]` - ни одной;
   `'*'` нет.
6. Наследование `hidden`/`readOnly` через `base` отложено на MVP; имена
   проверяются в `build()` по эффективному набору свойств (с учётом `base`),
   сами списки действуют только на объявившей модели.
7. Единый асинхронный `build()` с внутренней автозагрузкой через
   `@e22m4u/js-autoload`; каталоги `boot`, `datasources`, `models`,
   `resources`, `routes` в фиксированном порядке; файлы получают
   единственный аргумент `app` - фасад приложения. Дополнительно
   поддерживается модульная структура `modules/<name>/` (решение 25).
   Публичного `load()` нет;
   `define*` после запуска `build()` - ошибка; `handleRequest` до завершения
   `build()` - ошибка конфигурации.
8. Термины `resources`/`defineResource` сохранены; `collections` не
   используется. В документации различаются datasource (источник данных) и
   resource (REST-ресурс).
9. `defineRoute` - декларативный метод `Application` для пользовательских
   маршрутов: `method`, `path`, `params?`, `query?`, `body?`, `openApi?`,
   локальные `preHandler`/`postHandler` (как у операции), `handler`. Поля
   `returns` и `status` не поддерживаются, неизвестные опции (включая
   опечатки) отклоняются белым списком `ROUTE_OPTION_NAMES` (решение 23),
   а из внутренних хуков пакета к маршруту подключается только
   `removeReadOnly` (`stripHidden` не нужен: схема ответа не объявляется).
   По умолчанию маршрут в OpenAPI-документ не попадает: генерация описания
   выполняется только при заданной опции `openApi` (решение 22), где `true`
   включает сгенерированное описание (`summary`, `parameters`,
   `requestBody` из `body`, ответ `200`), объект накладывается на него, а
   `false` исключает маршрут. Общий план `build()` с проверкой дубликатов
   до мутаций, `basePath` не применяется. Немодельные эндпоинты по-прежнему
   могут объявляться ресурсом без модели (решение 5).
10. Публичного `getRouter()` нет: роутер остаётся внутренним, а
    декларативные маршруты объявляются через `defineResource`/`defineRoute`
    и входят в общий план `build()`; статические маршруты объявляются через
    `defineStaticRoute` в `routes` и делегируются `HttpStaticRouter`
    (решение 20).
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
    `deleteById`). Их декларации собираются внутренними фабриками и проходят
    тот же DSL и `compileOperationSchemas`, что и пользовательские операции.
    Наследования от встроенной операции нет: пользовательская операция
    полностью заменяет её декларацией; handler встроенной операции можно
    вызвать явно (`operations.create(ctx)`), он самодостаточен в части
    модели/репозитория/`404`: модель получает из `ctx.meta.resource.model`,
    репозиторий - из контейнера. `meta.resource` - внутренний plain-объект
    `{model, path}` (без функций и живых объектов), выставляемый для всех
    маршрутов ресурса; у ресурса без модели `model` отсутствует.
    `filter`/`where` handler не проверяет - это делает
    `TrieRouterJsonSchema` по `meta.jsonSchema.query`.
14. HTTP-хуки делегированы `js-trie-router`: глобальные
    `preHandler`/`postHandler` из опций `Application` и HTTP-хуки,
    добавленные через `app.addHook(type, hook)` с `RouterHookType`,
    регистрируются через `router.addHook` и действуют на все маршруты;
    локальные хуки операции передаются в `RouteDefinition`; внутренние
    локальные хуки пакета (`removeReadOnly` в `preHandler`, `stripHidden` в
    `postHandler`) - такие же локальные хуки маршрута (`removeReadOnly` -
    первый среди локальных `preHandler`, `stripHidden` - последний среди
    локальных `postHandler`). Отдельного наследования или своей семантики
    HTTP-хуков нет.
15. Опции `router` нет: `Application` наследует `Service`, создаёт собственный
    контейнер или использует переданный `ServiceContainer` и создаёт в этом
    контейнере `TrieRouter`; выделенного публичного доступа к роутеру нет.
    Исключение - два параметра роутера, вынесенные в именованные опции
    `Application`: `requestBodyBytesLimit` и `ignoredMediaTypes` (решение 21).
16. `defineResource.path` при наличии `model` необязателен и по умолчанию
    равен `'/' + pluralize(model)`; без `model` обязателен. `pluralize` -
    внутренний хелпер `src/utils/pluralize.js` (копия функции из
    `js-repository-mongodb-adapter`, с тестами), без внешней зависимости;
    путь всегда начинается с `/`.
17. `filter`/`where` встроенных операций валидируются только
    `TrieRouterJsonSchema` (JSON-разбор + AJV → `400`) по input-проекциям
    встроенных data-only моделей `filterClause`/`whereClause`; handler-ы не
    вызывают `*ClauseTool`; memory-адаптер может проигнорировать
    не-объектный `filter`. Имена `filterClause`/`whereClause` зарезервированы.
18. Валидация запросов всегда включена: опции `validation` нет,
    `TrieRouterJsonSchema` регистрируется в конструкторе, `meta.jsonSchema`
    и именованные JSON Schema формируются в `build()` безусловно. Отказ от
    проверки возможен только на уровне декларации пользовательской
    операции: не объявлять `query`/`body` или использовать тип `any`.
19. Lifecycle-хуки приложения ограничены `afterBuild`
    (`ApplicationHookType.AFTER_BUILD`): хук получает собранный `Application`
    (доступны `getRepository` и зарегистрированные маршруты), выполняется
    последовательно в порядке регистрации и ожидается через `await`; ошибка
    хука отклоняет `build()` и не позволяет считать приложение собранным.
    Хуки регистрируются через `app.addHook` (в том числе из фасада
    автозагрузки в `boot`) до завершения `build()`; после завершения
    сборки регистрация lifecycle-хука выбрасывает `InvalidArgumentError`.
    `beforeBuild` не вводится: `boot`-файлы загружаются внутри `build()`, а
    модели и репозитории на ранней фазе ещё не объявлены; для bootstrap
    данных нужен именно `afterBuild`.
20. Статические маршруты - полноценные маршруты приложения и объявляются в
    каталоге `routes` через `defineStaticRoute({urlPath, fsPath})`:
    `Application` принимает `staticBaseDir` (передаётся в
    `HttpStaticRouter` как `baseDir`), не хранит декларации и делегирует
    валидацию и сопоставление `HttpStaticRouter`. `handleRequest` пробует
    статический маршрут до `TrieRouter`; статические маршруты не входят в
    план `build()`, OpenAPI и `basePath`, хуки к ним не применяются.
    Шаблоны проектов выносят документацию в `routes/docs.js`.
21. Два параметра `TrieRouter` доступны именованными опциями `Application`:
    `requestBodyBytesLimit` (дефолт `512 * 1024` фиксируется в `js-backend`, а
    не наследуется от `js-trie-router`; `0` отключает ограничение) и
    `ignoredMediaTypes` (дефолт - пустой список). Список приводится к нижнему
    регистру и дедуплицируется; значений по умолчанию нет, поэтому
    игнорирование типов содержимого является явным. Без опции тела
    `application/octet-stream` и `multipart/form-data` парсера не имеют и
    получают `415` - как и `application/x-www-form-urlencoded`, а не `400` с
    ошибкой валидации `body`. Опции нормализуются в
    `normalize-option-helpers.js` и передаются в конструктор роутера через
    `getService(TrieRouter, options)`; объекта `router` и доступа к роутеру
    по-прежнему нет (решения 10, 15). Тело игнорируемого типа не разбирается:
    `ctx.body` не заполняется, лимит не проверяется; файлы принимаются через
    `defineRoute` и чтение потока `ctx.request` при явно заданном
    `ignoredMediaTypes`.
22. Поле `openApi` в декларациях операции и маршрута (`boolean | object`)
    управляет описанием в OpenAPI-документе через существующий механизм
    `meta.openApi` пакета `js-trie-router-openapi`: `true` (и отсутствие
    поля у операции) оставляет сгенерированное описание, `false` исключает
    операцию или маршрут из документа, объект поверхностно накладывается на
    сгенерированное описание (`applyOpenApiOperationOverride`), приоритет у
    пользователя, неуказанные поля остаются сгенерированными. Слияние
    поверхностное: `requestBody`, `parameters`, `responses` заменяются
    целиком, частичного слияния медиа-типов нет. Примеры
    (`applyOpenApiOperationExamples`) проставляются до наложения, поэтому
    пользовательские схемы не мутируются; объект клонируется
    (`cloneDeep`). Значение проверяется локально
    (`validateOpenApiOption`: Boolean или Object, иначе
    `InvalidArgumentError`) в `defineRoute`, `defineResource` и в
    `overrides`, а поля объекта - `OADocumentBuilder` в `build()`.
    Операции ресурса документируются по умолчанию, поэтому `openApi: true`
    для них равен отсутствию поля; `openApi` у `defineRoute` - способ
    включить маршрут в документ (решение 9). При выключенном документе
    (`openApi` не задан или `false`) поле игнорируется и `meta.openApi` не
    генерируется. Ручное поле `paths` в опции `openApi` приложения остаётся
    доступным, но сгенерированные операции ресурсов перезаписывают
    совпадающие путь и метод. Верхнеуровневой опции `description` в
    декларации операции нет: описание задаётся только полем `description`
    объекта `openApi` (решение 23).
23. Опции деклараций проверяются по закрытым белым спискам, поэтому
    неизвестные ключи и опечатки (`expos`, `statuss`, `retuns`, ...)
    отклоняются сразу в `define*`, а не игнорируются молча:
    `OPERATION_OPTION_NAMES` - для декларации операции и `overrides`,
    `ROUTE_OPTION_NAMES` (тот же набор без `status` и `returns`) - для
    `defineRoute`, `STATIC_ROUTE_OPTION_NAMES` (`urlPath`, `fsPath`) - для
    `defineStaticRoute`, `RESOURCE_OPTION_NAMES` (`model`, `path`, `expose`,
    `operations`, `overrides`, `preHandler`, `postHandler`) - для
    `defineResource`. `OPERATION_OPTION_NAMES` объявлен в
    `operation-declaration-constants.js` и общий для декларации и
    `overrides`, остальные списки - приватные константы модулей своих
    валидаторов. Тексты ошибок: `Option %v is not supported in the
    operation %v.`, `... in the route definition.`, `... in the static route
    definition.`, `... in the resource definition.` и (для `overrides`)
    `... in the override of the operation %v.`. Список операции один и тот
    же для декларации и `overrides`, поэтому декларируемое и
    переопределяемое множество опций не расходится; встроенные операции
    собираются внутренними фабриками из разрешённых ключей и валидацию
    декларации не проходят. `defineStaticRoute` пропускает не-объектные
    значения в `HttpStaticRouter`, чтобы сохранить его сообщения о типах
    `urlPath`/`fsPath`. Верхнеуровневая опция `description` удалена: она
    дублировала `openApi.description`, а `openApi` уже даёт приоритет
    пользователю (решение 22).
24. CORS - опция приложения `cors` (`boolean | TrieRouterCorsOptions`) поверх
    `@e22m4u/js-trie-router-cors`: `true` = `{origin: true}`, объект
    передаётся как есть, `false`/`undefined` отключают CORS
    (`normalizeCorsOption`). Сервис регистрируется в конструкторе с
    `noHookRegistration: true` (новая опция `js-trie-router-cors`, значение
    по умолчанию `false` сохраняет прежнее поведение - регистрацию хука
    `onRequest`), поэтому хука в `TrieRouter` нет, а CORS применяется явным
    вызовом `TrieRouterCors.applyCors(req, res)` в
    `Application.handleRequest` до проверки `build()`, до `HttpStaticRouter`
    и до `TrieRouter`. Так CORS покрывает статические файлы, API, `404` и
    ошибку "не собран" без правок `js-trie-router` и
    `js-http-static-router` и без дублирования логики; `applyCors`
    возвращает `true` для завершённого preflight-ответа (`204`), ошибка
    функции `origin` уходит в `RouterErrorSender` (`500`) без
    CORS-заголовков, потому что они пишутся только после успешной проверки
    источника; ошибки остальных этапов (404, валидация, обработчики,
    build-guard) приходят с уже выставленными CORS-заголовками. Публичный
    метод назван `applyCors`, а не `handleRequest`, потому что он не
    обрабатывает запрос целиком, а применяет CORS (включая завершение
    preflight); внутренняя запись заголовков вынесена в приватный
    `_writeCorsHeaders`. Опция `noHookRegistration` остаётся в `_options`
    сервиса наравне с остальными опциями. Сервис реэкспортируется пакетом
    (`TrieRouterCors`). Если при включённой опции `cors` сервис
    `TrieRouterCors` уже зарегистрирован в контейнере (например, вручную
    до создания приложения), конструктор выбрасывает
    `InvalidArgumentError`: такой сервис мог зарегистрировать хук
    `onRequest`, и CORS применялся бы к запросам дважды. Fail-fast заменяет
    прежний тихий пропуск регистрации вместо ручного документирования
    конфликта. Ручная регистрация после создания приложения остаётся
    возможной: `handleRequest` применяет `TrieRouterCors.applyCors` для
    любого зарегистрированного сервиса, а `noHookRegistration: true`
    описан в README `js-trie-router-cors`.
25. Модульная структура `modules/<name>/` - опциональная альтернатива
    линейной структуре: в проекте используется либо одна, либо другая
    (смешивание технически возможно, но не рекомендуется и в документации
    описано как техническая возможность). Модуль - это каталог
    `modules/<name>/`, декларации в котором опознаются по суффиксу файла:
    `*.boot.js` (`boot`), `*.datasource.js` (`datasources`), `*.model.js`
    (`models`), `*.resource.js` (`resources`), `*.routes.js` (`routes` -
    единственный суффикс во множественном числе); расширения `.js`, `.mjs`,
    `.cjs`. Обход модуля нерекурсивный: файлы без суффикса и подкаталоги
    модуля загрузчиком не читаются и подключаются через `import` из файлов
    деклараций. Загрузка фаз снаружи, модули внутри: в каждой фазе сначала
    линейный каталог фазы (если он есть), затем все модули в
    алфавитно-числовом порядке имен; внутри фазы файлы сортирует
    `js-autoload`. Условия включения: при строковом `autoload` каталог
    `<root>/modules` подхватывается, если существует (отсутствие ошибкой не
    считается); в объектной форме добавлен ключ `autoload.modules`,
    отсутствие каталога по которому - ошибка. Файл с суффиксом без
    `export default`-функции ошибкой не является (поведение
    `js-autoload`). Фасад `app`, сигнатура вызова и правила обработки
    файлов не отличаются от линейной структуры.
    Исключение - файл с суффиксом-вариантом (`*.boots.js`,
    `*.datasources.js`, `*.models.js`, `*.resources.js`, `*.route.js`, то
    есть то же слово в другом числе): это `InvalidArgumentError`, а не
    молчаливый пропуск. Файл явно претендует на роль декларации, поэтому
    имена файлов верхнего уровня модулей проверяются отдельным проходом до
    выполнения фаз (fail-fast до побочных эффектов), а текст ошибки
    содержит путь и допустимый суффикс. Правило не распространяется на
    файлы без префикса перед суффиксом (`models.js`), на подкаталоги
    модуля и на расширения, отличные от `.js`, `.mjs`, `.cjs`.

## 4. Открытые вопросы

- **Публичные методы для карт свойств в соседних пакетах.**
  `ResourceSchemaGenerator.genSchemaFromProperties` вызывает приватный
  `_mapPropertyToSchema` из `@e22m4u/js-repository-json-schema`, а
  `validatePropertyMap` - приватный `_validateProperty` из
  `@e22m4u/js-repository`: публичных методов для произвольной карты свойств
  (описания `params`/`query`/`body`/`returns`) в этих пакетах пока нет.
  Валидация вызывается под проверкой
  `typeof validator._validateProperty === 'function'`, поэтому
  переименование приватного метода в соседнем пакете не даст ошибки -
  описание свойств операции просто перестанет проверяться; переименование
  `_mapPropertyToSchema` приведёт к ошибке сборки схемы. Планируемое
  решение - добавить публичные методы в `js-repository-json-schema` и
  `js-repository` и перевести `js-backend` на них; до этого момента
  обновление соседних пакетов требует проверки этих двух мест.
