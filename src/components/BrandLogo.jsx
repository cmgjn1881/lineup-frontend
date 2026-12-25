import React from 'react';
import Mascot from './Mascot';

const BrandLogo = ({ className = '' }) => (
  <div className={`flex items-center gap-2 text-[21px] font-extrabold tracking-[-0.03em] text-ink ${className}`}>
    <Mascot className="w-6.5" />
    squad builder
  </div>
);

export default BrandLogo;
