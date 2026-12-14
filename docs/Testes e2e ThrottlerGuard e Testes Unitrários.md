# Guia de Testes — Backend

## Pré-requisitos
- [Node.js](https://nodejs.org/) (v18+)
- [Docker](https://www.docker.com/) (ou PostgreSQL local)
- `npm`

## 1. Clonar o repositório
```bash
git clone https://github.com/luscas737/Sistema-Para-Denunciar-Problemas-Urbanos
cd Sistema-Para-Denunciar-Problemas-Urbanos
```

## 2. Instalar dependências

### Backend
```bash
cd backend
npm install
npm install --save-dev supertest @types/supertest
```

## 3. Configurar variáveis de ambiente

Copie o arquivo de exemplo:
```bash
cd backend
cp .env.example .env
```

## 4. Subir o banco de dados local via Docker (PostgreSQL)

```bash
docker run --name denuncias-db -e POSTGRES_PASSWORD=senha123 -e POSTGRES_DB=denuncias -p 5432:5432 -d postgres:15
```

## 5. Rodar as migrations

```bash
npm run migration:run
```

> Isso cria as tabelas e aplica o `DEFAULT gen_random_uuid` nas colunas `id`.

## 6. Executar os testes

### Testes E2E (3/3 devem passar)
```bash
npx jest src/app.e2e.spec.ts --runInBand
```

### Testes unitários (42/42 devem passar)
```bash
npx jest src/denuncias/denuncias.service.spec.ts src/encaminhamentos/encaminhamentos.service.spec.ts
```

### Verificação de tipos (sem erros)
```bash
npx tsc --noEmit
```
