import React from 'react';

const WAVE_BARS = 28;

export default function TTSPlayer({ entry, tts, onSpeak, onPlayCountUpdate }) {
  const { state, activeId, progress } = tts;
  const isActive = activeId === entry._id;
  const isSpeaking = isActive && state === 'speaking';
  const isPaused = isActive && state === 'paused';
  const isLoading = isActive && state === 'loading';

  const handlePlay = () => {

    if (entry.audioBase64) {
      tts.playBase64(entry.audioBase64, entry.ttsSettings, entry._id);
    } else {
      onSpeak(entry.translatedText, entry.targetLanguage, entry.ttsSettings, entry._id, null);
    }
    if (!isActive) onPlayCountUpdate?.(entry._id);
  };

  const handlePause = () => isSpeaking ? tts.pause() : tts.resume();

  return (
    <div style={{ ...styles.card, ...(isActive ? styles.cardActive : {}) }}>
      <div style={styles.topRow}>
        <span style={styles.langBadge}>{entry.targetLanguageName}</span>
        <span style={styles.playCount}>▶ {entry.playCount || 0} plays</span>
        <span style={styles.timestamp}>{new Date(entry.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
      </div>

      <div style={styles.originalText}>
        <div style={styles.originalLabel}>ENGLISH</div>
        <p style={styles.originalContent}>{entry.originalText}</p>
      </div>
      <div style={styles.divider}>
        <div style={styles.dividerLine}/>
        <div style={styles.dividerArrow}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M12 5v14M5 12l7 7 7-7"/>
          </svg>
        </div>
        <div style={styles.dividerLine}/>
      </div>
      <div style={styles.translatedBox}>
        <div style={styles.transLabel}>{entry.targetLanguageName?.toUpperCase()}</div>
        <p style={styles.translatedContent}>{entry.translatedText}</p>
      </div>

      <div style={styles.waveArea}>
        {Array.from({ length: WAVE_BARS }).map((_, i) => {
          const filled = isActive ? (i / WAVE_BARS) * 100 <= progress : false;
          const height = 4 + Math.sin(i * 0.7) * 8 + Math.sin(i * 1.3) * 6 + 8;
          return (
            <div key={i} style={{
              ...styles.waveBar,
              height: `${height}px`,
              background: filled
                ? 'linear-gradient(180deg,#38bdf8,#6366f1)'
                : 'rgba(255,255,255,0.1)',
              animation: isSpeaking ? `waveAnim 0.8s ease-in-out ${(i * 0.03).toFixed(2)}s infinite alternate` : 'none',
              transform: isSpeaking ? undefined : 'scaleY(1)'
            }} />
          );
        })}
      </div>
      {isActive && (
        <div style={styles.progressTrack}>
          <div style={{ ...styles.progressFill, width: `${progress}%` }} />
        </div>
      )}

      <div style={styles.controls}>
        <button style={styles.ctrlBtn} title="Restart" onClick={handlePlay}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="1 4 1 10 7 10"/>
            <path d="M3.51 15a9 9 0 102.13-9.36L1 10"/>
          </svg>
        </button>

        <button style={styles.playBtn} onClick={isActive ? handlePause : handlePlay}>
          {isLoading ? (
            <span style={styles.btnSpinner}/>
          ) : isSpeaking ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <rect x="6" y="4" width="4" height="16" rx="1"/>
              <rect x="14" y="4" width="4" height="16" rx="1"/>
            </svg>
          ) : isPaused ? (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
              <polygon points="5 3 19 12 5 21 5 3"/>
            </svg>
          )}
        </button>

        <button style={styles.ctrlBtn} title="Stop" onClick={tts.stop}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <rect x="3" y="3" width="18" height="18" rx="3"/>
          </svg>
        </button>

        <div style={styles.ttsMetaRow}>
          <span style={styles.metaChip}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/>
              <path d="M19.07 4.93a10 10 0 010 14.14M15.54 8.46a5 5 0 010 7.07"/>
            </svg>
            {Math.round((entry.ttsSettings?.volume ?? 1) * 100)}%
          </span>
          <span style={styles.metaChip}>
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>
            </svg>
            {(entry.ttsSettings?.rate ?? 1).toFixed(1)}×
          </span>
          <span style={styles.metaChip}>
            🎵 {(entry.ttsSettings?.pitch ?? 1).toFixed(1)}
          </span>
        </div>

        <button style={styles.copyBtn} title="Copy translation"
          onClick={() => navigator.clipboard.writeText(entry.translatedText)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <rect x="9" y="9" width="13" height="13" rx="2"/>
            <path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>
          </svg>
        </button>
      </div>
    </div>
  );
}

const styles = {
  card: { background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:'18px', padding:'22px', transition:'all 0.3s', marginBottom:'16px' },
  cardActive: { background:'rgba(56,189,248,0.05)', border:'1px solid rgba(56,189,248,0.2)', boxShadow:'0 0 30px rgba(56,189,248,0.06)' },
  topRow: { display:'flex', alignItems:'center', gap:'8px', marginBottom:'14px' },
  langBadge: { fontSize:'11px', fontWeight:'700', letterSpacing:'0.06em', padding:'3px 10px', background:'rgba(99,102,241,0.15)', border:'1px solid rgba(99,102,241,0.25)', borderRadius:'100px', color:'#a78bfa' },
  playCount: { fontSize:'11px', color:'rgba(255,255,255,0.2)', marginLeft:'auto' },
  timestamp: { fontSize:'11px', color:'rgba(255,255,255,0.2)' },
  originalLabel: { fontSize:'10px', fontWeight:'700', letterSpacing:'0.1em', color:'rgba(255,255,255,0.25)', marginBottom:'5px' },
  originalText: { marginBottom:'10px' },
  originalContent: { color:'rgba(255,255,255,0.6)', fontSize:'14px', lineHeight:'1.6', margin:0 },
  divider: { display:'flex', alignItems:'center', gap:'10px', margin:'10px 0' },
  dividerLine: { flex:1, height:'1px', background:'rgba(255,255,255,0.06)' },
  dividerArrow: { color:'rgba(56,189,248,0.5)', display:'flex' },
  transLabel: { fontSize:'10px', fontWeight:'700', letterSpacing:'0.1em', color:'rgba(56,189,248,0.5)', marginBottom:'5px' },
  translatedBox: { marginBottom:'16px' },
  translatedContent: { color:'#f0f4ff', fontSize:'20px', lineHeight:'1.7', margin:0, fontWeight:'500' },
  waveArea: { display:'flex', alignItems:'center', justifyContent:'center', gap:'3px', height:'40px', marginBottom:'10px', overflow:'hidden' },
  waveBar: { width:'3px', borderRadius:'100px', flexShrink:0, transition:'height 0.1s ease' },
  progressTrack: { height:'3px', background:'rgba(255,255,255,0.08)', borderRadius:'100px', marginBottom:'14px', overflow:'hidden' },
  progressFill: { height:'100%', background:'linear-gradient(90deg,#38bdf8,#6366f1)', borderRadius:'100px', transition:'width 0.1s linear' },
  controls: { display:'flex', alignItems:'center', gap:'10px' },
  ctrlBtn: { background:'rgba(255,255,255,0.06)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'10px', width:'36px', height:'36px', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'rgba(255,255,255,0.5)', transition:'all 0.2s', flexShrink:0 },
  playBtn: { background:'linear-gradient(135deg,#38bdf8,#6366f1)', border:'none', borderRadius:'50%', width:'48px', height:'48px', display:'flex', alignItems:'center', justifyContent:'center', cursor:'pointer', color:'white', transition:'all 0.2s', flexShrink:0, boxShadow:'0 4px 16px rgba(56,189,248,0.25)' },
  btnSpinner: { width:'18px', height:'18px', border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'white', borderRadius:'50%', display:'block' },
  ttsMetaRow: { display:'flex', gap:'6px', marginLeft:'auto', flexWrap:'wrap' },
  metaChip: { display:'flex', alignItems:'center', gap:'4px', fontSize:'11px', color:'rgba(255,255,255,0.3)', background:'rgba(255,255,255,0.04)', padding:'3px 8px', borderRadius:'100px' },
  copyBtn: { background:'none', border:'none', cursor:'pointer', color:'rgba(255,255,255,0.25)', padding:'6px', borderRadius:'7px', display:'flex', transition:'color 0.2s' }
};