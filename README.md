# Central Dashboard

Uma página inicial para reunir atalhos, cursos, perguntas para assistentes de IA, tarefas e informações de mercado. Interface em português, com temas claro e escuro e navegação para computador e celular.

![Prévia do painel com perfil de demonstração](docs/painel.jpg)

## Escolha como usar

| Ambiente | Onde os dados ficam | Como acessar |
| --- | --- | --- |
| Local | Arquivo JSON no computador | http://127.0.0.1:3270 |
| Cloudflare | Banco D1 da sua conta | Endereço HTTPS do Worker com usuário e senha |

Para sincronizar dispositivos, abra **o mesmo endereço do Worker** em todos eles. A instalação local funciona separadamente. É possível transferir dados entre instalações por backup. Cada instalação atende a uma pessoa. Quem tiver a senha poderá ver e alterar tudo.

## Comece no computador

Use [Node.js](https://nodejs.org/) 24 LTS, npm e Git. Os comandos funcionam no PowerShell e em shells Unix.

```sh
git clone https://github.com/caiquemiranda/central-dashboard.git
cd central-dashboard
npm ci
npm start
```

Abra [o painel local](http://127.0.0.1:3270). Para encerrar o servidor, pressione `Ctrl+C`. O servidor local usa a interface de loopback e dispensa senha por padrão. Nunca exponha esse servidor diretamente à internet.

### Personalize o painel

1. Clique no avatar, informe seu nome e salve. A saudação e o relógio usam a hora local do dispositivo.
2. Use os três pontos de um cartão para incluir ou excluir itens. Cole endereços completos com `https://`. As mudanças ficam pendentes até você salvar.
3. Em **Tarefas**, crie listas pelo ícone ao lado do título. Adicione uma atividade com lista e prazo opcional. Marque o quadrado para concluir ou clique no texto para editar e excluir. Antes de remover uma lista, mova ou exclua as atividades dela.
4. Em **Assistentes de IA**, clique em um ícone para entrar diretamente ou selecione o serviço, digite uma pergunta e use a seta. Para cadastrar outro, use **Adicionar link**. O botão **Configurar Muse** pede o endereço da plataforma escolhida.
5. Pressione `/` para pesquisar no Google ou abrir uma URL completa. Use o ícone da lua para mudar o tema. O tema é salvo neste navegador.

### Organização e privacidade

Na tela inicial, selecione **Organizar** junto ao botão de tema. Arraste e solte os cartões, depois selecione **Salvar**. No computador, use a faixa superior e três colunas. Em telas de até 1050 pixels, ordene a lista separadamente. Com o teclado, use Tab para chegar ao cartão, as setas verticais para reordenar e as horizontais para mudar de coluna. **Restaurar padrão** só é aplicado depois de salvar.

Na carteira importada, o olho oculta os totais, preços médios, custos, quantidades e distribuição. Ele mantém o preço unitário e a variação desde a compra em reais por unidade e em percentual, ordenados por símbolo. É uma preferência visual de cada navegador. Quem tem acesso à conta ainda pode exibir os dados. O percentual usa a cotação dividida pelo preço médio de compra, menos um, sem proventos. Se a posição for editada, o preço de referência passa a ser o custo dividido pela quantidade.

### Fontes e limitações

| Cartão | Como configurar | Atualização com a aba visível |
| --- | --- | --- |
| Cotações sem posições | Até 30 símbolos do Yahoo Finance, como `PETR4.SA`, `AAPL` e `BTC-USD` | Consulta a cada 60 segundos |
| YouTube | Até 20 identificadores `@canal` ou IDs iniciados por `UC`, um por linha | Consulta a cada 15 minutos |
| X | Até 20 perfis e palavras-chave separadas por vírgula | Atalhos por padrão. Consulta horária com token |
| Tarefas e preferências | Edição pelo painel | Grava ao salvar e verifica mudanças a cada 15 segundos ou ao retornar à aba |

Os símbolos, perfis e canais iniciais são exemplos. A carteira acompanha preços e variação na moeda original. Os gráficos usam até 80 observações recentes em intervalos de 15 minutos. A variação usa o fechamento anterior ou o início da janela de cinco dias, indicado por `5d`. O rodapé mostra o horário da cotação mais antiga recebida. Os provedores podem atrasar, limitar ou interromper as respostas. Não há garantia de tempo real, integração com corretora ou cálculo de patrimônio.

O YouTube mostra o vídeo mais recente de cada canal e permite expandir para até cinco por canal. A lista considera apenas publicações das últimas 360 horas, ordenadas da mais recente para a mais antiga. A consulta usa a data de publicação do feed público. O painel consulta cada canal separadamente. Na nuvem, o D1 guarda o último feed válido e reaplica o prazo mesmo durante falhas. Em instalações existentes, execute o comando de `youtube.sql` antes da atualização. Se o nome do canal falhar, tente o ID do canal.

O X abre os perfis e uma busca combinada mesmo sem chave. Com `X_BEARER_TOKEN`, o servidor busca até cinco publicações por perfil, exclui respostas e repostagens e procura qualquer uma das palavras configuradas. A [API do X](https://docs.x.com/x-api/getting-started/pricing) pode gerar custos. O cache em memória pode ser reiniciado ou variar entre instâncias. Configure limites no provedor antes de ativar.

O ChatGPT, Claude e Perplexity recebem a pergunta pela URL. A plataforma pode exigir login ou ignorar o preenchimento. A pergunta pode aparecer no histórico do navegador. No DeepSeek e nos outros destinos, o painel tenta copiar o texto e abre a página para você colar. O navegador precisa permitir novas abas e acesso à área de transferência. As perguntas permanecem na memória da página e não são gravadas no banco. Não cole segredos.

## Carteira com cálculo diário

Para acompanhar posições, use um CSV separado por ponto e vírgula com as colunas do relatório consolidado do Inter. O importador espera uma linha de cabeçalho, uma de resumo total e uma por ativo. Exemplo fictício com as nove primeiras colunas obrigatórias:

```csv
Tipo de registro;Grupo no Inter;Ativo;Classe;Quantidade em 01/01/2026;Preço médio;Custo em 01/01/2026;Participação;Saldo Inter em 02/01/2026
Resumo;Total;;;;;100,00;;105,00
Ativo;Brasil;ABCD3;Ação;2;50,00;100,00;;
```

Mantenha o arquivo fora do Git. Antes de importar, salve o perfil e exporte um backup. O importador substitui a lista de símbolos, preserva as demais preferências e confere se a soma dos custos coincide com o total. A modalidade local requer o servidor parado.

```sh
node scripts/import-inter.js arquivo.csv preview
node scripts/import-inter.js arquivo.csv local
```

Para a nuvem, defina a variável de ambiente `DASH_ORIGIN` com a URL HTTPS do seu próprio Worker, sem barra final. Confira o destino antes de executar. O comando transmite apenas as posições, o saldo de referência e o estado atualizado do painel ao Worker autenticado.

```sh
node --env-file=data/access.env scripts/import-inter.js arquivo.csv cloud
```

A primeira consulta gera o resumo do dia. A partir do dia seguinte, o Worker calcula às 19h de Brasília (22h UTC). O servidor local atualiza na primeira consulta após esse horário. Uma nova consulta no mesmo dia reutiliza o resultado. A tabela `portfolio_days` mantém o histórico no D1, separado da exportação de preferências. Em caso de preços ausentes, o painel mantém o último cálculo completo. Confira a data exibida.

O patrimônio é a soma dos valores por posição arredondados em centavos. As cotações brasileiras usam o sufixo `.SA`. Criptomoedas usam `-USD` e conversão pelo câmbio `BRL=X`. O resultado sem proventos compara a estimativa com o custo do CSV. A variação desde ontem compara resumos de dias consecutivos com as mesmas posições. A cotação pode ter atraso e o saldo do Inter é uma referência histórica. Compras, vendas e eventos que alteram quantidades precisam ser registrados pelo menu do cartão ou por nova importação. Alterações entram no próximo cálculo.

## Publique na Cloudflare

É preciso ter uma conta própria. Consulte as cotas de [Workers](https://developers.cloudflare.com/workers/platform/pricing/) e [D1](https://developers.cloudflare.com/d1/platform/pricing/). O plano gratuito pode atender ao uso pessoal. O GitHub Pages sozinho hospeda arquivos estáticos e não executa a API deste projeto.

### 1. Autorize a CLI e crie o banco

```sh
npx wrangler login
npx wrangler d1 create central-dashboard
```

Crie sua configuração local a partir do exemplo com o comando abaixo.

```sh
node -e "require('node:fs').copyFileSync('wrangler.example.json','wrangler.json',1)"
```

No arquivo `wrangler.json`, substitua `ID_DO_D1` pelo `database_id` retornado. Mantenha o binding `DB`. Se alterar o nome do banco, ajuste também o próximo comando. Use um nome de Worker disponível na sua conta. Mantenha `run_worker_first` ativado para que a autenticação também proteja os arquivos estáticos.

### 2. Inicialize o esquema e gere uma senha

```sh
npx wrangler d1 execute central-dashboard --remote --file schema.sql --yes
npx wrangler d1 execute central-dashboard --remote --file portfolio.sql --yes
npx wrangler d1 execute central-dashboard --remote --file youtube.sql --yes
node -e "const fs=require('node:fs');fs.mkdirSync('data',{recursive:true});fs.writeFileSync('data/access.env','DASH_PASSWORD='+require('node:crypto').randomBytes(24).toString('base64url'),{flag:'wx',mode:0o600})"
```

O esquema preserva o registro existente. O gerador interrompe a execução se a senha já existir. Abra `data/access.env` em um editor local e guarde o valor depois de `=` em um gerenciador de senhas. Use uma senha ASCII longa e exclusiva. A publicação sem uma senha configurada de pelo menos 16 caracteres retorna HTTP 503.

### 3. Publique e confira

```sh
npm run build
npx wrangler deploy --secrets-file data/access.env
```

Abra a URL HTTPS exibida. O usuário é **central** e a senha é a que você acabou de gerar. Teste em uma janela privada. Sem credenciais, uma consulta a `/api/state` deve retornar HTTP 401. Use a engrenagem para restaurar um backup local, se desejar.

Adicione a página aos favoritos do computador ou à tela inicial do celular pelo menu do navegador. Em computadores compartilhados, use uma janela privada, recuse o salvamento da senha e feche todas as janelas privadas ao terminar. A autenticação HTTP pode permanecer em memória durante a sessão.

### 4. Atualizações e manutenção

- Após revisar e baixar alterações do Git, execute `npm ci` e `npm run deploy`. Isso reconstrói os arquivos e atualiza o Worker. O banco permanece separado do código.
- Para trocar a senha, use `npx wrangler secret put DASH_PASSWORD` e atualize sua cópia privada antes de reutilizar `--secrets-file`.
- Para ativar a leitura paga do X, use `npx wrangler secret put X_BEARER_TOKEN`. Para desativar, execute `npx wrangler secret delete X_BEARER_TOKEN`.
- Faça um backup antes de substituir dados ou remover serviços. O menu de configurações exporta `central.json` sem as credenciais. O arquivo contém dados pessoais e deve ficar fora do controle de versão.

## Configuração local opcional

Copie `.env.example` para `.env` na raiz, edite as variáveis desejadas e reinicie `npm start`. O Worker usa seus próprios segredos.

| Variável | Padrão | Finalidade |
| --- | --- | --- |
| `HOST` | `127.0.0.1` | Interface do servidor local |
| `PORT` | `3270` | Porta HTTP |
| `DATA_DIR` | `./data` | Diretório privado de armazenamento |
| `DASH_PASSWORD` | vazio | Autenticação HTTP com usuário `central`. Obrigatória fora do loopback |
| `X_BEARER_TOKEN` | vazio | Habilita a API do X |

Nunca coloque tokens, senhas, backups ou links pessoais em `public/`, `dist/`, `model.js` ou arquivos versionados. O build copia arquivos públicos para `dist/` e o Wrangler publica essa pasta. Use-a exclusivamente para a saída do build. Se mudar `DATA_DIR`, mantenha o diretório fora do repositório ou atualize o `.gitignore`.

## Solução de problemas

| Sintoma | O que verificar |
| --- | --- |
| Alteração recusada por conflito | Copie o texto em edição e recarregue a página. Revise as mudanças do outro aparelho antes de salvar novamente. |
| Dados diferentes em dois dispositivos | Confira se ambos usam a mesma URL da nuvem. A cópia local e o Worker têm bancos independentes. |
| Recuperação local | Pare o servidor, copie `data/dashboard.json` para um lugar seguro e restaure `data/dashboard.json.bak` como `data/dashboard.json`. A cópia automática guarda apenas a versão anterior. |
| HTTP 401 ou 503 | Confira o usuário, a senha, a configuração do segredo e a versão publicada. |
| HTTP 500 na nuvem | Confira o binding `DB`, o ID e a execução de `schema.sql` no D1 remoto. |
| Dados de mercado ou vídeo ausentes | Verifique os identificadores, o acesso à fonte e o intervalo de atualização. |
| Erro de certificado na rede corporativa | Use uma autoridade certificadora aprovada pela organização. Mantenha a validação TLS ativa. |

## Desenvolvimento

```sh
npm test
npm run build
npx playwright install chromium
npm run test:ui
```

Os testes de interface usam um servidor temporário na porta 33279, dados isolados e respostas simuladas para fontes externas. Para usar Chrome instalado, defina a variável de ambiente `BROWSER_CHANNEL` como `chrome`. A automação do GitHub Actions executa testes, build e verificação de interface.

| Arquivo | Responsabilidade |
| --- | --- |
| `public/` | Interface, paisagem em Canvas, temas, edição e navegação |
| `model.js` | Valores iniciais públicos e validação dos dados |
| `sources.js` | Consultas a provedores e cache em memória |
| `server.js` | Servidor Node e armazenamento local |
| `worker.js`, `schema.sql` | Autenticação, API e gravação condicional no D1 |
| `build.js` | Montagem da interface com Inter, Lucide e Lobe Icons |
| `test/`, `scripts/smoke.js` | Testes unitários e de navegador |

Para contribuir, crie uma branch de trabalho, inclua testes para o comportamento alterado e abra um PR com instruções de verificação. Use dados fictícios em capturas de tela.

## Licença

Código sob [licença MIT](LICENSE). Marcas e serviços pertencem aos respectivos titulares. As dependências conservam suas próprias licenças.
