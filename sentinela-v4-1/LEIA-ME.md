# Sentinela V4
Painel React no Next.js (App Router). A interface de operações foi reconstruída em React; o cadastro, a ficha e o armazenamento da V2 foram reaproveitados em um adaptador local. Arte das máquinas em SVG, não em modelos CAD reais.
 
- Requisitos: Node.js 22 ou mais recente e npm.
- Instale: `npm ci`.
- Desenvolvimento: `npm run dev` e abra http://localhost:3000.
- Produção estática: `npm run build`. Sirva a pasta `out` por HTTP; não abra o index da pasta out direto do disco.
- Prévia portátil independente: `npm run preview:html` gera `Sentinela_V4_1_Aprovacao_OS.html` na pasta imediatamente acima, usando a mesma interface React.
 
A prévia não tem login, backend, sincronização ou telemetria. A base IndexedDB e os anexos ficam na origem/perfil do navegador; o HTML portátil e o servidor Next normalmente têm origens distintas. Use somente dados de teste. O QR codifica o identificador da máquina, não uma URL para acesso externo. Nenhuma publicação foi efetuada.

A V3.1 corrige o encaixe do QR no celular e usa o mesmo cartão com a foto mais recente no Painel e em Máquinas. As máquinas de exemplo exibem ilustrações. O QR novo contém o código em texto simples; Acesso por QR também aceita etiquetas antigas com o prefixo SENTINELA:. A edição anterior não é substituída: um novo arquivo baixado pode ter seu próprio armazenamento no Android.

O tema claro/escuro é salvo localmente quando o navegador permite. O fundo da etiqueta QR fica branco independentemente do tema.

## V4 · Central de conexões

O arquivo portátil é uma demonstração offline com valores fictícios. Para o modo real, a central é servida pelo gateway local. Este pacote não faz varredura de IP, pareamento, comandos de relé nem controle de processo. Os registros de telemetria não são gravados como histórico nesta versão.

### Ativar no computador de bancada

1. Instale Node.js 22+ e execute `npm ci` e `npm run build`.
2. Copie `conexoes.exemplo.json` para `conexoes.local.json`. Apague os módulos e as seções que você não usa. Substitua IPs e os nomes de tópicos/entidades pelos seus. Os valores do exemplo não são equipamentos descobertos. O campo opcional `machine` vincula a ficha no mesmo navegador, sem sobrescrever o estado da máquina.
3. Se precisar de credenciais, preencha variáveis de ambiente no mesmo terminal. Exemplo PowerShell: `$env:SENTINELA_SHELLY_PASSWORD = 'SUA_SENHA'`. Use os nomes indicados em `passwordEnv` ou `tokenEnv`; nunca cole os valores no JSON ou no painel. Se usa MQTT, crie um usuário só de leitura dos tópicos necessários, sem publicar em `/set`. O token Home Assistant pode ter permissões mais amplas no próprio Home Assistant; mantenha-o apenas no host do gateway. Use rede IoT segregada. Não use HTTP com credenciais em rede não confiável.
4. Rode `npm run gateway` e abra `http://127.0.0.1:8787` no mesmo computador. Clique em **Conexões**. Por design, o gateway não fica acessível pelo IP do computador, pelo Android ou pela internet. Acesso em outros aparelhos requer uma etapa separada de autenticação e transporte seguro.

### Perfis

- `shelly1` lê `GET /status` por IPv4 privado, com canal opcional. `shelly2` lê `GET /rpc/Shelly.GetStatus`; configure `component` e, no Pro 3EM, `phase` (a, b ou c) para a fase. O suporte depende da API do modelo/firmware, das grandezas expostas e da topologia do quadro. Não desative autenticação para integrar.
- `haBLE` lê entidades já configuradas em um Home Assistant com adaptador/proxy Bluetooth e integração apropriada, por exemplo BTHome para BLU H&T. O Sentinela não acessa o rádio do celular. `haWiFi` e `haZigbee` reaproveitam entidades compatíveis. Uma integração Wi-Fi no HA pode ou não depender de nuvem; isso não é garantido pelo Sentinela. Ajuste `maxAgeSeconds` à taxa de atualização e use as unidades V, A, W, kWh, °C, %, dBm; valores em outras unidades não são convertidos.
- `z2m` requer Zigbee2MQTT com coordenador e MQTT. Configure o nome exato (`friendly_name`) em `topic`. O MS-63A é um exemplo listado pelo Zigbee2MQTT. Para um modelo que publica `voltage_l1`, `power_l1` etc., `phase` aceita l1, l2 ou l3; confirme os campos na ficha do modelo. Um interruptor que só publica estado não vira medidor. Habilite disponibilidade no Zigbee2MQTT se quiser receber indicação explícita de offline. A mensagem retida não vira leitura recente.
- Para dispositivos usados em mais de um protocolo, cadastre um caminho por onde a grandeza é realmente publicada. A marca sozinha não indica compatibilidade. Teste um equipamento de cada vez com o hardware em bancada.

Fontes: [API Shelly](https://shelly-api-docs.shelly.cloud/gen2/), [BTHome no Home Assistant](https://www.home-assistant.io/integrations/bthome/), [REST Home Assistant](https://developers.home-assistant.io/docs/api/rest/), [Nova Digital MS-63A](https://www.zigbee2mqtt.io/devices/MS-63A.html).

## V4.1 · Aprovação da OS (demonstração)
Menu **Ordens de serviço**. Envie a OS-DEMO-001 da BT-03 para revisão e veja a pendência do executor. Use **Simular conferência da autorização do executor** e aprove com a revisora fictícia. O status final é **OS aprovada · aguardando avaliação no local**. Abrir uma nova revisão mantém a decisão anterior visível no histórico da sessão, mas não reaproveita a aprovação na nova versão. Também há devolução com motivo. 
Sem segunda aprovação do SESMT nesta tela. Isso não elimina o papel do SESMT quando houver ou qualquer obrigação aplicável. Não há login, banco compartilhado nem auditoria persistente para esta prévia; nenhuma ação inicia uma intervenção ou opera máquinas. Execução fica para uma etapa futura.
