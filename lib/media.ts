import 'server-only';
import fs from 'fs';
import path from 'path';

/** The field demonstration film lives at /public/media/robotics-demo.mp4 (optional poster .jpg). */
export function demoVideo() {
  const dir = path.join(process.cwd(), 'public', 'media');
  const video = fs.existsSync(path.join(dir, 'robotics-demo.mp4'));
  const poster = fs.existsSync(path.join(dir, 'robotics-demo-poster.jpg'));
  const loop = fs.existsSync(path.join(dir, 'robotics-loop.mp4'));
  return { available: video, loop, poster: video && poster ? '/media/robotics-demo-poster.jpg' : undefined };
}
