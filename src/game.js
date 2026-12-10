export function makeDeck(){const d=[];for(let a=0;a<=6;a++)for(let b=a;b<=6;b++)d.push({id:`${a}-${b}`,a,b});return d}
export function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
export function newGame(count=4,mode='ffa',names=[],target=100){
 const deck=shuffle(makeDeck()),hands=Array.from({length:count},(_,i)=>deck.slice(i*7,i*7+7));
 const boneyard=deck.slice(count*7);let starter=0;
 for(let i=0;i<count;i++)if(hands[i].some(t=>t.a===6&&t.b===6))starter=i;
 const players=hands.map((hand,i)=>({id:`p${i}`,name:names[i]||(i?'Robô '+i:'Você'),hand,team:mode==='teams'?i%2:i}));
 return {playerCount:count,mode,target,players,board:[],boneyard,turn:starter,passes:0,status:'playing',
 scores:mode==='teams'?[0,0]:Array(count).fill(0),round:1,message:`${players[starter].name} começa.`};
}
export function playableEnds(g,t){if(!t)return[];if(!g.board.length)return['left'];const l=g.board[0].left,r=g.board.at(-1).right,o=[];if(t.a===l||t.b===l)o.push('left');if(t.a===r||t.b===r)o.push('right');return o}
const points=p=>p.hand.reduce((s,t)=>s+t.a+t.b,0);
function finishHand(g,winner,blocked){
 const totals=g.players.map(points);let award,scoreIndex;
 if(g.mode==='teams'){
  const team=g.players[winner].team,own=totals.reduce((s,v,i)=>s+(g.players[i].team===team?v:0),0),opp=totals.reduce((s,v,i)=>s+(g.players[i].team!==team?v:0),0);
  award=blocked?opp-own:opp;scoreIndex=team;g.roundWinner={kind:'team',team,award:Math.max(0,award),blocked,totals};
 }else{
  const own=totals[winner],opp=totals.reduce((s,v,i)=>s+(i===winner?0:v),0);
  award=blocked?opp-own:opp;scoreIndex=winner;g.roundWinner={kind:'player',player:winner,award:Math.max(0,award),blocked,totals};
 }
 award=Math.max(0,award);g.scores[scoreIndex]+=award;
 const score=g.scores[scoreIndex];
 if(score>=g.target){g.status='match-finished';g.matchWinner=g.mode==='teams'?`Dupla ${scoreIndex+1}`:g.players[winner].name;g.message=`${g.matchWinner} venceu com ${score} pontos!`}
 else{g.status='round-finished';g.message=blocked?'Jogo trancado: mão decidida pelo menor saldo.':`${g.players[winner].name} bateu e venceu a mão.`}
 return g;
}
export function placeTile(game,pi,id,side){
 const g=structuredClone(game);if(g.status!=='playing'||g.turn!==pi)return game;
 const hand=g.players[pi].hand,t=hand.find(x=>x.id===id);if(!t||(g.board.length&&!playableEnds(g,t).includes(side)))return game;
 hand.splice(hand.findIndex(x=>x.id===id),1);let p;
 if(!g.board.length){p={left:t.a,right:t.b,tile:t,player:pi};g.board.push(p)}
 else if(side==='left'){p=t.b===g.board[0].left?{left:t.a,right:t.b,tile:t,player:pi}:{left:t.b,right:t.a,tile:{...t,a:t.b,b:t.a},player:pi};g.board.unshift(p)}
 else{p=t.a===g.board.at(-1).right?{left:t.a,right:t.b,tile:t,player:pi}:{left:t.b,right:t.a,tile:{...t,a:t.b,b:t.a},player:pi};g.board.push(p)}
 g.passes=0;if(!hand.length)return finishHand(g,pi,false);
 g.turn=(pi+1)%g.players.length;g.message=`Vez de ${g.players[g.turn].name}.`;return g;
}
export function drawTile(game,pi){
 const g=structuredClone(game);if(g.status!=='playing'||g.turn!==pi)return game;
 if(g.boneyard.length){g.players[pi].hand.push(g.boneyard.shift());g.message=`${g.players[pi].name} comprou uma pedra.`;return g}
 g.passes++;g.turn=(pi+1)%g.players.length;g.message=`Passou. Vez de ${g.players[g.turn].name}.`;
 if(g.passes>=g.players.length){const totals=g.players.map(points);let winner;
  if(g.mode==='teams'){const teamTotals=[0,0];totals.forEach((v,i)=>teamTotals[g.players[i].team]+=v);const team=teamTotals[0]<=teamTotals[1]?0:1;winner=g.players.findIndex(p=>p.team===team)}
  else winner=totals.indexOf(Math.min(...totals));
  return finishHand(g,winner,true)}
 return g;
}
export function findBotMove(g,pi){const c=g.players[pi].hand.flatMap(tile=>playableEnds(g,tile).map(side=>({tile,side})));c.sort((a,b)=>(b.tile.a+b.tile.b)-(a.tile.a+a.tile.b));return c[0]||null}
export function nextRound(g){const n=newGame(g.playerCount,g.mode,g.players.map(p=>p.name),g.target);n.scores=[...g.scores];n.round=g.round+1;return n}
