import React, { useRef, useEffect, useState } from 'react';
import { Camera } from '@mediapipe/camera_utils';
import { SelfieSegmentation } from '@mediapipe/selfie_segmentation';
import { FaceDetection } from '@mediapipe/face_detection';
import './ARBackgroundReplacer.css';

const ARBackgroundReplacer = () => {
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const backgroundCanvasRef = useRef(null);
  const faceCanvasRef = useRef(null);
  const backgroundVideoRef = useRef(null);
  
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedBackground, setSelectedBackground] = useState('blur');
  const [customBackground, setCustomBackground] = useState(null);
  const [customBackgroundType, setCustomBackgroundType] = useState(null); // 'image' or 'video'
  const [faceDetected, setFaceDetected] = useState(false);
  const [faceConfidence, setFaceConfidence] = useState(0);
  const [isSegmentationActive, setIsSegmentationActive] = useState(false);
  const [showFaceDetection, setShowFaceDetection] = useState(true);
  const [edgeBlur, setEdgeBlur] = useState(3); // Edge smoothing amount (0-10) - increased for clearer edges
  const [edgeQuality, setEdgeQuality] = useState('high'); // 'low', 'medium', 'high', 'ultra'
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [peopleCount, setPeopleCount] = useState(0);
  const [backgroundFilter, setBackgroundFilter] = useState('none'); // 'none', 'grayscale', 'sepia', 'vintage', 'cool', 'warm'
  
  const selfieSegmentationRef = useRef(null);
  const faceDetectionRef = useRef(null);
  const cameraRef = useRef(null);
  const showFaceDetectionRef = useRef(showFaceDetection);
  const selectedBackgroundRef = useRef(selectedBackground);
  const customBackgroundTypeRef = useRef(customBackgroundType);
  const edgeBlurRef = useRef(edgeBlur);
  const edgeQualityRef = useRef(edgeQuality);
  const backgroundFilterRef = useRef(backgroundFilter);
  const mediaRecorderRef = useRef(null);
  const recordedChunksRef = useRef([]);
  const recordingIntervalRef = useRef(null);
  const audioStreamRef = useRef(null);

  // Update refs when state changes
  useEffect(() => {
    showFaceDetectionRef.current = showFaceDetection;
  }, [showFaceDetection]);

  useEffect(() => {
    selectedBackgroundRef.current = selectedBackground;
    console.log('selectedBackground updated to:', selectedBackground);
  }, [selectedBackground]);

  useEffect(() => {
    customBackgroundTypeRef.current = customBackgroundType;
  }, [customBackgroundType]);

  useEffect(() => {
    edgeBlurRef.current = edgeBlur;
  }, [edgeBlur]);

  useEffect(() => {
    edgeQualityRef.current = edgeQuality;
  }, [edgeQuality]);

  useEffect(() => {
    backgroundFilterRef.current = backgroundFilter;
  }, [backgroundFilter]);

  // Predefined background colors/patterns
  const backgrounds = {
    blur: { type: 'blur', label: 'Blur' },
    green: { type: 'color', value: '#00FF00', label: 'Green Screen' },
    blue: { type: 'color', value: '#0066FF', label: 'Blue' },
    purple: { type: 'color', value: '#9B59B6', label: 'Purple' },
    gradient: { type: 'gradient', label: 'Gradient' },
    beach: { type: 'image', url: '/assets/backgrounds/beach.jfif', label: 'Beach' },
    city: { type: 'image', url: '/assets/backgrounds/city.jfif', label: 'City' },
    space: { type: 'image', url: '/assets/backgrounds/space.jfif', label: 'Space' },
    custom: { type: 'custom', label: 'Custom' }
  };

  useEffect(() => {
    const initializeMediaPipe = async () => {
      try {
        // Initialize Selfie Segmentation (using local npm package)
        const selfieSegmentation = new SelfieSegmentation({
          locateFile: (file) => {
            return `${process.env.PUBLIC_URL}/mediapipe/selfie_segmentation/${file}`;
          }
        });

        selfieSegmentation.setOptions({
          modelSelection: 1, // 0 or 1. 1 is more accurate but slower
          selfieMode: true,
          effect: 'background',
        });

        selfieSegmentation.onResults(onSegmentationResults);
        selfieSegmentationRef.current = selfieSegmentation;

        // Initialize Face Detection (using local npm package)
        const faceDetection = new FaceDetection({
          locateFile: (file) => {
            return `${process.env.PUBLIC_URL}/mediapipe/face_detection/${file}`;
          }
        });

        faceDetection.setOptions({
          model: 'short',
          minDetectionConfidence: 0.5,
        });

        faceDetection.onResults(onFaceDetectionResults);
        faceDetectionRef.current = faceDetection;

        // Get webcam access
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: 1280, height: 720 },
          audio: false
        });

        const video = videoRef.current;
        video.srcObject = stream;
        
        video.onloadedmetadata = () => {
          video.play();
          
          // Initialize camera for MediaPipe
          const camera = new Camera(video, {
            onFrame: async () => {
              if (selfieSegmentationRef.current && video.readyState === 4) {
                await selfieSegmentationRef.current.send({ image: video });
              }
              if (faceDetectionRef.current && video.readyState === 4) {
                await faceDetectionRef.current.send({ image: video });
              }
            },
            width: 1280,
            height: 720
          });

          camera.start();
          cameraRef.current = camera;
          
          setIsLoading(false);
          setIsSegmentationActive(true);
        };

      } catch (err) {
        console.error('Error initializing:', err);
        setError(`Failed to initialize: ${err.message}`);
        setIsLoading(false);
      }
    };

    initializeMediaPipe();

    // Cleanup
    return () => {
      if (cameraRef.current) {
        cameraRef.current.stop();
      }
      if (videoRef.current && videoRef.current.srcObject) {
        const tracks = videoRef.current.srcObject.getTracks();
        tracks.forEach(track => track.stop());
      }
      // Cleanup background video
      if (backgroundVideoRef.current) {
        backgroundVideoRef.current.pause();
        backgroundVideoRef.current.src = '';
        if (backgroundVideoRef.current.src) {
          URL.revokeObjectURL(backgroundVideoRef.current.src);
        }
      }
    };
  }, []);

  const onFaceDetectionResults = (results) => {
    const canvas = faceCanvasRef.current;
    const ctx = canvas.getContext('2d');
    
    canvas.width = results.image.width;
    canvas.height = results.image.height;
    
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (results.detections && results.detections.length > 0) {
      setFaceDetected(true);
      setPeopleCount(results.detections.length); // Count number of faces/people
      
      // Get confidence from first detection for status display
      const firstDetection = results.detections[0];
      let conf = 0;
      if (firstDetection.score !== undefined) {
        if (Array.isArray(firstDetection.score)) {
          conf = firstDetection.score[0] || 0;
        } else if (typeof firstDetection.score === 'number') {
          conf = firstDetection.score;
        }
      } else {
        conf = 0.95; // Fallback
      }
      setFaceConfidence(Math.round(conf * 100));
      
      // Only draw if face detection overlay is enabled
      if (showFaceDetectionRef.current) {
        // Save context state
        ctx.save();
        
        // Flip horizontally to match selfie mode
        ctx.translate(canvas.width, 0);
        ctx.scale(-1, 1);
        
        // Draw face detection boxes
        results.detections.forEach((detection, index) => {
          // Debug: Log detection object structure (only first detection, only once)
          if (index === 0 && Math.random() < 0.05) { // Log 5% of frames to avoid spam
            console.log('Detection object:', detection);
            console.log('Score:', detection.score);
            console.log('Score type:', typeof detection.score);
          }
          
          const bbox = detection.boundingBox;
          const x = bbox.xCenter * canvas.width - (bbox.width * canvas.width) / 2;
          const y = bbox.yCenter * canvas.height - (bbox.height * canvas.height) / 2;
          const width = bbox.width * canvas.width;
          const height = bbox.height * canvas.height;
          
          // Draw bounding box with thicker, more visible line
          ctx.strokeStyle = '#00FF00';
          ctx.lineWidth = 4;
          ctx.strokeRect(x, y, width, height);
          
          // Draw background for text (for better visibility)
          ctx.fillStyle = 'rgba(0, 0, 0, 0.7)';
          ctx.fillRect(x, y - 30, 120, 25);
          
          // Draw confidence score
          ctx.fillStyle = '#00FF00';
          ctx.font = 'bold 18px Arial';
          ctx.textBaseline = 'top';
          
          // Handle different score formats from MediaPipe
          let confidence = 0;
          
          // Try multiple ways to get the confidence score
          if (detection.score !== undefined) {
            if (Array.isArray(detection.score)) {
              confidence = detection.score[0] || 0;
            } else if (typeof detection.score === 'number') {
              confidence = detection.score;
            }
          } else if (detection.classifications && detection.classifications.length > 0) {
            // Alternative: Check classifications
            confidence = detection.classifications[0].score || 0;
          } else {
            // Fallback: Use a default high confidence if face was detected
            confidence = 0.95;
          }
          
          const confidencePercent = Math.round(confidence * 100);
          
          // Flip text back to be readable
          ctx.save();
          ctx.scale(-1, 1);
          
          // Draw text in the dark background box
          ctx.fillStyle = '#00FF00';
          ctx.fillText(
            `Face: ${confidencePercent}%`,
            -(x + 115),
            y - 25
          );
          ctx.restore();
          
          // Reset text baseline
          ctx.textBaseline = 'alphabetic';

          // Draw keypoints (eyes, nose, etc.)
          if (detection.landmarks) {
            detection.landmarks.forEach(landmark => {
              ctx.fillStyle = '#FF0000';
              ctx.beginPath();
              ctx.arc(
                landmark.x * canvas.width,
                landmark.y * canvas.height,
                3,
                0,
                2 * Math.PI
              );
              ctx.fill();
            });
          }
        });
        
        // Restore context state
        ctx.restore();
      }
    } else {
      setFaceDetected(false);
      setFaceConfidence(0);
      setPeopleCount(0);
    }
  };

  const onSegmentationResults = (results) => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    
    if (!canvas || !ctx || !results.segmentationMask) return;
    
    canvas.width = results.image.width;
    canvas.height = results.image.height;
    
    // Clear everything
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Create a temporary canvas for mask processing
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    
    const quality = edgeQualityRef.current;
    
    // Quality-based settings
    const qualitySettings = {
      low: { contrast: 1.3, brightness: 1.05, threshold: 140, smoothPasses: 0 },
      medium: { contrast: 1.7, brightness: 1.15, threshold: 150, smoothPasses: 1 },
      high: { contrast: 2.0, brightness: 1.2, threshold: 160, smoothPasses: 2 },
      ultra: { contrast: 2.5, brightness: 1.3, threshold: 170, smoothPasses: 3 }
    };
    
    const settings = qualitySettings[quality] || qualitySettings.high;
    
    // Step 1: Enhance mask contrast for clearer edges
    tempCtx.filter = `contrast(${settings.contrast}) brightness(${settings.brightness})`;
    tempCtx.drawImage(results.segmentationMask, 0, 0, canvas.width, canvas.height);
    tempCtx.filter = 'none';
    
    // Step 2: Get image data for pixel-level processing
    let imageData = tempCtx.getImageData(0, 0, canvas.width, canvas.height);
    let data = imageData.data;
    
    // Step 3: Apply quality-based threshold
    for (let i = 0; i < data.length; i += 4) {
      const alpha = data[i + 3];
      // Aggressive thresholding based on quality level
      if (alpha > settings.threshold) {
        data[i + 3] = 255; // Full opacity for person
      } else if (alpha < 70) {
        data[i + 3] = 0; // Full transparency for background
      } else {
        // Transition zone
        const midpoint = (settings.threshold + 70) / 2;
        if (alpha > midpoint) {
          data[i + 3] = 255;
        } else {
          data[i + 3] = 0;
        }
      }
    }
    
    tempCtx.putImageData(imageData, 0, 0);
    
    // Step 4: Multi-pass morphological smoothing based on quality
    for (let pass = 0; pass < settings.smoothPasses; pass++) {
      imageData = tempCtx.getImageData(0, 0, canvas.width, canvas.height);
      data = imageData.data;
      const outputData = new Uint8ClampedArray(data);
      
      // Morphological operation with larger kernel for better smoothing
      const kernelSize = quality === 'ultra' ? 2 : 1;
      
      for (let y = kernelSize; y < canvas.height - kernelSize; y++) {
        for (let x = kernelSize; x < canvas.width - kernelSize; x++) {
          const idx = (y * canvas.width + x) * 4 + 3;
          const currentAlpha = data[idx];
          
          // Only process edge pixels
          if (currentAlpha > 0 && currentAlpha < 255) {
            let sum = 0;
            let count = 0;
            
            // Average with neighbors
            for (let dy = -kernelSize; dy <= kernelSize; dy++) {
              for (let dx = -kernelSize; dx <= kernelSize; dx++) {
                const nIdx = ((y + dy) * canvas.width + (x + dx)) * 4 + 3;
                sum += data[nIdx];
                count++;
              }
            }
            
            outputData[idx] = sum / count;
          }
        }
      }
      
      // Copy output back
      for (let i = 3; i < data.length; i += 4) {
        data[i] = outputData[i];
      }
      
      tempCtx.putImageData(imageData, 0, 0);
    }
    
    // Step 5: Edge feathering for ultra mode
    if (quality === 'ultra') {
      imageData = tempCtx.getImageData(0, 0, canvas.width, canvas.height);
      data = imageData.data;
      
      // Add subtle gradient to edges for natural blending
      for (let y = 1; y < canvas.height - 1; y++) {
        for (let x = 1; x < canvas.width - 1; x++) {
          const idx = (y * canvas.width + x) * 4 + 3;
          const currentAlpha = data[idx];
          
          if (currentAlpha === 255) {
            // Check if this is near an edge
            let isEdge = false;
            for (let dy = -1; dy <= 1; dy++) {
              for (let dx = -1; dx <= 1; dx++) {
                const nIdx = ((y + dy) * canvas.width + (x + dx)) * 4 + 3;
                if (data[nIdx] === 0) {
                  isEdge = true;
                  break;
                }
              }
              if (isEdge) break;
            }
            
            // Apply gentle feathering to edge pixels
            if (isEdge) {
              data[idx] = 240; // Slightly transparent at very edge
            }
          }
        }
      }
      
      tempCtx.putImageData(imageData, 0, 0);
    }
    
    // Step 6: Apply final blur for smooth edges (if enabled)
    const blur = edgeBlurRef.current;
    if (blur > 0) {
      // Create another temp canvas for blur
      const blurCanvas = document.createElement('canvas');
      blurCanvas.width = canvas.width;
      blurCanvas.height = canvas.height;
      const blurCtx = blurCanvas.getContext('2d');
      
      blurCtx.filter = `blur(${blur}px)`;
      blurCtx.drawImage(tempCanvas, 0, 0, canvas.width, canvas.height);
      blurCtx.filter = 'none';
      
      // Copy back to temp canvas
      tempCtx.clearRect(0, 0, canvas.width, canvas.height);
      tempCtx.drawImage(blurCanvas, 0, 0, canvas.width, canvas.height);
    }
    
    // Step 1: Draw the person (full video frame)
    ctx.globalCompositeOperation = 'source-over';
    ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
    
    // Step 2: Apply smoothed mask - keep only person
    ctx.globalCompositeOperation = 'destination-in';
    ctx.drawImage(tempCanvas, 0, 0, canvas.width, canvas.height);
    
    // Step 3: Draw background behind the person
    ctx.globalCompositeOperation = 'destination-over';
    drawBackground(ctx, canvas, results.image);
    
    // Reset composite operation
    ctx.globalCompositeOperation = 'source-over';
  };

  const applyBackgroundFilter = (ctx, canvas) => {
    const filter = backgroundFilterRef.current;
    
    if (filter === 'none') return;
    
    const filterSettings = {
      grayscale: 'grayscale(100%)',
      sepia: 'sepia(100%)',
      vintage: 'sepia(50%) contrast(1.2) brightness(0.9)',
      cool: 'hue-rotate(180deg) saturate(1.3)',
      warm: 'sepia(30%) saturate(1.4) brightness(1.1)',
      dramatic: 'contrast(1.5) saturate(0.8) brightness(0.9)',
    };
    
    if (filterSettings[filter]) {
      ctx.filter = filterSettings[filter];
      // Re-draw current content with filter
      const tempCanvas = document.createElement('canvas');
      tempCanvas.width = canvas.width;
      tempCanvas.height = canvas.height;
      const tempCtx = tempCanvas.getContext('2d');
      tempCtx.drawImage(canvas, 0, 0);
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(tempCanvas, 0, 0);
      ctx.filter = 'none';
    }
  };

  const drawBackground = (ctx, canvas, image) => {
    const currentBg = selectedBackgroundRef.current;
    const bg = backgrounds[currentBg];
    
    if (!bg) {
      console.warn('No background found for:', currentBg);
      return;
    }
    
    // Save context before drawing
    ctx.save();
    
    switch (bg.type) {
      case 'blur':
        // Create blurred background
        ctx.filter = 'blur(20px)';
        ctx.drawImage(image, 0, 0, canvas.width, canvas.height);
        ctx.filter = 'none';
        break;
        
      case 'color':
        ctx.fillStyle = bg.value;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        break;
        
      case 'gradient':
        const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        gradient.addColorStop(0, '#667eea');
        gradient.addColorStop(1, '#764ba2');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        break;
        
      case 'image':
        if (backgroundCanvasRef.current && backgroundCanvasRef.current.width > 0) {
          ctx.drawImage(backgroundCanvasRef.current, 0, 0, canvas.width, canvas.height);
        } else {
          // Fallback to gradient while loading
          const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
          gradient.addColorStop(0, '#667eea');
          gradient.addColorStop(1, '#764ba2');
          ctx.fillStyle = gradient;
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        break;
        
      case 'custom':
        const bgType = customBackgroundTypeRef.current;
        if (bgType === 'video' && backgroundVideoRef.current) {
          // Draw video frame
          const video = backgroundVideoRef.current;
          if (video.readyState >= video.HAVE_CURRENT_DATA) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          } else {
            // Fallback while video is loading
            ctx.fillStyle = '#000000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
        } else if (bgType === 'image' && backgroundCanvasRef.current && backgroundCanvasRef.current.width > 0) {
          // Draw static image
          ctx.drawImage(backgroundCanvasRef.current, 0, 0, canvas.width, canvas.height);
        } else {
          // Pink fallback to make it obvious when custom background isn't loaded
          ctx.fillStyle = '#FF1493';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
        }
        break;
        
      default:
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    
    // Restore context after drawing
    ctx.restore();
    
    // Apply background filter if selected
    applyBackgroundFilter(ctx, canvas);
  };

  const handleBackgroundChange = (bgKey) => {
    console.log('Changing background to:', bgKey, backgrounds[bgKey]);
    setSelectedBackground(bgKey);
    const bg = backgrounds[bgKey];
    
    if (bg && bg.type === 'image') {
      console.log('Loading background image:', bg.url);
      loadBackgroundImage(bg.url);
    }
  };

  const loadBackgroundImage = (url) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = backgroundCanvasRef.current;
      const ctx = canvas.getContext('2d');
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
    };
    img.src = url;
  };

  const handleCustomBackgroundUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    console.log('Reading custom background file:', file.name, file.type, file.size);

    // Handle Image Files
    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        console.log('File read successful, creating image...');
        const img = new Image();
        img.onload = () => {
          const canvas = backgroundCanvasRef.current;
          if (canvas) {
            const ctx = canvas.getContext('2d');
            canvas.width = img.width;
            canvas.height = img.height;
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            ctx.drawImage(img, 0, 0);
            console.log('Custom background image loaded:', img.width, 'x', img.height);
            
            // Verify the canvas has data
            const imageData = ctx.getImageData(0, 0, Math.min(10, canvas.width), Math.min(10, canvas.height));
            console.log('Canvas has image data:', imageData.data.some(v => v !== 0));
            
            setCustomBackground(img);
            setCustomBackgroundType('image');
            setSelectedBackground('custom');
          } else {
            console.error('Background canvas ref is null');
          }
        };
        img.onerror = (error) => {
          console.error('Failed to load custom background image:', error);
        };
        img.src = event.target.result;
      };
      reader.onerror = (error) => {
        console.error('Failed to read file:', error);
      };
      reader.readAsDataURL(file);
    }
    // Handle Video Files
    else if (file.type.startsWith('video/')) {
      const videoURL = URL.createObjectURL(file);
      const video = document.createElement('video');
      
      video.onloadedmetadata = () => {
        console.log('Custom background video loaded:', video.videoWidth, 'x', video.videoHeight, 'Duration:', video.duration);
        backgroundVideoRef.current = video;
        setCustomBackground(video);
        setCustomBackgroundType('video');
        setSelectedBackground('custom');
        
        // Start playing the video
        video.loop = true;
        video.muted = true;
        video.play().catch(err => console.error('Error playing video:', err));
      };
      
      video.onerror = (error) => {
        console.error('Failed to load custom background video:', error);
        URL.revokeObjectURL(videoURL);
      };
      
      video.src = videoURL;
      video.load();
    } else {
      console.warn('Invalid file type. Please upload an image or video file.');
      alert('Please upload an image (JPG, PNG, GIF) or video (MP4, WebM) file.');
    }
  };

  const capturePhoto = () => {
    const canvas = canvasRef.current;
    if (canvas) {
      const link = document.createElement('a');
      link.download = `ar-background-${Date.now()}.png`;
      link.href = canvas.toDataURL();
      link.click();
    }
  };

  const startRecording = async () => {
    const canvas = canvasRef.current;
    if (!canvas) {
      console.error('Canvas not available for recording');
      return;
    }

    try {
      // Get canvas video stream
      const videoStream = canvas.captureStream(30); // 30 FPS
      
      // Get microphone audio stream
      let audioStream;
      try {
        audioStream = await navigator.mediaDevices.getUserMedia({ 
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
          } 
        });
        audioStreamRef.current = audioStream;
        console.log('✅ Audio stream obtained');
      } catch (audioError) {
        console.warn('Could not get audio stream:', audioError);
        console.log('Recording will be video-only');
        audioStream = null;
      }
      
      // Combine video and audio tracks
      const combinedStream = new MediaStream();
      
      // Add video track from canvas
      videoStream.getVideoTracks().forEach(track => {
        combinedStream.addTrack(track);
      });
      
      // Add audio track if available
      if (audioStream) {
        audioStream.getAudioTracks().forEach(track => {
          combinedStream.addTrack(track);
        });
      }
      
      // Always record as WebM (best support), will download as MP4
      const mimeType = MediaRecorder.isTypeSupported('video/webm; codecs=vp9,opus')
        ? 'video/webm; codecs=vp9,opus'
        : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : 'video/mp4';

      console.log('Recording with mime type:', mimeType);
      console.log('Tracks:', combinedStream.getTracks().length, '- Video:', combinedStream.getVideoTracks().length, 'Audio:', combinedStream.getAudioTracks().length);

      const mediaRecorder = new MediaRecorder(combinedStream, {
        mimeType: mimeType,
        videoBitsPerSecond: 2500000, // 2.5 Mbps
        audioBitsPerSecond: 128000, // 128 kbps
      });

      recordedChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          recordedChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const blob = new Blob(recordedChunksRef.current, {
          type: mimeType,
        });

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        const filename = `ar-recording-${Date.now()}.mp4`;
        link.download = filename;
        link.click();

        // Cleanup
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        recordedChunksRef.current = [];
        
        console.log('✅ Recording saved as:', filename);
        console.log('📹 File can be played in VLC, Windows Media Player, and most video players');
        console.log('💡 To convert to true MP4: Use VLC (Media → Convert/Save) or online converter');
      };

      mediaRecorder.start(100); // Collect data every 100ms
      mediaRecorderRef.current = mediaRecorder;
      setIsRecording(true);
      setRecordingTime(0);

      // Start timer
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);

      console.log('Recording started');
    } catch (error) {
      console.error('Error starting recording:', error);
      alert('Failed to start recording. Your browser may not support this feature.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current = null;
      setIsRecording(false);

      // Stop timer
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
        recordingIntervalRef.current = null;
      }

      // Stop and cleanup audio stream
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach(track => track.stop());
        audioStreamRef.current = null;
      }

      console.log('Recording stopped (video + audio)');
    }
  };

  // Cleanup recording on unmount
  useEffect(() => {
    return () => {
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  if (error) {
    return (
      <div className="ar-container error">
        <div className="error-message">
          <h2>Error</h2>
          <p>{error}</p>
          <p>Please make sure you've granted camera permissions.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="ar-container">
      {isLoading && (
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading AR models and initializing camera...</p>
        </div>
      )}
      
      <div className="main-content">
        <div className="video-container">
          <video
            ref={videoRef}
            className="hidden-video"
            playsInline
          />
          <canvas
            ref={canvasRef}
            className="output-canvas"
          />
          <canvas
            ref={faceCanvasRef}
            className="face-overlay-canvas"
          />
          <canvas
            ref={backgroundCanvasRef}
            className="hidden-canvas"
          />
          
          <div className="status-indicators">
            <div className={`status-badge ${isSegmentationActive ? 'active' : ''}`}>
              <span className="status-dot"></span>
              {isSegmentationActive ? 'Live' : 'Inactive'}
            </div>
            <div className={`status-badge ${faceDetected ? 'face-detected' : ''}`}>
              <span className="status-dot"></span>
              {faceDetected ? `Face: ${faceConfidence}%` : 'No Face'}
            </div>
            <div className="status-badge" style={{background: 'rgba(255, 255, 255, 0.9)', color: '#333', fontSize: '12px'}}>
              {peopleCount > 0 ? `${peopleCount} ${peopleCount === 1 ? 'Person' : 'People'}` : 'No People'}
            </div>
            <div className="status-badge" style={{background: 'rgba(255, 255, 255, 0.9)', color: '#333', fontSize: '12px'}}>
              BG: {selectedBackground}
            </div>
            {isRecording && (
              <div className="status-badge recording">
                <span className="status-dot recording-dot"></span>
                REC {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
              </div>
            )}
          </div>
        </div>
        
        <div className="controls">
          <h3>Background Options</h3>
              <div className="background-selector">
            {Object.entries(backgrounds).map(([key, bg]) => (
              bg.type !== 'custom' && (
                <button
                  key={key}
                  className={`bg-option ${selectedBackground === key ? 'active' : ''}`}
                  onClick={() => handleBackgroundChange(key)}
                >
                  {bg.label}
                </button>
              )
            ))}
          </div>
          
          <div className="custom-upload">
            <label htmlFor="custom-bg" className="upload-label">
              Upload Custom Background (Image or Video)
            </label>
            <input
              id="custom-bg"
              type="file"
              accept="image/*,video/*"
              onChange={handleCustomBackgroundUpload}
              className="file-input"
            />
          </div>

          <div className="recording-info">
            <small>💡 Recordings include video + audio and download as .mp4</small>
          </div>
          
          <div className="action-buttons">
            <button onClick={capturePhoto} className="capture-btn">
              📸 Capture Photo
            </button>
            
            {!isRecording ? (
              <button onClick={startRecording} className="record-btn">
                🎥 Start Recording
              </button>
            ) : (
              <button onClick={stopRecording} className="record-btn recording-active">
                ⏹️ Stop Recording ({Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')})
              </button>
            )}
          </div>
          
          <button 
            onClick={() => {
              const newState = !showFaceDetection;
              setShowFaceDetection(newState);
              // Clear the face canvas immediately when hiding
              if (!newState && faceCanvasRef.current) {
                const ctx = faceCanvasRef.current.getContext('2d');
                ctx.clearRect(0, 0, faceCanvasRef.current.width, faceCanvasRef.current.height);
              }
            }} 
            className="toggle-face-btn"
          >
            {showFaceDetection ? '👁️ Hide' : '👁️‍🗨️ Show'} Face Detection
          </button>

          <div className="edge-control">
            <label className="edge-label">
              Background Filters
            </label>
            <div className="filter-selector">
              {['none', 'grayscale', 'sepia', 'vintage', 'cool', 'warm', 'dramatic'].map((filter) => (
                <button
                  key={filter}
                  className={`filter-option ${backgroundFilter === filter ? 'active' : ''}`}
                  onClick={() => setBackgroundFilter(filter)}
                  title={filter.charAt(0).toUpperCase() + filter.slice(1)}
                >
                  {filter === 'none' ? '✖️' : filter === 'grayscale' ? '⚫' : filter === 'sepia' ? '🟤' : filter === 'vintage' ? '📷' : filter === 'cool' ? '❄️' : filter === 'warm' ? '🔥' : '🎭'}
                  <span className="filter-name">{filter.charAt(0).toUpperCase() + filter.slice(1)}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="edge-control">
            <label className="edge-label">
              Edge Quality
            </label>
            <div className="quality-selector">
              {['low', 'medium', 'high', 'ultra'].map((q) => (
                <button
                  key={q}
                  className={`quality-option ${edgeQuality === q ? 'active' : ''}`}
                  onClick={() => setEdgeQuality(q)}
                >
                  {q.charAt(0).toUpperCase() + q.slice(1)}
                  {q === 'high' && <span className="recommended-badge">★</span>}
                </button>
              ))}
            </div>
            <div className="quality-description">
              {edgeQuality === 'low' && '⚡ Fastest - Basic edge detection'}
              {edgeQuality === 'medium' && '⚖️ Balanced - Good quality, fast'}
              {edgeQuality === 'high' && '✨ Recommended - Best quality/speed balance'}
              {edgeQuality === 'ultra' && '🔥 Maximum - Studio quality (slower)'}
            </div>
          </div>

          <div className="edge-control">
            <label htmlFor="edge-blur" className="edge-label">
              Edge Smoothness: {edgeBlur}px
            </label>
            <input
              id="edge-blur"
              type="range"
              min="0"
              max="10"
              step="0.5"
              value={edgeBlur}
              onChange={(e) => setEdgeBlur(parseFloat(e.target.value))}
              className="edge-slider"
            />
            <div className="edge-hints">
              <span>Sharp (0)</span>
              <span>Balanced (3)</span>
              <span>Smooth (10)</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ARBackgroundReplacer;

