import React, { useEffect, useMemo, useState } from 'react';

type Conv = {
  peer_id: number;
  title: string;
  peer_type: string;
  unread_count: number;
  last_message: string;
  last_date: number | null;
};
type Msg = {
  id: number; from_id: number; peer_id: number; text: string; date: number | null; out: number;
};

function fmtDate(ms: number | null) {
  if (!ms) return '';
  const d = new Date(ms);
  return d.toLocaleString();
}

export default function Dialogs() {
  const [convs, setConvs] = useState<Conv[]>([]);
  const [loadingConvs, setLoadingConvs] = useState(false);
  const [peerId, setPeerId] = useState<number | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [text, setText] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);

  const activeConv = useMemo(() => convs.find(c => c.peer_id === peerId) || null, [convs, peerId]);

  async function loadConversations() {
    setLoadingConvs(true);
    try {
      const res = await fetch('/api/dialogs/conversations?count=30');
      const data = await res.json();
      setConvs(data.items || []);
    } finally { setLoadingConvs(false); }
  }

  async function loadHistory(id: number) {
    setLoadingMsgs(true);
    try {
      const res = await fetch(`/api/dialogs/history?peer_id=${id}&count=50`);
      const data = await res.json();
      const items: Msg[] = (data.items || []).slice().reverse(); // от старых к новым
      setMessages(items);
    } finally { setLoadingMsgs(false); }
  }

  async function send() {
    if (!peerId || !text.trim()) return;
    const payload = { peer_id: peerId, message: text.trim() };
    const resp = await fetch('/api/dialogs/send', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify(payload)
    });
    if (resp.ok) {
      setText('');
      await loadHistory(peerId);
      await loadConversations();
    } else {
      alert('Ошибка отправки');
    }
  }

  useEffect(() => { loadConversations(); }, [refreshKey]);
  useEffect(() => { if (peerId) loadHistory(peerId); }, [peerId]);

  return (
    <div className="container" style={{display:'grid', gridTemplateColumns:'360px 1fr', gap:16}}>
      <div className="card" style={{height:'calc(100vh - 64px)', overflow:'auto'}}>
        <div className="row" style={{justifyContent:'space-between'}}>
          <h2>Диалоги</h2>
          <button onClick={() => setRefreshKey(v=>v+1)} disabled={loadingConvs}>
            {loadingConvs ? 'Обновление...' : 'Обновить'}
          </button>
        </div>
        <div style={{marginTop:8}} />
        {convs.length === 0 && !loadingConvs && <div className="badge">Бесед нет</div>}
        <div style={{display:'flex', flexDirection:'column', gap:8}}>
          {convs.map(c => (
            <div key={c.peer_id}
                 className="card"
                 style={{
                   padding:'10px 12px',
                   border:c.peer_id===peerId?'1px solid var(--acc)':'1px solid #16202c',
                   cursor:'pointer'
                 }}
                 onClick={() => setPeerId(c.peer_id)}>
              <div style={{display:'flex', justifyContent:'space-between', alignItems:'center'}}>
                <div style={{fontWeight:700}}>{c.title}</div>
                {c.unread_count>0 && <span className="badge">+{c.unread_count}</span>}
              </div>
              <div style={{color:'var(--muted)', fontSize:12}}>{fmtDate(c.last_date)}</div>
              <div style={{marginTop:6, color:'#cfe6ff'}}>{c.last_message || <i>без текста</i>}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card" style={{height:'calc(100vh - 64px)', display:'flex', flexDirection:'column'}}>
        <h2 style={{marginBottom:8}}>{activeConv ? activeConv.title : 'Выберите диалог'}</h2>
        <div style={{flex:1, overflow:'auto', background:'#0c121a', border:'1px solid #1f2a38', borderRadius:12, padding:12}}>
          {loadingMsgs && <div className="badge">Загрузка...</div>}
          {!loadingMsgs && messages.length===0 && <div className="badge">Нет сообщений</div>}
          <div style={{display:'flex', flexDirection:'column', gap:8}}>
            {messages.map(m => (
              <div key={m.id} style={{
                alignSelf: m.out ? 'flex-end' : 'flex-start',
                maxWidth:'70%',
                background: m.out ? 'var(--acc)' : '#101824',
                color: m.out ? '#072242' : 'var(--txt)',
                padding:'8px 10px',
                borderRadius:12
              }}>
                <div style={{whiteSpace:'pre-wrap'}}>{m.text || <i>вложение/без текста</i>}</div>
                <div style={{fontSize:11, marginTop:4, opacity:.8, textAlign: m.out?'right':'left'}}>
                  {fmtDate(m.date)}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div style={{marginTop:10}} />
        <div className="row">
          <input
            style={{flex:1}}
            placeholder={activeConv ? 'Сообщение...' : 'Сначала выберите диалог'}
            value={text}
            onChange={e=>setText(e.target.value)}
            onKeyDown={e=>{ if (e.key==='Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            disabled={!activeConv}
          />
          <button onClick={send} disabled={!activeConv || !text.trim()}>Отправить</button>
        </div>
      </div>
    </div>
  );
}
