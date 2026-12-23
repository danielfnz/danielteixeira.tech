# Como adicionar sites e categorias

As páginas `/sites` e `/sites/<categoria>` são geradas no build a partir de `dados/sites.json`. Nenhum outro arquivo precisa mudar.

## Um site novo

1. Copie a pasta dele para `site/sites/<categoria>/<site>/`. Ela precisa ter `index.html`, `capa-computador.jpg` (1280 x 800) e `capa-celular.jpg` (780 x 1688).
2. Em `dados/sites.json`, acrescente um item na lista `sites` da categoria:

   ```json
   { "slug": "nome-da-pasta", "nome": "Nome do modelo", "descricao": "Uma frase sobre ele." }
   ```

O `slug` é igual ao nome da pasta: letras minúsculas sem acento, números e hífen.

O build cuida do resto: troca os links `/sites/<categoria>#contato` pelo seu WhatsApp com o nome do modelo e põe a imagem de compartilhamento. Deixe a tag `noindex` na demonstração.

## Uma categoria nova

Crie a pasta `site/sites/<categoria>/` com pelo menos um site e acrescente um item em `categorias`, com `slug`, `nome`, `titulo`, `descricao` e `sites`. A capa da categoria é a do primeiro site da lista.

## Conferir e ver

```bash
python3 build_sites.py --check
docker build -t pf . && docker run --rm -p 8080:80 pf
```

Abra http://localhost:8080/sites. Se faltar pasta, `index.html` ou capa, o build para e diz qual arquivo falta. A versão que está no ar continua funcionando.

## Trocar o nome da área, o WhatsApp ou o domínio

Tudo fica no começo de `dados/sites.json`: `area` (endereço, nome e texto), `whatsapp` e `dominio`. A pasta `site/sites/` não precisa ser renomeada. Se trocar o endereço depois de publicar, os links já enviados param de abrir.
