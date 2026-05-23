import * as Phaser from 'phaser';
import { SCENE_KEYS } from './common';

export class DeskScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.DESKTOP });
  }

  public create(): void {
    this.cameras.main.fadeIn(1000); // Scene fade in

    // Background
    this.cameras.main.setBackgroundColor('#222222');

    // Monitor outer frame
    this.add.rectangle(400, 300, 760, 560, 0x111111);

    // Monitor inner bezel
    this.add.rectangle(400, 300, 700, 500, 0x333333);

    // Screen area
    this.add.rectangle(400, 300, 640, 480, 0x0a5c36);

    // Decorative title bar
    this.add.rectangle(400, 70, 700, 40, 0x555555);

    this.add.text(80, 55, 'SolitaireOS', {
      fontSize: '24px',
      color: '#ffffff',
    });

    // Launch the actual game scene
    this.scene.launch(SCENE_KEYS.GAME);
  }
}
