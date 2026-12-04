import * as THREE from "https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js";
import { materials } from "./scene-kit.js";

export function makeScratchSheet(damaged = false) {
  const c = document.createElement("canvas");
  c.width = 160;
  c.height = 200;
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#22201d";
  ctx.fillRect(0, 0, 160, 200);
  const grad = ctx.createLinearGradient(0, 0, 160, 200);
  grad.addColorStop(0, "#f27a66");
  grad.addColorStop(0.35, "#f5d052");
  grad.addColorStop(0.7, "#5bc489");
  grad.addColorStop(1, "#5ca0e6");
  ctx.strokeStyle = grad;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(80, 95, 42, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(80 + Math.cos(a) * 48, 95 + Math.sin(a) * 48);
    ctx.lineTo(80 + Math.cos(a) * 66, 95 + Math.sin(a) * 66);
    ctx.stroke();
  }
  if (damaged) {
    ctx.strokeStyle = "#e04838";
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(22, 30);
    ctx.lineTo(138, 172);
    ctx.moveTo(135, 35);
    ctx.lineTo(25, 165);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55 });
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.004, 0.14), [
    materials.creamMat, materials.creamMat, mat, materials.creamMat, materials.creamMat, materials.creamMat
  ]);
  sheet.castShadow = true;
  return sheet;
}
