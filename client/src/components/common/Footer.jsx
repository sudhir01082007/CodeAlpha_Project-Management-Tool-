import React from 'react';
import { Layers, Heart } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="footer-container">
      <div className="footer-content">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Layers size={16} />
          <span>CodeAlpha Project Management Tool • Phase 1 Architecture</span>
        </div>
        <div>
          <span>MERN + Socket.IO + Vite Architecture</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
