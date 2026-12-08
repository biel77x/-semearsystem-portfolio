# Modelo de ameaças — SemearSystem

| Risco | Mecanismo demonstrado | Limite |
|---|---|---|
| Exposição de dados pessoais | Dados sintéticos, exclusão de configuração real | Revisão humana ainda necessária |
| Escalada por cabeçalho adulterado | Papel do token, não do cabeçalho X-Role | Sessão fictícia selecionável |
| Acesso a relatório/recurso sem autorização | Projeção e autorização no servidor de laboratório | Nenhuma identidade real |
| Origem web inesperada | Restrição de Host e Origin, sem CORS | Não é serviço público |
| Reuso de token após logout | Remoção da sessão; expiração em 15 minutos | Armazenamento em memória |
| Recebimento duplicado ou inválido | Chave de idempotência, confirmação e comparação do valor esperado | Fluxo de exemplo, não transação de produção |
| Conexões externas pela demonstração | CSP na build estática, sem código de integração | Ferramentas de desenvolvimento e dependências devem ser revisadas |

Fora do escopo: testes contra equipamentos ou serviços reais, gestão de identidade de produção, persistência, auditoria imutável, pentest, revisão completa de dependências, disponibilidade sob carga e certificação de conformidade. O laboratório deve permanecer no loopback. Nenhum teste exige acesso a uma terceira parte.
