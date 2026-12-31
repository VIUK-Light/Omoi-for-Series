import { ivory, ink, sea, mint, red, sun, grape, g, p, ln, r, dot, oval, many, desk, shine } from './panels.mjs?v=1';

function charm(color) {
  return ln('M0-44a14 14 0 1 1 .1 0v10', sun, 6) +
    oval(-17, 54, 14, 6, sun) + oval(17, 54, 14, 6, sun) +
    oval(0, 8, 43, 49, ink) + oval(0, 6, 40, 47, color) +
    oval(0, 14, 32, 36, ivory) + dot(-12, -6, 4, ink) + dot(12, -6, 4, ink) +
    ln('M-19-15l11 4M19-15l-11 4', ink, 3) + p('M-7 2L0-2L7 2L0 8Z', sun) +
    ln('M-28 16Q0 25 28 16', red, 9) + ln('M16 21l8 14', red, 8);
}
const penguin = charm(sea);
const gift = r(-58,-27,116,92,red,8) + r(-65,-38,130,28,'#ff7881',6) +
  r(-10,-38,20,103,sun) + ln('M0-39C-75-43-37-104 0-39C37-104 75-43 0-39',sun,10);
const calendar = r(-85,-62,170,128,ivory,8) + r(-85,-62,170,24,red,5) +
  many(7,i=>dot(-66+i*22,-52,4,ivory)) + many(4,i=>ln('M-72 '+(i*23-24)+'h144','#e6cba5',2)) +
  g(39,13,.54,10,penguin);
const phone = r(-42,-82,84,168,ink,13) + r(-36,-76,72,149,ivory,9) +
  r(-14,-74,28,6,ink,3) + r(-30,-50,50,18,mint,6) + r(-19,-24,49,18,sun,6) +
  r(-30,3,43,18,mint,6) + dot(0,49,15,sea) + ln('M-7 45q3 9 13 10',ivory,5);
const note = r(-71,-73,142,148,ivory,4) + r(-71,-73,142,28,sea,4) +
  many(5,i=>ln('M-48 '+(i*18-22)+'h'+(i===4?48:95),grape,4));
const pair = g(-42,0,1,6,penguin) + g(42,0,1,-6,charm(grape));
const statement = (incoming) => note + g(30,43,1,0,
  dot(0,0,20,incoming ? sea : red) + ln(incoming ? 'M-10 0H10M0-10V10' : 'M-10 0H10',ivory,5));
const deposit = statement(true), transfer = statement(false);
const scene = (tone, left, right, tilt = -10) => desk(tone) +
  g(216,104,1,tilt,left) + g(418,100,1,-tilt,right) + shine(99,74) + shine(533,132,.7);
export const bank = {
  opening: scene(3,phone,gift,12),
  choice: scene(0,phone,penguin),
  branches: [scene(1,phone,phone), scene(0,calendar,penguin)],
  game: scene(2,phone,note),
  snapshots: [scene(3,deposit,transfer), scene(0,phone,gift), scene(1,deposit,phone)],
  result: scene(0,deposit,transfer,0),
  outcomes: [scene(2,phone,transfer), scene(1,phone,deposit), scene(3,phone,deposit), scene(0,deposit,transfer), scene(0,phone,transfer)],
  perspectives: [scene(1,gift,phone), scene(1,phone,phone,5), scene(1,transfer,phone), scene(0,calendar,note), scene(0,calendar,phone)],
  later: [scene(3,phone,note), scene(2,phone,phone), scene(2,calendar,note), scene(3,penguin,note), scene(0,calendar,pair,0)],
  answer: [scene(1,gift,transfer), scene(2,phone,deposit), scene(3,transfer,deposit), scene(3,calendar,transfer), scene(2,pair,phone,0)],
};
