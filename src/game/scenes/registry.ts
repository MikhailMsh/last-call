import { CrtScene } from './CrtScene';
import { SplashScene } from './SplashScene';
import { TitleScene } from './TitleScene';
import { GalleryScene } from './GalleryScene';
import { LocationScene } from './LocationScene';
import { DialogueScene } from './DialogueScene';
import { InterrogationScene } from './InterrogationScene';
import { EvidenceScene } from './EvidenceScene';
import { BoardScene } from './BoardScene';
import { TravelScene } from './TravelScene';
import { IntroScene } from './IntroScene';
import { EndingScene } from './EndingScene';
import { PauseScene, SettingsScene, SaveLoadScene, AboutScene } from './MenuScenes';

export const SCENES = [
  SplashScene, TitleScene, IntroScene, LocationScene, InterrogationScene, TravelScene, EndingScene,
  BoardScene, EvidenceScene, DialogueScene, PauseScene, SettingsScene, SaveLoadScene, AboutScene,
  GalleryScene, CrtScene,
];
