# Fleet Management API — Aivacol

Backend da plataforma de gestão de frota desenvolvido com NestJS, TypeORM, SQL Server, JWT, Redis Cache, RabbitMQ e MongoDB.

---

## Screenshots

### Login
![Tela de login](../docs/login.png)

### Listagem de Veículos
![Listagem de veículos](../docs/listagem-veiculos.png)

### Listagem de Modelos
![Listagem de modelos](../docs/listagem-modelos.png)

### Listagem de Marcas
![Listagem de marcas](../docs/listagem-marcas.png)

### Documentação Swagger / OpenAPI
![Swagger UI](../docs/openapi.png)

### Testes Backend (Jest)
![Testes backend](../docs/testes-back.png)

### Testes Frontend (Vitest)
![Testes frontend](../docs/testes-front.png)

---

## Passo a Passo para Subir o Projeto

> **Pré-requisitos:** Docker, Docker Compose e `make` instalados.

### 1. Clone o repositório

```bash
git clone https://github.com/newtoncutrim/api-nestjs-infosistemas.git
cd api-nestjs-infosistemas/api
```

### 2. Crie o arquivo de variáveis de ambiente

```bash
cp .env.example .env
```

> Edite o `.env` se quiser alterar senha do banco, segredo JWT ou TTL do cache. Os valores padrão já funcionam com o Docker Compose.

### 3. Suba tudo com um único comando

```bash
make setup
```

O comando `make setup`:
1. Faz o build e sobe todos os containers (API, SQL Server, Redis, RabbitMQ, MongoDB, Frontend)
2. Aguarda o SQL Server ficar saudável
3. Executa as migrations TypeORM
4. Cria o usuário padrão (`aivacol`)
5. Popula marcas, modelos e veículos de exemplo

### 4. Acesse os serviços

| Serviço | URL |
|---|---|
| **Frontend Angular** | http://localhost:4200 |
| **API REST** | http://localhost:3000 |
| **Swagger / Documentação** | http://localhost:3000/docs |
| **RabbitMQ Painel** | http://localhost:15672 |
| SQL Server | localhost:1433 |
| Redis | localhost:6379 |
| MongoDB | localhost:27017 |

---

## Usuário Padrão para Login

Após o `make setup`, use estas credenciais para acessar o sistema:

```
E-mail:  aivacol@aivacol.com
Senha:   Aivacol@123
```

> Essas credenciais funcionam tanto no **frontend** (http://localhost:4200) quanto diretamente na **API** via `POST /auth/login` ou pelo **Swagger** (http://localhost:3000/docs).

Para obter o token JWT via terminal:

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"aivacol@aivacol.com","password":"Aivacol@123"}'
```

Resposta:

```json
{ "access_token": "<JWT>" }
```

Use o token em todas as rotas protegidas:

```
Authorization: Bearer <JWT>
```

---

## Arquivo de Seeder

O seed está dividido em dois arquivos dentro de `src/database/seeds/`:

```
api/src/database/seeds/
├── seed_vehicles.json   ← dados de exemplo (5 marcas, 10 modelos, 10 veículos)
├── seed-user.ts         ← cria o usuário padrão aivacol
└── seed-vehicles.ts     ← lê o JSON acima e popula o banco
```

O arquivo `seed_vehicles.json` contém o mock com dados realistas:

```json
{
  "brands":   [ { "name": "Toyota" }, { "name": "Honda" }, ... ],
  "models":   [ { "name": "Corolla", "brand": "Toyota" }, ... ],
  "vehicles": [ { "license_plate": "ABC-1234", "year": 2020, ... }, ... ]
}
```

Para rodar o seed manualmente:

```bash
# via Make (recomendado)
make seed

# ou localmente, com SQL Server acessível
npm run seed
```

---

## Outros Comandos Make

```bash
make up           # Sobe os containers sem rebuild
make down         # Para os containers
make logs         # Acompanha logs da API em tempo real
make logs-front   # Acompanha logs do frontend
make restart      # Reinicia apenas o container da API
make migrate      # Executa as migrations TypeORM
make seed         # Cria usuário padrão e popula dados de exemplo
make test         # Roda os testes Jest (backend)
make test-cov     # Testes com relatório de cobertura
make test-front   # Roda os testes Vitest (frontend)
make clean        # Remove containers e volumes (apaga os dados)
```

---

## Variáveis de Ambiente

```bash
cp .env.example .env
```

| Variável | Padrão | Descrição |
|---|---|---|
| `PORT` | `3000` | Porta da API |
| `DB_HOST` | `sqlserver` | Host do SQL Server |
| `DB_PORT` | `1433` | Porta do SQL Server |
| `DB_USERNAME` | `sa` | Usuário do banco |
| `DB_PASSWORD` | `YourStrong@Passw0rd` | Senha do banco |
| `DB_DATABASE` | `fleet_db` | Nome do banco |
| `JWT_SECRET` | — | Segredo para assinar o JWT |
| `JWT_EXPIRES_IN` | `1d` | Expiração do token |
| `REDIS_HOST` | `redis` | Host do Redis |
| `REDIS_PORT` | `6379` | Porta do Redis |
| `CACHE_TTL_SECONDS` | `300` | TTL do cache de veículos em segundos |
| `RABBITMQ_URL` | `amqp://guest:guest@rabbitmq:5672` | URL de conexão ao RabbitMQ |
| `RABBITMQ_QUEUE` | `fleet_events` | Nome da fila de eventos |
| `MONGODB_URI` | `mongodb://mongodb:27017/fleet_audit` | URI de conexão ao MongoDB |
| `SEED_USER_EMAIL` | `aivacol@aivacol.com` | E-mail do usuário seed |
| `SEED_USER_PASSWORD` | `Aivacol@123` | Senha do usuário seed |
| `SEED_USER_NICKNAME` | `aivacol` | Nickname do usuário seed |
| `SEED_USER_NAME` | `Aivacol User` | Nome completo do usuário seed |

---

## Conformidade com o Teste Técnico

Todos os requisitos obrigatórios e todos os itens bônus foram implementados.

### Tecnologias obrigatórias

| Requisito | Versão | Implementação |
|---|---|---|
| Node.js 18+ | 20 | `Dockerfile` — imagem `node:20-alpine` |
| NestJS 10+ | 11 | `package.json` — `@nestjs/core@^11` |
| TypeORM | 0.3.x | `src/database/data-source.ts`, todas as entidades em `*/entities/*.entity.ts` |
| SQL Server | 2022 | `docker-compose.yml` — `mcr.microsoft.com/mssql/server:2022-latest` |
| JWT | — | `src/auth/` — `JwtAuthGuard`, `JwtStrategy`, `@UseGuards` em todos os controllers |
| Jest | 30 | `package.json` — `"test": "jest"` · **84 testes · 12 suítes** |
| Redis Cache | 7 | `src/cache/cache.service.ts` — TTL via `CACHE_TTL_SECONDS`, invalidação automática |

### Modelagem de dados

| Tabela | Campos obrigatórios | Implementação |
|---|---|---|
| `models` | id, name, created_at, updated_at, created_by | `src/models/entities/model.entity.ts` |
| `vehicles` | id, license_plate, chassis, renavam, year, model_id, created_at, updated_at, created_by | `src/vehicles/entities/vehicle.entity.ts` |
| `brands` (bônus) | id, name, created_at, updated_at, created_by | `src/brands/entities/brand.entity.ts` |
| `users` (bônus) | id, nickname, name, email | `src/users/entities/user.entity.ts` |

Relacionamentos: `Brand` → `Model` (OneToMany / ManyToOne) → `Vehicle` (OneToMany / ManyToOne).
Migrations versionadas em `src/database/migrations/`.

### Requisitos funcionais

| Requisito | Status | Implementação |
|---|---|---|
| Criar, atualizar, consultar, remover Model | ✅ | `src/models/` — controller + service + DTOs |
| Registrar, atualizar, listar, remover Vehicle | ✅ | `src/vehicles/` — controller + service + DTOs |
| Criar, atualizar, consultar, remover Brand (bônus) | ✅ | `src/brands/` — controller + service + DTOs |
| Associar models a uma brand (bônus) | ✅ | `src/models/entities/model.entity.ts` — campo `brand_id` + `@ManyToOne` |
| Autenticação JWT obrigatória | ✅ | `src/auth/guards/jwt-auth.guard.ts` |
| Todas as rotas protegidas | ✅ | `@UseGuards(JwtAuthGuard)` em todos os controllers de recurso |
| Usuário padrão `aivacol` | ✅ | `src/database/seeds/seed-user.ts` |
| Metadados `created_at`, `updated_at`, `created_by` | ✅ | `@CreateDateColumn`, `@UpdateDateColumn` em todas as entidades; `created_by` populado via `@CurrentUser()` do JWT |

### Cache Redis

| Requisito | Status | Implementação |
|---|---|---|
| Cache nas consultas de veículos | ✅ | `src/vehicles/vehicles.service.ts` — `findAll` e `findOne` |
| Expiração configurável via variável de ambiente | ✅ | `CACHE_TTL_SECONDS` lido em `vehicles.service.ts` |
| Invalidação automática em create / update / remove | ✅ | `cacheService.delByPattern('vehicles:list:')` + `cacheService.del('vehicles:item:${id}')` |

### Testes Jest

| Suíte | Arquivo | O que testa |
|---|---|---|
| `AuthService` | `src/auth/auth.service.spec.ts` | Login válido, senha inválida, e-mail inexistente |
| `AuthController` | `src/auth/auth.controller.spec.ts` | Status HTTP 200/401, body do token |
| `BrandsService` | `src/brands/brands.service.spec.ts` | CRUD completo, bloqueio de remoção com modelos vinculados |
| `BrandsController` | `src/brands/brands.controller.spec.ts` | Status HTTP 201/200/204/404/409 |
| `ModelsService` | `src/models/models.service.spec.ts` | CRUD completo, associação com brand, bloqueio de remoção |
| `ModelsController` | `src/models/models.controller.spec.ts` | Status HTTP 201/200/204/404/400 |
| `VehiclesService` | `src/vehicles/vehicles.service.spec.ts` | CRUD completo, duplicidade de campos únicos, cache Redis, eventos RabbitMQ, auditoria |
| `VehiclesController` | `src/vehicles/vehicles.controller.spec.ts` | Status HTTP 201/200/204/404/409/400 |
| `MessagingService` | `src/messaging/messaging.service.spec.ts` | Publicação de eventos, degradação graciosa sem RabbitMQ |
| `AuditService` | `src/audit/audit.service.spec.ts` | Registro de auditoria, degradação graciosa sem MongoDB |
| `CreateVehicleDto` | `src/vehicles/dto/create-vehicle.dto.spec.ts` | Validações de campos obrigatórios e tipos |
| `AppController` | `src/app.controller.spec.ts` | Health check |

**Total: 84 testes · 12 suítes — todos passando.**

### Bônus

| Bônus | Status | Implementação |
|---|---|---|
| Mensageria RabbitMQ | ✅ | `src/messaging/messaging.service.ts` — eventos `vehicle.created/updated/deleted` na fila `fleet_events` |
| Auditoria MongoDB | ✅ | `src/audit/audit.service.ts` — coleção `audit_logs` no banco `fleet_audit` |
| Dockerfile multistage | ✅ | `Dockerfile` — 3 stages: `builder` (compila TS), `dev` (hot-reload), `production` (dist minimalista) |
| Docker Compose completo | ✅ | `docker-compose.yml` — app + SQL Server + Redis + RabbitMQ + MongoDB |
| Mock `seed_vehicles.json` | ✅ | `src/database/seeds/seed_vehicles.json` — 5 marcas, 10 modelos, 10 veículos |

---

## Endpoints

### Brands — `/brands`

```
POST   /brands          Criar marca                                   → 201
GET    /brands          Listar marcas (paginado: ?page=1&limit=10)    → 200
GET    /brands/:id      Buscar por ID                                 → 200
PATCH  /brands/:id      Atualizar                                     → 200
DELETE /brands/:id      Remover (400 se houver modelos vinculados)    → 204
```

### Models — `/models`

```
POST   /models          Criar modelo                                  → 201
GET    /models          Listar modelos (paginado: ?page=1&limit=10)   → 200
GET    /models/:id      Buscar por ID                                 → 200
PATCH  /models/:id      Atualizar                                     → 200
DELETE /models/:id      Remover (400 se houver veículos vinculados)   → 204
```

> Ao remover uma brand, os modelos associados têm `brand_id` definido como `NULL` automaticamente (ON DELETE SET NULL).

### Vehicles — `/vehicles`

```
POST   /vehicles        Registrar veículo                             → 201
GET    /vehicles        Listar (paginado, cache Redis)                → 200
GET    /vehicles/:id    Buscar por ID (cache Redis)                   → 200
PATCH  /vehicles/:id    Atualizar (invalida cache)                    → 200
DELETE /vehicles/:id    Remover (invalida cache)                      → 204
```

---

## Mensageria RabbitMQ (Bônus)

A cada operação de veículo, um evento é publicado na fila `fleet_events`:

```json
{
  "event": "vehicle.created",
  "vehicle_id": 1,
  "user_id": 1,
  "timestamp": "2026-06-09T00:00:00.000Z"
}
```

Eventos: `vehicle.created`, `vehicle.updated`, `vehicle.deleted`.

Painel de administração: http://localhost:15672 (`guest` / `guest`).

---

## Auditoria MongoDB (Bônus)

Todas as operações são registradas na coleção `audit_logs` do banco `fleet_audit`.

Consultar logs:

```bash
docker compose exec mongodb mongosh fleet_audit --eval \
  'db.audit_logs.find().sort({created_at:-1}).limit(20).pretty()'
```

---

## Estrutura do Projeto

```
api/
├── src/
│   ├── auth/               # Autenticação JWT — guard, strategy, controller
│   ├── users/              # Entidade User
│   ├── brands/             # CRUD de marcas (bônus)
│   ├── models/             # CRUD de modelos de veículos
│   ├── vehicles/           # CRUD de veículos com cache Redis e paginação
│   ├── cache/              # CacheModule — ioredis com TTL e SCAN
│   ├── messaging/          # MessagingModule — RabbitMQ (bônus)
│   ├── audit/              # AuditModule — MongoDB (bônus)
│   ├── common/             # Decorators reutilizáveis
│   └── database/
│       ├── data-source.ts  # Configuração TypeORM CLI
│       ├── migrations/     # 5 migrations versionadas
│       └── seeds/
│           ├── seed_vehicles.json   ← mock de dados (marcas, modelos, veículos)
│           ├── seed-user.ts         ← cria usuário padrão aivacol
│           └── seed-vehicles.ts     ← popula o banco com o JSON acima
├── Dockerfile              # Multistage: builder / dev / production
├── docker-compose.yml      # Orquestração completa
├── Makefile                # Automação de tarefas
└── .env.example            # Variáveis de ambiente documentadas
```
