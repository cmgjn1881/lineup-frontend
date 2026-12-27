import React from 'react';
import { Search } from 'lucide-react';
import TextInput from './common/TextInput';

const PlayerSearch = (props) => (
  <div className="mx-4.5 relative">
    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-3" aria-hidden="true" />
    <TextInput type="search" className="h-10.5 pl-9" placeholder="이름, 등번호로 검색" aria-label="선수 검색" {...props} />
  </div>
);

export default PlayerSearch;
