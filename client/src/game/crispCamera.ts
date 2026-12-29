// Phase 55: the game thinks in pixels of the view and the canvas has another size: only the drawing is scaled.
import Phaser from 'phaser';
import { VIEW_HEIGHT, VIEW_SCALE, VIEW_WIDTH, canvasHeight, canvasWidth } from './view';

/** Scroll, bounds, follow and pan go on as with a zoom of 1. */
export function scaleCamera(cam: Phaser.Cameras.Scene2D.Camera): void {
  // Without its setters, which would work out everything that depends on the size
  const size = cam as unknown as { _width: number; _height: number };
  const logical = (): void => {
    size._width = VIEW_WIDTH;
    size._height = VIEW_HEIGHT;
  };
  const drawn = cam as unknown as { preRender: () => void; matrix: Phaser.GameObjects.Components.TransformMatrix };
  const preRender = drawn.preRender.bind(cam);
  drawn.preRender = () => {
    logical();
    preRender();
    drawn.matrix.loadIdentity().scale(VIEW_SCALE, VIEW_SCALE);
    // What is cut and flashed is the canvas
    size._width = canvasWidth();
    size._height = canvasHeight();
  };
  cam.on(Phaser.Cameras.Scene2D.Events.POST_RENDER, logical);
  cam.getWorldPoint = <O extends Phaser.Math.Vector2>(x: number, y: number, output?: O): O => {
    // Phaser also sends plain objects
    const at = output ?? (new Phaser.Math.Vector2() as O);
    at.x = cam.scrollX + x / VIEW_SCALE;
    at.y = cam.scrollY + y / VIEW_SCALE;
    return at;
  };
}
