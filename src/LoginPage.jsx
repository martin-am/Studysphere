import { useState } from 'react';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLogin, setIsLogin] = useState(true);

  const containerStyle = {
    height: '100vh',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    padding: '20px',
  };

  const formContainerStyle = {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '40px',
    width: '100%',
    maxWidth: '400px',
    boxShadow: '0 2px 10px rgba(0, 0, 0, 0.1)',
  };

  const titleStyle = {
    fontSize: '2rem',
    fontWeight: 600,
    marginBottom: '30px',
    color: 'black',
    textAlign: 'center',
  };

  const inputStyle = {
    width: '100%',
    padding: '12px',
    marginBottom: '16px',
    fontSize: '1rem',
    border: '1px solid #e0e0e0',
    borderRadius: '8px',
    boxSizing: 'border-box',
  };

  const buttonStyle = {
    width: '100%',
    padding: '12px',
    fontSize: '1rem',
    fontWeight: 600,
    color: 'white',
    backgroundColor: '#007AFF',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    marginTop: '10px',
  };

  const linkStyle = {
    textAlign: 'center',
    marginTop: '20px',
    color: '#007AFF',
    cursor: 'pointer',
    fontSize: '0.9rem',
  };

  const anonymousButtonStyle = {
    width: '100%',
    padding: '12px',
    fontSize: '1rem',
    fontWeight: 600,
    color: '#007AFF',
    backgroundColor: 'white',
    border: '2px solid #007AFF',
    borderRadius: '8px',
    cursor: 'pointer',
    marginTop: '16px',
  };

  const dividerStyle = {
    display: 'flex',
    alignItems: 'center',
    margin: '24px 0',
    color: '#888',
    fontSize: '0.9rem',
  };

  const lineStyle = {
    flex: 1,
    height: '1px',
    backgroundColor: '#e0e0e0',
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log('Login attempt:', { email, password, isLogin });
    alert(`${isLogin ? 'Logging in' : 'Signing up'} with: ${email}`);
  };

  const handleAnonymous = () => {
    console.log('Continuing as anonymous');
    alert('Continuing as anonymous user');
  };

  return (
    <div style={containerStyle}>
      <div style={formContainerStyle}>
        <h1 style={titleStyle}>{isLogin ? 'Log In' : 'Sign Up'}</h1>
        
        <div>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={inputStyle}
          />
          
          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            style={inputStyle}
          />
          
          <button onClick={handleSubmit} style={buttonStyle}>
            {isLogin ? 'Log In' : 'Sign Up'}
          </button>
        </div>
        
        <div style={linkStyle} onClick={() => setIsLogin(!isLogin)}>
          {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Log In"}
        </div>

        <div style={dividerStyle}>
          <div style={lineStyle}></div>
          <span style={{ padding: '0 12px' }}>or</span>
          <div style={lineStyle}></div>
        </div>

        <button onClick={handleAnonymous} style={anonymousButtonStyle}>
          Continue as Anonymous
        </button>
      </div>
    </div>
  );
}