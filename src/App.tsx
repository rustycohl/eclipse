import { useCallback, useEffect, useState } from 'react';
import { noirAudio } from './game/audio';
import { createInitialCampaign } from './game/citySim';
import { hasSavedCampaign, loadCampaign, saveCampaign } from './game/storage';
import {
  applyMissionDebriefToCampaign,
  createTacticalMission,
} from './game/tacticalSim';
import {
  CampaignState,
  CombatMode,
  ManagementTab,
  MissionAlert,
  TacticalState,
} from './game/types';
import { CityView } from './components/CityView';
import { ManagementModal } from './components/ManagementModal';
import {
  CampaignEndModal,
  PauseModal,
  WeeklyReportModal,
} from './components/StatusModals';
import { TacticalView } from './components/TacticalView';
import { TitleScreen } from './components/TitleScreen';

export default function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [screen, setScreen] = useState<'title' | 'city' | 'tactical'>(
    autostart ? 'city' : 'title'
  );
  const [pausedModal, setPausedModal] = useState(false);
  const [campaign, setCampaign] = useState<CampaignState>(() => createInitialCampaign());
  const [activeTab, setActiveTab] = useState<ManagementTab>(null);
  const [tactical, setTactical] = useState<TacticalState | null>(null);
  const [muted, setMuted] = useState(false);
  const [savedExists, setSavedExists] = useState(() => hasSavedCampaign());

  // Mirror unified game state machine to document.body.dataset.state
  useEffect(() => {
    if (screen === 'title') {
      document.body.dataset.state = 'title';
    } else if (campaign.campaignOutcome !== 'ongoing') {
      document.body.dataset.state = 'gameover';
    } else if (pausedModal) {
      document.body.dataset.state = 'paused';
    } else {
      document.body.dataset.state = 'playing';
    }
  }, [screen, pausedModal, campaign.campaignOutcome]);

  // Global keyboard shortcuts: Escape / P Pause, M Mute
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (screen === 'title') return;
      if (e.key === 'm' || e.key === 'M') {
        const nextMuted = noirAudio.toggleMute();
        setMuted(nextMuted);
      } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
        if (activeTab) {
          setActiveTab(null);
        } else if (campaign.campaignOutcome === 'ongoing') {
          setPausedModal((prev) => !prev);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screen, activeTab, campaign.campaignOutcome]);

  const startNewCampaign = useCallback(() => {
    const fresh = createInitialCampaign();
    setCampaign(fresh);
    setTactical(null);
    setActiveTab(null);
    setPausedModal(false);
    setScreen('city');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    noirAudio.play('success');
  }, []);

  const continueCampaign = useCallback(() => {
    const loaded = loadCampaign();
    if (loaded) {
      setCampaign(loaded);
      setTactical(null);
      setActiveTab(null);
      setPausedModal(false);
      setScreen('city');
      noirAudio.play('click');
    } else {
      startNewCampaign();
    }
  }, [startNewCampaign]);

  const launchQuickSkirmish = useCallback(() => {
    const fresh = createInitialCampaign();
    setCampaign(fresh);
    const tac = createTacticalMission(fresh, fresh.alerts[0], 'turn_based');
    setTactical(tac);
    setActiveTab(null);
    setPausedModal(false);
    setScreen('tactical');
    noirAudio.play('alert');
  }, []);

  const handleLaunchMission = useCallback(
    (mission: MissionAlert, mode: CombatMode) => {
      const tac = createTacticalMission(campaign, mission, mode);
      setTactical(tac);
      setActiveTab(null);
      setScreen('tactical');
      noirAudio.play('alert');
    },
    [campaign]
  );

  const handleFinishMission = useCallback(
    (finalTactical: TacticalState) => {
      const updated = applyMissionDebriefToCampaign(campaign, finalTactical);
      setCampaign(updated);
      saveCampaign(updated);
      setSavedExists(true);
      setTactical(null);
      setScreen('city');
      noirAudio.play(finalTactical.status === 'victory' ? 'success' : 'defeat');
    },
    [campaign]
  );

  const handleSave = useCallback(() => {
    if (saveCampaign(campaign)) {
      setSavedExists(true);
      noirAudio.play('click');
    }
  }, [campaign]);

  const handleToggleMute = useCallback(() => {
    setMuted(noirAudio.toggleMute());
  }, []);

  if (screen === 'title') {
    return (
      <TitleScreen
        hasSave={savedExists}
        onStartNew={startNewCampaign}
        onContinue={continueCampaign}
        onQuickSkirmish={launchQuickSkirmish}
      />
    );
  }

  return (
    <div className="w-screen h-screen overflow-hidden bg-[#080A10]">
      {screen === 'city' && (
        <CityView
          campaign={campaign}
          onSyncCampaign={setCampaign}
          activeTab={activeTab}
          onOpenTab={setActiveTab}
          onLaunchMission={handleLaunchMission}
          onOpenPause={() => setPausedModal(true)}
          onSaveGame={handleSave}
          muted={muted}
          onToggleMute={handleToggleMute}
          isModalOpen={
            pausedModal ||
            activeTab !== null ||
            campaign.lastWeeklyReport !== null ||
            campaign.campaignOutcome !== 'ongoing'
          }
        />
      )}

      {screen === 'tactical' && tactical && (
        <TacticalView
          initialState={tactical}
          onFinishMission={handleFinishMission}
          onOpenPause={() => setPausedModal(true)}
          muted={muted}
          onToggleMute={handleToggleMute}
          isSystemPaused={pausedModal}
        />
      )}

      {screen === 'city' && activeTab && (
        <ManagementModal
          tab={activeTab}
          campaign={campaign}
          onChangeTab={setActiveTab}
          onUpdate={(next) => {
            setCampaign(next);
            saveCampaign(next);
            setSavedExists(true);
          }}
          onRaidCult={() => {
            const cultAlert = campaign.alerts.find((a) => a.buildingId === 'b_cathedral') ?? {
              id: `cult_${Date.now()}`,
              title: 'Cult Raid: Cathedral of the Veil',
              kind: 'cult_raid',
              buildingId: 'b_cathedral',
              layer: 'dome',
              threatLevel: 2,
              description: 'Storm the Cathedral of the Veil to purge Rift organisms and seize cult funds.',
              createdAtHours: campaign.day * 24 + campaign.hour,
            };
            handleLaunchMission(cultAlert, 'turn_based');
          }}
        />
      )}

      {screen === 'city' && campaign.lastWeeklyReport && (
        <WeeklyReportModal
          report={campaign.lastWeeklyReport}
          onDismiss={() =>
            setCampaign((prev) => ({ ...prev, lastWeeklyReport: null }))
          }
        />
      )}

      {pausedModal && (
        <PauseModal
          onResume={() => setPausedModal(false)}
          onSave={() => {
            handleSave();
            setPausedModal(false);
          }}
          onRestart={startNewCampaign}
          onTitle={() => {
            setPausedModal(false);
            setActiveTab(null);
            setTactical(null);
            setScreen('title');
          }}
        />
      )}

      {campaign.campaignOutcome !== 'ongoing' && (
        <CampaignEndModal
          campaign={campaign}
          onPlayAgain={startNewCampaign}
          onTitle={() => {
            setScreen('title');
          }}
        />
      )}
    </div>
  );
}
