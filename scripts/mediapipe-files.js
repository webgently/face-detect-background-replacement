const fs = require('fs');
const path = require('path');

// Essential file extensions for MediaPipe to work
const essentialExtensions = ['.js', '.wasm', '.tflite', '.binarypb', '.data'];

// Function to check if file is essential
function isEssentialFile(filename) {
    return essentialExtensions.some(ext => filename.endsWith(ext));
}

// Function to copy directory recursively (only essential files)
function copyDirectorySync(src, dest) {
    // Create destination directory if it doesn't exist
    if (!fs.existsSync(dest)) {
        fs.mkdirSync(dest, {recursive: true});
    }

    // Read all files/folders in source directory
    const entries = fs.readdirSync(src, {withFileTypes: true});

    for (let entry of entries) {
        const srcPath = path.join(src, entry.name);
        const destPath = path.join(dest, entry.name);

        if (entry.isDirectory()) {
            // Recursively copy subdirectory
            copyDirectorySync(srcPath, destPath);
        } else if (isEssentialFile(entry.name)) {
            // Copy only essential files
            fs.copyFileSync(srcPath, destPath);
            console.log(`  ✓ ${entry.name}`);
        }
    }
}

console.log('📦 Copying MediaPipe files for offline use...\n');

try {
    // Copy selfie_segmentation files
    const selfieSegSrc = path.join(__dirname, '..', 'node_modules', '@mediapipe', 'selfie_segmentation');
    const selfieSegDest = path.join(__dirname, '..', 'public', 'mediapipe', 'selfie_segmentation');

    console.log('Copying selfie_segmentation...');
    copyDirectorySync(selfieSegSrc, selfieSegDest);
    console.log('✅ selfie_segmentation copied');

    // Copy face_detection files
    const faceDetSrc = path.join(__dirname, '..', 'node_modules', '@mediapipe', 'face_detection');
    const faceDetDest = path.join(__dirname, '..', 'public', 'mediapipe', 'face_detection');

    console.log('Copying face_detection...');
    copyDirectorySync(faceDetSrc, faceDetDest);
    console.log('✅ face_detection copied');

    // Copy camera_utils files
    const cameraUtilsSrc = path.join(__dirname, '..', 'node_modules', '@mediapipe', 'camera_utils');
    const cameraUtilsDest = path.join(__dirname, '..', 'public', 'mediapipe', 'camera_utils');

    console.log('Copying camera_utils...');
    copyDirectorySync(cameraUtilsSrc, cameraUtilsDest);
    console.log('✅ camera_utils copied');

    console.log('\n✨ All MediaPipe files copied successfully!');
    console.log('📂 Files are now in: public/mediapipe/');
    console.log('\n🚀 You can now run the app offline!');

} catch (error) {
    console.error('❌ Error copying files:', error.message);
    process.exit(1);
}
