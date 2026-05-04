// @ts-nocheck
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './src/App';

// Render the React application.
const rootElement = document.getElementById('root');
if (rootElement) {
  const root = ReactDOM.createRoot(rootElement);
  root.render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
} else {
    console.error("Lỗi nghiêm trọng: Không tìm thấy phần tử gốc có ID 'root' trong DOM.");
}
