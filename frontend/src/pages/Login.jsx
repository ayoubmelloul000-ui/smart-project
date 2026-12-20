import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext.jsx';
import { messageErreur } from '../services/api.js';
import { Erreur } from '../components/Badges.jsx';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [erreur, setErreur] = useState('');

  if (user) return <Navigate to="/" replace />;

  async function envoyer(e) {
    e.preventDefault();
    setErreur('');
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setErreur(messageErreur(err));
    }
  }

  return (
    <div className="login-page">
      <form className="card login" onSubmit={envoyer}>
        <h2>Smart Irrigation</h2>
        <p>Connexion</p>
        <label>Email</label>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <label>Mot de passe</label>
        <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        <Erreur texte={erreur} />
        <button className="btn" type="submit">
          Se connecter
        </button>
      </form>
    </div>
  );
}
