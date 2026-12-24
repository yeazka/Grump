'use strict';
window.createDragonGaze = (eyes) => {
  let x = 0, y = 0, targetX = 0, targetY = 0, frame = 0, last = 0;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  function step(now) {
    frame = 0;
    const dt = clamp((now - (last || now - 16.7)) / 1000, .001, .05);
    last = now;
    const blend = 1 - Math.exp(-dt / .05);
    x += (targetX - x) * blend;
    y += (targetY - y) * blend;
    eyes.style.setProperty('--dragon-pupil-x', x.toFixed(3) + 'px');
    eyes.style.setProperty('--dragon-pupil-y', y.toFixed(3) + 'px');
    if (Math.abs(targetX - x) > .001 || Math.abs(targetY - y) > .001) {
      frame = requestAnimationFrame(step);
    } else last = 0;
  }
  return (dx, dy) => {
    targetX = clamp(dx / 120, -1, 1) * 8;
    targetY = clamp(dy / 90, -1, 1) * 2.5;
    if (!frame) frame = requestAnimationFrame(step);
  };
};
