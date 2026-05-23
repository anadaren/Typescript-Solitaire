import * as Phaser from 'phaser';
import { Solitaire } from '../lib/solitaire';

const SCALE = 1.5; // Adjust this value to scale the entire game (including UI elements)

export class UIManager {
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public createUIBar(): void {
    const barHeight = 12 * SCALE;

    // Background bar
    const bar = this.scene.add.graphics();
    bar.fillStyle(0x204a22);
    bar.fillRect(
      0,
      this.scene.cameras.main.height - barHeight * SCALE,
      this.scene.cameras.main.width,
      barHeight * SCALE,
    );
  }

  public createNewGameButton(onRestart: () => void): void {
    const buttonWidth = 45 * SCALE;
    const buttonHeight = 12 * SCALE;

    // Position in bottom-left corner
    const x = 5 * SCALE;
    const y = this.scene.cameras.main.height - buttonHeight * SCALE + 7;

    // Rounded rectangle background
    const background = this.scene.add.graphics();

    const drawButton = (fillColor: number) => {
      background.clear();

      // Fill
      background.fillStyle(fillColor, 1);
      background.fillRoundedRect(x, y, buttonWidth, buttonHeight, 6);

      // 2px black outline
      background.lineStyle(2, 0x000000, 1);
      background.strokeRoundedRect(x, y, buttonWidth, buttonHeight, 6);
    };

    drawButton(0xffffff);

    // Interactive zone
    const hitbox = this.scene.add
      .zone(x, y, buttonWidth, buttonHeight)
      .setOrigin(0)
      .setInteractive({ cursor: 'pointer' });

    // Text
    const FONT_SIZE = 8;
    const text = this.scene.add
      .text(x + buttonWidth / 2, y + buttonHeight / 2, 'Restart', {
        fontSize: `${FONT_SIZE * SCALE}px`,
        color: '#000000',
      })
      .setOrigin(0.5);

    // Hover effects
    hitbox.on(Phaser.Input.Events.POINTER_OVER, () => {
      drawButton(0xdddddd);
    });

    hitbox.on(Phaser.Input.Events.POINTER_OUT, () => {
      drawButton(0xffffff);
    });

    hitbox.on(Phaser.Input.Events.POINTER_DOWN, () => {
      this.createPopupMessage(this.scene, 'Restart the game?');
    });
  }

  public createUndoButton(onUndo: () => void): void {
    const buttonWidth = 45 * SCALE;
    const buttonHeight = 12 * SCALE;

    // Position in bottom-left corner
    const x = 55 * SCALE;
    const y = this.scene.cameras.main.height - buttonHeight * SCALE + 7;

    // Rounded rectangle background
    const background = this.scene.add.graphics();

    const drawButton = (fillColor: number) => {
      background.clear();

      // Fill
      background.fillStyle(fillColor, 1);
      background.fillRoundedRect(x, y, buttonWidth, buttonHeight, 6);

      // 2px black outline
      background.lineStyle(2, 0x000000, 1);
      background.strokeRoundedRect(x, y, buttonWidth, buttonHeight, 6);
    };

    drawButton(0xffffff);

    // Interactive zone
    const hitbox = this.scene.add
      .zone(x, y, buttonWidth, buttonHeight)
      .setOrigin(0)
      .setInteractive({ cursor: 'pointer' });

    // Text
    const FONT_SIZE = 8;
    const text = this.scene.add
      .text(x + buttonWidth / 2, y + buttonHeight / 2, 'Undo', {
        fontSize: `${FONT_SIZE * SCALE}px`,
        color: '#000000',
      })
      .setOrigin(0.5);

    // Hover effects
    hitbox.on(Phaser.Input.Events.POINTER_OVER, () => {
      drawButton(0xdddddd);
    });

    hitbox.on(Phaser.Input.Events.POINTER_OUT, () => {
      drawButton(0xffffff);
    });

    hitbox.on(Phaser.Input.Events.POINTER_DOWN, () => {
      // Implement undo functionality here
    });
  }

  public createPopupMessage(scene: Phaser.Scene, message: string): void {
    const width = this.scene.cameras.main.width;
    const height = this.scene.cameras.main.height;

    const popupContainer = this.scene.add.container(0, 0);
    popupContainer.setDepth(1000);

    const popupWidth = 400;
    const popupHeight = 220;

    const popupX = width / 2 - popupWidth / 2;
    const popupY = height / 2 - popupHeight / 2;

    // Popup background
    const background = this.scene.add.graphics();

    background.fillStyle(0xffffff, 1);
    background.fillRoundedRect(popupX, popupY, popupWidth, popupHeight, 12);

    background.lineStyle(2, 0x000000, 1);
    background.strokeRoundedRect(popupX, popupY, popupWidth, popupHeight, 12);

    popupContainer.add(background);

    // Message text
    const text = this.scene.add
      .text(width / 2, popupY + 70, message, {
        fontSize: `${14 * SCALE}px`,
        color: '#000000',
        align: 'center',
        wordWrap: { width: popupWidth - 40 },
      })
      .setOrigin(0.5);

    popupContainer.add(text);

    const createButton = (x: number, y: number, label: string, callback: () => void) => {
      const buttonWidth = 120;
      const buttonHeight = 40;

      const buttonContainer = this.scene.add.container(0, 0);

      const graphics = this.scene.add.graphics();

      // Function to draw the button with a given fill color
      const draw = (color: number) => {
        graphics.clear();

        graphics.fillStyle(color, 1);
        graphics.fillRoundedRect(x, y, buttonWidth, buttonHeight, 8);

        graphics.lineStyle(2, 0x000000, 1);
        graphics.strokeRoundedRect(x, y, buttonWidth, buttonHeight, 8);
      };

      draw(0xdddddd);

      // Interactive zone for the button
      const zone = this.scene.add
        .zone(x, y, buttonWidth, buttonHeight)
        .setOrigin(0)
        .setInteractive({ cursor: 'pointer' });

      // Button text
      const labelText = this.scene.add
        .text(x + buttonWidth / 2, y + buttonHeight / 2, label, {
          fontSize: `${10 * SCALE}px`,
          color: '#000000',
        })
        .setOrigin(0.5);

      // Button hover effects
      zone.on(Phaser.Input.Events.POINTER_OVER, () => {
        draw(0xbbbbbb);
      });

      zone.on(Phaser.Input.Events.POINTER_OUT, () => {
        draw(0xdddddd);
      });

      zone.on(Phaser.Input.Events.POINTER_DOWN, () => {
        popupContainer.destroy(true);

        callback();
      });

      // Add the graphics, zone, and text to the button container
      buttonContainer.add(graphics);
      buttonContainer.add(zone);
      buttonContainer.add(labelText);

      popupContainer.add(buttonContainer); // Add the button container to the popup container
    };

    // Cancel button
    createButton(popupX + 40, popupY + popupHeight - 70, 'Cancel', () => {
      popupContainer.destroy(true);
    });

    // Okay button
    createButton(popupX + popupWidth - 160, popupY + popupHeight - 70, 'Okay', () => {
      scene.time.delayedCall(0, () => {
        scene.scene.restart();
      });
    });
  }
}
