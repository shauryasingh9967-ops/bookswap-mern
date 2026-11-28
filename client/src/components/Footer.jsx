import { Link } from 'react-router-dom';
import BrandMark from './BrandMark';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand"><BrandMark />BookSwap</Link>
            <p style={{ marginTop: '.9rem', maxWidth: '36ch' }}>Second-hand textbooks, passed from seniors to juniors by branch and semester. A MERN capstone project.</p>
          </div>
          <div><h4>Explore</h4><ul><li><Link to="/browse">Browse books</Link></li><li><Link to="/sell">Sell a book</Link></li><li><Link to="/dashboard">Dashboard</Link></li></ul></div>
          <div><h4>Branches</h4><ul>{['CSE', 'ECE', 'ME', 'CE'].map((b) => <li key={b}><Link to={`/browse?branch=${b}`}>{b} books</Link></li>)}</ul></div>
          <div><h4>Account</h4><ul><li><Link to="/login">Log in</Link></li><li><Link to="/register">Create account</Link></li><li><Link to="/profile">Profile</Link></li></ul></div>
        </div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} BookSwap. </span><span>MongoDB, Express, React, Node.js</span></div>
      </div>
    </footer>
  );
}
