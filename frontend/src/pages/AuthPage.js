import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function AuthPage() {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const navigate = useNavigate();

  const submit = async (e) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      if (mode === 'login') await login(form.email, form.password);
      else await register(form.name, form.email, form.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Something went wrong');
    } finally { setLoading(false); }
  };

  return (
    <div style={styles.page}>
      <div style={styles.glow1} /><div style={styles.glow2} />
      <div style={styles.card}>
        <div style={styles.logoArea}>
          <div style={styles.logoIcon}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none">
              <path d="M9 18V12M9 12C9 12 6 12 4 9C2 6 4 3 7 3C9 3 10 4 10 4M9 12C9 12 12 12 14 9C16 6 14 3 11 3" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              <path d="M15 21C15 21 18 19 20 16C22 13 20 10 17 10C15 10 14 11 14 11" stroke="white" strokeWidth="2" strokeLinecap="round"/>
              <circle cx="9" cy="12" r="1.5" fill="white"/>
            </svg>
          </div>
          <h1 style={styles.logoName}>VaakAI</h1>
          <p style={styles.logoSub}>English → Indian Language · Text to Speech</p>
        </div>

        <div style={styles.tabs}>
          {['login','register'].map(m => (
            <button key={m} style={{ ...styles.tab, ...(mode===m ? styles.tabActive : {}) }}
              onClick={() => { setMode(m); setError(''); }}>
              {m === 'login' ? 'Sign In' : 'Sign Up'}
            </button>
          ))}
        </div>

        <form onSubmit={submit} style={styles.form}>
          {mode === 'register' && (
            <div style={styles.field}>
              <label style={styles.label}>Full Name</label>
              <input style={styles.input} type="text" placeholder="Arjun Sharma" required
                value={form.name} onChange={e => setForm({...form, name: e.target.value})} />
            </div>
          )}
          <div style={styles.field}>
            <label style={styles.label}>Email</label>
            <input style={styles.input} type="email" placeholder="you@example.com" required
              value={form.email} onChange={e => setForm({...form, email: e.target.value})} />
          </div>
          <div style={styles.field}>
            <label style={styles.label}>Password</label>
            <input style={styles.input} type="password" placeholder="••••••••" required minLength={6}
              value={form.password} onChange={e => setForm({...form, password: e.target.value})} />
          </div>
          {error && <div style={styles.error}>{error}</div>}
          <button type="submit" style={styles.submitBtn} disabled={loading}>
            {loading ? <span style={styles.spinner}/> : (mode === 'login' ? 'Sign In' : 'Create Account')}
          </button>
        </form>
      </div>
    </div>
  );
}

const styles = {
  page: { minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'#080b14', position:'relative', overflow:'hidden', fontFamily:"'DM Sans', sans-serif" },
  glow1: { position:'absolute', top:'-150px', left:'-100px', width:'500px', height:'500px', borderRadius:'50%', background:'radial-gradient(circle, rgba(56,189,248,0.08), transparent 70%)', pointerEvents:'none' },
  glow2: { position:'absolute', bottom:'-100px', right:'-100px', width:'400px', height:'400px', borderRadius:'50%', background:'radial-gradient(circle, rgba(99,102,241,0.08), transparent 70%)', pointerEvents:'none' },
  card: { background:'rgba(255,255,255,0.03)', border:'1px solid rgba(255,255,255,0.08)', borderRadius:'20px', padding:'44px 40px', width:'100%', maxWidth:'420px', position:'relative', zIndex:1, backdropFilter:'blur(20px)', boxShadow:'0 30px 60px rgba(0,0,0,0.5)' },
  logoArea: { textAlign:'center', marginBottom:'32px' },
  logoIcon: { width:'56px', height:'56px', background:'linear-gradient(135deg,#38bdf8,#6366f1)', borderRadius:'16px', display:'flex', alignItems:'center', justifyContent:'center', margin:'0 auto 14px' },
  logoName: { fontSize:'28px', fontWeight:'800', background:'linear-gradient(135deg,#e0f2fe,#a78bfa)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent', backgroundClip:'text', margin:'0 0 6px', letterSpacing:'-0.5px' },
  logoSub: { color:'rgba(255,255,255,0.35)', fontSize:'13px', margin:0 },
  tabs: { display:'flex', background:'rgba(255,255,255,0.04)', borderRadius:'12px', padding:'4px', marginBottom:'28px', gap:'4px' },
  tab: { flex:1, padding:'10px', border:'none', borderRadius:'9px', background:'transparent', color:'rgba(255,255,255,0.35)', fontFamily:"'DM Sans', sans-serif", fontSize:'14px', fontWeight:'600', cursor:'pointer', transition:'all 0.2s' },
  tabActive: { background:'rgba(56,189,248,0.15)', color:'#38bdf8' },
  form: { display:'flex', flexDirection:'column', gap:'18px' },
  field: { display:'flex', flexDirection:'column', gap:'7px' },
  label: { color:'rgba(255,255,255,0.5)', fontSize:'12px', fontWeight:'600', textTransform:'uppercase', letterSpacing:'0.07em' },
  input: { background:'rgba(255,255,255,0.05)', border:'1px solid rgba(255,255,255,0.1)', borderRadius:'11px', padding:'12px 16px', color:'#f0f4ff', fontFamily:"'DM Sans', sans-serif", fontSize:'14px', outline:'none', transition:'border 0.2s' },
  error: { background:'rgba(239,68,68,0.1)', border:'1px solid rgba(239,68,68,0.3)', color:'#fca5a5', padding:'11px 14px', borderRadius:'10px', fontSize:'13px' },
  submitBtn: { background:'linear-gradient(135deg,#38bdf8,#6366f1)', color:'white', border:'none', borderRadius:'12px', padding:'14px', fontFamily:"'DM Sans', sans-serif", fontSize:'15px', fontWeight:'700', cursor:'pointer', transition:'all 0.2s', display:'flex', alignItems:'center', justifyContent:'center', height:'50px', marginTop:'4px' },
  spinner: { width:'18px', height:'18px', border:'2px solid rgba(255,255,255,0.3)', borderTopColor:'white', borderRadius:'50%', animation:'spin 0.7s linear infinite', display:'block' }
};
