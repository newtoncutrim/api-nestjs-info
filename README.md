# Fleet Management API

API REST para gestão de frota de veículos construída com NestJS.

---

## Tecnologias

| Camada | Tecnologia |
|---|---|
| Framework | NestJS 11 |
| Banco relacional | SQL Server 2022 (TypeORM + migrations) |
| Cache | Redis 7 (ioredis) |
| Mensageria | RabbitMQ 3 |
| Auditoria | MongoDB 6 (Mongoose) |
| Autenticação | JWT + Passport + bcrypt |
| Documentação | Swagger / OpenAPI 3 |
| Containers | Docker + Docker Compose |
| Testes back | Jest (unitários + controller HTTP) |
| Frontend | Angular 21 + Angular Material |
| Testes front | Vitest (26 testes) |

---

## Pré-requisitos

- Docker e Docker Compose instalados
- Make instalado (`sudo apt install make` no Ubuntu/WSL)

---

## Como executar

### 1. Primeira execução (setup completo)

```bash
make setup
```

Esse comando faz tudo de uma vez:
- Copia `.env.example` → `.env`
- Sobe todos os containers (API + SQL Server + Redis + RabbitMQ + MongoDB)
- Instala dependências no container
- Cria o banco `fleet_db`
- Executa todas as migrations
- Cria o usuário padrão via seed

### 2. Subir sem rebuild (após o setup)

```bash
make up
```

### 3. Derrubar os containers

```bash
make down
```

---

## Acessos após subir

| Serviço | URL / Endereço |
|---|---|
| **Frontend Angular** | http://localhost:4200 |
| **API REST** | http://localhost:3000 |
| **Documentação Swagger** | http://localhost:3000/docs |
| RabbitMQ Admin | http://localhost:15672 (guest / guest) |
| SQL Server | localhost:1433 |
| Redis | localhost:6379 |
| MongoDB | localhost:27017 |

---

## Credencial padrão (seed)

```
email:  aivacol@aivacol.com
senha:  Aivacol@123
```

---

## Comandos úteis

```bash
make logs          # acompanhar logs da API em tempo real
make logs-front    # acompanhar logs do frontend
make test          # rodar testes unitários do backend
make test-cov      # rodar testes do backend com cobertura
make test-front    # rodar testes unitários do frontend (Vitest)
make migrate       # rodar migrations pendentes
make seed          # recriar usuário padrão
make seed-vehicles # popular veículos de exemplo
make restart       # reiniciar apenas o container da API
make clean         # derrubar containers e apagar volumes
```

---

## Rotas disponíveis

Todas as rotas (exceto `/auth/login`) exigem o header:

```
Authorization: Bearer <token>
```

| Método | Rota | Descrição |
|---|---|---|
| POST | `/auth/login` | Autenticar e obter JWT |
| GET | `/brands` | Listar marcas |
| POST | `/brands` | Criar marca |
| PATCH | `/brands/:id` | Atualizar marca |
| DELETE | `/brands/:id` | Remover marca |
| GET | `/models` | Listar modelos |
| POST | `/models` | Criar modelo |
| PATCH | `/models/:id` | Atualizar modelo |
| DELETE | `/models/:id` | Remover modelo |
| GET | `/vehicles` | Listar veículos (com cache) |
| POST | `/vehicles` | Criar veículo |
| PATCH | `/vehicles/:id` | Atualizar veículo |
| DELETE | `/vehicles/:id` | Remover veículo |

---

## Bônus implementados

- [x] **OpenAPI / Swagger** — documentação interativa em `/docs` com autenticação Bearer JWT
- [x] **Marcas de veículos** — CRUD completo de brands com associação a models e cascade `SET NULL`
- [x] **Mensageria RabbitMQ** — publicação de eventos `vehicle.created`, `vehicle.updated`, `vehicle.deleted` na fila `fleet_events` com degradação graciosa
- [x] **Frontend Angular** — interface de login, listagem e CRUD de veículos, modelos e marcas (pasta `front/`)
- [x] **Testes no frontend** — 23 testes unitários com Vitest (serviços, componentes e guards)

---

## Screenshots

### Frontend — tela de login

![Tela de login](docs/login.png)

---

### Frontend — listagem de veículos

![Listagem de veículos](docs/listagem-veiculos.png)

---

### Frontend — listagem de modelos

![Listagem de modelos](docs/listagem-modelos.png)

---

### Frontend — listagem de marcas

![Listagem de marcas](docs/listagem-marcas.png)

---

### Documentação Swagger (`/docs`)

![Swagger UI](docs/openapi.png)

---

### Testes de back-end (`make test`)

![Testes backend](docs/testes-back.png)

---

### Testes do frontend (`make test-front`)

![Testes frontend](docs/testes-front.png)
