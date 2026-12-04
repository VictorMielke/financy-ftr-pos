# Referência visual

[Arquivo original Financy](https://www.figma.com/design/8etqaLQGNy3D0mNGWiZnuU/Financy--Community-).

O desenvolvimento começou pela aba Style Guide. Contexto de design e screenshots foram obtidos para cores, tipografia, seis páginas e dois diálogos. O arquivo Figma foi apenas consultado.

| Referência | Node ID |
| --- | --- |
| Cores | `1085:712` |
| Tipografia | `1085:733` |
| Login | `3101:353` |
| Cadastro | `3103:1915` |
| Dashboard | `3103:1987` |
| Transações | `3104:362` |
| Categorias | `3104:2028` |
| Perfil | `3104:2925` |
| Dialog de transação | `3107:4293` |
| Dialog de categoria | `3107:4606` |

## Implementação

- Fonte Inter variável instalada localmente pelo pacote Fontsource, sem dependência de Google Fonts em tempo de execução.
- Verde da marca `#1F6F43`, hover `#124B2B`, fundo `#F8F9FA`, bordas `#E5E7EB` e `#D1D5DB`, texto `#111827`.
- Sete famílias de cores nas categorias, conforme a paleta do arquivo.
- Cartões com raio de 12 px; campos e botões com raio de 8 px; navegação superior de 69 px; margens de conteúdo de 48 px no desktop.
- 83 SVGs originais exportados, com manifesto de caminho e dimensões em `frontend/src/assets.json`. Nenhum asset depende de URL temporária do Figma.
- Cada imagem mantém suas dimensões originais. Ícones de categorias com combinações de cor escolhidas pelo usuário usam a máscara do SVG original, mantendo a forma e aplicando a cor dinâmica.
- Layout adaptativo para celular; tabela com rolagem horizontal contida, navegação em duas linhas e diálogos com altura limitada e rolagem.

## Conferência

Os testes de navegador verificam as posições e dimensões principais do design em viewport de 1280 px: cartão de login (448 × 582), cadastro (448 × 662), cartão de saldo (378,67 × 118), transações recentes (781,33 × 523), categoria (284 × 226), filtros (1184 × 122) e perfil (448 × 609). A tolerância desses blocos é de 1 px. As imagens têm conferência individual de carregamento e geometria, com tolerância de 1/64 px para a quantização do navegador.

As capturas em [screenshots](screenshots/) mostram a aplicação real em desktop e celular. Não são usadas como imagem da interface no código. Dados financeiros, datas e contagens variam conforme a conta; os números ilustrativos do Figma não são fixados na aplicação. O controle de data usa a seleção nativa do navegador.

