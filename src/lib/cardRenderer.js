/**
 * NEWSphere News Photo Card & Quote Card Renderer
 * Portrait HD Canvas: 1080 x 1300 (1080 x 1420 with optional 1080 x 120 custom ad banner).
 */
import { convertUnicodeToBijoy } from "@/lib/bijoyConverter";
import { getFontSpec } from "@/lib/banglaFonts";

export const CARD_WIDTH = 1080;
export const CARD_HEIGHT_NO_AD = 1300;
export const CARD_HEIGHT = 1420;

export function getInsetCircleGeometry(state) {
  const r = Math.max(95, Math.min(200, Number(state?.insetSize) || 158));
  const cx = state?.insetPosition === "right" ? CARD_WIDTH - 282 : 282;
  const cy = 720;
  return { cx, cy, r };
}

function hexToRgba(hex, opacityPct) {
  const raw = String(hex || "").trim().replace(/^#/, "");
  let r = 0;
  let g = 0;
  let b = 0;
  if (/^[0-9a-fA-F]{6}$/.test(raw)) {
    r = parseInt(raw.slice(0, 2), 16);
    g = parseInt(raw.slice(2, 4), 16);
    b = parseInt(raw.slice(4, 6), 16);
  } else if (/^[0-9a-fA-F]{3}$/.test(raw)) {
    r = parseInt(raw[0] + raw[0], 16);
    g = parseInt(raw[1] + raw[1], 16);
    b = parseInt(raw[2] + raw[2], 16);
  }
  const alpha = Math.max(0, Math.min(1, Number(opacityPct ?? 55) / 100));
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(2)})`;
}

function applyHeadlineShadow(ctx, state) {
  if (state.headlineShadowEnabled === false) {
    ctx.shadowColor = "transparent";
    ctx.shadowBlur = 0;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 0;
    return;
  }
  ctx.shadowColor = hexToRgba(
    state.headlineShadowColor || "#000000",
    state.headlineShadowOpacity ?? 55
  );
  ctx.shadowBlur = Math.max(0, Math.min(35, Number(state.headlineShadowBlur ?? 8)));
  ctx.shadowOffsetX = Math.max(-20, Math.min(20, Number(state.headlineShadowOffsetX ?? 0)));
  ctx.shadowOffsetY = Math.max(-20, Math.min(20, Number(state.headlineShadowOffsetY ?? 3)));
}

function roundedRectPath(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function leftFlushPillPath(ctx, y, w, h) {
  const r = h / 2;
  ctx.beginPath();
  ctx.moveTo(0, y);
  ctx.lineTo(w - r, y);
  ctx.arc(w - r, y + r, r, -Math.PI / 2, Math.PI / 2);
  ctx.lineTo(0, y + h);
  ctx.closePath();
}

function rightFlushPillPath(ctx, y, w, h) {
  const r = h / 2;
  const x = CARD_WIDTH - w;
  ctx.beginPath();
  ctx.moveTo(CARD_WIDTH, y);
  ctx.lineTo(x + r, y);
  ctx.arc(x + r, y + r, r, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(CARD_WIDTH, y + h);
  ctx.closePath();
}

function resolveFontAndText(rawText, fontKey, sutonnyInstalled) {
  const text = String(rawText || "");
  if (fontKey === "SutonnyMJ") {
    if (sutonnyInstalled) {
      return {
        text: convertUnicodeToBijoy(text),
        fontFamily: '"SutonnyMJ", "Noto Sans Bengali", sans-serif',
        headlineWeight: 700,
        subWeight: 700,
        dateWeight: 700,
        urlWeight: 400,
        usedFallback: false,
      };
    }
    return {
      text,
      fontFamily: '"Noto Sans Bengali", "Hind Siliguri", sans-serif',
      headlineWeight: 800,
      subWeight: 700,
      dateWeight: 700,
      urlWeight: 600,
      usedFallback: true,
    };
  }

  const spec = getFontSpec(fontKey);
  return {
    text,
    fontFamily: spec.cssFamily,
    headlineWeight: spec.headlineWeight,
    subWeight: spec.subWeight,
    dateWeight: spec.dateWeight,
    urlWeight: spec.urlWeight,
    usedFallback: false,
  };
}

/**
 * Wrap multiline text supporting *highlighted phrase* spans while preserving
 * exact whitespace boundaries so punctuation attached to *word*” stays flush.
 */
function wrapStyledLines(ctx, rawText, maxWidth, defaultColor, highlightColor, twoToneEnabled) {
  const paragraphs = String(rawText || "").split(/\r?\n/);
  const lines = [];

  for (const para of paragraphs) {
    const trimmed = para.trim();
    if (!trimmed) continue;

    // Split paragraph into word groups separated by whitespace, keeping inline *...* markers per word group
    const wordGroups = [];
    const segments = [];
    const regex = /\*([^*]+)\*/g;
    let lastIdx = 0;
    let match;
    let hasExplicitAsterisks = false;

    while ((match = regex.exec(trimmed)) !== null) {
      hasExplicitAsterisks = true;
      if (match.index > lastIdx) {
        segments.push({ text: trimmed.slice(lastIdx, match.index), explicitHighlight: false });
      }
      segments.push({ text: match[1], explicitHighlight: true });
      lastIdx = regex.lastIndex;
    }
    if (lastIdx < trimmed.length) {
      segments.push({ text: trimmed.slice(lastIdx), explicitHighlight: false });
    }

    // Build atomic word clusters (each cluster is array of { text, explicitHighlight } joined without spaces)
    let currentCluster = [];
    const flushCluster = () => {
      if (currentCluster.length > 0) {
        wordGroups.push(currentCluster);
        currentCluster = [];
      }
    };

    for (const seg of segments) {
      const parts = seg.text.split(/(\s+)/);
      for (const part of parts) {
        if (!part) continue;
        if (/^\s+$/.test(part)) {
          flushCluster();
        } else {
          currentCluster.push({ text: part, explicitHighlight: seg.explicitHighlight });
        }
      }
    }
    flushCluster();

    let currentLineGroups = [];
    for (const group of wordGroups) {
      const candidateText = currentLineGroups
        .concat([group])
        .map((g) => g.map((p) => p.text).join(""))
        .join(" ");

      if (currentLineGroups.length > 0 && ctx.measureText(candidateText).width > maxWidth) {
        lines.push({ groups: currentLineGroups, hasExplicitAsterisks });
        currentLineGroups = [group];
      } else {
        currentLineGroups.push(group);
      }
    }
    if (currentLineGroups.length > 0) {
      lines.push({ groups: currentLineGroups, hasExplicitAsterisks });
    }
  }

  const totalLines = lines.length;
  const anyExplicit = lines.some((l) => l.hasExplicitAsterisks);
  const splitStartLine = totalLines >= 2 ? Math.ceil(totalLines / 2) : totalLines;

  return lines.map((line, lineIdx) => {
    const autoHighlightLine = twoToneEnabled && !anyExplicit && lineIdx >= splitStartLine;
    return line.groups.map((group) =>
      group.map((part) => ({
        text: part.text,
        color: part.explicitHighlight || autoHighlightLine ? highlightColor : defaultColor,
      }))
    );
  });
}

function drawEmptyMainPhotoPlaceholder(ctx, boxX, boxY, boxW, boxH) {
  const grad = ctx.createLinearGradient(0, boxY, 0, boxY + boxH);
  grad.addColorStop(0.0, "#131c2e");
  grad.addColorStop(1.0, "#090d16");
  ctx.fillStyle = grad;
  ctx.fillRect(boxX, boxY, boxW, boxH);

  const cx = boxX + boxW / 2;
  const cy = 320;
  const iconW = 136;
  const iconH = 98;
  const ix = cx - iconW / 2;
  const iy = cy - iconH / 2 - 18;

  ctx.save();
  ctx.strokeStyle = "rgba(148, 163, 184, 0.42)";
  ctx.fillStyle = "rgba(148, 163, 184, 0.42)";
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  roundedRectPath(ctx, ix, iy, iconW, iconH, 14);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(ix + iconW * 0.72, iy + iconH * 0.32, 11, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(ix + iconW * 0.14, iy + iconH * 0.82);
  ctx.lineTo(ix + iconW * 0.40, iy + iconH * 0.44);
  ctx.lineTo(ix + iconW * 0.58, iy + iconH * 0.65);
  ctx.lineTo(ix + iconW * 0.72, iy + iconH * 0.50);
  ctx.lineTo(ix + iconW * 0.86, iy + iconH * 0.82);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(226, 232, 240, 0.55)";
  ctx.font = '600 28px "Hind Siliguri", "Noto Sans Bengali", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillText("মূল ব্যাকগ্রাউন্ড ছবি আপলোড করুন", cx, iy + iconH + 22);
  ctx.restore();
}

function drawEmptyCirclePlaceholder(ctx, cx, cy, r) {
  const grad = ctx.createRadialGradient(cx, cy - r * 0.25, r * 0.1, cx, cy, r);
  grad.addColorStop(0.0, "#1e293b");
  grad.addColorStop(1.0, "#0f172a");
  ctx.fillStyle = grad;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  ctx.save();
  ctx.fillStyle = "rgba(148, 163, 184, 0.42)";
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.22, r * 0.22, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy + r * 0.55, r * 0.48, Math.PI * 1.08, Math.PI * 1.92);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "rgba(241, 245, 249, 0.75)";
  ctx.font = '600 22px "Hind Siliguri", "Noto Sans Bengali", sans-serif';
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("গোল ছবি", cx, cy + r * 0.42);
  ctx.restore();
}

function drawCoverImage(ctx, img, boxX, boxY, boxW, boxH, zoomPct, offsetX, offsetY, fitMode = "cover") {
  if (!img || !img.complete || img.naturalWidth === 0) {
    return false;
  }
  const iw = img.naturalWidth;
  const ih = img.naturalHeight;

  if (fitMode === "contain") {
    const pad = 30;
    const bgScale = Math.max((boxW + pad * 2) / iw, (boxH + pad * 2) / ih);
    const bgW = iw * bgScale;
    const bgH = ih * bgScale;
    const bgX = boxX - pad + ((boxW + pad * 2) - bgW) / 2;
    const bgY = boxY - pad + ((boxH + pad * 2) - bgH) / 2;

    ctx.save();
    ctx.filter = "blur(22px)";
    ctx.drawImage(img, bgX, bgY, bgW, bgH);
    ctx.restore();

    ctx.fillStyle = "rgba(15, 23, 42, 0.14)";
    ctx.fillRect(boxX, boxY, boxW, boxH);
  }

  const baseScale =
    fitMode === "cover"
      ? Math.max(boxW / iw, boxH / ih)
      : Math.min(boxW / iw, boxH / ih);
  const scale = baseScale * (zoomPct / 100);
  const drawW = iw * scale;
  const drawH = ih * scale;
  const dx = boxX + (boxW - drawW) / 2 + offsetX;
  const dy = boxY + (boxH - drawH) / 2 + offsetY;
  ctx.drawImage(img, dx, dy, drawW, drawH);
  return true;
}

function drawBottomBlackFade(ctx, state) {
  const strength = Math.max(0, Math.min(100, Number(state.fadeStrength ?? 65)));
  const ratio = strength / 65;

  const startY = Math.max(320, Math.min(760, Math.round(480 - (strength - 65) * 2.2)));
  const fadeEndY = 965;
  const span = Math.max(120, fadeEndY - startY);

  const stop1 = Math.min(0.95, Math.max(0.15, (680 - startY) / span));
  const stop2 = Math.min(0.97, Math.max(stop1 + 0.08, (820 - startY) / span));
  const stop3 = Math.min(0.99, Math.max(stop2 + 0.05, (930 - startY) / span));

  const alpha1 = strength === 0 ? 0.05 : Math.min(0.60, Math.max(0.08, 0.28 * ratio));
  const alpha2 = strength === 0 ? 0.35 : Math.min(0.94, Math.max(0.40, 0.76 * (0.72 + 0.28 * ratio)));

  const grad = ctx.createLinearGradient(0, startY, 0, fadeEndY);
  grad.addColorStop(0.0, "rgba(0, 0, 0, 0.0)");
  grad.addColorStop(stop1, `rgba(0, 0, 0, ${alpha1.toFixed(2)})`);
  grad.addColorStop(stop2, `rgba(0, 0, 0, ${alpha2.toFixed(2)})`);
  grad.addColorStop(stop3, "rgba(0, 0, 0, 0.97)");
  grad.addColorStop(1.0, "rgba(0, 0, 0, 1.0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, startY, CARD_WIDTH, fadeEndY - startY);

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, fadeEndY - 1, CARD_WIDTH, CARD_HEIGHT_NO_AD - fadeEndY + 1);
}

function drawBrandLogo(ctx, state, assets) {
  if (state.showLogo === false) return;

  const style = state.logoStyle || "tab";
  const lightImg = assets.brandLogoLight;
  const darkImg = assets.brandLogo;
  const logoImg =
    style === "light"
      ? lightImg && lightImg.complete && lightImg.naturalWidth > 0
        ? lightImg
        : darkImg
      : darkImg && darkImg.complete && darkImg.naturalWidth > 0
      ? darkImg
      : lightImg;

  if (!logoImg || !logoImg.complete || logoImg.naturalWidth === 0) return;

  const logoW = Math.max(150, Math.min(360, Number(state.logoSize) || 305));
  const logoH = Math.round(logoW * (logoImg.naturalHeight / logoImg.naturalWidth));

  ctx.save();
  if (style === "tab") {
    const tabY = 38;
    const leftPad = 40;
    const rightPad = 46;
    const padY = 17;
    const boxW = logoW + leftPad + rightPad;
    const boxH = logoH + padY * 2;

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.26)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = "#FFFFFF";
    leftFlushPillPath(ctx, tabY, boxW, boxH);
    ctx.fill();
    ctx.restore();

    ctx.drawImage(logoImg, leftPad, tabY + padY, logoW, logoH);
  } else if (style === "dark") {
    const logoX = 34;
    const logoY = 40;
    const cx = logoX + logoW / 2;
    const cy = logoY + logoH / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(1.55, 0.72);
    const glowR = logoW * 0.56;
    const glow = ctx.createRadialGradient(0, 0, glowR * 0.14, 0, 0, glowR);
    glow.addColorStop(0.0, "rgba(255, 255, 255, 0.92)");
    glow.addColorStop(0.65, "rgba(255, 255, 255, 0.52)");
    glow.addColorStop(1.0, "rgba(255, 255, 255, 0.0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, glowR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.drawImage(logoImg, logoX, logoY, logoW, logoH);
  } else {
    ctx.shadowColor = "rgba(0, 0, 0, 0.65)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;
    ctx.drawImage(logoImg, 34, 40, logoW, logoH);
  }
  ctx.restore();
}

function drawTopRightDatePill(ctx, state, sutonnyInstalled) {
  if (state.showDate === false) return;
  const dateLine1 = (state.dateLine1 || "").trim();
  const dateLine2 = state.showWeekday ? (state.dateLine2 || "").trim() : "";
  if (!dateLine1 && !dateLine2) return;

  const d1 = resolveFontAndText(dateLine1, state.dateFont, sutonnyInstalled);
  const d2 = resolveFontAndText(dateLine2, state.dateFont, sutonnyInstalled);
  const twoLines = Boolean(d1.text && d2.text);

  const fontSize = Math.max(22, Math.min(52, Number(state.dateFontSize) || 34));
  const subSize = Math.max(16, Math.round(fontSize * 0.65));
  const style = state.dateStyle || "clean";
  const dateColor = state.dateColor || "#FFFFFF";
  const w1Weight = d1.dateWeight || 600;
  const w2Weight = Math.min(500, d2.dateWeight || 500);
  const centerY = 84;

  ctx.save();
  let maxTextW = 0;
  if (twoLines) {
    ctx.font = `${w1Weight} ${fontSize}px ${d1.fontFamily}`;
    const w1 = ctx.measureText(d1.text).width;
    ctx.font = `${w2Weight} ${subSize}px ${d2.fontFamily}`;
    const w2 = ctx.measureText(d2.text).width;
    maxTextW = Math.max(w1, w2);
  } else {
    const singleInfo = d1.text ? d1 : d2;
    const singleText = d1.text || d2.text;
    ctx.font = `${singleInfo.dateWeight || 600} ${fontSize}px ${singleInfo.fontFamily}`;
    maxTextW = ctx.measureText(singleText).width;
  }

  const rightMargin = 34;

  if (style === "clean") {
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    ctx.shadowColor = "rgba(0, 0, 0, 0.85)";
    ctx.shadowBlur = 10;
    ctx.shadowOffsetY = 2;
    const textX = CARD_WIDTH - rightMargin;
    if (twoLines) {
      const lineGap = Math.round(fontSize * 0.56);
      ctx.font = `${w1Weight} ${Math.min(38, fontSize)}px ${d1.fontFamily}`;
      ctx.fillStyle = dateColor;
      ctx.fillText(d1.text, textX, centerY - lineGap * 0.48, 540);
      ctx.font = `${w2Weight} ${subSize}px ${d2.fontFamily}`;
      ctx.fillStyle = "rgba(226, 232, 240, 0.92)";
      ctx.fillText(d2.text, textX, centerY + lineGap * 0.62, 540);
    } else {
      const singleInfo = d1.text ? d1 : d2;
      const singleText = d1.text || d2.text;
      ctx.font = `${singleInfo.dateWeight || 600} ${fontSize}px ${singleInfo.fontFamily}`;
      ctx.fillStyle = dateColor;
      ctx.fillText(singleText, textX, centerY, 540);
    }
    ctx.restore();
    return;
  }

  const line1H = Math.round(Math.min(38, fontSize) * 1.15);
  const line2H = Math.round(subSize * 1.15);

  if (style === "tab") {
    const leftPad = Math.round(fontSize * 1.2);
    const rightPad = 36;
    const padY = Math.round(fontSize * 0.42);
    const boxW = Math.min(520, Math.max(200, Math.round(maxTextW + leftPad + rightPad)));
    const boxH = twoLines ? padY * 2 + line1H + line2H + 4 : padY * 2 + line1H;
    const tabY = Math.round(centerY - boxH / 2);

    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.26)";
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = "#FFFFFF";
    rightFlushPillPath(ctx, tabY, boxW, boxH);
    ctx.fill();
    ctx.restore();

    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    const textX = CARD_WIDTH - rightPad;
    const maxContentW = boxW - leftPad - rightPad + 12;

    if (twoLines) {
      const y1 = tabY + padY + line1H / 2;
      const y2 = tabY + padY + line1H + 4 + line2H / 2;
      ctx.font = `${w1Weight} ${Math.min(36, fontSize)}px ${d1.fontFamily}`;
      ctx.fillStyle = "#0A1647";
      ctx.fillText(d1.text, textX, y1, maxContentW);
      ctx.font = `${w2Weight} ${subSize}px ${d2.fontFamily}`;
      ctx.fillStyle = "#334155";
      ctx.fillText(d2.text, textX, y2, maxContentW);
    } else {
      const singleInfo = d1.text ? d1 : d2;
      const singleText = d1.text || d2.text;
      ctx.font = `${singleInfo.dateWeight || 600} ${fontSize}px ${singleInfo.fontFamily}`;
      ctx.fillStyle = "#0A1647";
      ctx.fillText(singleText, textX, centerY + 1, maxContentW);
    }
    ctx.restore();
    return;
  }

  const padX = Math.round(fontSize * 0.74);
  const padY = Math.round(fontSize * 0.34);
  const pillW = Math.min(540, Math.max(170, Math.round(maxTextW + padX * 2)));
  const pillH = twoLines ? padY * 2 + line1H + line2H + 2 : padY * 2 + line1H;
  const pillX = CARD_WIDTH - rightMargin - pillW;
  const pillY = Math.round(centerY - pillH / 2);

  if (style === "light") {
    ctx.save();
    ctx.shadowColor = "rgba(0, 0, 0, 0.26)";
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = "rgba(255, 255, 255, 0.95)";
    roundedRectPath(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.fill();
    ctx.restore();
  } else {
    ctx.fillStyle = "rgba(10, 15, 29, 0.76)";
    roundedRectPath(ctx, pillX, pillY, pillW, pillH, 14);
    ctx.fill();

    ctx.lineWidth = 1.5;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
    ctx.stroke();
  }

  const primaryColor = style === "light" ? "#0A1647" : dateColor;
  const secondaryColor = style === "light" ? "#334155" : "rgba(226, 232, 240, 0.90)";
  const textCenterX = pillX + pillW / 2;
  const maxContentW = pillW - 24;

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  if (twoLines) {
    const y1 = pillY + padY + line1H / 2;
    const y2 = pillY + padY + line1H + 2 + line2H / 2;
    ctx.font = `${w1Weight} ${Math.min(36, fontSize)}px ${d1.fontFamily}`;
    ctx.fillStyle = primaryColor;
    ctx.fillText(d1.text, textCenterX, y1, maxContentW);
    ctx.font = `${w2Weight} ${subSize}px ${d2.fontFamily}`;
    ctx.fillStyle = secondaryColor;
    ctx.fillText(d2.text, textCenterX, y2, maxContentW);
  } else {
    const singleInfo = d1.text ? d1 : d2;
    const singleText = d1.text || d2.text;
    ctx.font = `${singleInfo.dateWeight || 600} ${fontSize}px ${singleInfo.fontFamily}`;
    ctx.fillStyle = primaryColor;
    ctx.fillText(singleText, textCenterX, pillY + pillH / 2 + 1, maxContentW);
  }
  ctx.restore();
}

function drawCircularInsetPortrait(ctx, state, assets) {
  if (state.showInsetPhoto === false) return;
  const { cx, cy, r } = getInsetCircleGeometry(state);

  // Outer drop shadow behind circle
  ctx.save();
  ctx.shadowColor = "rgba(0, 0, 0, 0.58)";
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = "#0f172a";
  ctx.fill();
  ctx.restore();

  // Clipped portrait image or dark avatar placeholder
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const drew = drawCoverImage(
    ctx,
    assets.insetPhotoImg,
    cx - r,
    cy - r,
    r * 2,
    r * 2,
    state.insetZoom ?? 100,
    state.insetOffsetX ?? 0,
    state.insetOffsetY ?? 0,
    "cover"
  );
  if (!drew) {
    drawEmptyCirclePlaceholder(ctx, cx, cy, r);
  }
  ctx.restore();

  // Crisp outer ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.lineWidth = 4.5;
  ctx.strokeStyle = state.insetBorderColor || "#FFFFFF";
  ctx.stroke();
  ctx.restore();
}

function drawWebGlobeIcon(ctx, cx, cy, r, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(1.6, r * 0.14);

  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 0.46, r, 0, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(cx - r, cy);
  ctx.lineTo(cx + r, cy);
  const latY = r * 0.48;
  const latX = r * 0.877;
  ctx.moveTo(cx - latX, cy - latY);
  ctx.lineTo(cx + latX, cy - latY);
  ctx.moveTo(cx - latX, cy + latY);
  ctx.lineTo(cx + latX, cy + latY);
  ctx.stroke();
  ctx.restore();
}

function drawBottomWebsiteBar(ctx, state) {
  if (state.showWebsiteUrl === false) return;
  const urlText = String(state.websiteUrl || "").trim();
  if (!urlText) return;

  const fontSize = Math.max(18, Math.min(64, Number(state.websiteFontSize) || 32));
  const y = Math.min(1254, CARD_HEIGHT_NO_AD - Math.round(fontSize * 0.72) - 18);
  const maxW = 920;

  ctx.save();
  ctx.font = `500 ${fontSize}px "Hind Siliguri", "Segoe UI", system-ui, sans-serif`;
  const textW = Math.min(maxW, ctx.measureText(urlText).width);
  const iconR = Math.round(fontSize * 0.46);
  const gap = Math.round(fontSize * 0.42);
  const totalW = iconR * 2 + gap + textW;
  const startX = (CARD_WIDTH - totalW) / 2;

  drawWebGlobeIcon(ctx, startX + iconR, y, iconR, "#38BDF8");

  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(urlText, startX + iconR * 2 + gap, y + 1, maxW);
  ctx.restore();
}

function drawCustomAdBanner(ctx, state, assets) {
  if (state.selectedAdId === "none") {
    return;
  }

  const bannerY = CARD_HEIGHT_NO_AD;
  const bannerH = 120;

  ctx.save();
  ctx.fillStyle = "#1E293B";
  ctx.fillRect(0, bannerY, CARD_WIDTH, 2);

  if (
    assets.customAdImg &&
    assets.customAdImg.complete &&
    assets.customAdImg.naturalWidth > 0
  ) {
    ctx.beginPath();
    ctx.rect(0, bannerY + 2, CARD_WIDTH, bannerH - 2);
    ctx.clip();
    drawCoverImage(ctx, assets.customAdImg, 0, bannerY, CARD_WIDTH, bannerH, 100, 0, 0, "contain");
  }
  ctx.restore();
}

function formatHeadlineWithQuotes(rawHeadline, showQuoteMarks) {
  const trimmed = String(rawHeadline || "").trim();
  if (!trimmed) return "";
  if (!showQuoteMarks) return trimmed;
  const startsWithQuote = /^[“"‘']/.test(trimmed);
  const endsWithQuote = /[”"’']$/.test(trimmed);
  const prefix = startsWithQuote ? "" : "“";
  const suffix = endsWithQuote ? "" : "”";
  return `${prefix}${trimmed}${suffix}`;
}

export function renderCard(canvas, state, assets, sutonnyInstalled) {
  if (!canvas) return { usedSutonnyFallback: false };
  const cardHeight = state.selectedAdId === "none" ? CARD_HEIGHT_NO_AD : CARD_HEIGHT;
  if (canvas.width !== CARD_WIDTH) canvas.width = CARD_WIDTH;
  if (canvas.height !== cardHeight) canvas.height = cardHeight;

  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, CARD_WIDTH, cardHeight);

  // 1. Solid black base
  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, CARD_WIDTH, cardHeight);

  // 2. Main background photo full-bleed from top edge (0, 0, 1080, 1020)
  const mainPhotoH = 1020;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, CARD_WIDTH, mainPhotoH);
  ctx.clip();
  const drewMain = drawCoverImage(
    ctx,
    assets.photoImg,
    0,
    0,
    CARD_WIDTH,
    mainPhotoH,
    state.zoom ?? 100,
    state.offsetX ?? 0,
    state.offsetY ?? 0,
    state.photoFitMode || "cover"
  );
  if (!drewMain) {
    drawEmptyMainPhotoPlaceholder(ctx, 0, 0, CARD_WIDTH, mainPhotoH);
  }
  ctx.restore();

  // 3. Smooth bottom black gradient fade into solid black lower block
  drawBottomBlackFade(ctx, state);

  // 4. Left-flush NEWSphere logo tab & top-right Bangla date
  drawBrandLogo(ctx, state, assets);
  drawTopRightDatePill(ctx, state, sutonnyInstalled);

  // 6. Middle circular inset portrait
  drawCircularInsetPortrait(ctx, state, assets);

  // 7. Text block (optional sub-heading + main headline/quote)
  const hasWebsiteFooter =
    state.showWebsiteUrl !== false && Boolean(String(state.websiteUrl || "").trim());
  const websiteSize = Math.max(18, Math.min(64, Number(state.websiteFontSize) || 32));
  let zoneTop = 905;
  const zoneBottom = hasWebsiteFooter
    ? CARD_HEIGHT_NO_AD - Math.max(95, Math.round(websiteSize * 1.9 + 34))
    : 1255;

  const subTrimmed = String(state.subHeadline || "").trim();
  if (subTrimmed) {
    const subInfo = resolveFontAndText(subTrimmed, state.subFont || "Hind Siliguri", sutonnyInstalled);
    const subSize = Math.max(18, Math.min(64, Number(state.subFontSize) || 30));
    ctx.save();
    ctx.font = `${subInfo.subWeight} ${subSize}px ${subInfo.fontFamily}`;
    const subLines = wrapStyledLines(
      ctx,
      subInfo.text,
      940,
      state.subColor || "#38BDF8",
      state.subColor || "#38BDF8",
      false
    );
    const subLineH = Math.round(subSize * 1.24);
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = state.subColor || "#38BDF8";
    ctx.shadowColor = "rgba(0, 0, 0, 0.55)";
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    for (const lineGroups of subLines.slice(0, 2)) {
      const lineStr = lineGroups.map((g) => g.map((p) => p.text).join("")).join(" ");
      ctx.fillText(lineStr, CARD_WIDTH / 2, zoneTop, 940);
      zoneTop += subLineH;
    }
    ctx.restore();
    zoneTop += 8;
  }

  const formattedHeadline = formatHeadlineWithQuotes(state.headline, state.showQuoteMarks !== false);
  if (!formattedHeadline) {
    ctx.save();
    ctx.fillStyle = "rgba(255, 255, 255, 0.30)";
    ctx.font = '700 40px "Noto Sans Bengali", "Hind Siliguri", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(
      "মূল শিরোনাম বা উক্তি এখানে লিখুন",
      CARD_WIDTH / 2,
      (zoneTop + zoneBottom) / 2
    );
    ctx.restore();
  } else {
    const hlInfo = resolveFontAndText(
      formattedHeadline,
      state.headlineFont || "Hind Siliguri",
      sutonnyInstalled
    );
    const hlSize = Math.max(28, Math.min(100, Number(state.headlineFontSize) || 54));
    const hlWeight = Number(state.headlineFontWeight) || hlInfo.headlineWeight;
    ctx.save();
    ctx.font = `${hlWeight} ${hlSize}px ${hlInfo.fontFamily}`;
    const maxTextW = 940;
    const lines = wrapStyledLines(
      ctx,
      hlInfo.text,
      maxTextW,
      state.headlineColor || "#FFFFFF",
      state.highlightColor || "#FFE600",
      state.twoToneEnabled === true
    );

    const lineHeight = Math.round(hlSize * 1.28);
    const blockHeight = lines.length * lineHeight;
    const availableH = Math.max(blockHeight, zoneBottom - zoneTop);
    const startY = zoneTop + Math.max(0, Math.round((availableH - blockHeight) / 2));

    const textCenterX = CARD_WIDTH / 2;
    ctx.textBaseline = "top";
    applyHeadlineShadow(ctx, state);

    for (let i = 0; i < lines.length; i++) {
      const groups = lines[i];
      const lineY = startY + i * lineHeight;
      const spaceW = ctx.measureText(" ").width;

      const groupMetrics = groups.map((group) => {
        const partMetrics = group.map((part) => ({
          text: part.text,
          color: part.color,
          width: ctx.measureText(part.text).width,
        }));
        const width = partMetrics.reduce((sum, p) => sum + p.width, 0);
        return { parts: partMetrics, width };
      });

      const totalW =
        groupMetrics.reduce((sum, g) => sum + g.width, 0) +
        Math.max(0, groupMetrics.length - 1) * spaceW;
      const scaleFit = totalW > maxTextW ? maxTextW / totalW : 1;

      ctx.save();
      let drawX = textCenterX - (totalW * scaleFit) / 2;
      if (scaleFit < 1) {
        ctx.translate(drawX, lineY);
        ctx.scale(scaleFit, 1);
        drawX = 0;
      }
      ctx.textAlign = "left";
      let curX = drawX;
      for (let gIdx = 0; gIdx < groupMetrics.length; gIdx++) {
        const gm = groupMetrics[gIdx];
        for (const part of gm.parts) {
          ctx.fillStyle = part.color;
          ctx.fillText(part.text, curX, scaleFit < 1 ? 0 : lineY);
          curX += part.width;
        }
        curX += spaceW;
      }
      ctx.restore();
    }
    ctx.restore();
  }

  // 8. Centered Bottom Website Link & Optional Custom Ad Banner
  drawBottomWebsiteBar(ctx, state);
  drawCustomAdBanner(ctx, state, assets);

  const anySutonnySelected =
    state.subFont === "SutonnyMJ" ||
    state.headlineFont === "SutonnyMJ" ||
    state.dateFont === "SutonnyMJ";

  return {
    usedSutonnyFallback: anySutonnySelected && !sutonnyInstalled,
  };
}
