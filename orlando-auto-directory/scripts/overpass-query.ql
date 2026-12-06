/*
  Consulta Overpass para oficinas e lojas de pneus na região de Orlando/Kissimmee.
  Caixa: sul, oeste, norte, leste.

  Como usar sem acesso direto à API:
    1. Abra https://overpass-turbo.eu/ no navegador.
    2. Cole esta consulta e clique em "Executar".
    3. Exportar > "dados brutos diretamente da Overpass API" (formato JSON)
       e salve como osm.json.
    4. node scripts/import-osm.mjs osm.json

  Dados: © colaboradores do OpenStreetMap, licença ODbL.
*/
[out:json][timeout:90];
(
  nwr["shop"~"^(car_repair|tyres)$"]["name"](28.25,-81.52,28.56,-81.35);
  nwr["amenity"="car_repair"]["name"](28.25,-81.52,28.56,-81.35);
);
out center tags;
