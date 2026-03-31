import React, { useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useTTS } from '../context/useTTS';
import TTSPlayer from '../components/TTSPlayer';
import TTSSettingsPanel from '../components/TTSSettingsPanel';

const LANGUAGES = [
  { code:'te', name:'Telugu', script:'తెలుగు', locale:'te-IN' },
  { code:'hi', name:'Hindi', script:'हिन्दी', locale:'hi-IN' },
  { code:'ta', name:'Tamil', script:'தமிழ்', locale:'ta-IN' },
  { code:'kn', name:'Kannada', script:'ಕನ್ನಡ', locale:'kn-IN' },
  { code:'ml', name:'Malayalam', script:'മലയാളം', locale:'ml-IN' },
  { code:'bn', name:'Bengali', script:'বাংলা', locale:'bn-IN' },
  { code:'mr', name:'Marathi', script:'मराठी', locale:'mr-IN' },
  { code:'gu', name:'Gujarati', script:'ગુજરાતી', locale:'gu-IN' },
  { code:'pa', name:'Punjabi', script:'ਪੰਜਾਬੀ', locale:'pa-IN' },
  { code:'ur', name:'Urdu', script:'اردو', locale:'ur-PK' },
];

export default function ChatPage() {
  const { user, logout, saveTtsSettings } = useAuth();
  const tts = useTTS();

  const [chats, setChats] = useState([]);
  const [activeChatId, setActiveChatId] = useState(null);
  const [entries, setEntries] = useState([]);
  const [chatTitle, setChatTitle] = useState('');

  const [inputText, setInputText] = useState('');
  const [targetLang, setTargetLang] = useState(user?.ttsSettings?.defaultLanguage || 'hi');
  const [ttsSettings, setTtsSettings] = useState({
    defaultLanguage: user?.ttsSettings?.defaultLanguage || 'hi',
    volume: user?.ttsSettings?.volume ?? 1,
    rate: user?.ttsSettings?.rate ?? 1,
    pitch: user?.ttsSettings?.pitch ?? 1,
    autoPlay: user?.ttsSettings?.autoPlay ?? true
  });

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [renameId, setRenameId] = useState(null);
  const [renameVal, setRenameVal] = useState('');

  const bottomRef = useRef(null);

  useEffect(() => { fetchChats(); }, []);
  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [entries]);

  const fetchChats = async () => {
    try { const r = await axios.get('/api/chats'); setChats(r.data.chats); } catch {}
  };

  const loadChat = async (id) => {
    try {
      const r = await axios.get(`/api/chats/${id}`);
      const chat = r.data.chat;
      // Add locale to each entry
      const enriched = chat.entries.map(e => ({
        ...e,
        locale: LANGUAGES.find(l => l.code === e.targetLanguage)?.locale || e.targetLanguage + '-IN'
      }));
      setActiveChatId(id);
      setEntries(enriched);
      setChatTitle(chat.title);
    } catch {}
  };

  const newChat = async () => {
    tts.stop();
    setActiveChatId(null);
    setEntries([]);
    setChatTitle('');
    setInputText('');
  };

  const handleTranslate = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || translating) return;
    setTranslating(true);
    tts.stop();

    try {
      const lang = LANGUAGES.find(l => l.code === targetLang);
      const r = await axios.post('/api/translate', {
        text: inputText.trim(),
        targetLanguage: targetLang,
        chatId: activeChatId || undefined,
        ttsSettings: { volume: ttsSettings.volume, rate: ttsSettings.rate, pitch: ttsSettings.pitch }
      });

      const newEntry = {
        ...r.data.entry,
        locale: lang?.locale || targetLang + '-IN'
      };

      setEntries(prev => [...prev, newEntry]);
      setActiveChatId(r.data.chatId);
      setChatTitle(r.data.chatTitle);

      
      setChats(prev => {
        const exists = prev.find(c => c._id === r.data.chatId);
        if (exists) return prev.map(c => c._id === r.data.chatId ? { ...c, title: r.data.chatTitle, updatedAt: new Date() } : c);
        return [{ _id: r.data.chatId, title: r.data.chatTitle, entries: [], updatedAt: new Date() }, ...prev];
      });

      // setInputText(''); // commented out to allow re-translating same text

     
      if (ttsSettings.autoPlay && r.data.entry.audioBase64) {
        setTimeout(() => {
          tts.playBase64(
            r.data.entry.audioBase64,
            { volume: ttsSettings.volume, rate: ttsSettings.rate },
            newEntry._id
          );
        }, 300);
      }
    } catch (err) {
      alert(err.response?.data?.message || 'Translation failed');
    } finally { setTranslating(false); }
  };

  const deleteChat = async (id, e) => {
    e.stopPropagation();
    try {
      await axios.delete(`/api/chats/${id}`);
      setChats(prev => prev.filter(c => c._id !== id));
      if (activeChatId === id) { setActiveChatId(null); setEntries([]); setChatTitle(''); }
    } catch {}
  };

  const doRename = async (id) => {
    if (!renameVal.trim()) { setRenameId(null); return; }
    try {
      await axios.put(`/api/chats/${id}/title`, { title: renameVal });
      setChats(prev => prev.map(c => c._id === id ? { ...c, title: renameVal } : c));
      if (activeChatId === id) setChatTitle(renameVal);
    } catch {}
    setRenameId(null);
  };

  const handleSaveSettings = async () => {
    try { await saveTtsSettings(ttsSettings); setSettingsOpen(false); } catch {}
  };

  const handlePlayCountUpdate = async (entryId) => {
    if (!activeChatId) return;
    try { await axios.post(`/api/translate/${activeChatId}/entries/${entryId}/play`); } catch {}
  };

  const groupedChats = chats.reduce((acc, chat) => {
    const d = new Date(chat.updatedAt);
    const now = new Date();
    const diff = (now - d) / 86400000;
    const key = diff < 1 ? 'Today' : diff < 2 ? 'Yesterday' : diff < 8 ? 'This Week' : 'Older';
    if (!acc[key]) acc[key] = [];
    acc[key].push(chat);
    return acc;
  }, {});

  const currentLang = LANGUAGES.find(l => l.code === targetLang);

  return (
    <div style={styles.shell}>
      {/* CSS animations injected */}
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@300;400;500;600;700;800&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'DM Sans', sans-serif; }
        body { background: #080b14; }
        input[type=range]::-webkit-slider-thumb { -webkit-appearance:none; width:16px; height:16px; border-radius:50%; background:linear-gradient(135deg,#38bdf8,#6366f1); cursor:pointer; }
        textarea:focus, input:focus, select:focus { outline:none; }
        option { background: #0c1020; color: #f0f4ff; }
        @keyframes spin { to { transform:rotate(360deg); } }
        @keyframes waveAnim { from { transform:scaleY(1); } to { transform:scaleY(2.5); } }
        @keyframes fadeSlideUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
        @keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.5; } }
        ::-webkit-scrollbar { width:4px; }
        ::-webkit-scrollbar-track { background:transparent; }
        ::-webkit-scrollbar-thumb { background:rgba(255,255,255,0.08); border-radius:100px; }
        .entry-animate { animation: fadeSlideUp 0.4s ease; }
      `}</style>

      {/* SIDEBAR */}
      <aside style={{ ...styles.sidebar, width: sidebarOpen ? '260px' : '60px' }}>
        <div style={styles.sidebarTop}>
          <div style={styles.brand}>
            <div style={styles.brandIcon}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                <path d="M9 18V12M9 12C9 12 6 12 4 9C2 6 4 3 7 3C9 3 10 4 10 4M9 12C9 12 12 12 14 9C16 6 14 3 11 3" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
                <path d="M15 21C15 21 18 19 20 16C22 13 20 10 17 10C15 10 14 11 14 11" stroke="white" strokeWidth="2.5" strokeLinecap="round"/>
                <circle cx="9" cy="12" r="1.5" fill="white"/>
              </svg>
            </div>
            {sidebarOpen && <span style={styles.brandText}>VaakAI</span>}
          </div>
          <button style={styles.collapseBtn} onClick={() => setSidebarOpen(p => !p)}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              {sidebarOpen ? <path d="M15 18l-6-6 6-6"/> : <path d="M9 18l6-6-6-6"/>}
            </svg>
          </button>
        </div>

        <button style={styles.newBtn} onClick={newChat}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 5v14M5 12h14"/>
          </svg>
          {sidebarOpen && <span>New Session</span>}
        </button>

        <div style={styles.chatList}>
          {Object.entries(groupedChats).map(([group, items]) => (
            <div key={group}>
              {sidebarOpen && <div style={styles.groupLabel}>{group}</div>}
              {items.map(chat => (
                <div key={chat._id}
                  style={{ ...styles.chatItem, ...(activeChatId === chat._id ? styles.chatItemActive : {}) }}
                  onClick={() => loadChat(chat._id)}>
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ flexShrink:0, opacity:0.5 }}>
                    <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                    <path d="M19.07 4.93a10 10 0 010 14.14"/>
                  </svg>
                  {sidebarOpen && (
                    <>
                      {renameId === chat._id
                        ? <input style={styles.renameInput} value={renameVal}
                            onChange={e => setRenameVal(e.target.value)}
                            onBlur={() => doRename(chat._id)}
                            onKeyDown={e => { if(e.key==='Enter') doRename(chat._id); if(e.key==='Escape') setRenameId(null); }}
                            onClick={e => e.stopPropagation()} autoFocus/>
                        : <span style={styles.chatTitle}>{chat.title}</span>
                      }
                      <div style={styles.chatActions}>
                        <button style={styles.iconBtn} onClick={e => { e.stopPropagation(); setRenameId(chat._id); setRenameVal(chat.title); }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/>
                            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/>
                          </svg>
                        </button>
                        <button style={styles.iconBtn} onClick={e => deleteChat(chat._id, e)}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <polyline points="3 6 5 6 21 6"/>
                            <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a1 1 0 011-1h4a1 1 0 011 1v2"/>
                          </svg>
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          ))}
          {chats.length === 0 && sidebarOpen && (
            <div style={styles.emptyMsg}>No sessions yet</div>
          )}
        </div>

        <div style={styles.sidebarFooter}>
          <button style={styles.userBtn} onClick={() => setSettingsOpen(true)}>
            <div style={styles.userAvatar}>{user?.name?.[0]?.toUpperCase()}</div>
            {sidebarOpen && (
              <div style={{ overflow:'hidden' }}>
                <div style={styles.userName}>{user?.name}</div>
                <div style={styles.userEmail}>{user?.email}</div>
              </div>
            )}
          </button>
          <button style={styles.logoutBtn} title="Sign out" onClick={logout}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/>
              <polyline points="16 17 21 12 16 7"/>
              <line x1="21" y1="12" x2="9" y2="12"/>
            </svg>
          </button>
        </div>
      </aside>

      {/* MAIN */}
      <main style={styles.main}>
        {/* Header */}
        <header style={styles.header}>
          <div>
            <h2 style={styles.sessionTitle}>{chatTitle || 'New Session'}</h2>
            {tts.state !== 'idle' && (
              <div style={styles.ttsStatus}>
                <span style={{ ...styles.ttsStatusDot, animation:'pulse 1s infinite' }}/>
                {tts.state === 'speaking' ? 'Speaking…' : tts.state === 'paused' ? 'Paused' : 'Loading…'}
              </div>
            )}
          </div>
          <div style={styles.headerRight}>
            {/* Global TTS stop */}
            {tts.state !== 'idle' && (
              <button style={styles.stopAllBtn} onClick={tts.stop}>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <rect x="3" y="3" width="18" height="18" rx="3"/>
                </svg>
                Stop
              </button>
            )}
            <button style={styles.settingsBtn} onClick={() => setSettingsOpen(true)}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="3"/>
                <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 010 2.83 2 2 0 01-2.83 0l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 01-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 01-2.83 0 2 2 0 010-2.83l.06-.06A1.65 1.65 0 004.68 15a1.65 1.65 0 00-1.51-1H3a2 2 0 010-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 010-2.83 2 2 0 012.83 0l.06.06A1.65 1.65 0 009 4.68a1.65 1.65 0 001-1.51V3a2 2 0 014 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 012.83 0 2 2 0 010 2.83l-.06.06A1.65 1.65 0 0019.4 9a1.65 1.65 0 001.51 1H21a2 2 0 010 4h-.09a1.65 1.65 0 00-1.51 1z"/>
              </svg>
              Settings
            </button>
          </div>
        </header>

        {/* Entries */}
        <div style={styles.entriesArea}>
          {entries.length === 0 ? (
            <div style={styles.welcome}>
              <div style={styles.welcomeIcon}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none">
                  <path d="M9 18V12M9 12C9 12 6 12 4 9C2 6 4 3 7 3C9 3 10 4 10 4M9 12C9 12 12 12 14 9C16 6 14 3 11 3" stroke="url(#g1)" strokeWidth="2" strokeLinecap="round"/>
                  <path d="M15 21C15 21 18 19 20 16C22 13 20 10 17 10C15 10 14 11 14 11" stroke="url(#g1)" strokeWidth="2" strokeLinecap="round"/>
                  <circle cx="9" cy="12" r="1.5" fill="#38bdf8"/>
                  <defs><linearGradient id="g1" x1="2" y1="3" x2="22" y2="21" gradientUnits="userSpaceOnUse"><stop stopColor="#38bdf8"/><stop offset="1" stopColor="#6366f1"/></linearGradient></defs>
                </svg>
              </div>
              <h3 style={styles.welcomeTitle}>Type English, Hear It In Any Indian Language</h3>
              <p style={styles.welcomeSub}>Your translation will be spoken aloud automatically. Choose a language and start typing below.</p>
              <div style={styles.langPills}>
                {LANGUAGES.map(l => (
                  <button key={l.code}
                    style={{ ...styles.langPill, ...(targetLang === l.code ? styles.langPillActive : {}) }}
                    onClick={() => setTargetLang(l.code)}>
                    {l.script}
                  </button>
                ))}
              </div>
              <div style={styles.featureRow}>
                <div style={styles.featureItem}><span>🔊</span><span>Auto-speaks</span></div>
                <div style={styles.featureItem}><span>⚡</span><span>Adjustable speed</span></div>
                <div style={styles.featureItem}><span>🎵</span><span>Pitch control</span></div>
                <div style={styles.featureItem}><span>💾</span><span>Full history</span></div>
              </div>
            </div>
          ) : (
            <div style={{ maxWidth:'760px', margin:'0 auto', padding:'0 24px' }}>
              {entries.map((entry, idx) => (
                <div key={entry._id || idx} className="entry-animate">
                  <TTSPlayer
                    entry={entry}
                    tts={tts}
                    onSpeak={tts.speak}
                    onPlayCountUpdate={handlePlayCountUpdate}
                  />
                </div>
              ))}
              {translating && (
                <div style={styles.translatingCard}>
                  <div style={styles.translatingDots}>
                    <span style={{ ...styles.dot, animationDelay:'0s' }}/>
                    <span style={{ ...styles.dot, animationDelay:'0.15s' }}/>
                    <span style={{ ...styles.dot, animationDelay:'0.3s' }}/>
                  </div>
                  <span style={{ color:'rgba(255,255,255,0.4)', fontSize:'13px' }}>Translating…</span>
                </div>
              )}
              <div ref={bottomRef}/>
            </div>
          )}
        </div>

        {/* Input area */}
        <div style={styles.inputArea}>
          <div style={{ maxWidth:'760px', margin:'0 auto', width:'100%' }}>
            {/* Quick TTS controls above input */}
            <div style={styles.quickControls}>
              <div style={styles.qcItem}>
                <span style={styles.qcLabel}>🔊</span>
                <input type="range" min="0" max="1" step="0.05" value={ttsSettings.volume}
                  onChange={e => setTtsSettings(p => ({...p, volume: parseFloat(e.target.value)}))}
                  style={styles.qcSlider}/>
                <span style={styles.qcVal}>{Math.round(ttsSettings.volume*100)}%</span>
              </div>
              <div style={styles.qcItem}>
                <span style={styles.qcLabel}>⚡</span>
                <input type="range" min="0.5" max="2" step="0.1" value={ttsSettings.rate}
                  onChange={e => setTtsSettings(p => ({...p, rate: parseFloat(e.target.value)}))}
                  style={styles.qcSlider}/>
                <span style={styles.qcVal}>{ttsSettings.rate.toFixed(1)}×</span>
              </div>
              <div style={styles.qcItem}>
                <span style={styles.qcLabel}>🎵</span>
                <input type="range" min="0" max="2" step="0.1" value={ttsSettings.pitch}
                  onChange={e => setTtsSettings(p => ({...p, pitch: parseFloat(e.target.value)}))}
                  style={styles.qcSlider}/>
                <span style={styles.qcVal}>{ttsSettings.pitch.toFixed(1)}</span>
              </div>
              <button
                style={{ ...styles.autoPlayToggle, ...(ttsSettings.autoPlay ? styles.autoPlayOn : {}) }}
                onClick={() => setTtsSettings(p => ({...p, autoPlay: !p.autoPlay}))}>
                {ttsSettings.autoPlay ? '🔊 Auto-play ON' : '🔇 Auto-play OFF'}
              </button>
            </div>

            {/* Language + text input */}
            <form style={styles.inputForm} onSubmit={handleTranslate}>
              <div style={styles.langRow}>
                <span style={styles.fromBadge}>EN</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2">
                  <line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>
                </svg>
                <select style={styles.langSelect} value={targetLang} onChange={e => setTargetLang(e.target.value)}>
                  {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.name} — {l.script}</option>)}
                </select>
              </div>
              <div style={styles.textRow}>
                <textarea
                  style={styles.textarea}
                  placeholder={`Type in English… will be spoken in ${currentLang?.name}`}
                  value={inputText}
                  onChange={e => setInputText(e.target.value)}
                  onKeyDown={e => { if(e.key==='Enter' && !e.shiftKey){ e.preventDefault(); handleTranslate(e); }}}
                  rows={2}
                  disabled={translating}
                />
                <button type="submit" style={styles.sendBtn} disabled={!inputText.trim() || translating}>
                  {translating
                    ? <span style={{ width:'18px', height:'18px', border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'white', borderRadius:'50%', animation:'spin 0.7s linear infinite', display:'block' }}/>
                    : <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
                        <path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07"/>
                      </svg>
                  }
                </button>
              </div>
              <p style={styles.hint}>Enter to translate & speak · Shift+Enter for new line</p>
            </form>
          </div>
        </div>
      </main>

      {/* Settings panel */}
      {settingsOpen && (
        <TTSSettingsPanel
          settings={ttsSettings}
          onChange={setTtsSettings}
          onSave={handleSaveSettings}
          onClose={() => setSettingsOpen(false)}
          user={user}
        />
      )}
    </div>
  );
}

const styles = {
  shell: { display:'flex', height:'100vh', background:'#080b14', overflow:'hidden', color:'#f0f4ff' },
  sidebar: { display:'flex', flexDirection:'column', background:'#0c1020', borderRight:'1px solid rgba(255,255,255,0.07)', transition:'width 0.25s cubic-bezier(0.4,0,0.2,1)', overflow:'hidden', flexShrink:0 },
  sidebarTop: { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'16px 12px', borderBottom:'1px solid rgba(255,255,255,0.06)', minHeight:'60px' },
  brand: { display:'flex', alignItems:'center', gap:'10px', overflow:'hidden' },
  brandIcon: { width:'32px', height:'32px', background:'linear-gradient(135deg,#38bdf8,#6366f1)', borderRadius:'9px', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 },
  brandText: { fontWeight:'800', fontSize:'16px', background:'linear-gradient(135deg,#e0f2fe,#a78bfa)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text', whiteSpace:'nowrap' },
  collapseBtn: { background:'none', border:'none', color:'rgba(255,255,255,0.3)', cursor:'pointer', padding:'4px', borderRadius:'6px', display:'flex', flexShrink:0 },
  newBtn: { display:'flex', alignItems:'center', gap:'8px', margin:'10px 10px 6px', padding:'10px 12px', background:'rgba(56,189,248,0.08)', border:'1px solid rgba(56,189,248,0.2)', borderRadius:'10px', color:'#38bdf8', fontSize:'13px', fontWeight:'700', cursor:'pointer', whiteSpace:'nowrap', overflow:'hidden', transition:'all 0.2s' },
  chatList: { flex:1, overflowY:'auto', padding:'0 6px 6px' },
  groupLabel: { fontSize:'10px', fontWeight:'700', textTransform:'uppercase', letterSpacing:'0.1em', color:'rgba(255,255,255,0.2)', padding:'10px 8px 4px' },
  chatItem: { display:'flex', alignItems:'center', gap:'8px', padding:'8px 8px', borderRadius:'9px', cursor:'pointer', transition:'all 0.15s', minHeight:'38px', overflow:'hidden' },
  chatItemActive: { background:'rgba(56,189,248,0.08)' },
  chatTitle: { flex:1, fontSize:'13px', color:'rgba(255,255,255,0.5)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' },
  chatActions: { display:'flex', gap:'2px' },
  iconBtn: { background:'none', border:'none', color:'rgba(255,255,255,0.2)', cursor:'pointer', padding:'3px', borderRadius:'5px', display:'flex' },
  renameInput: { flex:1, background:'rgba(255,255,255,0.08)', border:'1px solid rgba(56,189,248,0.4)', borderRadius:'5px', color:'#f0f4ff', fontSize:'13px', padding:'2px 6px', outline:'none' },
  emptyMsg: { padding:'20px 12px', textAlign:'center', color:'rgba(255,255,255,0.2)', fontSize:'13px' },
  sidebarFooter: { borderTop:'1px solid rgba(255,255,255,0.06)', padding:'10px 8px', display:'flex', alignItems:'center', gap:'4px' },
  userBtn: { flex:1, display:'flex', alignItems:'center', gap:'10px', background:'none', border:'none', borderRadius:'9px', padding:'8px', cursor:'pointer', overflow:'hidden', minWidth:0 },
  userAvatar: { width:'30px', height:'30px', background:'linear-gradient(135deg,#38bdf8,#6366f1)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontWeight:'800', fontSize:'13px', color:'white', flexShrink:0 },
  userName: { color:'#f0f4ff', fontSize:'13px', fontWeight:'600', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', maxWidth:'130px' },
  userEmail: { color:'rgba(255,255,255,0.25)', fontSize:'11px', whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis', maxWidth:'130px' },
  logoutBtn: { background:'none', border:'none', color:'rgba(255,255,255,0.25)', cursor:'pointer', padding:'8px', borderRadius:'8px', display:'flex', transition:'color 0.2s' },
  main: { flex:1, display:'flex', flexDirection:'column', overflow:'hidden' },
  header: { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'0 24px', height:'60px', borderBottom:'1px solid rgba(255,255,255,0.06)', flexShrink:0 },
  sessionTitle: { fontSize:'15px', fontWeight:'700', color:'#f0f4ff' },
  ttsStatus: { display:'flex', alignItems:'center', gap:'6px', marginTop:'2px' },
  ttsStatusDot: { width:'7px', height:'7px', borderRadius:'50%', background:'#38bdf8', display:'inline-block' },
  headerRight: { display:'flex', alignItems:'center', gap:'10px' },
  stopAllBtn: { display:'flex', alignItems:'center', gap:'6px', background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.25)', borderRadius:'9px', color:'#f87171', padding:'7px 12px', fontSize:'13px', fontWeight:'600', cursor:'pointer' },
  settingsBtn: { display:'flex', alignItems:'center', gap:'6px', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'9px', color:'rgba(255,255,255,0.6)', padding:'7px 12px', fontSize:'13px', fontWeight:'600', cursor:'pointer' },
  entriesArea: { flex:1, overflowY:'auto', padding:'24px 0' },
  welcome: { display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center', height:'100%', padding:'40px 24px', textAlign:'center', animation:'fadeSlideUp 0.5s ease' },
  welcomeIcon: { width:'80px', height:'80px', background:'rgba(56,189,248,0.08)', border:'1px solid rgba(56,189,248,0.15)', borderRadius:'24px', display:'flex', alignItems:'center', justifyContent:'center', marginBottom:'24px' },
  welcomeTitle: { fontSize:'24px', fontWeight:'800', color:'#f0f4ff', marginBottom:'10px', letterSpacing:'-0.3px' },
  welcomeSub: { color:'rgba(255,255,255,0.4)', fontSize:'15px', maxWidth:'420px', lineHeight:'1.6', marginBottom:'28px' },
  langPills: { display:'flex', flexWrap:'wrap', gap:'8px', justifyContent:'center', maxWidth:'480px', marginBottom:'28px' },
  langPill: { padding:'8px 16px', background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'100px', color:'rgba(255,255,255,0.6)', fontSize:'14px', cursor:'pointer', transition:'all 0.2s' },
  langPillActive: { background:'rgba(56,189,248,0.12)', border:'1px solid rgba(56,189,248,0.3)', color:'#38bdf8' },
  featureRow: { display:'flex', gap:'16px', flexWrap:'wrap', justifyContent:'center' },
  featureItem: { display:'flex', alignItems:'center', gap:'6px', color:'rgba(255,255,255,0.3)', fontSize:'13px' },
  translatingCard: { display:'flex', alignItems:'center', gap:'12px', padding:'16px 20px', background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.06)', borderRadius:'14px', marginBottom:'16px' },
  translatingDots: { display:'flex', gap:'5px' },
  dot: { width:'7px', height:'7px', borderRadius:'50%', background:'#38bdf8', animation:'pulse 1.2s infinite' },
  inputArea: { borderTop:'1px solid rgba(255,255,255,0.06)', padding:'14px 24px 20px', flexShrink:0 },
  quickControls: { display:'flex', alignItems:'center', gap:'16px', marginBottom:'12px', flexWrap:'wrap' },
  qcItem: { display:'flex', alignItems:'center', gap:'6px', flex:1, minWidth:'100px' },
  qcLabel: { fontSize:'14px', flexShrink:0 },
  qcSlider: { flex:1, height:'3px', WebkitAppearance:'none', background:'rgba(255,255,255,0.1)', borderRadius:'100px', outline:'none', cursor:'pointer' },
  qcVal: { fontSize:'11px', color:'rgba(255,255,255,0.4)', fontWeight:'700', minWidth:'30px', textAlign:'right', flexShrink:0 },
  autoPlayToggle: { padding:'6px 14px', background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'100px', color:'rgba(255,255,255,0.4)', fontSize:'12px', fontWeight:'700', cursor:'pointer', whiteSpace:'nowrap', flexShrink:0, transition:'all 0.2s' },
  autoPlayOn: { background:'rgba(56,189,248,0.12)', border:'1px solid rgba(56,189,248,0.3)', color:'#38bdf8' },
  inputForm: { display:'flex', flexDirection:'column', gap:'8px' },
  langRow: { display:'flex', alignItems:'center', gap:'10px' },
  fromBadge: { fontSize:'12px', fontWeight:'800', color:'rgba(255,255,255,0.4)', background:'rgba(255,255,255,0.06)', padding:'4px 10px', borderRadius:'7px' },
  langSelect: { background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'9px', color:'#f0f4ff', padding:'7px 12px', fontSize:'13px', fontWeight:'600', outline:'none', cursor:'pointer' },
  textRow: { display:'flex', gap:'10px', alignItems:'flex-end' },
  textarea: { flex:1, background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'14px', padding:'14px 16px', color:'#f0f4ff', fontSize:'15px', lineHeight:'1.6', resize:'none', outline:'none', transition:'border 0.2s' },
  sendBtn: { width:'50px', height:'50px', background:'linear-gradient(135deg,#38bdf8,#6366f1)', border:'none', borderRadius:'13px', color:'white', cursor:'pointer', display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0, transition:'all 0.2s', boxShadow:'0 4px 16px rgba(56,189,248,0.2)' },
  hint: { fontSize:'11px', color:'rgba(255,255,255,0.2)', textAlign:'center' }
};