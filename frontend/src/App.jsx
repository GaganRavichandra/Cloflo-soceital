import React, { useState } from 'react';
import LoginPage from './components/auth/LoginPage';
import Map3D from './components/Map3D';

export default function App() {
  const [enteredAsGuest, setEnteredAsGuest] = useState(false);

  if (!enteredAsGuest) {
    return <LoginPage onContinueAsGuest={() => setEnteredAsGuest(true)} />;
  }

  return <Map3D />;
}
