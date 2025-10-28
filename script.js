// Run after DOM is loaded
window.addEventListener("DOMContentLoaded", () => {
  const API_BASE = ".";

  // DOM references
  const fileInput = document.getElementById("fileInput");
  const imgCanvas = document.getElementById("imgCanvas");
  const overlayCanvas = document.getElementById("overlayCanvas");
  const ctx = imgCanvas.getContext("2d");
  const overlayCtx = overlayCanvas.getContext("2d");
  const pixelInfo = document.getElementById("pixelInfo");
  const chkR = document.getElementById("chkR");
  const chkG = document.getElementById("chkG");
  const chkB = document.getElementById("chkB");
  const btnSave = document.getElementById("btnSave");
  const saveStatus = document.getElementById("saveStatus");

  const bubbleCtx = document.getElementById("bubbleChart");
  const pieCtx = document.getElementById("pieChart");

  let imageLoaded = false;
  let isDragging = false;
  let selection = null;
  let fileNameForSave = null;

  function clamp(v, min, max) {
    return Math.max(min, Math.min(max, v));
  }

  function clearOverlay() {
    overlayCtx.clearRect(0, 0, overlayCanvas.width, overlayCanvas.height);
  }

  function canvasCoords(e) {
    const r = imgCanvas.getBoundingClientRect();
    const x = clamp((e.clientX - r.left) * (imgCanvas.width / r.width), 0, imgCanvas.width - 1);
    const y = clamp((e.clientY - r.top) * (imgCanvas.height / r.height), 0, imgCanvas.height - 1);
    return { x: Math.round(x), y: Math.round(y) };
  }

  function getPixel(x, y) {
    const d = ctx.getImageData(x, y, 1, 1).data;
    return { r: d[0], g: d[1], b: d[2] };
  }

  function selectionRect() {
    if (!selection) return null;
    return {
      x1: Math.min(selection.x1, selection.x2),
      y1: Math.min(selection.y1, selection.y2),
      x2: Math.max(selection.x1, selection.x2),
      y2: Math.max(selection.y1, selection.y2)
    };
  }

  function drawOverlayRect(x, y, w, h) {
    clearOverlay();
    overlayCtx.lineWidth = 2;
    overlayCtx.strokeStyle = "cyan";
    overlayCtx.fillStyle = "rgba(0,150,255,0.18)";
    overlayCtx.strokeRect(x, y, w, h);
    overlayCtx.fillRect(x, y, w, h);
  }

  // Charts Setup
  const bubbleChart = new Chart(bubbleCtx, {
    type: "bubble",
    data: { datasets: [] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        x: { min: 0 },
        y: { min: 0, max: 255 }
      }
    }
  });

  const pieChart = new Chart(pieCtx, {
    type: "pie",
    data: {
      labels: ["Red", "Green", "Blue"],
      datasets: [{
        data: [0, 0, 0],
        backgroundColor: ["red", "green", "blue"]
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false
    }
  });

  function refreshCharts() {
    const rect = selectionRect();
    if (!rect) return;

    const w = rect.x2 - rect.x1 + 1;
    const h = rect.y2 - rect.y1 + 1;
    const imgData = ctx.getImageData(rect.x1, rect.y1, w, h).data;

    const sums = { R: 0, G: 0, B: 0 };
    const colR = Array(w).fill(0);
    const colG = Array(w).fill(0);
    const colB = Array(w).fill(0);

    for (let x = 0; x < w; x++) {
      let cr = 0, cg = 0, cb = 0;
      for (let y = 0; y < h; y++) {
        const i = (y * w + x) * 4;
        cr += imgData[i];
        cg += imgData[i + 1];
        cb += imgData[i + 2];
      }
      colR[x] = cr / h;
      colG[x] = cg / h;
      colB[x] = cb / h;

      sums.R += cr;
      sums.G += cg;
      sums.B += cb;
    }

    // Update Pie Chart
    pieChart.data.datasets[0].data = [
      chkR.checked ? sums.R : 0,
      chkG.checked ? sums.G : 0,
      chkB.checked ? sums.B : 0
    ];
    pieChart.update();

    // Update Bubble Chart
    bubbleChart.data.datasets = [];

    if (chkR.checked)
      bubbleChart.data.datasets.push({ label: "R", data: colR.map((v, i) => ({ x: i, y: v, r: 5 })), backgroundColor: "red" });

    if (chkG.checked)
      bubbleChart.data.datasets.push({ label: "G", data: colG.map((v, i) => ({ x: i, y: v, r: 5 })), backgroundColor: "green" });

    if (chkB.checked)
      bubbleChart.data.datasets.push({ label: "B", data: colB.map((v, i) => ({ x: i, y: v, r: 5 })), backgroundColor: "blue" });

    bubbleChart.update();
  }

  // Image Upload
  fileInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    fileNameForSave = file.name;
    const reader = new FileReader();

    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        imgCanvas.width = img.naturalWidth;
        imgCanvas.height = img.naturalHeight;
        overlayCanvas.width = imgCanvas.width;
        overlayCanvas.height = imgCanvas.height;

        ctx.drawImage(img, 0, 0);
        imageLoaded = true;
        pixelInfo.textContent = "Image loaded. Click + drag to select an area.";
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  // Mouse Events
  imgCanvas.addEventListener("mousedown", (e) => {
    if (!imageLoaded) return;
    const p = canvasCoords(e);
    isDragging = true;
    selection = { x1: p.x, y1: p.y, x2: p.x, y2: p.y };
  });

  imgCanvas.addEventListener("mousemove", (e) => {
    if (!imageLoaded) return;

    const p = canvasCoords(e);
    const pix = getPixel(p.x, p.y);
    pixelInfo.textContent = `x=${p.x}, y=${p.y} | RGB=(${pix.r},${pix.g},${pix.b})`;

    if (isDragging && selection) {
      selection.x2 = p.x;
      selection.y2 = p.y;
      const rect = selectionRect();
      if (rect) {
        drawOverlayRect(rect.x1, rect.y1, rect.x2 - rect.x1, rect.y2 - rect.y1);
      }
    }
  });

  imgCanvas.addEventListener("mouseup", () => {
    if (!imageLoaded || !isDragging) return;
    isDragging = false;

    const rect = selectionRect();
    if (!rect || rect.x2 <= rect.x1 || rect.y2 <= rect.y1) {
      clearOverlay();
      selection = null;
      btnSave.disabled = true;
      return;
    }

    drawOverlayRect(rect.x1, rect.y1, rect.x2 - rect.x1, rect.y2 - rect.y1);
    refreshCharts();
    btnSave.disabled = false;
    saveStatus.textContent = "";
  });

  [chkR, chkG, chkB].forEach(cb =>
    cb.addEventListener("change", refreshCharts)
  );

  // Save to DB
  btnSave.addEventListener("click", async () => {
    if (!selection) return;

    const rect = selectionRect();
    const payload = new URLSearchParams();
    payload.set("file_name", fileNameForSave);
    payload.set("x", rect.x1);
    payload.set("y", rect.y1);

    const imgData = ctx.getImageData(rect.x1, rect.y1, rect.x2 - rect.x1 + 1, rect.y2 - rect.y1 + 1).data;
    let r = 0, g = 0, b = 0, count = (rect.x2 - rect.x1 + 1) * (rect.y2 - rect.y1 + 1);

    for (let i = 0; i < imgData.length; i += 4) {
      r += imgData[i];
      g += imgData[i + 1];
      b += imgData[i + 2];
    }

    payload.set("R", Math.round(r / count));
    payload.set("G", Math.round(g / count));
    payload.set("B", Math.round(b / count));
    payload.set("T", new Date().toISOString());

    saveStatus.textContent = "Saving…";

    try {
      const API_BASE = ".";
     
    const res = await fetch(`${API_BASE}/save_regions.php`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: payload.toString()
});

      const data = await res.json();
      saveStatus.textContent = data.ok
        ? `Saved (ID: ${data.insert_id})`
        : `Save failed: ${data.error}`;
    } catch (err) {
      saveStatus.textContent = "Failed to save to Database";
      console.error(err);
    }
    
  });

});
