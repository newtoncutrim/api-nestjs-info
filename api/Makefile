.PHONY: setup up down logs restart clean migrate seed seed-vehicles test test-cov format lint

APP_PORT := 3000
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
	@echo "Subindo todos os servicos (app + dependencias)..."
	@docker compose up -d --build
	@echo ""
	@echo "Sincronizando dependencias no container..."
	@docker compose exec -T app npm install --silent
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
	@echo "========================================"
	@echo "  Projeto iniciado com sucesso!"
	@echo "========================================"
	@echo ""
	@echo "  Aplicacao (API):  http://localhost:$(APP_PORT)"
	@echo "  RabbitMQ (admin): http://localhost:$(RABBITMQ_PORT)"
	@echo "  SQL Server:       localhost:1433"
	@echo "  Redis:            localhost:6379"
	@echo "  MongoDB:          localhost:27017"
	@echo ""
	@echo "  >> Acesse a API em: http://localhost:$(APP_PORT)"
	@echo "========================================"

up:
	@docker compose up -d

down:
	@docker compose down

logs:
	@docker compose logs -f app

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

format:
	@docker compose exec -T app npm run format

lint:
	@docker compose exec -T app npm run lint

clean:
	@docker compose down -v --remove-orphans
