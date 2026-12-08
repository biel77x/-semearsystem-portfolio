# SemearSystem — Portfolio Edition

**Gabriel Martins Barros | Projeto de portfólio para o Bootcamp Santander de Cibersegurança**

Edição demonstrativa e independente, baseada em módulos selecionados do SemearSystem V941.13. O objetivo é apresentar desenvolvimento de software, regras de negócio, privacidade e testes de autorização de forma segura.

> Não é a versão de produção. Nenhum cadastro, credencial, banco real, dispositivo biométrico, pagamento, gateway de catraca ou integração de terceiros foi incluído.

## Funcionalidades

- Painel de alunos, pesquisa e monitor de acesso simulado.
- Renovação demonstrativa, confirmação explícita, idempotência e registro de auditoria.
- Perfis de administrador e colaborador, com restrição do financeiro.
- PDF de duas páginas (anamnese e PAR-Q) com informações fictícias, sem assinatura real.
- Reutilização dos módulos de situação do aluno, validação de datas, questionário e PDF da versão privada.

## Tecnologias

React · TypeScript/JavaScript · Vite · Vitest · Node.js · jsPDF · GitHub Actions.

## Executar localmente

Requisitos: Node.js 22.12+ (recomendado Node 24), npm e Git.

```bash
npm install
npm run dev
```

Abra o endereço exibido pelo Vite. Escolha os perfis simulados no cabeçalho. A interface usa dados em memória; F5 restaura o cenário inicial e conserva a seção no hash da URL. Nenhuma API externa é necessária.

## Verificação e laboratório

```bash
npm run check
npm run lab
```

O comando de verificação executa a triagem de segredos, TypeScript, testes automatizados e build. O laboratório HTTP separado escuta exclusivamente em `127.0.0.1:19131`. Não é usado pela interface pública e não deve ser exposto na rede. Consulte [arquitetura e exemplos](docs/ARCHITECTURE.md), [modelo de ameaças](docs/THREAT-MODEL.md) e [política de segurança](SECURITY.md).

## Demonstração no GitHub Pages

Após revisão dos arquivos e publicação do repositório, em **Settings → Pages → Build and deployment → Source**, escolha **GitHub Actions**. Na aba **Actions**, execute manualmente o workflow **Publish demo to Pages**. O Pages publica somente os arquivos estáticos de `dist`. O laboratório não será publicado.

## Limitações e privacidade

Os perfis da UI são selecionáveis deliberadamente; o navegador não é uma fronteira de segurança. O laboratório permite selecionar um perfil fictício para testar autorização em servidor, não simula autenticação de identidade real. Os dados são descartáveis. Os PDFs são exemplos, não documentos médicos, financeiros ou prescrições válidas. Não inclua dados pessoais reais, chaves ou segredos nos commits. A triagem automatizada é complementar à revisão humana. O lockfile deve ser produzido pelo primeiro `npm install` e pode ser versionado após revisão.

## English overview

SemearSystem is an isolated portfolio edition of a gym management project. It demonstrates domain rules, role and resource authorization, synthetic datasets, PDF generation, automated tests and an optional loopback-only security lab. The public UI uses no production data or services. See the documentation for the trust boundaries and limitations.

**Author:** Gabriel Martins Barros.
