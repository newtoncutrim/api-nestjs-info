.PHONY: setup up down logs logs-front restart clean migrate seed seed-vehicles test test-cov test-front format lint

APP_PORT      := 3000
FRONT_PORT    := 4200
SWAGGER_PATH  := /docs
RABBITMQ_PORT := 15672
DB_PASSWORD   := YourStrong@Passw0rd

setup:
	@echo "Copiando arquivo de ambiente..."
	@if [ ! -f api/.env ] || [ ! -s api/.env ]; then \
		cp api/.env.example api/.env; \
		echo "Arquivo api/.env criado a partir do api/.env.example."; \
	else \
		echo "Arquivo api/.env ja existe, pulando..."; \
	fi
	@echo ""
	@echo "Subindo todos os servicos (api + front + dependencias)..."
	@docker compose up -d --build
	@echo ""
	@echo "Sincronizando dependencias no container da API..."
	@docker compose exec -T app npm install --silent
	@echo ""
	@echo "Sincronizando dependencias no container do Frontend..."
	@docker compose exec -T front npm install --silent
	@echo ""
	@echo "Aguardando SQL Server inicializar completamente..."
	@sleep 20
	@echo "Criando banco de dados fleet_db (se nao existir)..."
	@docker compose exec -T sqlserver /opt/mssql-tools18/bin/sqlcmd \
		-S localhost -U sa -P "$(DB_PASSWORD)" -No \
		-Q "IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'fleet_db') CREATE DATABASE fleet_db" \
		|| (sleep 10 && docker compose exec -T sqlserver /opt/mssql-tools18/bin/sqlcmd \
			-S localhost -U sa -P "$(DB_PASSWORD)" -No \
			-Q "IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'fleet_db') CREATE DATABASE fleet_db")
	@echo ""
	@echo "Executando migrations..."
	@docker compose exec -T app npm run migration:run
	@echo ""
	@echo "Executando seed do usuario padrao..."
	@docker compose exec -T app npm run seed
	@echo ""
	@echo "Executando seed de marcas, modelos e veiculos..."
	@docker compose exec -T app npm run seed:vehicles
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
	@docker compose up -d

down:
	@docker compose down

logs:
	@docker compose logs -f app

logs-front:
	@docker compose logs -f front

restart:
	@docker compose restart app

migrate:
	@docker compose exec app npm run migration:run

seed:
	@docker compose exec app npm run seed

seed-vehicles:
	@docker compose exec app npm run seed:vehicles

test:
	@docker compose exec -T app npm test

test-cov:
	@docker compose exec -T app npm run test:cov

test-front:
	@docker compose exec -T front npx ng test --watch=false

format:
	@docker compose exec -T app npm run format

lint:
	@docker compose exec -T app npm run lint

clean:
	@docker compose down -v --remove-orphans
