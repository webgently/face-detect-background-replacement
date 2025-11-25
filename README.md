# AR Background Replacer

Real-time augmented reality application with face detection and AI-powered background replacement using React.js and MediaPipe.

## 🌟 Features

**🎭 Background Replacement**
- AI-powered person segmentation with ultra-clear edges
- Replace background with blur, colors, gradients, images, or videos
- Apply creative filters (Grayscale, Sepia, Vintage, Cool, Warm, Dramatic)

### Core Features:
- ✨ **Real-time Face Detection** - Bounding boxes, confidence scores, facial landmarks
- 👥 **Multiple Person Detection** - Detects and counts all people in frame
- 📸 **Photo Capture** - Take snapshots in any mode
- 🎬 **Video Recording** - Record video + audio and download as MP4
- 🎚️ **Edge Quality Control** - 4 modes (Low/Medium/High★/Ultra)
- 👁️ **Toggle Overlays** - Show/hide face detection
- 📱 **Responsive Design** - Works on all devices
- 🔌 **100% Offline** - Works without internet after installation

---

## 🚀 Quick Start

```bash
# Install dependencies (auto-copies MediaPipe files for offline use)
npm install

# Start development server
npm start
# Opens at http://localhost:3000

# Build for production
npm run build
```

**First time:** Grant camera permissions when prompted. Microphone permission will be requested when you start recording.

---

## 📋 Requirements

- **Browser**: Chrome, Firefox, Edge, or Safari (latest)
- **Webcam**: Built-in or external camera
- **Microphone**: For audio recording (optional - app works without it)
- **Node.js**: v14 or higher
- **Internet**: Only for initial `npm install` (then works 100% offline)

---

## 🎮 How to Use

1. **Choose Background** - Click any preset or upload your own
2. **Apply Filter** (Optional) - Select creative filters for backgrounds
3. **Adjust Edge Quality** - Select Low/Medium/High★/Ultra
4. **Capture/Record** - Take photos or record videos

### Status Indicators:
- 🟢 Live - Camera active
- 🔵 Face: XX% - Detection confidence
- ⚪ X Person(s) - Number of people detected
- ⚪ BG: name - Current background
- 🔴 REC MM:SS - Recording in progress

---

## 🎨 Background Options

### Built-in
- **Blur** - Artistic blur effect
- **Colors** - Green screen, blue, purple (solid colors)
- **Gradient** - Purple gradient
- **Images** - Beach, city, space (in `/public/assets/backgrounds/`)

### Custom
- **Images** - Upload JPG, PNG, GIF
- **Videos** - Upload MP4, WebM, MOV (auto-loops)

### Background Filters (Fully Responsive)
Apply creative filters to any background with mobile-optimized UI:
- **✖️ None** - No filter (original)
- **⚫ Grayscale** - Black and white
- **🟤 Sepia** - Classic brown tone
- **📷 Vintage** - Retro film look
- **❄️ Cool** - Blue/cold tones
- **🔥 Warm** - Orange/warm tones
- **🎭 Dramatic** - High contrast, desaturated

**Works on**: All background types (blur, colors, gradients, images, videos, custom)

---

## 🎚️ Edge Quality Modes

| Mode | Speed | Quality | Use Case |
|------|-------|---------|----------|
| **Low** | ⚡⚡⚡ | ⭐ | Older devices |
| **Medium** | ⚡⚡ | ⭐⭐ | Balanced |
| **High** ★ | ⚡ | ⭐⭐⭐ | Recommended |
| **Ultra** | ⚡ | ⭐⭐⭐⭐ | Professional recordings |

**High (default)** offers the best balance. Use **Ultra** for studio-quality recordings.

---

## 🎬 Recording Videos (with Audio)

1. Click **"🎥 Start Recording"**
2. **Grant microphone permission** when prompted (for audio)
3. Record yourself (timer shows duration)
4. Click **"⏹️ Stop Recording"**
5. Video downloads as `.mp4` automatically

**Output**: 
- **Video**: 30 FPS, 2.5 Mbps (VP9)
- **Audio**: 128 kbps with echo cancellation & noise suppression (Opus)
- **Works in**: VLC, Windows Media Player, QuickTime, all browsers

**Note**: Files are WebM format (VP9 video + Opus audio) with .mp4 extension for compatibility. For true H.264 MP4, convert using VLC (Media → Convert/Save).

---

## 🔧 Technologies

- React.js
- MediaPipe Selfie Segmentation (AI person segmentation - handles multiple people)
- MediaPipe Face Detection (real-time face tracking - detects multiple faces)
- Canvas API (video processing with advanced edge detection and CSS filters)
- MediaRecorder API (video + audio recording)
- getUserMedia API (camera and microphone access)

---

## 🛠️ Customization

### Add Background Images

Edit `src/components/ARBackgroundReplacer.js`:

```javascript
const backgrounds = {
  myBg: {
    type: 'image',
    url: '/assets/backgrounds/my-image.jpg',
    label: 'My Background'
  }
};
```

### Adjust AI Models

```javascript
// Segmentation quality (faster vs more accurate)
selfieSegmentation.setOptions({
  modelSelection: 1, // 0 = faster, 1 = more accurate
});

// Face detection sensitivity
faceDetection.setOptions({
  minDetectionConfidence: 0.5, // 0.0 to 1.0
});
```

### Change Edge Quality Default

```javascript
const [edgeQuality, setEdgeQuality] = useState('high'); // 'low', 'medium', 'high', 'ultra'
```

---

## 🐛 Troubleshooting

### Camera Not Working
- Grant browser permissions in settings
- Ensure no other app is using camera
- Refresh the page
- Use HTTPS in production

### Poor Edge Quality
- Increase **Edge Quality** to High or Ultra
- Ensure good, even lighting
- Adjust **Edge Smoothness** slider (try 3-5px)
- Wear solid-colored clothing

### Performance Issues
- Lower Edge Quality to Medium or Low
- Close other browser tabs
- Use Chrome for best performance
- Ensure good lighting

### Face Percentage Not Showing
- Check if face detection overlay is enabled
- Look at status badge (shows "Face: XX%")
- Check browser console for errors
- Ensure face is clearly visible

---

## 📁 Project Structure

```
ar-background-replacer/
├── public/
│   ├── assets/backgrounds/     # Preset background images
│   ├── mediapipe/              # AI models (auto-generated, offline)
│   └── index.html
├── src/
│   ├── components/
│   │   ├── ARBackgroundReplacer.js
│   │   └── ARBackgroundReplacer.css
│   ├── App.js
│   └── index.js
├── scripts/
│   └── mediapipe-files.js      # Setup script for offline mode
└── package.json
```

---

## 🚢 Deployment

```bash
npm run build
```

Deploy `build/` folder to:
- **Netlify / Vercel** - Drag and drop
- **GitHub Pages** - Upload folder
- **Any static host** - Copy files

**Important**: Use HTTPS for camera access in production!

---

## 📱 Browser Support

| Browser | Support | Video Recording | Notes |
|---------|---------|-----------------|-------|
| Chrome | ✅ Full | ✅ WebM VP9 | Recommended |
| Edge | ✅ Full | ✅ WebM VP9 | Excellent |
| Firefox | ✅ Full | ✅ WebM VP9 | Great |
| Safari | ✅ Full | ✅ MP4 H.264 | Good |

---

## 💡 Tips for Best Results

### Edge Quality
- **Solid backgrounds** → Low/Medium (faster)
- **Complex backgrounds** → High/Ultra (clearer)
- **Recording videos** → Ultra (studio quality)
- **Real-time use** → High (balanced)

### Lighting
- Use even, bright lighting
- Avoid backlighting
- Face the light source
- Minimize shadows

### Performance
- Close unnecessary browser tabs
- Use solid color backgrounds for best performance
- Lower Edge Quality if experiencing lag
- Good lighting improves AI accuracy

---

## 🔌 Offline Mode

✅ **Works 100% offline** after installation!

All MediaPipe AI models (~1.5 MB) are automatically copied to `public/mediapipe/` during `npm install`. No internet connection needed after setup.

**Manual setup** (if needed):
```bash
npm run setup-mediapipe
```

---

## 📜 License

MIT License - Free to use and modify

---

## 🙏 Credits

Built with ❤️ using React.js and MediaPipe by Google AI

---

**Implemented Features:**
- [x] Video recording with background replacement ✅
- [x] Audio recording (microphone support) ✅
- [x] Custom video backgrounds ✅
- [x] Advanced edge detection (4 quality modes) ✅
- [x] Multiple person detection (counts people in frame) ✅
- [x] Background filters and effects (6 filters) ✅

---