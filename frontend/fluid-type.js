(function () {
    const hosts = document.querySelectorAll("[data-fluid-type]");

    hosts.forEach(function (host) {
        const canvas = host.querySelector("canvas");
        const context = canvas && canvas.getContext("2d");
        if (!canvas || !context) return;

        const lines = (host.dataset.lines || "").split("|").filter(Boolean);
        const mask = document.createElement("canvas");
        const scene = document.createElement("canvas");
        const trail = document.createElement("canvas");
        const clippedTrail = document.createElement("canvas");
        const maskContext = mask.getContext("2d");
        const sceneContext = scene.getContext("2d");
        const trailContext = trail.getContext("2d");
        const clippedContext = clippedTrail.getContext("2d");
        if (!maskContext || !sceneContext || !trailContext || !clippedContext) return;

        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const pointerSegments = [];
        let width = 0;
        let height = 0;
        let scale = 1;
        let fontSize = 0;
        let visible = true;
        let frameId = 0;
        let lastFrame = 0;
        let startTime = performance.now();
        let previousPointer = null;
        let hasPointer = false;
        let introComplete = false;

        function setCanvasSize(target) {
            target.width = Math.max(1, Math.round(width * scale));
            target.height = Math.max(1, Math.round(height * scale));
            const targetContext = target.getContext("2d");
            targetContext.setTransform(scale, 0, 0, scale, 0, 0);
        }

        function drawText(targetContext, operation) {
            const lineHeight = fontSize * 0.88;
            const firstLineY = height / 2 - (lines.length - 1) * lineHeight / 2;
            targetContext.font = "700 " + fontSize + 'px Inter, "Segoe UI", sans-serif';
            targetContext.textAlign = "center";
            targetContext.textBaseline = "middle";
            targetContext.lineJoin = "round";
            lines.forEach(function (line, index) {
                operation(targetContext, line, width / 2, firstLineY + index * lineHeight);
            });
        }

        function layout() {
            const bounds = host.getBoundingClientRect();
            if (!bounds.width || !bounds.height) return;

            width = bounds.width;
            height = bounds.height;
            scale = Math.min(window.devicePixelRatio || 1, 1.5);
            [canvas, mask, scene, trail, clippedTrail].forEach(setCanvasSize);

            maskContext.clearRect(0, 0, width, height);
            maskContext.fillStyle = "#fff";
            maskContext.font = '700 100px Inter, "Segoe UI", sans-serif';
            const longestLine = Math.max.apply(null, lines.map(function (line) {
                return maskContext.measureText(line).width;
            }));
            fontSize = Math.min(
                (height * 0.88) / Math.max(1, lines.length),
                (width * 0.94 * 100) / Math.max(1, longestLine),
            );
            drawText(maskContext, function (targetContext, line, x, y) {
                targetContext.fillText(line, x, y);
            });

            trailContext.clearRect(0, 0, width, height);
            render(performance.now());
        }

        function drawTrail(from, to, brushWidth) {
            const gradient = trailContext.createLinearGradient(from.x, from.y, to.x, to.y);
            gradient.addColorStop(0, "#287dff");
            gradient.addColorStop(0.48, "#d9fbff");
            gradient.addColorStop(1, "#ff9c62");

            trailContext.save();
            trailContext.lineCap = "round";
            trailContext.lineJoin = "round";
            trailContext.strokeStyle = gradient;
            trailContext.shadowColor = "rgba(89, 205, 255, 0.8)";
            trailContext.shadowBlur = brushWidth * 1.7;
            trailContext.lineWidth = brushWidth;
            trailContext.beginPath();
            trailContext.moveTo(from.x, from.y);
            trailContext.lineTo(to.x, to.y);
            trailContext.stroke();

            trailContext.shadowBlur = 0;
            trailContext.globalAlpha = 0.85;
            trailContext.strokeStyle = "rgba(255, 255, 255, 0.88)";
            trailContext.lineWidth = Math.max(1, brushWidth * 0.12);
            trailContext.beginPath();
            trailContext.moveTo(from.x, from.y);
            trailContext.lineTo(to.x, to.y);
            trailContext.stroke();
            trailContext.restore();
        }

        function render(now) {
            if (!width || !height) return;
            const elapsed = now - startTime;
            const sweepProgress = reducedMotion ? 0.5 : (elapsed % 6200) / 6200;
            const sweepCenter = width * (sweepProgress * 2 - 0.5);
            const sweepWidth = width * 0.78;

            sceneContext.clearRect(0, 0, width, height);
            sceneContext.drawImage(mask, 0, 0, width, height);
            sceneContext.globalCompositeOperation = "source-in";
            const chrome = sceneContext.createLinearGradient(
                sweepCenter - sweepWidth / 2,
                0,
                sweepCenter + sweepWidth / 2,
                0,
            );
            chrome.addColorStop(0, "#101827");
            chrome.addColorStop(0.26, "#24344e");
            chrome.addColorStop(0.43, "#4fbcd2");
            chrome.addColorStop(0.5, "#f5fbff");
            chrome.addColorStop(0.57, "#f5a16c");
            chrome.addColorStop(0.74, "#253149");
            chrome.addColorStop(1, "#101827");
            sceneContext.fillStyle = chrome;
            sceneContext.fillRect(0, 0, width, height);
            sceneContext.globalCompositeOperation = "source-over";

            context.clearRect(0, 0, width, height);
            context.globalAlpha = 0.82;
            context.drawImage(scene, 0, 0, width, height);
            context.globalAlpha = 1;
            context.lineWidth = Math.max(1, fontSize * 0.012);
            context.strokeStyle = "rgba(219, 237, 255, 0.52)";
            drawText(context, function (targetContext, line, x, y) {
                targetContext.strokeText(line, x, y);
            });

            clippedContext.clearRect(0, 0, width, height);
            clippedContext.drawImage(trail, 0, 0, width, height);
            clippedContext.globalCompositeOperation = "destination-in";
            clippedContext.drawImage(mask, 0, 0, width, height);
            clippedContext.globalCompositeOperation = "source-over";
            context.globalCompositeOperation = "screen";
            context.drawImage(clippedTrail, 0, 0, width, height);
            context.globalCompositeOperation = "source-over";
        }

        function requestFrame() {
            if (!reducedMotion && visible && !frameId) {
                frameId = window.requestAnimationFrame(tick);
            }
        }

        function tick(now) {
            frameId = 0;
            const delta = lastFrame ? Math.min(now - lastFrame, 50) : 16;
            lastFrame = now;

            trailContext.save();
            trailContext.globalCompositeOperation = "destination-out";
            trailContext.fillStyle = "rgba(0, 0, 0, " + (1 - Math.exp(-delta / 1100)) + ")";
            trailContext.fillRect(0, 0, width, height);
            trailContext.restore();

            pointerSegments.splice(0).forEach(function (segment) {
                drawTrail(segment.from, segment.to, segment.width);
            });

            const introProgress = (now - startTime - 350) / 1900;
            if (!hasPointer && !introComplete && introProgress >= 0 && introProgress <= 1) {
                const point = {
                    x: width * (0.12 + introProgress * 0.76),
                    y: height * (0.5 + Math.sin(introProgress * Math.PI * 2) * 0.11),
                };
                if (previousPointer) drawTrail(previousPointer, point, fontSize * 0.15);
                previousPointer = point;
            } else if (introProgress > 1) {
                introComplete = true;
                previousPointer = null;
            }

            render(now);
            requestFrame();
        }

        function onPointerMove(event) {
            if (reducedMotion) return;
            const bounds = host.getBoundingClientRect();
            const point = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
            if (previousPointer && hasPointer) {
                const distance = Math.hypot(point.x - previousPointer.x, point.y - previousPointer.y);
                pointerSegments.push({
                    from: previousPointer,
                    to: point,
                    width: Math.min(fontSize * 0.2, Math.max(fontSize * 0.055, distance * 0.22)),
                });
                if (pointerSegments.length > 12) pointerSegments.shift();
            }
            previousPointer = point;
            hasPointer = true;
            requestFrame();
        }

        function onPointerLeave() {
            hasPointer = false;
            previousPointer = null;
        }

        host.addEventListener("pointermove", onPointerMove);
        host.addEventListener("pointerleave", onPointerLeave);
        if ("ResizeObserver" in window) {
            new ResizeObserver(layout).observe(host);
        } else {
            window.addEventListener("resize", layout);
        }
        if ("IntersectionObserver" in window) {
            new IntersectionObserver(function (entries) {
                visible = entries[0].isIntersecting;
                if (visible) requestFrame();
                else if (frameId) {
                    window.cancelAnimationFrame(frameId);
                    frameId = 0;
                }
            }).observe(host);
        }

        layout();
        host.classList.add("is-ready");
        if (!reducedMotion) requestFrame();
        document.fonts.ready.then(layout);
    });
})();
