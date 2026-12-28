# Guia de uso do Finora

## Primeiro acesso no Windows x64

Para gerar o executável a partir do repositório, siga o [README](../README.md). Abra **Finora.exe**. O navegador deve abrir em [127.0.0.1:8787](http://127.0.0.1:8787). Se preferir o PowerShell, abra a pasta extraída e execute o comando abaixo.

```powershell
.\Finora.exe
```

Mantenha a janela aberta. Use Ctrl+C para encerrar. A porta 8787 precisa estar livre. O executável é local, sem assinatura digital. É possível recompilá-lo a partir do código fornecido.

- **Experimentar sem cadastro** abre uma sessão temporária com 24 meses de exemplos. Recarregar a página ou sair descarta as mudanças.
- **Criar uma conta** grava um perfil local. Guarde o código de recuperação separado da senha. Não há envio ou verificação de e-mail. Se perder a senha e o código, não existe recuperação automática.
- Na aba **Contas**, edite o saldo inicial antes de registrar movimentações. Para migrar do Plano, exporte cada mês no programa antigo e importe os CSVs em Transações. A pasta antiga não é alterada.

## Como usar

| Tela | O que fazer |
|---|---|
| Visão geral | Mudar o mês, comparar períodos, consultar alertas, alternar o tema ou ocultar valores do painel |
| Transações | Buscar por descrição e categoria, filtrar por conta e situação, editar ou excluir. Clique na situação para confirmar ou desfazer uma realização |
| Contas | Criar carteiras e consultar o extrato de cada uma |
| Cartões | Informar apelido, conta, limite, fechamento e vencimento. Cadastre compras em Novo lançamento. Não use número real de cartão ou senha |
| Orçamentos | Limitar despesas por categoria e identificar excessos |
| Metas | Atualizar manualmente o valor guardado ou simular dois prazos sem juros |
| Calendário | Escolher um dia e consultar ou incluir lançamentos. O destaque laranja indica pendências |
| Recorrências | Criar e editar séries mensais ou excluir ocorrências individuais em Transações |
| Relatórios | Comparar receitas e despesas, consultar valores mensais ou anuais e baixar PDF, CSV ou Excel |
| Perfil | Editar nome e foto, mudar tema, baixar backup JSON e restaurar dados |

## Como interpretar os números

- O saldo total soma os saldos iniciais e os lançamentos realizados até o fim do mês selecionado. Receitas e despesas do painel consideram apenas o mês. Uma data futura marcada como realizada conta nos cálculos.
- A análise local compara a categoria com maior variação absoluta entre as presentes nos dois meses. A taxa de economia é o resultado realizado dividido pela receita realizada. A projeção soma as pendências do mês ao saldo. O cálculo usa regras explícitas, sem modelo externo.
- O orçamento inclui despesas pendentes. O sino lista pendências e limites alcançados do mês selecionado enquanto o aplicativo está aberto.
- Uma compra feita até o fechamento entra nessa fatura. Se o vencimento for anterior ou igual ao fechamento, ocorre no mês seguinte. As parcelas recebem os centavos restantes na ordem, começando pela primeira. O limite disponível desconta todas as parcelas não pagas. O sistema permite registrar gastos acima do limite.
- A confirmação de uma fatura atualiza o registro local. Não há conexão bancária nem transferência de dinheiro. As parcelas são independentes após a criação.
- A recorrência usa o último dia válido nos meses curtos. As próximas ocorrências começam pendentes. Editar ou confirmar uma ocorrência a separa da série. Alterar ou excluir a série afeta todo o histórico ainda vinculado.
- Cada meta é um marcador manual. O simulador inclui o mês atual e arredonda o valor mensal para cima em centavos.

## Importação e exportação

Escolha **Transações → Importar**, selecione a conta, escolha o arquivo e confira a prévia. Use CSV em UTF-8 ou OFX com blocos STMTTRN, DTPOSTED e TRNAMT. Valores negativos representam despesas. [Exemplo de CSV](exemplo.csv).

Linhas com conta, data, descrição e valor iguais são tratadas como duplicatas. Se houver duas despesas realmente idênticas, diferencie as descrições antes da importação. A importação não reconstrói séries ou cartões. Use o backup JSON para preservar todas as relações.

As exportações de Transações respeitam os filtros. A exportação anual está em Relatórios. Os arquivos contêm informações sensíveis. O botão de ocultar valores controla a exibição no painel. Formulários de edição e backups continuam exibindo dados.

## Dados privados e backup

O modo padrão usa arquivos em `%APPDATA%\Finora\dados`. O PostgreSQL usa um volume separado. Não existe sincronização entre os modos. Para mover seu planejamento, baixe o JSON no perfil e restaure-o em outra conta. A restauração substitui o planejamento de destino após confirmação.

Senhas usam Argon2id. Movimentações, fotos e backups não são criptografados pelo aplicativo. Use um computador e uma pasta de confiança. O código de recuperação é individual e muda após o uso.

Consulte o [guia técnico](TECNICO.md) para recompilar, usar Docker, criar backups de todos os perfis e executar a suíte de testes.

