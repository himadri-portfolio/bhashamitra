import React, { useState } from 'react';

interface LoginScreenProps {
  onLogin: (email: string, pass: string) => void;
  onRegister: (name: string, email: string, pass: string) => void;
  isLoading: boolean;
  error: string | null;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({ 
  onLogin, 
  onRegister, 
  isLoading, 
  error 
}) => {
  const [isRegistering, setIsRegistering] = useState(false);
  const [showForgotPassword, setShowForgotPassword] = useState(false); // নতুন স্টেট
  
  // ফর্ম ডাটা
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isRegistering) {
      if (name && email && password) {
        onRegister(name, email, password);
      }
    } else {
      if (email && password) {
        onLogin(email, password);
      }
    }
  };

  // আইকন কম্পোনেন্টগুলো (আগের মতোই)
  const UserIcon = () => (
    <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
  );
  const EmailIcon = () => (
    <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
  );
  const LockIcon = () => (
    <svg className="input-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
  );
  const WarningIcon = () => (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
  );

  // যদি Forgot Password বাটনে ক্লিক করে
  if (showForgotPassword) {
    return (
      <div className="login-container">
        <div className="login-card">
          <div className="app-logo-large">🔐</div>
          <h1>পাসওয়ার্ড রিসেট</h1>
          <p>চিন্তার কিছু নেই! ওয়েব পোর্টাল থেকে রিসেট অনুরোধ পাঠান অথবা আমাদের সাপোর্ট টিমে ইমেইল করুন।</p>
          
          <div style={{ background: '#ecfdf5', padding: '12px 15px', borderRadius: '8px', marginBottom: '12px', border: '1px solid #a7f3d0', color: '#065f46', fontSize: '13px', lineHeight: 1.5 }}>
            <div>🔑 অনলাইন রিসেট ফর্ম:</div>
            <a
              href="https://bhashamitra.top/account#forgot"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#047857', fontWeight: 700, textDecoration: 'underline', wordBreak: 'break-all' }}
            >
              bhashamitra.top/account#forgot
            </a>
          </div>

          <div style={{ background: '#f0f9ff', padding: '12px 15px', borderRadius: '8px', marginBottom: '20px', border: '1px solid #bae6fd', color: '#0369a1', fontSize: '13px' }}>
            📧 ইমেইল: <strong>support@bhashamitra.top</strong>
          </div>

          <button 
            type="button" 
            className="primary-btn" 
            onClick={() => setShowForgotPassword(false)}
          >
            লগইন পেজে ফিরে যান
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="login-container">
      <div className="login-card">
        <img 
  src="assets/icon-128.png" 
  alt="Bhasha Mitra Logo" 
  className="app-logo-image"
/>
        <h1>{isRegistering ? 'একাউন্ট তৈরি করুন' : 'স্বাগতম!'}</h1>
        <p>
          {isRegistering 
            ? 'ভাষা মিত্রে যোগ দিন এবং লেখা শুদ্ধ করুন' 
            : 'আপনার একাউন্টে লগইন করুন'}
        </p>
        
        <form onSubmit={handleSubmit} className="auth-form">
          {isRegistering && (
            <div className="input-wrapper">
              <UserIcon />
              <input type="text" placeholder="আপনার নাম" value={name} onChange={(e) => setName(e.target.value)} required className="auth-input" />
            </div>
          )}

          <div className="input-wrapper">
            <EmailIcon />
            <input type="email" placeholder="ইমেইল এড্রেস" value={email} onChange={(e) => setEmail(e.target.value)} required className="auth-input" />
          </div>

          <div className="input-wrapper">
            <LockIcon />
            <input type="password" placeholder="পাসওয়ার্ড" value={password} onChange={(e) => setPassword(e.target.value)} required className="auth-input" />
          </div>

          {/* Forgot Password Link (Only in Login Mode) */}
          {!isRegistering && (
            <div style={{ textAlign: 'right', marginBottom: '15px' }}>
              <button
                type="button"
                className="link-btn"
                style={{ fontSize: '13px', color: '#6b7280' }}
                onClick={() => setShowForgotPassword(true)}
              >
                পাসওয়ার্ড ভুলে গেছেন?
              </button>
            </div>
          )}

          {error && (
            <div className="login-error" role="alert">
              <WarningIcon />
              <span>{error}</span>
            </div>
          )}

          <button type="submit" className="primary-btn" disabled={isLoading}>
            {isLoading ? <span>প্রসেসিং হচ্ছে...</span> : (isRegistering ? 'সাইন আপ করুন' : 'লগইন করুন')}
          </button>
        </form>

        <div className="login-footer">
          {isRegistering ? 'ইতিমধ্যে একাউন্ট আছে?' : 'কোনো একাউন্ট নেই?'}
          <button type="button" className="link-btn" onClick={() => setIsRegistering(!isRegistering)}>
            {isRegistering ? 'লগইন করুন' : 'রেজিস্টার করুন'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default LoginScreen;