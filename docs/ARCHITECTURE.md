# Архитектура

Кликабельная версия схем: `/architecture/` в запущенном приложении (исходник: `client/public/architecture/index.html`).

## Контейнеры

Сплошные блоки есть в прототипе. Пунктиром показан следующий этап.

```mermaid
flowchart LR
  owner(["Собственник"])
  subgraph expim["Система EXPIM"]
    web["Веб-интерфейс<br/>React, Vite"]
    api["API<br/>NestJS, TypeScript"]
    db[("База данных<br/>SQLite")]
    sync["Загрузчик<br/>следующий этап"]
    mod["Новые модули<br/>следующий этап"]
  end
  mp["API Ozon и WB<br/>внешние системы"]

  owner -->|смотрит, вносит операции| web
  web -->|JSON| api
  api -->|SQL| db
  sync -.->|операции в общем формате| api
  sync -.->|читает| mp
  mod -.->|общие данные| api

  classDef future stroke-dasharray: 6 4
  class sync,mod,mp future
```

Интерфейс и API работают одним процессом. Сервер отдаёт собранный интерфейс и методы `/api`.

## База данных

Таблицы с подписью «следующий этап» в прототипе не созданы. Точная схема: `server/src/database/schema.sql.ts`.

```mermaid
erDiagram
  products ||--o{ purchases : "закупается партиями"
  products ||--o{ sales : "продаётся"
  sales ||--o{ expenses : "имеет расходы"
  sales ||--|{ fifo_allocations : "списывает"
  purchases ||--o{ fifo_allocations : "расходуется"
  products ||--o{ marketplace_listings : "следующий этап"
  sales ||--o{ returns : "следующий этап"
  returns ||--|{ return_allocations : "следующий этап"
  purchases ||--o{ return_allocations : "следующий этап"

  products {
    INTEGER id PK
    TEXT sku UK
    TEXT name UK
  }
  purchases {
    INTEGER id PK
    INTEGER product_id FK
    TEXT received_on
    INTEGER qty
    INTEGER unit_cost_kop
  }
  sales {
    INTEGER id PK
    INTEGER product_id FK
    TEXT marketplace "ozon или wb"
    TEXT sold_on
    INTEGER qty
    INTEGER unit_price_kop
  }
  expenses {
    INTEGER id PK
    INTEGER sale_id FK
    TEXT kind "commission, logistics, ads"
    INTEGER amount_kop
  }
  fifo_allocations {
    INTEGER sale_id PK, FK
    INTEGER purchase_id PK, FK
    INTEGER qty
  }
  marketplace_listings {
    INTEGER id PK "следующий этап"
    INTEGER product_id FK
    TEXT marketplace
    TEXT account_id
    TEXT external_id
  }
  returns {
    INTEGER id PK "следующий этап"
    INTEGER sale_id FK
    TEXT returned_on
    INTEGER qty
    INTEGER refund_kop
    INTEGER restock "вернулся ли на склад"
  }
  return_allocations {
    INTEGER return_id PK, FK "следующий этап"
    INTEGER purchase_id PK, FK
    INTEGER qty
  }
  raw_marketplace_events {
    INTEGER id PK "следующий этап"
    TEXT marketplace
    TEXT account_id
    TEXT event_type
    TEXT external_id
    TEXT payload_hash
    TEXT payload
    TEXT fetched_at
  }
```

`expenses` хранит одну строку на вид расхода: пара `sale_id` и `kind` уникальна. В `marketplace_listings` уникальна тройка `marketplace`, `account_id`, `external_id`.

## Как связаны закупки, товары, продажи и деньги

- Товар существует один раз. Закупки и продажи ссылаются на него, поэтому остаток общий для Ozon и WB.
- Каждая закупка остаётся отдельной партией со своей ценой.
- `fifo_allocations` показывает, сколько штук какой партии ушло в продажу. Себестоимость продажи равна сумме `qty × unit_cost_kop`.
- Расходы относятся к конкретной продаже.
- Прибыль = выручка − себестоимость − расходы. Остаток = закупленное − списанное.
- Прибыль нигде не хранится отдельным числом, её всегда можно раскрыть до продаж, расходов и партий.

При добавлении операции сервер проверяет её, сохраняет и заново строит списания по этому товару. Всё идёт одной транзакцией: если товара не хватает, не меняется ничего. Период отчёта выбирает продажи, но не влияет на FIFO: списания считаются по всей истории.

## Интеграция с Ozon и WB (следующий этап)

1. Загрузчик по расписанию забирает новые данные и перечитывает последние недели с перекрытием.
2. Ответ площадки сохраняется без изменений в `raw_marketplace_events`. Изменённая операция добавляется новой строкой, прежняя версия остаётся.
3. Адаптер площадки переводит его в общий формат и находит товар через `marketplace_listings`.
4. Уникальный внешний ключ превращает повтор в обновление, а не во вторую продажу.
5. FIFO пересчитывается только у затронутых товаров.
6. Суммы сверяются с финансовым отчётом площадки. При расхождении отчёт показывает, что данные неполные.

Для этого в `sales` появятся ссылка на `marketplace_listings` и внешний номер операции. В `expenses` поле `sale_id` станет необязательным, потому что реклама и хранение не всегда относятся к одной продаже. Подробнее: [ответы на часть 3](ANSWERS.md).

## Как добавляются модули

- Новая функция становится модулем NestJS со своими таблицами.
- Модуль читает общие товары и операции, но чужие таблицы напрямую не меняет. Новая продажа или закупка проходит через модуль операций и его проверки.
- Новая площадка требует адаптера и нового значения `marketplace` в схеме базы, контракте API и подписях интерфейса. SQL отчёта и расчёт FIFO не меняются.
- ИИ-агент получает те же методы API, что и интерфейс, и видит те же цифры.

## Почему так

- **Один сервер с модулями.** Небольшой команде его проще выпускать и чинить, чем набор сервисов. Границы модулей позволят выделить сервис позже.
- **Сохранённые списания.** Отчёт остаётся одним SQL-запросом, а себестоимость можно проверить до партии. Списания можно удалить и построить заново из операций.
- **FIFO чистой функцией.** Она не знает о базе и проверяется простыми тестами.
- **SQLite в прототипе.** Запускается без настройки. Для загрузчика и нескольких пользователей нужен PostgreSQL.
- **Целые копейки.** Нет ошибок округления дробных чисел.
