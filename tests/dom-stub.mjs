// Canvas mínimo para buildFighter / texturas procedurais rodarem no Node.
if (typeof globalThis.document === 'undefined') {
  const ctx = () => {
    const g = {
      fillStyle: '', strokeStyle: '', lineWidth: 1, globalAlpha: 1, font: '', textAlign: '',
      fillRect() {}, strokeRect() {}, clearRect() {}, beginPath() {}, closePath() {},
      moveTo() {}, lineTo() {}, arc() {}, fill() {}, stroke() {},
      drawImage() {}, save() {}, restore() {}, translate() {}, rotate() {}, scale() {},
      fillText() {}, strokeText() {}, measureText() { return { width: 0 }; },
      createRadialGradient() { return { addColorStop() {} }; },
      createLinearGradient() { return { addColorStop() {} }; },
      putImageData() {}, getImageData() { return { data: new Uint8ClampedArray(4), width: 1, height: 1 }; },
      setTransform() {}, quadraticCurveTo() {}, bezierCurveTo() {}, clip() {},
    };
    return g;
  };
  globalThis.document = {
    createElement(tag) {
      if (tag === 'canvas') return { width: 0, height: 0, getContext: ctx, toDataURL: () => '' };
      return { style: {}, appendChild() {}, setAttribute() {}, };
    },
  };
}
