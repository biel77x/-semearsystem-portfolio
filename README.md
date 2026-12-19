<p align="center"><img src="public/semear-natal.webp" width="300" alt="Semear Fitness"></p>

# SemearSystem · Gestão e controle de acesso

## Portfólio para o Santander

1. [Semear Jornada · abra a demonstração interativa](https://biel77x.github.io/-semearsystem-portfolio/central.html)
2. [SemearSystem · veja o código, os testes e a documentação](https://github.com/biel77x/-semearsystem-portfolio)

[Central de Segurança](https://biel77x.github.io/-semearsystem-portfolio/central.html#soc) · [Aplicação React](https://biel77x.github.io/-semearsystem-portfolio/)

**Gabriel Martins Barros** · Portfólio de cibersegurança aplicada · Santander Bootcamp

[![Verificação automatizada](https://github.com/biel77x/-semearsystem-portfolio/actions/workflows/ci.yml/badge.svg)](https://github.com/biel77x/-semearsystem-portfolio/actions/workflows/ci.yml)
[Modelo de ameaças](docs/THREAT-MODEL.md) · [Arquitetura](docs/ARCHITECTURE.md) · [Segurança](SECURITY.md)

Na recepção de uma academia, a equipe precisa conferir quem pode entrar sem expor o histórico financeiro. Esta demonstração separa essas permissões e mostra como evitar que uma confirmação repetida gere dois recebimentos.

O [SemearGym Mobile e Professores](https://github.com/biel77x/semeargym-portfolio) complementa o caso com consulta e edição de fichas de treino.

> Recorte independente da versão V941.13 com dados fictícios. Os dois projetos rodam separadamente, sem conexão com a academia, biometria, serviços de pagamento ou cadastros reais.

## Semear Security

[Abrir o histórico de login da administração](https://biel77x.github.io/-semearsystem-portfolio/central.html?v=security1#security)

Simule um login pelo iPhone e confira a prévia do alerta por e-mail. Reconheça o aparelho e repita o login para ver como a classificação muda. Em seguida, simule um acesso pelo tablet, encerre a sessão e consulte a auditoria. A demonstração usa dados fictícios em memória e exibe o e-mail localmente.

## Jornada integrada · demonstração interativa

[Central de Segurança](https://biel77x.github.io/-semearsystem-portfolio/central.html#soc) · [Recepção e catraca](https://biel77x.github.io/-semearsystem-portfolio/central.html) · [Aluno e professor](https://biel77x.github.io/-semearsystem-portfolio/central.html#mobile)

**Caso de segurança.** Como administrador, simule três falhas de login na Central. Investigue o incidente crítico. Em Sessões, confirme a identidade fictícia e desbloqueie a conta. Volte para resolver o incidente. Baixe o PDF em Auditoria.

**Segundo fator.** Em Sessões, simule a senha correta e digite o código exibido pelo celular de teste. Uma segunda sessão gera um alerta. Encerre a sessão extra antes de resolver o incidente. A simulação local ilustra o fluxo de autenticação, sem proteger uma conta real.

**Operação.** Em Recepção, renove e estorne com motivo para comparar o gráfico financeiro e os alertas. A permissão de renovação do colaborador pode ser suspensa na Central. A aba Biometria do perfil Recepção anima o leitor e o giro sem capturar dados. No celular, inscreva-se no desafio e explore o Semear Club. O professor valida a maior marca e pode consultar as respostas locais do Edits AL.

Os eventos e as alterações dos perfis existem somente na aba em uso. Os horários dos eventos seguem Recife. O histórico financeiro e o horário da sessão inicial são fictícios. O PDF contém eventos, sem códigos de login. Para manter o progresso, alterne os perfis pelo seletor da mesma aba.

Abra [central.html](public/central.html) localmente no navegador depois de baixar e extrair o projeto. Com o Vite em execução, use **Abrir jornada integrada** na tela principal.

1. Na recepção, tente a entrada de Rafa. Confirme a renovação e simule a entrada de novo. Para Dani, valide um check-in e tente usá-lo duas vezes.
2. Troque para **Aluno**. Conclua os três exercícios e envie a ficha.
3. Como **Professor**, devolva um exercício. Corrija como aluno, reenvie e aprove como professor.
4. Volte ao aluno. Confira o salto de 180 para 230 XP e compartilhe a conquista na comunidade.
5. Em **Administrador**, confira os eventos, escolha o motivo do estorno e compare o saldo e a liberação de acesso.

A jornada contém um cenário próprio em uma única aba. Trocar de perfil preserva a sessão. Recarregar reinicia os dados. Esta simulação não sincroniza abas, repositórios, a interface React original ou o laboratório HTTP. O seletor de perfis serve para demonstração. As regras locais estão em [rules.js](public/rules.js) e os [testes de fluxo](tests/flow.cjs) rodam com `node --test tests/flow.cjs`.

## Roteiro de avaliação da interface original

1. Como **Colaborador**, abra o monitor e simule a entrada dos alunos C e D. Ambos usam Pass, mas só C tem check-in válido.
2. Selecione **Administrador** e consulte o aluno B. Na data fixa da demonstração, 08/12/2026, a mensalidade venceu no dia anterior.
3. Confira o valor, confirme a renovação simulada e consulte o financeiro e a trilha de auditoria. Repita a consulta de acesso do aluno B.
4. Volte a **Colaborador** e compare as informações disponíveis.

## O que os testes verificam

| Situação | Resultado esperado | Evidência |
|---|---|---|
| Colaborador consulta o financeiro | O servidor responde com HTTP 403 e omite recebimentos da listagem de alunos | [Teste HTTP](tests/lab.test.mjs) |
| A mesma renovação é reenviada | Apenas um recebimento é registrado | [Teste de idempotência](tests/policy.test.mjs) |
| Aluno tenta entrar no dia do vencimento | O plano ainda permite entrada naquele dia | [Teste de datas](tests/policy.test.mjs) |
| Sessão encerrada é reutilizada | O servidor responde com HTTP 401 | [Teste HTTP](tests/lab.test.mjs) |

A interface permite trocar de perfil para explorar as [regras de negócio](src/domain.mjs). O [servidor local](lab/server.mjs) verifica as permissões de forma independente. Os testes usam sessões simuladas e não validam a autenticação da academia.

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
git clone https://github.com/biel77x/-semearsystem-portfolio.git
cd -semearsystem-portfolio
npm ci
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

A demonstração usa o GitHub Pages com GitHub Actions. Na aba **Actions**, execute manualmente o workflow **Publish demo to Pages**. O Pages publica somente os arquivos estáticos de `dist`. O laboratório não será publicado.

## Limitações e privacidade

Os perfis da UI são selecionáveis deliberadamente; o navegador não é uma fronteira de segurança. O laboratório permite selecionar um perfil fictício para testar autorização em servidor, não simula autenticação de identidade real. Os dados são descartáveis. Os PDFs são exemplos, não documentos médicos, financeiros ou prescrições válidas. Não inclua dados pessoais reais, chaves ou segredos nos commits. A triagem automatizada é complementar à revisão humana. O arquivo `package-lock.json` está versionado.

## English overview

SemearSystem is an isolated portfolio edition of a gym management project. It demonstrates domain rules, role and resource authorization, synthetic datasets, PDF generation, automated tests and an optional loopback-only security lab. The public UI uses no production data or services. See the documentation for the trust boundaries and limitations.

**Author:** Gabriel Martins Barros.
