import React from 'react';
import { getPositionGroup } from '../../utils/positions';
import { POSITION_STYLES } from '../../utils/positionStyles';

const PositionTag = ({ position, className = '' }) => (
  <span
    className={`inline-flex items-center justify-center h-4.75 px-1.5 rounded-tag text-caption font-bold shrink-0 ${
      POSITION_STYLES[getPositionGroup(position)] || 'bg-surface-3 text-ink-2'
    } ${className}`}
  >
    {position}
  </span>
);

export default PositionTag;
