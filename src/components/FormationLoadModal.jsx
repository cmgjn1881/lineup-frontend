// src/components/FormationLoadModal.jsx
import React from 'react';
import { CircleX } from 'lucide-react';
import Button from './common/Button';
import Modal from './common/Modal';
import FormationThumbnail from './FormationThumbnail';
import { formatMatch } from '../utils/matchInfo';

const FormationLoadModal = ({ isOpen, onClose, savedFormations, onLoad, onDelete, loadError }) => {
  if (!isOpen) return null;

  return (
    <Modal
      title="포메이션 목록"
      actions={
        <Button variant="secondary" onClick={onClose}>
          닫기
        </Button>
      }
    >
      {loadError && <p className="mt-3 text-sm text-danger">{loadError}</p>}

      <div className="mt-4 max-h-[55vh] overflow-y-auto space-y-2">
        {savedFormations.length === 0 ? (
          <p className="text-sm text-ink-2 text-center py-4">저장된 포메이션이 없습니다.</p>
        ) : (
          savedFormations.map((formation) => (
            <div
              key={formation.formationId}
              className="py-2.5 pl-2.5 pr-1 bg-surface-1 rounded-control flex justify-between items-center"
            >
              {/* 포메이션 이름/날짜 영역 (클릭 시 로드) */}
              <div
                onClick={() => onLoad(formation)} // 클릭 시 적용
                className="grow min-w-0 flex items-center gap-3 cursor-pointer"
              >
                <FormationThumbnail points={formation.thumbnail} className="w-16 rounded-small shrink-0" />
                <div className="min-w-0">
                  <p className="text-body font-semibold text-ink truncate">{formation.name}</p>
                  {formatMatch(formation) && (
                    <p className="mt-0.5 text-label text-ink-2 line-clamp-2 break-keep">{formatMatch(formation)}</p>
                  )}
                  <p className="mt-0.5 text-label text-ink-3">
                    {formation.filledQuarters ?? 0}/4쿼터 · {new Date(formation.createdAt).toLocaleDateString('ko-KR')} 저장
                  </p>
                </div>
              </div>

              {/* 삭제 버튼 */}
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(formation.formationId, formation.name);
                }}
                className="w-11 h-11 grid place-items-center rounded-full text-ink-2 hover:text-danger transition duration-150 shrink-0"
                aria-label="포메이션 삭제"
              >
                <CircleX className="w-5 h-5" />
              </button>
            </div>
          ))
        )}
      </div>
    </Modal>
  );
};

export default FormationLoadModal;
