import React, { useState, useRef, useEffect } from 'react';
import { RotateCw, ZoomIn, ZoomOut, Maximize2, Minimize2, Pause, Play, MoveHorizontal } from 'lucide-react';

/**
 * Genuine multi-angle 360° turntable viewer.
 * ONLY renders when >= 4 real multi-angle product frames are provided.
 * Never fakes 360° rotation from a single flat photo.
 */
export default function Product360Viewer({ frames = [], productName = 'Product' }) {
  const validFrames = Array.isArray(frames) ? frames.filter(Boolean) : [];
  const [frameIdx, setFrameIdx] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [autoSpin, setAutoSpin] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const dragStartX = useRef(null);
  const containerRef = useRef(null);

  useEffect(() => {
    setFrameIdx(0);
    setZoom(1);
    setAutoSpin(false);
  }, [frames]);

  useEffect(() => {
    if (!autoSpin || validFrames.length < 4) return;
    const id = setInterval(() => {
      setFrameIdx((i) => (i + 1) % validFrames.length);
    }, 180);
    return () => clearInterval(id);
  }, [autoSpin, validFrames.length]);

  useEffect(() => {
    const onFsChange = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  if (validFrames.length < 4) {
    return null;
  }

  const handlePointerDown = (e) => {
    setAutoSpin(false);
    dragStartX.current = e.clientX ?? e.touches?.[0]?.clientX ?? null;
  };

  const handlePointerMove = (e) => {
    if (dragStartX.current === null) return;
    const currentX = e.clientX ?? e.touches?.[0]?.clientX;
    if (currentX === undefined) return;
    const delta = currentX - dragStartX.current;
    const stepPx = Math.max(16, Math.round(240 / validFrames.length));
    if (Math.abs(delta) >= stepPx) {
      const steps = Math.trunc(delta / stepPx);
      setFrameIdx((prev) => (prev - steps + validFrames.length * 10) % validFrames.length);
      dragStartX.current = currentX;
    }
  };

  const handlePointerUp = () => {
    dragStartX.current = null;
  };

  const toggleFullscreen = () => {
    const el = containerRef.current;
    if (!el) return;
    if (!document.fullscreenElement) {
      el.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const angleDeg = Math.round((frameIdx / validFrames.length) * 360);

  return (
    <div
      ref={containerRef}
      className={`relative rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden select-none touch-none ${
        fullscreen ? 'flex flex-col items-center justify-center bg-slate-950 p-6' : 'aspect-square'
      }`}
    >
      <div
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onMouseLeave={handlePointerUp}
        onTouchStart={handlePointerDown}
        onTouchMove={handlePointerMove}
        onTouchEnd={handlePointerUp}
        onDoubleClick={() => setZoom((z) => (z > 1 ? 1 : 1.75))}
        className="w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing overflow-hidden p-4"
      >
        <img
          src={validFrames[frameIdx]}
          alt={`${productName} angle ${angleDeg}°`}
          draggable={false}
          className="max-w-full max-h-full object-contain rounded-xl transition-transform duration-150"
          style={{ transform: `scale(${zoom})` }}
        />
      </div>

      {/* Top status badge */}
      <div className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-sm text-white text-[11px] font-bold">
        <RotateCw className="w-3.5 h-3.5 text-emerald-400" />
        <span>360° • {angleDeg}° ({frameIdx + 1}/{validFrames.length})</span>
      </div>

      {/* Hint pill */}
      <div className="absolute bottom-14 left-1/2 -translate-x-1/2 pointer-events-none flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-900/60 text-white text-[10px] font-semibold">
        <MoveHorizontal className="w-3 h-3" />
        <span>Drag left / right to rotate</span>
      </div>

      {/* Bottom Controls */}
      <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2 bg-white/90 backdrop-blur-sm rounded-xl px-2.5 py-1.5 shadow-md border border-slate-200/80">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setAutoSpin((s) => !s)}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700"
            title={autoSpin ? 'Pause rotation' : 'Auto-rotate'}
          >
            {autoSpin ? <Pause className="w-4 h-4 text-emerald-700" /> : <Play className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700"
            title="Zoom out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-[10px] font-mono font-bold text-slate-600 w-9 text-center">{Math.round(zoom * 100)}%</span>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
            className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700"
            title="Zoom in"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        <input
          type="range"
          min={0}
          max={validFrames.length - 1}
          value={frameIdx}
          onChange={(e) => { setAutoSpin(false); setFrameIdx(Number(e.target.value)); }}
          className="flex-1 accent-emerald-600 hidden sm:block"
          aria-label="Rotate angle"
        />

        <button
          type="button"
          onClick={toggleFullscreen}
          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-700"
          title={fullscreen ? 'Exit fullscreen' : 'Fullscreen'}
        >
          {fullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );
}
