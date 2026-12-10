import React, { useEffect, useMemo, useState } from 'react';
import { Copy, Users, Volume2, Settings, Plus, DoorOpen, Wifi, WifiOff, RotateCcw } from 'lucide-react';
import { newGame, playableEnds, placeTile, drawTile, findBotMove, nextRound } from './game';
import { supabase } from './supabase';

function Pip({n}) {
  const spots = {0:[],1:[4],2:[0,8],3:[0,4,8],4:[0,2,6,8],5:[0,2,4,6,8],6:[0,2,3,5,6,8]};
  return <div className="pips">{(spots[n] || []).map((p,i)=><i key={i} style={{gridArea:`${Math.floor(p/3)+1}/${p%3+1}`}} />)}</div>;
}
function Tile({tile, vertical=false, selected=false, onClick, compact=false}) {
  return <button className={`tile ${vertical?'vertical':''} ${selected?'selected':''} ${compact?'compact':''}`} onClick={onClick} aria-label={`${tile.a} e ${tile.b}`}>
    <Pip n={tile.a}/><span className="tile-divider"/><Pip n={tile.b}/>
  </button>;
}
const names = ['Você','Robô 1','Robô 2','Robô 3'];

export default function App() {
  const [playerCount,setPlayerCount] = useState(4);
  const [gameMode,setGameMode] = useState('ffa');
  const [target,setTarget] = useState(100);
  const [game,setGame] = useState(()=>newGame(4,'ffa',[],100));
  const [selected,setSelected] = useState(null);
  const [sideChoice,setSideChoice] = useState(null);
  const [roomCode,setRoomCode] = useState('');
  const [room,setRoom] = useState('');
  const [playerName,setPlayerName] = useState(localStorage.getItem('domino-name') || 'Jogador');
  const [mode,setMode] = useState('local');
  const [notice,setNotice] = useState('');
  const [chatOpen,setChatOpen] = useState(false);
  const [chat,setChat] = useState([]);
  const isOnline = !!supabase;

  useEffect(()=>{ localStorage.setItem('domino-name',playerName); },[playerName]);
  const hand = game.players[0].hand;
  const options = useMemo(()=>selected ? playableEnds(game,hand.find(t=>t.id===selected)||{}) : [],[game,selected,hand]);
  function startLocal() {
    const labels = ['Você', ...Array.from({length: playerCount - 1}, (_,i)=>`Robô ${i+1}`)];
    setGame(newGame(playerCount, gameMode, labels, target));
    setSelected(null); setMode('local'); setRoom('');
    setNotice('Partida de demonstração iniciada.');
  }
  async function createRoom() {
    if (!supabase) { setNotice('Configure o Supabase para habilitar partidas online.'); return; }
    const code = Math.random().toString(36).slice(2,7).toUpperCase();
    const initial = newGame(playerCount, gameMode, [playerName, ...Array.from({length:playerCount-1},(_,i)=>`Aguardando jogador ${i+2}`)], target);
    const {error} = await supabase.from('domino_rooms').insert({code, state:initial, host_name:playerName});
    if(error) { setNotice(error.message); return; }
    setRoom(code); setRoomCode(code); setGame(initial); setMode('online');
    setNotice(`Sala ${code} criada. Compartilhe o código com seus amigos.`);
    supabase.channel(`room-${code}`).on('postgres_changes',{event:'*',schema:'public',table:'domino_rooms',filter:`code=eq.${code}`},payload=>{ if(payload.new?.state) setGame(payload.new.state); }).subscribe();
  }
  async function joinRoom() {
    if (!supabase) { setNotice('Configure o Supabase para habilitar partidas online.'); return; }
    const code = roomCode.trim().toUpperCase();
    const {data,error} = await supabase.from('domino_rooms').select('*').eq('code',code).single();
    if(error || !data) { setNotice('Sala não encontrada. Confira o código.'); return; }
    setRoom(code); setGame(data.state); setMode('online'); setNotice(`Conectado à sala ${code}.`);
    supabase.channel(`room-${code}`).on('postgres_changes',{event:'*',schema:'public',table:'domino_rooms',filter:`code=eq.${code}`},payload=>{ if(payload.new?.state) setGame(payload.new.state); }).subscribe();
  }
  async function sync(next) {
    setGame(next);
    if(mode==='online' && room && supabase) await supabase.from('domino_rooms').update({state:next}).eq('code',room);
  }
  async function play(tile, side) {
    const next = placeTile(game,0,tile,side);
    if(next===game) { setNotice('Essa pedra não encaixa nessa extremidade.'); return; }
    setSelected(null); await sync(next);
  }
  async function drawOrPass() { await sync(drawTile(game,0)); setSelected(null); }
  function chooseTile(id) {
    setSelected(id===selected?null:id);
    setSideChoice(null);
  }
  function onTileAction() {
    if(!selected) return;
    const ends = playableEnds(game,hand.find(t=>t.id===selected));
    if(ends.length===1) play(selected,ends[0]);
    else if(ends.length===2) setSideChoice('choose');
  }
  const myTurn = game.turn===0 && game.status==='playing';
  useEffect(() => {
    if (mode !== 'local' || game.status !== 'playing' || game.turn === 0) return;
    const botIndex = game.turn;
    const timer = setTimeout(() => {
      const move = findBotMove(game, botIndex);
      setGame(move ? placeTile(game, botIndex, move.tile.id, move.side) : drawTile(game, botIndex));
    }, 650);
    return () => clearTimeout(timer);
  }, [game, mode]);
  const leftEnd = game.board[0]?.left;
  const rightEnd = game.board.at(-1)?.right;

  return <main className="app">
    <header className="topbar">
      <div className="brand"><span className="brand-mark">◆</span> DOMINÓ <small>ONLINE</small></div>
      <div className="top-actions"><span className={`connection ${isOnline?'':'offline'}`}>{isOnline?<Wifi size={15}/>:<WifiOff size={15}/>} {isOnline?'Conexão disponível':'Modo demonstração'}</span><button className="icon-btn" onClick={()=>setChatOpen(!chatOpen)} title="Chat">☰</button><button className="icon-btn" onClick={()=>setNotice('Configurações em breve.') }><Settings size={18}/></button></div>
    </header>

    {!room && <section className="lobby">
      <div><h1>Uma mesa. Seus amigos. Uma partida.</h1><p>Crie uma sala privada ou comece uma partida de demonstração.</p></div>
      <div className="lobby-controls">
        <select value={playerCount} onChange={e=>setPlayerCount(Number(e.target.value))} aria-label="Quantidade de jogadores"><option value="2">2 jogadores</option><option value="3">3 jogadores</option><option value="4">4 jogadores</option></select>
        <select value={gameMode} onChange={e=>setGameMode(e.target.value)} aria-label="Modalidade"><option value="ffa">Todos contra todos</option><option value="teams" disabled={playerCount!==4}>2x2 — Duplas</option></select>
        <select value={target} onChange={e=>setTarget(Number(e.target.value))} aria-label="Meta de pontos"><option value="50">50 pontos</option><option value="100">100 pontos</option><option value="150">150 pontos</option></select>
        <input value={playerName} onChange={e=>setPlayerName(e.target.value)} placeholder="Seu nome" maxLength="18"/><button className="primary" onClick={createRoom}><Plus size={17}/> Criar sala</button><div className="join"><input value={roomCode} onChange={e=>setRoomCode(e.target.value)} placeholder="Código da sala" maxLength="8"/><button onClick={joinRoom}>Entrar</button></div><button className="subtle" onClick={startLocal}>Jogar demonstração</button></div>
    </section>}

    <section className="table-area">
      {game.players.length >= 3 && <div className="player player-top"><div className="avatar">{game.players[2].name.slice(0,2).toUpperCase()}</div><div><b>{game.players[2].name}</b><small>{game.players[2].hand.length} pedras</small></div></div>}
      {game.players.length >= 2 && <div className="player player-left"><div className="avatar">{game.players[1].name.slice(0,2).toUpperCase()}</div><div><b>{game.players[1].name}</b><small>{game.players[1].hand.length} pedras</small></div></div>}
      {game.players.length === 4 && <div className="player player-right"><div className="avatar">{game.players[3].name.slice(0,2).toUpperCase()}</div><div><b>{game.players[3].name}</b><small>{game.players[3].hand.length} pedras</small></div></div>}
      <div className="board-wrap">
        <div className="board">
          {game.board.length===0 ? <div className="empty-board"><span>◆</span><b>MESA DE DOMINÓ</b><small>A primeira pedra começa aqui</small></div> :
            <div className="chain">{game.board.map((p,i)=><Tile key={`${p.tile.id}-${i}`} tile={p.tile} compact/>)}</div>}
          <div className="ends"><span>{leftEnd===undefined?'':`Ponta ${leftEnd}`}</span><span>{rightEnd===undefined?'':`Ponta ${rightEnd}`}</span></div>
        </div>
      </div>
      <div className="score-strip">Meta: {game.target} · {game.scores.map((v,i)=>`${game.mode==='teams'?'Dupla '+(i+1):game.players[i]?.name||'Jogador '+(i+1)}: ${v}`).join(' | ')}</div>
      <div className="status">{game.message} {notice && <span> · {notice}</span>}</div>
    </section>

    <footer className="hand-area">
      <div className="hand-heading"><div><b>Suas pedras</b><small>{hand.length} restantes</small></div><div className="turn-label">{myTurn?'SUA VEZ':'AGUARDE'}</div></div>
      <div className="hand-scroll">{hand.map(tile=><Tile key={tile.id} tile={tile} selected={selected===tile.id} onClick={()=>chooseTile(tile.id)}/>)}</div>
      <div className="hand-actions"><button className="secondary" onClick={drawOrPass} disabled={!myTurn}>Comprar / passar</button><button className="primary play-btn" onClick={onTileAction} disabled={!selected || !myTurn}>Jogar pedra</button>{sideChoice==='choose' && <div className="side-picker"><button onClick={()=>{play(selected,'left');setSideChoice(null)}}>Ponta esquerda</button><button onClick={()=>{play(selected,'right');setSideChoice(null)}}>Ponta direita</button></div>}<button className="icon-btn restart" onClick={startLocal}><RotateCcw size={17}/></button></div>
    </footer>

    {chatOpen && <aside className="chat-panel"><b>Chat da partida</b><p>O chat ficará disponível nas salas online.</p><button onClick={()=>setChatOpen(false)}>Fechar</button></aside>}
    {(game.status==='round-finished' || game.status==='match-finished') && <div className="modal"><div className="modal-card"><h2>{game.status==='match-finished'?'Partida encerrada':'Fim da mão'}</h2><p>{game.message}</p>{game.roundWinner && <p>{game.roundWinner.blocked?'Saldo da mão':'Pontos da mão'}: <b>{game.roundWinner.award}</b></p>}<p>Placar: {game.scores.map((v,i)=>`${game.mode==='teams'?'Dupla '+(i+1):game.players[i]?.name||'Jogador '+(i+1)}: ${v}`).join(' · ')}</p>{game.status==='round-finished'?<button className="primary" onClick={()=>{setGame(nextRound(game));setSelected(null)}}>Próxima mão</button>:<button className="primary" onClick={startLocal}>Nova partida</button>}</div></div>}
    <div className="mobile-hint">Para melhor experiência, gire o celular na horizontal.</div>
  </main>;
}
