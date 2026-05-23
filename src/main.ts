import * as Phaser from 'phaser';
import { PreloadScene } from './scenes/preload-scene';
import { TitleScene } from './scenes/title-scene';
import { GameScene } from './scenes/game-scene';
import { DeskScene } from './scenes/desk-scene';
import { SCENE_KEYS } from './scenes/common';

const gameConfig: Phaser.Types.Core.GameConfig = {
  type: Phaser.WEBGL,
  pixelArt: true,
  scale: {
    parent: 'game-container',
    width: 640,
    height: 360,
    autoCenter: Phaser.Scale.CENTER_BOTH,
    mode: Phaser.Scale.FIT,
  },
  backgroundColor: '#6f6f6f',
  scene: [PreloadScene, TitleScene, GameScene, DeskScene],
};

window.onload = () => {
  const game = new Phaser.Game(gameConfig);

  game.scene.start(SCENE_KEYS.TITLE);
};
