// Canvas and DOM elements
const canvas = document.getElementById('fireworksCanvas');
const ctx = canvas.getContext('2d');
const uploader = document.getElementById('photoUploader');
const uploadStatus = document.getElementById('uploadStatus');
const clearButton = document.getElementById('clearPhotos');
const autoplayButton = document.getElementById('autoplayToggle');
const recordBtn = document.getElementById('recordBtn');
const timerDisplay = document.getElementById('timer');
const recordStatus = document.getElementById('recordStatus');
const screenShareWarning = document.getElementById('screenShareWarning');
const festivalText = document.getElementById('festivalText');
const musicUploader = document.getElementById('musicUploader');
const musicStatus = document.getElementById('musicStatus');

// Canvas setup
let width = canvas.width = window.innerWidth;
let height = canvas.height = window.innerHeight;

// Application state
let explosions = [];
let uploadedImages = [];
let currentImageIndex = 0;
let autoplayActive = false;
let autoplayInterval = null;
let customMessages = [
    'Happy Diwali 🎆',
    'Festival of Lights ✨',
    'Wishing you Joy 🪔',
    'Happy Celebrations 🎉'
];
let currentCustomMessage = customMessages[0];
let backgroundMusic = null;
let musicFile = null;

// Recording variables
let mediaRecorder = null;
let recordedChunks = [];
let isRecording = false;
let recordingStartTime = 0;
let timerInterval = null;
let recordingStream = null;

// Particle class
class Particle {
    constructor(x, y, radius, color, velocity) {
        this.x = x;
        this.y = y;
        this.radius = radius;
        this.color = color;
        this.velocity = velocity;
        this.lifespan = 150;
        this.gravity = 0.06;
        this.friction = 0.98;
        this.alpha = 1;
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        
        const gradient = ctx.createRadialGradient(this.x, this.y, 0, this.x, this.y, this.radius * 2);
        gradient.addColorStop(0, this.color);
        gradient.addColorStop(0.5, this.color);
        gradient.addColorStop(1, 'transparent');
        
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2, false);
        ctx.fillStyle = gradient;
        ctx.fill();
        ctx.closePath();
        ctx.restore();
    }
}

// Firework explosion class
class FireworkExplosion {
    constructor(x, y, imageToShow) {
        this.x = x;
        this.y = y;
        this.particles = [];
        this.image = imageToShow;
        this.lifespan = 240;
        this.age = 0;
        this.startSize = 60;
        this.maxSize = 400;
        this.currentImageSize = this.startSize;
        this.createParticles();
    }

    createParticles() {
        const particleCount = 1500;
        const diwaliColors = [
            { hue: 30, name: 'gold' },
            { hue: 0, name: 'red' },
            { hue: 45, name: 'orange' },
            { hue: 60, name: 'yellow' }
        ];
        
        const colorScheme = diwaliColors[Math.floor(Math.random() * diwaliColors.length)];
        const baseHue = colorScheme.hue;

        for (let i = 0; i < particleCount; i++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = Math.random() * 10 + 2;
            const velocity = { 
                x: Math.cos(angle) * speed, 
                y: Math.sin(angle) * speed 
            };
            const radius = Math.random() * 3 + 1;
            const hue = baseHue + (Math.random() * 30 - 15);
            const color = `hsl(${hue}, 100%, ${Math.random() * 25 + 55}%)`;
            this.particles.push(new Particle(this.x, this.y, radius, color, velocity));
        }
    }

    update() {
        this.age++;

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.velocity.x *= p.friction;
            p.velocity.y *= p.friction;
            p.velocity.y += p.gravity;
            p.x += p.velocity.x;
            p.y += p.velocity.y;
            p.lifespan -= 1;
            p.alpha = p.lifespan / 150;
            
            if (p.lifespan <= 0) {
                this.particles.splice(i, 1);
            }
        }

        if (this.particles.length > 0) {
            const progress = this.age / this.lifespan;
            let alpha = 1.0;
            const fadeStartProgress = 0.6;
            if (progress > fadeStartProgress) {
                const fadeProgress = (progress - fadeStartProgress) / (1 - fadeStartProgress);
                alpha = 1.0 - fadeProgress;
            }
            ctx.save();
            ctx.globalAlpha = Math.max(0, alpha);
            this.particles.forEach(p => p.draw());
            ctx.restore();
        }

        if (this.image && this.image.complete) {
            const progress = this.age / this.lifespan;
            const sizeProgress = Math.min(1, 1 - Math.pow(1 - progress, 2));
            this.currentImageSize = this.startSize + (this.maxSize - this.startSize) * sizeProgress;
            
            let imageAlpha = 1.0;
            const fadeStartProgress = 0.6;
            if (progress > fadeStartProgress) {
                const fadeProgress = (progress - fadeStartProgress) / (1 - fadeStartProgress);
                imageAlpha = 1.0 - fadeProgress;
            }

            if (imageAlpha > 0) {
                ctx.save();
                ctx.globalAlpha = Math.max(0, imageAlpha);
                
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.currentImageSize / 2, 0, Math.PI * 2);
                ctx.closePath();
                ctx.clip();
                
                ctx.shadowColor = 'rgba(255, 215, 0, 1)';
                ctx.shadowBlur = 30;
                
                ctx.drawImage(this.image, 
                              this.x - this.currentImageSize / 2, 
                              this.y - this.currentImageSize / 2, 
                              this.currentImageSize, 
                              this.currentImageSize);
                ctx.restore();
            }
        }
    }
}

// Festival greeting function
function showFestivalGreeting() {
    festivalText.textContent = currentCustomMessage;
    festivalText.classList.add('show');
    
    setTimeout(() => {
        festivalText.classList.remove('show');
    }, 3000);
}

// Music upload handler
musicUploader.addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (file) {
        musicFile = file;
        const url = URL.createObjectURL(file);
        backgroundMusic = new Audio(url);
        backgroundMusic.loop = true;
        backgroundMusic.volume = 0.5;
        musicStatus.textContent = `✅ Added`;
    }
});

// Custom message setup
const customMessageInput = document.getElementById('customMessage');
const setMessageBtn = document.getElementById('setMessageBtn');
const messagePreview = document.getElementById('messagePreview');

setMessageBtn.addEventListener('click', () => {
    const message = customMessageInput.value.trim();
    if (message) {
        currentCustomMessage = message;
        messagePreview.textContent = `Preview: ${currentCustomMessage}`;
        customMessageInput.value = '';
    }
});

customMessageInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        setMessageBtn.click();
    }
});

customMessageInput.addEventListener('input', (e) => {
    const preview = e.target.value.trim() || customMessages[0];
    messagePreview.textContent = `Preview: ${preview}`;
});

// Photo upload handler
uploader.addEventListener('change', (event) => {
    const files = event.target.files;
    const spaceLeft = 7 - uploadedImages.length;
    
    if (spaceLeft <= 0) {
        uploadStatus.textContent = "7/7 photos - Limit reached!";
        uploader.value = null;
        return;
    }

    const filesToLoadCount = Math.min(files.length, spaceLeft);
    if (filesToLoadCount === 0) {
        uploader.value = null;
        return;
    }

    uploadStatus.textContent = `Loading...`;

    for (let i = 0; i < filesToLoadCount; i++) {
        const file = files[i];
        const reader = new FileReader();

        reader.onload = (e) => {
            const img = new Image();
            img.src = e.target.result;
            
            img.onload = () => {
                const oldLength = uploadedImages.length;
                uploadedImages.push(img);
                uploadStatus.textContent = `${uploadedImages.length}/7`;
                
                if (uploadedImages.length >= 7) {
                    uploadStatus.textContent = `🎉 7/7`;
                }
                
                if (oldLength === 0 && uploadedImages.length === 1) {
                    setTimeout(() => {
                        showFestivalGreeting();
                        setTimeout(() => startAutoplay(), 1000);
                    }, 500);
                }
            };
        };
        reader.readAsDataURL(file);
    }
    uploader.value = null;
});

// Clear photos
clearButton.addEventListener('click', () => {
    uploadedImages = [];
    currentImageIndex = 0;
    uploadStatus.textContent = "0/7";
    uploader.value = null;
    stopAutoplay();
    if (isRecording) stopRecording();
    if (backgroundMusic) {
        backgroundMusic.pause();
        backgroundMusic = null;
    }
    musicFile = null;
    musicStatus.textContent = "None";
});

// Autoplay toggle
autoplayButton.addEventListener('click', () => {
    if (autoplayActive) {
        stopAutoplay();
    } else {
        if (uploadedImages.length === 0) {
            uploadStatus.textContent = "⚠️ Please upload photos first!";
            setTimeout(() => {
                uploadStatus.textContent = "0/7 photos uploaded";
            }, 2000);
        } else {
            startAutoplay();
        }
    }
});

// Recording toggle
recordBtn.addEventListener('click', () => {
    if (isRecording) {
        stopRecording();
    } else {
        if (uploadedImages.length === 0) {
            uploadStatus.textContent = "⚠️ Please upload photos first!";
            setTimeout(() => {
                uploadStatus.textContent = "0/7 photos uploaded";
            }, 2000);
            return;
        }
        startRecording();
    }
});

// Autoplay functions
function startAutoplay() {
    if (autoplayActive) return;
    
    autoplayActive = true;
    autoplayButton.textContent = '⏸️ STOP SHOW';
    autoplayButton.classList.add('active');
    
    if (backgroundMusic && !isRecording) {
        backgroundMusic.play().catch(e => console.log('Music play failed:', e));
    }
    
    launchRandomFirework();
    scheduleNextFirework();
}

function scheduleNextFirework() {
    if (!autoplayActive) return;
    
    autoplayInterval = setTimeout(() => {
        if (autoplayActive) {
            // Wait for current explosion to finish before launching next
            if (explosions.length === 0 || explosions.every(exp => exp.age > exp.lifespan * 0.8)) {
                launchRandomFirework();
            }
            scheduleNextFirework();
        }
    }, 1000);
}

function stopAutoplay() {
    if (!autoplayActive) return;
    
    autoplayActive = false;
    autoplayButton.textContent = '🎆 START SHOW';
    autoplayButton.classList.remove('active');
    
    if (backgroundMusic && !isRecording) {
        backgroundMusic.pause();
    }
    
    if (autoplayInterval) {
        clearTimeout(autoplayInterval);
        autoplayInterval = null;
    }
}

function launchRandomFirework() {
    const margin = 150;
    const x = margin + Math.random() * (width - 2 * margin);
    const y = margin + Math.random() * (height - 2 * margin);
    createExplosionAt(x, y);
}

// Recording functions
function startRecording() {
    try {
        const stream = canvas.captureStream(60);
        recordingStream = stream;

        if (backgroundMusic && musicFile) {
            backgroundMusic.currentTime = 0;
            backgroundMusic.play().catch(e => console.log('Music play failed:', e));
        }

        mediaRecorder = new MediaRecorder(stream, {
            mimeType: 'video/webm',
            videoBitsPerSecond: 8000000
        });

        recordedChunks = [];

        mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
                recordedChunks.push(event.data);
            }
        };

        mediaRecorder.onstop = () => {
            const blob = new Blob(recordedChunks, { type: 'video/webm' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `photo_fireworks_${Date.now()}.webm`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
            recordStatus.textContent = '✅ Video saved to gallery!';
            setTimeout(() => { recordStatus.textContent = ''; }, 3000);
            
            if (recordingStream) {
                recordingStream.getTracks().forEach(track => track.stop());
                recordingStream = null;
            }
        };

        mediaRecorder.start();
        isRecording = true;
        recordingStartTime = Date.now();
        
        recordBtn.textContent = '⏹️ STOP';
        recordBtn.classList.add('recording');
        recordStatus.textContent = '🔴 Recording with music...';
        
        if (!autoplayActive) {
            startAutoplay();
        }
        
        timerInterval = setInterval(updateTimer, 1000);
        
    } catch (error) {
        console.error('Recording error:', error);
        recordStatus.textContent = '❌ Recording error!';
        setTimeout(() => { recordStatus.textContent = ''; }, 2000);
    }
}

function stopRecording() {
    if (!isRecording) return;
    
    try {
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
            mediaRecorder.stop();
        }
    } catch (e) {
        console.error('Error stopping recorder:', e);
    }
    
    isRecording = false;
    recordBtn.textContent = '🎥 RECORD';
    recordBtn.classList.remove('recording');
    
    if (backgroundMusic) {
        backgroundMusic.pause();
    }
    
    if (timerInterval) {
        clearInterval(timerInterval);
        timerInterval = null;
    }
    
    timerDisplay.textContent = '0:00';
}

function updateTimer() {
    if (!isRecording) return;
    const elapsed = Math.floor((Date.now() - recordingStartTime) / 1000);
    const minutes = Math.floor(elapsed / 60);
    const seconds = elapsed % 60;
    timerDisplay.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

// Animation loop
function animate() {
    requestAnimationFrame(animate);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
    ctx.fillRect(0, 0, width, height);

    for (let i = explosions.length - 1; i >= 0; i--) {
        const explosion = explosions[i];
        explosion.update();

        if (explosion.age > explosion.lifespan && explosion.particles.length === 0) {
            explosions.splice(i, 1);
        }
    }
}

function createExplosionAt(x, y) {
    let imageForExplosion = null;
    if (uploadedImages.length > 0) {
        imageForExplosion = uploadedImages[currentImageIndex];
        currentImageIndex = (currentImageIndex + 1) % uploadedImages.length;
    }
    explosions.push(new FireworkExplosion(x, y, imageForExplosion));
}

// Event listeners
canvas.addEventListener('click', (e) => {
    createExplosionAt(e.clientX, e.clientY);
});

canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    const touch = e.touches[0];
    createExplosionAt(touch.clientX, touch.clientY);
});

window.addEventListener('resize', () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
});

// Start animation
animate();