# PartsPilot — учебный MVP подбора автозапчастей по VIN

## Запуск
1. Установите и запустите Docker Desktop (Linux containers).
2. В каталоге проекта выполните: `docker compose up --build`.
3. Откройте `http://localhost:3000`.
4. Демонстрационный VIN: `WVWZZZ1JZXW000001`.

Остановка: `docker compose down`. Данные MongoDB сохраняются в volume `mongo_data`; для полного сброса демонстрационной базы используйте `docker compose down -v`.

## Реализованный сценарий MVP
- покупатель вводит VIN; сервер проверяет длину 17 символов и исключает I/O/Q;
- VIN Service находит автомобиль в демонстрационной базе;
- Catalog Service возвращает совместимые товары только при наличии остатка;
- пользователь выбирает позиции, вводит имя и телефон и создаёт заявку;
- API Gateway сохраняет поиск и заявку в MongoDB;
- интерфейс показывает идентификатор заявки и общую сумму.

## Материалы индивидуального задания на практику
В [`PRACTICE_GUIDE.md`](PRACTICE_GUIDE.md) собраны описание бизнес-процесса, функциональные и нефункциональные требования, ограничения, модели, сложность алгоритма, обзор архитектуры, технологии и англоязычные материалы. Отдельные реализации требуемого алгоритма: `practice/python/vin_parts.py` (процедурная) и `practice/java/VinPartsApp.java` (объектно-ориентированная). Инструкции по их запуску и сценарии ручной проверки находятся в руководстве.

Любой корректный, но отсутствующий в демо-наборе VIN получает ответ «не найден». Прототип не изображает подбор по случайному VIN как подтверждённый.

## Архитектура
- `gateway` — GraphQL API Gateway, агрегация ответов и оформление заявки;
- `vin-service` — модуль декодирования VIN с интерфейсом-адаптером и учебной реализацией;
- `catalog-service` — каталог, фильтрация применяемости и доступного остатка;
- `mongo` — коллекции `search_history` и `orders`;
- `public` — веб-интерфейс.

Сервисы написаны на TypeScript. Контракт GraphQL хранится в `schema.graphql`, диаграммы UML/DFD/ER можно редактировать в `diagrams.drawio`. Внутренние REST-вызовы между Gateway и доменными сервисами имеют тайм-аут.

## Проверка API
Пример GraphQL запроса:
```graphql
query {
  searchByVin(vin: "WVWZZZ1JZXW000001") {
    vin
    vehicle { make model year engine }
    parts { id name brand price stock }
    dataNotice
  }
}
```
GraphQL endpoint: `POST http://localhost:3000/graphql` с JSON `{"query":"..."}`. Health endpoints: `/health` у каждого сервиса.

## Сборка без Docker
Требуются Node.js 22 и pnpm 11.
```sh
pnpm install --frozen-lockfile
pnpm build
```
Для локального запуска без Docker откройте три терминала в каталоге проекта: `PORT=3001 pnpm start:vin`, `PORT=3002 pnpm start:catalog`, `PORT=3000 VIN_SERVICE_URL=http://localhost:3001 CATALOG_SERVICE_URL=http://localhost:3002 MONGODB_URI=mongodb://localhost:27017 ALLOW_MEMORY_STORAGE=true pnpm start:gateway`. В Windows PowerShell задавайте значения через `$env:NAME="value"` перед запуском. Этот локальный memory fallback не сохраняет данные после остановки; в Compose используется MongoDB.

## Ограничения и следующий этап
VIN, применяемость и остатки учебные. Для реальной торговли нужны лицензированный VIN/OEM-каталог, управление каталогом поставщика, авторизация покупателей и операторов, уведомления, доставка, платёжная интеграция, защита от повторного заказа, аудит, TLS, резервное копирование и наблюдаемость. Kubernetes-манифесты — демонстрационная основа; перед production следует настроить Secrets, PVC для MongoDB, Ingress/TLS, политики сети и ресурсы.


