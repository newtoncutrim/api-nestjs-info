.PHONY: setup up down logs restart clean migrate seed seed-vehicles test test-cov test-front format lint

APP_PORT    := 3000
FRONT_PORT  := 4200
SWAGGER_PATH := /docs
RABBITMQ_PORT := 15672
DB_PASSWORD := YourStrong@Passw0rd

setup:
	@echo "Copiando arquivo de ambiente..."
	@if [ ! -f .env ] || [ ! -s .env ]; then \
		cp .env.example .env; \
		echo "Arquivo .env criado a partir do .env.example."; \
	else \
		echo "Arquivo .env ja existe, pulando..."; \
	fi
	@echo ""
	@echo "Subindo todos os servicos (api + front + dependencias)..."
	@docker compose -f ../docker-compose.yml up -d --build
	@echo ""
	@echo "Sincronizando dependencias no container da API..."
	@docker compose -f ../docker-compose.yml exec -T app npm install --silent
	@echo ""
	@echo "Aguardando SQL Server inicializar completamente..."
	@sleep 20
	@echo "Criando banco de dados fleet_db (se nao existir)..."
	@docker compose -f ../docker-compose.yml exec -T sqlserver /opt/mssql-tools18/bin/sqlcmd \
		-S localhost -U sa -P "$(DB_PASSWORD)" -No \
		-Q "IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'fleet_db') CREATE DATABASE fleet_db" \
		|| (sleep 10 && docker compose exec -T sqlserver /opt/mssql-tools18/bin/sqlcmd \
			-S localhost -U sa -P "$(DB_PASSWORD)" -No \
			-Q "IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'fleet_db') CREATE DATABASE fleet_db")
	@echo ""
	@echo "Executando migrations..."
	@docker compose -f ../docker-compose.yml exec -T app npm run migration:run
	@echo ""
	@echo "Executando seed do usuario padrao..."
	@docker compose -f ../docker-compose.yml exec -T app npm run seed
	@echo ""
	@echo "========================================================"
	@echo "  Projeto iniciado com sucesso!"
	@echo "========================================================"
	@echo ""
	@echo "  Frontend (Angular):   http://localhost:$(FRONT_PORT)"
	@echo "  API REST:             http://localhost:$(APP_PORT)"
	@echo "  Documentacao Swagger: http://localhost:$(APP_PORT)$(SWAGGER_PATH)"
	@echo "  RabbitMQ (admin):     http://localhost:$(RABBITMQ_PORT)"
	@echo ""
	@echo "  Credencial padrao:"
	@echo "    email: aivacol@aivacol.com"
	@echo "    senha: Aivacol@123"
	@echo "========================================================"

up:
	@docker compose -f ../docker-compose.yml up -d

down:
	@docker compose -f ../docker-compose.yml down

logs:
	@docker compose -f ../docker-compose.yml logs -f app

logs-front:
	@docker compose -f ../docker-compose.yml logs -f front

restart:
	@docker compose -f ../docker-compose.yml restart app

migrate:
	@docker compose -f ../docker-compose.yml exec app npm run migration:run

seed:
	@docker compose -f ../docker-compose.yml exec app npm run seed

seed-vehicles:
	@docker compose -f ../docker-compose.yml exec app npm run seed:vehicles

test:
	@docker compose -f ../docker-compose.yml exec -T app npm test

test-cov:
	@docker compose -f ../docker-compose.yml exec -T app npm run test:cov

test-front:
	@docker compose -f ../docker-compose.yml exec -T front npx ng test --watch=false

format:
	@docker compose -f ../docker-compose.yml exec -T app npm run format

lint:
	@docker compose -f ../docker-compose.yml exec -T app npm run lint

clean:
	@docker compose -f ../docker-compose.yml down -v --remove-orphans
