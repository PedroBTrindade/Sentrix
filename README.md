# Sentrix

Controle de acesso inteligente (demonstração funcional).
**Front:** React + Vite + React Router · **Back:** Java 21 + Spring Boot 3 (Web, Validation, JDBC, JWT) · **Banco:** PostgreSQL.

```
Dockerfile        build único: compila o React e embute no JAR do Spring Boot
backend/          API REST (/api/...), schema.sql é aplicado na inicialização
frontend/         SPA (rotas: /login /cadastro / /portas/:id /alertas /perfil)
```

## Deploy no Render (um único Web Service)

1. Suba esta pasta para um repositório no GitHub.
2. No Render: **New → Web Service** → escolha o repositório → **Runtime: Docker** (ele usa o `Dockerfile` da raiz).
3. Em **Environment**, crie:
   | Variável | Valor |
   |---|---|
   | `DATABASE_URL` | a **Internal Database URL** do seu Postgres (Render → banco → Connections) |
   | `JWT_SECRET` | uma string longa e aleatória (ex.: `openssl rand -hex 32`) |
4. **Health Check Path:** `/api/health`.
5. Deploy. As tabelas são criadas sozinhas (`schema.sql`) e a conta `demo@sentrix.com` / `123456` é semeada.

> Use a *Internal* URL quando o serviço e o banco estão na mesma região (Oregon). A *External* também funciona (SSL é ligado automaticamente), útil para rodar local.

## Rodar localmente

```bash
# back (precisa de um Postgres; pode usar a External Database URL do Render)
cd backend
DATABASE_URL='postgresql://USUARIO:SENHA@HOST/BANCO' JWT_SECRET=dev mvn spring-boot:run

# front (outro terminal) – proxy /api → localhost:8080
cd frontend
npm install && npm run dev        # http://localhost:5173
```

## Front em outro domínio (opcional)
Defina `VITE_API_URL=https://seu-back.onrender.com` no build do front e `CORS_ORIGINS=https://seu-front.onrender.com` no back.

## API (resumo)
Públicas: `POST /api/login`, `/api/cadastro`, `/api/visitante`, `GET /api/health`.
Com `Authorization: Bearer <token>`: `GET /api/me`, `GET /api/estado`, `POST /api/portas` (cadastrar por código),
`POST /api/portas/{id}/abrir | trancar | porta | energia`, `DELETE /api/portas/{id}`, `DELETE /api/alertas`.

Códigos de tranca de demonstração: `PRI-1001`, `GAR-2305` (já vêm na conta), `ESC-4821` (para cadastrar).
Contas de visitante são apagadas após 24 h.
