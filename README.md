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
| Testes | Jest (unitários) |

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
| API REST | http://localhost:3000 |
| Documentação Swagger | http://localhost:3000/docs |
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
make test          # rodar testes unitários
make test-cov      # rodar testes com cobertura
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
- [ ] **Frontend Angular** — interface de login, listagem e CRUD de veículos
- [ ] **Testes no frontend** — testes unitários dos componentes Angular

---

## Screenshots

### Documentação Swagger (`/docs`)

<!-- cole aqui o print da documentação Swagger em pé -->

---

### Testes de back-end (`make test-cov`)

<!-- cole aqui o print da cobertura de testes rodando no terminal -->

---

### Frontend — tela de login

<!-- cole aqui o print da tela de login do Angular -->

---

### Frontend — listagem de veículos

<!-- cole aqui o print da listagem de veículos -->

---

### Testes do frontend

<!-- cole aqui o print dos testes do Angular rodando -->
