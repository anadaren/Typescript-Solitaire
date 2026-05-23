import * as Phaser from 'phaser';
import { ASSET_KEYS, CARD_HEIGHT, CARD_WIDTH, SCENE_KEYS } from './common';
import { Solitaire } from '../lib/solitaire';
import { FoundationPile } from '../lib/foundation-pile';
import { Card } from '../lib/card';
import { UIManager } from '../UI/ui-manager';

const DEBUG = false; // Set to true to show debug rectangles for interactive zones and drop zones
const SCALE = 1.5;
const CARD_BACK_FRAME = 52;
const SUIT_FRAMES = {
  HEART: 26,
  DIAMOND: 13,
  CLUB: 0,
  SPADE: 39,
};

// positions for piles
const DRAW_PILE_X_POSITION = 5;
const DRAW_PILE_Y_POSITION = 5;

const DISCARD_PILE_X_POSITION = 85;
const DISCARD_PILE_Y_POSITION = 5;

const FOUNDATION_PILE_X_POSITIONS = [360, 425, 490, 555];
const FOUNDATION_PILE_Y_POSITIONS = 5;

const TABLEAU_PILE_X_POSITION = 40;
const TABLEAU_PILE_Y_POSITION = 92;

type ZoneType = keyof typeof ZONE_TYPE;
const ZONE_TYPE = {
  FOUNDATION: 'FOUNDATION',
  TABLEAU: 'TABLEAU',
} as const;

export class GameScene extends Phaser.Scene {
  #drawPileCards: Phaser.GameObjects.Image[] = [];
  #discardPileCards: Phaser.GameObjects.Image[] = [];
  #foundationPileCards: Phaser.GameObjects.Image[] = [];
  #tableauContainers: Phaser.GameObjects.Container[] = [];
  #solitaire: Solitaire = new Solitaire();
  #ui!: UIManager;

  constructor() {
    super({ key: SCENE_KEYS.GAME });
  }

  public create(): void {
    this.cameras.main.setBackgroundColor('#387f3c');
    //this.cameras.main.setViewport(500, 20, 625, 450);
    this.cameras.main.setScroll(0, 0);

    this.#solitaire = new Solitaire();
    this.#solitaire.newGame();

    // Clears out any existing game objects from a previous game before creating new ones
    this.#drawPileCards = [];
    this.#discardPileCards = [];
    this.#foundationPileCards = [];
    this.#tableauContainers = [];
    this.input.removeAllListeners();

    this.#createDrawPile();
    this.#createDiscardPile();
    this.#createFoundationPiles();
    this.#createTableauPiles();
    this.#createDragEvents();
    this.#createDropZones();

    this.#ui = new UIManager(this);

    this.#ui.createUIBar();
    this.#ui.createNewGameButton(() => {
      this.scene.restart();
    });
    /*this.#ui.createUndoButton(() => {
      // Implement undo functionality here
    });*/
  }

  #createDrawPile(): void {
    this.#drawCardLocationBox(DRAW_PILE_X_POSITION, DRAW_PILE_Y_POSITION);
    this.#drawPileCards = []; // Initialize the draw pile cards array
    for (let i = 0; i < 3; i++) {
      this.#drawPileCards.push(this.#createCard(DRAW_PILE_X_POSITION + i * 5, DRAW_PILE_Y_POSITION, false));
    }

    // Create an interactive Zone over the draw pile to handle clicks
    const drawZone = this.add
      .zone(0, 0, CARD_WIDTH * SCALE + 20, CARD_HEIGHT * SCALE + 12)
      .setOrigin(0)
      .setInteractive({ cursor: 'pointer' });
    drawZone.on(Phaser.Input.Events.POINTER_DOWN, () => {
      if (this.#solitaire.drawPile.length === 0 && this.#solitaire.discardPile.length === 0) {
        return; // No cards to draw
      }

      if (this.#solitaire.drawPile.length === 0) {
        this.#solitaire.shuffleDiscardPile();
        this.#discardPileCards.forEach((card) => card.setVisible(false));
        this.#showCardsInDrawPile();
        return;
      }
      this.#solitaire.drawCard();
      this.#showCardsInDrawPile();

      this.#discardPileCards[0].setFrame(this.#discardPileCards[1].frame).setVisible(this.#discardPileCards[1].visible);
      const card = this.#solitaire.discardPile[this.#solitaire.discardPile.length - 1];
      this.#discardPileCards[1].setFrame(this.#getCardFrame(card)).setVisible(true);
    });

    if (DEBUG) {
      this.add.rectangle(drawZone.x, drawZone.y, drawZone.width, drawZone.height, 0xff0000, 0.5).setOrigin(0);
    }
  }

  #createDiscardPile(): void {
    this.#drawCardLocationBox(DISCARD_PILE_X_POSITION, DISCARD_PILE_Y_POSITION);
    this.#discardPileCards = []; // Initialize the discard pile cards array
    const bottomCard = this.#createCard(DISCARD_PILE_X_POSITION, DISCARD_PILE_Y_POSITION, true).setVisible(false);
    const topCard = this.#createCard(DISCARD_PILE_X_POSITION, DISCARD_PILE_Y_POSITION, true).setVisible(false);
    this.#discardPileCards.push(bottomCard, topCard);
  }

  #createFoundationPiles(): void {
    this.#foundationPileCards = []; // Initialize the foundation pile cards array
    FOUNDATION_PILE_X_POSITIONS.forEach((x) => {
      this.#drawCardLocationBox(x, FOUNDATION_PILE_Y_POSITIONS);
      const card = this.#createCard(x, FOUNDATION_PILE_Y_POSITIONS, false).setVisible(false);
      this.#foundationPileCards.push(card);
    });
  }

  #createTableauPiles(): void {
    this.#tableauContainers = []; // Initialize the tableau containers array

    this.#solitaire.tableauPiles.forEach((pile, pileIndex) => {
      const tableauContainer = this.add.container(
        TABLEAU_PILE_X_POSITION + pileIndex * 85,
        TABLEAU_PILE_Y_POSITION,
        [],
      );
      this.#tableauContainers.push(tableauContainer);

      pile.forEach((card, cardIndex) => {
        const cardGameObject = this.#createCard(0, cardIndex * 20, false, cardIndex, pileIndex);
        tableauContainer.add(cardGameObject);
        if (card.isFaceUp) {
          this.input.setDraggable(cardGameObject);
          cardGameObject.setFrame(this.#getCardFrame(card));
        }
      });
    });
  }

  #drawCardLocationBox(x: number, y: number): void {
    this.add
      .rectangle(x, y, 37 * SCALE, 52 * SCALE)
      .setOrigin(0, 0)
      .setStrokeStyle(2, 0x000000, 0.5);
  }

  #createCard(
    x: number,
    y: number,
    draggable: boolean,
    cardIndex?: number,
    pileIndex?: number,
  ): Phaser.GameObjects.Image {
    return this.add
      .image(x, y, ASSET_KEYS.CARDS, CARD_BACK_FRAME)
      .setOrigin(0, 0)
      .setScale(SCALE)
      .setInteractive({ cursor: 'pointer', draggable: draggable })
      .setData({
        x,
        y,
        cardIndex,
        pileIndex,
      });
  }

  // Drag and drop event listeners
  #createDragEvents(): void {
    this.#createDragStartEventListener();
    this.#createDragEventListener();
    this.#createDragEndEventListener();
    this.#createDropEventListener();
  }

  #createDragStartEventListener(): void {
    this.input.on(
      Phaser.Input.Events.DRAG_START,
      (pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Image) => {
        gameObject.setData({ x: gameObject.x, y: gameObject.y }); // Store the original position of the card

        const tableauPileIndex = gameObject.getData('pileIndex') as number | undefined;
        if (tableauPileIndex !== undefined) {
          this.#tableauContainers[tableauPileIndex].setDepth(100);
        } else {
          gameObject.setDepth(200); // Bring the dragged card to the front
        }
        gameObject.setAlpha(0.8);
      },
    );
  }

  #createDragEventListener(): void {
    this.input.on(
      Phaser.Input.Events.DRAG,
      (pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Image, dragX: number, dragY: number) => {
        gameObject.setPosition(dragX, dragY);

        const tableuPileIndex = gameObject.getData('pileIndex') as number | undefined;
        const cardIndex = gameObject.getData('cardIndex') as number | undefined;

        // If the dragged card is part of a tableau pile, move the cards below it as well
        if (tableuPileIndex !== undefined && cardIndex !== undefined) {
          const numberOfCardsToMove = this.#getNumberOfCardsToMoveAsPartOfStack(tableuPileIndex, cardIndex);
          for (let i = 1; i <= numberOfCardsToMove; i++) {
            this.#tableauContainers[tableuPileIndex]
              .getAt<Phaser.GameObjects.Image>(cardIndex + i)
              .setPosition(dragX, dragY + i * 20);
          }
        }
      },
    );
  }

  #createDragEndEventListener(): void {
    this.input.on(
      Phaser.Input.Events.DRAG_END,
      (pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Image) => {
        const tableauPileIndex = gameObject.getData('pileIndex') as number | undefined;
        if (tableauPileIndex !== undefined) {
          this.#tableauContainers[tableauPileIndex].setDepth(0);
        } else {
          gameObject.setDepth(0); // Reset the depth of the card when dropped
        }

        if (gameObject.active) {
          gameObject.setAlpha(1);
          gameObject.setPosition(gameObject.getData('x') as number, gameObject.getData('y') as number);

          // If the dragged card is part of a tableau pile, move the cards below it as well
          const cardIndex = gameObject.getData('cardIndex') as number;
          if (tableauPileIndex !== undefined) {
            const numberOfCardsToMove = this.#getNumberOfCardsToMoveAsPartOfStack(tableauPileIndex, cardIndex);
            for (let i = 1; i <= numberOfCardsToMove; i++) {
              const cardToMove = this.#tableauContainers[tableauPileIndex].getAt<Phaser.GameObjects.Image>(
                cardIndex + i,
              );
              cardToMove.setPosition(cardToMove.getData('x') as number, cardToMove.getData('y') as number);
            }
          }
        }
      },
    );
  }

  #getNumberOfCardsToMoveAsPartOfStack(tableauPileIndex: number, cardIndex: number): number {
    if (tableauPileIndex !== undefined && cardIndex !== undefined) {
      const lastCardIndex = this.#tableauContainers[tableauPileIndex].length - 1;
      if (cardIndex < lastCardIndex) {
        return lastCardIndex - cardIndex;
      }
    }
    return 0;
  }

  #createDropZones(): void {
    let zone = this.add
      .zone(350, 0, 270, 85)
      .setOrigin(0)
      .setRectangleDropZone(270, 85)
      .setData({ zoneType: ZONE_TYPE.FOUNDATION });

    if (DEBUG) {
      this.add.rectangle(zone.x, zone.y, zone.width, zone.height, 0xff0000, 0.2).setOrigin(0);
    }

    for (let i = 0; i < 7; i++) {
      zone = this.add
        .zone(30 + i * 85, 92, 75.5, 585)
        .setOrigin(0)
        .setRectangleDropZone(75.5, 585)
        .setData({ zoneType: ZONE_TYPE.TABLEAU, tableauIndex: i })
        .setDepth(-1);
      if (DEBUG) {
        this.add.rectangle(zone.x, zone.y, zone.width, zone.height, 0xff0000, 0.5).setOrigin(0);
      }
    }
  }

  #createDropEventListener(): void {
    this.input.on(
      Phaser.Input.Events.DROP,
      (pointer: Phaser.Input.Pointer, gameObject: Phaser.GameObjects.Image, dropZone: Phaser.GameObjects.Zone) => {
        const zoneType = dropZone.getData('zoneType') as ZoneType;
        if (zoneType === ZONE_TYPE.FOUNDATION) {
          this.#handleCardDropOnFoundation(gameObject);
          return;
        }
        const tableauIndex = dropZone.getData('tableauIndex') as number;
        this.#handleMoveCardTableau(gameObject, tableauIndex);
      },
    );
  }

  #handleCardDropOnFoundation(gameObject: Phaser.GameObjects.Image): void {
    let isValidMove = false;
    let isCardFromDiscardPile = false;

    const tableauPileIndex = gameObject.getData('pileIndex') as number | undefined;
    if (tableauPileIndex === undefined) {
      isValidMove = this.#solitaire.playDiscardPileCardToFoundation();
      isCardFromDiscardPile = true;
    } else {
      isValidMove = this.#solitaire.moveTableauCardToFoundation(tableauPileIndex);
    }

    if (!isValidMove) {
      return;
    }
    if (isCardFromDiscardPile) {
      this.#updateCardGameObjectsInDiscardPile();
    } else {
      this.#handleRevealingNewTableauCard(tableauPileIndex as number);
    }

    if (!isCardFromDiscardPile) {
      gameObject.destroy();
    }

    this.#updateFoundationPiles();
  }

  #handleMoveCardTableau(gameObject: Phaser.GameObjects.Image, targetTableauPileIndex: number): void {
    let isValidMove = false;
    let isCardFromDiscardPile = false;

    const originalTargetPileSize = this.#tableauContainers[targetTableauPileIndex].length;

    const tableauPileIndex = gameObject.getData('pileIndex') as number | undefined;
    const tableauCardIndex = gameObject.getData('cardIndex') as number;
    if (tableauPileIndex === undefined) {
      isValidMove = this.#solitaire.playDiscardPileCardToTableau(targetTableauPileIndex);
      isCardFromDiscardPile = true;
    } else {
      isValidMove = this.#solitaire.moveTableauCardToTableau(
        tableauPileIndex,
        tableauCardIndex,
        targetTableauPileIndex,
      );
    }

    if (!isValidMove) {
      return;
    }

    if (isCardFromDiscardPile) {
      const card = this.#createCard(
        0,
        originalTargetPileSize * 20,
        true,
        originalTargetPileSize,
        targetTableauPileIndex,
      );
      card.setFrame(gameObject.frame);
      this.#tableauContainers[targetTableauPileIndex].add(card);
      this.#updateCardGameObjectsInDiscardPile();
      return;
    }

    const numberOfCardsToMove = this.#getNumberOfCardsToMoveAsPartOfStack(tableauPileIndex as number, tableauCardIndex);
    for (let i = 0; i <= numberOfCardsToMove; i++) {
      const cardGameObject =
        this.#tableauContainers[tableauPileIndex as number].getAt<Phaser.GameObjects.Image>(tableauCardIndex);
      this.#tableauContainers[tableauPileIndex as number].remove(cardGameObject);
      this.#tableauContainers[targetTableauPileIndex].add(cardGameObject);

      const cardIndex = originalTargetPileSize + i;
      cardGameObject.setData({ x: 0, y: cardIndex * 20, cardIndex, pileIndex: targetTableauPileIndex });

      this.#tableauContainers[tableauPileIndex as number].setDepth(0);
      this.#handleRevealingNewTableauCard(tableauPileIndex as number);
    }
  }

  #updateCardGameObjectsInDiscardPile(): void {
    this.#discardPileCards[1].setFrame(this.#discardPileCards[0].frame).setVisible(this.#discardPileCards[0].visible);
    const discardPileCard = this.#solitaire.discardPile[this.#solitaire.discardPile.length - 2];
    if (discardPileCard === undefined) {
      this.#discardPileCards[0].setVisible(false);
    } else {
      this.#discardPileCards[0].setVisible(true).setFrame(this.#getCardFrame(discardPileCard));
    }
  }

  #handleRevealingNewTableauCard(tableauPileIndex: number): void {
    const flipTableauCard = this.#solitaire.flipTopTableauCard(tableauPileIndex);
    if (flipTableauCard) {
      const tableauPile = this.#solitaire.tableauPiles[tableauPileIndex];
      const tableauCard = tableauPile[tableauPile.length - 1];
      const cardGameObject = this.#tableauContainers[tableauPileIndex].getAt<Phaser.GameObjects.Image>(
        tableauPile.length - 1,
      );
      cardGameObject.setFrame(this.#getCardFrame(tableauCard));
      this.input.setDraggable(cardGameObject);
    }
  }

  #updateFoundationPiles(): void {
    this.#solitaire.foundationPiles.forEach((pile, pileIndex) => {
      if (pile.value === 0) {
        return;
      }
      this.#foundationPileCards[pileIndex].setVisible(true).setFrame(this.#getCardFrame(pile));
    });
    if (this.#solitaire.wonGame) {
      this.#ui.createPopupMessage(this, 'Congratulations! You won the game!');
    }
  }

  #showCardsInDrawPile(): void {
    const numberOfCardsToShow = Math.min(this.#solitaire.drawPile.length, 3);
    this.#drawPileCards.forEach((card, cardIndex) => {
      const showCard = cardIndex < numberOfCardsToShow;
      card.setVisible(showCard);
    });
  }

  #getCardFrame(data: Card | FoundationPile): number {
    return SUIT_FRAMES[data.suit] + data.value - 1;
  }
}
