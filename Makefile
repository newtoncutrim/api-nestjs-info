.PHONY: setup up down logs restart clean migrate seed seed-vehicles test test-cov format lint

setup:
	@$(MAKE) -C api setup

up:
	@$(MAKE) -C api up

down:
	@$(MAKE) -C api down

logs:
	@$(MAKE) -C api logs

restart:
	@$(MAKE) -C api restart

migrate:
	@$(MAKE) -C api migrate

seed:
	@$(MAKE) -C api seed

seed-vehicles:
	@$(MAKE) -C api seed-vehicles

test:
	@$(MAKE) -C api test

test-cov:
	@$(MAKE) -C api test-cov

format:
	@$(MAKE) -C api format

lint:
	@$(MAKE) -C api lint

clean:
	@$(MAKE) -C api clean
