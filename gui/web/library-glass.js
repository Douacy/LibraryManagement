// The supplied Liquid Glass shader bends the existing library photograph.
// The search form still receives clicks and keyboard input.
(() => {
  if (typeof Container !== "function") return;

  const backdrop = new Image();
  let viewportTexture;

  function makeBackdropTexture() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    if (viewportTexture?.width === width && viewportTexture.height === height) return viewportTexture;
    if (!width || !height || !backdrop.naturalWidth) return null;

    const texture = document.createElement("canvas");
    texture.width = width;
    texture.height = height;
    const ctx = texture.getContext("2d");
    if (!ctx) return null;

    // Match the fixed photograph's CSS background-size: cover and center position.
    const scale = Math.max(width / backdrop.naturalWidth, height / backdrop.naturalHeight);
    const photoWidth = backdrop.naturalWidth * scale;
    const photoHeight = backdrop.naturalHeight * scale;
    ctx.drawImage(backdrop, (width - photoWidth) / 2, (height - photoHeight) / 2, photoWidth, photoHeight);
    const tint = ctx.createLinearGradient(0, 0, 0, height);
    tint.addColorStop(0, "rgba(64, 34, 13, 0.30)");
    tint.addColorStop(1, "rgba(29, 13, 5, 0.48)");
    ctx.fillStyle = tint;
    ctx.fillRect(0, 0, width, height);
    viewportTexture = texture;
    return viewportTexture;
  }

  class LibraryGlass extends Container {
    // Surface mounting is done after the base class has initialized its shader state.
    init() {}

    mount(element) {
      this.element = element;
      this.canvas = document.createElement("canvas");
      this.canvas.className = "library-glass-canvas";
      this.canvas.setAttribute("aria-hidden", "true");
      this.setupCanvas();
      if (!this.gl) return;

      const bevel = document.createElement("span");
      bevel.className = "glass-bevel";
      bevel.setAttribute("aria-hidden", "true");
      element.prepend(this.canvas, bevel);
      this.canvas.addEventListener("webglcontextlost", () => {
        element.classList.remove("has-liquid-glass");
      });
      // Keep the readable CSS style if the graphics context goes away.
      this.updateTexture();
    }

    updateTexture() {
      if (this.gl.isContextLost()) return;
      const limit = this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE);
      if (window.innerWidth > limit || window.innerHeight > limit) {
        this.element.classList.remove("has-liquid-glass");
        return;
      }
      const texture = makeBackdropTexture();
      if (!texture) return;

      this.resizeCanvas();
      if (!this.gl_refs.texture) {
        this.setupShader(texture);
      } else {
        const { gl, texture: gpuTexture, textureSizeLoc } = this.gl_refs;
        gl.bindTexture(gl.TEXTURE_2D, gpuTexture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, texture);
        gl.uniform2f(textureSizeLoc, texture.width, texture.height);
        this.render();
      }
      this.element.classList.toggle("has-liquid-glass", Boolean(this.gl_refs.texture));
    }

    resizeCanvas() {
      const width = Math.max(1, this.canvas.clientWidth);
      const height = Math.max(1, this.canvas.clientHeight);
      if (this.canvas.width !== width) this.canvas.width = width;
      if (this.canvas.height !== height) this.canvas.height = height;
      const radius = parseFloat(getComputedStyle(this.element).borderTopLeftRadius);
      this.borderRadius = Math.min(radius || height / 2, height / 2, width / 2);
    }

    startRenderLoop() {
      const { gl, scrollYLoc, containerPositionLoc, resolutionLoc, borderRadiusLoc,
        blurRadiusLoc, edgeIntensityLoc, rimIntensityLoc, cornerBoostLoc, rippleEffectLoc } = this.gl_refs;
      gl.uniform1f(blurRadiusLoc, 2.1);
      gl.uniform1f(edgeIntensityLoc, 0.021);
      gl.uniform1f(rimIntensityLoc, 0.040);
      gl.uniform1f(cornerBoostLoc, 0.008);
      gl.uniform1f(rippleEffectLoc, 0.010);
      // The texture represents the viewport, so on-screen coordinates include scrolling.
      gl.uniform1f(scrollYLoc, 0);

      this.render = () => {
        if (gl.isContextLost()) return;
        this.resizeCanvas();
        const { x, y } = this.getPosition();
        const halfHeight = this.canvas.height / 2;
        if (y + halfHeight < 0 || y - halfHeight > window.innerHeight) return;
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.uniform2f(resolutionLoc, this.canvas.width, this.canvas.height);
        gl.uniform1f(borderRadiusLoc, this.borderRadius);
        gl.uniform2f(containerPositionLoc, x, y);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.drawArrays(gl.TRIANGLES, 0, 6);
      };

      let pendingFrame = 0;
      let textureNeedsUpdate = false;
      const scheduleRender = () => {
        if (pendingFrame) return;
        pendingFrame = requestAnimationFrame(() => {
          pendingFrame = 0;
          if (textureNeedsUpdate) {
            textureNeedsUpdate = false;
            this.updateTexture();
          } else {
            this.render();
          }
        });
      };

      this.render();
      window.addEventListener("scroll", scheduleRender, { passive: true, capture: true });
      window.addEventListener("resize", () => {
        textureNeedsUpdate = true;
        scheduleRender();
      });
      this.element.addEventListener("transitionend", scheduleRender);
      new ResizeObserver(scheduleRender).observe(this.element);
    }
  }

  backdrop.addEventListener("load", () => {
    new LibraryGlass({ tintOpacity: 0.18 }).mount(document.getElementById("search-form"));
  });
  backdrop.src = "/assets/background.jpg";
})();
