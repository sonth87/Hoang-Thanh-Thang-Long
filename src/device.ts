/** keep in sync with the compact media queries in style.css */
export const compactQuery = window.matchMedia('(max-width: 1100px), (max-height: 520px)');
export const isTouch = window.matchMedia('(pointer: coarse)').matches;
