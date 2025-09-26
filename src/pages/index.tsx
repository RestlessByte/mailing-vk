import React, { useEffect, useState } from 'react';

type Subscriber = { id: number; user_id: number; consent: number; ts: number; tags: string };
type Bot = { id:number; name:string; group_id:number; is_active:0|1; ts:number };

export default function Home() {
  const [authed, setAuthed] = useState(false);
  const [pass, setPass] = useState('');
  const [subs, setSubs] = useState<Subscriber[]>([]);
  const [text, setText] = useState('');
  const [stats, setStats] = useState<any[]>([]);
  const [sending, setSending] = useState(false);
  const [bots, setBots] = useState<Bot[]>([]);
  const [active, setActive] = useState<Bot | null>(null);
  const [newBot, setNewBot] = useState({name:'', group_id:'', token:'', confirm:''});

  // Новые состояния
  const [mode, setMode] = useState<'active'|'selected'|'all'>('active');
  const [selected, setSelected] = useState<number[]>([]);
  const [testUid, setTestUid] = useState('');

  async function checkAuth() {
    const r = await fetch('/api/admin/login'); const j = await r.json(); setAuthed(!!j.authed);
  }
  useEffect(()=>{ checkAuth(); },[]);

  async function login() {
    const r = await fetch('/api/admin/login',{method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({password:pass})});
    if (r.ok) { setAuthed(true); setPass(''); await loadAll(); } else alert('Неверный пароль');
  }
  async function logout() { await fetch('/api/admin/login',{method:'DELETE'}); setAuthed(false); }

  async function loadAll() {
    const s = await fetch('/api/subscribers').then(r=>r.json()); setSubs(s);
    const st = await fetch('/api/outbox/stats').then(r=>r.json()); setStats(st);
    const b  = await fetch('/api/bots').then(r=>r.json()); setBots(b.items||[]); setActive(b.active||null);
  }
  useEffect(()=>{ if (authed) loadAll(); },[authed]);

  async function enqueue() {
    if (!text.trim()) return;
    const body:any = { text, target: mode };
    if (mode==='selected') body.botIds = selected;
    const r = await fetch('/api/broadcast/enqueue',{
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
    });
    if (r.ok){ setText(''); loadAll(); }
    else { try { const j=await r.json(); alert((j.error||'enqueue failed') + (j.detail? ': '+j.detail:'')); } catch { alert('enqueue failed'); } }
  }

  async function startSend() {
    setSending(true);
    try { const r = await fetch('/api/broadcast/send',{method:'POST'}); if(!r.ok) throw new Error('send failed'); await loadAll(); }
    catch(e:any){ alert(e.message); }
    setSending(false);
  }

  async function createBot(e:React.FormEvent) {
    e.preventDefault();
    const body = { ...newBot, group_id: Number(newBot.group_id) };
    const r = await fetch('/api/bots',{method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)});
    if (r.ok) { setNewBot({name:'', group_id:'', token:'', confirm:''}); await loadAll(); } else alert('bot create failed');
  }
  async function activateBot(id:number) {
    const r = await fetch('/api/bots/active',{method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({id})});
    if (r.ok) await loadAll();
  }
  async function addTestUid() {
    const uid = Number(testUid);
    if (!uid) return;
    const r = await fetch(`/api/subscribers/add?user_id=${uid}`);
    if (r.ok) { setTestUid(''); await loadAll(); } else { try { const j=await r.json(); alert(j.error||'add failed'); } catch { alert('add failed'); } }
  }

  if (!authed) {
    return (
      <div className="container">
        <div className="card">
          <h1>Вход / Установка пароля</h1>
          <p>При первом входе введи желаемый пароль администратора — он сохранится.</p>
          <div className="row">
            <input type="password" placeholder="ADMIN PASSWORD" value={pass} onChange={e=>setPass(e.target.value)} />
            <button onClick={login}>Войти</button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div className="row" style={{justifyContent:'space-between', marginBottom:12}}>
        <h1>Админ-панель</h1>
        <div className="row" style={{gap:8}}>
          <a href="/dialogs"><button>Диалоги</button></a>
          <button onClick={logout}>Выход</button>
        </div>
      </div>

      <div className="card">
        <h2>Боты (сообщества)</h2>
        <p className="badge">Активный: {active ? `${active.name} (#${active.group_id})` : '—'}</p>
        <div className="row" style={{gap:8,marginTop:6,flexWrap:'wrap'}}>
          <label><input type="radio" name="mode" checked={mode==='active'} onChange={()=>setMode('active')} /> От активного</label>
          <label><input type="radio" name="mode" checked={mode==='selected'} onChange={()=>setMode('selected')} /> От выбранных</label>
          <label><input type="radio" name="mode" checked={mode==='all'} onChange={()=>setMode('all')} /> От всех ботов</label>
        </div>

        <div className="row" style={{gap:8, flexWrap:'wrap'}}>
          {bots.map(b=>(
            <div key={b.id} className="card" style={{border:b.is_active? '1px solid var(--acc)': '1px solid #16202c'}}>
              <div><b>{b.name}</b></div>
              <div style={{fontSize:12, opacity:.8}}>group_id: {b.group_id}</div>
              <div className="row" style={{marginTop:6, gap:8}}>
                {!b.is_active && <button onClick={()=>activateBot(b.id)}>Сделать активным</button>}
                {mode==='selected' && (
                  <label style={{fontSize:12}}>
                    <input
                      type="checkbox"
                      checked={selected.includes(b.id)}
                      onChange={e=> setSelected(v=> e.target.checked? [...new Set([...v,b.id])]: v.filter(x=>x!==b.id))}
                    /> &nbsp;в рассылку
                  </label>
                )}
              </div>
            </div>
          ))}
        </div>

        <hr/>
        <form onSubmit={createBot} className="row" style={{gap:8, flexWrap:'wrap'}}>
          <input placeholder="Название" value={newBot.name} onChange={e=>setNewBot(v=>({...v, name:e.target.value}))}/>
          <input placeholder="VK_GROUP_ID" value={newBot.group_id} onChange={e=>setNewBot(v=>({...v, group_id:e.target.value}))}/>
          <input placeholder="VK_GROUP_TOKEN" value={newBot.token} onChange={e=>setNewBot(v=>({...v, token:e.target.value}))} style={{minWidth:320}}/>
          <input placeholder="VK_CALLBACK_CONFIRM" value={newBot.confirm} onChange={e=>setNewBot(v=>({...v, confirm:e.target.value}))}/>
          <button type="submit">Добавить бота</button>
        </form>
      </div>

      <div style={{height:12}} />

      <div className="card">
        <h2>Подписчики</h2>
        <p className="badge">Всего: {subs.length}</p>
        {subs.length===0 && <div style={{fontSize:12,opacity:.8,whiteSpace:'pre-line'}}>
{`Нет opt-in подписчиков. Подключи Callback API к URL /api/vk/callback и нажми «Разрешить сообщения» в сообществе с реального аккаунта.
Для быстрого теста можно добавить UID ниже (временно):`}
        </div>}
        <div className="row" style={{gap:8,marginTop:6}}>
          <input placeholder="Добавить UID (временно)" value={testUid} onChange={e=>setTestUid(e.target.value)} />
          <button onClick={addTestUid}>Добавить тест UID</button>
        </div>
        <table>
          <thead><tr><th>User ID</th><th>Consent</th><th>Tags</th></tr></thead>
          <tbody>
            {subs.map(s=>(
              <tr key={s.id}>
                <td>{s.user_id}</td>
                <td>{s.consent ? '✅' : '❌'}</td>
                <td>{s.tags || '-'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div style={{height:12}} />

      <div className="card">
        <h2>Новая рассылка (только opt-in)</h2>
        <textarea
          style={{ width: '100%', minHeight: 120, background: '#0c121a', color: 'white', padding: 12, borderRadius: 10, border: '1px solid #1f2a38' }}
          placeholder="Текст сообщения..."
          value={text}
          onChange={e=>setText(e.target.value)}
        />
        <div className="row" style={{ marginTop: 8 }}>
          <button onClick={enqueue}>Поставить в очередь</button>
          <button disabled={sending} onClick={startSend}>{sending ? 'Отправка...' : 'Старт отправки'}</button>
          <div className="badge">Статусы: {stats.map(s => `${s.status}:${s.c}`).join('  ') || '—'}</div>
        </div>
      </div>

      <div style={{height:18}} />
      <div style={{fontSize:12,opacity:.7,textAlign:'center'}}>
        © {new Date().getFullYear()} ByteMind / RestlessByte • GitHub: <a href="https://github.com/RestlessByte" target="_blank" rel="noreferrer">github.com/RestlessByte</a> • Site: <a href="https://RestlessByte.github.io" target="_blank" rel="noreferrer">RestlessByte.github.io</a>
      </div>
    </div>
  );
}
