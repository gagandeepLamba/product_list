import React, { useState, useEffect } from 'react';
import ProductList from './components/ProductListPage';
import LoginPage from './components/LoginPage';
import './App.css';

function App() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState(null);

  // Check if user is already logged in
  useEffect(() => {
    const token = localStorage.getItem('adminToken');
    const userData = localStorage.getItem('adminUser');

    if (token && userData) {
      setIsLoggedIn(true);
      setUser(JSON.parse(userData));
    }
  }, []);

  const handleLoginSuccess = (userData) => {
    setIsLoggedIn(true);
    setUser(userData);
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminUser');
    setIsLoggedIn(false);
    setUser(null);
  };

  return (
    <div className="App">
      <header className="App-header">
        <h1>Logo</h1>
        {isLoggedIn && (
          <div className="user-info">
            <span>Welcome, {user?.username}</span>
            <button onClick={handleLogout} className="logout-btn">Logout</button>
          </div>
        )}
      </header>
      <main>
        {isLoggedIn ? <ProductList /> : <LoginPage onLoginSuccess={handleLoginSuccess} />}
      </main>
    </div>
  );
}

export default App;