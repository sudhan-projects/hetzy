# Birthday Friendship Website

## Open in VS Code
1. Extract this ZIP.
2. Open the extracted `forever-birthday-website` folder in VS Code.
3. Open `index.html` in a browser (or use the Live Server extension).

## Add your music playlist
1. Copy your MP3 files into `assets/playlist/`.
2. Open `script.js` and find `CONFIG.playlist`.
3. Add one entry per song, for example:
   `{ title: "Song name", artist: "Artist", src: "assets/playlist/song-one.mp3" }`
4. Save. The visitor only sees the player controls—there are no upload buttons.

## Add her photos and videos
1. Put photos in `assets/memories/photos/`.
2. Put video clips in `assets/memories/videos/`.
3. Add their relative paths to `CONFIG.photos` and `CONFIG.videos` in `script.js`.
   Example: `photos: ["assets/memories/photos/photo1.jpg"]`
   Example: `videos: ["assets/memories/videos/clip1.mp4"]`

## Add your voice recording
1. Copy your audio file into `assets/voice/`.
2. Change `CONFIG.voice` in `script.js` to its path, for example:
   `voice: "assets/voice/voice-message.mp3"`

## Personalise
- Change the name and text in `index.html`.
- Change the letter directly in the Letter section of `index.html`.
- The No button asks her to click Yes; Yes opens the four cards.

## Publish with GitHub Pages
Upload the extracted folder contents to a GitHub repository, then enable Pages in the repository's Settings. Keep the `index.html` file at the repository root.


BIRTHDAY UNIVERSE VISUAL CREDIT
The full-screen Eagle Nebula / Pillars of Creation background is an image from NASA, ESA, and the Hubble Heritage Team (STScI/AURA). Source: https://science.nasa.gov/image-detail/amf-365f1c75-7d33-4ed8-9a7d-d345aedcd320/
The 3D stars are procedurally rendered in Three.js and are artistic visualizations, not individual photographed astronomical stars.
