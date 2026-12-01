import Phaser from 'phaser';
import { genUi } from './ui';
import { genTitle } from './title';
import { genPortraits } from './portraits';
import { genLocations } from './locations';
import { genIcons } from './icons';
import { genConvArt } from './conv';

export const ART_STEPS: ((s: Phaser.Scene) => void)[] = [genUi, genTitle, genPortraits, genLocations, genIcons, genConvArt];
