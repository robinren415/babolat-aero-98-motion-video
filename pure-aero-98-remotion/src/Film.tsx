import React, {useLayoutEffect, useRef, useState, useEffect} from 'react';
import {AbsoluteFill, staticFile, useCurrentFrame, useDelayRender, useVideoConfig} from 'remotion';
import {Audio} from '@remotion/media';
// @ts-ignore plain JS modules
import {createFilm as wide} from './film.js';
// @ts-ignore plain JS modules
import {createFilm as tall} from './film-vertical.js';

/** Paints the exact frame Remotion asks for. Nothing in here runs on its own clock. */
const Picture: React.FC<{vertical: boolean}> = ({vertical}) => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const ref = useRef<HTMLCanvasElement>(null);
  const [film, setFilm] = useState<{draw: (t: number) => void} | null>(null);
  const {delayRender, continueRender, cancelRender} = useDelayRender();
  const [handle] = useState(() => delayRender('Loading type and building the racket', {timeoutInMilliseconds: 120000}));
  useEffect(() => {
    const face = new FontFace('Archivo', `url(${staticFile('archivo.woff2')})`, {weight: '100 900', stretch: '62% 125%'});
    face.load().then((f) => {
      document.fonts.add(f);
      setFilm((vertical ? tall : wide)(ref.current!));
    }).catch(cancelRender);
  }, [cancelRender, vertical]);
  useLayoutEffect(() => {
    if (!film) return;
    film.draw(frame / fps);
    continueRender(handle);
  }, [film, frame, fps, handle, continueRender]);
  return <canvas ref={ref} width={width} height={height} style={{width: '100%', height: '100%'}} />;
};

export const Film: React.FC<{vertical: boolean}> = ({vertical}) => (
  <AbsoluteFill style={{backgroundColor: '#8398a0'}}>
    <Picture vertical={vertical} />
    <Audio src={staticFile(vertical ? 'audio-vertical.wav' : 'audio.wav')} />
  </AbsoluteFill>
);
