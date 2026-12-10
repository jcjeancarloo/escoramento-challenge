# Escoramento.com — Desafio Técnico Full Stack

Sistema de gerenciamento de solicitações de aluguel de equipamentos. Clientes enviam solicitações com documentos; operadores internos revisam, atualizam e acompanham as solicitações.

## Documentos do projeto

- `docs/source/Teste_Tecnico_Escoramento.pdf`: desafio original fornecido para este exercício.
- `docs/PROJECT_SCOPE.md`: requisitos estruturados extraídos do desafio.
- `docs/EXECUTION_BRIEF.md`: abordagem de execução e portas de decisão.
- `docs/architecture/`: design de sistema aprovado e registros de decisões arquiteturais.

## 1. Descrição do Projeto

Aplicação full stack para uma empresa de locação de equipamentos (escoramento). Clientes cadastram solicitações de aluguel, anexam até cinco documentos e recebem um identificador e um token de consulta para acompanhar o status. Uma área administrativa (simulada) permite listar, filtrar, visualizar detalhes, editar dados cadastrais e alterar o status das solicitações seguindo regras de transição de estado.

O back-end expõe uma API REST (Fastify) com validação via Zod, persistência em MongoDB e armazenamento de arquivos com driver local em desenvolvimento (S3 em produção). O front-end é Next.js com TypeScript (App Router).

## 2. Tecnologias

- **Frontend:** Next.js 16 (App Router) + TypeScript, React 19, Tailwind CSS, shadcn/ui, React Hook Form, TanStack Query, Zustand
- **Backend:** Node.js, Fastify, Fastify Type Provider Zod, MongoDB (driver nativo), bcryptjs, file-type (validação por magic bytes)
- **Contratos compartilhados:** Zod schemas em `packages/contracts`, consumidos por front-end e back-end
- **Testes:** Vitest (contratos e integração da API), Playwright (E2E do front-end)
- **Monorepo:** pnpm workspaces (`apps/api`, `apps/front-escora`, `packages/contracts`)

## 3. Estrutura do Repositório

```
apps/
  api/                 # API Fastify (routes, services, repositories, models, plugins)
  front-escora/        # Next.js App Router (cliente + admin)
packages/
  contracts/           # Schemas Zod compartilhados (fonte única de contratos)
docs/
  PROJECT_SCOPE.md
  EXECUTION_BRIEF.md
  architecture/        # ADRs e decisões arquiteturais
```

## 4. Pré-requisitos

- **Node.js 24+**
- **pnpm 12+**
- **MongoDB 7+** (instalação local ou serviço externo acessível pelo host)

> **Nota:** Docker e Docker Compose **não são mais necessários** para desenvolvimento local. Os Dockerfiles e `docker-compose.yaml` de produção são preservados para CI/deploy. MinIO foi removido — desenvolvimento usa armazenamento local em `.data/attachments` por padrão.

## 5. Configuração e Variáveis de Ambiente

### 5.1 Instalar dependências

```bash
pnpm install
```

### 5.2 Copiar arquivos de exemplo de ambiente

```bash
cp apps/api/.env.example apps/api/.env
cp apps/front-escora/.env.example apps/front-escora/.env.local
```

### 5.3 API (`apps/api/.env`)

```env
# Servidor
NODE_ENV=development
PORT=3001
HOST=0.0.0.0

# MongoDB
MONGODB_URI=mongodb://localhost:27017
MONGODB_DB=escoramento

# File storage driver: 'local' (dev default), 's3' (AWS S3)
FILE_STORAGE_DRIVER=local

# Local storage directory (used when FILE_STORAGE_DRIVER=local)
LOCAL_STORAGE_DIR=.data/attachments

# AWS S3 (used when FILE_STORAGE_DRIVER=s3)
AWS_REGION=us-east-1
S3_BUCKET=escoramento
# S3_ENDPOINT=https://s3.us-east-1.amazonaws.com
# AWS_ACCESS_KEY_ID=...
# AWS_SECRET_ACCESS_KEY=...

# Auth
JWT_SECRET=dev-secret-change-in-production
ADMIN_EMAIL=admin@escoramento.local
ADMIN_PASSWORD_HASH=$2b$12$LQv3c1yqBWVHxkd0LHAkCOYz6TtxMQJqhN8/LewdBPj/RK.PZvO.S
```

### 5.4 Front-end (`apps/front-escora/.env.local`)

```env
# URL da API (padrão funciona com desenvolvimento local)
NEXT_PUBLIC_API_URL=http://localhost:3001
```

> **Segurança:** não commite `.env` nem credenciais reais. `JWT_SECRET` deve ser alterado em produção.

## 6. Como Executar

### Desenvolvimento local

Inicie o MongoDB (se não estiver rodando):

```bash
mongod
```

Ou aponte `MONGODB_URI` para um serviço externo no `apps/api/.env`.

Execute os dois serviços (terminais separados):

```bash
# Terminal 1: API (http://localhost:3001)
pnpm --filter=api dev

# Terminal 2: Web (http://localhost:3000)
pnpm --filter=front-escora dev
```

Os serviços estarão disponíveis em:
- **Web (Frontend)**: http://localhost:3000
- **API (Backend)**: http://localhost:3001
- **Health check API**: http://localhost:3001/health

### Produção (Docker)

Os Dockerfiles e `docker-compose.yaml` originais são mantidos para CI/deploy:

```bash
docker compose up --build
# ou
pnpm docker:up
```

## 7. Autenticação e Rastreamento

### Área pública (cliente)

- Token de consulta aleatório, criptograficamente seguro (32 bytes, base64url), gerado na criação da solicitação.
- Apenas o hash bcrypt do token é armazenado (`consultationTokenHash`); o token bruto é retornado **uma vez** na resposta de criação.
- A consulta pública verifica o token via `bcrypt.compare` e retorna apenas campos de identificação e status (sem PII do cliente nem acesso a anexos).

### Área administrativa (simulada)

- Login simulado com credenciais fixas (`admin@escora.demo` / `escora123`).
- Sessão mantida em `sessionStorage` do navegador.
- Nenhum JWT, cookie ou token de API é usado no front-end admin.
- Documentado como simplificação do desafio — sem registro, reset de senha ou RBAC.

### Credenciais padrão do admin

- **Email**: `admin@escora.demo`
- **Senha**: `escora123`

## 8. Endpoints da API

### Endpoints públicos (cliente)

| Método | Caminho | Descrição |
|--------|---------|-----------|
| `POST` | `/api/public/requests` | Criar solicitação com anexos opcionais (multipart/form-data) |
| `GET` | `/api/public/requests/:requestId/track` | Consultar status por `requestId` + parâmetro `token` na query |

#### Criar solicitação

```bash
curl -X POST http://localhost:3001/api/public/requests \
  -F "name=John Doe" \
  -F "email=john@example.com" \
  -F "phone=+5511999999999" \
  -F "description=Need scaffolding for 2 weeks" \
  -F "files=@document.pdf"
```

Resposta (201):
```json
{
  "requestId": "uuid-v4",
  "consultationToken": "base64url-random-token",
  "status": "PENDING",
  "createdAt": "2026-12-07T10:30:00.000Z",
  "message": "Request created successfully. Save your consultation token — it cannot be recovered."
}
```

#### Acompanhar solicitação

```bash
curl "http://localhost:3001/api/public/requests/<requestId>/track?token=<consultationToken>"
```

### Endpoints administrativos

| Método | Caminho | Descrição |
|--------|---------|-----------|
| `GET` | `/api/admin/requests` | Lista paginada com filtro de status |
| `GET` | `/api/admin/requests/:id` | Detalhe da solicitação com anexos |
| `PATCH` | `/api/admin/requests/:id` | Atualiza campos do cliente + descrição |
| `PATCH` | `/api/admin/requests/:id/status` | Altera status (transições validadas) |
| `POST` | `/api/admin/requests/:id/attachments` | Upload de anexo(s) (multipart) |
| `DELETE` | `/api/admin/requests/:id/attachments/:fileId` | Remove anexo |
| `GET` | `/api/admin/requests/:id/attachments/:fileId` | URL de download assinada (expira em 5 min) |

## 9. Decisões Técnicas

### Arquitetura: Monorepo com pnpm Workspaces

Repositório único com `apps/api` (Fastify), `apps/front-escora` (Next.js) e `packages/contracts` (schemas Zod compartilhados). Escolhido para evitar drift de contratos entre front-end e back-end e centralizar configuração.

### Backend: API Fastify Separada

Separação limpa do front-end Next.js, lógica de domínio testável sem servidor HTTP, TypeScript nativo e integração Zod via `fastify-type-provider-zod`.

### Armazenamento de arquivos

- Driver local em desenvolvimento (`.data/attachments`, fora de `public/`); driver S3 (AWS SDK v3) em produção.
- Upload de buffer com `ContentLength` conhecido; validação por magic bytes via `file-type` nos primeiros 4KB.
- Máximo 5 arquivos por solicitação, 10 MB por arquivo, tipos PDF/PNG/JPEG.
- Chaves de armazenamento geradas pelo backend (UUID), independentes do nome original.
- Download via URL pré-assinada (5 min) ou endpoint controlado da API.

### Consistência MongoDB/Storage

Estratégia com ações compensatórias: se o upload falhar, o MongoDB não é modificado; se o MongoDB falhar após o upload, o objeto armazenado é deletado compensatoriamente. Objetos órfãos são logados para limpeza manual (fora de escopo do desafio).

### Contratos da API

Fonte única da verdade em `packages/contracts`, com validação em tempo de execução no Fastify e importação de tipos no front-end.

### Rastreamento público

Identificador único + token de alta entropia; apenas hash armazenado; resposta exclui PII e anexos.

## 10. Testes

O monorepo usa **Vitest** para contratos e testes de integração da API, e **Playwright** para E2E do front-end.

```bash
# Contratos + API (unitários e integração HTTP, sem Playwright)
pnpm test

# Apenas Playwright E2E (requer API em localhost:3001 e Next.js em localhost:3000)
pnpm test:e2e

# Todas as suítes, incluindo E2E
pnpm test:all

# Por pacote
pnpm --filter=contracts test   # Zod schema validation (unit)
pnpm --filter=api test         # API integration (mongodb-memory-server)
pnpm --filter=front-escora test:e2e  # Frontend E2E (Playwright)
```

### Pré-requisitos por suíte

- **Contratos (`packages/contracts`)**: sem dependências externas, roda com `pnpm install`.
- **API (`apps/api`)**: testes de integração usam `mongodb-memory-server` (MongoDB real em memória), não precisam de MongoDB instalado.
- **Frontend E2E (`apps/front-escora`)**: os testes E2E chamam a API real em `http://localhost:3001` e navegam pelo Next.js em `http://localhost:3000`. Antes de rodar, inicie ambos os serviços.

### Cobertura

- **Contratos**: validação de schemas Zod (requests, anexos, transições de status, paginação).
- **API (integração HTTP)**: criação pública com anexos, validação de tipo/tamanho/limite de arquivos, rastreamento público, listagem paginada e filtro por status, detalhe/atualização/mudança de status admin, upload/remoção/download de anexos.
- **Frontend E2E**: fluxos de cliente (criação, validação de arquivo), rastreamento, login admin e upload de anexos, todos contra a API real.

### Fora de escopo (intencionalmente)

Sem CI/CD, sem AWS S3 real (S3 testado com mock), sem testes de componente (React Testing Library), sem 100% de cobertura, sem testes de desempenho/carga.

## 11. Uso de IA

Este projeto foi desenvolvido com assistência de ferramentas de IA (agente de programação baseado em LLM), utilizada para estruturação do projeto, geração de código inicial, revisão de implementações e apoio na escrita de testes e documentação.

Toda saída gerada foi revisada antes da inclusão no repositório: leitura completa do código gerado, execução de typecheck, lint, build e testes, e verificação contra os requisitos do desafio. Código gerado foi tratado como rascunho — lógica, tratamento de erros, segurança e alinhamento com os requisitos foram verificados manualmente.

Resultados de validação observados:
- **Contratos**: 125 testes passando
- **API**: 155 testes passando
- **E2E (Playwright)**: 6 testes passando
- **Typecheck**: aprovado em todos os pacotes
- **Build**: aprovado

Nenhum resultado de teste foi afirmado sem execução real. Nenhuma afirmação de cobertura de 100% ou de qualidade de produção é feita neste desafio.

## 12. Limitações Conhecidas e Próximas Melhorias

### Limitações atuais

1. **Autenticação de admin simulada** — usuário único, sem registro/reset/RBAC, segredo JWT com padrão fixo.
2. **Sem recuperação de token de consulta** — o token é mostrado uma vez na criação e não pode ser recuperado.
3. **Sem API de substituição de arquivo** — apenas adicionar/deletar anexos; substituição = delete + add.
4. **Sem limpeza periódica de órfãos de storage** — transações compensatórias são logadas, mas não automatizadas.
5. **Sem rate limiting** — endpoints públicos create/track podem ser abusados.
6. **Sem audit logging** — histórico de status rastreia transições, mas não todas as ações do admin.
7. **Testes de integração S3 não são obrigatórios** — adapter S3 testado com mock; integração com AWS real é opcional.

### Melhorias com mais tempo

1. Autenticação aprimorada (multi-admin, recuperação de senha, sessão, trilha de auditoria).
2. Rate limiting, logging estruturado (Pino), endpoints de métricas/health.
3. Endpoint de substituição de arquivo, operações em lote, preview/thumbnails de imagens.
4. Tracing distribuído, correlation IDs, rastreamento de erros.
5. CI/CD (lint, typecheck, test, build, publicação de imagem Docker).
6. Versionamento de API (namespace `/v1/`).
7. Internacionalização completa (pt-BR/EN).

## Licença

MIT — Submissão de desafio para fins de avaliação.