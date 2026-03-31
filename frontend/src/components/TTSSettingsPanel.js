import React from 'react';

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

export default function TTSSettingsPanel({ settings, onChange, onSave, onClose, user }) {
  const s = settings;

  const slider = (label, icon, key, min, max, step, fmt) => (
    <div style={styles.sliderGroup}>
      <div style={styles.sliderLabel}>
        <span style={styles.sliderIcon}>{icon}</span>
        <span>{label}</span>
        <span style={styles.sliderVal}>{fmt(s[key])}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={s[key]}
        onChange={e => onChange({ ...s, [key]: parseFloat(e.target.value) })}
        style={styles.rangeInput}/>
    </div>
  );

  return (
    <div style={styles.overlay} onClick={onClose}>
      <div style={styles.panel} onClick={e => e.stopPropagation()}>
        <div style={styles.header}>
          <h3 style={styles.title}>TTS Settings</h3>
          <button style={styles.closeBtn} onClick={onClose}>✕</button>
        </div>

        <div style={styles.body}>
          <div style={styles.profileRow}>
            <div style={styles.avatar}>{user?.name?.[0]?.toUpperCase()}</div>
            <div>
              <div style={styles.pName}>{user?.name}</div>
              <div style={styles.pEmail}>{user?.email}</div>
            </div>
          </div>

          <div style={styles.divider}/>

          <div style={styles.section}>
            <div style={styles.sectionTitle}>Default Language</div>
            <div style={styles.langGrid}>
              {LANGUAGES.map(l => (
                <button key={l.code}
                  style={{ ...styles.langBtn, ...(s.defaultLanguage === l.code ? styles.langBtnActive : {}) }}
                  onClick={() => onChange({ ...s, defaultLanguage: l.code })}>
                  <span style={styles.langScript}>{l.script}</span>
                  <span style={styles.langName}>{l.name}</span>
                </button>
              ))}
            </div>
          </div>

          <div style={styles.divider}/>
          <div style={styles.section}>
            <div style={styles.sectionTitle}>Voice Controls</div>
            {slider('Volume', '🔊', 'volume', 0, 1, 0.05, v => Math.round(v*100) + '%')}
            {slider('Speed', '⚡', 'rate', 0.5, 2, 0.1, v => v.toFixed(1) + '×')}
            {slider('Pitch', '🎵', 'pitch', 0, 2, 0.1, v => v.toFixed(1))}
          </div>

          <div style={styles.divider}/>

          <div style={styles.section}>
            <div style={styles.sectionTitle}>Behavior</div>
            <div style={styles.toggleRow}>
              <div>
                <div style={styles.toggleLabel}>Auto-play after translation</div>
                <div style={styles.toggleSub}>Speak translated text immediately</div>
              </div>
              <button style={{ ...styles.toggle, ...(s.autoPlay ? styles.toggleOn : {}) }}
                onClick={() => onChange({ ...s, autoPlay: !s.autoPlay })}>
                <div style={{ ...styles.toggleKnob, ...(s.autoPlay ? styles.toggleKnobOn : {}) }}/>
              </button>
            </div>
          </div>

          <button style={styles.saveBtn} onClick={onSave}>Save Preferences</button>
        </div>
      </div>
    </div>
  );
}

const styles = {
  overlay: { position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', backdropFilter:'blur(6px)', zIndex:200, display:'flex', alignItems:'flex-end', justifyContent:'flex-start', padding:'20px' },
  panel: { background:'#0f1420', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'20px', width:'360px', maxHeight:'90vh', overflowY:'auto', boxShadow:'0 30px 60px rgba(0,0,0,0.7)' },
  header: { display:'flex', alignItems:'center', justifyContent:'space-between', padding:'20px 20px 16px', borderBottom:'1px solid rgba(255,255,255,0.07)' },
  title: { color:'#f0f4ff', fontSize:'16px', fontWeight:'700', margin:0 },
  closeBtn: { background:'none', border:'none', color:'rgba(255,255,255,0.3)', fontSize:'16px', cursor:'pointer', padding:'4px' },
  body: { padding:'20px' },
  profileRow: { display:'flex', alignItems:'center', gap:'12px', marginBottom:'20px' },
  avatar: { width:'42px', height:'42px', background:'linear-gradient(135deg,#38bdf8,#6366f1)', borderRadius:'50%', display:'flex', alignItems:'center', justifyContent:'center', fontSize:'18px', fontWeight:'800', color:'white' },
  pName: { color:'#f0f4ff', fontSize:'14px', fontWeight:'600' },
  pEmail: { color:'rgba(255,255,255,0.3)', fontSize:'12px' },
  divider: { height:'1px', background:'rgba(255,255,255,0.06)', margin:'16px 0' },
  section: { marginBottom:'4px' },
  sectionTitle: { fontSize:'11px', fontWeight:'700', textTransform:'uppercase', letterSpacing:'0.1em', color:'rgba(255,255,255,0.3)', marginBottom:'12px' },
  langGrid: { display:'grid', gridTemplateColumns:'1fr 1fr', gap:'6px' },
  langBtn: { background:'rgba(255,255,255,0.04)', border:'1px solid rgba(255,255,255,0.07)', borderRadius:'10px', padding:'10px 12px', cursor:'pointer', display:'flex', flexDirection:'column', alignItems:'flex-start', gap:'2px', transition:'all 0.15s' },
  langBtnActive: { background:'rgba(56,189,248,0.1)', border:'1px solid rgba(56,189,248,0.3)' },
  langScript: { color:'#f0f4ff', fontSize:'15px', fontWeight:'600' },
  langName: { color:'rgba(255,255,255,0.4)', fontSize:'11px' },
  sliderGroup: { marginBottom:'16px' },
  sliderLabel: { display:'flex', alignItems:'center', gap:'8px', marginBottom:'8px' },
  sliderIcon: { fontSize:'14px' },
  sliderVal: { marginLeft:'auto', color:'#38bdf8', fontSize:'13px', fontWeight:'700' },
  rangeInput: { width:'100%', height:'4px', WebkitAppearance:'none', background:'rgba(255,255,255,0.1)', borderRadius:'100px', outline:'none', cursor:'pointer' },
  toggleRow: { display:'flex', alignItems:'center', justifyContent:'space-between', gap:'16px' },
  toggleLabel: { color:'rgba(255,255,255,0.7)', fontSize:'14px', fontWeight:'500', marginBottom:'2px' },
  toggleSub: { color:'rgba(255,255,255,0.3)', fontSize:'12px' },
  toggle: { width:'44px', height:'24px', background:'rgba(255,255,255,0.1)', borderRadius:'100px', border:'none', cursor:'pointer', position:'relative', transition:'all 0.2s', flexShrink:0 },
  toggleOn: { background:'linear-gradient(135deg,#38bdf8,#6366f1)' },
  toggleKnob: { width:'18px', height:'18px', background:'white', borderRadius:'50%', position:'absolute', top:'3px', left:'3px', transition:'left 0.2s', boxShadow:'0 2px 4px rgba(0,0,0,0.3)' },
  toggleKnobOn: { left:'23px' },
  saveBtn: { width:'100%', background:'linear-gradient(135deg,#38bdf8,#6366f1)', color:'white', border:'none', borderRadius:'12px', padding:'14px', fontFamily:"'DM Sans', sans-serif", fontSize:'14px', fontWeight:'700', cursor:'pointer', marginTop:'16px', transition:'all 0.2s' }
};
