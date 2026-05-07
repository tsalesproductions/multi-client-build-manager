# CDN - Multi-Client Build Manager

Ferramenta para centralizar o build de múltiplos clientes em um só repositório.  
Cada cliente tem seus próprios arquivos SCSS, JS e componentes — compilados, prefixados e minificados de forma isolada, sem interferência entre projetos.

Ideal para agências e desenvolvedores que gerenciam CDNs de vários clientes e querem um único lugar para versionar, buildar e entregar os assets.

## Instalação

```bash
# Gulp Cli
npm install --global gulp-cli

# Package
npm install

```

## Criar um novo cliente

```bash
npx gulp cdn:create --name=nomecliente
```

Isso cria automaticamente a estrutura em `src/nomecliente/` com os arquivos base prontos para edição.

### Exemplos

```bash
npx gulp cdn:create --name=test
npx gulp cdn:create --name=test-2
npx gulp cdn:create --name=cliente-abc
```

## Build

Compila **todos** os clientes de uma vez:

```bash
npx gulp build
# ou
npm run build
```

O output é gerado em `assets/` com uma pasta por cliente:

```
assets/
  client1/
    client1.min.css
    client1.min.js
  client1/
    client1.min.css
    client1.min.js
```

## Watch

Observa mudanças em todos os clientes simultaneamente:

```bash
npx gulp watch
# ou
npm run watch
```

## Estrutura de um cliente

```
src/
  nomecliente/
    scss/
      main.scss        ← entry do CSS
    js/
      main.js          ← entry do JS (carregado após os components)
    components/
      component-test.js ← componentes JS (bundled primeiro)
    images/            ← imagens do cliente
```

## Requisitos

- Node.js >= 16
- npm >= 8
