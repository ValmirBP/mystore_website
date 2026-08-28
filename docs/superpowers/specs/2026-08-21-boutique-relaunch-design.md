# Relançamento da loja: de site estático HTML/CSS a boutique full-stack

## Contexto

O projeto atual (`myStore/`) é um site 100% estático: HTML + CSS puro, sem
JavaScript, sem backend, sem `package.json`, sem testes. É um projeto de
portfólio que demonstra layout responsivo em HTML/CSS (README atual). O
carrinho é uma tabela HTML fixa (não persiste nada), não existe login, e as
imagens/textos têm cara de placeholder genérico.

Objetivo deste relançamento: transformar isso numa aplicação full-stack que
pareça uma loja real — com autenticação de verdade (email/senha + login com
Facebook e Google), catálogo e carrinho persistidos em banco de dados, visual moderno
de boutique, conteúdo sem cara de IA, e testes automatizados. Tudo usando
serviços com camada gratuita.

## Stack

- **Framework:** Next.js (App Router) com TypeScript e React Server
  Components.
- **Estilo:** Tailwind CSS. Tipografia serifada grande para títulos + sans
  para corpo, paleta neutra (off-white / preto / um tom de destaque), grid de
  produtos estilo lookbook editorial (referência: Aritzia, COS, Everlane).
- **Dados + Auth:** Supabase (Postgres gerenciado + Supabase Auth), free
  tier.
  - Auth por email/senha nativo do Supabase.
  - Login social via providers Facebook e Google do Supabase Auth (OAuth).
  - Row Level Security (RLS) em todas as tabelas que guardam dado de
    usuário (carrinho, pedidos).
- **Testes:** Vitest (unitário) + Playwright (E2E).
- **Deploy:** Vercel free tier.

### Configuração que só o usuário pode fazer

Três dependências externas exigem login/conta de terceiros que não posso
criar em nome do usuário:

1. **Projeto Supabase** — criar um projeto gratuito no
   [supabase.com](https://supabase.com). Eu entrego o schema SQL pronto
   (`supabase/migrations/`) para rodar lá, e a lista exata de variáveis de
   ambiente (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `SUPABASE_SERVICE_ROLE_KEY`) a colar no `.env.local`.
2. **App no Meta for Developers** — criar um app em
   [developers.facebook.com](https://developers.facebook.com), pegar
   App ID + App Secret do produto "Facebook Login", e colar esses valores
   na aba Authentication → Providers → Facebook do painel do Supabase (não
   no código). O README novo vai ter o passo a passo exato, incluindo a URL
   de redirect a cadastrar no app do Meta.
3. **Credenciais OAuth no Google Cloud Console** — criar um projeto em
   [console.cloud.google.com](https://console.cloud.google.com), configurar
   a tela de consentimento OAuth, e criar um "OAuth client ID" (tipo Web
   application) para pegar Client ID + Client Secret, colados na aba
   Authentication → Providers → Google do painel do Supabase. Mesmo padrão
   do Facebook: URL de redirect do Supabase cadastrada no console do
   Google, credenciais coladas no Supabase, nunca no código.

Sem essas três contas configuradas, o app builda e roda, mas só o login por
email funciona — os botões de Facebook e Google existem, mas retornam erro
de configuração (comportamento esperado até o usuário configurar cada um).

## Modelo de dados (Supabase / Postgres)

```
categories
  id            uuid pk
  slug          text unique      -- 'toys' | 'clothing' | 'furniture' | 'automotive'
  name          text             -- 'Toys', 'Clothing', ...

products
  id            uuid pk
  category_id   uuid fk -> categories.id
  slug          text unique
  name          text
  description   text
  price_cents   integer
  image_url     text
  rating        numeric          -- média fixa, sem sistema de reviews
  rating_count  integer
  stock         integer

cart_items
  id            uuid pk
  user_id       uuid fk -> auth.users.id
  product_id    uuid fk -> products.id
  quantity      integer
  unique(user_id, product_id)

orders
  id              uuid pk
  user_id         uuid fk -> auth.users.id
  status          text        -- 'placed'
  shipping_name   text
  shipping_address text
  subtotal_cents  integer
  tax_cents       integer
  total_cents     integer
  created_at      timestamptz

order_items
  id            uuid pk
  order_id      uuid fk -> orders.id
  product_id    uuid fk -> products.id
  quantity      integer
  unit_price_cents integer
```

RLS: `cart_items`, `orders` e `order_items` só são legíveis/graváveis pelo
próprio `user_id` (via `auth.uid()`). `products` e `categories` são
públicos para leitura.

Produtos são inseridos por um script de seed SQL (sem painel admin — fora
do escopo).

## Páginas / fluxo

- `/` — Home com hero editorial e destaques por categoria.
- `/toys`, `/clothing`, `/furniture`, `/automotive` — grid de produtos da
  categoria (mantém as 4 categorias atuais).
- `/products/[slug]` — página de detalhe do produto (fotos, descrição,
  seletor de quantidade, adicionar ao carrinho). Não existe hoje no site
  atual, mas é estrutura básica de qualquer loja real — substitui o
  "Add to Cart" direto na listagem.
- `/cart` — carrinho real, lido do Supabase para o usuário logado; visitante
  sem conta pode ver o carrinho local (localStorage) mas precisa logar para
  prosseguir.
- `/checkout` — exige sessão ativa (redireciona para `/login?redirect=/checkout`
  se não logado); formulário de endereço de entrega, resumo do pedido,
  botão "Place order" grava em `orders`/`order_items` e limpa o carrinho.
- `/order-confirmation/[id]` — confirmação pós-compra.
- `/login`, `/signup` — email/senha + botões "Continue with Facebook" e "Continue with Google".
- `/about`, `/contact` — mantidas, conteúdo reescrito.

Navegar o catálogo inteiro continua livre, sem login — login só é exigido
no checkout, como já validado.

## Marca e conteúdo

- Nome novo: **Wren & Oak** (opção alternativa considerada: "Solace & Co.").
  Wordmark em texto (tipografia, sem logo de imagem gerada).
- Todo texto genérico/AI-sounding do site atual (ex.: a descrição da home
  "We sell not only products, we sell unique, authentic and quality
  products...") é reescrito com copy específico e humano.
- Fotos de produto: substituídas por fotos reais licenciadas gratuitamente
  (Unsplash/Pexels), baixadas e versionadas como assets estáticos do
  projeto — evita depender de chave de API em runtime e mantém as imagens
  estáveis para os testes E2E.
- Idioma: inglês, mantendo alcance internacional do portfólio.

## Testes

- **Vitest:** lógica de carrinho (soma de subtotal, quantidade, remoção),
  validação de formulário de login/signup, helpers de sessão/auth.
- **Playwright:** 
  1. Navegar catálogo sem login.
  2. Tentar acessar `/checkout` sem sessão → redireciona para login.
  3. Criar conta / login por email → chega ao checkout.
  4. Adicionar produto ao carrinho → checkout → confirmação de pedido.
  5. Fluxo de login via Facebook mockado (interceptando o provider OAuth,
     já que não há credenciais reais do Meta em CI).
  6. Fluxo de login via Google mockado (mesmo princípio, sem credenciais
     reais do Google Cloud em CI).

## Fora do escopo

- Pagamento real (sem Stripe ou outro processador).
- Painel administrativo de produtos (seed via SQL).
- Multi-idioma.
- Wishlist, avaliações de usuário, busca.

## README

Atualizado ao final do projeto para descrever a stack nova (Next.js,
Supabase, Tailwind, Vitest/Playwright), como rodar localmente, e os passos
de configuração de Supabase/Meta/Google listados acima.
