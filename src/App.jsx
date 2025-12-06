import React from 'react';
import { ChatProvider, useChat } from './context/ChatContext';
import Landing from './components/Landing/Landing';
import ChatView from './components/ChatView/ChatView';
import './index.css';
import './styles/animations.css';

// App content with view routing
function AppContent() {
  const { state } = useChat();

  switch (state.currentView) {
    case 'chat':
      return <ChatView />;
    case 'landing':
    default:
      return <Landing />;
  }
}

// Main App component
function App() {
  return (
    <ChatProvider>
      <AppContent />
    </ChatProvider>
  );
}

export default App;
