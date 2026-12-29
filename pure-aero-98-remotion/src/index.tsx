import React from 'react';
import {Composition, registerRoot} from 'remotion';
import {Film} from './Film';
const shared = {component: Film, durationInFrames: 34 * 60, fps: 60};
registerRoot(() => (
  <>
    <Composition id="PureAero98" {...shared} width={1920} height={1080} defaultProps={{vertical: false}} />
    <Composition id="PureAero98Shorts" {...shared} width={1080} height={1920} defaultProps={{vertical: true}} />
  </>
));
