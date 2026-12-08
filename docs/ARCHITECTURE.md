# Arquitetura

```mermaid
flowchart LR
    Browser["Interface React • dados fictícios"] --> Domain["Regras de domínio e validação"]
    Browser --> PDF["PDF gerado localmente"]
    Test["Vitest / Node test"] --> Domain
    Test --> Lab["Laboratório HTTP local"]
    Lab --> Session["Sessão temporária / escopo"]
    Session --> Domain
```

- `src/main.tsx`: navegação, apresentação e comportamento demonstrativo.
- `src/domain.mjs`: dados sintéticos, projeções por perfil, autorização e regras.
- `lab/session-server.mjs`: sessão aleatória de 15 minutos, limite de sessões, verificação de origem, parser JSON limitado a 16 KiB, respostas sem cache.
- `lab/server.mjs`: endpoints de exemplo, autorizações verificadas no servidor.
- `tests`: testes de regras e requisições HTTP locais.
- `scripts/check-public.mjs`: triagem de arquivos e padrões de segredos, não um scanner exaustivo.
- `.github/workflows`: verificação e deploy estático opcional.

## API local

Inicie `npm run lab`. Use Node 24, por exemplo, em um segundo terminal:

```js
const base = 'http://127.0.0.1:19131';
const session = await fetch(base + '/session', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({role: 'staff'})
}).then(r => r.json());
const headers = {Authorization: 'Bearer ' + session.token};
console.log(await fetch(base + '/api/students', {headers}).then(r => r.json()));
console.log((await fetch(base + '/api/finance', {headers})).status); // 403
await fetch(base + '/session', {method: 'DELETE', headers});
```

Rotas adicionais: GET /api/finance, POST /api/renew (memberId, planId, requestId, confirmed, cents), POST /api/access (memberId).
Todos os registros do laboratório existem somente na memória do processo. Encerrar o terminal apaga o cenário.
