import React from 'react';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { calculateInitialFormation } from '../utils/formationConstants';
import { KEEPER_GAP, LOW_SCREEN, PITCH_INSET, PITCH_SIZE } from '../utils/formationLayout';
import LoadingOverlay from './common/LoadingOverlay';
import { ShimmerLine } from './common/Shimmer';
import FootballPitch from './FootballPitch';
import FormationActions from './FormationActions';
import PitchSlot from './PitchSlot';
import QuarterTabs from './QuarterTabs';
import UnassignedPlayers from './UnassignedPlayers';

const SLOTS = calculateInitialFormation();

// 포메이션 화면의 파일과 팀 정보를 받는 동안 보여줍니다. 틀은 실제 화면과 같고, inert라서 아직 누를 수 없습니다.
const FormationSkeleton = () => {
  const isLowScreen = useMediaQuery(LOW_SCREEN);

  return (
    <div className="h-full flex flex-col">
      <LoadingOverlay isActive mainText="라인업을 불러오는 중이에요" subText="잠시만 기다려주세요." />
      <div inert className="grow min-h-0 [container-type:size] overflow-hidden px-4.5 pb-1">
        <ShimmerLine className="h-7" barClassName="w-[45%] h-2.5" />
        <QuarterTabs activeQuarter={1} />
        <FootballPitch className={`${PITCH_SIZE} ${PITCH_INSET} ${KEEPER_GAP}`}>
          {SLOTS.map((player) => (
            <PitchSlot key={player.id} player={player} formation={SLOTS} />
          ))}
        </FootballPitch>
      </div>
      <div className="shrink-0 bg-canvas pb-3">
        <p className="px-4.5 pt-1.5 text-xs">&nbsp;</p>
        <div inert>
          {!isLowScreen && <UnassignedPlayers loading />}
          <FormationActions isLowScreen={isLowScreen} />
        </div>
      </div>
    </div>
  );
};

export default FormationSkeleton;
