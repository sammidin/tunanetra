const video = document.getElementById('webcam');
const canvas = document.getElementById('canvas');
const statusText = document.getElementById('status');
const labelText = document.getElementById('label-text');
const startBtn = document.getElementById('start-btn');

let model = undefined;
let lastSpoken = "";
let lastSpokenTime = 0;

// Kamus Terjemahan Sederhana (Inggris -> Indonesia)
const translateMap = {
    'person': 'Ada orang',
    'bicycle': 'Ada sepeda',
    'car': 'Ada mobil',
    'motorcycle': 'Ada motor',
    'airplane': 'Ada pesawat',
    'bus': 'Ada bus',
    'train': 'Ada kereta',
    'truck': 'Ada truk',
    'boat': 'Ada kapal',
    'traffic light': 'Ada lampu lalu lintas',
    'fire hydrant': 'Ada hidran kebakaran',
    'stop sign': 'Ada tanda stop',
    'parking meter': 'Ada meteran parkir',
    'bench': 'Ada kursi taman',
    'bird': 'Ada burung',
    'cat': 'Ada kucing',
    'dog': 'Ada anjing',
    'horse': 'Ada kuda',
    'sheep': 'Ada domba',
    'cow': 'Ada sapi',
    'elephant': 'Ada gajah',
    'bear': 'Ada beruang',
    'zebra': 'Ada zebra',
    'giraffe': 'Ada jerapah',
    'backpack': 'Ada tas punggung',
    'umbrella': 'Ada payung',
    'handbag': 'Ada tas tangan',
    'tie': 'Ada dasi',
    'suitcase': 'Ada koper',
    'frisbee': 'Ada frisbee',
    'skis': 'Ada ski',
    'snowboard': 'Ada papan salju',
    'sports ball': 'Ada bola',
    'kite': 'Ada layang-layang',
    'baseball bat': 'Ada tongkat bisbol',
    'baseball glove': 'Ada sarung tangan bisbol',
    'skateboard': 'Ada papan luncur',
    'surfboard': 'Ada papan seluncur',
    'tennis racket': 'Ada raket tenis',
    'bottle': 'Ada botol',
    'wine glass': 'Ada gelas anggur',
    'cup': 'Ada cangkir',
    'fork': 'Ada garpu',
    'knife': 'Ada pisau',
    'spoon': 'Ada sendok',
    'bowl': 'Ada mangkuk',
    'banana': 'Ada pisang',
    'apple': 'Ada apel',
    'sandwich': 'Ada sandwich',
    'orange': 'Ada jeruk',
    'broccoli': 'Ada brokoli',
    'carrot': 'Ada wortel',
    'hot dog': 'Ada hot dog',
    'pizza': 'Ada pizza',
    'donut': 'Ada donat',
    'cake': 'Ada kue',
    'chair': 'Ada kursi',
    'couch': 'Ada sofa',
    'potted plant': 'Ada tanaman',
    'bed': 'Ada tempat tidur',
    'dining table': 'Ada meja makan',
    'toilet': 'Ada toilet',
    'tv': 'Ada televisi',
    'laptop': 'Ada laptop',
    'mouse': 'Ada mouse',
    'remote': 'Ada remote',
    'keyboard': 'Ada keyboard',
    'cell phone': 'Ada ponsel',
    'microwave': 'Ada microwave',
    'oven': 'Ada oven',
    'toaster': 'Ada pemanggang roti',
    'sink': 'Ada wastafel',
    'refrigerator': 'Ada kulkas',
    'book': 'Ada buku',
    'clock': 'Ada jam',
    'vase': 'Ada vas bunga',
    'scissors': 'Ada gunting',
    'teddy bear': 'Ada boneka beruang',
    'hair drier': 'Ada pengering rambut',
    'toothbrush': 'Ada sikat gigi'
};

// Fungsi untuk bicara (TTS)
function speak(text) {
    const now = Date.now();
    // Jangan bicara jika kalimatnya sama dan belum lewat 3 detik
    if (text === lastSpoken && (now - lastSpokenTime) < 3000) return;

    window.speechSynthesis.cancel(); // Hentikan suara sebelumnya
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'id-ID';
    utterance.rate = 1.0;

    window.speechSynthesis.speak(utterance);

    lastSpoken = text;
    lastSpokenTime = now;
}

// Tampilkan status loading awal
statusText.innerText = "Sedang mengunduh otak AI (sabar ya, sekitar 10MB)...";
startBtn.disabled = true;

// Load AI Model
cocoSsd.load().then(function (loadedModel) {
    model = loadedModel;
    statusText.innerText = "Kecerdasan Buatan SIAP! Silakan klik tombol di bawah.";
    startBtn.disabled = false;
    startBtn.innerText = "Mulai Deteksi Sekarang";
    console.log("Model loaded successfully");
}).catch(err => {
    console.error("Gagal memuat model:", err);
    statusText.innerText = "Gagal memuat otak AI. Pastikan internet Anda aktif.";
    alert("Gagal memuat model AI. Silakan periksa koneksi internet dan refresh (F5).");
});

// Akses Kamera
async function enableCam() {
    if (!model) {
        alert("Mohon tunggu, AI sedang dalam proses download.");
        return;
    }

    const constraints = {
        video: {
            // Gunakan ideal agar fleksibel antara HP (environment) dan Laptop (any)
            facingMode: { ideal: "environment" }
        }
    };

    try {
        const stream = await navigator.mediaDevices.getUserMedia(constraints);
        video.srcObject = stream;
        video.addEventListener('loadeddata', predictWebcam);
        statusText.innerText = "Kamera Aktif - Mendeteksi...";
        startBtn.style.display = 'none';

        speak("Aplikasi dimulai. Arahkan benda atau orang ke depan kamera.");
    } catch (err) {
        console.error("Gagal akses kamera:", err);
        statusText.innerText = "Gagal mengakses kamera. Pastikan izin diberikan.";
        speak("Gagal mengakses kamera.");
    }
}

startBtn.addEventListener('click', enableCam);

// Fungsi Deteksi Per Frame
async function predictWebcam() {
    const predictions = await model.detect(video);

    // Bersihkan canvas
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Filter: Hanya ambil benda yang tingkat keyakinannya di atas 65% (0.65)
    // Ini membantu mengurangi kesalahan seperti pintu dikira lemari es
    const highConfidencePredictions = predictions.filter(p => p.score > 0.65);

    if (highConfidencePredictions.length > 0) {
        // Ambil objek paling dominan
        const bestMatch = highConfidencePredictions[0];
        const englishName = bestMatch.class;
        const confidenceScore = Math.round(bestMatch.score * 100);
        let indoName = translateMap[englishName] || `Melihat ${englishName}`;

        // Logika Estimasi Jarak khusus untuk ORANG
        if (englishName === 'person') {
            const bboxHeight = bestMatch.bbox[3];
            const videoHeight = video.videoHeight || 480;
            const relativeHeight = bboxHeight / videoHeight;

            if (relativeHeight > 0.7) {
                indoName += ". Jarak sangat dekat, sekitar satu meter";
            } else if (relativeHeight > 0.4) {
                indoName += ". Jarak sedang, sekitar dua sampai tiga meter";
            } else if (relativeHeight > 0.15) {
                indoName += ". Jarak jauh, sekitar lima meter atau lebih";
            } else {
                indoName += ". Jarak sangat jauh";
            }
        }

        // Tampilkan nama dan skor keyakinan (untuk bahan evaluasi koding)
        labelText.innerText = `${indoName} (${confidenceScore}%)`;

        // Aktifkan suara
        speak(indoName);

        // Gambar kotak pembatas
        const displayWidth = canvas.width;
        const displayHeight = canvas.height;
        const scaleX = displayWidth / video.videoWidth;
        const scaleY = displayHeight / video.videoHeight;

        ctx.strokeStyle = '#6366f1';
        ctx.lineWidth = 4;
        ctx.strokeRect(
            bestMatch.bbox[0] * scaleX,
            bestMatch.bbox[1] * scaleY,
            bestMatch.bbox[2] * scaleX,
            bestMatch.bbox[3] * scaleY
        );
    } else {
        labelText.innerText = "Mencari...";
    }

    // Terus panggil fungsi ini untuk frame berikutnya
    window.requestAnimationFrame(predictWebcam);
}
