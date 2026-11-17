// A jornada: um capítulo por bioma. `ready` = já jogável. x/y = posição no mapa (0–100 % do pergaminho; o Brasil é desenhado em mapa.html). lado: 'esq' põe o rótulo à esquerda do nó, onde o mapa é apertado.
export const CHAPTERS = [
  { id: 'pantanal', num: 1, nome: 'Pantanal', regiao: 'Centro-Oeste', lema: 'o pulso das águas', cor: '#2e8ba8', x: 46.6, y: 60.8, ready: true },
  { id: 'cerrado', num: 2, nome: 'Cerrado', regiao: 'Planalto Central', lema: 'fogo e veredas', cor: '#c9832e', x: 57.5, y: 50.5, ready: true },
  { id: 'amazonia', num: 3, nome: 'Amazônia', regiao: 'Norte', lema: 'o rio que anda', cor: '#3f8a3a', x: 40.2, y: 31.1, ready: true },
  { id: 'caatinga', num: 4, nome: 'Caatinga', regiao: 'Nordeste', lema: 'a sede do sertão', cor: '#d8a23c', x: 68.7, y: 39.3, ready: true },
  { id: 'mata', num: 5, nome: 'Mata Atlântica', regiao: 'Sudeste', lema: 'a mata e a estrada', cor: '#2f7d5a', x: 65.5, y: 64.5, ready: true },
  { id: 'pampa', num: 6, nome: 'Pampa', regiao: 'Sul', lema: 'o reencontro', cor: '#7f9fb5', x: 50.1, y: 85.2, ready: true },
  { id: 'litoral', num: 7, nome: 'Litoral', regiao: 'Costa', lema: 'a maré e o novo lar', cor: '#2aa7a0', x: 63.3, y: 83.3, ready: true },
  { id: 'araucarias', num: 8, nome: 'Araucárias', regiao: 'Serra do Sul', lema: 'o pinhão e a nascente', cor: '#3d6b4f', x: 49.5, y: 75.5, lado: 'esq', ready: true },
  { id: 'cidade', num: 9, nome: 'Cidade', regiao: 'Rio urbano', lema: 'o rio que passa na cidade', cor: '#7a7f8c', x: 56.5, y: 69.5, ready: true },
];
