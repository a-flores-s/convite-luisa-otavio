# Publicar o convite de Luísa e Otávio

O site roda no GitHub Pages. O formulário e o mural usam uma implantação do Google Apps Script da família. Reserve a planilha e a pasta de fotos para a família. Quem abrir o convite poderá ver as miniaturas publicadas e enviar fotos.

## Atualizar o convite que já está funcionando

A versão nova usa a URL do app da Web que estava configurada no repositório durante a revisão. O ZIP de atualização contém apenas os arquivos alterados. Extraia o ZIP e envie seu conteúdo à raiz da branch **main** pelo GitHub. No terminal, dentro da sua cópia atualizada do repositório, depois de copiar os arquivos, execute:

```sh
git add index.html style.css script.js estudio google/Code.gs LEIA-ME.md
git commit -m "Redesenha o convite e atualiza o álbum de fotos"
git push origin main
```

Na planilha atual, abra **Extensões → Apps Script**, substitua o conteúdo do script pelo novo **google/Code.gs** e salve. Em **Implantar → Gerenciar implantações**, selecione a implantação em uso, clique no lápis e escolha **Nova versão → Implantar**. A atualização mantém o endereço e os dados existentes. O novo servidor possibilita exibir o nome do remetente e carregar a versão maior da foto ao tocar na miniatura. Com o servidor anterior, a imagem ampliada usa a miniatura.

Para iniciar o álbum com fotos escolhidas pela família, adicione as imagens a uma pasta do repositório e, ao final do seu **config.js**, inclua, por exemplo, `window.FOTOS_DA_FAMILIA = ['fotos/familia.jpg'];`. Fotos adicionadas pelo repositório são gerenciadas pela família no GitHub.

As ilustrações vieram de dois cartazes históricos. [Mickey e Minnie ao piano](https://commons.wikimedia.org/wiki/File:Mickey_and_Minnie_on_Piano,_Barn_Dance_poster.jpg) · [Mickey acenando](https://commons.wikimedia.org/wiki/File:Mickey_Mouse_Color_Stock_Poster_(Celebrity_Productions_era,_1928).jpg). Baloo 2 e Nunito acompanham o convite com suas licenças na pasta **estudio**.

## 1. Conectar o Google em uma instalação nova

1. Na conta que ficará com as fotos, crie uma planilha vazia no Google Sheets. Abra **Extensões → Apps Script**.
2. Substitua o conteúdo do arquivo de código pelo texto completo de **google/Code.gs**, incluído neste pacote. Salve. Na lista de funções do editor, escolha **prepararConvite** e clique em **Executar**. Autorize o acesso. O script cria as abas **Presenças** e **Fotos**, além da pasta **Fotos — Luísa e Otávio** no Drive.
3. Clique em **Implantar → Nova implantação**. Na engrenagem, escolha **App da Web**. Em **Executar como**, selecione a sua conta. Em **Quem pode acessar**, selecione **Qualquer pessoa**, para os convidados poderem participar sem login. Se a conta de trabalho ou escola restringir essa opção, use uma conta pessoal da família.
4. Implante e copie o endereço do app da Web que termina em **/exec**. Abra **config.js** e cole o endereço entre as aspas. Salve o arquivo. A URL é pública por finalidade. As chaves privadas ficam no Google ou com o remetente.
5. Recarregue a planilha para aparecer o menu **Convite**. Para que outro responsável possa apagar fotos, compartilhe a planilha com a conta dele como **Editor**. O menu pede autorização na primeira utilização. Para que ele também possa abrir as fotos em tamanho maior, dê acesso de leitura à pasta no Drive.

Se atualizar o código do Google depois, use **Implantar → Gerenciar implantações → Editar → Nova versão → Implantar** para manter o mesmo endereço. [Guia do Apps Script](https://developers.google.com/apps-script/guides/web?hl=pt-br)

## 2. Atualizar o GitHub

**Pelo navegador.** Extraia o ZIP. Abra seu repositório na branch **main**, clique em **Add file → Upload files** e arraste o conteúdo da pasta extraída, incluindo a pasta **arte**. O arquivo **index.html** precisa ficar ao lado do **style.css** na raiz. Clique em **Commit changes**. [Abrir repositório](https://github.com/a-flores-s/convite-luisa-otavio)

**Pelo terminal.** Se preferir usar Git, comece com uma cópia atualizada. Se já tiver o repositório, entre nele e faça `git pull --ff-only`. Para uma cópia nova, use:

```sh
git clone https://github.com/a-flores-s/convite-luisa-otavio.git
cd convite-luisa-otavio
```

Copie os arquivos e pastas extraídos para essa pasta, com o **config.js** já preenchido. Depois execute:

```sh
git status
git add index.html style.css script.js config.js convite.jpg og.jpg estudio google LEIA-ME.md
git commit -m "Atualiza o convite, o mural de fotos e a lista de presença"
git push origin main
```

Em **Settings → Pages**, confira **Deploy from a branch → main → /(root)**. Depois da publicação, abra o convite pelo endereço mostrado ali. [Guia do GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## 3. Usar o mural e apagar fotos

- A foto entra no mural assim que o servidor confirma o envio. A família recebe uma versão de até 1.400 pixels no Drive. O mural exibe uma miniatura. As duas versões são geradas no aparelho antes do envio.
- O remetente vê **Apagar minha foto** no mesmo navegador. Ao enviar, pode copiar o código privado da foto. Em outro aparelho, abra **Apagar uma foto com meu código** e cole o código completo. Quem tiver esse código consegue apagar aquela foto. Se o navegador for limpo e o código se perder, a família pode fazer a exclusão.
- Para apagar como anfitrião, abra a aba **Fotos**, selecione a linha da foto e clique em **Convite → Apagar foto selecionada**. Isso tira a miniatura do mural e move o arquivo para a lixeira da conta proprietária. A linha passa para **Apagada**. Use esse menu em vez de apagar a linha manualmente.

## 4. Entregar a lista ao salão

Na aba **Presenças**, cada participante confirmado ocupa uma linha. O responsável que respondeu fica em coluna separada. Uma recusa fica registrada com a resposta **Não** e os campos de participante vazios.

Ative **Dados → Criar um filtro** e filtre **Resposta** por **Sim**. Copie as células visíveis das colunas **Participante** e **Categoria** para uma planilha nova e confira os nomes. Baixe a nova planilha em **Arquivo → Fazer download**, em PDF ou Excel, para entregar ao salão.

## 5. Conferir antes de mandar o convite

Abra o site publicado em uma janela anônima. Confirme um adulto e uma criança com nomes de teste e confira as duas linhas na planilha. Teste uma recusa. Envie uma foto de teste e abra o mural em outro navegador para conferir que aparece sem botão de exclusão. Teste o código do remetente e, com outra foto, o menu da família. Apague as linhas de presença de teste.

Confira também a unidade do Girolelê nos links do mapa e do Waze. O repositório fornece apenas o nome do local. Para indicar a entrada exata, substitua as buscas no **index.html** pelo endereço completo ou pelas coordenadas do salão.
