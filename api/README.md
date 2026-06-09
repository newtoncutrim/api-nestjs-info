# Fleet Management API — Aivacol

Backend da plataforma de gestão de frota desenvolvido com NestJS, TypeORM, SQL Server, JWT, Redis Cache, RabbitMQ e MongoDB.

## Tecnologias

- **Node.js** 20 (Docker) / 18+ (local)
- **NestJS** 11
- **TypeORM** 1.x
- **SQL Server** 2022
- **JWT** via `@nestjs/jwt` + `passport-jwt`
- **Redis** 7 (cache de veículos)
- **RabbitMQ** 3 (mensageria de eventos de frota)
- **MongoDB** 7 (auditoria de operações)
- **Jest** (testes unitários)
- **Swagger** via `@nestjs/swagger` (documentação interativa)
- **Docker** + **Docker Compose**

## Requisitos

- Docker e Docker Compose instalados
- `make` disponível no terminal

## Subindo com Docker/Makefile

O comando abaixo sobe todos os serviços, executa as migrations e cria o usuário padrão:

```bash
make setup
```

Serviços disponíveis após o `setup`:

| Serviço       | URL / Endereço               |
|---------------|------------------------------|
| API           | http://localhost:3000        |
| Swagger UI    | http://localhost:3000/docs   |
| RabbitMQ UI   | http://localhost:15672       |
| SQL Server    | localhost:1433               |
| Redis         | localhost:6379               |
| MongoDB       | localhost:27017              |

### Outros comandos Make

```bash
make up         # Sobe os containers sem rebuild
make down       # Para os containers
make logs       # Acompanha logs da API
make restart    # Reinicia apenas o container da API
make migrate    # Executa as migrations
make seed       # Executa o seed do usuário padrão
make test       # Executa os testes unitários
make test-cov   # Executa os testes com cobertura
make clean      # Remove containers e volumes
```

## Variáveis de Ambiente

Copie o `.env.example` e ajuste conforme necessário:

```bash
cp .env.example .env
```

| Variável             | Padrão                              | Descrição                        |
|----------------------|-------------------------------------|----------------------------------|
| `PORT`               | `3000`                              | Porta da API                     |
| `DB_HOST`            | `sqlserver`                         | Host do SQL Server               |
| `DB_PORT`            | `1433`                              | Porta do SQL Server              |
| `DB_USERNAME`        | `sa`                                | Usuário do banco                 |
| `DB_PASSWORD`        | `YourStrong@Passw0rd`               | Senha do banco                   |
| `DB_DATABASE`        | `fleet_db`                          | Nome do banco                    |
| `JWT_SECRET`         | —                                   | Segredo para assinar o JWT       |
| `JWT_EXPIRES_IN`     | `1d`                                | Expiração do token               |
| `REDIS_HOST`         | `redis`                             | Host do Redis                    |
| `REDIS_PORT`         | `6379`                              | Porta do Redis                   |
| `CACHE_TTL_SECONDS`  | `300`                               | TTL do cache em segundos         |
| `RABBITMQ_URL`       | `amqp://guest:guest@rabbitmq:5672`  | URL de conexão ao RabbitMQ       |
| `RABBITMQ_QUEUE`     | `fleet_events`                      | Nome da fila de eventos          |
| `MONGODB_URI`        | `mongodb://mongodb:27017/fleet_audit` | URI de conexão ao MongoDB      |
| `SEED_USER_EMAIL`    | `aivacol@aivacol.com`               | E-mail do usuário seed           |
| `SEED_USER_PASSWORD` | `Aivacol@123`                       | Senha do usuário seed            |
| `SEED_USER_NICKNAME` | `aivacol`                           | Nickname do usuário seed         |
| `SEED_USER_NAME`     | `Aivacol User`                      | Nome do usuário seed             |

## Instalação local (sem Docker)

```bash
npm install
```

## Migrations

Executar dentro do container (via Make):

```bash
make migrate
```

Ou localmente (com SQL Server acessível):

```bash
npm run migration:run
```

Reverter última migration:

```bash
npm run migration:revert
```

## Seed — Usuário Padrão

Cria o usuário `aivacol@aivacol.com` com senha `Aivacol@123`:

```bash
make seed
# ou localmente:
npm run seed
```

## Autenticação

### POST /auth/login

```bash
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"aivacol@aivacol.com","password":"Aivacol@123"}'
```

Resposta:

```json
{ "access_token": "<JWT>" }
```

Use o token no header `Authorization: Bearer <JWT>` em todas as rotas protegidas.

## Rotas de Brands (Bônus)

Todas as rotas exigem JWT.

```bash
# Criar marca
POST /brands
{ "name": "Toyota" }

# Listar marcas
GET /brands

# Buscar por ID
GET /brands/:id

# Atualizar
PATCH /brands/:id
{ "name": "Toyota Motors" }

# Remover (erro 400 se houver modelos vinculados)
DELETE /brands/:id
```

## Rotas de Models

Todas as rotas exigem JWT. O campo `brand_id` é opcional e associa o modelo a uma marca.

```bash
# Criar (com brand opcional)
POST /models
{ "name": "Corolla", "brand_id": 1 }

# Listar
GET /models

# Buscar por ID
GET /models/:id

# Atualizar
PATCH /models/:id
{ "brand_id": 2 }

# Remover (erro 400 se houver veículos vinculados)
DELETE /models/:id
```

> Ao remover uma brand, os modelos associados têm `brand_id` definido como `NULL` automaticamente (ON DELETE SET NULL).

## Rotas de Vehicles

Todas as rotas exigem JWT.

```bash
# Criar
POST /vehicles
{
  "license_plate": "ABC-1234",
  "chassis": "9BWZZZ377VT004251",
  "renavam": "12345678900",
  "year": 2022,
  "model_id": 1
}

# Listar (usa cache Redis)
GET /vehicles

# Buscar por ID (usa cache Redis)
GET /vehicles/:id

# Atualizar (invalida cache)
PATCH /vehicles/:id
{ "year": 2023 }

# Remover (invalida cache)
DELETE /vehicles/:id
```

## Cache Redis

O cache é aplicado nas consultas de veículos:

- `GET /vehicles` → chave `vehicles:list`
- `GET /vehicles/:id` → chave `vehicles:item:{id}`

TTL configurável via `CACHE_TTL_SECONDS` (padrão: 300 segundos).

O cache é **invalidado automaticamente** ao criar, atualizar ou remover um veículo.

## Mensageria RabbitMQ (Bônus)

A cada operação de criação, atualização ou remoção de veículo, um evento é publicado na fila `fleet_events`.

Formato do evento:

```json
{
  "event": "vehicle.created",
  "vehicle_id": 1,
  "user_id": 1,
  "timestamp": "2026-06-09T01:46:39.703Z"
}
```

Eventos publicados: `vehicle.created`, `vehicle.updated`, `vehicle.deleted`.

O serviço opera com **degradação graciosa**: se o RabbitMQ estiver indisponível no startup, a API continua funcionando normalmente e registra apenas um aviso no log.

### Painel de administração do RabbitMQ

Acesse http://localhost:15672 com as credenciais `guest` / `guest` para visualizar as filas e mensagens em tempo real.

## Auditoria MongoDB (Bônus)

Todas as operações relevantes são registradas na coleção `audit_logs` do banco `fleet_audit` no MongoDB.

Operações auditadas: `user.login`, `brand.created/updated/deleted`, `model.created`, `vehicle.created/updated/deleted`.

Cada registro contém:

```json
{
  "action": "vehicle.created",
  "resource": "vehicles",
  "resource_id": 1,
  "user_id": 1,
  "metadata": {},
  "created_at": "2026-06-09T01:46:39.703Z"
}
```

O serviço opera com **degradação graciosa**: se o MongoDB estiver indisponível, a operação principal não é afetada.

Para consultar os logs via container:

```bash
docker compose exec mongodb mongosh fleet_audit --eval \
  'db.audit_logs.find().sort({created_at:-1}).limit(20).pretty()'
```

## Documentação Swagger

Após subir o projeto, acesse http://localhost:3000/docs para a documentação interativa completa da API. Todas as rotas estão documentadas com exemplos de request/response e suporte a autenticação JWT Bearer.

## Testes

```bash
npm test
npm run test:watch
npm run test:cov
```

Ou via Make (a partir da raiz do repositório):

```bash
make test
make test-cov
```

Suítes de testes (51 testes, 8 suítes):

- `AuthService` — autenticação válida, senha inválida, e-mail inexistente
- `ModelsService` — CRUD completo, associação com brand, bloqueio de remoção com veículos vinculados
- `VehiclesService` — CRUD completo, duplicidade de placa/chassi/renavam, cache Redis, eventos RabbitMQ, auditoria
- `BrandsService` — CRUD completo, bloqueio de remoção com modelos vinculados
- `MessagingService` — publicação de eventos, degradação graciosa sem RabbitMQ
- `AuditService` — registro de auditoria, degradação graciosa sem MongoDB
- `CreateVehicleDto` — validações de campos obrigatórios e tipos
- `AppController` — health check

## Estrutura do Projeto

```
src/
├── auth/               # Autenticação JWT
├── users/              # Entidade e serviço de usuários
├── brands/             # CRUD de marcas (bônus)
├── models/             # CRUD de modelos de veículos
├── vehicles/           # CRUD de veículos com cache Redis
├── cache/              # CacheModule (ioredis)
├── messaging/          # MessagingModule — RabbitMQ (bônus)
├── audit/              # AuditModule — MongoDB (bônus)
├── common/             # Decorators reutilizáveis
└── database/
    ├── data-source.ts  # Configuração TypeORM CLI
    ├── migrations/     # Migrations versionadas
    └── seeds/          # Seed do usuário padrão
```
