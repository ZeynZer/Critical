// Problème : chaque coup dispose du même temps de simulation, quel que soit le téléphone.
import {newGame,drop} from './fusion.js';
export const STEPS = 300;
export const HEIGHT = 12;
const left=[.2,4,5.5,6.6], right=[9.8,4,4.5,6.6], fork=[[5,4,2.4,6],[5,4,7.6,6]];
const bridge=[2.5,6,7.5,6], post=[5,8,5,12];
export const chapters = ['Premiers contacts','Verre et gravité','Réactions en chaîne','Forger une étoile'];
// Base : [rang, abscisse]. Verre : [x1,y1,x2,y2]. Une solution sert d’indice,
// la réussite est toujours jugée sur la fusion obtenue, jamais sur cette suite.
export const levels = [
  ['Premier contact',3,[2],[[2,3],[1,7]],[],'3'],
  ['Double impact',4,[2],[[1,2],[2,5],[3,6.27]],[],'5'],
  ['Poussée latérale',5,[3],[[4,2.45],[3,4.05],[2,7.5]],[],'7'],
  ['La rampe',4,[2],[[2,7],[3,8.35]],[left],'7'],
  ['Point de rencontre',4,[2,2],[[3,5],[1,8]],[],'55'],
  ['La fourche',6,[3,4],[[3,1],[5,3]],fork,'32'],
  ['Contre-pente',5,[2,3],[[2,2],[4,4],[1,8]],[right],'83'],
  ['Sous le pont',5,[3,3],[[4,8]],[bridge],'89'],
  ['La cloison',5,[2,2,3],[[4,7]],[post],'678'],
  ['Le défilé',6,[3,3,4],[[5,4],[2,8]],[[.2,4,5.8,6],[9.8,7.2,5.1,8.5]],'185'],
  ['Chassé-croisé',6,[3,4,3],[[5,2.8],[1,8]],[[4,4,7.5,6],[1.5,6,3,7]],'325'],
  ['Le détour',5,[2,2,3],[[4,4],[1,7]],[right,[2,7,4.8,8.4]],'189'],
  ['Premier soleil',7,[3,4,5],[[3,2],[6,4.1]],[bridge,[8,7.2,5,8]],'212'],
  ['Jumelles',7,[4,4,4,4],[[6,2]],[post],'4333'],
  ['Équilibre',7,[3,4,3,5],[[6,2]],fork,'5143'],
  ['Géante rouge',8,[4,5,4,6],[[7,7.8]],[[.3,4,5,5],[2,7,5.5,8]],'3783']
].map(([name,target,queue,base,glass,hint])=>({name,target,queue,base,glass,hint}));
export function board(level) {
  const g = newGame(162,{sandbox:true});
  g.ht = HEIGHT;
  g.glass = level.glass;
  for (const [tier,x] of level.base) {
    g.cur = {k:'c',tier};
    drop(g,x);
    const b = g.bodies.at(-1);
    b.y = HEIGHT-b.r;
    b.fresh = false;
    b.hit = true;
    g.cool = 0;
  }
  g.drops = 0;
  g.log.length = 0;
  g.cur = {k:'c',tier:level.queue[0]};
  return g;
}
export function shoot(g,level,lane) {
  if (!Number.isInteger(lane) || lane<1 || lane>9 || g.drops>=level.queue.length || g.maxTier>=level.target) return false;
  g.cur = {k:'c',tier:level.queue[g.drops]};
  return drop(g,lane);
}
