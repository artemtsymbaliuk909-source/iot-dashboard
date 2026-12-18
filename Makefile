.PHONY: help run check test build clean

help:
	@echo Dostupne prikazy Makefile:
	@echo   make help  - Zobrazenie dostupnych prikazov
	@echo   make run   - Spustenie lokalneho weboveho servera
	@echo   make check - Kontrola syntaxe zdrojoveho kodu
	@echo   make test  - Spustenie automatizovanych testov
	@echo   make build - Priprava suborov na nasadenie do dist/
	@echo   make clean - Odstranenie vygenerovanych suborov

run:
	node scripts/server.js

check:
	node scripts/check.js

test:
	node --test

build:
	node scripts/build.js

clean:
	node scripts/clean.js