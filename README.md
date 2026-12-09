# Hello Doctor! — website mock-up
Static design mock-up (HTML/CSS/JS). Booking form and Messenger panel are demonstrations only; nothing is sent.

The opening is a scroll-driven layered parallax story (`parallax.css`, `parallax.js`). Each scene has a base photo plus
transparent mid and near layers in `img/layers/` (made with Google Nano Banana 3, WebP, desktop + `-m` mobile sizes),
following the approach of Google's `nano-banana-parallax` skill (google-gemini/demolab).
Reduced-motion users get the same scenes as simple stacked full-screen panels.
QA hooks: `?p=0..1`, `?screenshot=1`, `?reducedMotion=1`.
