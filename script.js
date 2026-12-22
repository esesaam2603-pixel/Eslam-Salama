const rigCanvas = document.getElementById("rigCanvas");
const photoCanvas = document.getElementById("photoCanvas");
const rigCtx = rigCanvas.getContext("2d");
const photoCtx = photoCanvas.getContext("2d");

const uploadInput = document.getElementById("uploadInput");
const toggleOverlayBtn = document.getElementById("toggleOverlayBtn");
const autoAnimBtn = document.getElementById("autoAnimBtn");
const resetBtn = document.getElementById("resetBtn");

const mouthSlider = document.getElementById("mouthSlider");
const browSlider = document.getElementById("browSlider");
const tiltSlider = document.getElementById("tiltSlider");
const eyeSlider = document.getElementById("eyeSlider");

const mouthVal = document.getElementById("mouthVal");
const browVal = document.getElementById("browVal");
const tiltVal = document.getElementById("tiltVal");
const eyeVal = document.getElementById("eyeVal");

const state = {
  mouth: 0,
  brow: 0,
  tilt: 0,
  eye: 0,
  showOverlay: true,
  autoAnim: false,
  time: 0,
  image: null,
};

function resizeCanvases() {
  [rigCanvas, photoCanvas].forEach((canvas) => {
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * devicePixelRatio;
    canvas.height = rect.height * devicePixelRatio;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0);
  });
}

window.addEventListener("resize", resizeCanvases);
resizeCanvases();

// رفع الصورة من الجهاز
uploadInput.addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const img = new Image();
  img.onload = () => {
    state.image = img;
  };
  img.src = URL.createObjectURL(file);
});

toggleOverlayBtn.addEventListener("click", () => {
  state.showOverlay = !state.showOverlay;
});

autoAnimBtn.addEventListener("click", () => {
  state.autoAnim = !state.autoAnim;
  autoAnimBtn.classList.toggle("active", state.autoAnim);
  autoAnimBtn.textContent = state.autoAnim ? "إيقاف الأنيميشن" : "تشغيل الأنيميشن";
});

resetBtn.addEventListener("click", () => {
  state.mouth = 0;
  state.brow = 0;
  state.tilt = 0;
  state.eye = 0;
  state.autoAnim = false;
  autoAnimBtn.classList.remove("active");
  autoAnimBtn.textContent = "تشغيل الأنيميشن";
  syncSliders();
});

function syncSliders() {
  mouthSlider.value = Math.round(state.mouth);
  browSlider.value = Math.round(state.brow);
  tiltSlider.value = Math.round(state.tilt);
  eyeSlider.value = Math.round(state.eye);
  mouthVal.textContent = Math.round(state.mouth);
  browVal.textContent = Math.round(state.brow);
  tiltVal.textContent = Math.round(state.tilt);
  eyeVal.textContent = Math.round(state.eye);
}

mouthSlider.addEventListener("input", () => {
  state.mouth = Number(mouthSlider.value);
  mouthVal.textContent = state.mouth;
});
browSlider.addEventListener("input", () => {
  state.brow = Number(browSlider.value);
  browVal.textContent = state.brow;
});
tiltSlider.addEventListener("input", () => {
  state.tilt = Number(tiltSlider.value);
  tiltVal.textContent = state.tilt;
});
eyeSlider.addEventListener("input", () => {
  state.eye = Number(eyeSlider.value);
  eyeVal.textContent = state.eye;
});

// رسم خطوط التوجيه (الخط الأحمر + الخط المتقطع + الحلقة)
function drawGuides(ctx, w, h, mouthOffset, tiltRad) {
  const cx = w / 2;
  const cy = h / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);

  // الحلقة البيضاء حول الرأس
  ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(0, -h * 0.24, w * 0.24, h * 0.055, -0.05, 0, Math.PI * 2);
  ctx.stroke();

  // الخط الأحمر الأفقي على مستوى الفم
  const mouthY = h * 0.14 + mouthOffset * 0.12;
  ctx.strokeStyle = "#ef4444";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-w * 0.42, mouthY);
  ctx.lineTo(w * 0.42, mouthY);
  ctx.stroke();

  // الخط الأبيض المتقطع المائل للفك
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-w * 0.02, mouthY + 2);
  ctx.lineTo(w * 0.35, mouthY - h * 0.22);
  ctx.stroke();
  ctx.setLineDash([]);

  // نقاط التحكم (Rig Points)
  const points = [
    [-w * 0.09, -h * 0.08],
    [w * 0.09, -h * 0.08],
    [0, h * 0.02],
    [-w * 0.1, mouthY],
    [w * 0.1, mouthY],
    [0, mouthY + h * 0.14],
  ];
  points.forEach(([x, y]) => {
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#ef4444";
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

// رسم المجسم الرمادي الشبكي 3D في النصف العلوي
function drawRigHead() {
  const w = rigCanvas.width / devicePixelRatio;
  const h = rigCanvas.height / devicePixelRatio;
  const ctx = rigCtx;

  ctx.clearRect(0, 0, w, h);

  // خلفية رمادية ناعمة
  const bg = ctx.createRadialGradient(w / 2, h / 2, 20, w / 2, h / 2, Math.max(w, h) * 0.65);
  bg.addColorStop(0, "#3a3f4a");
  bg.addColorStop(1, "#181b21");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const cx = w / 2;
  const cy = h / 2;
  const rx = Math.min(w, h) * 0.27;
  const ry = Math.min(w, h) * 0.38;
  const tiltRad = (state.tilt * Math.PI) / 180;
  const mouthOpen = (state.mouth / 100) * (ry * 0.2);
  const browShift = (state.brow / 100) * (ry * 0.08);
  const eyeSquint = (state.eye / 100) * 0.7;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(tiltRad);

  // شكل الرأس الأساسي (Clay)
  ctx.fillStyle = "#7c828c";
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  // خطوط الشبكة (Wireframe)
  ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
  ctx.lineWidth = 1;
  for (let i = -3; i <= 3; i++) {
    ctx.beginPath();
    ctx.ellipse(0, 0, rx * (Math.abs(i) / 3.5 + 0.12), ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let j = -3; j <= 3; j++) {
    const y = (j / 3.5) * ry;
    const widthAtY = rx * Math.sqrt(Math.max(0, 1 - (y / ry) ** 2));
    ctx.beginPath();
    ctx.moveTo(-widthAtY, y);
    ctx.quadraticCurveTo(0, y + 10, widthAtY, y);
    ctx.stroke();
  }

  // الحواجب
  ctx.strokeStyle = "#1f242d";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(-rx * 0.52, -ry * 0.26 - browShift);
  ctx.lineTo(-rx * 0.15, -ry * 0.22 + browShift * 0.6);
  ctx.moveTo(rx * 0.15, -ry * 0.22 + browShift * 0.6);
  ctx.lineTo(rx * 0.52, -ry * 0.26 - browShift);
  ctx.stroke();

  // العيون
  const eyeH = Math.max(2, ry * 0.08 * (1 - eyeSquint));
  ctx.fillStyle = "#e5e7eb";
  ctx.beginPath();
  ctx.ellipse(-rx * 0.34, -ry * 0.1, rx * 0.15, eyeH, 0, 0, Math.PI * 2);
  ctx.ellipse(rx * 0.34, -ry * 0.1, rx * 0.15, eyeH, 0, 0, Math.PI * 2);
  ctx.fill();

  // الفم والأسنان (التكشيرة)
  ctx.fillStyle = "#2b2f36";
  ctx.beginPath();
  ctx.roundRect(-rx * 0.32, ry * 0.24, rx * 0.64, ry * 0.12 + mouthOpen, 10);
  ctx.fill();

  if (state.mouth > 8) {
    ctx.fillStyle = "#f1f5f9";
    ctx.fillRect(-rx * 0.26, ry * 0.26, rx * 0.52, Math.min(mouthOpen * 0.55 + 5, 16));
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1;
    for (let t = -2; t <= 2; t++) {
      ctx.beginPath();
      ctx.moveTo(t * rx * 0.08, ry * 0.26);
      ctx.lineTo(t * rx * 0.08, ry * 0.26 + Math.min(mouthOpen * 0.55 + 5, 16));
      ctx.stroke();
    }
  }

  ctx.restore();

  if (state.showOverlay) {
    drawGuides(ctx, w, h, mouthOpen, tiltRad);
  }
}

// رسم الصورة المرفوعة في النصف السفلي مع تشويه خفيف متزامن
function drawPhotoPanel() {
  const w = photoCanvas.width / devicePixelRatio;
  const h = photoCanvas.height / devicePixelRatio;
  const ctx = photoCtx;

  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#11141b";
  ctx.fillRect(0, 0, w, h);

  const tiltRad = (state.tilt * Math.PI) / 180;
  const mouthOpen = (state.mouth / 100) * 35;

  if (state.image) {
    const img = state.image;
    const scale = Math.min(w / img.width, h / img.height);
    const drawW = img.width * scale;
    const drawH = img.height * scale;

    ctx.save();
    ctx.translate(w / 2, h / 2);
    ctx.rotate(tiltRad);
    // تشويه خفيف في العرض/الطول عند التكشيرة
    const stretchX = 1 + (state.mouth / 100) * 0.05;
    const stretchY = 1 - (state.eye / 100) * 0.04;
    ctx.scale(stretchX, stretchY);
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();
  } else {
    ctx.fillStyle = "#64748b";
    ctx.font = "15px system-ui";
    ctx.textAlign = "center";
    ctx.fillText("ارفع أي صورة من زر (رفع صورة) فوق عشان تبدأ", w / 2, h / 2);
  }

  if (state.showOverlay) {
    drawGuides(ctx, w, h, mouthOpen, tiltRad);
  }
}

// حلقة الأنيميشن الرئيسية
function animate() {
  if (state.autoAnim) {
    state.time += 0.05;
    state.mouth = ((Math.sin(state.time) + 1) / 2) * 100;
    state.brow = Math.sin(state.time * 0.8) * 70;
    state.tilt = Math.sin(state.time * 0.5) * 10;
    state.eye = ((Math.sin(state.time * 1.2) + 1) / 2) * 60;
    syncSliders();
  }

  drawRigHead();
  drawPhotoPanel();
  requestAnimationFrame(animate);
}

animate();
