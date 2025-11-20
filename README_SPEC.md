# QuarkV Specification  
Formato ultra-compacto de pares chave-valor otimizado para LLMs

## 1. Visão Geral  
QuarkV é um formato minimalista para representar dados estruturados (objetos, arrays, arrays de objetos uniformes) com contagem de tokens reduzida, pensado especialmente para uso em prompts e contextos de modelos de linguagem (LLMs). Ele elimina muitos dos símbolos redundantes de JSON (`{}`, `"`, `,`, etc) e usa delimitadores simples (`:`, `|`, `,`, `;`) para separação.

## 2. Delimitadores Principais  
- Par chave→valor: `chave:valor`  
- Separador de pares dentro de um objeto: `|`  
- Array simples: `chave[n]:valor1,valor2,…` onde `n` é o número de elementos declarado.  
- Array de objetos uniformes:  

chave[n]{field1,field2,…}:
row1val1,row1val2,…;row2val1,row2val2,…;…

(também pode estar em linha única se desejado).

## 3. Tipos de Dados Suportados  
- String  
- Número (inteiro ou decimal)  
- Booleano: `true` ou `false`  
- Null: `null`  
- Objetos aninhados  
- Arrays simples de valores primitivos  
- Arrays de objetos uniformes (mesmo conjunto de campos por objeto)

## 4. Regras de Escapagem & Aspas  
### 4.1 Modo padrão (sem aspas)  
Quando o valor **não** contém caracteres reservados (`:`, `|`, `,`, `;`, `\`), ele pode aparecer simplesmente.  

Exemplo:  

title:SampleDocument

Se o valor contém qualquer desses caracteres, então ou:
- aplicar escapes, **ou**  
- usar aspas.

Escapes: usando `\`  
- `\:` → literal `:`  
- `\|` → literal `|`  
- `\,` → literal `,`  
- `\;` → literal `;` (especialmente importante em arrays de objetos uniformes)  
- `\\` → literal `\`

Exemplo sem aspas, com escapes:  
```
note:Check: 1|2,3,2,1
path:C:\Users\John\Documents
```

### 4.2 Modo entre aspas  
Se preferir, o valor pode estar entre aspas simples (`'…'`) ou duplas (`"…"`) — nesse caso **não é necessário escapar** os delimitadores listados acima dentro do valor, **exceto** quando usar a mesma aspa dentro do valor (nesse caso usar `\'` ou `\"`).  

Exemplos:  
```
note:'Check: 1|2,3,2,1,2,3'
title:"Sample Document: The Sequel | Part II"
```

Se for necessário usar `;` em valores de arrays de objetos (já que `;` separa registros), aplicar escape `\;` ou usar aspas para evitar ambiguidade.

### 4.3 Resumo rápido  
- Valor sem caracteres reservados → sem aspas, sem escape  
- Valor com caracteres reservados → usar `\` escapes **ou** envolver em aspas  
- Dentro arrays de objetos uniformes, `;` é separador de registros → se valor contiver `;`, aplicar escape ou aspas.

## 5. Gramática (resumo)  
```
<document>      ::= <obj> <obj>           ::= <pair> ( '|' <pair> )* <pair>          ::= <key> ':' <value> <key>           ::= [a-zA-Z0-9_]+ <value>         ::= <primitive> | <obj> | <array> <primitive>     ::= <string> | <number> | true | false | null <string>        ::= ( unaquoted ) | ( quoted ) <array>         ::= <key> '[' <n> ']' ':' <valseries> <valseries>     ::= <value> ( ',' <value> )* <uniformArr>    ::= <key> '[' <n> ] '{' <fieldlist> '}' ':' <row> ( ';' <row> )* <fieldlist>     ::= <key> ( ',' <key> )* <row>           ::= <value> ( ',' <value> )*
```

**Onde:**  
- `unaquoted` = sequência de caracteres que não inclua `:|,;\\`  
- `quoted` = valor entre `'…'` ou `"…"` com escapes internos para a própria aspa ou `\\`  
- `n` = número inteiro que indica o tamanho declarado do array/uniform array

## 6. Exemplos  
### 6.1 Objeto simples  
```
document:{title:Sample Document|author:John Doe|date:2024-06-15|active:true}|tags[4]:research,ai,ml,2024|notes:null
```

### 6.2 Array de objetos uniformes  
```
users[3]{id,name,role,joined}:
1,Alice,admin,2023-01-15;2,Bob,user,2024-02-10;3,Carol,user,2024-06-05
```

### 6.3 Mistura com objeto aninhado  
```
projects[2]{pid,title,budget,startDate,members[2]{mid,name}}:
101,AI Platform,500000,2024-04-01,1,Alice;2,Bob;
102,ML Research,300000,2024-05-10,3,Carol;4,Dave
```

### 6.4 Valor com caracteres reservados (escapes)  
```
note:Check: 1|2,3,2,1,2,3,4,5,6,7,8,9
```

### 6.5 Valor usando aspas para evitar escapes  
```
note:'Check: 1|2,3,2,1,2,3,4,5,6,7,8,9'
title:"Sample Document: The Sequel | Part II"
```

### 6.6 Valor que contém `;` em array de objetos  
```
team[1]{name,description}:
Alpha;Omega,Team specialising in A;B splitting
```
ou usando aspas:

```
team[1]{name,description}:
'Alpha;Omega','Team specialising in A;B splitting'
```

## 7. Integração com LLMs  
Em prompts para modelos de linguagem, inclua **uma instrução clara** no nível de *system prompt* ou *task instruction*:  

Use o formato QuarkV para todos os dados estruturados: cada par chave-valor, arrays simples, arrays de objetos uniformes.
Sintaxe: chave:valor|chave:valor|… etc.
Use aspas ou escape \ se os valores contiverem delimitadores reservados.

Isso garante que o modelo entenda e produza dados no formato correto. 

Em bibliotecas ou servidores de pré-processamento, converta JSON existente para QuarkV antes de enviá-lo ao modelo para reduzir consumo de tokens.

## 8. Ferramentas e Bibliotecas sugeridas  
- Bibliotecas de parse/stringify para JavaScript/TypeScript (npm)  
- `parse(quarkvString) → objeto JS`  
- `stringify(jsObject) → quarkvString`  
- Incluir validação de esquema (opcional) para objetos de uso específico  
- Um servidor de middleware (ex: MCP-Server) que recebe JSON ou QuarkV e garante formato correto antes de envio ao LLM  

## 9. Considerações Finais  
- QuarkV é ideal quando você tem **muitos dados estruturados** para usar em contexto de LLMs e quer **economizar tokens**.  
- Se seus dados são muito pequenos ou simples, a economia pode ser marginal — avalie o trade-off de adoção.  
- Evite misturar sintaxes (ex: usar JSON e QuarkV ao mesmo tempo num único prompt) para não confundir o modelo ou o parser.  
- Documente valores especiais ou casos de escape no consumo da biblioteca para que os desenvolvedores saibam como tratar.

---

> _“Menos símbolos, mais estrutura; menos tokens, mais eficiência.”_ – QuarkV