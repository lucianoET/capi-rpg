// A jornada: um capítulo por bioma. `ready` = já jogável. x/y = posição no mapa (0–100 %).
export const CHAPTERS = [
  { id: 'pantanal', num: 1, nome: 'Pantanal', regiao: 'Centro-Oeste', lema: 'o pulso das águas', cor: '#2e8ba8', x: 36, y: 62, ready: true },
  { id: 'cerrado', num: 2, nome: 'Cerrado', regiao: 'Planalto Central', lema: 'fogo e veredas', cor: '#c9832e', x: 50, y: 52, ready: true },
  { id: 'amazonia', num: 3, nome: 'Amazônia', regiao: 'Norte', lema: 'o rio que anda', cor: '#3f8a3a', x: 32, y: 30, ready: false },
  { id: 'caatinga', num: 4, nome: 'Caatinga', regiao: 'Nordeste', lema: 'a sede do sertão', cor: '#d8a23c', x: 74, y: 35, ready: false },
  { id: 'mata', num: 5, nome: 'Mata Atlântica', regiao: 'Sudeste', lema: 'a mata e a estrada', cor: '#2f7d5a', x: 70, y: 64, ready: false },
  { id: 'pampa', num: 6, nome: 'Pampa', regiao: 'Sul', lema: 'o reencontro', cor: '#7f9fb5', x: 48, y: 78, ready: false },
];
