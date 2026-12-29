// Shared by the picture and (through timing.json) the soundtrack. "Story" seconds are the original beat sheet;
// REAL seconds are the cut. Every move peaks on a 120 bpm beat.
export const DUR=34;
export const REAL=[[0,1],[2,2.55],[3.5,4.5],[5.5,6.5],[7.5,8.1],[9,11],[12,13],[14,15.5],[16.5,19.5],[20.5,22],[23,25.5],[26.5,30.5],[31.5,34.5]];
export const STORY=[[0,2.1],[3.35,4.9],[6.2,8.3],[9.5,11.5],[12.7,14.3],[15.5,18.9],[20.1,22],[23.3,26],[27.3,30.9],[32.1,34.6],[35.8,39.4],[40.7,46.7],[48,52]];
export const EXTRA=[[17,28],[18.4,29.5],[27.3,42.6]];
export const ANCHORS=[...REAL.flatMap(([a,b],i)=>[[a,STORY[i][0]],[b,STORY[i][1]]]),...EXTRA].sort((p,q)=>p[0]-q[0]);
